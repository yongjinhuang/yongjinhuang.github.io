# Hands-On Projects

Theory without practice is incomplete. This chapter provides structured, progressively
complex projects that exercise every layer of the media stack covered in this series.
Each project includes clear objectives, architecture overviews, step-by-step
implementation guidance, and extension challenges. By completing these projects, you
will have built real systems that demonstrate mastery of audio, video, and real-time
communication engineering.

---

## Project Structure

The projects are organized in four tiers of increasing complexity:

| Tier | Project                    | Key Skills                           | Estimated Time |
| ---- | -------------------------- | ------------------------------------ | -------------- |
| 1    | Custom HTML5 Video Player  | MSE, ABR, UI                         | 8-12 hours     |
| 2    | WebRTC Video Chat App      | Peer connections, signaling, ICE     | 12-16 hours    |
| 3    | Live Streaming Server      | FFmpeg, HLS/DASH, transcoding        | 16-24 hours    |
| 4    | Mini CDN with Edge Caching | Origin/edge, caching, load balancing | 20-30 hours    |

Each project builds on knowledge from previous ones. Tier 1 establishes client-side
fundamentals. Tier 2 introduces real-time communication. Tier 3 moves to server-side
media processing. Tier 4 combines everything into a distributed system.

---

## Project 1: Custom HTML5 Video Player with Adaptive Bitrate

### Objective

Build a fully custom video player from scratch using the Media Source Extensions (MSE)
API. The player will fetch fragmented MP4 (fMP4) segments, implement adaptive bitrate
(ABR) switching based on network conditions, and provide a polished UI with playback
controls, quality selection, and buffer visualization.

### Why This Project Matters

Every major streaming platform (YouTube, Netflix, Twitch) uses a custom player built
on MSE. Understanding how MSE works at the segment level -- how bytes are appended to
source buffers, how the browser's media pipeline processes them, and how ABR decisions
are made -- is foundational knowledge for any media engineer.

### Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
      max-width: 1296px;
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
    svg { display: block; width: 100%; min-width: 1296px; }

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
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1296 508" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-hands-on-projects-0-0-title 15-hands-on-projects-0-0-desc">
        <title id="15-hands-on-projects-0-0-title">Architecture</title>
        <desc id="15-hands-on-projects-0-0-desc">Architecture diagram for Architecture illustrating relationships across Origin Server (fMP4 Segments + Manifest), Segment Fetcher, MediaSource SourceBuffer, ABR Manager (EWMA Bandwidth + Buffer) and 2 related components.</desc>
        <defs>
          <pattern id="15-hands-on-projects-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-hands-on-projects-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-hands-on-projects-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-hands-on-projects-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-hands-on-projects-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-hands-on-projects-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 280,114 H 332 Q 340,114 340,122 V 364 Q 340,372 348,372 H 640 Q 648,372 648,364 V 233 Q 648,225 656,225 H 744" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-hands-on-projects-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 896,214 H 929 Q 932,214 932,217 V 217 Q 932,220 935,220 H 1028" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 612,210 H 661 Q 664,210 664,207 V 206 Q 664,203 667,203 H 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 264,206 H 348 Q 356,206 356,214 V 220 Q 356,228 364,228 H 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 280,114 H 332 Q 340,114 340,122 V 364 Q 340,372 348,372 H 640 Q 648,372 648,364 V 233 Q 648,225 656,225 H 744"/>
        <rect class="dd-mask" x="460" y="353" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="494" y="362" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP FETCH</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Origin Server, Buffer Monitor, Custom Player UI">
          <rect class="dd-mask" x="96" y="80" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="96" y="80" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="104" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="118" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="188" y="117" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Server</text>
          <text class="dd-txt-muted" x="188" y="135" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(fMP4 Segments + Manifest)</text>
          <rect class="dd-mask" x="112" y="184" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="112" y="184" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="120" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="134" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="188" y="227" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buffer Monitor</text>
          <rect class="dd-mask" x="72" y="284" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="72" y="284" width="232" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="290" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="98" y="299" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="188" y="321" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Custom Player UI</text>
          <text class="dd-txt-muted" x="188" y="339" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Scrubber, Quality Selector, Stats)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ABR Manager">
          <rect class="dd-mask" x="436" y="184" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="184" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="524" y="221" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ABR Manager</text>
          <text class="dd-txt-muted" x="524" y="239" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(EWMA Bandwidth + Buffer)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Segment Fetcher">
          <rect class="dd-mask" x="744" y="176" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="744" y="176" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="752" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="768" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="820" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Segment Fetcher</text>
          <text class="dd-wm-accent" x="888" y="246" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: MediaSource SourceBuffer">
          <rect class="dd-mask" x="1028" y="184" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1028" y="184" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1036" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1050" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1134" y="227" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MediaSource SourceBuffer</text>
        </g>
        <line class="dd-rule" x1="40" y1="456" x2="1256" y2="456" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="472" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="484" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="484" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="484" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Prerequisites

- A set of fMP4 segments at multiple bitrates (we will create these with FFmpeg)
- A simple HTTP server (Python, Node.js, or nginx)
- Understanding of MSE concepts from [10-WEB-AUDIO-VIDEO-APIS.md](./10-WEB-AUDIO-VIDEO-APIS.md)

### Step 1: Prepare Media Segments

First, create a multi-bitrate encoding ladder from a source video and segment it into
fMP4 chunks.

```bash
# Download a test video (Big Buck Bunny, 1080p)
wget https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/1080/Big_Buck_Bunny_1080_10s_1MB.mp4 \
  -O source.mp4

# Or use any local video file you have

# Create encoding ladder with fragmented MP4 output
# 360p @ 800kbps
ffmpeg -i source.mp4 \
  -vf scale=640:360 -c:v libx264 -b:v 800k -preset medium \
  -c:a aac -b:a 96k \
  -movflags +frag_keyframe+empty_moov+default_base_moof \
  -frag_duration 2000000 \
  output_360p.mp4

# 720p @ 2500kbps
ffmpeg -i source.mp4 \
  -vf scale=1280:720 -c:v libx264 -b:v 2500k -preset medium \
  -c:a aac -b:a 128k \
  -movflags +frag_keyframe+empty_moov+default_base_moof \
  -frag_duration 2000000 \
  output_720p.mp4

# 1080p @ 5000kbps
ffmpeg -i source.mp4 \
  -vf scale=1920:1080 -c:v libx264 -b:v 5000k -preset medium \
  -c:a aac -b:a 128k \
  -movflags +frag_keyframe+empty_moov+default_base_moof \
  -frag_duration 2000000 \
  output_1080p.mp4
```

For segment-based fetching, split into individual segments:

```bash
# Segment each quality level into 2-second chunks
for quality in 360p 720p 1080p; do
  mkdir -p segments/${quality}
  ffmpeg -i output_${quality}.mp4 \
    -c copy \
    -f segment -segment_time 2 \
    -segment_format mp4 \
    -movflags +frag_keyframe+empty_moov+default_base_moof \
    segments/${quality}/seg_%03d.m4s

  # Extract initialization segment
  ffmpeg -i output_${quality}.mp4 \
    -c copy -t 0 \
    -movflags +frag_keyframe+empty_moov+default_base_moof \
    segments/${quality}/init.mp4
done
```

### Step 2: Build the MSE Player Core

Create the core player that uses MediaSource to append fMP4 segments to a video element.

```javascript
// player-core.js

class SegmentPlayer {
  constructor(videoElement) {
    this.video = videoElement;
    this.mediaSource = null;
    this.sourceBuffer = null;
    this.segmentQueue = [];
    this.isAppending = false;
    this.currentQuality = '720p';
    this.segmentIndex = 0;
    this.totalSegments = 0;
  }

  async initialize(qualities) {
    this.qualities = qualities;
    this.mediaSource = new MediaSource();
    this.video.src = URL.createObjectURL(this.mediaSource);

    return new Promise((resolve, reject) => {
      this.mediaSource.addEventListener('sourceopen', () => {
        const mimeType = 'video/mp4; codecs="avc1.64001f, mp4a.40.2"';

        if (!MediaSource.isTypeSupported(mimeType)) {
          reject(new Error(`Unsupported MIME type: ${mimeType}`));
          return;
        }

        this.sourceBuffer = this.mediaSource.addSourceBuffer(mimeType);
        this.sourceBuffer.mode = 'segments';

        this.sourceBuffer.addEventListener('updateend', () => {
          this.isAppending = false;
          this.processQueue();
        });

        resolve();
      });

      this.mediaSource.addEventListener('error', (e) => {
        reject(new Error(`MediaSource error: ${e}`));
      });
    });
  }

  async loadInitSegment(quality) {
    const url = `/segments/${quality}/init.mp4`;
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    this.appendBuffer(buffer);
  }

  async fetchSegment(quality, index) {
    const url = `/segments/${quality}/seg_${String(index).padStart(3, '0')}.m4s`;
    const response = await fetch(url);

    if (!response.ok) {
      return null; // No more segments
    }

    return response.arrayBuffer();
  }

  appendBuffer(data) {
    if (this.isAppending || this.sourceBuffer.updating) {
      this.segmentQueue.push(data);
      return;
    }

    this.isAppending = true;
    this.sourceBuffer.appendBuffer(data);
  }

  processQueue() {
    if (this.segmentQueue.length > 0 && !this.sourceBuffer.updating) {
      const next = this.segmentQueue.shift();
      this.isAppending = true;
      this.sourceBuffer.appendBuffer(next);
    }
  }

  async startPlayback() {
    await this.loadInitSegment(this.currentQuality);

    // Fetch first few segments to fill buffer
    for (let i = 0; i < 3; i++) {
      const data = await this.fetchSegment(this.currentQuality, i);
      if (data) {
        this.appendBuffer(data);
        this.segmentIndex = i + 1;
      }
    }

    this.video.play();
    this.startBufferMonitor();
  }

  startBufferMonitor() {
    setInterval(async () => {
      const buffered = this.getBufferedAhead();

      // If less than 10 seconds buffered ahead, fetch more
      if (buffered < 10) {
        const data = await this.fetchSegment(
          this.currentQuality,
          this.segmentIndex
        );
        if (data) {
          this.appendBuffer(data);
          this.segmentIndex++;
        } else if (
          this.segmentQueue.length === 0 &&
          !this.sourceBuffer.updating
        ) {
          this.mediaSource.endOfStream();
        }
      }
    }, 1000);
  }

  getBufferedAhead() {
    if (this.sourceBuffer.buffered.length === 0) return 0;
    const currentTime = this.video.currentTime;
    const bufferedEnd = this.sourceBuffer.buffered.end(
      this.sourceBuffer.buffered.length - 1
    );
    return bufferedEnd - currentTime;
  }
}
```

### Step 3: Implement ABR Logic

The ABR manager monitors download speed and buffer health to decide when to switch
quality levels.

```javascript
// abr-manager.js

class ABRManager {
  constructor(player) {
    this.player = player;
    this.bandwidthEstimates = [];
    this.maxSamples = 10;
    this.qualities = [
      { name: '360p', bitrate: 800000 },
      { name: '720p', bitrate: 2500000 },
      { name: '1080p', bitrate: 5000000 },
    ];
  }

  recordDownload(bytes, durationMs) {
    const bitsPerSecond = (bytes * 8) / (durationMs / 1000);
    this.bandwidthEstimates.push(bitsPerSecond);

    if (this.bandwidthEstimates.length > this.maxSamples) {
      this.bandwidthEstimates.shift();
    }
  }

  getEstimatedBandwidth() {
    if (this.bandwidthEstimates.length === 0) return Infinity;

    // Use harmonic mean -- more conservative than arithmetic mean,
    // better for bandwidth estimation
    const harmonicMean =
      this.bandwidthEstimates.length /
      this.bandwidthEstimates.reduce((sum, bw) => sum + 1 / bw, 0);

    return harmonicMean;
  }

  selectQuality() {
    const bandwidth = this.getEstimatedBandwidth();
    const bufferHealth = this.player.getBufferedAhead();

    // Safety factor: only use 70% of estimated bandwidth
    const safeBandwidth = bandwidth * 0.7;

    // Buffer-based adjustments
    let qualityIndex = 0;

    for (let i = this.qualities.length - 1; i >= 0; i--) {
      if (this.qualities[i].bitrate < safeBandwidth) {
        qualityIndex = i;
        break;
      }
    }

    // If buffer is critically low, drop quality aggressively
    if (bufferHealth < 3) {
      qualityIndex = Math.max(0, qualityIndex - 1);
    }

    // If buffer is healthy, allow quality increase
    if (bufferHealth > 15) {
      qualityIndex = Math.min(this.qualities.length - 1, qualityIndex + 1);
    }

    return this.qualities[qualityIndex].name;
  }

  async fetchWithMeasurement(url) {
    const startTime = performance.now();
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    const endTime = performance.now();

    this.recordDownload(buffer.byteLength, endTime - startTime);

    return buffer;
  }
}
```

### Step 4: Build the Player UI

```html
<!-- player.html -->
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Custom ABR Video Player</title>
    <style>
      .player-container {
        position: relative;
        max-width: 960px;
        margin: 0 auto;
        background: #000;
        border-radius: 8px;
        overflow: hidden;
      }

      video {
        width: 100%;
        display: block;
      }

      .controls {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: linear-gradient(transparent, rgba(0, 0, 0, 0.8));
        padding: 20px 16px 12px;
        display: flex;
        align-items: center;
        gap: 12px;
        opacity: 0;
        transition: opacity 0.3s;
      }

      .player-container:hover .controls {
        opacity: 1;
      }

      .progress-bar {
        flex: 1;
        height: 4px;
        background: rgba(255, 255, 255, 0.3);
        border-radius: 2px;
        cursor: pointer;
        position: relative;
      }

      .progress-buffered {
        position: absolute;
        top: 0;
        left: 0;
        height: 100%;
        background: rgba(255, 255, 255, 0.4);
        border-radius: 2px;
      }

      .progress-played {
        position: absolute;
        top: 0;
        left: 0;
        height: 100%;
        background: #e74c3c;
        border-radius: 2px;
      }

      .control-btn {
        background: none;
        border: none;
        color: white;
        font-size: 18px;
        cursor: pointer;
        padding: 4px 8px;
      }

      .quality-selector {
        background: rgba(0, 0, 0, 0.6);
        color: white;
        border: 1px solid rgba(255, 255, 255, 0.3);
        border-radius: 4px;
        padding: 4px 8px;
        font-size: 12px;
      }

      .stats-overlay {
        position: absolute;
        top: 10px;
        right: 10px;
        background: rgba(0, 0, 0, 0.7);
        color: #0f0;
        font-family: monospace;
        font-size: 11px;
        padding: 8px 12px;
        border-radius: 4px;
        display: none;
        line-height: 1.6;
      }

      .stats-overlay.visible {
        display: block;
      }
    </style>
  </head>
  <body>
    <div class="player-container">
      <video id="video" playsinline></video>

      <div class="stats-overlay" id="stats">
        <div>Quality: <span id="stat-quality">-</span></div>
        <div>Buffer: <span id="stat-buffer">-</span>s</div>
        <div>Bandwidth: <span id="stat-bandwidth">-</span> Mbps</div>
        <div>Dropped Frames: <span id="stat-dropped">-</span></div>
      </div>

      <div class="controls">
        <button class="control-btn" id="playPause">▶</button>

        <div class="progress-bar" id="progressBar">
          <div class="progress-buffered" id="buffered"></div>
          <div class="progress-played" id="played"></div>
        </div>

        <span style="color:white; font-size:12px" id="timeDisplay"
          >0:00 / 0:00</span
        >

        <select class="quality-selector" id="qualitySelect">
          <option value="auto">Auto</option>
          <option value="360p">360p</option>
          <option value="720p">720p</option>
          <option value="1080p">1080p</option>
        </select>

        <button class="control-btn" id="statsToggle">📊</button>
      </div>
    </div>

    <script src="player-core.js"></script>
    <script src="abr-manager.js"></script>
    <script src="player-ui.js"></script>
  </body>
</html>
```

```javascript
// player-ui.js

document.addEventListener('DOMContentLoaded', async () => {
  const video = document.getElementById('video');
  const player = new SegmentPlayer(video);
  const abr = new ABRManager(player);

  // Initialize player
  await player.initialize({
    '360p': { bitrate: 800000 },
    '720p': { bitrate: 2500000 },
    '1080p': { bitrate: 5000000 },
  });

  await player.startPlayback();

  // Play/Pause
  const playPauseBtn = document.getElementById('playPause');
  playPauseBtn.addEventListener('click', () => {
    if (video.paused) {
      video.play();
      playPauseBtn.textContent = '⏸';
    } else {
      video.pause();
      playPauseBtn.textContent = '▶';
    }
  });

  // Progress bar
  const progressBar = document.getElementById('progressBar');
  progressBar.addEventListener('click', (e) => {
    const rect = progressBar.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    video.currentTime = fraction * video.duration;
  });

  // Quality selector
  const qualitySelect = document.getElementById('qualitySelect');
  qualitySelect.addEventListener('change', (e) => {
    if (e.target.value === 'auto') {
      player.autoQuality = true;
    } else {
      player.autoQuality = false;
      player.switchQuality(e.target.value);
    }
  });

  // Stats toggle
  const statsToggle = document.getElementById('statsToggle');
  const statsOverlay = document.getElementById('stats');
  statsToggle.addEventListener('click', () => {
    statsOverlay.classList.toggle('visible');
  });

  // Update UI loop
  setInterval(() => {
    // Progress bars
    if (video.duration) {
      const playedPct = (video.currentTime / video.duration) * 100;
      document.getElementById('played').style.width = `${playedPct}%`;

      if (video.buffered.length > 0) {
        const bufferedEnd = video.buffered.end(video.buffered.length - 1);
        const bufferedPct = (bufferedEnd / video.duration) * 100;
        document.getElementById('buffered').style.width = `${bufferedPct}%`;
      }
    }

    // Time display
    const formatTime = (s) => {
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60);
      return `${m}:${String(sec).padStart(2, '0')}`;
    };
    document.getElementById('timeDisplay').textContent =
      `${formatTime(video.currentTime)} / ${formatTime(video.duration || 0)}`;

    // Stats
    document.getElementById('stat-quality').textContent = player.currentQuality;
    document.getElementById('stat-buffer').textContent = player
      .getBufferedAhead()
      .toFixed(1);
    document.getElementById('stat-bandwidth').textContent = (
      abr.getEstimatedBandwidth() / 1000000
    ).toFixed(2);

    const quality = video.getVideoPlaybackQuality?.();
    if (quality) {
      document.getElementById('stat-dropped').textContent =
        quality.droppedVideoFrames;
    }
  }, 250);
});
```

### Step 5: Serve and Test

```bash
# Simple Python HTTP server with CORS
python3 -c "
from http.server import HTTPServer, SimpleHTTPRequestHandler
class CORSHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET')
        super().end_headers()
HTTPServer(('', 8080), CORSHandler).serve_forever()
"
```

Open `http://localhost:8080/player.html` and verify:

- Video plays smoothly
- Progress bar and time display update correctly
- Buffer visualization reflects actual buffer state
- Quality can be switched manually via the selector
- Stats overlay shows real-time metrics

### Extension Challenges

1. **Implement quality switching with seamless transition**: When ABR decides to switch
   quality, you need to handle the init segment for the new quality, find the correct
   segment number based on current playback time, and append without a visible glitch.
   This requires using `SourceBuffer.changeType()` or managing multiple source buffers.

2. **Add keyboard shortcuts**: Space for play/pause, F for fullscreen, left/right
   arrows for seeking, up/down for volume.

3. **Implement a seek bar with thumbnail previews**: Generate thumbnail sprites using
   FFmpeg (`-vf fps=1,scale=160:-1,tile=10x10`) and display them on hover over the
   progress bar.

4. **Add DASH manifest parsing**: Instead of hardcoded segment paths, parse an MPD
   manifest file to discover available qualities and segment URLs.

5. **Implement bandwidth throttling simulation**: Add a developer control to simulate
   different network speeds and observe ABR behavior in real time.

---

## Project 2: WebRTC Video Chat Application

### Objective

Build a complete 1-to-1 video chat application using WebRTC with a custom signaling
server. The application will support camera/microphone capture, peer connection
establishment via ICE, quality monitoring, screen sharing, and text chat via data
channels.

### Why This Project Matters

WebRTC is the foundation of all browser-based real-time communication. Building a
video chat app from scratch forces you to understand the complete WebRTC lifecycle:
media capture, SDP offer/answer exchange, ICE candidate gathering, DTLS/SRTP setup,
and ongoing quality monitoring. This is knowledge that directly transfers to working
with any WebRTC-based platform.

### Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
      max-width: 1192px;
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
    svg { display: block; width: 100%; min-width: 1192px; }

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
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1192 452" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-hands-on-projects-1-1-title 15-hands-on-projects-1-1-desc">
        <title id="15-hands-on-projects-1-1-title">Architecture</title>
        <desc id="15-hands-on-projects-1-1-desc">Architecture diagram for Architecture illustrating relationships across getUserMedia(), RTCPeerConnection, Signaling Server (WebSocket SDP &amp; ICE Relay), getUserMedia() and 1 related components.</desc>
        <defs>
          <pattern id="15-hands-on-projects-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-hands-on-projects-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-hands-on-projects-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-hands-on-projects-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-hands-on-projects-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-hands-on-projects-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 224,128 H 252 Q 260,128 260,136 V 174 Q 260,182 268,182 H 356" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-hands-on-projects-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 224,228 H 268 Q 276,228 276,236 V 272 Q 276,280 284,280 H 864 Q 872,280 872,272 V 184 Q 872,176 880,176 H 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 516,171 H 545 Q 552,171 552,178 V 179 Q 552,186 559,186 H 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 836,168 H 882 Q 888,168 888,162 V 161 Q 888,155 894,155 H 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 516,193 H 560 Q 568,193 568,201 V 288 Q 568,296 576,296 H 896 Q 904,296 904,288 V 205 Q 904,197 912,197 H 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,128 H 252 Q 260,128 260,136 V 174 Q 260,182 268,182 H 356"/>
        <rect class="dd-mask" x="538" y="167" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="588" y="176" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SDP OFFER/ANSWE…</text>
        <rect class="dd-mask" x="871" y="136" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="921" y="145" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SDP OFFER/ANSWE…</text>
        <rect class="dd-mask" x="688" y="277" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="736" y="286" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUDIO (SRTP) +…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: getUserMedia(), getUserMedia()">
          <rect class="dd-mask" x="72" y="96" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="72" y="96" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="102" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="96" y="111" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="148" y="139" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">getUserMedia()</text>
          <rect class="dd-mask" x="72" y="196" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="72" y="196" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="96" y="211" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="148" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">getUserMedia()</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: RTCPeerConnection">
          <rect class="dd-mask" x="356" y="144" width="160" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="356" y="144" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="364" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="380" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="436" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RTCPeerConnection</text>
          <text class="dd-wm-accent" x="508" y="214" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Signaling Server">
          <rect class="dd-mask" x="648" y="144" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="144" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="742" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Signaling Server</text>
          <text class="dd-txt-muted" x="742" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(WebSocket SDP &amp; ICE Relay)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: RTCPeerConnection">
          <rect class="dd-mask" x="976" y="132" width="160" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="976" y="132" width="160" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="984" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="998" y="147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1056" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RTCPeerConnection</text>
        </g>
        <line class="dd-rule" x1="40" y1="400" x2="1152" y2="400" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="416" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="428" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="436" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="428" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="436" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="428" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="436" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Step 1: Signaling Server

The signaling server relays SDP offers/answers and ICE candidates between peers.
WebRTC does not define a signaling protocol, so we use WebSocket.

```javascript
// signaling-server.js (Node.js)
const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

const server = http.createServer((req, res) => {
  // Serve static files for the client
  const filePath = path.join(
    __dirname,
    'public',
    req.url === '/' ? 'index.html' : req.url
  );
  const ext = path.extname(filePath);
  const contentTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
  };

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'text/plain' });
    res.end(data);
  });
});

const wss = new WebSocket.Server({ server });

// Simple room-based signaling
const rooms = new Map();

wss.on('connection', (ws) => {
  let currentRoom = null;
  let peerId = null;

  ws.on('message', (raw) => {
    const message = JSON.parse(raw);

    switch (message.type) {
      case 'join': {
        currentRoom = message.room;
        peerId = message.peerId;

        if (!rooms.has(currentRoom)) {
          rooms.set(currentRoom, new Map());
        }

        const room = rooms.get(currentRoom);
        room.set(peerId, ws);

        // Notify other peers in the room
        room.forEach((peerWs, id) => {
          if (id !== peerId) {
            peerWs.send(
              JSON.stringify({
                type: 'peer-joined',
                peerId: peerId,
              })
            );
          }
        });

        // Tell the joiner about existing peers
        const existingPeers = Array.from(room.keys()).filter(
          (id) => id !== peerId
        );
        ws.send(
          JSON.stringify({
            type: 'room-peers',
            peers: existingPeers,
          })
        );
        break;
      }

      case 'offer':
      case 'answer':
      case 'ice-candidate': {
        // Relay to target peer
        const room = rooms.get(currentRoom);
        if (room) {
          const targetWs = room.get(message.targetPeerId);
          if (targetWs && targetWs.readyState === WebSocket.OPEN) {
            targetWs.send(
              JSON.stringify({
                ...message,
                fromPeerId: peerId,
              })
            );
          }
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      const room = rooms.get(currentRoom);
      room.delete(peerId);

      // Notify remaining peers
      room.forEach((peerWs) => {
        peerWs.send(
          JSON.stringify({
            type: 'peer-left',
            peerId: peerId,
          })
        );
      });

      if (room.size === 0) {
        rooms.delete(currentRoom);
      }
    }
  });
});

server.listen(3000, () => {
  console.log('Signaling server running on http://localhost:3000');
});
```

### Step 2: WebRTC Client

```javascript
// webrtc-client.js

class WebRTCClient {
  constructor() {
    this.localStream = null;
    this.peerConnection = null;
    this.dataChannel = null;
    this.ws = null;
    this.peerId = crypto.randomUUID();
    this.remotePeerId = null;

    this.iceServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      // Add TURN server for production:
      // {
      //   urls: 'turn:your-turn-server.com:3478',
      //   username: 'user',
      //   credential: 'pass',
      // },
    ];

    this.onRemoteStream = null;
    this.onDataMessage = null;
    this.onConnectionStateChange = null;
  }

  async captureMedia(constraints) {
    this.localStream = await navigator.mediaDevices.getUserMedia(
      constraints || { video: true, audio: true }
    );
    return this.localStream;
  }

  connectSignaling(serverUrl, room) {
    this.ws = new WebSocket(serverUrl);

    this.ws.onopen = () => {
      this.ws.send(
        JSON.stringify({
          type: 'join',
          room: room,
          peerId: this.peerId,
        })
      );
    };

    this.ws.onmessage = async (event) => {
      const message = JSON.parse(event.data);
      await this.handleSignalingMessage(message);
    };
  }

  async handleSignalingMessage(message) {
    switch (message.type) {
      case 'room-peers':
        // If there are existing peers, initiate a call to the first one
        if (message.peers.length > 0) {
          this.remotePeerId = message.peers[0];
          await this.createOffer();
        }
        break;

      case 'peer-joined':
        // A new peer joined -- they will send us an offer
        this.remotePeerId = message.peerId;
        break;

      case 'offer':
        this.remotePeerId = message.fromPeerId;
        await this.handleOffer(message.sdp);
        break;

      case 'answer':
        await this.handleAnswer(message.sdp);
        break;

      case 'ice-candidate':
        await this.handleIceCandidate(message.candidate);
        break;

      case 'peer-left':
        this.handlePeerDisconnect();
        break;
    }
  }

  createPeerConnection() {
    this.peerConnection = new RTCPeerConnection({
      iceServers: this.iceServers,
    });

    // Add local tracks to the connection
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        this.peerConnection.addTrack(track, this.localStream);
      });
    }

    // Handle incoming remote tracks
    this.peerConnection.ontrack = (event) => {
      if (this.onRemoteStream) {
        this.onRemoteStream(event.streams[0]);
      }
    };

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.ws.send(
          JSON.stringify({
            type: 'ice-candidate',
            candidate: event.candidate,
            targetPeerId: this.remotePeerId,
          })
        );
      }
    };

    // Monitor connection state
    this.peerConnection.onconnectionstatechange = () => {
      if (this.onConnectionStateChange) {
        this.onConnectionStateChange(this.peerConnection.connectionState);
      }
    };

    // Create data channel for text chat
    this.dataChannel = this.peerConnection.createDataChannel('chat', {
      ordered: true,
    });

    this.dataChannel.onmessage = (event) => {
      if (this.onDataMessage) {
        this.onDataMessage(event.data);
      }
    };

    // Handle incoming data channels
    this.peerConnection.ondatachannel = (event) => {
      this.dataChannel = event.channel;
      this.dataChannel.onmessage = (e) => {
        if (this.onDataMessage) {
          this.onDataMessage(e.data);
        }
      };
    };

    return this.peerConnection;
  }

  async createOffer() {
    this.createPeerConnection();

    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);

    this.ws.send(
      JSON.stringify({
        type: 'offer',
        sdp: offer,
        targetPeerId: this.remotePeerId,
      })
    );
  }

  async handleOffer(sdp) {
    this.createPeerConnection();

    await this.peerConnection.setRemoteDescription(
      new RTCSessionDescription(sdp)
    );

    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);

    this.ws.send(
      JSON.stringify({
        type: 'answer',
        sdp: answer,
        targetPeerId: this.remotePeerId,
      })
    );
  }

  async handleAnswer(sdp) {
    await this.peerConnection.setRemoteDescription(
      new RTCSessionDescription(sdp)
    );
  }

  async handleIceCandidate(candidate) {
    if (this.peerConnection) {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  sendMessage(text) {
    if (this.dataChannel && this.dataChannel.readyState === 'open') {
      this.dataChannel.send(text);
    }
  }

  async startScreenShare() {
    const screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
    });

    const screenTrack = screenStream.getVideoTracks()[0];
    const sender = this.peerConnection
      .getSenders()
      .find((s) => s.track?.kind === 'video');

    if (sender) {
      await sender.replaceTrack(screenTrack);
    }

    // Revert to camera when screen share stops
    screenTrack.onended = async () => {
      const cameraTrack = this.localStream.getVideoTracks()[0];
      if (sender) {
        await sender.replaceTrack(cameraTrack);
      }
    };

    return screenStream;
  }

  getStats() {
    if (!this.peerConnection) return Promise.resolve(null);
    return this.peerConnection.getStats();
  }

  handlePeerDisconnect() {
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    this.remotePeerId = null;
  }

  disconnect() {
    this.handlePeerDisconnect();
    if (this.ws) {
      this.ws.close();
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
    }
  }
}
```

### Step 3: Connection Quality Monitor

```javascript
// stats-monitor.js

class StatsMonitor {
  constructor(client, updateInterval) {
    this.client = client;
    this.interval = updateInterval || 1000;
    this.previousStats = null;
    this.onStatsUpdate = null;
    this.timer = null;
  }

  start() {
    this.timer = setInterval(async () => {
      const stats = await this.client.getStats();
      if (!stats) return;

      const report = this.parseStats(stats);
      if (this.onStatsUpdate) {
        this.onStatsUpdate(report);
      }

      this.previousStats = stats;
    }, this.interval);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  parseStats(stats) {
    const report = {
      video: { bytesSent: 0, bytesReceived: 0, frameRate: 0, resolution: '' },
      audio: { bytesSent: 0, bytesReceived: 0 },
      connection: { rtt: 0, packetLoss: 0, candidateType: '' },
    };

    stats.forEach((stat) => {
      if (stat.type === 'outbound-rtp' && stat.kind === 'video') {
        report.video.bytesSent = stat.bytesSent;
        report.video.frameRate = stat.framesPerSecond || 0;
        report.video.resolution = `${stat.frameWidth}x${stat.frameHeight}`;
      }

      if (stat.type === 'inbound-rtp' && stat.kind === 'video') {
        report.video.bytesReceived = stat.bytesReceived;
        report.video.packetsLost = stat.packetsLost || 0;
        report.video.jitter = stat.jitter || 0;
      }

      if (stat.type === 'inbound-rtp' && stat.kind === 'audio') {
        report.audio.bytesReceived = stat.bytesReceived;
      }

      if (stat.type === 'candidate-pair' && stat.state === 'succeeded') {
        report.connection.rtt = stat.currentRoundTripTime * 1000;
        report.connection.candidateType = stat.localCandidateId;
      }
    });

    return report;
  }
}
```

### Step 4: Client UI

```html
<!-- public/index.html -->
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>WebRTC Video Chat</title>
    <style>
      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }
      body {
        font-family: sans-serif;
        background: #1a1a2e;
        color: #eee;
      }

      .app {
        display: flex;
        flex-direction: column;
        height: 100vh;
      }

      .header {
        padding: 12px 20px;
        background: #16213e;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .video-grid {
        flex: 1;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        padding: 8px;
      }

      .video-container {
        position: relative;
        background: #0f0f23;
        border-radius: 8px;
        overflow: hidden;
      }

      .video-container video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .video-label {
        position: absolute;
        bottom: 8px;
        left: 8px;
        background: rgba(0, 0, 0, 0.6);
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
      }

      .toolbar {
        display: flex;
        justify-content: center;
        gap: 12px;
        padding: 16px;
        background: #16213e;
      }

      .toolbar button {
        padding: 12px 20px;
        border: none;
        border-radius: 50px;
        font-size: 14px;
        cursor: pointer;
        transition: background 0.2s;
      }

      .btn-primary {
        background: #0f3460;
        color: white;
      }
      .btn-danger {
        background: #e94560;
        color: white;
      }
      .btn-secondary {
        background: #333;
        color: white;
      }

      .chat-panel {
        position: fixed;
        right: 0;
        top: 0;
        bottom: 0;
        width: 300px;
        background: #16213e;
        display: flex;
        flex-direction: column;
        transform: translateX(100%);
        transition: transform 0.3s;
      }

      .chat-panel.open {
        transform: translateX(0);
      }

      .chat-messages {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
      }

      .chat-input {
        display: flex;
        padding: 12px;
        gap: 8px;
      }

      .chat-input input {
        flex: 1;
        padding: 8px;
        border: 1px solid #333;
        border-radius: 4px;
        background: #0f0f23;
        color: white;
      }

      .stats-panel {
        position: fixed;
        left: 10px;
        bottom: 80px;
        background: rgba(0, 0, 0, 0.8);
        padding: 12px;
        border-radius: 8px;
        font-family: monospace;
        font-size: 11px;
        display: none;
      }

      .stats-panel.visible {
        display: block;
      }

      .join-screen {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100vh;
        gap: 16px;
      }

      .join-screen input {
        padding: 12px 20px;
        border: 1px solid #333;
        border-radius: 8px;
        background: #0f0f23;
        color: white;
        font-size: 16px;
        width: 300px;
      }
    </style>
  </head>
  <body>
    <div id="joinScreen" class="join-screen">
      <h1>WebRTC Video Chat</h1>
      <input type="text" id="roomInput" placeholder="Enter room name" />
      <button
        class="btn-primary"
        id="joinBtn"
        style="padding:12px 40px;font-size:16px"
      >
        Join Room
      </button>
    </div>

    <div id="callScreen" class="app" style="display:none">
      <div class="header">
        <span>Room: <strong id="roomName"></strong></span>
        <span id="connectionState">Waiting for peer...</span>
      </div>

      <div class="video-grid">
        <div class="video-container">
          <video id="localVideo" autoplay playsinline muted></video>
          <span class="video-label">You</span>
        </div>
        <div class="video-container">
          <video id="remoteVideo" autoplay playsinline></video>
          <span class="video-label">Remote</span>
        </div>
      </div>

      <div class="toolbar">
        <button class="btn-secondary" id="toggleAudio">Mute Audio</button>
        <button class="btn-secondary" id="toggleVideo">Mute Video</button>
        <button class="btn-secondary" id="shareScreen">Share Screen</button>
        <button class="btn-secondary" id="toggleChat">Chat</button>
        <button class="btn-secondary" id="toggleStats">Stats</button>
        <button class="btn-danger" id="hangUp">Hang Up</button>
      </div>

      <div class="chat-panel" id="chatPanel">
        <div class="chat-messages" id="chatMessages"></div>
        <div class="chat-input">
          <input type="text" id="chatInput" placeholder="Type a message..." />
          <button class="btn-primary" id="chatSend">Send</button>
        </div>
      </div>

      <div class="stats-panel" id="statsPanel">
        <div>RTT: <span id="statRtt">-</span>ms</div>
        <div>
          Video: <span id="statResolution">-</span> @
          <span id="statFps">-</span>fps
        </div>
        <div>Packets lost: <span id="statLost">-</span></div>
        <div>Jitter: <span id="statJitter">-</span>ms</div>
      </div>
    </div>

    <script src="webrtc-client.js"></script>
    <script src="stats-monitor.js"></script>
    <script>
      const client = new WebRTCClient();
      const monitor = new StatsMonitor(client);

      const joinBtn = document.getElementById('joinBtn');
      const roomInput = document.getElementById('roomInput');

      joinBtn.addEventListener('click', async () => {
        const room = roomInput.value.trim();
        if (!room) return;

        // Capture local media
        const stream = await client.captureMedia({
          video: { width: 1280, height: 720 },
          audio: true,
        });
        document.getElementById('localVideo').srcObject = stream;

        // Connect signaling
        const wsUrl = `ws://${window.location.host}`;
        client.connectSignaling(wsUrl, room);

        // Handle remote stream
        client.onRemoteStream = (remoteStream) => {
          document.getElementById('remoteVideo').srcObject = remoteStream;
        };

        // Handle connection state
        client.onConnectionStateChange = (state) => {
          document.getElementById('connectionState').textContent = state;
        };

        // Handle incoming chat messages
        client.onDataMessage = (text) => {
          appendChatMessage('Remote', text);
        };

        // Show call screen
        document.getElementById('joinScreen').style.display = 'none';
        document.getElementById('callScreen').style.display = 'flex';
        document.getElementById('roomName').textContent = room;

        // Start stats monitoring
        monitor.onStatsUpdate = (report) => {
          document.getElementById('statRtt').textContent =
            report.connection.rtt.toFixed(0);
          document.getElementById('statResolution').textContent =
            report.video.resolution;
          document.getElementById('statFps').textContent =
            report.video.frameRate;
          document.getElementById('statLost').textContent =
            report.video.packetsLost || 0;
          document.getElementById('statJitter').textContent = (
            (report.video.jitter || 0) * 1000
          ).toFixed(1);
        };
        monitor.start();
      });

      // Toolbar handlers
      document
        .getElementById('toggleAudio')
        .addEventListener('click', function () {
          const audioTrack = client.localStream?.getAudioTracks()[0];
          if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            this.textContent = audioTrack.enabled
              ? 'Mute Audio'
              : 'Unmute Audio';
          }
        });

      document
        .getElementById('toggleVideo')
        .addEventListener('click', function () {
          const videoTrack = client.localStream?.getVideoTracks()[0];
          if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
            this.textContent = videoTrack.enabled
              ? 'Mute Video'
              : 'Unmute Video';
          }
        });

      document.getElementById('shareScreen').addEventListener('click', () => {
        client.startScreenShare();
      });

      document.getElementById('toggleChat').addEventListener('click', () => {
        document.getElementById('chatPanel').classList.toggle('open');
      });

      document.getElementById('toggleStats').addEventListener('click', () => {
        document.getElementById('statsPanel').classList.toggle('visible');
      });

      document.getElementById('hangUp').addEventListener('click', () => {
        monitor.stop();
        client.disconnect();
        window.location.reload();
      });

      // Chat
      document.getElementById('chatSend').addEventListener('click', sendChat);
      document.getElementById('chatInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendChat();
      });

      function sendChat() {
        const input = document.getElementById('chatInput');
        const text = input.value.trim();
        if (!text) return;
        client.sendMessage(text);
        appendChatMessage('You', text);
        input.value = '';
      }

      function appendChatMessage(sender, text) {
        const container = document.getElementById('chatMessages');
        const msg = document.createElement('div');
        msg.style.marginBottom = '8px';
        msg.innerHTML = `<strong>${sender}:</strong> ${text}`;
        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
      }
    </script>
  </body>
</html>
```

### Testing the Application

```bash
# Install dependencies
npm init -y
npm install ws

# Start the server
node signaling-server.js

# Open two browser tabs to http://localhost:3000
# Enter the same room name in both tabs and click Join
```

### Extension Challenges

1. **Add TURN server support**: Deploy a TURN server using coturn and configure the
   client to use it. Test connectivity across NAT boundaries.

2. **Implement simulcast**: Send multiple quality layers from the sender so the
   receiver (or an SFU) can select the appropriate layer based on network conditions.
   Use `RTCRtpSender.setParameters()` to configure encoding layers.

3. **Add recording**: Use `MediaRecorder` API to record both local and remote streams
   to WebM files. Implement server-side recording by forwarding media to FFmpeg.

4. **Multi-party support**: Extend beyond 1-to-1 by creating multiple peer connections
   (full mesh) for up to 4 participants. Observe how bandwidth scales with participants.

5. **Implement connection recovery**: Detect ICE disconnection, attempt ICE restart,
   and fall back to a re-offer if the connection cannot be recovered.

---

## Project 3: Live Streaming Server

### Objective

Build a live streaming server that accepts RTMP input from tools like OBS, transcodes
to multiple qualities using FFmpeg, packages into HLS (with optional LL-HLS), and
serves to viewers via a web player. The system includes stream authentication, a
status dashboard, and recording capabilities.

### Why This Project Matters

Live streaming is one of the highest-value applications of media engineering. This
project exercises the full ingest-to-playback pipeline: protocol handling (RTMP),
transcoding (FFmpeg), packaging (HLS/fMP4), serving (HTTP), and playback (hls.js).
Every live streaming platform -- Twitch, YouTube Live, Instagram Live -- is built on
these same primitives.

### Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1824 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-hands-on-projects-2-2-title 15-hands-on-projects-2-2-desc">
        <title id="15-hands-on-projects-2-2-title">Architecture</title>
        <desc id="15-hands-on-projects-2-2-desc">Architecture diagram for Architecture illustrating relationships across OBS Studio, RTMP Ingest, Multi-Bitrate Transcoder (FFmpeg), HLS Packager (.m3u8 + .ts/.m4s) and 4 related components.</desc>
        <defs>
          <pattern id="15-hands-on-projects-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-hands-on-projects-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-hands-on-projects-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-hands-on-projects-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-hands-on-projects-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-hands-on-projects-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 236,128 H 276 Q 284,128 284,136 V 172 Q 284,180 292,180 H 380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 532,184 H 565 Q 568,184 568,187 V 187 Q 568,190 571,190 H 664" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-hands-on-projects-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 876,171 H 904 Q 912,171 912,163 V 142 Q 912,134 920,134 H 1008" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 1160,138 H 1188 Q 1196,138 1196,146 V 168 Q 1196,176 1204,176 H 1292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 876,193 H 920 Q 928,193 928,201 V 224 Q 928,232 936,232 H 1008" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-2-2-arrow)"/>
        <path class="dd-line-link" d="M 1460,168 H 1488 Q 1496,168 1496,176 V 179 Q 1496,187 1504,187 H 1592" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#15-hands-on-projects-2-2-arrow-link)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 532,184 H 565 Q 568,184 568,187 V 187 Q 568,190 571,190 H 664"/>
        <rect class="dd-mask" x="314" y="161" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="332" y="170" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RTMP</text>
        <rect class="dd-mask" x="1526" y="168" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="1544" y="177" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: OBS Studio, Status Dashboard">
          <rect class="dd-mask" x="84" y="96" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="84" y="96" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="92" y="102" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="106" y="111" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="160" y="139" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OBS Studio</text>
          <rect class="dd-mask" x="72" y="196" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="196" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="202" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="98" y="211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="160" y="233" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Status Dashboard</text>
          <text class="dd-txt-muted" x="160" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Active Streams &amp; Health)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: RTMP Ingest">
          <rect class="dd-mask" x="380" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="456" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RTMP Ingest</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Multi-Bitrate Transcoder">
          <rect class="dd-mask" x="664" y="144" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="664" y="144" width="212" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="672" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="688" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="770" y="185" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Multi-Bitrate Transcoder</text>
          <text class="dd-txt-muted" x="770" y="203" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(FFmpeg)</text>
          <text class="dd-wm-accent" x="868" y="214" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: HLS Packager, VOD Recorder">
          <rect class="dd-mask" x="1008" y="96" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1008" y="96" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1016" y="102" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1030" y="111" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1084" y="133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HLS Packager</text>
          <text class="dd-txt-muted" x="1084" y="151" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(.m3u8 + .ts/.m4s)</text>
          <rect class="dd-mask" x="1008" y="200" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1008" y="200" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1016" y="206" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1030" y="215" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1084" y="243" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VOD Recorder</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: HTTP Origin Server">
          <rect class="dd-mask" x="1292" y="148" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1292" y="148" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1300" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1314" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="1376" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HTTP Origin Server</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Web Player (hls.js)">
          <rect class="dd-mask" x="1592" y="148" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="1592" y="148" width="176" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="1600" y="154" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1618" y="163" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="1680" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web Player (hls.js)</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="1784" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="392" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="275" y="392" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

### Step 1: RTMP Ingest with Node-Media-Server

```javascript
// server.js
const NodeMediaServer = require('node-media-server');
const { spawn } = require('child_process');
const express = require('express');
const path = require('path');
const fs = require('fs');

// Configuration
const MEDIA_ROOT = path.join(__dirname, 'media');
const HLS_ROOT = path.join(MEDIA_ROOT, 'live');

// Ensure directories exist
fs.mkdirSync(HLS_ROOT, { recursive: true });

// Stream registry
const activeStreams = new Map();

// RTMP Server Configuration
const nmsConfig = {
  rtmp: {
    port: 1935,
    chunk_size: 60000,
    gop_cache: true,
    ping: 30,
    ping_timeout: 60,
  },
  http: {
    port: 8000,
    allow_origin: '*',
    mediaroot: MEDIA_ROOT,
  },
};

const nms = new NodeMediaServer(nmsConfig);

// Stream authentication
nms.on('prePublish', (id, streamPath, args) => {
  const streamKey = streamPath.split('/').pop();

  // Simple key validation (replace with database lookup in production)
  const validKeys = new Set(['stream-key-abc', 'stream-key-xyz']);

  if (!validKeys.has(streamKey)) {
    const session = nms.getSession(id);
    session.reject();
    console.log(`Rejected stream: invalid key ${streamKey}`);
    return;
  }

  console.log(`Stream published: ${streamPath}`);
});

// Start transcoding when stream begins
nms.on('postPublish', (id, streamPath) => {
  const streamKey = streamPath.split('/').pop();
  const outputDir = path.join(HLS_ROOT, streamKey);
  fs.mkdirSync(outputDir, { recursive: true });

  // FFmpeg transcoding command
  const ffmpegArgs = [
    '-i',
    `rtmp://127.0.0.1:1935${streamPath}`,

    // 720p variant
    '-map',
    '0:v',
    '-map',
    '0:a',
    '-c:v:0',
    'libx264',
    '-b:v:0',
    '2500k',
    '-s:v:0',
    '1280x720',
    '-preset',
    'veryfast',
    '-g',
    '48',
    '-keyint_min',
    '48',
    '-sc_threshold',
    '0',
    '-c:a:0',
    'aac',
    '-b:a:0',
    '128k',
    '-ar',
    '44100',

    // 480p variant
    '-map',
    '0:v',
    '-map',
    '0:a',
    '-c:v:1',
    'libx264',
    '-b:v:1',
    '1200k',
    '-s:v:1',
    '854x480',
    '-preset',
    'veryfast',
    '-g',
    '48',
    '-keyint_min',
    '48',
    '-sc_threshold',
    '0',
    '-c:a:1',
    'aac',
    '-b:a:1',
    '96k',
    '-ar',
    '44100',

    // 360p variant
    '-map',
    '0:v',
    '-map',
    '0:a',
    '-c:v:2',
    'libx264',
    '-b:v:2',
    '600k',
    '-s:v:2',
    '640x360',
    '-preset',
    'veryfast',
    '-g',
    '48',
    '-keyint_min',
    '48',
    '-sc_threshold',
    '0',
    '-c:a:2',
    'aac',
    '-b:a:2',
    '64k',
    '-ar',
    '44100',

    // HLS output with master playlist
    '-f',
    'hls',
    '-hls_time',
    '4',
    '-hls_list_size',
    '5',
    '-hls_flags',
    'delete_segments+independent_segments',
    '-hls_segment_type',
    'fmp4',
    '-master_pl_name',
    'master.m3u8',

    '-var_stream_map',
    'v:0,a:0 v:1,a:1 v:2,a:2',

    '-hls_segment_filename',
    `${outputDir}/v%v/seg_%03d.m4s`,
    `${outputDir}/v%v/index.m3u8`,
  ];

  // Create variant directories
  for (let i = 0; i < 3; i++) {
    fs.mkdirSync(path.join(outputDir, `v${i}`), { recursive: true });
  }

  const ffmpeg = spawn('ffmpeg', ffmpegArgs);

  ffmpeg.stderr.on('data', (data) => {
    // Parse FFmpeg output for monitoring
    const line = data.toString();
    if (line.includes('frame=')) {
      const match = line.match(/frame=\s*(\d+).*fps=\s*([\d.]+)/);
      if (match) {
        activeStreams.set(streamKey, {
          ...activeStreams.get(streamKey),
          frames: parseInt(match[1]),
          fps: parseFloat(match[2]),
          lastUpdate: Date.now(),
        });
      }
    }
  });

  ffmpeg.on('close', (code) => {
    console.log(`FFmpeg exited for ${streamKey} with code ${code}`);
    activeStreams.delete(streamKey);
  });

  activeStreams.set(streamKey, {
    id,
    streamPath,
    ffmpegProcess: ffmpeg,
    startTime: Date.now(),
    frames: 0,
    fps: 0,
    lastUpdate: Date.now(),
  });
});

// Clean up when stream ends
nms.on('donePublish', (id, streamPath) => {
  const streamKey = streamPath.split('/').pop();
  const streamInfo = activeStreams.get(streamKey);

  if (streamInfo?.ffmpegProcess) {
    streamInfo.ffmpegProcess.kill('SIGTERM');
  }

  activeStreams.delete(streamKey);
  console.log(`Stream ended: ${streamPath}`);
});

nms.run();

// HTTP Server for HLS delivery and dashboard
const app = express();

// Serve HLS segments with proper CORS and content types
app.use(
  '/live',
  express.static(HLS_ROOT, {
    setHeaders: (res, filePath) => {
      res.set('Access-Control-Allow-Origin', '*');

      if (filePath.endsWith('.m3u8')) {
        res.set('Content-Type', 'application/vnd.apple.mpegurl');
        res.set('Cache-Control', 'no-cache');
      } else if (filePath.endsWith('.m4s')) {
        res.set('Content-Type', 'video/iso.segment');
        res.set('Cache-Control', 'max-age=300');
      }
    },
  })
);

// Dashboard API
app.get('/api/streams', (req, res) => {
  const streams = [];
  activeStreams.forEach((info, key) => {
    streams.push({
      key,
      uptime: Math.floor((Date.now() - info.startTime) / 1000),
      fps: info.fps,
      frames: info.frames,
      hlsUrl: `/live/${key}/master.m3u8`,
    });
  });
  res.json({ streams });
});

// Serve player page
app.get('/watch/:streamKey', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Live Stream - ${req.params.streamKey}</title>
      <script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
      <style>
        body { margin: 0; background: #000; display: flex;
               justify-content: center; align-items: center; height: 100vh; }
        video { max-width: 100%; max-height: 100%; }
        .info { position: fixed; top: 10px; left: 10px; color: #fff;
                font-family: monospace; font-size: 12px;
                background: rgba(0,0,0,0.7); padding: 8px; border-radius: 4px; }
      </style>
    </head>
    <body>
      <video id="video" controls autoplay></video>
      <div class="info" id="info">Loading...</div>
      <script>
        const video = document.getElementById('video');
        const info = document.getElementById('info');
        const src = '/live/${req.params.streamKey}/master.m3u8';

        if (Hls.isSupported()) {
          const hls = new Hls({
            lowLatencyMode: true,
            liveSyncDurationCount: 3,
            liveMaxLatencyDurationCount: 5,
          });
          hls.loadSource(src);
          hls.attachMedia(video);

          hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play(); });

          hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
            const level = hls.levels[data.level];
            info.textContent =
              'Quality: ' + level.width + 'x' + level.height +
              ' @ ' + Math.round(level.bitrate / 1000) + 'kbps';
          });

          hls.on(Hls.Events.ERROR, (_, data) => {
            if (data.fatal) {
              if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                hls.startLoad();
              } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                hls.recoverMediaError();
              }
            }
          });
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = src;
        }
      </script>
    </body>
    </html>
  `);
});

// Dashboard page
app.get('/dashboard', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Stream Dashboard</title>
      <style>
        body { font-family: sans-serif; max-width: 800px;
               margin: 40px auto; padding: 0 20px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
        .status { display: inline-block; width: 8px; height: 8px;
                  border-radius: 50%; background: #4caf50; margin-right: 8px; }
        a { color: #1976d2; }
      </style>
    </head>
    <body>
      <h1>Live Streams Dashboard</h1>
      <table>
        <thead>
          <tr>
            <th>Stream</th><th>Uptime</th><th>FPS</th>
            <th>Frames</th><th>Watch</th>
          </tr>
        </thead>
        <tbody id="streams">
          <tr><td colspan="5">Loading...</td></tr>
        </tbody>
      </table>
      <script>
        async function refresh() {
          const res = await fetch('/api/streams');
          const data = await res.json();
          const tbody = document.getElementById('streams');

          if (data.streams.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5">No active streams</td></tr>';
            return;
          }

          tbody.innerHTML = data.streams.map(s =>
            '<tr>' +
            '<td><span class="status"></span>' + s.key + '</td>' +
            '<td>' + s.uptime + 's</td>' +
            '<td>' + s.fps.toFixed(1) + '</td>' +
            '<td>' + s.frames + '</td>' +
            '<td><a href="/watch/' + s.key + '">Watch</a></td>' +
            '</tr>'
          ).join('');
        }

        refresh();
        setInterval(refresh, 2000);
      </script>
    </body>
    </html>
  `);
});

app.listen(8080, () => {
  console.log('HTTP server on http://localhost:8080');
  console.log('Dashboard: http://localhost:8080/dashboard');
});
```

### Step 2: Run and Test

```bash
# Install dependencies
npm init -y
npm install node-media-server express

# Start the server
node server.js

# Configure OBS:
#   Settings > Stream
#   Service: Custom
#   Server: rtmp://localhost:1935/live
#   Stream Key: stream-key-abc

# Start streaming in OBS, then open:
#   http://localhost:8080/watch/stream-key-abc
#   http://localhost:8080/dashboard
```

### Step 3: Add Stream Recording

```javascript
// Add to server.js after transcoding setup

function startRecording(streamKey, streamPath) {
  const recordDir = path.join(MEDIA_ROOT, 'recordings');
  fs.mkdirSync(recordDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outputFile = path.join(recordDir, `${streamKey}_${timestamp}.mp4`);

  const recorder = spawn('ffmpeg', [
    '-i',
    `rtmp://127.0.0.1:1935${streamPath}`,
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    outputFile,
  ]);

  return { process: recorder, file: outputFile };
}
```

### Extension Challenges

1. **Implement Low-Latency HLS (LL-HLS)**: Configure FFmpeg to produce partial
   segments and add `EXT-X-PART` tags to the manifest. Use hls.js with
   `lowLatencyMode: true` and measure the achieved latency.

2. **Add SRT ingest**: Accept SRT input alongside RTMP using FFmpeg's SRT support.
   This requires running a separate FFmpeg process listening on a UDP port with the
   SRT protocol.

3. **Implement stream thumbnails**: Periodically extract a frame from each active
   stream using FFmpeg and serve it as a JPEG for the dashboard preview.

4. **Add chat with WebSocket**: Implement a simple chat system alongside the stream
   using WebSocket, similar to Twitch chat.

5. **Implement DVR (time-shift)**: Keep a sliding window of segments (e.g., last
   30 minutes) and allow viewers to seek backward in the live stream.

---

## Project 4: Mini CDN with Edge Caching

### Objective

Build a simplified content delivery network with an origin server and multiple edge
cache nodes. The system demonstrates cache hierarchy, cache invalidation, request
routing, origin shielding, and basic load balancing. While a real CDN has thousands
of edge nodes globally, this project captures the core architectural concepts.

### Why This Project Matters

CDNs deliver the vast majority of video content on the internet. Understanding how
they work -- how cache hierarchies reduce origin load, how routing decisions are made,
how cache invalidation propagates, and how ABR interacts with edge caching -- is
essential for anyone building or operating media delivery systems.

### Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 780" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-hands-on-projects-3-3-title 15-hands-on-projects-3-3-desc">
        <title id="15-hands-on-projects-3-3-title">Architecture</title>
        <desc id="15-hands-on-projects-3-3-desc">Architecture diagram for Architecture illustrating relationships across Viewer, Router / Load Balancer, Edge PoP 1 (Cache), Edge PoP 2 (Cache) and 3 related components.</desc>
        <defs>
          <pattern id="15-hands-on-projects-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-hands-on-projects-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-hands-on-projects-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-hands-on-projects-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-hands-on-projects-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-hands-on-projects-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 129 Q 480,132 483,132 H 483 Q 486,132 486,135 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-hands-on-projects-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,240 V 252 Q 444,260 436,260 H 280 Q 272,260 272,268 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 490,240 V 269 Q 490,276 483,276 H 483 Q 476,276 476,283 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 536,240 V 284 Q 536,292 544,292 H 680 Q 688,292 688,300 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 276,400 V 412 Q 276,420 284,420 H 414 Q 422,420 422,428 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 483,400 V 430 Q 483,436 477,436 H 476 Q 470,436 470,442 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 692,400 V 444 Q 692,452 684,452 H 526 Q 518,452 518,460 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 466,564 V 581 Q 466,584 469,584 H 470 Q 473,584 473,587 V 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 129 Q 480,132 483,132 H 483 Q 486,132 486,135 V 176"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Viewer">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Viewer</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Router / Load Balancer">
          <rect class="dd-mask" x="384" y="176" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="176" width="196" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="482" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Router / Load Balancer</text>
          <text class="dd-wm-accent" x="572" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Edge PoP 1 (Cache), Edge PoP 2 (Cache), Edge PoP 3 (Cache)">
          <rect class="dd-mask" x="188" y="336" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="188" y="336" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="196" y="342" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="214" y="351" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="272" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge PoP 1 (Cache)</text>
          <rect class="dd-mask" x="396" y="336" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="336" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="404" y="342" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="422" y="351" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge PoP 2 (Cache)</text>
          <rect class="dd-mask" x="604" y="336" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="604" y="336" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="612" y="342" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="630" y="351" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="688" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge PoP 3 (Cache)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Origin Shield (Mid-Tier Cache)">
          <rect class="dd-mask" x="376" y="496" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="496" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="502" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="402" y="511" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="478" y="534" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Shield (Mid-Tier</text>
          <text class="dd-txt-ink" x="478" y="549" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Origin Server (HLS Manifests + Segments)">
          <rect class="dd-mask" x="384" y="628" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="628" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="634" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="643" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="478" y="666" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Server (HLS</text>
          <text class="dd-txt-ink" x="478" y="681" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Manifests + Segments)</text>
        </g>
        <line class="dd-rule" x1="40" y1="728" x2="920" y2="728" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="744" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="756" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="764" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="756" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="764" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="756" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="764" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Step 1: Origin Server

The origin server hosts the master content and generates HLS manifests.

```javascript
// origin.js
const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 4000;
const CONTENT_ROOT = path.join(__dirname, 'content');

// Track origin requests for monitoring
let originHits = 0;

app.use((req, res, next) => {
  originHits++;
  console.log(`[ORIGIN] ${req.method} ${req.path} (total hits: ${originHits})`);
  next();
});

// Serve HLS content with appropriate cache headers
app.get('/live/:stream/master.m3u8', (req, res) => {
  const filePath = path.join(CONTENT_ROOT, req.params.stream, 'master.m3u8');

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Stream not found' });
  }

  res.set({
    'Content-Type': 'application/vnd.apple.mpegurl',
    'Cache-Control': 'no-cache', // Manifest should not be cached long
    'X-Origin-Hit': originHits.toString(),
  });

  res.sendFile(filePath);
});

app.get('/live/:stream/:variant/index.m3u8', (req, res) => {
  const filePath = path.join(
    CONTENT_ROOT,
    req.params.stream,
    req.params.variant,
    'index.m3u8'
  );

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Variant not found' });
  }

  res.set({
    'Content-Type': 'application/vnd.apple.mpegurl',
    'Cache-Control': 'max-age=1', // Short cache for live manifests
    'X-Origin-Hit': originHits.toString(),
  });

  res.sendFile(filePath);
});

app.get('/live/:stream/:variant/:segment', (req, res) => {
  const filePath = path.join(
    CONTENT_ROOT,
    req.params.stream,
    req.params.variant,
    req.params.segment
  );

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Segment not found' });
  }

  // Segments are immutable -- cache aggressively
  res.set({
    'Content-Type': req.params.segment.endsWith('.m4s')
      ? 'video/iso.segment'
      : 'video/mp4',
    'Cache-Control': 'public, max-age=86400, immutable',
    'X-Origin-Hit': originHits.toString(),
  });

  res.sendFile(filePath);
});

// Origin stats API
app.get('/api/stats', (req, res) => {
  res.json({ originHits });
});

app.listen(PORT, () => {
  console.log(`Origin server running on http://localhost:${PORT}`);
});
```

### Step 2: Edge Cache Node

```javascript
// edge.js
const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class EdgeCache {
  constructor(maxSizeMB) {
    this.cache = new Map();
    this.maxSize = maxSizeMB * 1024 * 1024;
    this.currentSize = 0;
    this.hits = 0;
    this.misses = 0;
  }

  get(key) {
    const entry = this.cache.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }

    // Check TTL
    if (entry.expires && entry.expires < Date.now()) {
      this.remove(key);
      this.misses++;
      return null;
    }

    // LRU: move to front
    this.cache.delete(key);
    this.cache.set(key, entry);
    this.hits++;

    return entry;
  }

  set(key, data, headers, ttlSeconds) {
    const size = data.length;

    // Evict if necessary
    while (this.currentSize + size > this.maxSize && this.cache.size > 0) {
      const oldestKey = this.cache.keys().next().value;
      this.remove(oldestKey);
    }

    const entry = {
      data,
      headers,
      size,
      expires: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
      cachedAt: Date.now(),
    };

    this.cache.set(key, entry);
    this.currentSize += size;
  }

  remove(key) {
    const entry = this.cache.get(key);
    if (entry) {
      this.currentSize -= entry.size;
      this.cache.delete(key);
    }
  }

  getStats() {
    const total = this.hits + this.misses;
    return {
      entries: this.cache.size,
      sizeMB: (this.currentSize / (1024 * 1024)).toFixed(2),
      hits: this.hits,
      misses: this.misses,
      hitRate: total > 0 ? ((this.hits / total) * 100).toFixed(1) + '%' : 'N/A',
    };
  }
}

function createEdgeServer(edgePort, upstreamHost, upstreamPort, cacheSizeMB) {
  const app = express();
  const cache = new EdgeCache(cacheSizeMB || 100);
  const edgeId = `edge-${edgePort}`;

  app.use(async (req, res) => {
    const cacheKey = req.path;

    // Check cache first
    const cached = cache.get(cacheKey);
    if (cached) {
      console.log(`[${edgeId}] CACHE HIT: ${req.path}`);

      Object.entries(cached.headers).forEach(([key, val]) => {
        res.set(key, val);
      });
      res.set('X-Cache', 'HIT');
      res.set('X-Edge', edgeId);
      res.send(cached.data);
      return;
    }

    console.log(`[${edgeId}] CACHE MISS: ${req.path}`);

    // Fetch from upstream
    const upstream = `http://${upstreamHost}:${upstreamPort}${req.path}`;

    try {
      const response = await fetch(upstream);

      if (!response.ok) {
        res.status(response.status).send('Upstream error');
        return;
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      const headers = {};
      response.headers.forEach((value, key) => {
        headers[key] = value;
      });

      // Parse Cache-Control for TTL
      const cacheControl = headers['cache-control'] || '';
      let ttl = 0;

      if (
        cacheControl.includes('no-cache') ||
        cacheControl.includes('no-store')
      ) {
        ttl = 0;
      } else {
        const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
        if (maxAgeMatch) {
          ttl = parseInt(maxAgeMatch[1]);
        }
      }

      // Cache if cacheable
      if (ttl > 0) {
        cache.set(cacheKey, buffer, headers, ttl);
      }

      Object.entries(headers).forEach(([key, val]) => {
        res.set(key, val);
      });
      res.set('X-Cache', 'MISS');
      res.set('X-Edge', edgeId);
      res.send(buffer);
    } catch (err) {
      console.error(`[${edgeId}] Upstream fetch failed: ${err.message}`);
      res.status(502).send('Bad Gateway');
    }
  });

  // Stats endpoint (on a separate port to avoid caching it)
  const statsApp = express();
  statsApp.get('/stats', (req, res) => {
    res.json({
      edgeId,
      ...cache.getStats(),
    });
  });

  app.listen(edgePort, () => {
    console.log(`${edgeId} running on http://localhost:${edgePort}`);
  });

  statsApp.listen(edgePort + 1000, () => {
    console.log(`${edgeId} stats on http://localhost:${edgePort + 1000}/stats`);
  });

  return { app, cache };
}

// Parse CLI arguments
const edgePort = parseInt(process.argv[2]) || 5001;
const upstreamHost = process.argv[3] || 'localhost';
const upstreamPort = parseInt(process.argv[4]) || 4000;

createEdgeServer(edgePort, upstreamHost, upstreamPort, 100);
```

### Step 3: Router / Load Balancer

```javascript
// router.js
const express = require('express');
const app = express();
const PORT = 3000;

const edges = [
  { host: 'localhost', port: 5001, statsPort: 6001, weight: 1 },
  { host: 'localhost', port: 5002, statsPort: 6002, weight: 1 },
  { host: 'localhost', port: 5003, statsPort: 6003, weight: 1 },
];

let roundRobinIndex = 0;

// Simple round-robin with weighted selection
function selectEdge() {
  const edge = edges[roundRobinIndex % edges.length];
  roundRobinIndex++;
  return edge;
}

// Proxy requests to selected edge
app.use(async (req, res) => {
  if (req.path === '/cdn-stats') {
    // Aggregate stats from all edges
    const stats = await Promise.all(
      edges.map(async (edge) => {
        try {
          const resp = await fetch(
            `http://${edge.host}:${edge.statsPort}/stats`
          );
          return resp.json();
        } catch {
          return { edgeId: `edge-${edge.port}`, error: 'unreachable' };
        }
      })
    );
    res.json({ edges: stats });
    return;
  }

  const edge = selectEdge();
  const upstream = `http://${edge.host}:${edge.port}${req.path}`;

  try {
    const response = await fetch(upstream);
    const buffer = Buffer.from(await response.arrayBuffer());

    response.headers.forEach((value, key) => {
      res.set(key, value);
    });
    res.set('X-CDN-Edge', `${edge.host}:${edge.port}`);
    res.status(response.status).send(buffer);
  } catch (err) {
    // Try next edge on failure
    const fallback = edges[roundRobinIndex % edges.length];
    const fallbackUrl = `http://${fallback.host}:${fallback.port}${req.path}`;

    try {
      const response = await fetch(fallbackUrl);
      const buffer = Buffer.from(await response.arrayBuffer());

      response.headers.forEach((value, key) => {
        res.set(key, value);
      });
      res.set('X-CDN-Edge', `${fallback.host}:${fallback.port}`);
      res.set('X-CDN-Failover', 'true');
      res.status(response.status).send(buffer);
    } catch {
      res.status(502).send('All edges unavailable');
    }
  }
});

app.listen(PORT, () => {
  console.log(`CDN Router on http://localhost:${PORT}`);
  console.log(`Stats: http://localhost:${PORT}/cdn-stats`);
});
```

### Step 4: Run the Full System

```bash
# Terminal 1: Origin
node origin.js

# Terminal 2-4: Edge nodes
node edge.js 5001 localhost 4000
node edge.js 5002 localhost 4000
node edge.js 5003 localhost 4000

# Terminal 5: Router
node router.js

# Test with curl
curl -I http://localhost:3000/live/test/master.m3u8
# Note the X-Cache and X-CDN-Edge headers

# Request same URL again -- should be CACHE HIT
curl -I http://localhost:3000/live/test/master.m3u8

# View CDN stats
curl http://localhost:3000/cdn-stats | jq
```

### Step 5: Load Testing

```bash
# Install a load testing tool
npm install -g autocannon

# Generate load against the CDN
autocannon -c 100 -d 30 http://localhost:3000/live/test/v0/seg_001.m4s

# Compare with direct origin access
autocannon -c 100 -d 30 http://localhost:4000/live/test/v0/seg_001.m4s

# Observe: CDN should handle significantly more requests per second
# because most are served from edge cache without hitting origin
```

### Extension Challenges

1. **Implement cache purge API**: Add an endpoint to invalidate specific cached
   content across all edge nodes. This is critical for live streaming where stale
   manifests cause playback issues.

2. **Add origin shielding (mid-tier cache)**: Insert a shield layer between edge
   nodes and origin. Edge misses go to the shield first, and only shield misses go
   to origin. This dramatically reduces origin load.

3. **Implement geo-based routing**: Instead of round-robin, route requests to the
   nearest edge based on client IP geolocation (using a GeoIP database like MaxMind).

4. **Add cache warming**: Pre-populate edge caches by proactively fetching popular
   content from origin before viewers request it.

5. **Implement request coalescing**: When multiple edge misses for the same content
   arrive simultaneously, send only one request to upstream and serve all waiting
   clients from the single response. This prevents origin thundering herd.

6. **Build a monitoring dashboard**: Create a real-time web dashboard showing per-edge
   cache hit rates, request throughput, origin load, and latency metrics using
   Server-Sent Events or WebSocket.

---

## Integration Project: End-to-End Live Streaming Platform

### Objective

Combine all four projects into a complete live streaming platform. A broadcaster
pushes RTMP from OBS to the streaming server (Project 3), which transcodes to HLS and
pushes segments to the origin server (Project 4). Edge caches serve viewers through the
CDN router. Viewers watch using the custom player (Project 1 adapted for HLS) and can
interact via WebRTC data channels (Project 2 technology applied to chat).

### Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 924" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-hands-on-projects-4-4-title 15-hands-on-projects-4-4-desc">
        <title id="15-hands-on-projects-4-4-title">Architecture</title>
        <desc id="15-hands-on-projects-4-4-desc">Architecture diagram for Architecture illustrating relationships across OBS, Streaming Server (Project 3), Origin Server (Project 4), Edge 1 and 4 related components.</desc>
        <defs>
          <pattern id="15-hands-on-projects-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-hands-on-projects-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-hands-on-projects-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-hands-on-projects-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-hands-on-projects-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-hands-on-projects-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-4-4-arrow)"/>
        <path class="dd-line-accent" d="M 476,244 V 258 Q 476,264 482,264 H 482 Q 488,264 488,270 V 308" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-hands-on-projects-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 421,372 V 384 Q 421,392 413,392 H 296 Q 288,392 288,400 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 472,372 V 400 Q 472,408 480,408 H 484 Q 492,408 492,416 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 523,372 V 416 Q 523,424 531,424 H 664 Q 672,424 672,432 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 292,532 V 544 Q 292,552 300,552 H 425 Q 433,552 433,560 V 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 480,532 V 562 Q 480,568 474,568 H 474 Q 468,568 468,574 V 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 676,532 V 576 Q 676,584 668,584 H 511 Q 503,584 503,592 V 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 480,692 V 756" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-hands-on-projects-4-4-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 476,244 V 258 Q 476,264 482,264 H 482 Q 488,264 488,270 V 308"/>
        <rect class="dd-mask" x="492" y="148" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="510" y="157" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RTMP</text>
        <rect class="dd-mask" x="496" y="280" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="536" y="289" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HLS SEGMENTS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: OBS">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OBS</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Streaming Server (Project 3)">
          <rect class="dd-mask" x="372" y="176" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="176" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Streaming Server (Project</text>
          <text class="dd-txt-ink" x="480" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Origin Server (Project 4)">
          <rect class="dd-mask" x="372" y="308" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="308" width="216" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="314" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="394" y="323" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="480" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Server (Project 4)</text>
          <text class="dd-wm-accent" x="580" y="366" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Edge 1, Edge 2, Edge 3">
          <rect class="dd-mask" x="212" y="468" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="468" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="511" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge 1</text>
          <rect class="dd-mask" x="404" y="468" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="468" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="511" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge 2</text>
          <rect class="dd-mask" x="596" y="468" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="468" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="672" y="511" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge 3</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: CDN Router">
          <rect class="dd-mask" x="404" y="628" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="404" y="628" width="152" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="634" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="430" y="643" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="671" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN Router</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Custom MSE Player (Project 1)">
          <rect class="dd-mask" x="364" y="756" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="756" width="232" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="762" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="390" y="771" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="480" y="794" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Custom MSE Player (Project</text>
          <text class="dd-txt-ink" x="480" y="809" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1)</text>
          <text class="dd-txt-muted" x="480" y="827" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ WebSocket/WebRTC Chat (Project 2)</text>
        </g>
        <line class="dd-rule" x1="40" y1="872" x2="920" y2="872" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="888" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="900" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="900" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="275" y="900" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-input" x="395" y="900" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="908" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

### Implementation Outline

1. **Modify the streaming server** (Project 3) to write HLS segments to the origin
   server's content directory instead of serving them directly.

2. **Configure the origin** (Project 4) to serve the HLS content produced by the
   streaming server.

3. **Adapt the custom player** (Project 1) to use hls.js for live playback through
   the CDN router, with the stats overlay showing which edge served each segment.

4. **Add a chat overlay** using WebSocket (borrowing the signaling server pattern
   from Project 2) so viewers can interact during the stream.

5. **Build a unified dashboard** that shows:
   - Active streams with encoding stats from the streaming server
   - CDN health: per-edge cache hit rate, origin request rate
   - Viewer count (based on active player connections)
   - Chat activity

### Verification Checklist

Use these checks to verify the integrated system works correctly:

```bash
# 1. Start all services
node origin.js          # Port 4000
node edge.js 5001       # Edge 1
node edge.js 5002       # Edge 2
node router.js          # Port 3000
node streaming-server.js # RTMP 1935, HTTP 8080

# 2. Start streaming from OBS to rtmp://localhost:1935/live/mystream

# 3. Verify HLS segments are being created
ls content/mystream/v0/

# 4. Verify playback through CDN
curl -I http://localhost:3000/live/mystream/master.m3u8
# Should show X-Cache header

# 5. Open player and verify smooth playback
# http://localhost:8080/watch/mystream (or custom player pointed at CDN)

# 6. Check CDN stats
curl http://localhost:3000/cdn-stats
# Should show cache hits increasing, origin hits staying low

# 7. Simulate edge failure
# Kill one edge process and verify router fails over to another edge
```

---

## Debugging Tips for All Projects

### Common Issues and Solutions

**Video plays audio but shows black screen**:

- Codec mismatch: Verify the MIME type in `addSourceBuffer()` matches the actual
  codec in the segments. Use `ffprobe -show_streams` to check.
- Missing init segment: The initialization segment must be appended before any media
  segments.

**WebRTC connection fails to establish**:

- Check ICE candidates: Open `chrome://webrtc-internals` and verify candidates are
  being gathered and exchanged.
- NAT issues: If both peers are behind symmetric NATs, STUN alone will not work.
  Deploy a TURN server.
- Signaling: Verify SDP offer and answer are being exchanged correctly. Log them and
  compare.

**HLS playback has high latency**:

- Reduce segment duration in FFmpeg (`-hls_time 2` or lower).
- Reduce the playlist size (`-hls_list_size 3`).
- Enable low-latency mode in hls.js.
- Check that manifests are not being cached too aggressively by the CDN.

**Edge cache not caching segments**:

- Verify `Cache-Control` headers from origin include `max-age`.
- Check that the edge's TTL parsing is correct.
- Confirm the cache size limit is not being hit.

**FFmpeg transcoding is too slow (real-time ratio < 1x)**:

- Use `-preset veryfast` or `-preset ultrafast`.
- Enable hardware acceleration: `-c:v h264_videotoolbox` (macOS),
  `-c:v h264_nvenc` (NVIDIA), `-c:v h264_vaapi` (Linux/Intel).
- Reduce the number of output variants.

### Essential Debugging Commands

```bash
# Check what codecs are in a file
ffprobe -v error -show_entries stream=codec_name,codec_type -of csv input.mp4

# Verify HLS manifest is valid
ffprobe -v error -i http://localhost:3000/live/test/master.m3u8

# Monitor RTMP connection
ffprobe -v verbose rtmp://localhost:1935/live/test

# Check WebSocket connectivity
websocat ws://localhost:3000

# Monitor HTTP caching headers
curl -v http://localhost:3000/live/test/v0/seg_001.m4s 2>&1 | grep -i cache

# Measure segment download time
time curl -o /dev/null -s http://localhost:3000/live/test/v0/seg_001.m4s
```

---

## Summary

These four projects plus the integration exercise cover the full spectrum of media
engineering:

| Project          | Stack Layer             | Core Concepts                                   |
| ---------------- | ----------------------- | ----------------------------------------------- |
| Video Player     | Client/Render           | MSE, ABR, buffering, segment parsing            |
| WebRTC Chat      | Transport/Real-time     | Peer connections, ICE, signaling, data channels |
| Streaming Server | Ingest/Encode/Package   | RTMP, transcoding, HLS packaging                |
| Mini CDN         | Delivery/Infrastructure | Caching, routing, origin shielding              |
| Integration      | Full stack              | End-to-end pipeline, system design              |

By completing these projects, you have:

- Built a video player that understands how bytes become pixels on screen
- Established real-time peer-to-peer connections with full NAT traversal
- Operated a live transcoding pipeline from RTMP ingest to HLS delivery
- Designed a caching architecture that scales content delivery
- Integrated all layers into a functioning live streaming platform

These are the same building blocks used by every major media platform. The scale
differs, but the principles are identical. From here, you can extend any project
into a production system, contribute to open-source media projects, or architect
media infrastructure at any scale.

Return to [00 - Framework & Overview](./00-FRAMEWORK.md) to review the complete
learning roadmap, or revisit [14 - Tools & Debugging](./14-TOOLS-DEBUGGING.md) when
you encounter issues during implementation.
