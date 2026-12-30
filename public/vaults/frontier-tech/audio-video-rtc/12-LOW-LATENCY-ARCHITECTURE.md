# Low-Latency Media Architecture

Modern users expect real-time interaction -- from live auctions and sports betting to
multiplayer gaming and telemedicine. Achieving low latency in media delivery requires
a deep understanding of every millisecond in the end-to-end pipeline. This guide
dissects the latency spectrum, identifies every source of delay, and provides
concrete techniques for building sub-second media systems.

---

## 1. The Latency Spectrum

Not every application needs sub-100ms latency. Choosing the right latency tier
determines the architecture, cost, and complexity of the system.

### Latency Tiers

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        LATENCY SPECTRUM                                    │
│                                                                            │
│  Ultra-Low    Real-Time     Low-Latency     Standard       Traditional     │
│  < 100ms      < 500ms       2-5s            10-30s         30-60s          │
│                                                                            │
│  ◄──────────── Interactive ──────────────►  ◄──── Near-Live ────►  ◄ VOD ► │
│                                                                            │
│  Trading      Video calls   LL-HLS          HLS/DASH       Satellite      │
│  Gaming       WebRTC        LL-DASH         Standard       Cable TV       │
│  Telemedicine Conferencing  CMAF            streaming      DVR            │
│  Auctions     Collaboration                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Detailed Tier Breakdown

| Tier                      | Latency   | Protocol               | Use Cases                                             | Trade-offs                                              |
| ------------------------- | --------- | ---------------------- | ----------------------------------------------------- | ------------------------------------------------------- |
| **Ultra-Low**             | < 100ms   | Custom UDP, SRT, Rist  | Financial trading, remote surgery, competitive gaming | High cost, limited scale, no ABR                        |
| **Real-Time**             | 100-500ms | WebRTC                 | Video calls, live auctions, interactive broadcasts    | Complex NAT traversal, limited to ~1000 viewers per SFU |
| **Low-Latency**           | 2-5s      | LL-HLS, LL-DASH, CMAF  | Sports betting, live Q&A, e-sports                    | Requires CDN support, partial segments                  |
| **Standard**              | 10-30s    | HLS, DASH              | Live TV, concerts, news                               | Simple CDN, good ABR, high quality                      |
| **Traditional Broadcast** | 30-60s    | MPEG-TS over satellite | Cable TV, satellite broadcast                         | Highest quality, massive scale, one-way only            |

### Choosing the Right Tier

```html preview title="Choosing the Right Tier"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Choosing the Right Tier</title>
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
      max-width: 1064px;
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
    svg { display: block; width: 100%; min-width: 1064px; }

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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Choosing the Right Tier</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1064 680" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-low-latency-architecture-0-0-title 12-low-latency-architecture-0-0-desc">
        <title id="12-low-latency-architecture-0-0-title">Choosing the Right Tier</title>
        <desc id="12-low-latency-architecture-0-0-desc">Architecture diagram for Choosing the Right Tier illustrating relationships across Two-way interaction required?, 1:1 or small group (&lt;= 6)?, WebRTC P2P (&lt; 500ms), Audience &gt; 10,000? and 7 related components.</desc>
        <defs>
          <pattern id="12-low-latency-architecture-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-low-latency-architecture-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-low-latency-architecture-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-low-latency-architecture-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-low-latency-architecture-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-low-latency-architecture-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 505,104 V 116 Q 505,124 497,124 H 436 Q 428,124 428,132 V 184" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-low-latency-architecture-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 393,248 V 264 Q 393,272 385,272 H 206 Q 198,272 198,280 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 463,248 V 280 Q 463,288 455,288 H 420 Q 412,288 412,296 V 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 386,428 V 440 Q 386,448 378,448 H 166 Q 158,448 158,456 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 438,428 V 456 Q 438,464 430,464 H 406 Q 398,464 398,472 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 559,104 V 132 Q 559,140 567,140 H 656 Q 664,140 664,148 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 638,252 V 304 H 642 V 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 606,428 V 472 Q 606,480 614,480 H 638 Q 646,480 646,488 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 670,428 V 488 Q 670,496 678,496 H 886 Q 894,496 894,504 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 690,252 V 312 Q 690,320 698,320 H 860 Q 868,320 868,328 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 505,104 V 116 Q 505,124 497,124 H 436 Q 428,124 428,132 V 184"/>
        <rect class="dd-mask" x="450" y="131" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="466" y="140" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="280" y="253" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="296" y="262" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="420" y="320" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="432" y="329" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="256" y="429" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="272" y="438" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="406" y="496" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="505" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="600" y="121" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="612" y="130" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="650" y="328" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="666" y="337" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="654" y="504" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="670" y="513" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="770" y="477" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="782" y="486" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="767" y="301" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="779" y="310" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Two-way interaction required?">
          <rect class="dd-mask" x="444" y="48" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="444" y="48" width="176" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="532" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Two-way interaction</text>
          <text class="dd-txt-ink" x="532" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">required?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 1:1 or small group (&lt;= 6)?, Real-time reaction important?">
          <rect class="dd-mask" x="316" y="184" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="316" y="184" width="224" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="324" y="190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="344" y="199" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="428" y="227" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1:1 or small group (&lt;= 6)?</text>
          <rect class="dd-mask" x="580" y="184" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="580" y="184" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="588" y="190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="608" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="664" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Real-time reaction</text>
          <text class="dd-txt-ink" x="664" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">important?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: WebRTC P2P (&lt; 500ms), Audience &gt; 10,000?, Audience needs CDN ABR?">
          <rect class="dd-mask" x="108" y="368" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="108" y="368" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="198" y="400" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebRTC P2P (&lt; 500ms)</text>
          <rect class="dd-mask" x="328" y="364" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="364" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="370" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="356" y="379" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="412" y="407" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Audience &gt; 10,000?</text>
          <rect class="dd-mask" x="536" y="364" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="536" y="364" width="204" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="544" y="370" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="564" y="379" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="638" y="407" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Audience needs CDN ABR?</text>
          <rect class="dd-mask" x="780" y="368" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="368" width="176" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="868" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Standard HLS / DASH</text>
          <text class="dd-txt-ink" x="868" y="408" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(10-30s)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: LL-HLS / LL-DASH + WebSocket Backchannel, WebRTC with Cascaded SFU, LL-">
          <rect class="dd-mask" x="64" y="540" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="540" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="158" y="565" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LL-HLS / LL-DASH +</text>
          <text class="dd-txt-ink" x="158" y="580" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebSocket Backchannel</text>
          <rect class="dd-mask" x="292" y="540" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="540" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="398" y="572" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebRTC with Cascaded SFU</text>
          <rect class="dd-mask" x="544" y="540" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="540" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="646" y="572" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LL-HLS / LL-DASH (2-5s)</text>
          <rect class="dd-mask" x="788" y="540" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="788" y="540" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="894" y="572" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SRT / RIST / WHEP (&lt; 1s)</text>
        </g>
        <line class="dd-rule" x1="40" y1="628" x2="1024" y2="628" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="644" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="656" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="664" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="656" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="664" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="275" y="656" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="664" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

## 2. Sources of Latency

Every millisecond in the media pipeline has a source. Understanding the full
end-to-end path is essential for systematic optimization.

### End-to-End Pipeline

```html preview title="End-to-End Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>End-to-End Pipeline</title>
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
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>End-to-End Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-low-latency-architecture-1-1-title 12-low-latency-architecture-1-1-desc">
        <title id="12-low-latency-architecture-1-1-title">End-to-End Pipeline</title>
        <desc id="12-low-latency-architecture-1-1-desc">Steps diagram for End-to-End Pipeline illustrating relationships across T1: Camera Capture 16 ms (60fps), T2: Hardware Encode 30 ms (0 B-frames), T3: SFU Server 10 ms (Forwarding), T4: Network + Jitter Buf 100 ms + 20 ms</desc>
        <defs>
          <pattern id="12-low-latency-architecture-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-low-latency-architecture-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-low-latency-architecture-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-low-latency-architecture-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-low-latency-architecture-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-low-latency-architecture-1-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: T1: Camera Capture">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T1: Camera Capture</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">16 ms (60fps)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: T2: Hardware Encode">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T2: Hardware Encode</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">30 ms (0 B-frames)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: T3: SFU Server">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T3: SFU Server</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">10 ms (Forwarding)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: T4: Network + Jitter Buf">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T4: Network + Jitter Buf</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">100 ms + 20 ms</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: T5: HW Decode + Render">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T5: HW Decode + Render</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">16 ms + 8 ms = ~200 ms Total</text>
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

### 2.1 Capture Latency

| Factor            | Latency                      | Notes                                    |
| ----------------- | ---------------------------- | ---------------------------------------- |
| Sensor readout    | 1-15ms                       | Rolling shutter vs global shutter        |
| Frame interval    | 16ms at 60fps, 33ms at 30fps | Higher fps = lower per-frame latency     |
| Camera processing | 1-5ms                        | White balance, exposure, noise reduction |
| USB/HDMI transfer | 1-5ms                        | Depends on interface and resolution      |

**Optimization**: Use 60fps capture, disable unnecessary camera processing,
prefer HDMI capture cards with passthrough mode.

### 2.2 Encoding Latency

This is often the **largest controllable source of latency**.

```
Encoding Latency Components:

┌─────────────────────────────────────────────────────┐
│                ENCODER PIPELINE                      │
│                                                      │
│  Input Frame                                         │
│      │                                               │
│      ▼                                               │
│  ┌──────────┐                                        │
│  │ Lookahead│ 0-40 frames buffered for              │
│  │  Buffer  │ rate control decisions                 │
│  └────┬─────┘                                        │
│       ▼                                              │
│  ┌──────────┐                                        │
│  │ B-frame  │ Reordering delay:                      │
│  │ Reorder  │ Each B-frame adds 1 frame delay        │
│  └────┬─────┘                                        │
│       ▼                                              │
│  ┌──────────┐                                        │
│  │  Encode  │ Actual compression                     │
│  │  Process │ SW: 5-50ms, HW: 1-5ms per frame       │
│  └────┬─────┘                                        │
│       ▼                                              │
│  ┌──────────┐                                        │
│  │  Output  │ NAL unit / packet assembly              │
│  │  Buffer  │                                        │
│  └──────────┘                                        │
└─────────────────────────────────────────────────────┘

Latency impact by encoder setting:
  Lookahead = 0:        0ms additional
  Lookahead = 40:       40 * 33ms = 1,320ms at 30fps!
  B-frames = 0:         0ms additional
  B-frames = 3:         3 * 33ms = ~100ms at 30fps
  Zerolatency preset:   Eliminates all buffering
```

| Encoder Setting | Standard             | Low-Latency                 |
| --------------- | -------------------- | --------------------------- |
| Preset          | `medium` / `slow`    | `ultrafast` / `zerolatency` |
| B-frames        | 3-5                  | 0                           |
| Lookahead       | 20-40 frames         | 0                           |
| GOP size        | 2-10 seconds         | 0.5-2 seconds               |
| Rate control    | 2-pass VBR           | CBR or capped VBR           |
| Slices          | 1                    | Multiple (parallel decode)  |
| Encoder type    | Software (x264/x265) | Hardware (NVENC, QSV, VPU)  |

### 2.3 Network Latency

```
Network Latency Components:

┌──────────────────────────────────────────────────────────┐
│                                                          │
│  Propagation delay:   Physical distance / speed of light │
│                       ~5ms per 1000km in fiber           │
│                                                          │
│  Serialization:       Packet size / link bandwidth       │
│                       1500B on 100Mbps = 0.12ms          │
│                                                          │
│  Queuing:             Router/switch buffer wait time     │
│                       0-100ms+ under congestion          │
│                                                          │
│  Processing:          Router forwarding decision         │
│                       ~0.01ms per hop                    │
│                                                          │
│  Jitter:              Variation in packet arrival times  │
│                       0-50ms typical                     │
│                                                          │
│  Packet loss:         Requires retransmission (ARQ)      │
│                       Each retransmit adds 1 RTT         │
│                                                          │
└──────────────────────────────────────────────────────────┘

Typical one-way latencies:
  Same data center:     0.5ms
  Same region:          5-20ms
  Cross-continent:      50-100ms
  Intercontinental:     100-200ms
  Satellite (GEO):      250-300ms
  Satellite (LEO):      20-40ms
```

### 2.4 Buffering Latency

| Buffer Type          | Purpose                        | Typical Size | Impact                          |
| -------------------- | ------------------------------ | ------------ | ------------------------------- |
| Jitter buffer        | Smooth packet timing variation | 20-200ms     | Directly adds to latency        |
| ABR buffer           | Adaptive bitrate switching     | 3-30 seconds | Major latency contributor       |
| De-interleave buffer | Reorder out-of-order packets   | 0-100ms      | Necessary for reliable delivery |
| Decode buffer        | DTS/PTS reordering             | 0-100ms      | Depends on B-frames             |
| Render buffer        | Vsync alignment                | 0-16ms       | One frame at 60fps              |

### 2.5 Decoding and Rendering Latency

```
Decoding Pipeline:

  Bitstream → NAL Parse → Entropy Decode → Inverse Transform
     │            │              │                 │
     1ms          1ms            2ms               2ms
                                                   │
                                    ┌──────────────┘
                                    ▼
                              Motion Comp → Deblock → Output Frame
                                  │            │          │
                                  3ms           2ms       1ms

  Total decode: 5-15ms (hardware), 10-50ms (software)

Rendering Pipeline:

  Decoded Frame → Color Convert → Scale → Composite → VSync → Display
       │              │            │          │          │         │
       0ms            1ms          1ms        1ms      0-16ms    1-5ms

  Display response time: 1ms (OLED) to 15ms (LCD)
```

---

## 3. Low-Latency HLS (LL-HLS)

Apple introduced LL-HLS in 2019 to reduce HLS latency from 15-30 seconds to 2-5 seconds
while maintaining CDN compatibility and ABR.

### Key Innovations

```
Traditional HLS vs LL-HLS:

Traditional HLS:
  Segment duration: 6s
  Playlist reload: every 6s
  Player buffer: 3 segments = 18s
  Total latency: ~25-30s

  Timeline:
  ┌──────┐┌──────┐┌──────┐┌──────┐
  │ Seg1 ││ Seg2 ││ Seg3 ││ Seg4 │  ← 6s segments
  └──────┘└──────┘└──────┘└──────┘

LL-HLS:
  Segment duration: 6s (same!)
  Partial segment: 200ms - 1s
  Playlist reload: per partial segment
  Player buffer: 2-4 partial segments
  Total latency: ~2-4s

  Timeline:
  ┌──────────────────────────────┐
  │           Segment 1          │
  │ ┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐   │  ← Partial segments
  │ │P1││P2││P3││P4││P5││P6│   │     within each segment
  │ └──┘└──┘└──┘└──┘└──┘└──┘   │
  └──────────────────────────────┘
```

### 3.1 Partial Segments (EXT-X-PART)

Partial segments allow the player to begin playback before a full segment
is complete.

```
#EXTM3U
#EXT-X-TARGETDURATION:6
#EXT-X-SERVER-CONTROL:CAN-BLOCK-RELOAD=YES,PART-HOLD-BACK=1.0
#EXT-X-PART-INF:PART-TARGET=0.33334

#EXTINF:6.00000,
segment0.m4s
#EXTINF:6.00000,
segment1.m4s

#EXT-X-PART:DURATION=0.33334,URI="segment2.0.m4s"
#EXT-X-PART:DURATION=0.33334,URI="segment2.1.m4s"
#EXT-X-PART:DURATION=0.33334,URI="segment2.2.m4s"
#EXT-X-PART:DURATION=0.33334,URI="segment2.3.m4s"
#EXT-X-PRELOAD-HINT:TYPE=PART,URI="segment2.4.m4s"
```

**Key rules for partial segments:**

- PART-TARGET should be roughly 1/6 of the target segment duration
- Maximum part duration is the segment target duration
- Each partial segment must be independently decodable (if it contains a keyframe)
- The last partial in a segment can be shorter than PART-TARGET

### 3.2 Blocking Playlist Reload

Instead of polling on a timer, the player requests the playlist with a
query parameter indicating the minimum sequence it expects. The server
holds the connection (HTTP long poll) until that data is available.

```
Request Flow:

Player                              Server
  │                                    │
  │ GET playlist.m3u8                  │
  │    ?_HLS_msn=5&_HLS_part=3        │
  │ ──────────────────────────────►    │
  │                                    │
  │    (server blocks until            │
  │     segment 5, part 3 is ready)    │
  │                                    │
  │ ◄────────────────────────────────  │
  │    200 OK (playlist with part 3)   │
  │                                    │
  │ GET segment5.3.m4s                 │
  │ ──────────────────────────────►    │
  │ ◄────────────────────────────────  │
  │    200 OK (partial segment data)   │
  │                                    │

Query parameters:
  _HLS_msn   = Media Sequence Number (which segment)
  _HLS_part  = Partial segment index within that segment
  _HLS_skip  = Request delta playlist update (v2: YES, v3: DATERANGES)
```

### 3.3 Preload Hints (EXT-X-PRELOAD-HINT)

Preload hints tell the player about the _next_ partial segment that has
not yet been produced. The player can issue a request for it immediately,
and the server responds as soon as the data is available.

```
Preload Hint Flow:

  Time ──────────────────────────────────────►

  Server:   [Part 3 produced] ........... [Part 4 produced]
                                              │
  Playlist:  #EXT-X-PRELOAD-HINT:             │
             TYPE=PART,URI="seg.4.m4s"        │
                    │                          │
  Player:    GET seg.4.m4s ──────► (blocks) ──► Response
             (issued immediately)

  Result: Zero wasted time between part availability and player receipt
```

### 3.4 Delta Updates (EXT-X-SKIP)

For long-running streams, playlists grow large. Delta updates allow the
player to request only changes since its last fetch.

```
Full Playlist (500+ lines):
  #EXTM3U
  #EXT-X-TARGETDURATION:6
  ...
  #EXTINF:6.00000,
  segment497.m4s
  #EXTINF:6.00000,
  segment498.m4s
  #EXTINF:6.00000,
  segment499.m4s
  #EXT-X-PART:DURATION=0.33334,URI="segment500.0.m4s"
  ...

Delta Playlist (request with _HLS_skip=YES):
  #EXTM3U
  #EXT-X-TARGETDURATION:6
  #EXT-X-SKIP:SKIPPED-SEGMENTS=497
  #EXTINF:6.00000,
  segment498.m4s
  #EXTINF:6.00000,
  segment499.m4s
  #EXT-X-PART:DURATION=0.33334,URI="segment500.0.m4s"
  ...

  Bandwidth savings: ~90% reduction in playlist size
```

### 3.5 LL-HLS Protocol Walkthrough

```
Complete LL-HLS Session:

1. Player fetches multivariant playlist
   GET master.m3u8 → Returns rendition list with PART-HOLD-BACK

2. Player selects rendition, fetches media playlist
   GET video_720p.m3u8 → Returns playlist with EXT-X-PART tags

3. Player calculates live edge:
   live_edge = last_MSN - PART-HOLD-BACK / PART-TARGET
   Start playback at live_edge

4. Player begins blocking reload loop:
   a. Request playlist: GET video_720p.m3u8?_HLS_msn=N&_HLS_part=P
   b. Server blocks until part P of segment N is ready
   c. Server responds with updated playlist
   d. Player downloads new partial segment
   e. Player issues preload hint request for next part
   f. Repeat from (a) with incremented part number

5. ABR adaptation:
   - Monitor download speed of partial segments
   - Switch rendition if bandwidth changes
   - Maintain PART-HOLD-BACK buffer minimum

6. Segment completion:
   - When all parts of segment N are received,
     player can discard individual parts
   - Full segment may be cached by CDN for DVR
```

---

## 4. Low-Latency DASH (LL-DASH)

LL-DASH uses CMAF (Common Media Application Format) with chunked transfer
encoding to achieve latencies comparable to LL-HLS.

### 4.1 CMAF Chunks

CMAF defines a common segment format usable by both HLS and DASH. A CMAF
segment consists of multiple CMAF chunks, each independently decodable.

```
CMAF Segment Structure:

┌─────────────────────────────────────────────────────┐
│                    CMAF Segment                      │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐       │
│  │ Chunk  │ │ Chunk  │ │ Chunk  │ │ Chunk  │       │
│  │   1    │ │   2    │ │   3    │ │   4    │       │
│  │ (moof  │ │ (moof  │ │ (moof  │ │ (moof  │       │
│  │  +mdat)│ │  +mdat)│ │  +mdat)│ │  +mdat)│       │
│  └────────┘ └────────┘ └────────┘ └────────┘       │
│                                                      │
│  Each chunk = one moof + one mdat box                │
│  Each chunk can be decoded independently             │
│  Chunk duration: 100ms - 500ms typical               │
└─────────────────────────────────────────────────────┘

File structure (fMP4):
  [ftyp] [moov] [moof1][mdat1] [moof2][mdat2] [moof3][mdat3] ...
          │       └──chunk 1──┘  └──chunk 2──┘  └──chunk 3──┘
          │
          └─ Initialization segment (sent once)
```

### 4.2 Chunked Transfer Encoding

The server sends each CMAF chunk as it is produced using HTTP/1.1 chunked
transfer encoding or HTTP/2 data frames.

```
HTTP Chunked Transfer:

Client                                   Server
  │                                         │
  │ GET /segment5.m4s                       │
  │ ───────────────────────────────────►    │
  │                                         │
  │ HTTP/1.1 200 OK                         │
  │ Transfer-Encoding: chunked              │
  │ ◄───────────────────────────────────    │
  │                                         │
  │ [chunk 1 data: moof+mdat]              │ ← Available immediately
  │ ◄───────────────────────────────────    │
  │                                         │
  │     (500ms pause while encoding)        │
  │                                         │
  │ [chunk 2 data: moof+mdat]              │ ← Sent as produced
  │ ◄───────────────────────────────────    │
  │                                         │
  │ [chunk 3 data: moof+mdat]              │
  │ ◄───────────────────────────────────    │
  │                                         │
  │ [chunk 4 data: moof+mdat]              │
  │ 0\r\n (end of chunked transfer)        │
  │ ◄───────────────────────────────────    │

Key advantage: Single HTTP request receives an entire segment
               as a stream of CMAF chunks
```

### 4.3 availabilityTimeOffset (ATO)

The MPD (Media Presentation Description) signals when segments become
available using `availabilityTimeOffset`. This tells the player it can
request the _current_ segment before it is fully produced.

```xml
<SegmentTemplate
    timescale="90000"
    duration="540000"
    availabilityTimeOffset="5.5"
    media="segment$Number$.m4s"
    startNumber="1" />

<!--
  Segment duration: 540000/90000 = 6 seconds
  ATO = 5.5 seconds

  Without ATO: Player requests segment at wallclock = segment_end_time
  With ATO:    Player requests segment at wallclock = segment_end_time - 5.5s
               = segment_start_time + 0.5s

  This means the player can request the segment just 500ms after
  the segment starts being produced, receiving chunks as they arrive.
-->
```

### 4.4 DASH-IF Low-Latency Guidelines

The DASH Industry Forum specifies additional requirements:

```
LL-DASH Requirements (DASH-IF IOP v5):

1. CMAF chunks with chunk duration <= 500ms
2. Chunked transfer encoding for segment delivery
3. availabilityTimeOffset in MPD for early request
4. ServiceDescription element with latency targets:

   <ServiceDescription>
     <Latency target="3500" max="6000" min="2000" />
     <PlaybackRate max="1.04" min="0.96" />
   </ServiceDescription>

5. Player uses playback rate adjustment (0.96x - 1.04x)
   to maintain target latency without rebuffering

6. UTC timing source for clock synchronization:
   <UTCTiming schemeIdUri="urn:mpeg:dash:utc:http-xsdate:2014"
              value="https://time.example.com/now" />
```

### 4.5 LL-HLS vs LL-DASH Comparison

| Feature              | LL-HLS                          | LL-DASH                                  |
| -------------------- | ------------------------------- | ---------------------------------------- |
| Segment format       | fMP4 (CMAF)                     | fMP4 (CMAF)                              |
| Sub-segment unit     | Partial Segment                 | CMAF Chunk                               |
| Delivery mechanism   | Separate HTTP request per part  | Chunked transfer in single request       |
| Manifest update      | Blocking playlist reload        | Polling or WebSocket for MPD updates     |
| Early availability   | Preload hints                   | availabilityTimeOffset                   |
| CDN friendliness     | Excellent (separate objects)    | Good (requires chunked encoding support) |
| ABR signaling        | Multivariant playlist           | MPD AdaptationSet                        |
| Typical latency      | 2-4s                            | 2-3s                                     |
| Apple device support | Native                          | Requires third-party player              |
| Browser support      | Safari (native), others via MSE | All via MSE (dash.js, Shaka)             |

---

## 5. WebRTC for Live Streaming

WebRTC was designed for peer-to-peer video calling but is increasingly used for
broadcast-scale low-latency streaming via WHIP and WHEP.

### 5.1 WebRTC Architecture for Broadcast

```
Traditional WebRTC (P2P):
  Peer A ◄──────── SRTP ────────► Peer B
  (Limited to ~4-6 peers in a mesh)

Broadcast WebRTC Architecture:

  ┌──────────┐   WHIP    ┌──────────┐   WHEP    ┌──────────┐
  │ Publisher│──────────►│   SFU    │──────────►│ Viewer 1 │
  │ (Camera) │  (Ingest) │  Cluster │ (Egress)  │          │
  └──────────┘           │          │           └──────────┘
                         │          │──────────► Viewer 2
                         │          │──────────► Viewer 3
                         │          │──────────► ...
                         │          │──────────► Viewer N
                         └──────────┘

  For massive scale:

  Publisher ──► Regional SFU ──► Cascaded SFUs ──► Edge SFUs ──► Viewers
                    │                  │                │
                    └──────────────────┘                │
                    Internal backbone                   │
                    (low-latency interconnect)          │
                                                       └── Last mile
                                                           to viewers
```

### 5.2 WHIP (WebRTC HTTP Ingest Protocol)

WHIP standardizes how publishers send media to a server using WebRTC,
replacing proprietary signaling protocols.

```
WHIP Ingest Flow:

Publisher                              WHIP Endpoint
    │                                       │
    │  POST /whip/endpoint                  │
    │  Content-Type: application/sdp        │
    │  Body: SDP Offer                      │
    │  ─────────────────────────────────►   │
    │                                       │
    │  201 Created                          │
    │  Content-Type: application/sdp        │
    │  Location: /whip/session/abc123       │
    │  Body: SDP Answer                     │
    │  ◄─────────────────────────────────   │
    │                                       │
    │  ICE Candidates (via Trickle ICE)     │
    │  PATCH /whip/session/abc123           │
    │  Content-Type: application/            │
    │    trickle-ice-sdpfrag                │
    │  ─────────────────────────────────►   │
    │                                       │
    │  ═══════════ DTLS + SRTP ═══════════ │
    │  (Media flows over established        │
    │   WebRTC connection)                  │
    │                                       │

WHIP is simple:
  - Single POST to create session
  - Standard SDP offer/answer
  - Optional PATCH for trickle ICE
  - DELETE to end session
  - No WebSocket signaling server needed
```

### 5.3 WHEP (WebRTC HTTP Egress Protocol)

WHEP is the viewer-side counterpart to WHIP. It standardizes how clients
subscribe to a WebRTC media stream.

```
WHEP Playback Flow:

Viewer                                WHEP Endpoint
    │                                       │
    │  POST /whep/endpoint                  │
    │  Content-Type: application/sdp        │
    │  Body: SDP Offer                      │
    │  ─────────────────────────────────►   │
    │                                       │
    │  201 Created                          │
    │  Content-Type: application/sdp        │
    │  Location: /whep/session/xyz789       │
    │  Body: SDP Answer                     │
    │  ◄─────────────────────────────────   │
    │                                       │
    │  ═══════════ DTLS + SRTP ═══════════ │
    │  (Receive-only media flow)            │
    │                                       │

Key differences from WHIP:
  - Viewer sends SDP offer with recvonly media
  - Server responds with sendonly media
  - No media upload from viewer
  - Optional: server-sent events for stream state
```

### 5.4 Complete WHIP-SFU-WHEP Pipeline

```
┌───────────────────────────────────────────────────────────────┐
│                    PRODUCTION ARCHITECTURE                     │
│                                                               │
│  ┌─────────┐     ┌─────────────────────────────────┐         │
│  │ OBS /   │     │         Media Server             │         │
│  │ Browser │     │  ┌───────┐    ┌───────┐         │         │
│  │ Encoder │─WHIP─►│ WHIP  │───►│  SFU  │─────────┤         │
│  └─────────┘     │  │Ingest │    │ Core  │         │         │
│                  │  └───────┘    └───┬───┘         │         │
│                  │                   │              │         │
│                  │         ┌─────────┤              │         │
│                  │         │         │              │         │
│                  │    ┌────▼──┐ ┌────▼──┐          │         │
│                  │    │ WHEP  │ │ WHEP  │          │         │
│                  │    │Egress │ │Egress │          │         │
│                  │    └───┬───┘ └───┬───┘          │         │
│                  └────────┼─────────┼──────────────┘         │
│                           │         │                         │
│                     ┌─────▼──┐ ┌────▼───┐                    │
│                     │Viewer 1│ │Viewer 2│  ... Viewer N      │
│                     └────────┘ └────────┘                    │
│                                                               │
│  Optional: Transcode branch for HLS/DASH fallback            │
│                                                               │
│  SFU Core ──► Transcoder ──► HLS Packager ──► CDN            │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

### 5.5 Scaling WebRTC to Broadcast

| Challenge            | Solution                                                |
| -------------------- | ------------------------------------------------------- |
| SFU CPU limits       | Cascade SFUs: publisher SFU forwards to N edge SFUs     |
| Geographic latency   | Deploy SFUs in regional PoPs; anycast routing           |
| Viewer scale (>100K) | Hybrid: WebRTC for ultra-low, LL-HLS fallback for scale |
| NAT traversal        | TURN server fleet with geographic distribution          |
| Bandwidth cost       | Simulcast from publisher; SFU selects appropriate layer |

---

## 6. Encoding for Low Latency

Encoder configuration is the most impactful tuning for latency reduction.

### 6.1 FFmpeg Low-Latency Presets

```bash
# Ultra-low-latency H.264 encoding (software)
ffmpeg -i /dev/video0 \
  -c:v libx264 \
  -preset ultrafast \
  -tune zerolatency \
  -profile:v baseline \
  -level 3.1 \
  -b:v 2500k \
  -maxrate 2500k \
  -bufsize 2500k \
  -g 30 \
  -keyint_min 30 \
  -sc_threshold 0 \
  -bf 0 \
  -refs 1 \
  -rc-lookahead 0 \
  -x264-params "nal-hrd=cbr:force-cfr=1:sliced-threads=1" \
  -f rtp rtp://server:5004

# NVIDIA NVENC low-latency encoding (hardware)
ffmpeg -i /dev/video0 \
  -c:v h264_nvenc \
  -preset p1 \
  -tune ll \
  -profile:v baseline \
  -b:v 4000k \
  -maxrate 4000k \
  -bufsize 4000k \
  -g 30 \
  -bf 0 \
  -zerolatency 1 \
  -rc cbr \
  -delay 0 \
  -f rtp rtp://server:5004

# Low-latency AV1 (SVT-AV1)
ffmpeg -i /dev/video0 \
  -c:v libsvtav1 \
  -preset 12 \
  -svtav1-params "pred-struct=1:lookahead=0:enable-overlays=0" \
  -b:v 2000k \
  -g 30 \
  -f rtp rtp://server:5004
```

### 6.2 Encoder Parameter Reference

```
Parameter Impact Matrix:

Parameter          │ Latency Impact │ Quality Impact │ Bitrate Impact
───────────────────┼────────────────┼────────────────┼───────────────
B-frames = 0       │ -100ms         │ -5-10% PSNR   │ +10-15%
Lookahead = 0      │ -500-1300ms    │ -3-8% PSNR    │ +5-10%
Zerolatency tune   │ -200ms         │ -10-15% PSNR  │ +15-20%
Short GOP (1s)     │ -0ms*          │ -2% PSNR      │ +5-8%
CBR rate control   │ -100ms         │ -5% PSNR      │ +10%
Ultrafast preset   │ -50ms encode   │ -20-30% PSNR  │ +30-40%
Hardware encoder   │ -30ms encode   │ -10-15% PSNR  │ +15-20%
Multiple slices    │ -5ms decode    │ -1% PSNR      │ +1-2%

* Short GOP does not reduce latency directly but reduces
  recovery time after packet loss (join latency)
```

### 6.3 Simulcast vs SVC

```
Simulcast (WebRTC):
  Encoder produces multiple independent streams:

  ┌────────────┐    ┌─────────────────┐
  │            │───►│ 720p @ 2.5 Mbps │  (High)
  │   Camera   │───►│ 360p @ 800 Kbps │  (Medium)
  │            │───►│ 180p @ 200 Kbps │  (Low)
  └────────────┘    └─────────────────┘

  SFU selects which stream to forward per viewer

SVC (Scalable Video Coding):
  Single encoder produces layered stream:

  ┌────────────┐    ┌─────────────────────────────┐
  │            │───►│ Base Layer (180p @ 200 Kbps) │
  │   Camera   │    │ + Spatial Layer 1 (+600 Kbps)│
  │            │    │ + Spatial Layer 2 (+1.7 Mbps)│
  └────────────┘    └─────────────────────────────┘

  SFU drops higher layers for bandwidth-constrained viewers
  Advantage: seamless quality switching, lower encoding CPU
  Supported: VP9 SVC, AV1 SVC
```

---

## 7. Network Optimization

### 7.1 QUIC and HTTP/3 for Streaming

```
QUIC Advantages for Media:

┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  TCP Problems for Streaming:                                │
│    1. Head-of-line blocking: one lost packet blocks all     │
│    2. Slow start: takes multiple RTTs to reach capacity     │
│    3. Connection setup: TCP + TLS = 2-3 RTTs                │
│    4. No multiplexing: HTTP/2 streams still share TCP       │
│                                                             │
│  QUIC Solutions:                                            │
│    1. Independent streams: loss in one stream does not      │
│       block others                                          │
│    2. 0-RTT connection setup (resumed connections)          │
│    3. 1-RTT initial setup (TLS 1.3 integrated)             │
│    4. True multiplexing at transport layer                  │
│    5. Connection migration (network switch without          │
│       re-establishing connection)                           │
│                                                             │
│  Latency savings:                                           │
│    Connection setup: 200-300ms → 0-100ms                    │
│    HOL blocking: 50-500ms → 0ms per occurrence              │
│    Network switch: 1-5s → 0ms                               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 BBR Congestion Control

```
BBR vs CUBIC for media:

CUBIC (loss-based):
  - Increases send rate until packet loss occurs
  - Halves window on loss → sharp throughput drops
  - Fills buffers → adds latency (bufferbloat)

BBR (model-based):
  - Estimates bottleneck bandwidth and min RTT
  - Maintains throughput without filling buffers
  - Much lower queuing delay

  Throughput over time:

  CUBIC:  ╱╲   ╱╲   ╱╲   ╱╲      (sawtooth pattern)
         ╱  ╲ ╱  ╲ ╱  ╲ ╱  ╲
        ╱    ╳    ╳    ╳    ╲

  BBR:   ─────────────────────     (stable throughput)
                                   (lower latency)

BBR is preferred for:
  - Live streaming (consistent bitrate)
  - WebRTC (predictable bandwidth)
  - Any latency-sensitive application
```

### 7.3 Forward Error Correction (FEC) vs ARQ

```
ARQ (Automatic Repeat reQuest):
  Sender                    Receiver
    │ ── Packet 1 ─────────► │ ✓
    │ ── Packet 2 ─────× ──  │ ✗ (lost)
    │ ── Packet 3 ─────────► │ ✓
    │                         │
    │ ◄── NACK for Pkt 2 ──  │
    │ ── Packet 2 (retx) ──► │ ✓
    │                         │
  Latency cost: 1 RTT per retransmission
  Best for: low packet loss, low RTT

FEC (Forward Error Correction):
  Sender                    Receiver
    │ ── Packet 1 ─────────► │ ✓
    │ ── Packet 2 ─────× ──  │ ✗ (lost)
    │ ── Packet 3 ─────────► │ ✓
    │ ── FEC Pkt ──────────► │ ✓ (recovers Pkt 2)
    │                         │
  Latency cost: 0 extra RTTs
  Bandwidth cost: ~10-50% overhead
  Best for: high packet loss, high RTT

Hybrid (WebRTC approach):
  - Use FEC for audio (critical, small packets)
  - Use NACK-based retransmission for video
  - Add FEC when RTT > 100ms or loss > 5%
  - WebRTC uses FlexFEC (RFC 8627)

  Effective loss rate with FEC:
    Original loss: 5%
    FEC overhead:  20% (1 FEC packet per 5 media packets)
    Effective loss: ~0.2% (recoverable losses eliminated)

    Reed-Solomon FEC can recover k of n packets:
    e.g., any 10 of 13 packets → recover original 10
```

### 7.4 Multipath and Bonded Connections

```
Bonded Connection Architecture:

┌──────────────┐     ┌─────────────────┐     ┌──────────────┐
│              │     │   Bonding       │     │              │
│   Encoder    ├─WiFi─►   Aggregator   ├────►│   Server     │
│              ├─LTE──►   (e.g., Zixi  │     │              │
│              ├─5G───►    Haivision)   │     │              │
│              │     │                 │     │              │
└──────────────┘     └─────────────────┘     └──────────────┘

Benefits:
  - Aggregate bandwidth: WiFi(50Mbps) + LTE(30Mbps) = 80Mbps
  - Redundancy: if WiFi drops, LTE maintains stream
  - Lower latency: use fastest path for each packet

Used by:
  - Mobile live streaming (news crews, sports)
  - Remote production (contribution feeds)
  - Disaster recovery (cellular backup)
```

---

## 8. Jitter Buffer Design

The jitter buffer is the critical component that trades latency for smoothness.

### 8.1 Fixed vs Adaptive Jitter Buffer

```
Fixed Jitter Buffer:
  Set delay = constant (e.g., 100ms)

  Packet arrival:   .  .   .  . .   .    .  .
  Buffer output:    |  |  |  |  |  |  |  |  |
                    └──100ms delay──┘

  Problem: Too large → unnecessary latency
           Too small → underruns and glitches

Adaptive Jitter Buffer:
  Delay adjusts based on observed jitter

  High jitter period:
  Packet arrival:   . .     .   .  .      . .
  Buffer output:    |  |   |   |  |   |  |  |  (larger buffer)
                    └──150ms──┘

  Low jitter period:
  Packet arrival:   . . . . . . . . . . .
  Buffer output:    | | | | | | | | | | |  (smaller buffer)
                    └─50ms┘

  Algorithm:
    target_delay = percentile(inter_arrival_jitter, 95th)
    target_delay = max(target_delay, min_buffer)
    target_delay = min(target_delay, max_buffer)

    Adjust gradually:
      if (actual_delay > target_delay + threshold)
        speed_up_playout()    // drop frame or accelerate
      if (actual_delay < target_delay - threshold)
        slow_down_playout()   // duplicate frame or decelerate
```

### 8.2 NetEQ: WebRTC's Jitter Buffer

```
NetEQ Architecture (Audio):

┌────────────────────────────────────────────────────────────┐
│                         NetEQ                              │
│                                                            │
│  ┌──────────┐   ┌──────────┐   ┌──────────────────────┐  │
│  │  Packet  │   │  Delay   │   │    DSP Operations    │  │
│  │  Buffer  │──►│  Manager │──►│                      │  │
│  │ (sorted  │   │ (target  │   │  Normal:   play as-is│  │
│  │  by seq) │   │  delay   │   │  Expand:   stretch   │  │
│  └──────────┘   │  calc)   │   │  Merge:    time-scale│  │
│                 └──────────┘   │  Accelerate: speed up│  │
│                                │  Preemptive: slow down│  │
│                                │  CNG:    comfort noise│  │
│                                └──────────────────────┘  │
│                                                            │
│  Decision logic per 10ms audio frame:                      │
│    1. Check packet buffer for next expected packet          │
│    2. If available and on-time → Normal play               │
│    3. If available but late → Accelerate to catch up       │
│    4. If missing → Expand (PLC - Packet Loss Concealment)  │
│    5. If buffer growing → Accelerate to reduce delay       │
│    6. If buffer shrinking → Preemptive expand              │
│                                                            │
│  Target delay calculation:                                 │
│    histogram of inter-arrival times over last 2 seconds    │
│    target = value at 95th percentile                       │
│    filtered with exponential moving average                │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

### 8.3 Audio vs Video Jitter Handling

```
Audio jitter buffer:
  - Frame size: 10-20ms (Opus uses 20ms)
  - Very sensitive to gaps (audible clicks/pops)
  - PLC can generate ~80ms of concealment
  - Time-stretching (WSOLA) for rate adjustment
  - Typical buffer: 40-200ms

Video jitter buffer:
  - Frame size: 16-33ms (30-60 fps)
  - Less sensitive to individual frame drops
  - Can freeze on last frame during gaps
  - Frame skipping for catch-up
  - Typical buffer: 0-200ms
  - Must handle frame reordering (if B-frames used)

Lip Sync:
  - Audio is the reference clock
  - Video is adjusted to match audio timing
  - Acceptable A/V sync: +/- 40ms
  - Noticeable desync: > 80ms
  - Unwatchable: > 200ms

  Sync mechanism:
    audio_pts = jitter_buffer.audio.current_pts()
    video_pts = jitter_buffer.video.current_pts()
    drift = video_pts - audio_pts

    if drift > 40ms:
      drop_video_frame()      // video ahead, drop to slow down
    elif drift < -40ms:
      repeat_video_frame()    // video behind, repeat to catch up
```

---

## 9. Congestion Control for Real-Time Media

Unlike file transfer, real-time media cannot retransmit extensively or
buffer deeply. Congestion control must react quickly and avoid
over-buffering.

### 9.1 GCC (Google Congestion Control)

```
GCC Architecture:

┌──────────────────────────────────────────────────────────────┐
│                 Google Congestion Control                     │
│                                                              │
│  ┌────────────────────┐    ┌────────────────────┐           │
│  │   Delay-based      │    │    Loss-based      │           │
│  │   Estimator        │    │    Estimator       │           │
│  │                    │    │                    │           │
│  │  Measures inter-   │    │  If loss > 10%:    │           │
│  │  arrival time      │    │    decrease by     │           │
│  │  variation         │    │    (1 - loss/2)    │           │
│  │                    │    │                    │           │
│  │  Kalman filter on  │    │  If loss < 2%:     │           │
│  │  one-way delay     │    │    increase by     │           │
│  │  gradient          │    │    1.05x            │           │
│  └────────┬───────────┘    └────────┬───────────┘           │
│           │                         │                        │
│           ▼                         ▼                        │
│  ┌────────────────────────────────────────┐                 │
│  │         min(delay_estimate,            │                 │
│  │              loss_estimate)            │                 │
│  │                                        │                 │
│  │         = Target Bitrate              │                 │
│  └────────────────┬───────────────────────┘                 │
│                   │                                          │
│                   ▼                                          │
│  ┌────────────────────────────────────────┐                 │
│  │         Pacer                          │                 │
│  │         Smooths send rate              │                 │
│  │         to target bitrate              │                 │
│  └────────────────────────────────────────┘                 │
│                                                              │
└──────────────────────────────────────────────────────────────┘

GCC State Machine:

        ┌──────────┐
   ┌───►│ INCREASE │───┐
   │    └──────────┘   │  Delay gradient > threshold
   │         │         │
   │  Delay  │         ▼
   │  normal │    ┌──────────┐
   │         │    │ DECREASE │
   │         │    └────┬─────┘
   │         │         │
   │         ▼         │  Delay gradient normalizes
   │    ┌──────────┐   │
   └────┤   HOLD   │◄──┘
        └──────────┘

  INCREASE: Multiplicative increase (1.05x every second)
  HOLD:     Maintain current estimate
  DECREASE: Multiplicative decrease (0.85x immediately)
```

### 9.2 TWCC (Transport-Wide Congestion Control)

```
TWCC Mechanism:

Sender                                      Receiver
  │                                             │
  │ RTP Pkt (seq=1, transport_seq=101)          │
  │ ─────────────────────────────────────────►  │
  │ RTP Pkt (seq=2, transport_seq=102)          │
  │ ─────────────────────────────────────────►  │
  │ RTP Pkt (seq=3, transport_seq=103)          │
  │ ─────────────────────────────────────────►  │
  │                                             │
  │              RTCP TWCC Feedback              │
  │ ◄─────────────────────────────────────────  │
  │  Reference time: T0                         │
  │  Packet statuses:                           │
  │    transport_seq=101: received at T0+0ms    │
  │    transport_seq=102: received at T0+12ms   │
  │    transport_seq=103: received at T0+45ms   │
  │                                             │
  │  Sender calculates:                         │
  │    Send intervals:  10ms, 10ms              │
  │    Recv intervals:  12ms, 33ms              │
  │    Delay gradient:  +2ms, +23ms ← congestion│
  │                                             │

Advantages over per-stream RTCP RR:
  - Transport-wide: captures all media streams
  - Sender-side estimation: more flexible algorithm
  - High frequency: feedback every 50-100ms
  - Precise timing: sub-millisecond accuracy
```

### 9.3 Bandwidth Probing

```
Bandwidth Probing Strategy:

Current estimate: 2 Mbps
Probe target:     2.5 Mbps (1.25x current)

Probing Phase:
  Normal send rate ───────── Probe burst ──────── Measure
      2 Mbps                  2.5 Mbps              │
                                                     ▼
                                              Delay increased?
                                              ├── YES: Keep 2 Mbps
                                              └── NO:  Update to 2.5 Mbps

Probe cluster:
  Send a burst of 5 packets at probe bitrate
  Measure inter-arrival times at receiver via TWCC
  If no additional delay → bandwidth available
  If delay increases → congestion at probe rate

  Duration: ~15ms per probe cluster
  Frequency: every 3-5 seconds during stable state

  Important: Only probe upward; decrease is immediate on congestion
```

### 9.4 SCReAM (Self-Clocked Rate Adaptation for Multimedia)

```
SCReAM vs GCC:

SCReAM (Ericsson):
  - Self-clocked: paces packets based on receiver ACKs
  - Works like TCP but for real-time media
  - Better performance on cellular networks
  - Uses CWND (congestion window) concept

  Algorithm:
    on_ack(bytes_acked, rtt):
      if (rtt < rtt_target):
        cwnd += bytes_acked * MSS / cwnd    // AIMD increase
      else:
        cwnd *= 0.9                          // Multiplicative decrease

      send_rate = cwnd / rtt
      target_bitrate = min(send_rate, encoder_max)

GCC (Google):
  - Delay-gradient based
  - Widely deployed in WebRTC
  - Better for wired networks with stable RTT
  - Uses explicit bandwidth estimation

Recommendation:
  - Use GCC for general WebRTC applications
  - Consider SCReAM for mobile/cellular-first applications
  - Both significantly outperform TCP for real-time media
```

---

## 10. Scalable Real-Time Delivery

### 10.1 Cascaded SFU Architecture

```html preview title="1 Cascaded SFU Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Cascaded SFU Architecture</title>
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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>1 Cascaded SFU Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 644" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-low-latency-architecture-2-2-title 12-low-latency-architecture-2-2-desc">
        <title id="12-low-latency-architecture-2-2-title">1 Cascaded SFU Architecture</title>
        <desc id="12-low-latency-architecture-2-2-desc">Architecture diagram for 10.1 Cascaded SFU Architecture illustrating relationships across Publisher, Origin SFU (Region A), Edge SFU (Region A), Edge SFU (Region B) and 4 related components.</desc>
        <defs>
          <pattern id="12-low-latency-architecture-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-low-latency-architecture-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-low-latency-architecture-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-low-latency-architecture-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-low-latency-architecture-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-low-latency-architecture-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 129 Q 480,132 477,132 H 477 Q 474,132 474,135 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-low-latency-architecture-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 442,240 V 252 Q 442,260 434,260 H 272 Q 264,260 264,268 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 486,240 V 276 H 490 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 530,240 V 284 Q 530,292 538,292 H 688 Q 696,292 696,300 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 268,400 V 420 H 272 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,400 V 430 Q 470,436 476,436 H 477 Q 483,436 483,442 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 700,400 V 446 Q 700,452 694,452 H 694 Q 688,452 688,458 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 129 Q 480,132 477,132 H 477 Q 474,132 474,135 V 176"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Publisher">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publisher</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Origin SFU (Region A)">
          <rect class="dd-mask" x="384" y="176" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="176" width="188" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="478" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin SFU (Region A)</text>
          <text class="dd-wm-accent" x="564" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Edge SFU (Region A), Edge SFU (Region B), Edge SFU (Region C)">
          <rect class="dd-mask" x="176" y="336" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="176" y="336" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="184" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="198" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="264" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge SFU (Region A)</text>
          <rect class="dd-mask" x="392" y="336" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="336" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge SFU (Region B)</text>
          <rect class="dd-mask" x="608" y="336" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="336" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="696" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge SFU (Region C)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Viewers V1, V2, V3, Viewers V4, V5, V6, Viewers V7, V8, V9">
          <rect class="dd-mask" x="188" y="496" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="188" y="496" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="196" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="210" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="272" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Viewers V1, V2, V3</text>
          <rect class="dd-mask" x="396" y="496" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="496" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Viewers V4, V5, V6</text>
          <rect class="dd-mask" x="604" y="496" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="604" y="496" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="612" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="626" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="688" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Viewers V7, V8, V9</text>
        </g>
        <line class="dd-rule" x1="40" y1="592" x2="920" y2="592" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="608" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="620" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="620" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 10.2 Geographic Distribution

```
Global Deployment:

  ┌─────────────────────────────────────────────────────────┐
  │                                                         │
  │     ┌──────┐                          ┌──────┐         │
  │     │US-W  │◄────── Backbone ────────►│EU-W  │         │
  │     │SFU   │         (30ms)           │SFU   │         │
  │     └──┬───┘                          └──┬───┘         │
  │        │                                  │             │
  │   ┌────┼────┐                        ┌────┼────┐       │
  │   │    │    │                        │    │    │       │
  │  US   US   US                       EU   EU   EU      │
  │  West West West                     West West West    │
  │  V1   V2   V3                       V4   V5   V6     │
  │                                                         │
  │     ┌──────┐                          ┌──────┐         │
  │     │US-E  │◄────── Backbone ────────►│APAC  │         │
  │     │SFU   │         (80ms)           │SFU   │         │
  │     └──┬───┘                          └──┬───┘         │
  │        │                                  │             │
  │   ┌────┼────┐                        ┌────┼────┐       │
  │   │    │    │                        │    │    │       │
  │  US   US   US                      APAC APAC APAC    │
  │  East East East                     V10  V11  V12    │
  │  V7   V8   V9                                         │
  │                                                         │
  └─────────────────────────────────────────────────────────┘

Routing Strategy:
  1. Anycast DNS → nearest SFU PoP
  2. TURN relay in same region
  3. BGP anycast for UDP-based protocols
  4. GeoDNS fallback for HTTP-based signaling
```

### 10.3 CDN for WebRTC

```
CDN-Scale WebRTC Services:

Cloudflare Calls:
  - WebRTC SFU at every Cloudflare edge PoP (300+ cities)
  - WHIP ingest, WHEP egress
  - Automatic cascading between PoPs
  - Pay per minute of media relayed
  - Simulcast support with layer selection

Amazon Chime SDK:
  - WebRTC media service in AWS regions
  - Up to 250 participants per session
  - Audio mixing for large meetings
  - PSTN integration
  - Transcription and recording

Architecture pattern with CDN fallback:

  Publisher ──WHIP──► SFU Cluster ──WHEP──► Low-latency viewers
                          │
                          ├──► Transcoder ──► LL-HLS Packager ──► CDN
                          │                                         │
                          │                                    Standard viewers
                          │                                    (2-5s latency)
                          │
                          └──► Recording ──► Object Storage

  This hybrid approach serves:
    - < 500ms for interactive participants (WebRTC)
    - 2-5s for large audience (LL-HLS via CDN)
    - VOD replay (recorded to storage)
```

---

## 11. Glass-to-Glass Latency Optimization

A systematic checklist for achieving sub-200ms end-to-end latency.

### Complete Optimization Checklist

```
┌──────────────────────────────────────────────────────────────┐
│           GLASS-TO-GLASS OPTIMIZATION CHECKLIST              │
│                                                              │
│  TARGET: < 200ms end-to-end                                  │
│                                                              │
│  ┌─ CAPTURE (budget: 16ms) ─────────────────────────────┐   │
│  │  [x] 60fps camera (16ms frame interval)               │   │
│  │  [x] Disable camera auto-processing                   │   │
│  │  [x] Use hardware capture (HDMI capture card)         │   │
│  │  [x] Direct memory access (DMA) for frame transfer    │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─ ENCODING (budget: 30ms) ────────────────────────────┐   │
│  │  [x] Hardware encoder (NVENC, QSV, VideoToolbox)      │   │
│  │  [x] Zero B-frames (bf=0)                             │   │
│  │  [x] Zero lookahead (rc-lookahead=0)                  │   │
│  │  [x] Zerolatency tune or equivalent                   │   │
│  │  [x] Baseline/Main profile (avoid High features)      │   │
│  │  [x] CBR or capped VBR rate control                   │   │
│  │  [x] Short GOP (0.5-1 second)                         │   │
│  │  [x] Single reference frame                           │   │
│  │  [x] Multiple slices for parallel decode              │   │
│  │  [x] Disable in-loop deblocking filter (if acceptable)│   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─ TRANSPORT (budget: 100ms) ──────────────────────────┐   │
│  │  [x] UDP-based protocol (RTP, SRT, RIST)              │   │
│  │  [x] FEC enabled (10-20% overhead)                    │   │
│  │  [x] NACK-based retransmission with RTT budget        │   │
│  │  [x] No TCP fallback (or QUIC if TCP needed)          │   │
│  │  [x] Server in same region as majority of viewers     │   │
│  │  [x] BBR or GCC congestion control                    │   │
│  │  [x] DSCP marking for QoS (where supported)          │   │
│  │  [x] MTU optimization (avoid fragmentation)           │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─ SERVER (budget: 10ms) ──────────────────────────────┐   │
│  │  [x] SFU (not MCU) - forward, do not transcode       │   │
│  │  [x] Kernel bypass (DPDK, io_uring, XDP)              │   │
│  │  [x] CPU pinning for media threads                    │   │
│  │  [x] Lock-free packet queues                          │   │
│  │  [x] Minimal logging in hot path                      │   │
│  │  [x] Pre-allocated memory pools                       │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─ PLAYER/DECODER (budget: 30ms) ──────────────────────┐   │
│  │  [x] Hardware decoder (GPU or dedicated VPU)          │   │
│  │  [x] Minimal jitter buffer (20-40ms target delay)     │   │
│  │  [x] Adaptive jitter buffer (shrink when stable)      │   │
│  │  [x] Direct rendering (no intermediate copy)          │   │
│  │  [x] Low-latency decode mode (if available)           │   │
│  │  [x] Skip decode for late frames                      │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─ DISPLAY (budget: 14ms) ─────────────────────────────┐   │
│  │  [x] VSync-aware rendering                            │   │
│  │  [x] 120Hz+ display (8ms frame interval)              │   │
│  │  [x] Low response time display (< 5ms)                │   │
│  │  [x] Disable compositor effects                       │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  TOTAL BUDGET: 16 + 30 + 100 + 10 + 30 + 14 = 200ms       │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Latency Budget Allocation by Use Case

| Use Case       | Capture | Encode | Network | Server | Decode | Display | Total |
| -------------- | ------- | ------ | ------- | ------ | ------ | ------- | ----- |
| Video Call     | 16ms    | 20ms   | 50ms    | 5ms    | 15ms   | 8ms     | 114ms |
| Live Auction   | 16ms    | 30ms   | 80ms    | 10ms   | 15ms   | 8ms     | 159ms |
| Cloud Gaming   | 8ms     | 5ms    | 20ms    | 15ms   | 5ms    | 4ms     | 57ms  |
| Remote Surgery | 8ms     | 10ms   | 30ms    | 5ms    | 5ms    | 4ms     | 62ms  |
| Sports Betting | 16ms    | 50ms   | 100ms   | 20ms   | 20ms   | 16ms    | 222ms |

---

## 12. Case Studies

### 12.1 Twitch: From RTMP to Low-Latency

```
Twitch Latency Evolution:

Phase 1: RTMP + HLS (2011-2016)
  Broadcaster ──RTMP──► Twitch Ingest ──► Transcoder ──► HLS CDN
  Latency: 10-30 seconds

Phase 2: Low-Latency Mode (2017-2020)
  Reduced HLS segment duration: 6s → 2s
  Reduced player buffer: 3 segments → 1.5 segments
  Added "low latency" toggle
  Latency: 3-5 seconds

Phase 3: Enhanced Low-Latency (2020+)
  LL-HLS with partial segments
  CMAF-based delivery
  Preload hints for proactive fetching
  Latency: 1-2 seconds (with caveats)

Architecture:
  ┌─────────┐  RTMP   ┌──────────┐  ABR    ┌────────┐  LL-HLS  ┌────────┐
  │   OBS   │────────►│  Ingest  │────────►│  CDN   │─────────►│ Player │
  │ (x264)  │         │  Server  │ Transcode│ (Edge) │ Partial  │(Twitch │
  │         │         │          │ + Package│        │ Segments │  .tv)  │
  └─────────┘         └──────────┘         └────────┘          └────────┘

Key optimizations:
  - Custom ingest protocol (replacing RTMP internals)
  - Per-PoP transcoding to reduce origin load
  - Predictive CDN pre-positioning of segments
  - Client-side latency tracking and adjustment
```

### 12.2 Discord: WebRTC at Scale

```
Discord Voice and Video Architecture:

┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  User A (voice)                                              │
│     │                                                        │
│     │ WebRTC (Opus audio, VP8/H264 video)                   │
│     │                                                        │
│     ▼                                                        │
│  ┌────────────────┐                                         │
│  │ Discord Media  │  (Custom SFU in Rust + C++)              │
│  │ Server         │                                         │
│  │                │  Features:                               │
│  │  - SFU mode    │  - Selective forwarding (no mixing)     │
│  │  - Audio       │  - Priority speaker detection           │
│  │    mixing for  │  - Automatic gain control               │
│  │    mobile      │  - Noise suppression (Krisp)            │
│  │                │  - Up to 25 video streams               │
│  └────────┬───────┘  - Simulcast with 3 quality layers      │
│           │                                                  │
│     ┌─────┼─────┐                                           │
│     │     │     │                                           │
│    User  User  User                                         │
│     B     C     D                                           │
│                                                              │
│  Latency: ~50-150ms (voice), ~100-300ms (video)             │
│  Scale: Millions of concurrent voice connections            │
│                                                              │
│  Key design decisions:                                       │
│    1. Rust for media server (memory safety + performance)    │
│    2. SFU not MCU (no server-side mixing for video)          │
│    3. Regional server selection via latency probes           │
│    4. Fallback: TCP relay if UDP blocked                     │
│    5. WebRTC with custom extensions                          │
│    6. Dave (Discord Audio Video Encryption) E2EE protocol    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 12.3 Clubhouse / Twitter Spaces: Audio-Only at Scale

```
Audio-Only Room Architecture (Clubhouse model):

  ┌─────────────────────────────────────────────────────────┐
  │                                                         │
  │  Speakers (up to ~12)                                   │
  │  ┌────┐ ┌────┐ ┌────┐                                  │
  │  │ S1 │ │ S2 │ │ S3 │  (WebRTC send+recv)              │
  │  └──┬─┘ └──┬─┘ └──┬─┘                                  │
  │     │      │      │                                     │
  │     ▼      ▼      ▼                                     │
  │  ┌────────────────────┐                                 │
  │  │   Audio SFU        │  For speakers: WebRTC           │
  │  │   (selective fwd)  │  Low latency, bidirectional     │
  │  └─────────┬──────────┘                                 │
  │            │                                            │
  │            │  Transcode to Opus mono, 32kbps            │
  │            ▼                                            │
  │  ┌────────────────────┐                                 │
  │  │   Audio Mixer /    │  Mix all speakers to single     │
  │  │   Relay Server     │  stream for large audience      │
  │  └─────────┬──────────┘                                 │
  │            │                                            │
  │     ┌──────┼──────┐                                     │
  │     │      │      │                                     │
  │     ▼      ▼      ▼                                     │
  │  Listeners (thousands)                                  │
  │  ┌────┐ ┌────┐ ┌────┐                                  │
  │  │ L1 │ │ L2 │ │ L3 │  (WebRTC recv-only or            │
  │  └────┘ └────┘ └────┘   low-latency audio stream)      │
  │                                                         │
  │  Latency:                                               │
  │    Speaker-to-speaker: ~100-200ms (WebRTC)              │
  │    Speaker-to-listener: ~200-500ms (mixed stream)       │
  │                                                         │
  │  Scale technique:                                       │
  │    - Speakers: individual WebRTC connections (< 15)     │
  │    - Listeners: mixed audio stream via CDN or           │
  │      cascaded audio relay servers                       │
  │    - Room state via WebSocket for hand-raise, reactions │
  │                                                         │
  └─────────────────────────────────────────────────────────┘

Twitter Spaces additions:
  - Live captions via speech-to-text
  - Recording and replay
  - Tweet integration for discovery
  - Fleets for promotion (deprecated)
  - Integration with Twitter's existing CDN infrastructure
```

### 12.4 Latency Comparison Across Platforms

| Platform          | Protocol       | Typical Latency     | Max Viewers          | ABR       |
| ----------------- | -------------- | ------------------- | -------------------- | --------- |
| Twitch            | LL-HLS         | 1-3s                | Millions             | Yes       |
| YouTube Live      | LL-HLS/LL-DASH | 2-5s                | Millions             | Yes       |
| Discord           | WebRTC         | 50-200ms            | 25 video, 5000 voice | No        |
| Zoom              | Custom (UDP)   | 50-150ms            | 1000                 | Yes       |
| Clubhouse         | WebRTC + relay | 100-500ms           | 8000 listeners       | No        |
| Twitter Spaces    | WebRTC + relay | 200-600ms           | Unlimited listeners  | No        |
| Amazon IVS        | LL-HLS         | 2-5s                | Millions             | Yes       |
| Cloudflare Stream | LL-HLS + WHEP  | 1-3s (WHEP: <500ms) | Millions             | Yes       |
| Agora             | Custom UDP     | 100-400ms           | 1M interactive       | Yes       |
| LiveKit           | WebRTC         | 50-300ms            | ~100K (cascaded SFU) | Simulcast |

---

## 13. Monitoring Latency

### 13.1 Measuring End-to-End Latency

```
Challenge: Sender and receiver clocks are not synchronized.
           You cannot simply compare timestamps.

Method 1: Clap Test (Manual)
  1. Point camera at a display showing the stream output
  2. Clap hands in front of camera
  3. Measure time difference between real clap and displayed clap
  4. Use slow-motion video (240fps) for precision

  Accuracy: ~4ms at 240fps
  Use case: Quick validation, debugging

Method 2: Visual Timestamp (Automated)
  1. Display millisecond-precision clock on sender screen
  2. Capture the clock with the camera
  3. On receiver, capture screenshot including received frame
  4. Difference between displayed time and frame content = E2E latency

  Accuracy: ~16ms at 60fps capture
  Use case: Automated testing

Method 3: NTP-Based Measurement
  1. Synchronize sender and receiver to same NTP server
  2. Sender embeds NTP timestamp in metadata/SEI
  3. Receiver reads timestamp, compares to local NTP clock

  NTP accuracy: ~1-10ms over internet, ~0.1ms on LAN

  Implementation:
    sender:
      ntp_time = get_ntp_time()
      embed_sei_timestamp(frame, ntp_time)
      encode_and_send(frame)

    receiver:
      frame = decode(packet)
      send_time = extract_sei_timestamp(frame)
      recv_time = get_ntp_time()
      e2e_latency = recv_time - send_time

  Caveat: NTP jitter adds measurement uncertainty

Method 4: RTCP Sender Reports
  Used in WebRTC and RTP-based systems:

  Sender → RTCP SR (NTP timestamp + RTP timestamp)
  Receiver → RTCP RR (delay since last SR + last SR timestamp)

  Round-trip time = now - last_SR_time - delay_since_SR
  One-way estimate = RTT / 2 (approximate)
```

### 13.2 Continuous Monitoring

```
Metrics to Track:

┌──────────────────────────────────────────────────────────────┐
│                  LATENCY MONITORING DASHBOARD                │
│                                                              │
│  ┌─ Real-Time Metrics ──────────────────────────────────┐   │
│  │                                                       │   │
│  │  E2E Latency (p50):     156ms  ████████░░  OK        │   │
│  │  E2E Latency (p95):     243ms  ████████████░ WARN    │   │
│  │  E2E Latency (p99):     512ms  █████████████████ BAD │   │
│  │                                                       │   │
│  │  Encode Time:            22ms  ████░░░░░░  OK        │   │
│  │  Network RTT:            78ms  ██████░░░░  OK        │   │
│  │  Jitter Buffer:          34ms  ████░░░░░░  OK        │   │
│  │  Decode Time:            12ms  ███░░░░░░░  OK        │   │
│  │                                                       │   │
│  │  Packet Loss:           0.3%   █░░░░░░░░░  OK        │   │
│  │  Jitter:                 12ms  ██░░░░░░░░  OK        │   │
│  │  FEC Recovery Rate:      98%   █████████░  OK        │   │
│  │  NACK Rate:          12/sec    ███░░░░░░░  OK        │   │
│  │                                                       │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─ Alerting Thresholds ────────────────────────────────┐   │
│  │                                                       │   │
│  │  E2E Latency p95 > 500ms      → WARN                │   │
│  │  E2E Latency p95 > 1000ms     → CRITICAL            │   │
│  │  Packet Loss > 5%              → WARN                │   │
│  │  Packet Loss > 10%             → CRITICAL            │   │
│  │  Jitter > 50ms                 → WARN                │   │
│  │  Encode time > 50ms            → WARN                │   │
│  │  Jitter buffer > 200ms         → WARN                │   │
│  │                                                       │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─ Trend Analysis ─────────────────────────────────────┐   │
│  │                                                       │   │
│  │  Latency over 24h:                                    │   │
│  │                                                       │   │
│  │  300ms ┤                                              │   │
│  │  250ms ┤         ╱╲                                   │   │
│  │  200ms ┤    ╱╲  ╱  ╲    ╱╲                           │   │
│  │  150ms ┤───╱──╲╱────╲──╱──╲──────────────            │   │
│  │  100ms ┤                    ╲╱                        │   │
│  │   50ms ┤                                              │   │
│  │        └────────────────────────────────              │   │
│  │         00   04   08   12   16   20   24  (hours)    │   │
│  │                                                       │   │
│  │  Peak at 12:00 UTC correlates with network congestion │   │
│  │                                                       │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 13.3 WebRTC Stats API

```javascript
// Browser-side latency monitoring using WebRTC getStats()

async function monitorLatency(peerConnection) {
  const stats = await peerConnection.getStats();

  const metrics = {};

  stats.forEach((report) => {
    if (report.type === 'inbound-rtp' && report.kind === 'video') {
      metrics.packetsReceived = report.packetsReceived;
      metrics.packetsLost = report.packetsLost;
      metrics.jitter = report.jitter; // seconds
      metrics.framesDecoded = report.framesDecoded;
      metrics.framesDropped = report.framesDropped;
      metrics.totalDecodeTime = report.totalDecodeTime;
      metrics.jitterBufferDelay = report.jitterBufferDelay;
      metrics.jitterBufferEmittedCount = report.jitterBufferEmittedCount;

      // Calculate average jitter buffer delay
      metrics.avgJitterBufferDelay =
        (report.jitterBufferDelay / report.jitterBufferEmittedCount) * 1000;

      // Calculate decode time per frame
      metrics.avgDecodeTime =
        (report.totalDecodeTime / report.framesDecoded) * 1000;

      // Packet loss percentage
      const totalPackets = report.packetsReceived + report.packetsLost;
      metrics.lossRate = (report.packetsLost / totalPackets) * 100;
    }

    if (report.type === 'candidate-pair' && report.state === 'succeeded') {
      metrics.currentRoundTripTime = report.currentRoundTripTime * 1000;
      metrics.availableOutgoingBitrate = report.availableOutgoingBitrate;
    }
  });

  // Estimated E2E latency components
  const estimatedE2E =
    metrics.currentRoundTripTime / 2 + // One-way network
    metrics.avgJitterBufferDelay + // Jitter buffer
    metrics.avgDecodeTime + // Decode
    16; // Render (assume 60fps)

  return {
    ...metrics,
    estimatedE2ELatency: estimatedE2E,
  };
}
```

### 13.4 Server-Side Monitoring

```
Server-side metrics collection points:

  Ingest ──────► SFU ──────► Egress
    │              │            │
    ▼              ▼            ▼
  ┌────┐       ┌────┐       ┌────┐
  │Log │       │Log │       │Log │
  └──┬─┘       └──┬─┘       └──┬─┘
     │             │            │
     └─────────────┼────────────┘
                   ▼
            ┌─────────────┐
            │  Metrics    │
            │  Pipeline   │
            │             │
            │ Prometheus  │
            │ + Grafana   │
            └─────────────┘

Key server metrics:
  - ingest_receive_timestamp:    when packet arrived at server
  - sfu_forward_timestamp:       when packet was forwarded
  - sfu_processing_time:         forward - receive (should be < 1ms)
  - active_connections:          current WebRTC sessions
  - bandwidth_per_stream:        bitrate per viewer
  - cpu_utilization:             per-core for media threads
  - packet_loss_inbound:         loss from publisher
  - packet_loss_outbound:        loss to viewer (per viewer)
  - nack_requests_per_second:    retransmission demand
  - fec_recovery_rate:           FEC effectiveness
  - cascade_latency:             inter-SFU forwarding delay
```

---

## 14. Common Interview Questions

### Q1: How would you reduce HLS latency from 30 seconds to under 3 seconds?

**Answer:**

The 30-second latency in traditional HLS comes from three main sources: segment duration (typically 6 seconds), the requirement to buffer 3 segments before playback (18 seconds), and playlist polling intervals (adds another 6+ seconds).

To achieve sub-3-second latency, adopt Low-Latency HLS (LL-HLS):

1. **Partial segments**: Keep 6-second segments for CDN caching, but split each into partial segments of ~200-330ms. The player can start playback after receiving just 2-4 partial segments instead of waiting for 3 full segments.

2. **Blocking playlist reload**: Instead of polling the playlist every segment duration, the player makes a blocking request with `_HLS_msn` and `_HLS_part` query parameters. The server holds the connection until the requested partial segment is ready, eliminating polling latency.

3. **Preload hints**: The playlist includes `EXT-X-PRELOAD-HINT` tags that tell the player about the next partial segment before it exists. The player pre-fetches it, and the server streams data as it becomes available.

4. **Delta updates**: Use `_HLS_skip=YES` to request only new entries in the playlist, reducing bandwidth for long-running streams.

5. **Encoder tuning**: Reduce encoding latency by using hardware encoding, disabling B-frames, setting lookahead to zero, and using CBR rate control.

6. **PART-HOLD-BACK**: Set this to approximately 3x the partial segment duration to define the minimum buffer the player should maintain from the live edge.

---

### Q2: When would you choose WebRTC over LL-HLS for a live streaming application?

**Answer:**

Choose WebRTC when latency below 500ms is required and the audience is interactive. Choose LL-HLS when the audience exceeds tens of thousands and 2-5 second latency is acceptable.

**WebRTC is better for:**

- Bidirectional communication (video calls, live Q&A with audience participation)
- Live auctions where 500ms+ delay means missed bids
- Cloud gaming where controller input must reach the server in < 100ms
- Collaborative tools (whiteboarding, pair programming)
- Audiences under 10,000 (with cascaded SFUs)

**LL-HLS is better for:**

- One-to-many broadcasts with 100K+ viewers
- Content requiring ABR (varied network conditions across large audiences)
- CDN-based delivery (leverages existing HTTP CDN infrastructure)
- Apple device compatibility (native HLS support)
- When DVR/rewind functionality is needed

**Hybrid approach**: Use WHIP for ingest (publisher sends via WebRTC), an SFU for low-latency viewers (WHEP), and simultaneously transcode to LL-HLS for the broader CDN audience. This gives interactive participants sub-500ms latency while scaling to millions via LL-HLS.

---

### Q3: Explain the difference between an SFU and an MCU. Why do modern systems prefer SFUs?

**Answer:**

An **MCU (Multipoint Control Unit)** decodes all incoming streams, composites them into a single mixed output, re-encodes, and sends one stream to each participant. An **SFU (Selective Forwarding Unit)** receives packets from each sender and forwards them to other participants without decoding or re-encoding.

**SFU advantages:**

- **Lower latency**: No decode-encode cycle (saves 50-200ms per hop)
- **Lower server CPU**: Forwarding packets is orders of magnitude cheaper than transcoding
- **Better scalability**: An SFU server can handle 10-100x more connections than an MCU
- **Higher quality**: No generation loss from re-encoding
- **Flexible layouts**: Each client renders its own layout, enabling personalized views
- **Simulcast support**: Publisher sends multiple quality layers; SFU selects per viewer

**MCU advantages (niche cases):**

- Mobile clients with limited CPU (receive one pre-mixed stream)
- Legacy systems that expect a single input stream
- Audio mixing for very large rooms (mixing 50 audio streams on server is efficient)

Modern systems overwhelmingly use SFUs. Discord, Zoom, Google Meet, and LiveKit all use SFU architectures. Audio mixing is sometimes done server-side even in SFU systems because mixing N audio streams is computationally cheap and reduces downstream bandwidth.

---

### Q4: How does GCC (Google Congestion Control) work, and why is it better than TCP congestion control for real-time media?

**Answer:**

GCC uses two parallel estimators to determine the safe sending bitrate:

1. **Delay-based estimator**: Measures the inter-arrival time of packets at the receiver. If packets start arriving with increasing delays (positive delay gradient), it signals congestion building up in network buffers. The algorithm uses a Kalman filter to smooth these measurements and transitions between INCREASE, HOLD, and DECREASE states.

2. **Loss-based estimator**: If packet loss exceeds 10%, reduce the sending rate by a factor of `(1 - loss_rate/2)`. If loss is below 2%, increase by 5%.

The final target bitrate is the minimum of both estimators.

**Why GCC is better than TCP for real-time media:**

- **Proactive**: TCP reacts after buffer overflow causes packet loss. GCC detects congestion before loss occurs by monitoring delay trends, keeping queues shallow and latency low.
- **No retransmission dependency**: TCP relies on retransmitting lost packets, which adds at least one RTT of delay. GCC adjusts the encoding bitrate instead.
- **Smooth adaptation**: TCP uses AIMD (additive increase, multiplicative decrease), causing sawtooth throughput patterns. GCC adjusts more gradually.
- **Application awareness**: GCC feeds the target bitrate directly to the encoder, which adjusts quality in real-time. TCP has no concept of media quality.
- **No head-of-line blocking**: GCC operates over UDP/RTP, so a lost packet does not block subsequent packets.

---

### Q5: Design a system that delivers live video to 1 million concurrent viewers with less than 500ms latency.

**Answer:**

This requires a hybrid architecture because pure WebRTC cannot scale to 1M viewers cost-effectively, and LL-HLS cannot achieve < 500ms.

**Architecture:**

1. **Ingest**: Publisher sends via WHIP to the nearest origin SFU. Use hardware encoding (NVENC) with zero B-frames, zero lookahead, CBR at 4 Mbps, 1-second GOP.

2. **Origin SFU**: Receives the WebRTC stream and does two things:

   - Forwards to cascaded edge SFUs via internal backbone
   - Feeds a transcoder for LL-HLS fallback

3. **Edge SFUs** (deployed in 20+ regions):

   - Each edge SFU handles ~2000 WHEP viewers
   - 500 edge SFUs for 1M viewers
   - Anycast routing sends each viewer to the nearest edge
   - Simulcast from origin: edge selects appropriate layer per viewer

4. **Fallback**: If edge SFUs reach capacity, overflow viewers get LL-HLS (2-3s latency) from CDN.

5. **Congestion handling**:

   - GCC per viewer connection
   - Simulcast with 3 layers (720p, 360p, 180p)
   - SFU drops to lower layer on viewer congestion
   - FEC at 10% overhead for resilience

6. **Monitoring**: TWCC feedback from every viewer, aggregated per-region dashboards, automatic scaling of edge SFUs based on viewer count.

**Cost estimation:**

- 500 edge SFUs \* $0.50/hr = $250/hr
- Bandwidth: 1M viewers \* 2 Mbps = 2 Tbps egress
- This is expensive but achievable with services like Cloudflare Calls or a custom fleet

---

### Q6: What is the "clap test" and what are better alternatives for measuring latency in production?

**Answer:**

The **clap test** is a simple manual method: point the camera at a screen showing the stream's output, then clap. The time difference between seeing your hands clap in reality and seeing/hearing it on the stream is the glass-to-glass latency. Film at 240fps for ~4ms precision.

**Production alternatives:**

1. **NTP-synchronized timestamps**: Both sender and receiver sync to the same NTP server (or use PTP for sub-millisecond accuracy). The sender embeds NTP timestamps as SEI messages in the video stream. The receiver extracts the timestamp and compares it to the local NTP clock. This works continuously without manual intervention.

2. **RTCP-based RTT estimation**: In WebRTC, RTCP Sender Reports and Receiver Reports allow computing round-trip time. One-way latency is approximately RTT/2 (imperfect due to asymmetric paths but useful for trends).

3. **WebRTC getStats() API**: The browser exposes `jitterBufferDelay`, `totalDecodeTime`, `currentRoundTripTime`, and other metrics. Summing these components gives an E2E estimate that can be reported to a monitoring backend every few seconds.

4. **Synthetic probes**: Inject a known visual or audio marker at the sender with a precise timestamp. Use computer vision or audio fingerprinting at the receiver to detect it and measure arrival time. This can be fully automated.

5. **Continuous server-side instrumentation**: Log timestamps at each pipeline stage (ingest receive, SFU forward, edge send) to a metrics pipeline. While this does not capture client-side decode and render, it gives visibility into server-side latency contributions.

For production, use a combination of NTP-based measurement (ground truth), WebRTC stats (per-client detail), and server-side instrumentation (pipeline visibility). Alert on p95 and p99 latency exceeding thresholds.

---

### Q7: How do you handle jitter in a real-time audio stream?

**Answer:**

Jitter is the variation in packet inter-arrival times. Without a jitter buffer, packets arriving late cause audio gaps (underruns), while packets arriving early cause bunching.

**Jitter buffer design:**

1. **Fixed buffer**: Set a constant delay (e.g., 80ms). Simple but suboptimal -- too conservative during stable periods, too aggressive during high-jitter periods.

2. **Adaptive buffer** (preferred): Continuously estimate the jitter distribution using a histogram of inter-arrival times over the last 1-2 seconds. Set the target delay to the 95th percentile of this distribution. Adjust gradually using an exponential moving average to avoid sudden changes.

3. **NetEQ** (WebRTC's implementation): Every 10ms, NetEQ makes a decision for the next audio frame:

   - If the next packet is available and on time: play normally
   - If the buffer is growing (delay increasing): accelerate playout using WSOLA (waveform similarity overlap-add) to speed up audio without pitch change
   - If the next packet is missing: use PLC (packet loss concealment) to generate a synthetic continuation of the audio
   - If the buffer is shrinking: preemptively expand to prevent underrun

4. **Audio vs video**: Audio is more sensitive to jitter because human hearing detects gaps as short as 5ms. Video can freeze on the last frame for 100ms+ without being as jarring. Therefore, audio typically gets a larger jitter buffer relative to its frame size.

5. **Lip sync**: Audio is the reference clock. Video playout is adjusted to match audio timing. If video falls behind audio by more than 40ms, drop video frames to catch up. If video is ahead of audio by more than 40ms, hold (repeat) the current video frame.

---

### Q8: Compare WHIP/WHEP to traditional RTMP for live ingest. Why is the industry moving away from RTMP?

**Answer:**

**RTMP limitations:**

- Based on TCP, which introduces head-of-line blocking and higher latency
- Limited to H.264 + AAC codecs (no VP9, AV1, or Opus support)
- Proprietary Adobe protocol with aging specification
- Flash dependency for playback (Flash is deprecated)
- No built-in encryption (RTMPS exists but is an afterthought)
- Complex handshake and chunk multiplexing protocol

**WHIP/WHEP advantages:**

- Uses WebRTC, which runs over UDP with DTLS/SRTP encryption by default
- Supports modern codecs: VP8, VP9, H.264, H.265, AV1, Opus
- Simple HTTP-based signaling (single POST with SDP)
- Built-in congestion control (GCC)
- Built-in FEC and retransmission
- Native browser support (no plugins)
- Standardized by IETF
- Lower latency: sub-second vs 2-5 seconds for RTMP

**Why the industry is migrating:**

- OBS Studio now supports WHIP output
- Cloudflare, Dolby.io, LiveKit, and Millicast support WHIP ingest
- WHIP replaces complex WebSocket signaling servers with a single HTTP endpoint
- The same WebRTC connection used for ingest (WHIP) can be used for egress (WHEP), simplifying the architecture
- RTMP is still widely used as a fallback but is no longer evolving

---

### Q9: What are the trade-offs of using B-frames in a low-latency streaming pipeline?

**Answer:**

B-frames (bidirectional predicted frames) reference both past and future frames, providing 20-40% better compression than P-frames alone. However, they introduce significant latency.

**Latency impact:**

- Each B-frame requires the encoder to buffer at least one future frame before encoding the B-frame
- With `bf=3`, the encoder buffers 3 additional frames: at 30fps, that is 100ms of added encoding latency
- The decoder must also reorder frames (decode order differs from display order), adding another frame of decode latency

**Quality impact of removing B-frames:**

- 5-10% lower PSNR at the same bitrate
- Or 10-15% higher bitrate to maintain the same quality
- More noticeable in static or slow-motion scenes where temporal prediction is most effective

**When to use B-frames:**

- Standard streaming (10-30s latency): Always use B-frames (significant quality benefit)
- LL-HLS/LL-DASH (2-5s latency): Optional. One B-frame adds ~33ms which is acceptable
- WebRTC (< 500ms latency): Never use B-frames. The 100ms+ penalty is unacceptable
- Ultra-low (< 100ms): Absolutely no B-frames

**Recommendation:** For any pipeline targeting sub-1-second latency, set `bf=0`. The quality loss is compensated by using a slightly higher bitrate, which is a worthwhile trade for the latency reduction.

---

### Q10: How would you design a latency monitoring system for a live streaming platform?

**Answer:**

A comprehensive latency monitoring system needs to capture metrics at every stage of the pipeline and correlate them to compute end-to-end latency.

**Data collection points:**

1. **Publisher side**: Capture timestamp, encode start/end timestamps, packet send timestamps. Collected via SDK telemetry.

2. **Ingest server**: Packet receive timestamp, protocol processing time, forwarding timestamp. Logged per-packet in high-performance ring buffer.

3. **SFU/CDN**: Receive timestamp, forwarding delay, per-viewer connection quality (RTT, loss, jitter). Aggregated per 1-second windows.

4. **Player side**: Playlist fetch time, segment download time, jitter buffer delay, decode time, frames dropped, estimated E2E latency. Reported via beacon every 5-10 seconds.

**Architecture:**

```html preview title="Q10: How would you design a latency monitoring system for"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Q10: How would you design a latency monitoring system for</title>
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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Q10: How would you design a latency monitoring system for</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1224" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-low-latency-architecture-3-3-title 12-low-latency-architecture-3-3-desc">
        <title id="12-low-latency-architecture-3-3-title">Q10: How would you design a latency monitoring system for</title>
        <desc id="12-low-latency-architecture-3-3-desc">Architecture diagram for Q10: How would you design a latency monitoring system for illustrating relationships across Publishers, Ingest, SFU Cluster, CDN and 4 related components.</desc>
        <defs>
          <pattern id="12-low-latency-architecture-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-low-latency-architecture-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-low-latency-architecture-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-low-latency-architecture-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-low-latency-architecture-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-low-latency-architecture-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 421,112 V 124 Q 421,132 429,132 H 436 Q 444,132 444,140 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 425,256 V 268 Q 425,276 433,276 H 440 Q 448,276 448,284 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 417,400 V 412 Q 417,420 425,420 H 432 Q 440,420 440,428 V 480" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 429,544 V 556 Q 429,564 437,564 H 444 Q 452,564 452,572 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 467,112 V 140 Q 467,148 475,148 H 560 Q 568,148 568,156 V 700 Q 568,708 560,708 H 422 Q 414,708 414,716 V 816" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-low-latency-architecture-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 471,256 V 284 Q 471,292 479,292 H 576 Q 584,292 584,300 V 716 Q 584,724 576,724 H 454 Q 446,724 446,732 V 816" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 463,400 V 428 Q 463,436 471,436 H 562 a 6,6 0 0,1 12,0 H 592 Q 600,436 600,444 V 732 Q 600,740 592,740 H 486 Q 478,740 478,748 V 816" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 475,544 V 572 Q 475,580 483,580 H 562 a 6,6 0 0,1 12,0 H 578 a 6,6 0 0,1 12,0 H 608 Q 616,580 616,588 V 748 Q 616,756 608,756 H 518 Q 510,756 510,764 V 816" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 436,688 V 764 Q 436,772 428,772 H 420 a 6,6 0 0,0 -12,0 H 390 Q 382,772 382,780 V 816" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 456,884 V 896 Q 456,904 448,904 H 440 Q 432,904 432,912 V 948" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 444,1012 V 1076" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-low-latency-architecture-3-3-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 467,112 V 140 Q 467,148 475,148 H 560 Q 568,148 568,156 V 700 Q 568,708 560,708 H 422 Q 414,708 414,716 V 816"/>
        <rect class="dd-mask" x="576" y="422" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="626" y="431" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TELEMETRY EVENTS</text>
        <rect class="dd-mask" x="592" y="502" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="642" y="511" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TELEMETRY EVENTS</text>
        <rect class="dd-mask" x="608" y="582" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="658" y="591" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TELEMETRY EVENTS</text>
        <rect class="dd-mask" x="624" y="662" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="674" y="671" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TELEMETRY EVENTS</text>
        <rect class="dd-mask" x="444" y="724" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="494" y="733" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TELEMETRY EVENTS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Publishers">
          <rect class="dd-mask" x="368" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publishers</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Ingest">
          <rect class="dd-mask" x="368" y="192" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="192" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ingest</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: SFU Cluster">
          <rect class="dd-mask" x="368" y="336" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="336" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SFU Cluster</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: CDN">
          <rect class="dd-mask" x="368" y="480" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="368" y="480" width="152" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="376" y="486" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="394" y="495" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="444" y="523" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Players">
          <rect class="dd-mask" x="368" y="624" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="368" y="624" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="376" y="630" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="394" y="639" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="444" y="667" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Players</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Metrics Pipeline">
          <rect class="dd-mask" x="344" y="816" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="344" y="816" width="204" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="352" y="822" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="370" y="831" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="446" y="853" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Metrics Pipeline</text>
          <text class="dd-txt-muted" x="446" y="871" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Kafka -&gt; Flink -&gt; ClickHouse)</text>
          <text class="dd-wm-accent" x="540" y="878" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Grafana Dashboard">
          <rect class="dd-mask" x="364" y="948" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="948" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="954" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="963" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="991" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Grafana Dashboard</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: PagerDuty Alerts">
          <rect class="dd-mask" x="368" y="1076" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1076" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="1082" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="1091" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="1119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PagerDuty Alerts</text>
        </g>
        <line class="dd-rule" x1="40" y1="1172" x2="920" y2="1172" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1188" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1200" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1208" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="155" y="1200" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1208" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-input" x="275" y="1200" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1208" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="385" y="1200" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1208" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Key dashboards:**

- Real-time E2E latency distribution (p50, p95, p99) by region
- Per-stage latency breakdown (encode, network, buffer, decode)
- Packet loss and FEC recovery rates
- Viewer quality of experience (QoE) scores
- Historical trends for capacity planning

**Alerting rules:**

- p95 E2E latency > 500ms for > 30 seconds: WARN
- p95 E2E latency > 1000ms for > 30 seconds: CRITICAL
- Packet loss > 5% for any region: WARN
- Player rebuffer rate > 1% of viewers: CRITICAL

This system enables both real-time incident response and long-term optimization by identifying which pipeline stage contributes the most to latency.

---

## Summary

Low-latency media architecture is a discipline that spans the entire stack from camera sensor to display panel. The key principles are:

1. **Know your latency budget**: Not every application needs < 100ms. Choose the right tier for your use case.
2. **Measure everything**: You cannot optimize what you cannot measure. Instrument every stage.
3. **Encoding is the biggest lever**: B-frames, lookahead, and rate control mode collectively determine 60% of controllable latency.
4. **Buffering is the enemy of latency**: Every buffer exists for a reason, but each one adds delay. Minimize, do not eliminate.
5. **Network is unpredictable**: Use FEC, adaptive jitter buffers, and congestion control to handle reality.
6. **Scale requires architecture**: Cascaded SFUs, geographic distribution, and hybrid WebRTC + LL-HLS designs enable both low latency and high viewer counts.
7. **The industry is converging**: WHIP/WHEP, CMAF, and LL-HLS/LL-DASH are standardizing low-latency delivery across ecosystems.
