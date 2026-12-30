# Data Model: Content Moderation System

A content moderation system must handle billions of posts daily across multiple media types (text, image, video, audio, live streams) while balancing safety, speed, and fairness. The data model supports a hybrid pipeline: automated ML classification handles the majority of content, while borderline cases are routed to human reviewers. Appeals provide due process, and known-bad content is caught instantly via perceptual hashing.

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1464" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="34-content-moderation-0-0-title 34-content-moderation-0-0-desc">
        <title id="34-content-moderation-0-0-title">High-Level Architecture</title>
        <desc id="34-content-moderation-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across User / Content Creator, Reporting User, Human Reviewer, API Gateway and 10 related components.</desc>
        <defs>
          <pattern id="34-content-moderation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="34-content-moderation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="34-content-moderation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="34-content-moderation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="34-content-moderation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#34-content-moderation-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 242,140 V 168 Q 242,176 250,176 H 413 Q 421,176 421,184 V 276" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#34-content-moderation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 472,140 V 192 H 467 V 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,340 V 373 Q 444,376 441,376 H 441 Q 438,376 438,379 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 450,540 V 572 Q 450,580 458,580 H 568 Q 576,580 576,588 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 406,540 V 588 Q 406,596 398,596 H 348 Q 340,596 340,604 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 494,540 V 604 Q 494,612 502,612 H 570 a 6,6 0 0,1 12,0 H 760 Q 768,612 768,620 V 1008 Q 768,1016 760,1016 H 326 Q 318,1016 318,1024 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 336,760 V 792 Q 336,800 344,800 H 552 Q 560,800 560,808 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 564,980 V 1024 Q 564,1032 556,1032 H 552 Q 544,1032 544,1040 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 387,760 V 808 Q 387,816 395,816 H 554 a 6,6 0 0,1 12,0 H 776 Q 784,816 784,824 V 1040 Q 784,1048 776,1048 H 550 a 6,6 0 0,0 -12,0 H 354 Q 346,1048 346,1056 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 285,760 V 827 Q 285,832 280,832 H 279 Q 274,832 274,837 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 310,980 V 1056 Q 310,1064 302,1064 H 298 Q 290,1064 290,1072 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 672,140 V 200 Q 672,208 680,208 H 792 Q 800,208 800,216 V 840 Q 800,848 792,848 H 790 a 6,6 0 0,0 -12,0 H 774 a 6,6 0 0,0 -12,0 H 566 a 6,6 0 0,0 -12,0 H 338 Q 330,848 330,856 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 409,340 V 384 Q 409,392 401,392 H 228 Q 220,392 220,400 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,540 V 620 Q 224,628 232,628 H 334 a 6,6 0 0,1 12,0 H 570 a 6,6 0 0,1 12,0 H 762 a 6,6 0 0,1 12,0 H 808 Q 816,628 816,636 V 1072 Q 816,1080 808,1080 H 550 a 6,6 0 0,0 -12,0 H 382 Q 374,1080 374,1088 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 324,1212 V 1240 Q 324,1248 332,1248 H 426 Q 434,1248 434,1256 V 1316" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 479,340 V 400 Q 479,408 487,408 H 656 Q 664,408 664,416 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 242,140 V 168 Q 242,176 250,176 H 413 Q 421,176 421,184 V 276"/>
        <rect class="dd-mask" x="286" y="157" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="332" y="166" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUBMIT CONTENT</text>
        <rect class="dd-mask" x="475" y="228" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="511" y="237" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FILE REPORT</text>
        <rect class="dd-mask" x="348" y="640" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="376" y="649" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO MATCH</text>
        <rect class="dd-mask" x="495" y="997" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="543" y="1006" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MATCH: INSTANT…</text>
        <rect class="dd-mask" x="517" y="1029" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="565" y="1038" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH CONFIDENCE</text>
        <rect class="dd-mask" x="282" y="868" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="328" y="877" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOW CONFIDENCE</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User / Content Creator, Reporting User, Human Reviewer">
          <rect class="dd-mask" x="144" y="76" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="144" y="76" width="196" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="152" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="168" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="242" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User / Content Creator</text>
          <rect class="dd-mask" x="392" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="400" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="416" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="468" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reporting User</text>
          <rect class="dd-mask" x="596" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="672" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Human Reviewer</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway">
          <rect class="dd-mask" x="368" y="276" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="276" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="282" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="392" y="291" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="444" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-wm-accent" x="512" y="334" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Hash Matching Service, Object Storage, Appeals Service">
          <rect class="dd-mask" x="348" y="476" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="348" y="476" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="356" y="482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="370" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="442" y="519" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hash Matching Service</text>
          <rect class="dd-mask" x="588" y="476" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="588" y="476" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="596" y="482" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="614" y="491" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="664" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Storage</text>
          <text class="dd-txt-muted" x="664" y="531" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">S3 / CDN</text>
          <rect class="dd-mask" x="144" y="476" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="144" y="476" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="152" y="482" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="168" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="220" y="519" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Appeals Service</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: ML Classification Service, Hash Database">
          <rect class="dd-mask" x="232" y="696" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="696" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="240" y="702" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="254" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="340" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ML Classification Service</text>
          <rect class="dd-mask" x="500" y="696" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="696" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="702" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="711" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="576" y="733" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hash Database</text>
          <text class="dd-txt-muted" x="576" y="751" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">content_hashes</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Review Queue Manager, Policy Evaluation Service">
          <rect class="dd-mask" x="220" y="916" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="220" y="916" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="228" y="922" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="246" y="931" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="310" y="959" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Review Queue Manager</text>
          <rect class="dd-mask" x="452" y="916" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="452" y="916" width="216" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="460" y="922" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="474" y="931" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="560" y="959" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Policy Evaluation Service</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: PostgreSQL, Versioned Policies">
          <rect class="dd-mask" x="256" y="1148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="256" y="1148" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="264" y="1154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="278" y="1163" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="332" y="1191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <rect class="dd-mask" x="460" y="1148" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="460" y="1148" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="468" y="1154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="482" y="1163" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="544" y="1191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Versioned Policies</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: ML Retraining Pipeline">
          <rect class="dd-mask" x="344" y="1316" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="1316" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="1322" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="1331" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="442" y="1359" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ML Retraining Pipeline</text>
        </g>
        <line class="dd-rule" x1="40" y1="1412" x2="920" y2="1412" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1428" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1440" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1440" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1440" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1440" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="495" y="1440" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="515" y="1448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

| Table               | Purpose                                         | Why It Exists                                                                                               |
| ------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **content**         | Stores all user-generated content with metadata | Central entity; every moderation action references back to a specific piece of content                      |
| **moderation_jobs** | Records each moderation decision (ML or human)  | Separates the decision record from the content itself; supports auditability and model performance tracking |
| **review_queue**    | Manages human reviewer work assignments         | Enables SLA-driven prioritization and fair workload distribution across reviewers                           |
| **content_hashes**  | Known-bad content fingerprint database          | Enables O(1) lookup to instantly block known CSAM, terrorism, or spam content without re-analysis           |
| **reports**         | User-submitted content reports                  | Crowdsources safety signals; report quality scoring prevents abuse of the reporting system                  |
| **appeals**         | Multi-tier appeal process for removed content   | Provides due process; tiered review prevents one reviewer's bias from being final                           |
| **policies**        | Versioned moderation policy rules               | Decouples policy from code; enables A/B testing of policies and auditable policy history                    |

---

## Detailed Field Descriptions

### content

| Field              | Type       | Description                                                                                     |
| ------------------ | ---------- | ----------------------------------------------------------------------------------------------- |
| content_id         | PK, UUID   | Unique identifier for every piece of content                                                    |
| author_id          | FK → users | The user who created this content; used for repeat-offender analysis                            |
| content_type       | ENUM       | One of text, image, video, audio, live_stream; determines which ML pipeline processes it        |
| body_text          | TEXT       | Text content or transcript; nullable for pure media posts                                       |
| media_url          | VARCHAR    | S3/CDN reference for media content; nullable for text-only posts                                |
| status             | ENUM       | pending, published, removed, appealed; drives visibility to end users                           |
| geo_country        | VARCHAR(2) | ISO country code from IP geolocation; critical because moderation policies vary by jurisdiction |
| device_fingerprint | VARCHAR    | Device hash for detecting ban-evasion accounts creating content from the same device            |
| created_at         | TIMESTAMP  | Submission time; used for SLA calculations and time-based policy application                    |

### moderation_jobs

| Field              | Type         | Description                                                                                              |
| ------------------ | ------------ | -------------------------------------------------------------------------------------------------------- |
| job_id             | PK, UUID     | Unique identifier for each moderation decision                                                           |
| content_id         | FK → content | Links decision back to the content being moderated                                                       |
| priority           | INT          | Numeric priority; higher = reviewed sooner. Calculated from content type, author risk, and report volume |
| decision           | ENUM         | approve, remove, escalate; escalate means confidence was too low for auto-decision                       |
| confidence_score   | FLOAT        | ML model confidence (0.0-1.0); drives auto-approve threshold (e.g., >0.95 = auto-approve)                |
| model_version      | VARCHAR      | Which ML model version made the decision; essential for debugging model regressions                      |
| processing_time_ms | INT          | Latency of the ML inference; used for performance monitoring and SLA compliance                          |
| reviewer_id        | FK → agents  | Null for automated decisions; populated when a human makes the call                                      |
| reviewed_at        | TIMESTAMP    | When the decision was made; null for pending jobs                                                        |

### review_queue

| Field                | Type                 | Description                                                                        |
| -------------------- | -------------------- | ---------------------------------------------------------------------------------- |
| queue_id             | PK, UUID             | Unique queue entry identifier                                                      |
| content_id           | FK → content         | The content awaiting human review                                                  |
| job_id               | FK → moderation_jobs | Links to the moderation job that created this queue entry                          |
| priority_score       | FLOAT                | Composite score combining severity, report count, author history, and virality     |
| assigned_reviewer_id | FK → agents          | Null until assigned; prevents two reviewers working the same item                  |
| sla_deadline         | TIMESTAMP            | When this item must be reviewed by; calculated from priority and content type      |
| language             | VARCHAR              | Content language; used to route to reviewers who speak that language               |
| region               | VARCHAR              | Geographic region; used to route to reviewers familiar with local cultural context |
| status               | ENUM                 | pending, in_review, completed; prevents double-assignment                          |

### content_hashes

| Field            | Type      | Description                                                                                                                        |
| ---------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| hash_id          | PK, UUID  | Unique identifier for each known-bad hash                                                                                          |
| hash_type        | ENUM      | photodna (image fingerprint), phash (perceptual hash), sha256 (exact match); different algorithms for different evasion resistance |
| hash_value       | VARCHAR   | The actual hash value; indexed for O(1) lookup                                                                                     |
| content_category | ENUM      | csam, terrorism, spam; categorization determines action severity (CSAM = instant remove + report to NCMEC)                         |
| source           | VARCHAR   | Where this hash came from (e.g., NCMEC, internal discovery, partner exchange)                                                      |
| created_at       | TIMESTAMP | When the hash was added to the database                                                                                            |

### reports

| Field         | Type         | Description                                                                           |
| ------------- | ------------ | ------------------------------------------------------------------------------------- |
| report_id     | PK, UUID     | Unique report identifier                                                              |
| content_id    | FK → content | The content being reported                                                            |
| reporter_id   | FK → users   | Who filed the report; tracked for quality scoring and anti-abuse                      |
| reason        | VARCHAR      | Category of the report (hate speech, harassment, spam, etc.)                          |
| evidence_text | TEXT         | Optional description from the reporter explaining the violation                       |
| quality_score | FLOAT        | Reporter credibility score (0.0-1.0); built from historical accuracy of their reports |
| status        | ENUM         | new, triaged, actioned, dismissed; tracks report lifecycle                            |

### appeals

| Field             | Type         | Description                                                                                                 |
| ----------------- | ------------ | ----------------------------------------------------------------------------------------------------------- |
| appeal_id         | PK, UUID     | Unique appeal identifier                                                                                    |
| content_id        | FK → content | The content whose removal is being appealed                                                                 |
| appellant_id      | FK → users   | The user filing the appeal (usually the content author)                                                     |
| tier              | ENUM         | 1, 2, 3, policy_committee; each tier is a more senior review. Tier 3 and policy committee handle edge cases |
| status            | ENUM         | pending, under_review, upheld, overturned; tracks appeal outcome                                            |
| original_decision | VARCHAR      | What the original moderation decision was (for context)                                                     |
| appeal_decision   | VARCHAR      | The outcome of this appeal tier                                                                             |
| reviewer_id       | FK → agents  | The reviewer handling this appeal; must be different from the original reviewer                             |
| resolved_at       | TIMESTAMP    | When the appeal was decided                                                                                 |

### policies

| Field           | Type      | Description                                                               |
| --------------- | --------- | ------------------------------------------------------------------------- |
| policy_id       | PK, UUID  | Unique policy identifier                                                  |
| name            | VARCHAR   | Human-readable policy name (e.g., "Hate Speech Policy")                   |
| version         | INT       | Monotonically increasing version; enables rollback and A/B testing        |
| conditions_json | JSONB     | Machine-readable conditions (content type, geo, severity thresholds)      |
| action          | VARCHAR   | What happens when policy matches (remove, age_gate, reduce_distribution)  |
| severity        | ENUM      | low, medium, high, critical; drives SLA and escalation behavior           |
| effective_from  | TIMESTAMP | When this policy version takes effect; supports scheduled policy rollouts |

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
      <svg viewBox="0 0 960 904" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="34-content-moderation-1-1-title 34-content-moderation-1-1-desc">
        <title id="34-content-moderation-1-1-title">ER Diagram</title>
        <desc id="34-content-moderation-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across content, moderation_jobs, reports, appeals and 3 related components.</desc>
        <defs>
          <pattern id="34-content-moderation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="34-content-moderation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="34-content-moderation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="34-content-moderation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="34-content-moderation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#34-content-moderation-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 203,252 V 264 Q 203,272 211,272 H 244 Q 252,272 252,280 V 348" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 248,252 V 280 Q 248,288 256,288 H 472 Q 480,288 480,296 V 356" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 293,252 V 296 Q 293,304 301,304 H 474 a 6,6 0 0,1 12,0 H 704 Q 712,304 712,312 V 348" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 244,552 V 564 Q 244,572 252,572 H 478 Q 486,572 486,580 V 616" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#34-content-moderation-1-1-arrow)"/>
        <rect class="dd-mask" x="260" y="304" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="308" y="313" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE CONTENT,…</text>
        <rect class="dd-mask" x="316" y="269" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="364" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE CONTENT,…</text>
        <rect class="dd-mask" x="454" y="285" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="502" y="294" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE CONTENT,…</text>
        <rect class="dd-mask" x="315" y="579" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="365" y="588" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE JOB CREAT…</text>
        <rect class="dd-mask" x="152" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="152" y="48" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="152" y1="92" x2="344" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="164" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="164" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">content</text>
        <text class="dd-txt-ink" x="164" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID content_id PK</text>
        <text class="dd-txt-ink" x="164" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID author_id FK</text>
        <text class="dd-txt-ink" x="164" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM content_type</text>
        <text class="dd-txt-ink" x="164" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT body_text</text>
        <text class="dd-txt-ink" x="164" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR media_url</text>
        <text class="dd-txt-ink" x="164" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="164" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR geo_country</text>
        <text class="dd-txt-ink" x="164" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="152" y="348" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="152" y="348" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="152" y1="392" x2="344" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="164" y="363" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="164" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">moderation_jobs</text>
        <text class="dd-txt-ink" x="164" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID job_id PK</text>
        <text class="dd-txt-ink" x="164" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID content_id FK</text>
        <text class="dd-txt-ink" x="164" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT priority</text>
        <text class="dd-txt-ink" x="164" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM decision</text>
        <text class="dd-txt-ink" x="164" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FLOAT confidence_score</text>
        <text class="dd-txt-ink" x="164" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR model_version</text>
        <text class="dd-txt-ink" x="164" y="516" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT processing_time_ms</text>
        <text class="dd-txt-ink" x="164" y="534" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="384" y="356" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="356" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="400" x2="576" y2="400" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="371" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="390" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">reports</text>
        <text class="dd-txt-ink" x="396" y="416" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID report_id PK</text>
        <text class="dd-txt-ink" x="396" y="434" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID content_id FK</text>
        <text class="dd-txt-ink" x="396" y="452" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID reporter_id FK</text>
        <text class="dd-txt-ink" x="396" y="470" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR reason</text>
        <text class="dd-txt-ink" x="396" y="488" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT evidence_text</text>
        <text class="dd-txt-ink" x="396" y="506" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FLOAT quality_score</text>
        <text class="dd-txt-ink" x="396" y="524" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <rect class="dd-mask" x="616" y="348" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="616" y="348" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="616" y1="392" x2="808" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="628" y="363" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="628" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">appeals</text>
        <text class="dd-txt-ink" x="628" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID appeal_id PK</text>
        <text class="dd-txt-ink" x="628" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID content_id FK</text>
        <text class="dd-txt-ink" x="628" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID appellant_id FK</text>
        <text class="dd-txt-ink" x="628" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM tier</text>
        <text class="dd-txt-ink" x="628" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="628" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR original_decision</text>
        <text class="dd-txt-ink" x="628" y="516" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR appeal_decision</text>
        <text class="dd-txt-ink" x="628" y="534" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="384" y="616" width="196" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="616" width="196" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="660" x2="580" y2="660" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="631" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">review_queue</text>
        <text class="dd-txt-ink" x="396" y="676" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID queue_id PK</text>
        <text class="dd-txt-ink" x="396" y="694" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID content_id FK</text>
        <text class="dd-txt-ink" x="396" y="712" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID job_id FK</text>
        <text class="dd-txt-ink" x="396" y="730" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FLOAT priority_score</text>
        <text class="dd-txt-ink" x="396" y="748" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID assigned_reviewer_id FK</text>
        <text class="dd-txt-ink" x="396" y="766" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP sla_deadline</text>
        <text class="dd-txt-ink" x="396" y="784" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR language</text>
        <text class="dd-txt-ink" x="396" y="802" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="384" y="64" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="64" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="108" x2="576" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="79" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">content_hashes</text>
        <text class="dd-txt-ink" x="396" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID hash_id PK</text>
        <text class="dd-txt-ink" x="396" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM hash_type</text>
        <text class="dd-txt-ink" x="396" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR hash_value</text>
        <text class="dd-txt-ink" x="396" y="178" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM content_category</text>
        <text class="dd-txt-ink" x="396" y="196" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR source</text>
        <text class="dd-txt-ink" x="396" y="214" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="616" y="56" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="616" y="56" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="616" y1="100" x2="808" y2="100" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="628" y="71" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="628" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">policies</text>
        <text class="dd-txt-ink" x="628" y="116" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID policy_id PK</text>
        <text class="dd-txt-ink" x="628" y="134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="628" y="152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT version</text>
        <text class="dd-txt-ink" x="628" y="170" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB conditions_json</text>
        <text class="dd-txt-ink" x="628" y="188" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR action</text>
        <text class="dd-txt-ink" x="628" y="206" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM severity</text>
        <text class="dd-txt-ink" x="628" y="224" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP effective_from</text>
        <line class="dd-rule" x1="40" y1="852" x2="920" y2="852" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="868" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="878" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="886" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="878" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="886" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **Content Submission**: User submits content, a row is inserted into `content` with status = `pending`.

2. **Pre-Publish Hash Check**: The system computes perceptual hashes of the content and checks them against `content_hashes`. If a match is found (especially for CSAM or terrorism), the content is immediately removed without further review. This is O(1) and catches known-bad content in milliseconds.

3. **ML Classification**: An ML pipeline creates a `moderation_jobs` entry with the model's decision and confidence_score. If confidence is high (e.g., >0.95 for approve, >0.99 for remove), the decision is auto-applied and `content.status` is updated.

4. **Borderline Routing**: If confidence is in the "gray zone," the job decision is set to `escalate` and a `review_queue` entry is created. The priority_score is calculated from content virality, author history, report count, and policy severity.

5. **Human Review**: Reviewers pull from `review_queue` sorted by priority_score, filtered by their language and region capabilities. The queue entry is locked (status = `in_review`) to prevent double-assignment. The reviewer updates the `moderation_jobs` record with their decision.

6. **User Reports**: Other users can file `reports` against published content. Reports with high quality_score (from historically accurate reporters) boost the content's priority in the review queue.

7. **Appeals**: If content is removed, the author can file an `appeals` record. Appeals go through tiered review (tier 1 = different reviewer, tier 2 = senior reviewer, tier 3 = policy specialist, policy_committee = panel review). Each tier creates a new appeal record. The reviewer must be different from the original decision-maker.

8. **Policy Enforcement**: `policies` are evaluated as rules at decision time. Versioning ensures that content is judged by the policy in effect when it was posted, and policy changes can be rolled out gradually.

9. **Feedback Loop**: Patterns from reports, appeals, and reviewer decisions feed back into ML model retraining. Model version tracking in `moderation_jobs` enables A/B comparison of model performance.

### Content Moderation Pipeline

```html preview title="Content Moderation Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Content Moderation Pipeline</title>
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
    <h1>Content Moderation Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1604" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="34-content-moderation-2-2-title 34-content-moderation-2-2-desc">
        <title id="34-content-moderation-2-2-title">Content Moderation Pipeline</title>
        <desc id="34-content-moderation-2-2-desc">Architecture diagram for Content Moderation Pipeline illustrating relationships across User submits content, Insert into content table status=pending, Compute perceptual hashes, Match in content_hashes? and 11 related co</desc>
        <defs>
          <pattern id="34-content-moderation-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="34-content-moderation-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="34-content-moderation-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="34-content-moderation-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="34-content-moderation-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#34-content-moderation-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 482,104 V 121 Q 482,124 479,124 H 479 Q 476,124 476,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,228 V 240 Q 488,248 480,248 H 480 Q 472,248 472,256 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 492,348 V 360 Q 492,368 484,368 H 476 Q 468,368 468,376 V 412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 457,480 V 492 Q 457,500 449,500 H 388 Q 380,500 380,508 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,480 V 508 Q 503,516 511,516 H 576 Q 584,516 584,524 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 588,616 V 632 Q 588,640 580,640 H 493 Q 485,640 485,648 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 478,744 V 764 H 480 V 808" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#34-content-moderation-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 443,872 V 884 Q 443,892 435,892 H 300 Q 292,892 292,900 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,872 V 900 Q 480,908 472,908 H 472 Q 464,908 464,916 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 517,872 V 916 Q 517,924 525,924 H 648 Q 656,924 656,932 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 660,1024 V 1040 Q 660,1048 652,1048 H 488 Q 480,1048 480,1056 V 1092" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1152 V 1172 H 482 V 1216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1276 V 1296 H 478 V 1340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1396 V 1460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-2-2-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 478,744 V 764 H 480 V 808"/>
        <rect class="dd-mask" x="368" y="507" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="516" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES: CSAM/TERRO…</text>
        <rect class="dd-mask" x="532" y="497" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="544" y="506" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="326" y="899" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="368" y="908" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">&gt;0.95 APPROVE</text>
        <rect class="dd-mask" x="472" y="932" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="512" y="941" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">&gt;0.99 REMOVE</text>
        <rect class="dd-mask" x="554" y="905" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="586" y="914" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GRAY ZONE</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User submits content, Insert into content table">
          <rect class="dd-mask" x="392" y="48" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="48" width="180" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User submits content</text>
          <rect class="dd-mask" x="372" y="168" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="168" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="194" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Insert into content table</text>
          <text class="dd-txt-muted" x="480" y="212" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=pending</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Compute perceptual hashes">
          <rect class="dd-mask" x="372" y="292" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="292" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="324" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compute perceptual hashes</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Match in, Immediately remove, ML Classification">
          <rect class="dd-mask" x="404" y="412" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="412" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="418" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="427" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="449" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Match in</text>
          <text class="dd-txt-muted" x="480" y="467" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">content_hashes?</text>
          <rect class="dd-mask" x="296" y="560" width="168" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="296" y="560" width="168" height="60" rx="20" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="380" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Immediately remove</text>
          <text class="dd-txt-muted" x="380" y="604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Report to authorities</text>
          <rect class="dd-mask" x="504" y="560" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="560" width="160" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="584" y="592" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ML Classification</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Create moderation_job">
          <rect class="dd-mask" x="384" y="684" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="684" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create moderation_job</text>
          <text class="dd-txt-muted" x="478" y="728" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with confidence_score</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Confidence level?, Auto-approve, Auto-remove">
          <rect class="dd-mask" x="400" y="808" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="400" y="808" width="160" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="408" y="814" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="823" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="851" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Confidence level?</text>
          <rect class="dd-mask" x="224" y="968" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="968" width="136" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="292" y="994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Auto-approve</text>
          <text class="dd-txt-muted" x="292" y="1012" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=published</text>
          <rect class="dd-mask" x="400" y="968" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="968" width="136" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="468" y="994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Auto-remove</text>
          <text class="dd-txt-muted" x="468" y="1012" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=removed</text>
          <rect class="dd-mask" x="576" y="968" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="968" width="160" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="656" y="1000" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">decision=escalate</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Create review_queue entry">
          <rect class="dd-mask" x="372" y="1092" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1092" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create review_queue entry</text>
          <text class="dd-txt-muted" x="480" y="1136" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with priority_score</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Assign to human reviewer, Reviewer makes decision">
          <rect class="dd-mask" x="376" y="1216" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1216" width="212" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1242" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Assign to human reviewer</text>
          <text class="dd-txt-muted" x="482" y="1260" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">by language + region</text>
          <rect class="dd-mask" x="376" y="1340" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1340" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1372" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reviewer makes decision</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Update moderation_job">
          <rect class="dd-mask" x="384" y="1460" width="188" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1460" width="188" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1486" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update moderation_job</text>
          <text class="dd-txt-muted" x="478" y="1504" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ content status</text>
        </g>
        <line class="dd-rule" x1="40" y1="1552" x2="920" y2="1552" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1568" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1580" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1580" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="265" y="1580" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="395" y="1580" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Appeals Flow

```html preview title="Appeals Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Appeals Flow</title>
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
    <h1>Appeals Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1972" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="34-content-moderation-3-3-title 34-content-moderation-3-3-desc">
        <title id="34-content-moderation-3-3-title">Appeals Flow</title>
        <desc id="34-content-moderation-3-3-desc">Architecture diagram for Appeals Flow illustrating relationships across Content removed, Author files appeal, Create appeal: tier=1, Different reviewer assigned and 12 related components.</desc>
        <defs>
          <pattern id="34-content-moderation-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="34-content-moderation-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="34-content-moderation-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="34-content-moderation-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="34-content-moderation-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#34-content-moderation-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 444,104 V 124 H 448 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 440,224 V 237 Q 440,244 447,244 H 447 Q 454,244 454,251 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 436,344 V 364 H 432 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 451,468 V 485 Q 451,488 448,488 H 447 Q 444,488 444,491 V 532" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#34-content-moderation-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 467,596 V 608 Q 467,616 475,616 H 648 Q 656,616 656,624 V 1432 Q 656,1440 648,1440 H 356 Q 348,1440 348,1448 V 1532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 421,596 V 624 Q 421,632 429,632 H 436 Q 444,632 444,640 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 425,740 V 752 Q 425,760 433,760 H 436 Q 444,760 444,768 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 444,880 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 463,1008 V 1020 Q 463,1028 471,1028 H 664 Q 672,1028 672,1036 V 1448 Q 672,1456 664,1456 H 389 Q 381,1456 381,1464 V 1532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 417,1008 V 1036 Q 417,1044 425,1044 H 436 Q 444,1044 444,1052 V 1088" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 429,1152 V 1165 Q 429,1172 436,1172 H 437 Q 444,1172 444,1179 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 444,1292 V 1356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 413,1420 V 1464 Q 413,1472 405,1472 H 387 a 6,6 0 0,0 -12,0 H 354 a 6,6 0 0,0 -12,0 H 323 Q 315,1472 315,1480 V 1532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 459,1420 V 1480 Q 459,1488 467,1488 H 528 Q 536,1488 536,1496 V 1532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 513,1596 V 1608 Q 513,1616 505,1616 H 340 Q 332,1616 332,1624 V 1708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 559,1596 V 1624 Q 559,1632 551,1632 H 506 Q 498,1632 498,1640 V 1708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 336,1768 V 1780 Q 336,1788 344,1788 H 438 Q 446,1788 446,1796 V 1832" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 471,740 V 768 Q 471,776 479,776 H 650 a 6,6 0 0,1 12,0 H 680 Q 688,776 688,784 V 1640 Q 688,1648 680,1648 H 550 Q 542,1648 542,1656 V 1708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 475,1152 V 1180 Q 475,1188 483,1188 H 650 a 6,6 0 0,1 12,0 H 666 a 6,6 0 0,1 12,0 H 696 Q 704,1188 704,1196 V 1656 Q 704,1664 696,1664 H 594 Q 586,1664 586,1672 V 1708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#34-content-moderation-3-3-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 451,468 V 485 Q 451,488 448,488 H 447 Q 444,488 444,491 V 532"/>
        <rect class="dd-mask" x="664" y="1022" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="698" y="1031" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OVERTURNED</text>
        <rect class="dd-mask" x="452" y="648" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="476" y="657" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPHELD</text>
        <rect class="dd-mask" x="452" y="784" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="464" y="793" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="680" y="1236" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="714" y="1245" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OVERTURNED</text>
        <rect class="dd-mask" x="452" y="1060" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="476" y="1069" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPHELD</text>
        <rect class="dd-mask" x="452" y="1196" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="464" y="1205" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="330" y="1453" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="364" y="1462" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OVERTURNED</text>
        <rect class="dd-mask" x="474" y="1469" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="498" y="1478" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPHELD</text>
        <rect class="dd-mask" x="406" y="1597" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="422" y="1606" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="506" y="1664" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="518" y="1673" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="696" y="1206" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="712" y="1215" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="712" y="1420" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="728" y="1429" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Content removed, Author files appeal">
          <rect class="dd-mask" x="372" y="48" width="144" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="48" width="144" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="444" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content removed</text>
          <rect class="dd-mask" x="356" y="168" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="356" y="168" width="176" height="56" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="444" y="200" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Author files appeal</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Create appeal: tier=1, Different reviewer">
          <rect class="dd-mask" x="352" y="288" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="288" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="446" y="320" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create appeal: tier=1</text>
          <rect class="dd-mask" x="360" y="408" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="408" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="444" y="434" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Different reviewer</text>
          <text class="dd-txt-muted" x="444" y="452" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">assigned</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Tier 1 decision, Author accepts?">
          <rect class="dd-mask" x="368" y="532" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="532" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="538" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="547" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="444" y="575" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 1 decision</text>
          <rect class="dd-mask" x="368" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="368" y="676" width="152" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="376" y="682" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="691" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="444" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Author accepts?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Escalate to tier=2">
          <rect class="dd-mask" x="360" y="820" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="820" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="444" y="846" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Escalate to tier=2</text>
          <text class="dd-txt-muted" x="444" y="864" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Senior reviewer</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Tier 2 decision, Author accepts?">
          <rect class="dd-mask" x="368" y="944" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="944" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="950" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="396" y="959" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="444" y="987" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 2 decision</text>
          <rect class="dd-mask" x="368" y="1088" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="368" y="1088" width="152" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="376" y="1094" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="1103" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="444" y="1131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Author accepts?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Escalate to tier=3, Tier 3 decision">
          <rect class="dd-mask" x="360" y="1232" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="360" y="1232" width="168" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="444" y="1258" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Escalate to tier=3</text>
          <text class="dd-txt-muted" x="444" y="1276" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Policy specialist</text>
          <rect class="dd-mask" x="368" y="1356" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1356" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="1362" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="396" y="1371" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="444" y="1399" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 3 decision</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Restore content, Novel edge case?, Policy committee">
          <rect class="dd-mask" x="276" y="1532" width="144" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="276" y="1532" width="144" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="348" y="1558" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restore content</text>
          <text class="dd-txt-muted" x="348" y="1576" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=published</text>
          <rect class="dd-mask" x="460" y="1532" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="460" y="1532" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="468" y="1538" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="488" y="1547" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="536" y="1575" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Novel edge case?</text>
          <rect class="dd-mask" x="256" y="1708" width="152" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="256" y="1708" width="152" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="332" y="1734" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Policy committee</text>
          <text class="dd-txt-muted" x="332" y="1752" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">panel review</text>
          <rect class="dd-mask" x="448" y="1708" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="1708" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="542" y="1740" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Final: removal stands</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Decision sets precedent">
          <rect class="dd-mask" x="344" y="1832" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="1832" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="446" y="1864" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Decision sets precedent</text>
        </g>
        <line class="dd-rule" x1="40" y1="1920" x2="920" y2="1920" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1936" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1948" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1948" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="285" y="1948" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="405" y="1948" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="1956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

- **Why separate moderation_jobs from content?** A single piece of content may be moderated multiple times (initial review, re-review after report, appeal review). Separating decisions from content preserves the full audit trail.

- **Why perceptual hashing (content_hashes)?** Exact hash matching is trivially defeated by changing one pixel. Perceptual hashes (PhotoDNA, pHash) are resistant to cropping, resizing, and color changes. This is critical for CSAM detection where legal obligations require matching.

- **Why reporter quality_score?** Without it, bad actors can weaponize the reporting system to suppress legitimate content. Quality scoring ensures that consistently accurate reporters have more influence on prioritization.

- **Why multi-tier appeals?** Single-tier appeals create a bottleneck and bias risk. Multi-tier review with different reviewers at each tier provides fairness and catches errors. The policy_committee tier handles genuinely novel cases that set precedent.

- **Why geo_country and device_fingerprint on content?** Moderation policies vary by jurisdiction (e.g., Germany's NetzDG requires 24-hour removal of certain content). Device fingerprint catches ban-evading users who create new accounts on the same device.

- **Why versioned policies?** Content moderation policies change frequently. Versioning ensures auditability, enables rollback if a new policy has unintended consequences, and supports A/B testing of policy changes.
