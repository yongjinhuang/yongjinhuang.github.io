# Data Model: E-Learning Platform (Coursera/Udemy)

An e-learning platform must support course creation with structured content (videos, articles, quizzes, coding exercises), student enrollment and progress tracking, video delivery with adaptive bitrate streaming, and certificate generation upon completion. The data model separates the content hierarchy (course → section → lesson) from the student experience (enrollment → lesson_progress → quiz_attempts → certificate) so that course structure can evolve independently from student progress records.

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
      max-width: 1548px;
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
    svg { display: block; width: 100%; min-width: 1548px; }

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
      <svg viewBox="0 0 1548 1528" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-0-0-title 43-elearning-platform-0-0-desc">
        <title id="43-elearning-platform-0-0-title">High-Level Architecture</title>
        <desc id="43-elearning-platform-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Student / Learner, Instructor, Course Management Service, Enrollment Service and 12 related components.</desc>
        <defs>
          <pattern id="43-elearning-platform-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 505,140 V 168 Q 505,176 513,176 H 1128 Q 1136,176 1136,184 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 1140,436 V 468 Q 1140,476 1148,476 H 1256 Q 1264,476 1264,484 V 748 Q 1264,756 1256,756 H 924 Q 916,756 916,764 V 968" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-elearning-platform-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 551,140 V 184 Q 551,192 559,192 H 1130 a 6,6 0 0,1 12,0 H 1272 Q 1280,192 1280,200 V 484 Q 1280,492 1272,492 H 1270 a 6,6 0 0,0 -12,0 H 676 Q 668,492 668,500 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 691,720 V 764 Q 691,772 699,772 H 910 a 6,6 0 0,1 12,0 H 1288 Q 1296,772 1296,780 V 1252 Q 1296,1260 1288,1260 H 656 Q 648,1260 648,1268 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 645,720 V 780 Q 645,788 653,788 H 742 Q 750,788 750,796 V 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 754,1044 V 1080 Q 754,1088 746,1088 H 680 Q 672,1088 672,1096 V 1156" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 664,1224 V 1268 Q 664,1276 656,1276 H 654 a 6,6 0 0,0 -12,0 H 623 Q 615,1276 615,1284 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 305,140 V 200 Q 305,208 313,208 H 368 Q 376,208 376,216 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 350,436 V 500 Q 350,508 358,508 H 662 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1304 Q 1312,508 1312,516 V 796 Q 1312,804 1304,804 H 1302 a 6,6 0 0,0 -12,0 H 922 a 6,6 0 0,0 -12,0 H 756 a 6,6 0 0,0 -12,0 H 316 Q 308,804 308,812 V 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 402,436 V 516 Q 402,524 410,524 H 662 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1320 Q 1328,524 1328,532 V 812 Q 1328,820 1320,820 H 1302 a 6,6 0 0,0 -12,0 H 955 Q 947,820 947,828 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 276,140 V 216 Q 276,224 268,224 H 172 Q 164,224 164,232 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 168,440 V 532 Q 168,540 176,540 H 662 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1306 a 6,6 0 0,1 12,0 H 1336 Q 1344,540 1344,548 V 1284 Q 1344,1292 1336,1292 H 688 Q 680,1292 680,1300 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 335,140 V 232 Q 335,240 343,240 H 370 a 6,6 0 0,1 12,0 H 612 Q 620,240 620,248 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 624,436 V 548 Q 624,556 632,556 H 662 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1306 a 6,6 0 0,1 12,0 H 1322 a 6,6 0 0,1 12,0 H 1352 Q 1360,556 1360,564 V 828 Q 1360,836 1352,836 H 1350 a 6,6 0 0,0 -12,0 H 1302 a 6,6 0 0,0 -12,0 H 985 Q 977,836 977,844 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 364,140 V 248 Q 364,256 372,256 H 370 a 6,6 0 0,1 12,0 H 614 a 6,6 0 0,1 12,0 H 870 Q 878,256 878,264 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 847,436 V 564 Q 847,572 855,572 H 1258 a 6,6 0 0,1 12,0 H 1306 a 6,6 0 0,1 12,0 H 1322 a 6,6 0 0,1 12,0 H 1338 a 6,6 0 0,1 12,0 H 1368 Q 1376,572 1376,580 V 844 Q 1376,852 1368,852 H 1350 a 6,6 0 0,0 -12,0 H 1302 a 6,6 0 0,0 -12,0 H 983 a 6,6 0 0,0 -12,0 H 953 a 6,6 0 0,0 -12,0 H 922 a 6,6 0 0,0 -12,0 H 756 a 6,6 0 0,0 -12,0 H 534 Q 526,852 526,860 V 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 909,436 V 580 Q 909,588 917,588 H 1258 a 6,6 0 0,1 12,0 H 1306 a 6,6 0 0,1 12,0 H 1322 a 6,6 0 0,1 12,0 H 1338 a 6,6 0 0,1 12,0 H 1354 a 6,6 0 0,1 12,0 H 1384 Q 1392,588 1392,596 V 860 Q 1392,868 1384,868 H 1350 a 6,6 0 0,0 -12,0 H 1302 a 6,6 0 0,0 -12,0 H 1015 Q 1007,868 1007,876 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 989,140 V 264 Q 989,272 997,272 H 1130 a 6,6 0 0,1 12,0 H 1274 a 6,6 0 0,1 12,0 H 1400 Q 1408,272 1408,280 V 1300 Q 1408,1308 1400,1308 H 721 Q 713,1308 713,1316 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1043,140 V 280 Q 1043,288 1051,288 H 1130 a 6,6 0 0,1 12,0 H 1274 a 6,6 0 0,1 12,0 H 1416 Q 1424,288 1424,296 V 876 Q 1424,884 1416,884 H 1414 a 6,6 0 0,0 -12,0 H 1350 a 6,6 0 0,0 -12,0 H 1302 a 6,6 0 0,0 -12,0 H 1045 Q 1037,884 1037,892 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 762,140 V 296 Q 762,304 770,304 H 872 a 6,6 0 0,1 12,0 H 1130 a 6,6 0 0,1 12,0 H 1274 a 6,6 0 0,1 12,0 H 1402 a 6,6 0 0,1 12,0 H 1432 Q 1440,304 1440,312 V 892 Q 1440,900 1432,900 H 1414 a 6,6 0 0,0 -12,0 H 1350 a 6,6 0 0,0 -12,0 H 1302 a 6,6 0 0,0 -12,0 H 1076 Q 1068,900 1068,908 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-elearning-platform-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 1140,436 V 468 Q 1140,476 1148,476 H 1256 Q 1264,476 1264,484 V 748 Q 1264,756 1256,756 H 924 Q 916,756 916,764 V 968"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Student / Learner, Instructor, Certificate Service">
          <rect class="dd-mask" x="240" y="76" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="76" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="248" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="262" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="320" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Student / Learner</text>
          <rect class="dd-mask" x="452" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="452" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="460" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="474" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="528" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Instructor</text>
          <rect class="dd-mask" x="920" y="76" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="920" y="76" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="928" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="942" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1008" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Certificate Service</text>
          <rect class="dd-mask" x="656" y="76" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="76" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="762" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Public Verification Page</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Course Management Service, Enrollment Service, Progress Tracking Servic">
          <rect class="dd-mask" x="1028" y="372" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1028" y="372" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1036" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1050" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1136" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Course Management Service</text>
          <rect class="dd-mask" x="292" y="372" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="372" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="376" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Enrollment Service</text>
          <rect class="dd-mask" x="512" y="372" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="372" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="520" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Progress Tracking Service</text>
          <rect class="dd-mask" x="780" y="372" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="372" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="878" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quiz &amp; Grading Service</text>
          <rect class="dd-mask" x="88" y="372" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="88" y="372" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="96" y="378" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="114" y="387" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="164" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN</text>
          <text class="dd-txt-muted" x="164" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HLS Streaming</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Upload Service">
          <rect class="dd-mask" x="592" y="656" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="656" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="600" y="662" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="614" y="671" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="668" y="699" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Upload Service</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Transcoder, PostgreSQL, Payment Gateway">
          <rect class="dd-mask" x="672" y="976" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="672" y="976" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="680" y="982" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="694" y="991" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="750" y="1013" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transcoder</text>
          <text class="dd-txt-muted" x="750" y="1031" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">FFmpeg / MediaConvert</text>
          <rect class="dd-mask" x="880" y="968" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="880" y="968" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="888" y="974" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="902" y="983" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="992" y="1007" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="992" y="1025" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">courses, enrollments, · progress,</text>
          <text class="dd-txt-muted" x="992" y="1038" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">quizzes</text>
          <text class="dd-wm-accent" x="1096" y="1046" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="228" y="976" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="228" y="976" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="236" y="982" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="252" y="991" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="304" y="1019" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Gateway</text>
          <rect class="dd-mask" x="432" y="976" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="432" y="976" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="440" y="982" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="454" y="991" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="526" y="1019" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sandboxed Code Runner</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: DRM Encryption">
          <rect class="dd-mask" x="592" y="1156" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="1156" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="600" y="1162" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="614" y="1171" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="668" y="1193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DRM Encryption</text>
          <text class="dd-txt-muted" x="668" y="1211" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Widevine / FairPlay</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: S3 / Object Storage">
          <rect class="dd-mask" x="576" y="1376" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="576" y="1376" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="584" y="1382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="602" y="1391" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="664" y="1413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3 / Object Storage</text>
          <text class="dd-txt-muted" x="664" y="1431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">videos, certificates</text>
        </g>
        <line class="dd-rule" x1="40" y1="1476" x2="1508" y2="1476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1492" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1504" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="155" y="1504" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="275" y="1504" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="395" y="1504" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

| Table               | Purpose                                         | Why It Exists                                                                                                     |
| ------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **instructors**     | Course creator profiles                         | Separates instructor identity from user account; supports verified status, payout tracking, and aggregate metrics |
| **courses**         | Top-level learning product                      | The primary entity students browse and purchase; contains metadata, pricing, and aggregate statistics             |
| **sections**        | Logical groupings within a course               | Organizes lessons into chapters/modules; provides structure and ordering                                          |
| **lessons**         | Individual learning units                       | The atomic content unit; each lesson is one video, article, quiz, or exercise                                     |
| **video_assets**    | Video file metadata and streaming configuration | Manages transcoding, DRM, adaptive bitrate manifests, and subtitles separately from lesson metadata               |
| **enrollments**     | Student-course relationships                    | Tracks each student's lifecycle in a course: purchase, progress, completion, and access expiration                |
| **lesson_progress** | Per-lesson progress for each student            | Granular tracking of video position, time spent, and completion status per lesson per student                     |
| **quizzes**         | Quiz configuration                              | Defines quiz parameters (passing score, attempts, time limit) separately from questions                           |
| **quiz_questions**  | Individual questions within a quiz              | Supports multiple question types with type-specific data (MCQ options, code test cases)                           |
| **quiz_attempts**   | Student quiz submission records                 | Records each attempt with answers, score, and time spent; supports multiple attempts                              |
| **certificates**    | Completion certificates                         | Generated when a student completes all course requirements; includes a unique verification code                   |

---

## Detailed Field Descriptions

### instructors

| Field             | Type                 | Description                                                                                              |
| ----------------- | -------------------- | -------------------------------------------------------------------------------------------------------- |
| instructor_id     | PK, UUID             | Unique instructor identifier                                                                             |
| user_id           | FK → users           | Links to the user account; an instructor is a role, not a separate user                                  |
| display_name      | VARCHAR              | Public-facing name shown on course pages                                                                 |
| bio               | TEXT                 | Instructor biography and credentials                                                                     |
| expertise         | ARRAY                | Areas of expertise (e.g., "machine_learning", "web_development"); used for discovery and recommendations |
| is_verified       | BOOLEAN              | Whether the instructor's credentials have been verified by the platform                                  |
| payout_account_id | FK → payout_accounts | Where revenue share payments are sent                                                                    |
| total_students    | INT                  | Aggregate count of enrolled students across all courses; denormalized for display                        |
| avg_rating        | DECIMAL(3,2)         | Average rating across all courses; denormalized for sorting and filtering                                |

### courses

| Field          | Type             | Description                                                                          |
| -------------- | ---------------- | ------------------------------------------------------------------------------------ |
| course_id      | PK, UUID         | Unique course identifier                                                             |
| instructor_id  | FK → instructors | Who created and teaches this course                                                  |
| title          | VARCHAR          | Course title shown in search and catalog                                             |
| description    | TEXT             | Full course description with learning outcomes                                       |
| category_id    | FK → categories  | Course category for browsing and filtering (e.g., "Data Science", "Web Development") |
| level          | ENUM             | beginner, intermediate, advanced; helps students find appropriate courses            |
| price_cents    | INT              | Course price in smallest currency unit; 0 for free courses                           |
| currency       | VARCHAR(3)       | ISO 4217 currency code                                                               |
| duration_hours | DECIMAL          | Total course duration; calculated from sum of lesson durations                       |
| total_lessons  | INT              | Denormalized lesson count for display                                                |
| total_enrolled | INT              | Denormalized enrollment count; social proof for prospective students                 |
| avg_rating     | DECIMAL(3,2)     | Average student rating; denormalized for sorting                                     |
| status         | ENUM             | draft (being created), published (live), archived (no longer accepting enrollments)  |

### sections

| Field        | Type         | Description                                                       |
| ------------ | ------------ | ----------------------------------------------------------------- |
| section_id   | PK, UUID     | Unique section identifier                                         |
| course_id    | FK → courses | Which course this section belongs to                              |
| title        | VARCHAR      | Section title (e.g., "Module 1: Introduction to Python")          |
| position     | INT          | Display order within the course; enables drag-and-drop reordering |
| lesson_count | INT          | Denormalized count of lessons in this section                     |

### lessons

| Field        | Type          | Description                                                                                                       |
| ------------ | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| lesson_id    | PK, UUID      | Unique lesson identifier                                                                                          |
| section_id   | FK → sections | Which section this lesson belongs to                                                                              |
| title        | VARCHAR       | Lesson title                                                                                                      |
| lesson_type  | ENUM          | video, article, quiz, coding_exercise, assignment; determines the rendering component and progress tracking logic |
| position     | INT           | Display order within the section                                                                                  |
| duration_sec | INT           | Estimated or actual duration in seconds; used for course total calculation                                        |
| is_preview   | BOOLEAN       | If true, this lesson is accessible without enrollment; used for course marketing                                  |

### video_assets

| Field           | Type         | Description                                                                                         |
| --------------- | ------------ | --------------------------------------------------------------------------------------------------- |
| video_id        | PK, UUID     | Unique video asset identifier                                                                       |
| lesson_id       | FK → lessons | Which lesson this video belongs to; 1:1 relationship                                                |
| storage_key     | VARCHAR      | S3 object key for the original uploaded video; used for re-transcoding if needed                    |
| manifest_url    | VARCHAR      | HLS manifest URL (.m3u8) for adaptive bitrate streaming                                             |
| renditions_json | JSONB        | Available quality levels: `{"360p": {"url": "...", "bitrate": 800}, "720p": {...}, "1080p": {...}}` |
| drm_key_id      | VARCHAR      | DRM encryption key reference (Widevine/FairPlay); prevents unauthorized downloads                   |
| subtitles_json  | JSONB        | Available subtitle tracks: `{"en": "url", "zh": "url", "es": "url"}`                                |
| duration_sec    | INT          | Exact video duration from transcoding; may differ slightly from lesson.duration_sec                 |
| thumbnail_url   | VARCHAR      | Auto-generated or custom thumbnail for video preview                                                |

### enrollments

| Field             | Type          | Description                                                                                            |
| ----------------- | ------------- | ------------------------------------------------------------------------------------------------------ |
| enrollment_id     | PK, UUID      | Unique enrollment identifier                                                                           |
| course_id         | FK → courses  | Which course the student enrolled in                                                                   |
| user_id           | FK → users    | Which student enrolled                                                                                 |
| status            | ENUM          | active (learning), completed (finished all lessons), refunded (money returned), expired (access ended) |
| payment_id        | FK → payments | Reference to the purchase transaction; null for free courses                                           |
| progress_percent  | DECIMAL(5,2)  | Calculated as (completed_lessons / total_lessons) \* 100; denormalized for dashboard display           |
| enrolled_at       | TIMESTAMP     | When the student enrolled; used for refund window calculation                                          |
| completed_at      | TIMESTAMP     | When progress_percent reached 100%; null until completed                                               |
| access_expires_at | TIMESTAMP     | When access to course materials expires; null for lifetime access                                      |

### lesson_progress

| Field              | Type             | Description                                                           |
| ------------------ | ---------------- | --------------------------------------------------------------------- |
| enrollment_id      | FK, composite PK | Which enrollment this progress belongs to                             |
| lesson_id          | FK, composite PK | Which lesson this progress tracks                                     |
| status             | ENUM             | not_started, in_progress, completed; drives the progress bar UI       |
| video_position_sec | INT              | Last watched position in the video; enables resume-where-you-left-off |
| time_spent_sec     | INT              | Total time spent on this lesson; used for learning analytics          |
| playback_speed     | DECIMAL(3,2)     | Last used playback speed (0.5x to 2.0x); restored on resume           |
| completed_at       | TIMESTAMP        | When the student completed this lesson; null until completed          |

### quizzes

| Field          | Type         | Description                                                                                    |
| -------------- | ------------ | ---------------------------------------------------------------------------------------------- |
| quiz_id        | PK, UUID     | Unique quiz identifier                                                                         |
| lesson_id      | FK → lessons | Which lesson contains this quiz; 1:1 with quiz-type lessons                                    |
| quiz_type      | ENUM         | mcq (multiple choice), short_answer, code (coding challenge), essay; determines grading method |
| passing_score  | INT          | Minimum percentage to pass (e.g., 70); below this the attempt is marked failed                 |
| max_attempts   | INT          | How many times the student can retake; null for unlimited                                      |
| time_limit_min | INT          | Time limit in minutes; null for untimed quizzes                                                |

### quiz_questions

| Field           | Type         | Description                                                                            |
| --------------- | ------------ | -------------------------------------------------------------------------------------- |
| question_id     | PK, UUID     | Unique question identifier                                                             |
| quiz_id         | FK → quizzes | Which quiz this question belongs to                                                    |
| question_text   | TEXT         | The question prompt; supports markdown for formatting                                  |
| question_type   | ENUM         | single_choice, multi_choice, short_answer, code, essay; determines the answer UI       |
| options_json    | JSONB        | For choice questions: `[{"label": "A", "text": "...", "is_correct": true}, ...]`       |
| correct_answer  | TEXT         | For short_answer: the expected answer; null for MCQ (stored in options_json)           |
| test_cases_json | JSONB        | For code questions: `[{"input": "...", "expected_output": "...", "is_hidden": false}]` |
| explanation     | TEXT         | Shown after the student answers; explains why the correct answer is correct            |
| position        | INT          | Display order within the quiz                                                          |

### quiz_attempts

| Field          | Type             | Description                                                                 |
| -------------- | ---------------- | --------------------------------------------------------------------------- |
| attempt_id     | PK, UUID         | Unique attempt identifier                                                   |
| quiz_id        | FK → quizzes     | Which quiz was attempted                                                    |
| enrollment_id  | FK → enrollments | Which enrollment (student+course) this attempt belongs to                   |
| answers_json   | JSONB            | Student's submitted answers: `{"question_id": "selected_option/text/code"}` |
| score          | INT              | Percentage score achieved (0-100)                                           |
| passed         | BOOLEAN          | Whether score >= passing_score; determines if the lesson is marked complete |
| time_spent_sec | INT              | How long the student spent on this attempt                                  |
| submitted_at   | TIMESTAMP        | When the attempt was submitted                                              |

### certificates

| Field             | Type             | Description                                                                |
| ----------------- | ---------------- | -------------------------------------------------------------------------- |
| certificate_id    | PK, UUID         | Unique certificate identifier                                              |
| enrollment_id     | FK → enrollments | Which enrollment earned this certificate                                   |
| course_id         | FK → courses     | Denormalized for quick lookup; avoids joining through enrollment           |
| user_id           | FK → users       | Denormalized for the certificate display page                              |
| verification_code | VARCHAR, UNIQUE  | Short alphanumeric code (e.g., "CERT-A7B3X9") for third-party verification |
| issued_at         | TIMESTAMP        | When the certificate was generated                                         |
| certificate_url   | VARCHAR          | URL to the rendered certificate PDF/image (stored in S3)                   |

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
      <svg viewBox="0 0 960 2036" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-elearning-platform-1-1-title 43-elearning-platform-1-1-desc">
        <title id="43-elearning-platform-1-1-title">ER Diagram</title>
        <desc id="43-elearning-platform-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across instructors, courses, sections, enrollments and 7 related components.</desc>
        <defs>
          <pattern id="43-elearning-platform-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-elearning-platform-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-elearning-platform-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-elearning-platform-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-elearning-platform-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-elearning-platform-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 452,252 V 272 H 456 V 316" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 422,520 V 532 Q 422,540 414,540 H 344 Q 336,540 336,548 V 628" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 482,520 V 548 Q 482,556 490,556 H 560 Q 568,556 568,564 V 600" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 340,776 V 816 Q 340,824 332,824 H 228 Q 220,824 220,832 V 924" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 190,1108 V 1132 Q 190,1140 198,1140 H 792 Q 800,1140 800,1148 V 1412 Q 800,1420 792,1420 H 340 Q 332,1420 332,1428 V 1480" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 250,1108 V 1148 Q 250,1156 258,1156 H 808 Q 816,1156 816,1164 V 1428 Q 816,1436 808,1436 H 580 Q 572,1436 572,1444 V 1496" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 564,1664 V 1696 Q 564,1704 556,1704 H 456 Q 448,1704 448,1712 V 1748" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 531,804 V 832 Q 531,840 523,840 H 468 Q 460,840 460,848 V 924" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 576,804 V 848 Q 576,856 584,856 H 676 Q 684,856 684,864 V 916" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 621,804 V 864 Q 621,872 629,872 H 678 a 6,6 0 0,1 12,0 H 824 Q 832,872 832,880 V 1164 Q 832,1172 824,1172 H 822 a 6,6 0 0,0 -12,0 H 806 a 6,6 0 0,0 -12,0 H 472 Q 464,1172 464,1180 V 1216" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#43-elearning-platform-1-1-arrow)"/>
        <rect class="dd-mask" x="464" y="288" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="496" y="297" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="344" y="578" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="376" y="587" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="493" y="537" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="525" y="546" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="248" y="805" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="280" y="814" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="445" y="1121" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="495" y="1130" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE VIDEO PER…</text>
        <rect class="dd-mask" x="485" y="1137" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="533" y="1146" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE QUIZ PER…</text>
        <rect class="dd-mask" x="474" y="1685" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="506" y="1694" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="468" y="876" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="518" y="885" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PER LESSO…</text>
        <rect class="dd-mask" x="598" y="837" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="630" y="846" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="598" y="1153" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="648" y="1162" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE CERTIFICA…</text>
        <rect class="dd-mask" x="356" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="48" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="92" x2="548" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">instructors</text>
        <text class="dd-txt-ink" x="368" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID instructor_id PK</text>
        <text class="dd-txt-ink" x="368" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="368" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR display_name</text>
        <text class="dd-txt-ink" x="368" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT bio</text>
        <text class="dd-txt-ink" x="368" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY expertise</text>
        <text class="dd-txt-ink" x="368" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_verified</text>
        <text class="dd-txt-ink" x="368" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID payout_account_id FK</text>
        <text class="dd-txt-ink" x="368" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="356" y="316" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="316" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="360" x2="548" y2="360" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="331" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">courses</text>
        <text class="dd-txt-ink" x="368" y="376" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID course_id PK</text>
        <text class="dd-txt-ink" x="368" y="394" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID instructor_id FK</text>
        <text class="dd-txt-ink" x="368" y="412" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR title</text>
        <text class="dd-txt-ink" x="368" y="430" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="368" y="448" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID category_id FK</text>
        <text class="dd-txt-ink" x="368" y="466" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM level</text>
        <text class="dd-txt-ink" x="368" y="484" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT price_cents</text>
        <text class="dd-txt-ink" x="368" y="502" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="240" y="628" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="240" y="628" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="240" y1="672" x2="432" y2="672" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="252" y="643" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="252" y="662" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">sections</text>
        <text class="dd-txt-ink" x="252" y="688" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID section_id PK</text>
        <text class="dd-txt-ink" x="252" y="706" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID course_id FK</text>
        <text class="dd-txt-ink" x="252" y="724" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR title</text>
        <text class="dd-txt-ink" x="252" y="742" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT position</text>
        <text class="dd-txt-ink" x="252" y="760" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT lesson_count</text>
        <rect class="dd-mask" x="472" y="600" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="472" y="600" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="472" y1="644" x2="664" y2="644" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="484" y="615" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="484" y="634" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">enrollments</text>
        <text class="dd-txt-ink" x="484" y="660" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID enrollment_id PK</text>
        <text class="dd-txt-ink" x="484" y="678" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID course_id FK</text>
        <text class="dd-txt-ink" x="484" y="696" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="484" y="714" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="484" y="732" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID payment_id FK</text>
        <text class="dd-txt-ink" x="484" y="750" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL progress_percent</text>
        <text class="dd-txt-ink" x="484" y="768" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP enrolled_at</text>
        <text class="dd-txt-ink" x="484" y="786" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="124" y="924" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="124" y="924" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="124" y1="968" x2="316" y2="968" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="136" y="939" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="136" y="958" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">lessons</text>
        <text class="dd-txt-ink" x="136" y="984" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID lesson_id PK</text>
        <text class="dd-txt-ink" x="136" y="1002" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID section_id FK</text>
        <text class="dd-txt-ink" x="136" y="1020" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR title</text>
        <text class="dd-txt-ink" x="136" y="1038" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM lesson_type</text>
        <text class="dd-txt-ink" x="136" y="1056" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT position</text>
        <text class="dd-txt-ink" x="136" y="1074" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT duration_sec</text>
        <text class="dd-txt-ink" x="136" y="1092" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_preview</text>
        <rect class="dd-mask" x="240" y="1480" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="240" y="1480" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="240" y1="1524" x2="432" y2="1524" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="252" y="1495" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="252" y="1514" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">video_assets</text>
        <text class="dd-txt-ink" x="252" y="1540" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID video_id PK</text>
        <text class="dd-txt-ink" x="252" y="1558" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID lesson_id FK</text>
        <text class="dd-txt-ink" x="252" y="1576" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR storage_key</text>
        <text class="dd-txt-ink" x="252" y="1594" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR manifest_url</text>
        <text class="dd-txt-ink" x="252" y="1612" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB renditions_json</text>
        <text class="dd-txt-ink" x="252" y="1630" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR drm_key_id</text>
        <text class="dd-txt-ink" x="252" y="1648" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB subtitles_json</text>
        <text class="dd-txt-ink" x="252" y="1666" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="472" y="1496" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="472" y="1496" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="472" y1="1540" x2="664" y2="1540" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="484" y="1511" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="484" y="1530" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">quizzes</text>
        <text class="dd-txt-ink" x="484" y="1556" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID quiz_id PK</text>
        <text class="dd-txt-ink" x="484" y="1574" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID lesson_id FK</text>
        <text class="dd-txt-ink" x="484" y="1592" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM quiz_type</text>
        <text class="dd-txt-ink" x="484" y="1610" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT passing_score</text>
        <text class="dd-txt-ink" x="484" y="1628" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT max_attempts</text>
        <text class="dd-txt-ink" x="484" y="1646" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT time_limit_min</text>
        <rect class="dd-mask" x="356" y="1748" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="1748" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="1792" x2="548" y2="1792" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="1763" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="1782" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">quiz_questions</text>
        <text class="dd-txt-ink" x="368" y="1808" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID question_id PK</text>
        <text class="dd-txt-ink" x="368" y="1826" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID quiz_id FK</text>
        <text class="dd-txt-ink" x="368" y="1844" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT question_text</text>
        <text class="dd-txt-ink" x="368" y="1862" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM question_type</text>
        <text class="dd-txt-ink" x="368" y="1880" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB options_json</text>
        <text class="dd-txt-ink" x="368" y="1898" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT correct_answer</text>
        <text class="dd-txt-ink" x="368" y="1916" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB test_cases_json</text>
        <text class="dd-txt-ink" x="368" y="1934" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="356" y="924" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="924" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="968" x2="548" y2="968" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="939" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="958" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">lesson_progress</text>
        <text class="dd-txt-ink" x="368" y="984" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID enrollment_id PK, FK</text>
        <text class="dd-txt-ink" x="368" y="1002" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID lesson_id PK, FK</text>
        <text class="dd-txt-ink" x="368" y="1020" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="368" y="1038" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT video_position_sec</text>
        <text class="dd-txt-ink" x="368" y="1056" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT time_spent_sec</text>
        <text class="dd-txt-ink" x="368" y="1074" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL playback_speed</text>
        <text class="dd-txt-ink" x="368" y="1092" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP completed_at</text>
        <rect class="dd-mask" x="588" y="916" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="588" y="916" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="588" y1="960" x2="780" y2="960" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="600" y="931" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="600" y="950" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">quiz_attempts</text>
        <text class="dd-txt-ink" x="600" y="976" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID attempt_id PK</text>
        <text class="dd-txt-ink" x="600" y="994" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID quiz_id FK</text>
        <text class="dd-txt-ink" x="600" y="1012" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID enrollment_id FK</text>
        <text class="dd-txt-ink" x="600" y="1030" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB answers_json</text>
        <text class="dd-txt-ink" x="600" y="1048" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT score</text>
        <text class="dd-txt-ink" x="600" y="1066" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN passed</text>
        <text class="dd-txt-ink" x="600" y="1084" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT time_spent_sec</text>
        <text class="dd-txt-ink" x="600" y="1102" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="356" y="1216" width="196" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="1216" width="196" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="1260" x2="552" y2="1260" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="1231" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="1250" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">certificates</text>
        <text class="dd-txt-ink" x="368" y="1276" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID certificate_id PK</text>
        <text class="dd-txt-ink" x="368" y="1294" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID enrollment_id FK</text>
        <text class="dd-txt-ink" x="368" y="1312" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID course_id FK</text>
        <text class="dd-txt-ink" x="368" y="1330" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="368" y="1348" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR verification_code UK</text>
        <text class="dd-txt-ink" x="368" y="1366" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP issued_at</text>
        <text class="dd-txt-ink" x="368" y="1384" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR certificate_url</text>
        <line class="dd-rule" x1="40" y1="1984" x2="920" y2="1984" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2000" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="2010" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2018" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="2010" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="2018" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **Course Creation**: An instructor creates a `courses` record with status = `draft`. They add `sections` to organize the curriculum, then add `lessons` within each section. The `position` field on both sections and lessons enables drag-and-drop reordering.

2. **Video Upload & Transcoding**: When a video lesson is created, the instructor uploads a video file. The system stores the original in S3 (`storage_key`), then transcodes it into multiple renditions (360p, 720p, 1080p). An HLS manifest is generated for adaptive bitrate streaming. DRM encryption is applied. The `video_assets` record is created with all streaming metadata.

3. **Quiz Creation**: For quiz lessons, the instructor creates a `quizzes` record with passing criteria, then adds `quiz_questions`. For coding exercises, `test_cases_json` includes both visible test cases (shown to the student) and hidden test cases (for grading).

4. **Course Publishing**: When the instructor publishes the course, `courses.status` changes to `published`. The course appears in the catalog. Denormalized fields (`duration_hours`, `total_lessons`) are calculated from the sections and lessons.

5. **Student Enrollment**: A student purchases or enrolls in a course. An `enrollments` record is created with status = `active`. `lesson_progress` records are initialized for all lessons in the course with status = `not_started`. The course's `total_enrolled` counter is incremented.

6. **Video Watching**: As the student watches a video, `lesson_progress.video_position_sec` is periodically updated (every 10-30 seconds) to enable resume. `time_spent_sec` is accumulated. `playback_speed` is saved. When the student reaches a configurable threshold (e.g., 90% of the video), the lesson is marked `completed`.

7. **Quiz Taking**: The student starts a quiz attempt. A `quiz_attempts` record is created. Answers are submitted as JSON. For MCQ and short_answer, grading is automatic. For code questions, submissions are executed against `test_cases_json` in a sandboxed environment. The `score` and `passed` status are calculated.

8. **Progress Tracking**: Each time a `lesson_progress` status changes to `completed`, the `enrollments.progress_percent` is recalculated: `(completed lessons / total lessons) * 100`. This drives the progress bar on the student dashboard.

9. **Course Completion**: When `progress_percent` reaches 100% (all lessons completed, all required quizzes passed), `enrollments.status` changes to `completed` and `completed_at` is set.

10. **Certificate Generation**: Upon completion, a `certificates` record is created with a unique `verification_code`. A PDF certificate is rendered with the student's name, course title, completion date, and instructor signature. The PDF is stored in S3 and `certificate_url` is set. The verification code enables employers to verify the certificate via a public URL.

11. **Analytics**: The instructor views a dashboard showing: total enrollments, completion rates, average quiz scores per question, video drop-off points (from aggregated `video_position_sec` data), and revenue.

```html preview title="E-Learning Platform: Course Authoring & Enrollment Overview"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>E-Learning Platform: Course Authoring &amp; Enrollment Overview</title>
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
      max-width: 1160px;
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
    svg { display: block; width: 100%; min-width: 1160px; }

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
    <p class="eyebrow">Architecture · Part 1 of 2 · Course Authoring &amp; Publishing</p>
    <h1>E-Learning Platform: Course Authoring &amp; Enrollment Overview</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1160 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="elearning-course-authoring-title elearning-course-authoring-desc">
        <title id="elearning-course-authoring-title">E-Learning Platform: Course Authoring &amp; Enrollment Overview</title>
        <desc id="elearning-course-authoring-desc">Overview of course creation, multi-format lesson ingestion (video transcoding, quizzes, articles), catalog publishing, and initial student enrollment.</desc>
        <defs>
          <pattern id="elearning-course-authoring-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="elearning-course-authoring-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="elearning-course-authoring-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="elearning-course-authoring-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="elearning-course-authoring-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#elearning-course-authoring-dots)" opacity="0.55"/>
<rect x="28" y="32" width="360" height="304" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" class="dd-zone" stroke-width="1"/>
        <rect x="40" y="36" width="108" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="94" y="45" fill="#5a6580" class="dd-txt-soft" font-size="7.5" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em" text-anchor="middle">COURSE AUTHORING</text>
        <rect x="436" y="32" width="240" height="304" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" class="dd-zone" stroke-width="1"/>
        <rect x="448" y="36" width="148" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="522" y="45" fill="#5a6580" class="dd-txt-soft" font-size="7.5" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em" text-anchor="middle">LESSON CONTENT PIPELINE</text>
        <rect x="724" y="32" width="408" height="304" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" class="dd-zone" stroke-width="1"/>
        <rect x="736" y="36" width="132" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="802" y="45" fill="#5a6580" class="dd-txt-soft" font-size="7.5" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em" text-anchor="middle">CATALOG &amp; ENROLLMENT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Instructor creates draft course and adds sections">
        <line x1="196" y1="196" x2="228" y2="196" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-course-authoring-arrow)"/>
        <rect x="44" y="156" width="152" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="44" y="156" width="152" height="80" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" class="dd-box-input" stroke-width="1.3"/>
        <rect x="52" y="162" width="36" height="12" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" class="dd-tag-soft" stroke-width="0.9"/>
        <text x="70" y="171" fill="#5a6580" class="dd-txt-soft" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">DRAFT</text>
        <text x="120" y="190" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create Course</text>
        <text x="120" y="205" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = draft</text>
        <text x="120" y="218" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">instructor studio</text>
        <rect x="228" y="156" width="144" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="228" y="156" width="144" height="80" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.3"/>
        <rect x="236" y="162" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" class="dd-tag-ink" stroke-width="0.9"/>
        <text x="250" y="171" fill="#2d3142" class="dd-txt-ink" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">SVC</text>
        <text x="300" y="190" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Add Sections</text>
        <text x="300" y="205" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">order lessons</text>
        <text x="300" y="218" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">by position</text>
      </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Ingest video, quiz, and article lessons">
        <path d="M 372,176 L 396,176 Q 404,176 404,168 L 404,116 Q 404,108 412,108 L 452,108" fill="none" stroke="#bf4520" class="dd-line-accent" stroke-width="1.5" marker-end="url(#elearning-course-authoring-arrow-accent)"/>
        <line x1="372" y1="196" x2="452" y2="196" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-course-authoring-arrow)"/>
        <path d="M 372,216 L 396,216 Q 404,216 404,224 L 404,276 Q 404,284 412,284 L 452,284" fill="none" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-course-authoring-arrow)"/>
        <rect x="400" y="86" width="40" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="420" y="95" fill="#bf4520" class="dd-txt-accent" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">VIDEO</text>
        <rect x="394" y="174" width="36" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="412" y="183" fill="#4f5d75" class="dd-txt-muted" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">QUIZ</text>
        <rect x="390" y="294" width="52" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="416" y="303" fill="#4f5d75" class="dd-txt-muted" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">ARTICLE</text>
        <rect x="452" y="68" width="208" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="452" y="68" width="208" height="80" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.3"/>
        <rect x="460" y="74" width="36" height="12" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" class="dd-tag-focal" stroke-width="0.9"/>
        <text x="478" y="83" fill="#bf4520" class="dd-txt-accent" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">MEDIA</text>
        <text x="556" y="102" fill="#bf4520" class="dd-txt-accent" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Video Pipeline</text>
        <text x="556" y="117" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">S3 · 360p/720p/1080p</text>
        <text x="556" y="130" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HLS manifest + DRM</text>
        <rect x="452" y="156" width="208" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="452" y="156" width="208" height="80" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.3"/>
        <rect x="460" y="162" width="32" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" class="dd-tag-ink" stroke-width="0.9"/>
        <text x="476" y="171" fill="#2d3142" class="dd-txt-ink" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">QUIZ</text>
        <text x="556" y="190" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quiz Builder</text>
        <text x="556" y="205" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">passing_score</text>
        <text x="556" y="218" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">max_attempts</text>
        <rect x="452" y="244" width="208" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="452" y="244" width="208" height="80" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.3"/>
        <rect x="460" y="250" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" class="dd-tag-ink" stroke-width="0.9"/>
        <text x="474" y="259" fill="#2d3142" class="dd-txt-ink" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">DOC</text>
        <text x="556" y="278" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Article Editor</text>
        <text x="556" y="293" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">save markdown</text>
        <text x="556" y="306" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">direct publish</text>
      </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Publish course to catalog with denormalized totals">
        <path d="M 660,108 L 692,108 Q 700,108 700,116 L 700,168 Q 700,176 708,176 L 744,176" fill="none" stroke="#bf4520" class="dd-line-accent" stroke-width="1.5" marker-end="url(#elearning-course-authoring-arrow-accent)"/>
        <line x1="660" y1="196" x2="744" y2="196" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-course-authoring-arrow)"/>
        <path d="M 660,284 L 692,284 Q 700,284 700,276 L 700,224 Q 700,216 708,216 L 744,216" fill="none" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-course-authoring-arrow)"/>
        <rect x="744" y="156" width="172" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="744" y="156" width="172" height="80" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.3"/>
        <rect x="752" y="162" width="32" height="12" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" class="dd-tag-focal" stroke-width="0.9"/>
        <text x="768" y="171" fill="#bf4520" class="dd-txt-accent" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">LIVE</text>
        <text x="830" y="190" fill="#bf4520" class="dd-txt-accent" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publish Course</text>
        <text x="830" y="205" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = published</text>
        <text x="830" y="218" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">duration + total_lessons</text>
      </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Student enrolls and initializes lesson progress">
        <line x1="916" y1="196" x2="964" y2="196" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-course-authoring-arrow)"/>
        <rect x="916" y="174" width="48" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="940" y="183" fill="#4f5d75" class="dd-txt-muted" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">ENROLL</text>
        <rect x="964" y="156" width="152" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="964" y="156" width="152" height="80" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" class="dd-box-store" stroke-width="1.3"/>
        <rect x="972" y="162" width="24" height="12" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" class="dd-tag-muted" stroke-width="0.9"/>
        <text x="984" y="171" fill="#4f5d75" class="dd-txt-muted" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">DB</text>
        <text x="1040" y="190" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Student Enrolls</text>
        <text x="1040" y="205" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">enrollment = active</text>
        <text x="1040" y="218" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">init lesson_progress</text>
      </g>
        <line x1="28" y1="356" x2="1132" y2="356" stroke="rgba(45,49,66,0.12)" class="dd-rule" stroke-width="1"/>
        <text x="28" y="380" fill="#4f5d75" class="dd-txt-muted" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect x="104" y="370" width="14" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.2"/>
        <text x="126" y="380" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Core media / publish</text>
        <rect x="270" y="370" width="14" height="12" rx="2" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.2"/>
        <text x="292" y="380" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Authoring service</text>
        <rect x="420" y="370" width="14" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" class="dd-box-store" stroke-width="1.2"/>
        <text x="442" y="380" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Enrollment state</text>
        <rect x="562" y="370" width="14" height="12" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" class="dd-box-input" stroke-width="1.2"/>
        <text x="584" y="380" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Instructor entry</text>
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

```html preview title="E-Learning Platform: Progress Tracking & Certificate Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>E-Learning Platform: Progress Tracking &amp; Certificate Pipeline</title>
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
      max-width: 1200px;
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
    svg { display: block; width: 100%; min-width: 1200px; }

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
    <p class="eyebrow">Pipeline · Part 2 of 2 · Learning, Grading &amp; Certification</p>
    <h1>E-Learning Platform: Progress Tracking &amp; Certificate Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1200 496" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="elearning-learning-cert-title elearning-learning-cert-desc">
        <title id="elearning-learning-cert-title">E-Learning Platform: Progress Tracking &amp; Certificate Pipeline</title>
        <desc id="elearning-learning-cert-desc">Detailed student learning flow: video position tracking (90% threshold), quiz attempt grading and retries, progress recalculation to 100%, and S3 PDF certificate issuance.</desc>
        <defs>
          <pattern id="elearning-learning-cert-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="elearning-learning-cert-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="elearning-learning-cert-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="elearning-learning-cert-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="elearning-learning-cert-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#elearning-learning-cert-dots)" opacity="0.55"/>
<rect x="28" y="32" width="588" height="396" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" class="dd-zone" stroke-width="1"/>
        <rect x="40" y="36" width="156" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="118" y="45" fill="#5a6580" class="dd-txt-soft" font-size="7.5" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em" text-anchor="middle">LESSON COMPLETION TRACKS</text>
        <rect x="644" y="32" width="260" height="396" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" class="dd-zone" stroke-width="1"/>
        <rect x="656" y="36" width="136" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="724" y="45" fill="#5a6580" class="dd-txt-soft" font-size="7.5" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em" text-anchor="middle">PROGRESS &amp; COMPLETION</text>
        <rect x="928" y="32" width="244" height="396" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" class="dd-zone" stroke-width="1"/>
        <rect x="940" y="36" width="92" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="986" y="45" fill="#5a6580" class="dd-txt-soft" font-size="7.5" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em" text-anchor="middle">CERTIFICATION</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Initialize lesson progress records">
        <rect x="44" y="196" width="140" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="44" y="196" width="140" height="80" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" class="dd-box-input" stroke-width="1.3"/>
        <rect x="52" y="202" width="36" height="12" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" class="dd-tag-soft" stroke-width="0.9"/>
        <text x="70" y="211" fill="#5a6580" class="dd-txt-soft" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">START</text>
        <text x="114" y="230" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lesson Progress</text>
        <text x="114" y="245" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">all = not_started</text>
        <text x="114" y="258" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">active enrollment</text>
      </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Video watching and 90 percent completion check">
        <path d="M 184,220 L 200,220 Q 208,220 208,212 L 208,152 Q 208,144 216,144 L 232,144" fill="none" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-learning-cert-arrow)"/>
        <line x1="384" y1="144" x2="440" y2="144" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-learning-cert-arrow)"/>
        <path d="M 520,104 L 520,76 Q 520,68 512,68 L 316,68 Q 308,68 308,76 L 308,104" fill="none" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#elearning-learning-cert-arrow)"/>
        <rect x="370" y="76" width="84" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="412" y="85" fill="#4f5d75" class="dd-txt-muted" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">NO · CONTINUE</text>
        <rect x="232" y="104" width="152" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="232" y="104" width="152" height="80" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.3"/>
        <rect x="240" y="110" width="36" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" class="dd-tag-ink" stroke-width="0.9"/>
        <text x="258" y="119" fill="#2d3142" class="dd-txt-ink" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">VIDEO</text>
        <text x="308" y="138" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Watch Video</text>
        <text x="308" y="153" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">video_position_sec</text>
        <text x="308" y="166" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">save every 10–30s</text>
        <rect x="440" y="104" width="160" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="440" y="104" width="160" height="80" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.3"/>
        <rect x="448" y="110" width="36" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" class="dd-tag-ink" stroke-width="0.9"/>
        <text x="466" y="119" fill="#2d3142" class="dd-txt-ink" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">CHECK</text>
        <text x="520" y="138" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Watched &gt;= 90%?</text>
        <text x="520" y="153" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">completion rule</text>
        <text x="520" y="166" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">configurable threshold</text>
      </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Quiz grading, retries, and failure state">
        <path d="M 184,252 L 200,252 Q 208,252 208,260 L 208,288 Q 208,296 216,296 L 232,296" fill="none" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-learning-cert-arrow)"/>
        <line x1="384" y1="296" x2="440" y2="296" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-learning-cert-arrow)"/>
        <path d="M 456,336 L 456,376 Q 456,384 448,384 L 316,384 Q 308,384 308,376 L 308,336" fill="none" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#elearning-learning-cert-arrow)"/>
        <line x1="552" y1="336" x2="552" y2="360" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#elearning-learning-cert-arrow)"/>
        <rect x="330" y="392" width="100" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="380" y="401" fill="#4f5d75" class="dd-txt-muted" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">RETRY · ATTEMPTS</text>
        <rect x="556" y="342" width="48" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="580" y="351" fill="#4f5d75" class="dd-txt-muted" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">0 LEFT</text>
        <rect x="232" y="256" width="152" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="232" y="256" width="152" height="80" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.3"/>
        <rect x="240" y="262" width="32" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" class="dd-tag-ink" stroke-width="0.9"/>
        <text x="256" y="271" fill="#2d3142" class="dd-txt-ink" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">QUIZ</text>
        <text x="308" y="290" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Take Quiz</text>
        <text x="308" y="305" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">create quiz_attempt</text>
        <text x="308" y="318" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">auto / sandbox grade</text>
        <rect x="440" y="256" width="160" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="440" y="256" width="160" height="80" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.3"/>
        <rect x="448" y="262" width="36" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" class="dd-tag-ink" stroke-width="0.9"/>
        <text x="466" y="271" fill="#2d3142" class="dd-txt-ink" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">CHECK</text>
        <text x="520" y="290" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Score &gt;= Pass?</text>
        <text x="520" y="305" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">evaluate score</text>
        <text x="520" y="318" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">check max_attempts</text>
        <rect x="476" y="360" width="124" height="52" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="476" y="360" width="124" height="52" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" class="dd-box-optional" stroke-width="1.3" stroke-dasharray="4,3"/>
        <rect x="484" y="366" width="32" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.22)" class="dd-tag-soft" stroke-width="0.9"/>
        <text x="500" y="375" fill="#5a6580" class="dd-txt-soft" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">FAIL</text>
        <text x="538" y="396" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quiz Failed</text>
        <text x="538" y="411" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">no retries left</text>
      </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Mark lesson completed, recalculate progress, and complete enrollment">
        <line x1="600" y1="144" x2="664" y2="144" stroke="#bf4520" class="dd-line-accent" stroke-width="1.5" marker-end="url(#elearning-learning-cert-arrow-accent)"/>
        <path d="M 600,296 L 624,296 Q 632,296 632,288 L 632,172 Q 632,164 640,164 L 664,164" fill="none" stroke="#bf4520" class="dd-line-accent" stroke-width="1.5" marker-end="url(#elearning-learning-cert-arrow-accent)"/>
        <line x1="768" y1="184" x2="768" y2="224" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" marker-end="url(#elearning-learning-cert-arrow)"/>
        <line x1="768" y1="304" x2="768" y2="344" stroke="#bf4520" class="dd-line-accent" stroke-width="1.5" marker-end="url(#elearning-learning-cert-arrow-accent)"/>
        <path d="M 872,264 L 884,264 Q 892,264 892,256 L 892,60 Q 892,52 884,52 L 352,52 Q 344,52 344,60 L 344,104" fill="none" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#elearning-learning-cert-arrow)"/>
        <rect x="616" y="122" width="32" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="632" y="131" fill="#bf4520" class="dd-txt-accent" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">YES</text>
        <rect x="614" y="306" width="36" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="632" y="315" fill="#bf4520" class="dd-txt-accent" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">PASS</text>
        <rect x="486" y="34" width="124" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="548" y="43" fill="#4f5d75" class="dd-txt-muted" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">&lt; 100% · NEXT LESSON</text>
        <rect x="798" y="318" width="36" height="12" rx="2" fill="#f5f5f5" class="dd-mask"/>
        <text x="816" y="327" fill="#bf4520" class="dd-txt-accent" font-size="8" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.06em" text-anchor="middle">100%</text>
        <rect x="664" y="104" width="208" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="664" y="104" width="208" height="80" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.3"/>
        <rect x="672" y="110" width="32" height="12" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" class="dd-tag-focal" stroke-width="0.9"/>
        <text x="688" y="119" fill="#bf4520" class="dd-txt-accent" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">DONE</text>
        <text x="768" y="138" fill="#bf4520" class="dd-txt-accent" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lesson Completed</text>
        <text x="768" y="153" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">lesson_progress = done</text>
        <text x="768" y="166" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">emit progress event</text>
        <rect x="664" y="224" width="208" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="664" y="224" width="208" height="80" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" class="dd-box-store" stroke-width="1.3"/>
        <rect x="672" y="230" width="24" height="12" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" class="dd-tag-muted" stroke-width="0.9"/>
        <text x="684" y="239" fill="#4f5d75" class="dd-txt-muted" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">DB</text>
        <text x="768" y="258" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Recalc Progress</text>
        <text x="768" y="273" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">progress_percent =</text>
        <text x="768" y="286" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">completed / total * 100</text>
        <rect x="664" y="344" width="208" height="68" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="664" y="344" width="208" height="68" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.3"/>
        <rect x="672" y="350" width="36" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" class="dd-tag-ink" stroke-width="0.9"/>
        <text x="690" y="359" fill="#2d3142" class="dd-txt-ink" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">STATE</text>
        <text x="768" y="380" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Complete Enrollment</text>
        <text x="768" y="395" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = completed</text>
      </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Issue verification code and render PDF certificate to S3">
        <path d="M 872,376 L 908,376 Q 916,376 916,368 L 916,184 Q 916,176 924,176 L 952,176" fill="none" stroke="#bf4520" class="dd-line-accent" stroke-width="1.5" marker-end="url(#elearning-learning-cert-arrow-accent)"/>
        <line x1="1052" y1="216" x2="1052" y2="276" stroke="#bf4520" class="dd-line-accent" stroke-width="1.5" marker-end="url(#elearning-learning-cert-arrow-accent)"/>
        <rect x="952" y="136" width="200" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="952" y="136" width="200" height="80" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.3"/>
        <rect x="960" y="142" width="32" height="12" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" class="dd-tag-focal" stroke-width="0.9"/>
        <text x="976" y="151" fill="#bf4520" class="dd-txt-accent" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">CERT</text>
        <text x="1052" y="170" fill="#bf4520" class="dd-txt-accent" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generate Certificate</text>
        <text x="1052" y="185" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">create record +</text>
        <text x="1052" y="198" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">unique verification_code</text>
        <rect x="952" y="276" width="200" height="80" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="952" y="276" width="200" height="80" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" class="dd-box-store" stroke-width="1.3"/>
        <rect x="960" y="282" width="24" height="12" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" class="dd-tag-muted" stroke-width="0.9"/>
        <text x="972" y="291" fill="#4f5d75" class="dd-txt-muted" font-size="7" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">S3</text>
        <text x="1052" y="310" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Render PDF -&gt; S3</text>
        <text x="1052" y="325" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">set certificate_url</text>
        <text x="1052" y="338" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">public employer verify</text>
      </g>
        <line x1="28" y1="448" x2="1172" y2="448" stroke="rgba(45,49,66,0.12)" class="dd-rule" stroke-width="1"/>
        <text x="28" y="472" fill="#4f5d75" class="dd-txt-muted" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect x="104" y="462" width="14" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.2"/>
        <text x="126" y="472" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Milestone / certificate</text>
        <rect x="286" y="462" width="14" height="12" rx="2" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.2"/>
        <text x="308" y="472" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Learning / check step</text>
        <rect x="456" y="462" width="14" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" class="dd-box-store" stroke-width="1.2"/>
        <text x="478" y="472" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">DB / S3 persistence</text>
        <rect x="618" y="462" width="14" height="12" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" class="dd-box-optional" stroke-width="1.2" stroke-dasharray="4,3"/>
        <text x="640" y="472" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Terminal fail state</text>
        <line x1="780" y1="468" x2="798" y2="468" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.2" stroke-dasharray="4,3"/>
        <text x="806" y="472" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Loop / retry path</text>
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

---

## Key Design Decisions for Interviews

- **Why separate video_assets from lessons?** Not all lessons have videos (articles, quizzes, exercises). Video assets have complex metadata (renditions, DRM keys, manifests, subtitles) that would clutter the lessons table. Separating them enables independent evolution of the video pipeline without affecting the content structure.

- **Why HLS with multiple renditions?** Adaptive bitrate streaming automatically adjusts video quality based on the student's bandwidth. A student on mobile data gets 360p; a student on broadband gets 1080p. Without this, students on slow connections would experience buffering, and students on fast connections would see unnecessary compression artifacts.

- **Why composite PK (enrollment_id + lesson_id) on lesson_progress?** This enforces that each student has exactly one progress record per lesson per enrollment. It also makes lookups O(1) by primary key when loading a specific lesson's progress.

- **Why video_position_sec for resume?** Students rarely watch an entire lecture in one sitting. Saving the exact playback position enables "continue where you left off" across devices and sessions. This is critical for engagement -- forcing students to re-watch content they have already seen causes drop-off.

- **Why max_attempts on quizzes?** Unlimited attempts would let students brute-force the correct answers. Limited attempts force genuine learning. Tracking each attempt separately in `quiz_attempts` provides data on which questions students struggle with, informing course improvement.

- **Why test_cases_json with is_hidden?** Visible test cases help students understand the expected behavior and debug their code. Hidden test cases prevent students from hardcoding answers to specific inputs. This mirrors real-world coding assessments.

- **Why a unique verification_code on certificates?** Certificates are only valuable if they can be verified. A unique code (e.g., "CERT-A7B3X9") enables any third party (employer, university) to verify the certificate's authenticity via a public verification page, without needing access to the student's account.

- **Why denormalize total_enrolled and avg_rating on courses?** Course catalog pages display these metrics for thousands of courses simultaneously. Computing them from enrollments and reviews on every page load would be prohibitively expensive. Denormalized counters are updated asynchronously when new enrollments or ratings occur.

- **Why access_expires_at on enrollments?** Some business models (subscription-based platforms like Coursera Plus) grant temporary access rather than lifetime access. This field enables both models: null for lifetime access, a specific date for time-limited access. Expired enrollments restrict content access but preserve progress for re-enrollment.
