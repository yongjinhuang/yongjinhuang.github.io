# Data Model: Video Streaming (YouTube)

A video streaming platform handles two fundamentally different workloads: the upload pipeline (ingest, transcode, store) and the streaming pipeline (serve adaptive bitrate video segments via CDN). The data model reflects this split — PostgreSQL for metadata and social features, Cassandra for high-volume per-user data like watch history, and S3/CDN for the actual video segments.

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
      <svg viewBox="0 0 960 1384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-video-streaming-0-0-title 08-video-streaming-0-0-desc">
        <title id="08-video-streaming-0-0-title">High-Level Architecture</title>
        <desc id="08-video-streaming-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Web Client, Mobile Client, API Server, S3 Upload Pre-signed URL and 9 related components.</desc>
        <defs>
          <pattern id="08-video-streaming-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-video-streaming-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-video-streaming-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-video-streaming-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-video-streaming-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-video-streaming-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="140" y="48" width="388" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="152" y="52" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="178" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CLIENTS</text>
        <rect class="dd-zone" x="140" y="1204" width="592" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="152" y="1208" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="178" y="1217" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">STORAGE</text>
        <path class="dd-line-muted" d="M 197,140 V 172 Q 197,180 205,180 H 301 Q 309,180 309,188 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 401,140 V 188 Q 401,196 393,196 H 363 Q 355,196 355,204 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 313,408 V 440 Q 313,448 321,448 H 432 Q 440,448 440,456 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 432,616 V 644 Q 432,652 424,652 H 417 Q 409,652 409,660 V 752" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-video-streaming-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 454,816 V 844 Q 454,852 462,852 H 648 Q 656,852 656,860 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 683,1032 V 1060 Q 683,1068 675,1068 H 625 Q 617,1068 617,1076 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 629,1032 V 1076 Q 629,1084 621,1084 H 623 a 6,6 0 0,0 -12,0 H 244 Q 236,1084 236,1092 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 359,408 V 456 Q 359,464 367,464 H 434 a 6,6 0 0,1 12,0 H 756 Q 764,464 764,472 V 1092 Q 764,1100 756,1100 H 623 a 6,6 0 0,0 -12,0 H 279 Q 271,1100 271,1108 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 232,140 V 204 Q 232,212 240,212 H 303 a 6,6 0 0,1 12,0 H 349 a 6,6 0 0,1 12,0 H 493 Q 501,212 501,220 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 436,140 V 220 Q 436,228 444,228 H 495 a 6,6 0 0,1 12,0 H 528 Q 536,228 536,236 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 540,412 V 472 Q 540,480 548,480 H 772 Q 780,480 780,488 V 1108 Q 780,1116 772,1116 H 671 Q 663,1116 663,1124 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 640,144 V 236 Q 640,244 632,244 H 579 Q 571,244 571,252 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 398,816 V 860 Q 398,868 390,868 H 212 Q 204,868 204,876 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 426,816 V 884 H 422 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 208,1032 V 1129 Q 208,1132 205,1132 H 204 Q 201,1132 201,1135 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 418,1032 V 1148 H 413 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 267,140 V 252 Q 267,260 275,260 H 303 a 6,6 0 0,1 12,0 H 349 a 6,6 0 0,1 12,0 H 495 a 6,6 0 0,1 12,0 H 530 a 6,6 0 0,1 12,0 H 565 a 6,6 0 0,1 12,0 H 788 Q 796,260 796,268 V 660 Q 796,668 788,668 H 786 a 6,6 0 0,0 -12,0 H 770 a 6,6 0 0,0 -12,0 H 452 Q 444,668 444,676 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 471,140 V 268 Q 471,276 479,276 H 495 a 6,6 0 0,1 12,0 H 530 a 6,6 0 0,1 12,0 H 565 a 6,6 0 0,1 12,0 H 804 Q 812,276 812,284 V 676 Q 812,684 804,684 H 786 a 6,6 0 0,0 -12,0 H 770 a 6,6 0 0,0 -12,0 H 487 Q 479,684 479,692 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 482,816 V 892 Q 482,900 490,900 H 650 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 820 Q 828,900 828,908 V 1156 Q 828,1164 820,1164 H 669 a 6,6 0 0,0 -12,0 H 623 a 6,6 0 0,0 -12,0 H 467 Q 459,1164 459,1172 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 432,616 V 644 Q 432,652 424,652 H 417 Q 409,652 409,660 V 752"/>
        <rect class="dd-mask" x="317" y="256" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="341" y="265" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPLOAD</text>
        <rect class="dd-mask" x="363" y="282" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="387" y="291" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPLOAD</text>
        <rect class="dd-mask" x="330" y="429" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="376" y="438" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PRE-SIGNED URL</text>
        <rect class="dd-mask" x="417" y="696" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="457" y="705" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVENT NOTIFY</text>
        <rect class="dd-mask" x="625" y="1144" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="675" y="1153" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SEGMENTS + MANI…</text>
        <rect class="dd-mask" x="404" y="1065" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="432" y="1074" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">METADATA</text>
        <rect class="dd-mask" x="772" y="776" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="818" y="785" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VIDEO METADATA</text>
        <rect class="dd-mask" x="342" y="193" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="366" y="202" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STREAM</text>
        <rect class="dd-mask" x="544" y="280" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="568" y="289" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STREAM</text>
        <rect class="dd-mask" x="788" y="792" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="822" y="801" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <rect class="dd-mask" x="648" y="188" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="698" y="197" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SELECT RESOLUTI…</text>
        <rect class="dd-mask" x="216" y="1076" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="266" y="1085" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPDATE VIEW_COU…</text>
        <rect class="dd-mask" x="426" y="1084" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="444" y="1093" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">READ</text>
        <rect class="dd-mask" x="492" y="241" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="532" y="250" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WATCH EVENTS</text>
        <rect class="dd-mask" x="820" y="474" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="860" y="483" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WATCH EVENTS</text>
        <rect class="dd-mask" x="602" y="1171" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="644" y="1180" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WRITE HISTORY</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web Client, Mobile Client, ABR Algorithm">
          <rect class="dd-mask" x="156" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="156" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="164" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="180" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="232" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web Client</text>
          <rect class="dd-mask" x="360" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="360" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="368" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="384" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="436" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile Client</text>
          <rect class="dd-mask" x="564" y="76" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="564" y="76" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="572" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="588" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="640" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ABR Algorithm</text>
          <text class="dd-txt-muted" x="640" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on Client</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Server, CDN">
          <rect class="dd-mask" x="256" y="344" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="344" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="350" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="359" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="332" y="387" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Server</text>
          <rect class="dd-mask" x="460" y="344" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="460" y="344" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="468" y="350" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="486" y="359" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="536" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN</text>
          <text class="dd-txt-muted" x="536" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Edge Cache</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: S3 Upload">
          <rect class="dd-mask" x="360" y="548" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="360" y="548" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="368" y="554" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="386" y="563" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="436" y="585" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3 Upload</text>
          <text class="dd-txt-muted" x="436" y="603" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pre-signed URL</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Kafka">
          <rect class="dd-mask" x="360" y="752" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="360" y="752" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="368" y="758" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="386" y="767" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="436" y="795" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka</text>
          <text class="dd-wm-accent" x="504" y="810" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Transcoding Workers, Counter Service, Recommendation Engine">
          <rect class="dd-mask" x="568" y="968" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="568" y="968" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="576" y="974" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="592" y="983" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="656" y="1011" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transcoding Workers</text>
          <rect class="dd-mask" x="124" y="968" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="124" y="968" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="132" y="974" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="146" y="983" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="200" y="1011" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Counter Service</text>
          <rect class="dd-mask" x="328" y="968" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="968" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="974" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="983" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="422" y="1011" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Recommendation Engine</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: PostgreSQL, Cassandra, S3">
          <rect class="dd-mask" x="156" y="1232" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="156" y="1232" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="164" y="1238" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="178" y="1247" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="232" y="1269" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="232" y="1287" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Metadata</text>
          <rect class="dd-mask" x="360" y="1232" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="360" y="1232" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="368" y="1238" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="382" y="1247" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="436" y="1269" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cassandra</text>
          <text class="dd-txt-muted" x="436" y="1287" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Watch History</text>
          <rect class="dd-mask" x="564" y="1232" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="564" y="1232" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="572" y="1238" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="590" y="1247" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="640" y="1269" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3</text>
          <text class="dd-txt-muted" x="640" y="1287" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Video Segments</text>
        </g>
        <line class="dd-rule" x1="40" y1="1332" x2="920" y2="1332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1360" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Table Responsibilities

| Table               | Purpose                            | Storage    | Key Characteristic                   |
| ------------------- | ---------------------------------- | ---------- | ------------------------------------ |
| **videos**          | Core video metadata and counters   | PostgreSQL | Central entity, heavily read         |
| **video_encodings** | Per-resolution encoding details    | PostgreSQL | One video → many encodings           |
| **channels**        | Creator channel profiles           | PostgreSQL | Denormalized subscriber_count        |
| **comments**        | User comments on videos            | PostgreSQL | High write volume on popular videos  |
| **watch_history**   | Per-user viewing history           | Cassandra  | Partitioned by user, ordered by time |
| **subscriptions**   | Channel subscription relationships | PostgreSQL | Composite PK prevents duplicates     |
| **playlists**       | User-created video collections     | PostgreSQL | Supports public/private              |
| **playlist_items**  | Videos within a playlist           | PostgreSQL | Ordered by position                  |

## Detailed Field Descriptions

### videos (PostgreSQL)

| Field         | Type                                                          | Description                                                                                                                  |
| ------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| video_id      | BIGINT, PK (Snowflake)                                        | Globally unique, time-sortable. Snowflake IDs avoid coordination across upload servers.                                      |
| uploader_id   | BIGINT, FK → channels.owner_id, INDEX                         | Who uploaded the video. Indexed for "all videos by this creator" queries.                                                    |
| title         | VARCHAR(500)                                                  | Video title. Indexed for full-text search (via separate search index like Elasticsearch).                                    |
| description   | TEXT                                                          | Long-form description. May contain links, hashtags, timestamps.                                                              |
| duration_sec  | INT                                                           | Video length in seconds. Used for UI display and recommendation filtering (short vs. long content).                          |
| file_size     | BIGINT                                                        | Original upload file size in bytes. Used for storage accounting and quota enforcement.                                       |
| status        | ENUM('uploading','processing','published','failed','removed') | Lifecycle state. Videos are not visible until status = 'published'. Processing includes transcoding to multiple resolutions. |
| thumbnail_url | VARCHAR(500)                                                  | CDN URL for the video thumbnail. Auto-generated from video frame or custom-uploaded.                                         |
| view_count    | BIGINT, DEFAULT 0                                             | Denormalized view counter. Updated asynchronously via a counter service to avoid lock contention on viral videos.            |
| like_count    | INT, DEFAULT 0                                                | Denormalized like counter. Same async pattern as view_count.                                                                 |

**Why `status` as an enum?** The upload-to-publish pipeline has distinct stages. The status field lets the UI show appropriate states (uploading spinner, processing bar, published video) and prevents serving incomplete videos.

### video_encodings (PostgreSQL)

| Field          | Type                             | Description                                                                                                                                                  |
| -------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| video_id       | BIGINT, FK → videos.video_id     | Which video this encoding belongs to.                                                                                                                        |
| resolution     | ENUM('360p','720p','1080p','4K') | Target resolution. Each resolution is a separate encoding with different file sizes and quality.                                                             |
| bitrate        | INT                              | Encoding bitrate in kbps. Higher bitrate = better quality = larger segments. The ABR algorithm on the client selects based on available bandwidth.           |
| codec          | VARCHAR(20)                      | Video codec (e.g., H.264, H.265, VP9, AV1). Different codecs offer different compression/quality tradeoffs. H.264 is most compatible; AV1 is most efficient. |
| manifest_url   | VARCHAR(500)                     | CDN URL for the HLS/DASH manifest file (e.g., `.m3u8`). The manifest lists all segments and their URLs.                                                      |
| segment_prefix | VARCHAR(500)                     | S3 path prefix for this encoding's segments (e.g., `s3://videos/v123/1080p/`). Segments are named sequentially: `seg_001.ts`, `seg_002.ts`, etc.             |

**Why store each resolution as a separate row?** Adaptive bitrate streaming requires the client to switch between resolutions dynamically. Each resolution has different manifest URLs and segment locations. Normalizing them into separate rows makes querying "available resolutions for video X" straightforward.

### channels (PostgreSQL)

| Field            | Type                       | Description                                                                     |
| ---------------- | -------------------------- | ------------------------------------------------------------------------------- |
| channel_id       | BIGINT, PK                 | Unique channel identifier.                                                      |
| owner_id         | BIGINT, FK → users, UNIQUE | One user owns one channel. UNIQUE constraint enforces this.                     |
| name             | VARCHAR(200)               | Channel display name.                                                           |
| description      | TEXT                       | Channel description/about section.                                              |
| subscriber_count | BIGINT, DEFAULT 0          | Denormalized counter. Updated async. Displayed prominently on the channel page. |

### comments (PostgreSQL)

| Field      | Type                       | Description                                                            |
| ---------- | -------------------------- | ---------------------------------------------------------------------- |
| comment_id | BIGINT, PK (Snowflake)     | Unique comment identifier.                                             |
| video_id   | BIGINT, FK → videos, INDEX | Which video this comment is on. Indexed for "load comments for video." |
| author_id  | BIGINT, FK → users         | Who wrote the comment.                                                 |
| text       | TEXT                       | Comment content. Subject to content moderation filters.                |
| like_count | INT, DEFAULT 0             | Comment likes. Used for "top comments" sorting.                        |
| created_at | TIMESTAMP                  | When the comment was posted. Used for "newest first" sorting.          |

### watch_history (Cassandra)

| Field            | Type                           | Description                                                                                                                      |
| ---------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| user_id          | BIGINT, PARTITION KEY          | All watch history for one user lives on the same partition. Enables efficient "continue watching" queries.                       |
| watched_at       | TIMESTAMP, CLUSTERING KEY DESC | When the user watched. DESC ordering means the most recent watches are read first (the common query pattern).                    |
| video_id         | BIGINT                         | Which video was watched.                                                                                                         |
| watched_duration | INT                            | How many seconds the user actually watched. Used for recommendations (watching 90% signals interest vs. 5% signals disinterest). |
| resume_position  | INT                            | Where the user stopped watching (in seconds). Enables "continue watching" — the player seeks to this position on re-open.        |

**Why Cassandra for watch history?** Watch events are high-volume writes (billions per day) and the primary query is per-user ("what did I watch recently?"). Cassandra's partition-per-user model handles this perfectly. PostgreSQL would struggle with the write throughput and table size.

### subscriptions (PostgreSQL)

| Field         | Type                                  | Description                                                                      |
| ------------- | ------------------------------------- | -------------------------------------------------------------------------------- |
| user_id       | BIGINT, PK (composite), FK → users    | Who subscribed.                                                                  |
| channel_id    | BIGINT, PK (composite), FK → channels | Which channel they subscribed to. Composite PK prevents duplicate subscriptions. |
| subscribed_at | TIMESTAMP                             | When the subscription was created. Used for "recently subscribed" notifications. |

### playlists (PostgreSQL)

| Field       | Type                      | Description                                                                                                      |
| ----------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| playlist_id | BIGINT, PK                | Unique playlist identifier.                                                                                      |
| owner_id    | BIGINT, FK → users, INDEX | Who created the playlist.                                                                                        |
| name        | VARCHAR(200)              | Playlist title.                                                                                                  |
| is_public   | BOOLEAN, DEFAULT true     | Whether the playlist is visible to others. Private playlists (like "Watch Later") are only visible to the owner. |

### playlist_items (PostgreSQL)

| Field       | Type                   | Description                                                                             |
| ----------- | ---------------------- | --------------------------------------------------------------------------------------- |
| playlist_id | BIGINT, FK → playlists | Which playlist this item belongs to.                                                    |
| video_id    | BIGINT, FK → videos    | Which video is in the playlist.                                                         |
| position    | INT                    | Order within the playlist (1, 2, 3...). Allows reordering without deleting/reinserting. |
| added_at    | TIMESTAMP              | When the video was added.                                                               |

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
      <svg viewBox="0 0 960 1220" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-video-streaming-1-1-title 08-video-streaming-1-1-desc">
        <title id="08-video-streaming-1-1-title">ER Diagram</title>
        <desc id="08-video-streaming-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across channels, videos, video_encodings, comments and 5 related components.</desc>
        <defs>
          <pattern id="08-video-streaming-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-video-streaming-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-video-streaming-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-video-streaming-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-video-streaming-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-video-streaming-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 472,604 V 624 H 476 V 668" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-video-streaming-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 423,872 V 884 Q 423,892 415,892 H 248 Q 240,892 240,900 V 968" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-video-streaming-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,872 V 902 Q 468,908 474,908 H 474 Q 480,908 480,914 V 968" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-video-streaming-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 513,872 V 916 Q 513,924 521,924 H 696 Q 704,924 704,932 V 984" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-video-streaming-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 244,152 V 208 Q 244,216 252,216 H 812 Q 820,216 820,224 V 404 Q 820,412 812,412 H 472 Q 464,412 464,420 V 456" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#08-video-streaming-1-1-arrow)"/>
        <rect class="dd-mask" x="484" y="640" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="534" y="649" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE CHANNEL H…</text>
        <rect class="dd-mask" x="282" y="899" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="332" y="908" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE VIDEO HAS…</text>
        <rect class="dd-mask" x="488" y="932" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="538" y="941" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE VIDEO HAS…</text>
        <rect class="dd-mask" x="560" y="905" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="608" y="914" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· VIA PLAYLIST…</text>
        <rect class="dd-mask" x="482" y="223" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="532" y="232" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· VIA SUBSCRIPT…</text>
        <rect class="dd-mask" x="376" y="456" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="456" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="500" x2="568" y2="500" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="471" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="490" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">channels</text>
        <text class="dd-txt-ink" x="388" y="516" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT channel_id PK</text>
        <text class="dd-txt-ink" x="388" y="534" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT owner_id FK, UK</text>
        <text class="dd-txt-ink" x="388" y="552" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="388" y="570" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="388" y="588" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT subscriber_count</text>
        <rect class="dd-mask" x="376" y="668" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="376" y="668" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="712" x2="568" y2="712" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="388" y="683" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="388" y="702" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">videos</text>
        <text class="dd-txt-ink" x="388" y="728" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT video_id PK</text>
        <text class="dd-txt-ink" x="388" y="746" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT uploader_id FK</text>
        <text class="dd-txt-ink" x="388" y="764" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR title</text>
        <text class="dd-txt-ink" x="388" y="782" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="388" y="800" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT duration_sec</text>
        <text class="dd-txt-ink" x="388" y="818" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT file_size</text>
        <text class="dd-txt-ink" x="388" y="836" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="388" y="854" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="144" y="968" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="144" y="968" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="144" y1="1012" x2="336" y2="1012" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="156" y="983" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="156" y="1002" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">video_encodings</text>
        <text class="dd-txt-ink" x="156" y="1028" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT video_id FK</text>
        <text class="dd-txt-ink" x="156" y="1046" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM resolution</text>
        <text class="dd-txt-ink" x="156" y="1064" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT bitrate</text>
        <text class="dd-txt-ink" x="156" y="1082" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR codec</text>
        <text class="dd-txt-ink" x="156" y="1100" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR manifest_url</text>
        <text class="dd-txt-ink" x="156" y="1118" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR segment_prefix</text>
        <rect class="dd-mask" x="376" y="968" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="968" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="1012" x2="568" y2="1012" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="983" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="1002" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">comments</text>
        <text class="dd-txt-ink" x="388" y="1028" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT comment_id PK</text>
        <text class="dd-txt-ink" x="388" y="1046" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT video_id FK</text>
        <text class="dd-txt-ink" x="388" y="1064" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT author_id FK</text>
        <text class="dd-txt-ink" x="388" y="1082" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT text</text>
        <text class="dd-txt-ink" x="388" y="1100" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT like_count</text>
        <text class="dd-txt-ink" x="388" y="1118" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="608" y="984" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="608" y="984" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="608" y1="1028" x2="800" y2="1028" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="620" y="999" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="620" y="1018" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">playlists</text>
        <text class="dd-txt-ink" x="620" y="1044" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT playlist_id PK</text>
        <text class="dd-txt-ink" x="620" y="1062" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT owner_id FK</text>
        <text class="dd-txt-ink" x="620" y="1080" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="620" y="1098" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_public</text>
        <rect class="dd-mask" x="144" y="92" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="144" y="92" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="144" y1="136" x2="336" y2="136" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="156" y="107" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="156" y="126" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">users</text>
        <rect class="dd-mask" x="376" y="48" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="48" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="92" x2="568" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">watch_history</text>
        <text class="dd-txt-ink" x="388" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id</text>
        <text class="dd-txt-ink" x="388" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP watched_at</text>
        <text class="dd-txt-ink" x="388" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT video_id</text>
        <text class="dd-txt-ink" x="388" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT watched_duration</text>
        <text class="dd-txt-ink" x="388" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT resume_position</text>
        <rect class="dd-mask" x="608" y="64" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="608" y="64" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="608" y1="108" x2="800" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="620" y="79" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="620" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">subscriptions</text>
        <text class="dd-txt-ink" x="620" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id PK, FK</text>
        <text class="dd-txt-ink" x="620" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT channel_id PK, FK</text>
        <text class="dd-txt-ink" x="620" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP subscribed_at</text>
        <rect class="dd-mask" x="376" y="260" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="260" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="304" x2="568" y2="304" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="275" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="294" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">playlist_items</text>
        <text class="dd-txt-ink" x="388" y="320" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT playlist_id FK</text>
        <text class="dd-txt-ink" x="388" y="338" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT video_id FK</text>
        <text class="dd-txt-ink" x="388" y="356" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT position</text>
        <text class="dd-txt-ink" x="388" y="374" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP added_at</text>
        <line class="dd-rule" x1="40" y1="1168" x2="920" y2="1168" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1184" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1194" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1202" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1194" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1202" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```


## Data Flow

### Upload Pipeline

```html preview title="Upload Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Upload Pipeline</title>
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
      max-width: 1084px;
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
    svg { display: block; width: 100%; min-width: 1084px; }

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
    <h1>Upload Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1084 2036" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-video-streaming-2-2-title 08-video-streaming-2-2-desc">
        <title id="08-video-streaming-2-2-title">Upload Pipeline</title>
        <desc id="08-video-streaming-2-2-desc">Architecture diagram for Upload Pipeline illustrating relationships across Creator initiates upload, Server generates pre-signed S3 URL, INSERT into videos status = uploading, Client uploads directly to S3 Multipart uplo</desc>
        <defs>
          <pattern id="08-video-streaming-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-video-streaming-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-video-streaming-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-video-streaming-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-video-streaming-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-video-streaming-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 542,104 V 121 Q 542,124 539,124 H 539 Q 536,124 536,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 548,224 V 236 Q 548,244 540,244 H 540 Q 532,244 532,252 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 552,348 V 368 H 556 V 412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 539,488 V 508 H 544 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 544,608 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 544,732 V 744 Q 544,752 536,752 H 536 Q 528,752 528,760 V 796" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,852 V 864 Q 503,872 495,872 H 424 Q 416,872 416,880 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 577,852 V 880 Q 577,888 585,888 H 628 Q 636,888 636,896 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 640,988 V 1004 Q 640,1012 632,1012 H 550 Q 542,1012 542,1020 V 1056" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-video-streaming-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 489,1124 V 1136 Q 489,1144 481,1144 H 178 Q 170,1144 170,1152 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 524,1124 V 1152 Q 524,1160 516,1160 H 430 Q 422,1160 422,1168 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 560,1124 V 1168 Q 560,1176 568,1176 H 668 Q 676,1176 676,1184 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 595,1124 V 1184 Q 595,1192 603,1192 H 670 a 6,6 0 0,1 12,0 H 914 Q 922,1192 922,1200 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 174,1292 V 1304 Q 174,1312 182,1312 H 481 Q 489,1312 489,1320 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 426,1292 V 1320 Q 426,1328 434,1328 H 483 a 6,6 0 0,1 12,0 H 516 Q 524,1328 524,1336 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 680,1292 V 1336 Q 680,1344 672,1344 H 568 Q 560,1344 560,1352 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 926,1292 V 1352 Q 926,1360 918,1360 H 603 Q 595,1360 595,1368 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 542,1460 V 1480 H 540 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 540,1580 V 1600 H 542 V 1644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 542,1704 V 1768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 542,1828 V 1848 H 540 V 1892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-2-2-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 640,988 V 1004 Q 640,1012 632,1012 H 550 Q 542,1012 542,1020 V 1056"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Creator initiates upload, Server generates pre-signed S3 URL">
          <rect class="dd-mask" x="436" y="48" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="48" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="542" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Creator initiates upload</text>
          <rect class="dd-mask" x="424" y="168" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="424" y="168" width="232" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="540" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Server generates pre-signed</text>
          <text class="dd-txt-ink" x="540" y="208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3 URL</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: INSERT into videos, Client uploads directly to S3">
          <rect class="dd-mask" x="456" y="288" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="456" y="288" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="540" y="314" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT into videos</text>
          <text class="dd-txt-muted" x="540" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = uploading</text>
          <rect class="dd-mask" x="432" y="412" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="432" y="412" width="224" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="544" y="439" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client uploads directly to</text>
          <text class="dd-txt-ink" x="544" y="454" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3</text>
          <text class="dd-txt-muted" x="544" y="472" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Multipart upload - 5MB chunks</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: S3 triggers event notification, Publish to Kafka:">
          <rect class="dd-mask" x="464" y="552" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="464" y="552" width="160" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="544" y="577" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3 triggers event</text>
          <text class="dd-txt-ink" x="544" y="592" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">notification</text>
          <rect class="dd-mask" x="464" y="672" width="160" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="672" width="160" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="544" y="698" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publish to Kafka:</text>
          <text class="dd-txt-muted" x="544" y="716" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">video.uploaded</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Transcoding Workers consume event, UPDATE videos, Download original fro">
          <rect class="dd-mask" x="424" y="796" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="796" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="540" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transcoding Workers consume</text>
          <text class="dd-txt-ink" x="540" y="836" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">event</text>
          <rect class="dd-mask" x="344" y="932" width="144" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="932" width="144" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="416" y="958" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE videos</text>
          <text class="dd-txt-muted" x="416" y="976" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = processing</text>
          <rect class="dd-mask" x="528" y="932" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="528" y="932" width="216" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="636" y="964" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Download original from S3</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Transcode to multiple resolutions, 360p segments + manifest, 720p segme">
          <rect class="dd-mask" x="448" y="1056" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="448" y="1056" width="188" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="456" y="1062" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="476" y="1071" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="542" y="1094" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transcode to multiple</text>
          <text class="dd-txt-ink" x="542" y="1109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">resolutions</text>
          <rect class="dd-mask" x="64" y="1236" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="1236" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="170" y="1268" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">360p segments + manifest</text>
          <rect class="dd-mask" x="316" y="1236" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="1236" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="422" y="1268" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">720p segments + manifest</text>
          <rect class="dd-mask" x="568" y="1236" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="568" y="1236" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="676" y="1268" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1080p segments + manifest</text>
          <rect class="dd-mask" x="824" y="1236" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="824" y="1236" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="922" y="1268" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4K segments + manifest</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Upload segments to S3, Generate thumbnail">
          <rect class="dd-mask" x="448" y="1404" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="448" y="1404" width="188" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="542" y="1436" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Upload segments to S3</text>
          <rect class="dd-mask" x="456" y="1524" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="456" y="1524" width="168" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="540" y="1556" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generate thumbnail</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: INSERT video_encodings, UPDATE videos">
          <rect class="dd-mask" x="444" y="1644" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="444" y="1644" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="542" y="1670" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT video_encodings</text>
          <text class="dd-txt-muted" x="542" y="1688" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">per resolution</text>
          <rect class="dd-mask" x="472" y="1768" width="140" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="1768" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="542" y="1794" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE videos</text>
          <text class="dd-txt-muted" x="542" y="1812" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = published</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: CDN pulls segments">
          <rect class="dd-mask" x="456" y="1892" width="168" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="456" y="1892" width="168" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="540" y="1918" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN pulls segments</text>
          <text class="dd-txt-muted" x="540" y="1936" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on first viewer request</text>
        </g>
        <line class="dd-rule" x1="40" y1="1984" x2="1044" y2="1984" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2000" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="2012" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2020" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="2012" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="2020" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="2012" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="2020" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="385" y="2012" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="2020" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

### Streaming Pipeline (Adaptive Bitrate)

```html preview title="Streaming Pipeline (Adaptive Bitrate)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Streaming Pipeline (Adaptive Bitrate)</title>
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
    <h1>Streaming Pipeline (Adaptive Bitrate)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1952" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-video-streaming-3-3-title 08-video-streaming-3-3-desc">
        <title id="08-video-streaming-3-3-title">Streaming Pipeline (Adaptive Bitrate)</title>
        <desc id="08-video-streaming-3-3-desc">Architecture diagram for Streaming Pipeline (Adaptive Bitrate) illustrating relationships across User clicks play, Client requests video metadata videos + video_encodings, Client fetches HLS manifest from CDN, ABR Algori</desc>
        <defs>
          <pattern id="08-video-streaming-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-video-streaming-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-video-streaming-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-video-streaming-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-video-streaming-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-video-streaming-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 121 Q 480,124 477,124 H 477 Q 474,124 474,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 486,244 V 264 H 490 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 470,368 V 380 Q 470,388 478,388 H 493 Q 501,388 501,396 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 483,504 V 521 Q 483,524 480,524 H 480 Q 477,524 477,527 V 568" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,624 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 455,752 V 764 Q 455,772 447,772 H 400 Q 392,772 392,780 V 832" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 505,752 V 780 Q 505,788 513,788 H 560 Q 568,788 568,796 V 832" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 396,888 V 900 Q 396,908 404,908 H 441 Q 449,908 449,916 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 572,888 V 916 Q 572,924 564,924 H 523 Q 515,924 515,932 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 494,1024 V 1037 Q 494,1044 487,1044 H 487 Q 480,1044 480,1051 V 1088" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 465,1152 V 1164 Q 465,1172 457,1172 H 378 Q 370,1172 370,1180 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 511,1152 V 1180 Q 511,1188 519,1188 H 598 Q 606,1188 606,1196 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 610,1288 V 1300 Q 610,1308 602,1308 H 488 Q 480,1308 480,1316 V 1368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 374,1288 V 1316 Q 374,1324 382,1324 H 474 a 6,6 0 0,1 12,0 H 824 Q 832,1324 832,1332 V 1436 Q 832,1444 824,1444 H 526 Q 518,1444 518,1452 V 1504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,1424 V 1452 Q 480,1460 472,1460 H 470 Q 462,1460 462,1468 V 1504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 442,1560 V 1572 Q 442,1580 434,1580 H 409 Q 401,1580 401,1588 V 1656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 351,1656 V 1604 Q 351,1596 343,1596 H 136 Q 128,1596 128,1588 V 412 Q 128,404 136,404 H 451 Q 459,404 459,412 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 498,1560 V 1604 Q 498,1612 506,1612 H 574 Q 582,1612 582,1620 V 1656" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-video-streaming-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 546,1716 V 1728 Q 546,1736 538,1736 H 246 Q 238,1736 238,1744 V 1812" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 586,1716 V 1744 Q 586,1752 578,1752 H 460 Q 452,1752 452,1760 V 1812" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 626,1716 V 1760 Q 626,1768 634,1768 H 692 Q 700,1768 700,1776 V 1812" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-video-streaming-3-3-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 498,1560 V 1604 Q 498,1612 506,1612 H 574 Q 582,1612 582,1620 V 1656"/>
        <rect class="dd-mask" x="392" y="779" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="424" y="788" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAST WIFI</text>
        <rect class="dd-mask" x="494" y="769" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="536" y="778" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SLOW CELLULAR</text>
        <rect class="dd-mask" x="402" y="1179" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="1188" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIT</text>
        <rect class="dd-mask" x="540" y="1169" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="558" y="1178" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MISS</text>
        <rect class="dd-mask" x="136" y="994" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="186" y="1003" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BANDWIDTH CHANG…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User clicks play, Client requests video metadata">
          <rect class="dd-mask" x="404" y="48" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="48" width="152" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User clicks play</text>
          <rect class="dd-mask" x="384" y="168" width="188" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="384" y="168" width="188" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="195" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client requests video</text>
          <text class="dd-txt-ink" x="478" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">metadata</text>
          <text class="dd-txt-muted" x="478" y="228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">videos + video_encodings</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Client fetches HLS manifest, ABR Algorithm">
          <rect class="dd-mask" x="364" y="308" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="308" width="232" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client fetches HLS manifest</text>
          <text class="dd-txt-muted" x="480" y="352" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">from CDN</text>
          <rect class="dd-mask" x="412" y="448" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="448" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="480" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ABR Algorithm</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Measure current bandwidth, Select resolution">
          <rect class="dd-mask" x="372" y="568" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="568" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="600" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Measure current bandwidth</text>
          <rect class="dd-mask" x="400" y="688" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="688" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="694" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="731" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Select resolution</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 1080p / 4K, 360p / 720p">
          <rect class="dd-mask" x="324" y="832" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="324" y="832" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="864" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1080p / 4K</text>
          <rect class="dd-mask" x="500" y="832" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="832" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="864" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">360p / 720p</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Request segment from CDN, CDN Cache?">
          <rect class="dd-mask" x="376" y="968" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="968" width="212" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1000" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Request segment from CDN</text>
          <rect class="dd-mask" x="404" y="1088" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="404" y="1088" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="412" y="1094" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="432" y="1103" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN Cache?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Return immediately ~10ms, Fetch from S3 origin, Cache and return">
          <rect class="dd-mask" x="264" y="1232" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="1232" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="370" y="1264" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return immediately ~10ms</text>
          <rect class="dd-mask" x="516" y="1232" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="516" y="1232" width="180" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="606" y="1264" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fetch from S3 origin</text>
          <rect class="dd-mask" x="404" y="1368" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="404" y="1368" width="152" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1400" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache and return</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Client plays segment, Monitor bandwidth continuously, Async">
          <rect class="dd-mask" x="392" y="1504" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="1504" width="180" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1536" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client plays segment</text>
          <rect class="dd-mask" x="296" y="1656" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="1656" width="160" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="376" y="1681" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Monitor bandwidth</text>
          <text class="dd-txt-ink" x="376" y="1696" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">continuously</text>
          <rect class="dd-mask" x="496" y="1656" width="172" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="496" y="1656" width="172" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="582" y="1682" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Async</text>
          <text class="dd-txt-muted" x="582" y="1700" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">log watch event to Kafka</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: UPDATE watch_history, Increment view_count, Feed recommendation engine">
          <rect class="dd-mask" x="148" y="1812" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="148" y="1812" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="238" y="1844" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE watch_history</text>
          <rect class="dd-mask" x="368" y="1812" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1812" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="458" y="1844" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Increment view_count</text>
          <rect class="dd-mask" x="588" y="1812" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="1812" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="700" y="1844" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Feed recommendation engine</text>
        </g>
        <line class="dd-rule" x1="40" y1="1900" x2="920" y2="1900" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1916" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1928" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1936" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1928" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1936" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1928" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1936" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1928" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1936" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Why pre-signed URLs for upload?** Routing video file bytes through app servers would consume enormous bandwidth and memory. Pre-signed URLs let clients upload directly to S3, keeping app servers free for metadata operations. The pre-signed URL expires after a short time for security.

**Why HLS with segments?** Segments (typically 2-10 seconds each) enable adaptive bitrate: the client can switch resolutions at any segment boundary based on current bandwidth. Monolithic files cannot support this. HLS is the most widely supported streaming protocol across devices.

**Why denormalize view_count on the videos table?** The videos table is read on every video page load. Joining to a separate view_count table would add latency. The denormalized counter is updated asynchronously by a counter service that batches increments, avoiding row-lock contention when millions of users watch the same viral video.
