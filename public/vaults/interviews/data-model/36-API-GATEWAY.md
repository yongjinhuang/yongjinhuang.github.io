# Data Model: API Gateway & Service Mesh

An API gateway sits at the edge of a microservices architecture, handling cross-cutting concerns like authentication, rate limiting, routing, TLS termination, and circuit breaking. Unlike traditional application data models, this system blends persistent storage (routes, API keys, certificates) with ephemeral state (rate limit counters in Redis, circuit breaker state in memory, service registry in etcd). The data model reflects this hybrid reality.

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-0-0-title 36-api-gateway-0-0-desc">
        <title id="36-api-gateway-0-0-title">High-Level Architecture</title>
        <desc id="36-api-gateway-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Client / Browser / Mobile, TLS Termination, Authentication, Rate Limiter and 10 related components.</desc>
        <defs>
          <pattern id="36-api-gateway-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-api-gateway-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-api-gateway-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-api-gateway-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-api-gateway-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-api-gateway-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="276" y="1380" width="592" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="288" y="1384" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="338" y="1393" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">BACKEND SERVICES</text>
        <path class="dd-line-link" d="M 472,140 V 176 H 476 V 244" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 468,308 V 338 Q 468,344 474,344 H 474 Q 480,344 480,350 V 412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 495,476 V 504 Q 495,512 503,512 H 880 Q 888,512 888,520 V 876 Q 888,884 880,884 H 615 Q 607,884 607,892 V 984" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 449,476 V 521 Q 449,528 456,528 H 457 Q 464,528 464,535 V 596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 499,660 V 688 Q 499,696 507,696 H 564 Q 572,696 572,704 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 453,660 V 704 Q 453,712 445,712 H 376 Q 368,712 368,720 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 391,844 V 892 Q 391,900 399,900 H 529 Q 537,900 537,908 V 984" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 345,844 V 910 Q 345,916 339,916 H 338 Q 332,916 332,922 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 355,1056 V 1096 Q 355,1104 363,1104 H 570 Q 578,1104 578,1112 V 1188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 309,1056 V 1112 Q 309,1120 317,1120 H 364 Q 372,1120 372,1128 V 1188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-api-gateway-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 322,1252 V 1284 Q 322,1292 314,1292 H 172 Q 164,1292 164,1300 V 1408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 350,1252 V 1301 Q 350,1308 357,1308 H 357 Q 364,1308 364,1315 V 1408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 378,1252 V 1316 Q 378,1324 386,1324 H 560 Q 568,1324 568,1332 V 1408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 406,1252 V 1332 Q 406,1340 414,1340 H 562 a 6,6 0 0,1 12,0 H 768 Q 776,1340 776,1348 V 1408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 309,1056 V 1112 Q 309,1120 317,1120 H 364 Q 372,1120 372,1128 V 1188"/>
        <rect class="dd-mask" x="484" y="204" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="504" y="213" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS</text>
        <rect class="dd-mask" x="644" y="493" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="692" y="502" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">KEY_HASH LOOKUP</text>
        <rect class="dd-mask" x="580" y="732" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="620" y="741" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INCR COUNTER</text>
        <rect class="dd-mask" x="428" y="881" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="464" y="890" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MATCH ROUTE</text>
        <rect class="dd-mask" x="430" y="1085" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="466" y="1094" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHECK STATE</text>
        <rect class="dd-mask" x="193" y="1273" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="243" y="1282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESOLVE INSTANC…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client / Browser / Mobile">
          <rect class="dd-mask" x="364" y="76" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="76" width="216" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="388" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="472" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client / Browser / Mobile</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: TLS Termination">
          <rect class="dd-mask" x="396" y="244" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="396" y="244" width="152" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="404" y="250" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="418" y="259" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="472" y="287" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TLS Termination</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Authentication">
          <rect class="dd-mask" x="396" y="412" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="396" y="412" width="152" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="404" y="418" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="427" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="472" y="455" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Authentication</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Rate Limiter">
          <rect class="dd-mask" x="396" y="596" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="596" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="602" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="611" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="639" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rate Limiter</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Route Matcher, Redis">
          <rect class="dd-mask" x="292" y="780" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="780" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="786" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="795" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="823" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Route Matcher</text>
          <rect class="dd-mask" x="496" y="780" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="780" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="786" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="795" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="572" y="817" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="572" y="835" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">rate_limit_counters</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Circuit Breaker, PostgreSQL">
          <rect class="dd-mask" x="256" y="992" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="992" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="998" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="1007" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="332" y="1035" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Circuit Breaker</text>
          <rect class="dd-mask" x="460" y="984" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="460" y="984" width="224" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="468" y="990" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="482" y="999" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="572" y="1023" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="572" y="1041" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">routes, api_keys, · certificates,</text>
          <text class="dd-txt-muted" x="572" y="1054" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">rules</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Load Balancer, In-Memory">
          <rect class="dd-mask" x="292" y="1188" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="1188" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="1194" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="1203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="368" y="1231" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
          <text class="dd-wm-accent" x="436" y="1246" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="496" y="1188" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="1188" width="156" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="1194" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="518" y="1203" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="574" y="1225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">In-Memory</text>
          <text class="dd-txt-muted" x="574" y="1243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">circuit_breaker_state</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: etcd / Consul, Service A, Service B">
          <rect class="dd-mask" x="88" y="1408" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="1408" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="1414" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="110" y="1423" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="164" y="1445" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">etcd / Consul</text>
          <text class="dd-txt-muted" x="164" y="1463" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">service_registry</text>
          <rect class="dd-mask" x="292" y="1408" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="1408" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="1414" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="1423" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="1451" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service A</text>
          <rect class="dd-mask" x="496" y="1408" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="1408" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="1414" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="1423" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="1451" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service B</text>
          <rect class="dd-mask" x="700" y="1408" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="1408" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="708" y="1414" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="722" y="1423" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="776" y="1451" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service C</text>
        </g>
        <line class="dd-rule" x1="40" y1="1508" x2="920" y2="1508" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1524" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1536" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1544" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="1536" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="1544" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="280" y="1536" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1544" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="395" y="1536" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1544" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="505" y="1536" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1544" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Table Responsibilities

| Table                     | Purpose                                       | Why It Exists                                                                                             |
| ------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **routes**                | Maps incoming requests to backend services    | Decouples external API paths from internal service topology; enables versioning and migration             |
| **api_keys**              | Authentication credentials for API clients    | Enables per-client identification, scoping, and rate limiting without coupling to user accounts           |
| **rate_limit_rules**      | Configures rate limiting policies             | Separates rate limit configuration from enforcement; supports per-client, per-endpoint, and global limits |
| **rate_limit_counters**   | Real-time request counts (Redis)              | In-memory counters for sub-millisecond rate limit checks; ephemeral by design with TTL                    |
| **circuit_breaker_state** | Tracks upstream service health (in-memory)    | Prevents cascading failures by stopping requests to unhealthy services; must be fast so kept in memory    |
| **certificates**          | TLS certificates for HTTPS termination        | Centralizes certificate management with auto-renewal support                                              |
| **service_registry**      | Live service instance directory (etcd/Consul) | Enables dynamic service discovery and load balancing without hardcoded addresses                          |

---

## Detailed Field Descriptions

### routes

| Field              | Type     | Description                                                                                                 |
| ------------------ | -------- | ----------------------------------------------------------------------------------------------------------- |
| route_id           | PK, UUID | Unique route identifier                                                                                     |
| match_host         | VARCHAR  | Hostname to match (e.g., api.example.com); enables multi-tenant routing on a single gateway                 |
| match_path_pattern | VARCHAR  | URL path pattern with parameter support (e.g., /v1/users/{id}); matched in priority order                   |
| match_methods      | ARRAY    | HTTP methods this route handles (GET, POST, etc.); enables method-level routing to different services       |
| target_service     | VARCHAR  | Backend service name (resolved via service_registry)                                                        |
| target_port        | INT      | Port on the target service                                                                                  |
| strip_prefix       | BOOLEAN  | Whether to strip the matched prefix before forwarding (e.g., /api/v1/users becomes /users)                  |
| timeout_ms         | INT      | Request timeout; set per-route because some endpoints (file uploads) need longer timeouts                   |
| retry_count        | INT      | Number of retries on failure; set per-route because idempotent GETs can retry safely but POSTs often cannot |
| priority           | INT      | Route evaluation order; higher priority routes are checked first to handle overlapping patterns             |

### api_keys

| Field           | Type      | Description                                                                          |
| --------------- | --------- | ------------------------------------------------------------------------------------ |
| key_id          | PK, UUID  | Unique key identifier (not the key itself)                                           |
| key_hash        | VARCHAR   | SHA-256 hash of the API key; raw keys are never stored for security                  |
| client_name     | VARCHAR   | Human-readable name for the client using this key                                    |
| scopes          | ARRAY     | Permissions granted (e.g., read:users, write:orders); enables least-privilege access |
| rate_limit_tier | VARCHAR   | Which rate limit tier this client falls under (free, pro, enterprise)                |
| is_active       | BOOLEAN   | Kill switch to immediately revoke access without deleting the key record             |
| created_at      | TIMESTAMP | When the key was issued                                                              |
| expires_at      | TIMESTAMP | Key expiration; forces regular rotation for security hygiene                         |

### rate_limit_rules

| Field          | Type     | Description                                                                                                  |
| -------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| rule_id        | PK, UUID | Unique rule identifier                                                                                       |
| scope          | ENUM     | global, per_client, per_endpoint; determines the granularity of the limit                                    |
| key_pattern    | VARCHAR  | Pattern for constructing the Redis key (e.g., {client_id}:{endpoint}); templated to support flexible scoping |
| max_requests   | INT      | Maximum number of requests allowed in the window                                                             |
| window_seconds | INT      | Duration of the rate limit window; common values are 1 (burst), 60 (per-minute), 3600 (per-hour)             |

### rate_limit_counters (Redis)

| Field   | Type   | Description                                                                                   |
| ------- | ------ | --------------------------------------------------------------------------------------------- |
| key     | STRING | Constructed key: rl:{client_id}:{endpoint}:{window}; encodes all dimensions of the rate limit |
| counter | INT    | Current request count in this window; incremented atomically with INCR                        |
| TTL     | INT    | Set to window_seconds on first request; counter auto-expires when window closes               |

### circuit_breaker_state (in-memory)

| Field            | Type      | Description                                                                                  |
| ---------------- | --------- | -------------------------------------------------------------------------------------------- |
| service_name     | KEY       | The upstream service this breaker protects                                                   |
| state            | ENUM      | closed (normal), open (blocking requests), half_open (testing recovery)                      |
| failure_count    | INT       | Consecutive failures; when threshold is exceeded, state transitions to open                  |
| last_failure_at  | TIMESTAMP | Used to calculate whether the recovery_timeout has elapsed                                   |
| recovery_timeout | DURATION  | How long to wait in open state before transitioning to half_open and allowing a test request |

### certificates

| Field             | Type      | Description                                                                               |
| ----------------- | --------- | ----------------------------------------------------------------------------------------- |
| cert_id           | PK, UUID  | Unique certificate identifier                                                             |
| domain            | VARCHAR   | Domain name this certificate covers (may include wildcards)                               |
| cert_pem          | TEXT      | PEM-encoded certificate chain                                                             |
| key_pem_encrypted | TEXT      | PEM-encoded private key, encrypted at rest; decrypted only in memory during TLS handshake |
| expires_at        | TIMESTAMP | Certificate expiration; monitored for renewal alerts                                      |
| auto_renew        | BOOLEAN   | Whether to automatically renew via ACME/Let's Encrypt before expiration                   |

### service_registry (etcd/Consul)

| Field        | Type    | Description                                                                              |
| ------------ | ------- | ---------------------------------------------------------------------------------------- |
| service_name | KEY     | Logical service name (e.g., user-service)                                                |
| instances    | ARRAY   | List of available instances, each containing host, port, health status, weight, and zone |
| host         | VARCHAR | IP or hostname of the instance                                                           |
| port         | INT     | Port the instance is listening on                                                        |
| health       | ENUM    | healthy, unhealthy, draining; unhealthy instances are removed from load balancing        |
| weight       | INT     | Relative weight for weighted load balancing; higher weight = more traffic                |
| zone         | VARCHAR | Availability zone; enables zone-aware routing to minimize latency                        |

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
      <svg viewBox="0 0 960 816" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-1-1-title 36-api-gateway-1-1-desc">
        <title id="36-api-gateway-1-1-title">ER Diagram</title>
        <desc id="36-api-gateway-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across routes, service_registry, api_keys, rate_limit_rules and 3 related components.</desc>
        <defs>
          <pattern id="36-api-gateway-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-api-gateway-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-api-gateway-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-api-gateway-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-api-gateway-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-api-gateway-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 240,252 V 264 Q 240,272 248,272 H 812 Q 820,272 820,280 V 496 Q 820,504 812,504 H 480 Q 472,504 472,512 V 548" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#36-api-gateway-1-1-arrow)"/>
        <rect class="dd-mask" x="480" y="279" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="530" y="288" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· MANY ROUTES T…</text>
        <rect class="dd-mask" x="144" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="144" y="48" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="144" y1="92" x2="336" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="156" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="156" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">routes</text>
        <text class="dd-txt-ink" x="156" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID route_id PK</text>
        <text class="dd-txt-ink" x="156" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR match_host</text>
        <text class="dd-txt-ink" x="156" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR match_path_pattern</text>
        <text class="dd-txt-ink" x="156" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY match_methods</text>
        <text class="dd-txt-ink" x="156" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR target_service</text>
        <text class="dd-txt-ink" x="156" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT target_port</text>
        <text class="dd-txt-ink" x="156" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN strip_prefix</text>
        <text class="dd-txt-ink" x="156" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="376" y="548" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="548" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="592" x2="568" y2="592" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="563" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="582" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">service_registry</text>
        <text class="dd-txt-ink" x="388" y="608" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">KEY service_name</text>
        <text class="dd-txt-ink" x="388" y="626" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY instances</text>
        <text class="dd-txt-ink" x="388" y="644" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR host</text>
        <text class="dd-txt-ink" x="388" y="662" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT port</text>
        <text class="dd-txt-ink" x="388" y="680" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM health</text>
        <text class="dd-txt-ink" x="388" y="698" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT weight</text>
        <text class="dd-txt-ink" x="388" y="716" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR zone</text>
        <rect class="dd-mask" x="376" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="48" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="92" x2="568" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">api_keys</text>
        <text class="dd-txt-ink" x="388" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID key_id PK</text>
        <text class="dd-txt-ink" x="388" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR key_hash</text>
        <text class="dd-txt-ink" x="388" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR client_name</text>
        <text class="dd-txt-ink" x="388" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY scopes</text>
        <text class="dd-txt-ink" x="388" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR rate_limit_tier</text>
        <text class="dd-txt-ink" x="388" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_active</text>
        <text class="dd-txt-ink" x="388" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <text class="dd-txt-ink" x="388" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="608" y="76" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="608" y="76" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="608" y1="120" x2="800" y2="120" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="620" y="91" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="620" y="110" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">rate_limit_rules</text>
        <text class="dd-txt-ink" x="620" y="136" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID rule_id PK</text>
        <text class="dd-txt-ink" x="620" y="154" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM scope</text>
        <text class="dd-txt-ink" x="620" y="172" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR key_pattern</text>
        <text class="dd-txt-ink" x="620" y="190" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT max_requests</text>
        <text class="dd-txt-ink" x="620" y="208" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT window_seconds</text>
        <rect class="dd-mask" x="144" y="344" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="144" y="344" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="144" y1="388" x2="336" y2="388" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="156" y="359" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="156" y="378" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">rate_limit_counters</text>
        <text class="dd-txt-ink" x="156" y="404" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING key</text>
        <text class="dd-txt-ink" x="156" y="422" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT counter</text>
        <text class="dd-txt-ink" x="156" y="440" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT TTL</text>
        <rect class="dd-mask" x="376" y="324" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="324" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="368" x2="568" y2="368" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="339" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="358" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">circuit_breaker_state</text>
        <text class="dd-txt-ink" x="388" y="384" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">KEY service_name</text>
        <text class="dd-txt-ink" x="388" y="402" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM state</text>
        <text class="dd-txt-ink" x="388" y="420" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT failure_count</text>
        <text class="dd-txt-ink" x="388" y="438" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP last_failure_at</text>
        <text class="dd-txt-ink" x="388" y="456" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DURATION recovery_timeout</text>
        <rect class="dd-mask" x="608" y="316" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="608" y="316" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="608" y1="360" x2="800" y2="360" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="620" y="331" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="620" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">certificates</text>
        <text class="dd-txt-ink" x="620" y="376" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID cert_id PK</text>
        <text class="dd-txt-ink" x="620" y="394" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR domain</text>
        <text class="dd-txt-ink" x="620" y="412" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT cert_pem</text>
        <text class="dd-txt-ink" x="620" y="430" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT key_pem_encrypted</text>
        <text class="dd-txt-ink" x="620" y="448" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP expires_at</text>
        <text class="dd-txt-ink" x="620" y="466" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN auto_renew</text>
        <line class="dd-rule" x1="40" y1="764" x2="920" y2="764" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="780" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="790" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="798" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="790" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="798" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **TLS Termination**: Request arrives over HTTPS. The gateway matches the SNI hostname against `certificates` to select the right certificate for the TLS handshake. Decrypted request proceeds to the next stage.

2. **Authentication**: The gateway extracts the API key from the request header and hashes it. The hash is looked up in `api_keys`. If not found or expired or inactive, the request is rejected with 401. The matched key's `scopes` are attached to the request context.

3. **Rate Limit Check**: Using the client's `rate_limit_tier` and the matched endpoint, the gateway constructs a Redis key from the `rate_limit_rules` key_pattern. It atomically increments the `rate_limit_counters` counter. If the counter exceeds `max_requests`, the request is rejected with 429 and a Retry-After header.

4. **Route Matching**: The gateway evaluates `routes` in priority order, matching the request's host, path, and method. The first matching route determines the `target_service` and configuration (timeout, retries, prefix stripping).

5. **Service Discovery**: The `target_service` name is resolved via `service_registry` (etcd/Consul) to get the list of healthy instances with their weights and zones.

6. **Load Balancing**: The gateway selects an instance using weighted round-robin or least-connections, preferring instances in the same availability zone to minimize latency.

7. **Circuit Breaker Check**: Before forwarding, the gateway checks the `circuit_breaker_state` for the target service. If the breaker is **open**, the request is immediately rejected with 503 without contacting the upstream. If **half_open**, one test request is allowed through.

8. **Forward Request**: The request is forwarded to the selected instance. If it fails and `retry_count > 0` and the request is idempotent, retries are attempted against different instances.

9. **Circuit Breaker Update**: If the request succeeds, the failure_count is reset. If it fails, failure_count is incremented. When failure_count exceeds the threshold, the breaker transitions to **open** with a recovery_timeout.

10. **Response**: The gateway adds tracing headers (X-Request-ID, X-Trace-ID) and returns the response to the client.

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
      <svg viewBox="0 0 960 2340" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-2-2-title 36-api-gateway-2-2-desc">
        <title id="36-api-gateway-2-2-title">Data Flow</title>
        <desc id="36-api-gateway-2-2-desc">Architecture diagram for Data Flow illustrating relationships across Request Arrives over HTTPS, TLS Termination Match SNI hostname to certificates, Extract API Key from Header, Key valid, active, not expired? and 17 rel</desc>
        <defs>
          <pattern id="36-api-gateway-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-api-gateway-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-api-gateway-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-api-gateway-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-api-gateway-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-api-gateway-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 121 Q 480,124 483,124 H 483 Q 486,124 486,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 490,228 V 241 Q 490,248 483,248 H 483 Q 476,248 476,255 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,348 V 368 H 468 V 412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 457,480 V 492 Q 457,500 449,500 H 382 Q 374,500 374,508 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,480 V 508 Q 503,516 511,516 H 596 Q 604,516 604,524 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 608,620 V 632 Q 608,640 600,640 H 491 Q 483,640 483,648 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,740 V 760 H 480 V 804" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 461,872 V 884 Q 461,892 453,892 H 368 Q 360,892 360,900 V 952" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,872 V 900 Q 507,908 515,908 H 578 Q 586,908 586,916 V 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 590,1020 V 1040 Q 590,1048 582,1048 H 502 Q 494,1048 494,1056 V 1092" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1152 V 1164 Q 482,1172 490,1172 H 507 Q 515,1172 515,1180 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 480,1292 V 1356" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-api-gateway-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 445,1424 V 1436 Q 445,1444 437,1444 H 372 Q 364,1444 364,1452 V 1520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1424 V 1452 Q 480,1460 488,1460 H 574 Q 582,1460 582,1468 V 1520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 515,1424 V 1468 Q 515,1476 523,1476 H 576 a 6,6 0 0,1 12,0 H 704 Q 712,1476 712,1484 V 1588 Q 712,1596 704,1596 H 533 Q 525,1596 525,1604 V 1656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 594,1576 V 1604 Q 594,1612 586,1612 H 531 a 6,6 0 0,0 -12,0 H 459 Q 451,1612 451,1620 V 1656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1712 V 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 465,1844 V 1856 Q 465,1864 457,1864 H 394 Q 386,1864 386,1872 V 1940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 511,1844 V 1872 Q 511,1880 519,1880 H 615 Q 623,1880 623,1888 V 1940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 577,1940 V 1904 Q 577,1896 569,1896 H 392 a 6,6 0 0,0 -12,0 H 260 Q 252,1896 252,1888 V 1196 Q 252,1188 260,1188 H 437 Q 445,1188 445,1196 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 600,2008 V 2024 Q 600,2032 592,2032 H 490 Q 482,2032 482,2040 V 2076" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,2136 V 2156 H 478 V 2200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,1292 V 1356"/>
        <rect class="dd-mask" x="404" y="507" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="516" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="538" y="497" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="506" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="394" y="899" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="410" y="908" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="534" y="889" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="898" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="386" y="1451" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="1460" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OPEN</text>
        <rect class="dd-mask" x="499" y="1441" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="531" y="1450" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HALF-OPEN</text>
        <rect class="dd-mask" x="590" y="1457" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="614" y="1466" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLOSED</text>
        <rect class="dd-mask" x="410" y="1871" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="1880" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="555" y="1861" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="567" y="1870" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="212" y="1536" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="228" y="1545" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="529" y="2013" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="541" y="2022" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Request Arrives over HTTPS, TLS Termination, Extract API Key from Heade">
          <rect class="dd-mask" x="368" y="48" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="368" y="48" width="224" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Request Arrives over HTTPS</text>
          <rect class="dd-mask" x="368" y="168" width="228" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="368" y="168" width="228" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="482" y="194" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TLS Termination</text>
          <text class="dd-txt-muted" x="482" y="212" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Match SNI hostname to certificates</text>
          <rect class="dd-mask" x="364" y="292" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="292" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="324" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Extract API Key from Header</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Key valid,, Reject 401 Unauthorized, Construct Redis Key">
          <rect class="dd-mask" x="404" y="412" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="412" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="418" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="427" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="449" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Key valid,</text>
          <text class="dd-txt-muted" x="480" y="467" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">active, not expired?</text>
          <rect class="dd-mask" x="272" y="560" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="272" y="560" width="204" height="56" rx="20" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="374" y="592" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reject 401 Unauthorized</text>
          <rect class="dd-mask" x="516" y="560" width="176" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="516" y="560" width="176" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Construct Redis Key</text>
          <text class="dd-txt-muted" x="604" y="604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">from rate_limit_rules</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: INCR rate_limit_counter, Counter &gt;">
          <rect class="dd-mask" x="376" y="684" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="684" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="716" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INCR rate_limit_counter</text>
          <rect class="dd-mask" x="404" y="804" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="804" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="810" width="40" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="432" y="819" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="841" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Counter &gt;</text>
          <text class="dd-txt-muted" x="480" y="859" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">max_requests?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Reject 429 Too Many Requests, Match Route by, Resolve target_service">
          <rect class="dd-mask" x="272" y="952" width="176" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="272" y="952" width="176" height="76" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="360" y="979" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reject 429 Too Many</text>
          <text class="dd-txt-ink" x="360" y="994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Requests</text>
          <text class="dd-txt-muted" x="360" y="1012" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Retry-After header</text>
          <rect class="dd-mask" x="488" y="960" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="960" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="986" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Match Route by</text>
          <text class="dd-txt-muted" x="586" y="1004" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">host, path, method, priority</text>
          <rect class="dd-mask" x="384" y="1092" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1092" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Resolve target_service</text>
          <text class="dd-txt-muted" x="482" y="1136" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">via service_registry</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Select Instance, Circuit Breaker">
          <rect class="dd-mask" x="368" y="1232" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1232" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1258" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Select Instance</text>
          <text class="dd-txt-muted" x="480" y="1276" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">weighted round-robin / zone-aware</text>
          <rect class="dd-mask" x="404" y="1356" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="1356" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="1362" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="1371" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Circuit Breaker</text>
          <text class="dd-txt-muted" x="480" y="1411" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">state?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Reject 503 Service Unavailable, Allow One Test Request, Forward Request">
          <rect class="dd-mask" x="280" y="1520" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="1520" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="364" y="1545" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reject 503 Service</text>
          <text class="dd-txt-ink" x="364" y="1560" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Unavailable</text>
          <rect class="dd-mask" x="488" y="1520" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="488" y="1520" width="196" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="1552" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Allow One Test Request</text>
          <rect class="dd-mask" x="364" y="1656" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="1656" width="232" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1688" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Forward Request to Instance</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Request, Reset failure_count, Retries">
          <rect class="dd-mask" x="404" y="1776" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="1776" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="1782" width="40" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="432" y="1791" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1813" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Request</text>
          <text class="dd-txt-muted" x="480" y="1831" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">succeeded?</text>
          <rect class="dd-mask" x="288" y="1940" width="196" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="1940" width="196" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="386" y="1966" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reset failure_count</text>
          <text class="dd-txt-muted" x="386" y="1984" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Add tracing headers · Return</text>
          <text class="dd-txt-muted" x="386" y="1997" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">response</text>
          <rect class="dd-mask" x="524" y="1940" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="1940" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="532" y="1946" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="552" y="1955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="600" y="1977" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retries</text>
          <text class="dd-txt-muted" x="600" y="1995" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">remaining?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Increment failure_count, Return Error Response">
          <rect class="dd-mask" x="368" y="2076" width="228" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="2076" width="228" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="2102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Increment failure_count</text>
          <text class="dd-txt-muted" x="482" y="2120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Open breaker if threshold exceeded</text>
          <rect class="dd-mask" x="384" y="2200" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="2200" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="2232" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return Error Response</text>
        </g>
        <line class="dd-rule" x1="40" y1="2288" x2="920" y2="2288" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2304" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="2316" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="2316" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="2324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="280" y="2316" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="2324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="395" y="2316" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="2324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="505" y="2316" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="2324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Key Design Decisions for Interviews

- **Why hash API keys instead of storing them in plain text?** API keys are credentials. If the database is breached, plain-text keys would allow immediate impersonation. Hashing means compromised data cannot be used directly. The raw key is only seen at creation time and given to the client once.

- **Why Redis for rate limit counters?** Rate limit checks happen on every single request and must complete in sub-milliseconds. Relational databases cannot handle this volume with acceptable latency. Redis INCR is atomic and O(1), and TTL-based expiration handles window cleanup automatically.

- **Why in-memory circuit breaker state?** Circuit breaker decisions must be instantaneous (no network calls). The state is local to each gateway instance, which means different instances may have slightly different views -- this is acceptable because circuit breakers are probabilistic protection, not exact accounting.

- **Why a separate service registry (etcd/Consul)?** Hardcoding service addresses breaks in dynamic environments (Kubernetes, auto-scaling). A service registry provides live, health-checked service discovery. etcd/Consul also provide watch APIs so the gateway is notified of changes immediately rather than polling.

- **Why per-route timeout and retry configuration?** A file upload endpoint might need a 60-second timeout, while a health check needs 2 seconds. Similarly, idempotent GET requests can safely retry on failure, but retrying a POST might create duplicates. Per-route configuration handles these differences.

- **Why priority on routes?** Path patterns can overlap (e.g., /users/{id} vs /users/me). Without priority, the match order would be ambiguous. Explicit priority ensures /users/me (higher priority) is matched before /users/{id}.
