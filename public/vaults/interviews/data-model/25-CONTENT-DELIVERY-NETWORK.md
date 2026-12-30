# Data Model: Content Delivery Network (Cloudflare)

A CDN accelerates content delivery by caching content at edge locations close to users. The data model must capture content metadata, cache state across hundreds of edge POPs (Points of Presence), routing rules, and origin server health. The tiered caching architecture (L1 edge, L2 regional, origin shield) is a key design choice that reduces origin load.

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1312" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-0-0-title 25-content-delivery-network-0-0-desc">
        <title id="25-content-delivery-network-0-0-title">High-Level Architecture</title>
        <desc id="25-content-delivery-network-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across User / Browser, GeoDNS / Anycast BGP, L1 Edge POP Closest to user, L2 Regional POP Aggregates L1 misses and 6 related components.</desc>
        <defs>
          <pattern id="25-content-delivery-network-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="25-content-delivery-network-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="25-content-delivery-network-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="25-content-delivery-network-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="25-content-delivery-network-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#25-content-delivery-network-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 388,152 V 180 Q 388,188 380,188 H 290 Q 282,188 282,196 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 286,352 V 380 Q 286,388 294,388 H 610 Q 618,388 618,396 V 560" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#25-content-delivery-network-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 604,628 V 664 Q 604,672 596,672 H 510 Q 502,672 502,680 V 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,856 V 888 Q 488,892 492,892 H 492 Q 496,892 496,896 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 492,1060 V 1092 Q 492,1096 488,1096 H 488 Q 484,1096 484,1100 V 1164" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 562,560 V 412 Q 562,404 554,404 H 180 Q 172,404 172,396 V 32 Q 172,24 180,24 H 384 Q 392,24 392,32 V 88" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 446,788 V 696 Q 446,688 438,688 H 164 Q 156,688 156,680 V 428 Q 156,420 164,420 H 556 a 6,6 0 0,1 12,0 H 582 Q 590,420 590,428 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 459,992 V 916 Q 459,908 451,908 H 148 Q 140,908 140,900 V 712 Q 140,704 148,704 H 440 a 6,6 0 0,1 12,0 H 466 Q 474,704 474,712 V 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 569,152 V 196 Q 569,204 561,204 H 516 Q 508,204 508,212 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 512,352 V 428 Q 512,436 504,436 H 392 Q 384,436 384,444 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 615,152 V 212 Q 615,220 623,220 H 704 Q 712,220 712,228 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 681,352 V 444 Q 681,452 673,452 H 654 Q 646,452 646,460 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 716,352 V 460 Q 716,468 724,468 H 800 Q 808,468 808,476 V 712 Q 808,720 800,720 H 538 Q 530,720 530,728 V 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 751,352 V 476 Q 751,484 759,484 H 816 Q 824,484 824,492 V 916 Q 824,924 816,924 H 541 Q 533,924 533,932 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 286,352 V 380 Q 286,388 294,388 H 610 Q 618,388 618,396 V 560"/>
        <rect class="dd-mask" x="303" y="169" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="335" y="178" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DNS QUERY</text>
        <rect class="dd-mask" x="510" y="724" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="544" y="733" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <rect class="dd-mask" x="504" y="936" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="945" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <rect class="dd-mask" x="492" y="1124" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="526" y="1133" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <rect class="dd-mask" x="335" y="385" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="367" y="394" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE HIT</text>
        <rect class="dd-mask" x="341" y="401" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="373" y="410" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE HIT</text>
        <rect class="dd-mask" x="275" y="685" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="307" y="694" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE HIT</text>
        <rect class="dd-mask" x="622" y="201" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="664" y="210" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PURGE REQUEST</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User / Browser, Customer / Admin">
          <rect class="dd-mask" x="312" y="88" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="312" y="88" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="320" y="94" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="336" y="103" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="388" y="131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User / Browser</text>
          <rect class="dd-mask" x="516" y="88" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="516" y="88" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="524" y="94" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="542" y="103" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="592" y="131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer / Admin</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: GeoDNS / Anycast BGP, Routing Rules API, Purge API">
          <rect class="dd-mask" x="192" y="288" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="192" y="288" width="180" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="200" y="294" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="214" y="303" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="282" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GeoDNS / Anycast BGP</text>
          <rect class="dd-mask" x="424" y="288" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="288" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="294" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="446" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="504" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Routing Rules API</text>
          <rect class="dd-mask" x="636" y="288" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="288" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="644" y="294" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="658" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="712" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Purge API</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: L1 Edge POP, PostgreSQL">
          <rect class="dd-mask" x="528" y="560" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="528" y="560" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="536" y="566" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="552" y="575" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="604" y="597" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L1 Edge POP</text>
          <text class="dd-txt-muted" x="604" y="615" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Closest to user</text>
          <text class="dd-wm-accent" x="672" y="622" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="300" y="552" width="176" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="300" y="552" width="176" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="308" y="558" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="322" y="567" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="388" y="591" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="388" y="609" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">routing_rules, origins, ·</text>
          <text class="dd-txt-muted" x="388" y="622" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">content_objects</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: L2 Regional POP">
          <rect class="dd-mask" x="412" y="788" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="788" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="794" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="434" y="803" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="825" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L2 Regional POP</text>
          <text class="dd-txt-muted" x="488" y="843" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Aggregates L1 misses</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Origin Shield POP">
          <rect class="dd-mask" x="408" y="992" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="408" y="992" width="160" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="416" y="998" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="434" y="1007" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="488" y="1029" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Shield POP</text>
          <text class="dd-txt-muted" x="488" y="1047" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Last cache layer</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Origin Server">
          <rect class="dd-mask" x="412" y="1164" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1164" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="1170" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="434" y="1179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="488" y="1207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Server</text>
        </g>
        <line class="dd-rule" x1="40" y1="1260" x2="920" y2="1260" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1276" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1288" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1296" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-external" x="150" y="1288" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1296" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="270" y="1288" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1296" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="385" y="1288" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1296" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="505" y="1288" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1296" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## Table Responsibilities

| Table                  | Purpose                                                    | Storage                           | Key Characteristic                                            |
| ---------------------- | ---------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------- |
| **origins**            | Customer upstream server endpoints and health status       | PostgreSQL (replicated to edge)   | Active health-check state drives origin failover/stale serve  |
| **routing_rules**      | Ordered host/path matching rules and cache behavior        | PostgreSQL (replicated to edge)   | Evaluated locally in memory at every L1 POP in priority order |
| **content_objects**    | Canonical asset metadata, TTLs, tags, and `purge_version`  | Control-plane DB + edge gossip    | Monotonic `purge_version` powers lazy global invalidation     |
| **edge_pops**          | Topology of L1 edge, L2 regional, and origin shield POPs   | PostgreSQL (config state)         | Defines the 3-tier cache hierarchy and Anycast BGP prefixes   |
| **edge_cache_entries** | Per-POP cached object index (RAM + NVMe byte ranges)       | Local POP memory + NVMe SSD       | Autonomous per-POP eviction (LRU/TinyLFU), zero global locks  |

---

## Detailed Field Descriptions

### origins (PostgreSQL)

| Column               | Type                 | Constraints                  | Why It Exists                                                                                           |
| -------------------- | -------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| origin_id            | UUID                 | PK                           | Unique upstream origin server group identifier.                                                         |
| customer_id          | UUID                 | NOT NULL, INDEX              | Multi-tenant owner of the domain/zone configuration.                                                    |
| hostname             | VARCHAR(255)         | NOT NULL                     | Upstream origin DNS name or IP (e.g., `origin.shop.example.com`).                                       |
| port                 | INT                  | NOT NULL, DEFAULT 443        | Upstream TCP/QUIC port.                                                                                 |
| protocol             | ENUM('http', 'https')| NOT NULL                     | Enforces TLS encryption between the origin shield and customer origin.                                  |
| origin_shield_pop_id | VARCHAR(16)          | FK -> edge_pops.pop_id       | Designates the single POP closest to the origin that collapses L2 cache misses into 1 origin fetch.     |
| health_check_path    | VARCHAR(255)         | NOT NULL, DEFAULT `'/healthz'`| Endpoint probed periodically by shield POPs to detect upstream outages.                                |
| is_healthy           | BOOLEAN              | NOT NULL, DEFAULT true       | When `false`, POPs serve stale cached content (`stale-if-error`) instead of cascading timeouts.         |
| last_checked_at      | TIMESTAMP            | NOT NULL                     | Timestamp of the latest health probe transition.                                                        |

### routing_rules (PostgreSQL -> Edge Config Snapshot)

| Column                      | Type                                                        | Constraints             | Why It Exists                                                                                          |
| --------------------------- | ----------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| rule_id                     | UUID                                                        | PK                      | Unique routing rule identifier.                                                                        |
| origin_id                   | UUID                                                        | FK -> origins, NOT NULL | Target upstream origin when the rule forwards or populates cache.                                      |
| host_pattern                | VARCHAR(255)                                                | NOT NULL, INDEX         | Domain pattern (e.g., `cdn.example.com`, `*.assets.io`) matched on the incoming HTTP `Host` header.    |
| path_pattern                | VARCHAR(255)                                                | NOT NULL                | Prefix or glob (e.g., `/static/*`, `/api/v1/*`) matched after `host_pattern`.                          |
| priority                    | INT                                                         | NOT NULL                | Deterministic evaluation order so specific rules (`/api/auth/*` passthrough) beat broad rules (`/*`).  |
| action                      | ENUM('cache', 'passthrough', 'redirect', 'edge_function')   | NOT NULL                | Controls whether the POP looks up `edge_cache_entries`, bypasses cache, redirects, or runs edge WASM.  |
| vary_headers                | `VARCHAR[]`                                                 | DEFAULT `'{}'`          | Headers folded into `cache_key` (e.g., `Accept-Encoding`, `Accept-Language`) so gzip/br do not collide.|
| ttl_override                | INT                                                         | NULLABLE                | Overrides origin `Cache-Control` `s-maxage` when customers force edge caching via dashboard rules.     |
| stale_while_revalidate_sec  | INT                                                         | DEFAULT 0               | Window in which expired objects may still be served immediately while an async background refresh runs.|
| is_active                   | BOOLEAN                                                     | NOT NULL, DEFAULT true  | Instant toggle propagated to edge POPs within seconds.                                                 |

### content_objects (Control Plane + Purge Stream)

| Column           | Type         | Constraints             | Why It Exists                                                                                           |
| ---------------- | ------------ | ----------------------- | ------------------------------------------------------------------------------------------------------- |
| object_id        | UUID         | PK                      | Logical identifier for a canonical origin resource `(origin_id, url_path)`.                             |
| origin_id        | UUID         | FK -> origins, INDEX    | Links the object back to its owning origin server.                                                      |
| url_path         | TEXT         | NOT NULL                | Normalized URL path and sorted query string (after stripping tracking params like `utm_*`).             |
| etag             | VARCHAR(128) | NULLABLE                | Upstream validator used for lightweight `If-None-Match` (`304 Not Modified`) revalidation requests.     |
| content_type     | VARCHAR(128) | NOT NULL                | MIME type (`image/avif`, `video/mp2t`) driving compression and streaming chunk size policies.           |
| size_bytes       | BIGINT       | NOT NULL                | Payload size; multi-GB files are split into fixed-size chunk ranges so partial `206` requests cache well.|
| ttl_seconds      | INT          | NOT NULL                | Default cache lifetime parsed from origin `Cache-Control` / `Expires` headers.                          |
| purge_version    | BIGINT       | NOT NULL, DEFAULT 1     | Incremented on purge API calls; POPs treat any local entry with a lower `purge_version` as a miss.      |
| cache_tags       | `VARCHAR[]`  | GIN INDEX               | Surrogate keys (`product:42`, `homepage`) enabling O(1) bulk invalidation of thousands of related URLs. |
| last_modified_at | TIMESTAMP    | NULLABLE                | Origin `Last-Modified` timestamp for conditional `If-Modified-Since` revalidation.                      |

**Why increment `purge_version` instead of synchronously deleting files on 300 POPs?** A synchronous delete across 300 global POPs fails whenever a single POP is partitioned or rebooting. Streaming a tiny monotonic version bump (via gossip/pub-sub) lets every POP lazily invalidate stale entries on next read and guarantees eventual consistency even across transient network splits.

### edge_pops (PostgreSQL)

| Column         | Type                                        | Constraints                     | Why It Exists                                                                                         |
| -------------- | ------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| pop_id         | VARCHAR(16)                                 | PK                              | Airport-code identifier (e.g., `SJC-01`, `FRA-02`, `IAD-SHIELD`).                                     |
| tier           | ENUM('L1_edge', 'L2_regional', 'origin_shield') | NOT NULL                    | Defines the POP's role in the 3-tier cache hierarchy.                                                 |
| parent_pop_id  | VARCHAR(16)                                 | FK -> edge_pops.pop_id, NULLABLE| Deterministic next-hop upstream tier (`L1 -> L2 -> origin_shield`); `NULL` for shield POPs.           |
| region         | VARCHAR(64)                                 | NOT NULL                        | Geographic region used by GeoDNS to steer end-users and map L1 POPs to nearby L2 aggregators.         |
| anycast_prefix | CIDR                                        | NOT NULL                        | BGP Anycast IP block advertised by this POP; withdrawing the prefix drains traffic during maintenance.|
| capacity_gbps  | INT                                         | NOT NULL                        | NIC egress capacity used by traffic engineering to prevent POP saturation during traffic spikes.       |
| status         | ENUM('active', 'draining', 'offline')       | NOT NULL                        | Operational state controlling DNS/Anycast advertisement.                                              |

### edge_cache_entries (Local POP In-Memory Index + NVMe)

| Column        | Type                 | Constraints               | Why It Exists                                                                                           |
| ------------- | -------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------- |
| pop_id        | VARCHAR(16)          | PK (composite)            | Scopes the cache entry to the specific POP holding the bytes.                                           |
| cache_key     | VARCHAR(512)         | PK (composite)            | SHA-256 / structured key built from `host + normalized_url + vary_header_values`.                       |
| object_id     | UUID                 | INDEX                     | Associates multiple encoding variants (`gzip`, `br`) with their logical `content_objects` record.       |
| purge_version | BIGINT               | NOT NULL                  | Snapshot of `content_objects.purge_version` at write time; compared on read for lazy invalidation.      |
| storage_tier  | ENUM('ram', 'nvme')  | NOT NULL                  | Hot small assets sit in RAM; cold or large video segments sit on NVMe SSDs.                             |
| disk_offset   | BIGINT               | NULLABLE                  | Direct block offset in the POP's raw circular NVMe store, bypassing filesystem metadata overhead.       |
| byte_size     | BIGINT               | NOT NULL                  | Tracks footprint for TinyLFU/LRU eviction accounting.                                                   |
| hit_count     | BIGINT               | NOT NULL, DEFAULT 0       | Drives promotion from NVMe to RAM (`hit_count > threshold`) and protects popular assets from eviction.  |
| is_stale      | BOOLEAN              | NOT NULL, DEFAULT false   | Marks expired entries still eligible for `stale-while-revalidate` or `stale-if-error` serving.          |
| cached_at     | TIMESTAMP            | NOT NULL                  | Insertion time used to compute the HTTP `Age` response header.                                          |
| expires_at    | TIMESTAMP            | NOT NULL, INDEX           | Freshness deadline (`cached_at + effective_ttl`).                                                       |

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
      <svg viewBox="0 0 960 1188" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-1-1-title 25-content-delivery-network-1-1-desc">
        <title id="25-content-delivery-network-1-1-title">ER Diagram</title>
        <desc id="25-content-delivery-network-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across edge_pops, origins, routing_rules, content_objects and 1 related components.</desc>
        <defs>
          <pattern id="25-content-delivery-network-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="25-content-delivery-network-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="25-content-delivery-network-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="25-content-delivery-network-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="25-content-delivery-network-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#25-content-delivery-network-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 442,68 V 32 Q 442,24 450,24 H 494 Q 502,24 502,32 V 68" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 446,252 V 264 Q 446,272 454,272 H 462 Q 470,272 470,280 V 332" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 433,536 V 548 Q 433,556 425,556 H 364 Q 356,556 356,564 V 616" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 499,536 V 564 Q 499,572 507,572 H 580 Q 588,572 588,580 V 616" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 506,252 V 280 Q 506,288 514,288 H 696 Q 704,288 704,296 V 832 Q 704,840 696,840 H 518 Q 510,840 510,848 V 900" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 592,820 V 848 Q 592,856 584,856 H 516 a 6,6 0 0,0 -12,0 H 458 Q 450,856 450,864 V 900" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <rect class="dd-mask" x="422" y="31" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="472" y="40" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· L1_EDGE ROUTE…</text>
        <rect class="dd-mask" x="478" y="296" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="528" y="305" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ACTS AS ORIGI…</text>
        <rect class="dd-mask" x="344" y="563" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="394" y="572" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· TARGETED BY H…</text>
        <rect class="dd-mask" x="494" y="553" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="544" y="562" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· SERVES CANONI…</text>
        <rect class="dd-mask" x="712" y="558" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="760" y="567" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· STORES LOCAL…</text>
        <rect class="dd-mask" x="471" y="837" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="521" y="846" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CACHED AS VAR…</text>
        <rect class="dd-mask" x="376" y="68" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="376" y="68" width="192" height="184" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="112" x2="568" y2="112" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="388" y="83" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="388" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">edge_pops</text>
        <text class="dd-txt-ink" x="388" y="128" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR pop_id PK</text>
        <text class="dd-txt-ink" x="388" y="146" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM tier</text>
        <text class="dd-txt-ink" x="388" y="164" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR parent_pop_id FK</text>
        <text class="dd-txt-ink" x="388" y="182" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR region</text>
        <text class="dd-txt-ink" x="388" y="200" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CIDR anycast_prefix</text>
        <text class="dd-txt-ink" x="388" y="218" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT capacity_gbps</text>
        <text class="dd-txt-ink" x="388" y="236" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <rect class="dd-mask" x="364" y="332" width="212" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="364" y="332" width="212" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="364" y1="376" x2="576" y2="376" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="376" y="347" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="376" y="366" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">origins</text>
        <text class="dd-txt-ink" x="376" y="392" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID origin_id PK</text>
        <text class="dd-txt-ink" x="376" y="410" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID customer_id</text>
        <text class="dd-txt-ink" x="376" y="428" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR hostname</text>
        <text class="dd-txt-ink" x="376" y="446" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT port</text>
        <text class="dd-txt-ink" x="376" y="464" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM protocol</text>
        <text class="dd-txt-ink" x="376" y="482" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR origin_shield_pop_id FK</text>
        <text class="dd-txt-ink" x="376" y="500" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR health_check_path</text>
        <text class="dd-txt-ink" x="376" y="518" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="260" y="616" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="260" y="616" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="260" y1="660" x2="452" y2="660" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="272" y="631" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="272" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">routing_rules</text>
        <text class="dd-txt-ink" x="272" y="676" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID rule_id PK</text>
        <text class="dd-txt-ink" x="272" y="694" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID origin_id FK</text>
        <text class="dd-txt-ink" x="272" y="712" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR host_pattern</text>
        <text class="dd-txt-ink" x="272" y="730" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR path_pattern</text>
        <text class="dd-txt-ink" x="272" y="748" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT priority</text>
        <text class="dd-txt-ink" x="272" y="766" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM action</text>
        <text class="dd-txt-ink" x="272" y="784" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY vary_headers</text>
        <text class="dd-txt-ink" x="272" y="802" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="492" y="616" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="492" y="616" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="492" y1="660" x2="684" y2="660" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="504" y="631" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="504" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">content_objects</text>
        <text class="dd-txt-ink" x="504" y="676" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID object_id PK</text>
        <text class="dd-txt-ink" x="504" y="694" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID origin_id FK</text>
        <text class="dd-txt-ink" x="504" y="712" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT url_path</text>
        <text class="dd-txt-ink" x="504" y="730" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR etag</text>
        <text class="dd-txt-ink" x="504" y="748" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR content_type</text>
        <text class="dd-txt-ink" x="504" y="766" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT size_bytes</text>
        <text class="dd-txt-ink" x="504" y="784" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT ttl_seconds</text>
        <text class="dd-txt-ink" x="504" y="802" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="376" y="900" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="900" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="944" x2="568" y2="944" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="915" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="934" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">edge_cache_entries</text>
        <text class="dd-txt-ink" x="388" y="960" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR pop_id PK, FK</text>
        <text class="dd-txt-ink" x="388" y="978" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR cache_key PK</text>
        <text class="dd-txt-ink" x="388" y="996" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID object_id FK</text>
        <text class="dd-txt-ink" x="388" y="1014" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT purge_version</text>
        <text class="dd-txt-ink" x="388" y="1032" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM storage_tier</text>
        <text class="dd-txt-ink" x="388" y="1050" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT disk_offset</text>
        <text class="dd-txt-ink" x="388" y="1068" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT byte_size</text>
        <text class="dd-txt-ink" x="388" y="1086" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="1136" x2="920" y2="1136" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1152" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1162" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1170" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1162" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1170" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

1. **DNS resolution** -- Client makes a DNS query. GeoDNS (or anycast BGP) routes the query to the nearest L1 edge POP based on the client's geographic location and the POP's anycast_prefix.

2. **Request arrives at edge** -- The L1 edge POP receives the HTTP request. It evaluates `routing_rules` in priority order, matching on host and path to determine the action (cache, passthrough, redirect, edge_function).

3. **Cache lookup (L1)** -- If action=cache, the POP constructs the cache_key from the URL + vary header values and looks up `edge_cache_entries` for this POP. If found and not expired (or is_stale=true with stale-while-revalidate), serve it. Increment hit_count.

4. **L2 regional fallback** -- On L1 miss, the request is forwarded to the L2 regional POP (determined by edge_pops.tier). The L2 POP performs the same cache lookup. This aggregation layer prevents many L1 misses from all hitting the origin.

5. **Origin shield** -- On L2 miss, the request reaches the origin_shield POP. This is the last cache layer. A miss here means the content truly is not cached anywhere in the CDN.

6. **Origin fetch** -- On origin shield miss, the CDN fetches from the `origins` server. If `is_healthy=false`, it either serves stale content or returns an error. On success, it populates the content_objects metadata (etag, size, content_type).

7. **Cache population** -- The response is cached at each tier it passed through (origin shield, L2, L1), creating `edge_cache_entries` at each POP with appropriate TTLs derived from content_objects.ttl_seconds or routing_rules.ttl_override.

8. **Cache invalidation** -- When content changes, a purge request increments `purge_version` on the content_object. POPs lazily invalidate: on the next request, they compare their cached purge_version against the current one and treat mismatches as cache misses. Tag-based purging invalidates all content_objects matching a given tag.

9. **Response to client** -- The content is served with appropriate Cache-Control headers. The client and any intermediate proxies can cache based on these headers.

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
      <svg viewBox="0 0 960 1720" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-2-2-title 25-content-delivery-network-2-2-desc">
        <title id="25-content-delivery-network-2-2-title">Data Flow</title>
        <desc id="25-content-delivery-network-2-2-desc">Architecture diagram for Data Flow illustrating relationships across Client DNS query, GeoDNS / Anycast routes to nearest L1 Edge POP, Evaluate routing_rules by priority: host + path match, Action? and 17 related compone</desc>
        <defs>
          <pattern id="25-content-delivery-network-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="25-content-delivery-network-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="25-content-delivery-network-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="25-content-delivery-network-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="25-content-delivery-network-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#25-content-delivery-network-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 388,104 V 117 Q 388,124 381,124 H 381 Q 374,124 374,131 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 378,244 V 256 Q 378,264 370,264 H 370 Q 362,264 362,272 V 332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 366,392 V 408 Q 366,416 374,416 H 472 Q 480,416 480,424 V 460" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#25-content-delivery-network-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,524 V 536 Q 449,544 441,544 H 256 Q 248,544 248,552 V 620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 484,524 V 552 Q 484,560 492,560 H 498 Q 506,560 506,568 V 620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 519,524 V 568 Q 519,576 527,576 H 732 Q 740,576 740,584 V 620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 744,680 V 692 Q 744,700 736,700 H 484 Q 476,700 476,708 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 457,808 V 820 Q 457,828 449,828 H 392 Q 384,828 384,836 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,808 V 836 Q 503,844 511,844 H 564 Q 572,844 572,852 V 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 549,956 V 968 Q 549,976 541,976 H 400 Q 392,976 392,984 V 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 595,956 V 984 Q 595,992 587,992 H 576 Q 568,992 568,1000 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 545,1104 V 1116 Q 545,1124 537,1124 H 404 Q 396,1124 396,1132 V 1184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 591,1104 V 1135 Q 591,1140 586,1140 H 585 Q 580,1140 580,1145 V 1184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 557,1248 V 1260 Q 557,1268 549,1268 H 378 Q 370,1268 370,1276 V 1328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 603,1248 V 1284 H 608 V 1328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 358,1384 V 1400 Q 358,1408 366,1408 H 480 Q 488,1408 488,1416 V 1452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,1512 V 1524 Q 472,1532 480,1532 H 484 Q 492,1532 492,1540 V 1576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 576,104 V 132 Q 576,140 584,140 H 592 Q 600,140 600,148 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 612,244 V 275 Q 612,280 607,280 H 607 Q 602,280 602,285 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 366,392 V 408 Q 366,416 374,416 H 472 Q 480,416 480,424 V 460"/>
        <rect class="dd-mask" x="312" y="525" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="348" y="534" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PASSTHROUGH</text>
        <rect class="dd-mask" x="514" y="584" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="593" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REDIRECT</text>
        <rect class="dd-mask" x="610" y="557" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="630" y="566" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE</text>
        <rect class="dd-mask" x="404" y="835" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="420" y="844" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIT</text>
        <rect class="dd-mask" x="520" y="825" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="834" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MISS</text>
        <rect class="dd-mask" x="454" y="957" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="470" y="966" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIT</text>
        <rect class="dd-mask" x="576" y="1008" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="594" y="1017" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MISS</text>
        <rect class="dd-mask" x="454" y="1105" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="470" y="1114" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIT</text>
        <rect class="dd-mask" x="588" y="1156" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="606" y="1165" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MISS</text>
        <rect class="dd-mask" x="448" y="1249" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="464" y="1258" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="616" y="1300" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="628" y="1309" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client DNS query, GeoDNS / Anycast routes, Content changes">
          <rect class="dd-mask" x="312" y="48" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="312" y="48" width="152" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="388" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client DNS query</text>
          <rect class="dd-mask" x="272" y="184" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="272" y="184" width="204" height="60" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="374" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GeoDNS / Anycast routes</text>
          <text class="dd-txt-muted" x="374" y="228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to nearest L1 Edge POP</text>
          <rect class="dd-mask" x="504" y="48" width="144" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="48" width="144" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="576" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content changes</text>
          <rect class="dd-mask" x="516" y="184" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="184" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="600" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Purge</text>
          <text class="dd-txt-muted" x="600" y="228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">increment purge_version</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Evaluate routing_rules, POPs lazily invalidate">
          <rect class="dd-mask" x="260" y="332" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="260" y="332" width="204" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="362" y="358" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evaluate routing_rules</text>
          <text class="dd-txt-muted" x="362" y="376" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">by priority: host + path match</text>
          <rect class="dd-mask" x="504" y="324" width="196" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="504" y="324" width="196" height="72" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="602" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">POPs lazily invalidate</text>
          <text class="dd-txt-muted" x="602" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on next request via version</text>
          <text class="dd-txt-muted" x="602" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">mismatch</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Action?, Forward directly to origin, Return redirect response">
          <rect class="dd-mask" x="404" y="460" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="460" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="466" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="475" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="503" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Action?</text>
          <rect class="dd-mask" x="136" y="620" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="136" y="620" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="248" y="652" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Forward directly to origin</text>
          <rect class="dd-mask" x="400" y="620" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="620" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="506" y="652" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return redirect response</text>
          <rect class="dd-mask" x="652" y="620" width="176" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="652" y="620" width="176" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="740" y="646" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Construct cache_key</text>
          <text class="dd-txt-muted" x="740" y="664" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">URL + vary header values</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: L1 cache hit?">
          <rect class="dd-mask" x="404" y="744" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="404" y="744" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="412" y="750" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="432" y="759" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="787" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L1 cache hit?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Serve from L1, L2 regional, Serve from L2">
          <rect class="dd-mask" x="312" y="892" width="144" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="892" width="144" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="384" y="918" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Serve from L1</text>
          <text class="dd-txt-muted" x="384" y="936" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Increment hit_count</text>
          <rect class="dd-mask" x="496" y="888" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="888" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="894" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="524" y="903" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="572" y="925" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L2 regional</text>
          <text class="dd-txt-muted" x="572" y="943" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">cache hit?</text>
          <rect class="dd-mask" x="316" y="1040" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="316" y="1040" width="136" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="384" y="1066" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Serve from L2</text>
          <text class="dd-txt-muted" x="384" y="1084" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cache at L1</text>
          <rect class="dd-mask" x="492" y="1036" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="492" y="1036" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="500" y="1042" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="520" y="1051" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="568" y="1073" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin shield</text>
          <text class="dd-txt-muted" x="568" y="1091" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">cache hit?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Serve from shield, Origin healthy?">
          <rect class="dd-mask" x="304" y="1184" width="160" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="304" y="1184" width="160" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="384" y="1210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Serve from shield</text>
          <text class="dd-txt-muted" x="384" y="1228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cache at L2 + L1</text>
          <rect class="dd-mask" x="504" y="1184" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="1184" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="1190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="532" y="1199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="580" y="1227" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin healthy?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Fetch from origin server, Serve stale content, Cache response at">
          <rect class="dd-mask" x="264" y="1328" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="1328" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="370" y="1360" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fetch from origin server</text>
          <rect class="dd-mask" x="516" y="1328" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="1328" width="176" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="1354" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Serve stale content</text>
          <text class="dd-txt-muted" x="604" y="1372" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or return error</text>
          <rect class="dd-mask" x="400" y="1452" width="160" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="400" y="1452" width="160" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1478" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache response at</text>
          <text class="dd-txt-muted" x="480" y="1496" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">shield, L2, and L1</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Serve to client with">
          <rect class="dd-mask" x="392" y="1576" width="180" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="392" y="1576" width="180" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1602" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Serve to client with</text>
          <text class="dd-txt-muted" x="482" y="1620" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cache-Control headers</text>
        </g>
        <line class="dd-rule" x1="40" y1="1668" x2="920" y2="1668" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1684" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1696" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1704" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-external" x="150" y="1696" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1704" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="270" y="1696" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1704" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="385" y="1696" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1704" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="505" y="1696" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1704" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

**Q: Why tiered caching instead of every POP going directly to origin?**
If you have 300 edge POPs and a popular asset expires, 300 simultaneous origin requests create a thundering herd. Tiered caching funnels these through ~20 L2 POPs and then a single origin shield, so the origin sees 1 request instead of 300. This is the most critical scalability feature of a CDN.

**Q: How does cache invalidation work at scale?**
Two strategies: (1) TTL-based expiration -- set short TTLs for dynamic content, long TTLs for static assets. (2) Active purge -- increment purge_version for immediate invalidation. Tag-based purging enables invalidating groups of related content with a single operation.

**Q: Why is the cache_key per-POP rather than global?**
Each POP manages its own cache independently. A global cache would require distributed consensus (slow) and would not reflect geographic locality. The cache_key includes vary header values so the same URL can have multiple cache entries (e.g., gzip vs brotli).

**Q: How do you handle cache stampede (thundering herd at a single POP)?**
Request coalescing: when multiple concurrent requests arrive at a POP for the same uncached URL, only one request goes to the next tier. The others wait and are served from the cache entry that the first request populates. This is implemented at the POP level, not in the data model, but is critical to mention.
