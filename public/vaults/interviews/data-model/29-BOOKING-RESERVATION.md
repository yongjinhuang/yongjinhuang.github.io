# Data Model: Booking & Reservation (Airbnb)

A booking and reservation system must solve the double-booking problem: two guests should never be able to book the same listing for overlapping dates. The core design uses a per-date availability model with optimistic locking, a short-lived hold mechanism to protect inventory during checkout, and pricing rules that allow dynamic pricing based on season, day of week, and demand. The waitlist feature captures demand for fully booked dates.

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
      max-width: 1048px;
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
    svg { display: block; width: 100%; min-width: 1048px; }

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
      <svg viewBox="0 0 1048 1352" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="29-booking-reservation-0-0-title 29-booking-reservation-0-0-desc">
        <title id="29-booking-reservation-0-0-title">High-Level Architecture</title>
        <desc id="29-booking-reservation-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Guest / Host Client, Load Balancer, API Gateway, Search Service and 10 related components.</desc>
        <defs>
          <pattern id="29-booking-reservation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="29-booking-reservation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="29-booking-reservation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="29-booking-reservation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="29-booking-reservation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#29-booking-reservation-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="380" y="48" width="412" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="392" y="52" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="440" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">BACKGROUND JOBS</text>
        <path class="dd-line-muted" d="M 256,140 V 168 Q 256,176 264,176 H 460 Q 468,176 468,184 V 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,340 V 372 Q 472,376 468,376 H 468 Q 464,376 464,380 V 444" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 426,508 V 536 Q 426,544 418,544 H 172 Q 164,544 164,552 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 454,508 V 552 Q 454,560 446,560 H 376 Q 368,560 368,568 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 482,508 V 568 Q 482,576 490,576 H 564 Q 572,576 572,584 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 510,508 V 584 Q 510,592 518,592 H 566 a 6,6 0 0,1 12,0 H 768 Q 776,592 776,600 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 168,724 V 752 Q 168,760 176,760 H 772 Q 780,760 780,768 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 133,724 V 768 Q 133,776 141,776 H 568 Q 576,776 576,784 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 203,724 V 784 Q 203,792 211,792 H 570 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 864 Q 872,792 872,800 V 1032 Q 872,1040 864,1040 H 445 Q 437,1040 437,1048 V 1204" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#29-booking-reservation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 372,724 V 804 Q 372,808 368,808 H 368 Q 364,808 364,812 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 376,1004 V 1048 Q 376,1056 384,1056 H 408 Q 416,1056 416,1064 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 337,724 V 816 Q 337,824 329,824 H 168 Q 160,824 160,832 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 407,724 V 832 Q 407,840 415,840 H 570 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 880 Q 888,840 888,848 V 1064 Q 888,1072 880,1072 H 466 Q 458,1072 458,1080 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,724 V 848 Q 568,856 576,856 H 774 a 6,6 0 0,1 12,0 H 866 a 6,6 0 0,1 12,0 H 896 Q 904,856 904,864 V 1080 Q 904,1088 896,1088 H 486 Q 478,1088 478,1096 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 772,724 V 864 Q 772,872 780,872 H 866 a 6,6 0 0,1 12,0 H 882 a 6,6 0 0,1 12,0 H 912 Q 920,872 920,880 V 1096 Q 920,1104 912,1104 H 506 Q 498,1104 498,1112 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,140 V 184 Q 488,192 496,192 H 928 Q 936,192 936,200 V 1112 Q 936,1120 928,1120 H 527 Q 519,1120 519,1128 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 696,140 V 200 Q 696,208 704,208 H 944 Q 952,208 952,216 V 1128 Q 952,1136 944,1136 H 548 Q 540,1136 540,1144 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 203,724 V 784 Q 203,792 211,792 H 570 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 864 Q 872,792 872,800 V 1032 Q 872,1040 864,1040 H 445 Q 437,1040 437,1048 V 1204"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Guest / Host Client, Hold Expiry Worker, Waitlist Notifier">
          <rect class="dd-mask" x="168" y="76" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="168" y="76" width="176" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="176" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="192" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="256" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest / Host Client</text>
          <rect class="dd-mask" x="396" y="76" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="76" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="420" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="480" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hold Expiry Worker</text>
          <rect class="dd-mask" x="616" y="76" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="76" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="696" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waitlist Notifier</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer">
          <rect class="dd-mask" x="392" y="276" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="276" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="282" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="291" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="468" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Gateway">
          <rect class="dd-mask" x="392" y="444" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="444" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="450" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="416" y="459" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="468" y="487" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Search Service, Booking Service, Pricing Service">
          <rect class="dd-mask" x="88" y="660" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="660" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="666" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="675" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Service</text>
          <rect class="dd-mask" x="292" y="660" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="660" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="666" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="675" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Booking Service</text>
          <rect class="dd-mask" x="496" y="660" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="660" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="666" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="675" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pricing Service</text>
          <rect class="dd-mask" x="700" y="660" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="660" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="708" y="666" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="722" y="675" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="776" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waitlist Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Hold Manager, Redis Cache, Geo Index">
          <rect class="dd-mask" x="292" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="940" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hold Manager</text>
          <rect class="dd-mask" x="496" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="940" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="946" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="955" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="572" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cache</text>
          <rect class="dd-mask" x="700" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="700" y="940" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="708" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="722" y="955" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="776" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Geo Index</text>
          <rect class="dd-mask" x="88" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="940" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="946" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="112" y="955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="164" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Gateway</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: PostgreSQL">
          <rect class="dd-mask" x="384" y="1204" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="1204" width="176" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="1210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="406" y="1219" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="472" y="1247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-wm-accent" x="552" y="1262" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="1300" x2="1008" y2="1300" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1316" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1328" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1336" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1328" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1336" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1328" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1336" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1328" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1336" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

| Table                | Purpose                                                       | Storage                   | Key Characteristic                                                |
| -------------------- | ------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------- |
| **listings**         | Host properties, geo-coordinates, guest capacity & base price | PostgreSQL + Geo Index    | Read-heavy property metadata synced to spatial search index       |
| **pricing_rules**    | Dynamic seasonal, weekend, and early-bird price modifiers     | PostgreSQL                | Evaluated in priority order per night before checkout quote       |
| **availability**     | Per-listing, per-date inventory row (`available/held/booked`) | PostgreSQL                | Composite PK `(listing_id, stay_date)` + `calendar_version` lock  |
| **holds**            | 15-minute checkout locks with full `price_snapshot_json`      | PostgreSQL                | Prevents double-booking during payment entry; swept every minute  |
| **bookings**         | Confirmed reservations, payout/refund policy, idempotency key | PostgreSQL                | Immutable financial contract once payment succeeds                |
| **waitlist_entries** | Guest demand queue for sold-out dates                         | PostgreSQL                | Triggered on booking cancellation in priority order               |

---

## Detailed Field Descriptions

### listings & pricing_rules (PostgreSQL)

| Column                            | Type                                                 | Constraints              | Why It Exists                                                                                           |
| --------------------------------- | ---------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| listings.listing_id               | UUID                                                 | PK                       | Unique property identifier.                                                                             |
| listings.host_id                  | UUID                                                 | NOT NULL, INDEX          | Property owner receiving payouts and managing calendar blocks.                                          |
| listings.title                    | VARCHAR(255)                                         | NOT NULL                 | Search result headline.                                                                                 |
| listings.property_type            | ENUM('entire_home', 'private_room', 'hotel_room')    | NOT NULL, INDEX          | Core search filter dimension.                                                                           |
| listings.lat / lng                | DECIMAL(9,6)                                         | NOT NULL                 | Coordinates indexed via PostGIS / H3 cells for bounding-box and radius queries.                         |
| listings.timezone                 | VARCHAR(64)                                          | NOT NULL                 | IANA timezone (`America/Los_Angeles`) interpreting local `DATE` check-in/check-out cutoffs.             |
| listings.max_guests               | INT                                                  | NOT NULL, CHECK (`> 0`)  | Enforces occupancy filter (`max_guests >= requested_guests`).                                           |
| listings.amenities                | `VARCHAR[]`                                          | GIN INDEX                | Multi-select filter tags (`wifi`, `pool`, `ev_charger`).                                                |
| listings.base_price_cents         | INT                                                  | NOT NULL, CHECK (`> 0`)  | Default nightly rate in cents when no `price_override` or `pricing_rules` match.                        |
| listings.currency                 | VARCHAR(3)                                           | NOT NULL                 | ISO 4217 listing currency.                                                                              |
| listings.cancellation_policy      | ENUM('flexible', 'moderate', 'strict')               | NOT NULL                 | Governs refund percentage based on days remaining before check-in.                                      |
| pricing_rules.rule_id             | UUID                                                 | PK                       | Unique dynamic pricing rule identifier.                                                                 |
| pricing_rules.listing_id          | UUID                                                 | FK -> listings, INDEX    | Property to which the rule applies.                                                                     |
| pricing_rules.rule_type           | ENUM('seasonal', 'weekend', 'early_bird', 'length')  | NOT NULL                 | Categorizes rule evaluation logic.                                                                      |
| pricing_rules.priority            | INT                                                  | NOT NULL                 | Resolves overlaps deterministically (`seasonal` > `weekend` > `early_bird`).                            |
| pricing_rules.start_date/end_date | DATE                                                 | NULLABLE                 | Date window for seasonal/event rules (`NULL` for recurring weekend rules).                              |
| pricing_rules.adjustment_factor   | DECIMAL(5,3)                                         | NOT NULL                 | Multiplier (e.g., `1.250` for +25% weekend surge, `0.900` for 10% early-bird discount).                 |

### availability (PostgreSQL — Per-Date Inventory)

| Column               | Type                                                   | Constraints                     | Why It Exists                                                                                           |
| -------------------- | ------------------------------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| listing_id           | UUID                                                   | PK (composite), FK -> listings  | Co-locates all calendar dates of one property in B-tree index order.                                    |
| stay_date            | DATE                                                   | PK (composite)                  | Each night (`checkin <= stay_date < checkout`) is one explicit row—eliminating range-overlap races.     |
| status               | ENUM('available', 'held', 'booked', 'blocked_by_host') | NOT NULL, INDEX                 | Only `available` rows can transition to `held`; `checkout` day itself stays `available` for next guest. |
| price_override_cents | INT                                                    | NULLABLE                        | Explicit host override for a specific date (e.g., New Year's Eve), taking precedence over `pricing_rules`.|
| hold_id              | UUID                                                   | FK -> holds, NULLABLE           | Points to the active 15-minute checkout hold locking this night.                                        |
| booking_id           | UUID                                                   | FK -> bookings, NULLABLE        | Points to the confirmed booking occupying this night.                                                   |
| calendar_version     | INT                                                    | NOT NULL, DEFAULT 1             | Optimistic lock incremented on every mutation; multi-night `UPDATE` must match expected row count `N`.  |

**Why check `affected_rows == nights_count` during the optimistic `UPDATE`?** A 4-night stay updates 4 `availability` rows in one SQL statement (`WHERE listing_id = $1 AND stay_date = ANY($2) AND status = 'available' AND calendar_version = ANY($3)`). If a concurrent guest grabs even 1 overlapping night, PostgreSQL updates fewer than 4 rows, the transaction immediately rolls back, and double-booking is structurally impossible.

### holds, bookings & waitlist_entries (PostgreSQL)

| Column                               | Type                                                 | Constraints              | Why It Exists                                                                                           |
| ------------------------------------ | ---------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| holds.hold_id                        | UUID                                                 | PK                       | Short-lived reservation lock created when the guest clicks "Reserve."                                   |
| holds.listing_id                     | UUID                                                 | FK -> listings, INDEX    | Target property.                                                                                        |
| holds.guest_id                       | UUID                                                 | NOT NULL, INDEX          | Guest completing checkout.                                                                              |
| holds.checkin_date / checkout_date   | DATE                                                 | NOT NULL                 | Requested `[checkin, checkout)` date interval.                                                          |
| holds.price_snapshot_json            | JSONB                                                | NOT NULL                 | Freezes per-night breakdown, cleaning fee, and taxes so host edits mid-checkout cannot alter the total. |
| holds.status                         | ENUM('active', 'converted', 'expired', 'released')   | NOT NULL, INDEX          | Lifecycle state swept every minute by the `HoldExpiry` worker (`WHERE status='active' AND expires_at < NOW()`).|
| holds.expires_at                     | TIMESTAMP                                            | NOT NULL, INDEX          | 15-minute TTL deadline protecting hosts from abandoned checkouts.                                       |
| bookings.booking_id                  | UUID                                                 | PK                       | Confirmed reservation identifier.                                                                       |
| bookings.listing_id                  | UUID                                                 | FK -> listings, INDEX    | Booked property.                                                                                        |
| bookings.guest_id                    | UUID                                                 | NOT NULL, INDEX          | Confirmed guest.                                                                                        |
| bookings.checkin_date / checkout_date| DATE                                                 | NOT NULL                 | Confirmed stay dates (`DATE`, not `TIMESTAMP`, avoiding DST/timezone off-by-one bugs).                  |
| bookings.total_cents                 | INT                                                  | NOT NULL                 | Total charged in cents matching `holds.price_snapshot_json`.                                            |
| bookings.cancellation_policy         | ENUM('flexible', 'moderate', 'strict')               | NOT NULL                 | Snapshotted at booking time so later policy edits by the host do not retroactively penalize the guest.  |
| bookings.status                      | ENUM('confirmed', 'cancelled', 'completed')          | NOT NULL                 | Reservation state machine.                                                                              |
| bookings.idempotency_key             | VARCHAR(64)                                          | UNIQUE, NOT NULL         | Prevents duplicate charges/bookings if the client retries confirmation.                                 |
| waitlist_entries.waitlist_id         | UUID                                                 | PK                       | Demand capture entry for unavailable dates.                                                             |
| waitlist_entries.listing_id          | UUID                                                 | FK -> listings, INDEX    | Desired property.                                                                                       |
| waitlist_entries.guest_id            | UUID                                                 | NOT NULL                 | Interested guest.                                                                                       |
| waitlist_entries.checkin_date/checkout| DATE                                                | NOT NULL                 | Desired date window matched on booking cancellation.                                                    |
| waitlist_entries.priority_score      | INT                                                  | NOT NULL                 | Ranks waitlisted guests (FIFO timestamp + loyalty tier).                                                |
| waitlist_entries.status              | ENUM('waiting', 'notified', 'converted', 'expired')  | NOT NULL                 | Tracks the 4-hour exclusive booking window once notified.                                               |
| waitlist_entries.notified_at         | TIMESTAMP                                            | NULLABLE                 | Timestamp when cancellation alert was sent; drives cascade to the next guest on timeout.                |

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
      <svg viewBox="0 0 960 1248" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="29-booking-reservation-1-1-title 29-booking-reservation-1-1-desc">
        <title id="29-booking-reservation-1-1-title">ER Diagram</title>
        <desc id="29-booking-reservation-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across listings, pricing_rules, availability, holds and 2 related components.</desc>
        <defs>
          <pattern id="29-booking-reservation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="29-booking-reservation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="29-booking-reservation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="29-booking-reservation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="29-booking-reservation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#29-booking-reservation-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 392,252 V 264 Q 392,272 384,272 H 228 Q 220,272 220,280 V 388" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 482,252 V 280 Q 482,288 490,288 H 792 Q 800,288 800,296 V 896 Q 800,904 792,904 H 464 Q 456,904 456,912 V 980" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 422,252 V 296 Q 422,304 430,304 H 440 Q 448,304 448,312 V 380" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 512,252 V 312 Q 512,320 520,320 H 808 Q 816,320 816,328 V 596 Q 816,604 808,604 H 806 a 6,6 0 0,0 -12,0 H 494 Q 486,604 486,612 V 680" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 452,252 V 328 Q 452,336 460,336 H 676 Q 684,336 684,344 V 380" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 478,584 V 612 Q 478,620 486,620 H 794 a 6,6 0 0,1 12,0 H 824 Q 832,620 832,628 V 912 Q 832,920 824,920 H 509 Q 501,920 501,928 V 980" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 460,884 V 928 Q 460,936 452,936 H 419 Q 411,936 411,944 V 980" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 418,584 V 632 Q 418,636 422,636 H 422 Q 426,636 426,640 V 680" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <rect class="dd-mask" x="256" y="279" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="306" y="288" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONFIGURES DY…</text>
        <rect class="dd-mask" x="808" y="590" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="858" y="599" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HAS 1 ROW PER…</text>
        <rect class="dd-mask" x="456" y="336" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="506" y="345" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· LOCKED TEMPOR…</text>
        <rect class="dd-mask" x="603" y="611" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="651" y="620" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RESERVED FOR…</text>
        <rect class="dd-mask" x="518" y="317" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="568" y="326" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· QUEUES DEMAND…</text>
        <rect class="dd-mask" x="607" y="627" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="655" y="636" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· MARKS NIGHTS…</text>
        <rect class="dd-mask" x="468" y="904" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="516" y="913" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· MARKS NIGHTS…</text>
        <rect class="dd-mask" x="426" y="604" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="476" y="613" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONVERTS INTO…</text>
        <rect class="dd-mask" x="356" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="356" y="48" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="92" x2="548" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="368" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="368" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">listings</text>
        <text class="dd-txt-ink" x="368" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id PK</text>
        <text class="dd-txt-ink" x="368" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID host_id</text>
        <text class="dd-txt-ink" x="368" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR title</text>
        <text class="dd-txt-ink" x="368" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM property_type</text>
        <text class="dd-txt-ink" x="368" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL lat</text>
        <text class="dd-txt-ink" x="368" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL lng</text>
        <text class="dd-txt-ink" x="368" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR timezone</text>
        <text class="dd-txt-ink" x="368" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="124" y="388" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="124" y="388" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="124" y1="432" x2="316" y2="432" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="136" y="403" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="136" y="422" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">pricing_rules</text>
        <text class="dd-txt-ink" x="136" y="448" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID rule_id PK</text>
        <text class="dd-txt-ink" x="136" y="466" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id FK</text>
        <text class="dd-txt-ink" x="136" y="484" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM rule_type</text>
        <text class="dd-txt-ink" x="136" y="502" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT priority</text>
        <text class="dd-txt-ink" x="136" y="520" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE start_date</text>
        <text class="dd-txt-ink" x="136" y="538" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE end_date</text>
        <text class="dd-txt-ink" x="136" y="556" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL adjustment_factor</text>
        <rect class="dd-mask" x="356" y="980" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="980" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="1024" x2="548" y2="1024" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="995" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="1014" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">availability</text>
        <text class="dd-txt-ink" x="368" y="1040" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id PK, FK</text>
        <text class="dd-txt-ink" x="368" y="1058" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE stay_date PK</text>
        <text class="dd-txt-ink" x="368" y="1076" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="368" y="1094" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT price_override_cents</text>
        <text class="dd-txt-ink" x="368" y="1112" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID hold_id FK</text>
        <text class="dd-txt-ink" x="368" y="1130" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID booking_id FK</text>
        <text class="dd-txt-ink" x="368" y="1148" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT calendar_version</text>
        <rect class="dd-mask" x="356" y="380" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="380" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="424" x2="548" y2="424" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="395" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">holds</text>
        <text class="dd-txt-ink" x="368" y="440" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID hold_id PK</text>
        <text class="dd-txt-ink" x="368" y="458" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id FK</text>
        <text class="dd-txt-ink" x="368" y="476" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID guest_id</text>
        <text class="dd-txt-ink" x="368" y="494" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE checkin_date</text>
        <text class="dd-txt-ink" x="368" y="512" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE checkout_date</text>
        <text class="dd-txt-ink" x="368" y="530" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB price_snapshot_json</text>
        <text class="dd-txt-ink" x="368" y="548" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="368" y="566" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="356" y="680" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="680" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="724" x2="548" y2="724" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="695" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="714" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">bookings</text>
        <text class="dd-txt-ink" x="368" y="740" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID booking_id PK</text>
        <text class="dd-txt-ink" x="368" y="758" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id FK</text>
        <text class="dd-txt-ink" x="368" y="776" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID guest_id</text>
        <text class="dd-txt-ink" x="368" y="794" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE checkin_date</text>
        <text class="dd-txt-ink" x="368" y="812" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE checkout_date</text>
        <text class="dd-txt-ink" x="368" y="830" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT total_cents</text>
        <text class="dd-txt-ink" x="368" y="848" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM cancellation_policy</text>
        <text class="dd-txt-ink" x="368" y="866" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="588" y="380" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="588" y="380" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="588" y1="424" x2="780" y2="424" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="600" y="395" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="600" y="414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">waitlist_entries</text>
        <text class="dd-txt-ink" x="600" y="440" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID waitlist_id PK</text>
        <text class="dd-txt-ink" x="600" y="458" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id FK</text>
        <text class="dd-txt-ink" x="600" y="476" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID guest_id</text>
        <text class="dd-txt-ink" x="600" y="494" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE checkin_date</text>
        <text class="dd-txt-ink" x="600" y="512" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE checkout_date</text>
        <text class="dd-txt-ink" x="600" y="530" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT priority_score</text>
        <text class="dd-txt-ink" x="600" y="548" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="600" y="566" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="1196" x2="920" y2="1196" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1212" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1222" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1230" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1222" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1230" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

1. **Search listings** -- Guest searches by location (geo-query on lat/lng within radius), dates (check availability rows for status=available across the date range), guest count (max_guests >= requested), and filters (amenities, property_type).

2. **View listing details** -- Load the listing record with pricing. For each date in the requested range, apply pricing_rules in priority order: check for price_override on the specific availability row first, then matching pricing_rules (seasonal > weekend > early_bird), finally fall back to base_price.

3. **Place hold** -- When the guest clicks "Reserve":

   - Create a `holds` row with a 15-minute expires_at
   - UPDATE all `availability` rows for the date range: SET status='held', hold_id=X WHERE status='available' AND calendar_version matches
   - If affected row count does not equal the number of dates, another user grabbed a date -- rollback and show "dates unavailable"
   - Store the full price breakdown in price_snapshot_json

4. **Complete payment** -- Guest enters payment details and confirms:

   - Charge the guest via the payment processor
   - Create a `bookings` row with all pricing details and idempotency_key
   - UPDATE `availability` rows: SET status='booked', booking_id=X, hold_id=NULL
   - UPDATE `holds` row: SET status=converted

5. **Hold expiry** -- A background job runs every minute, scanning for holds where `expires_at < NOW()` and status=active:

   - UPDATE `availability` rows: SET status='available', hold_id=NULL, increment calendar_version
   - UPDATE `holds` row: SET status=expired

6. **Cancellation** -- If a confirmed booking is cancelled:

   - Apply refund policy based on cancellation_policy and time until checkin
   - UPDATE `availability` rows: SET status='available', booking_id=NULL
   - UPDATE `bookings` row: SET status=cancelled
   - Query `waitlist_entries` for matching listing_id and overlapping dates
   - Notify top-priority waitlisted guests; set notified_at and status=notified

7. **Waitlist conversion** -- Notified guest has a time window (e.g., 4 hours) to book. If they do, waitlist status=converted. If they do not, notify the next guest.

### Search and Booking Flow

```html preview title="Search and Booking Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Search and Booking Flow</title>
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
    <h1>Search and Booking Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1920" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="29-booking-reservation-2-2-title 29-booking-reservation-2-2-desc">
        <title id="29-booking-reservation-2-2-title">Search and Booking Flow</title>
        <desc id="29-booking-reservation-2-2-desc">Architecture diagram for Search and Booking Flow illustrating relationships across Guest searches by location, dates, guests, Geo-query listings within radius, Filter by availability, max_guests, amenities, Return ranked</desc>
        <defs>
          <pattern id="29-booking-reservation-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="29-booking-reservation-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="29-booking-reservation-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="29-booking-reservation-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="29-booking-reservation-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#29-booking-reservation-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 124 H 484 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 476,224 V 241 Q 476,244 473,244 H 473 Q 470,244 470,247 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,344 V 356 Q 488,364 480,364 H 474 Q 466,364 466,372 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 473,464 V 484 H 478 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,584 V 597 Q 478,604 485,604 H 485 Q 492,604 492,611 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,704 V 724 H 482 V 768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,824 V 844 H 480 V 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 480,944 V 964 H 482 V 1008" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#29-booking-reservation-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 451,1092 V 1104 Q 451,1112 443,1112 H 378 Q 370,1112 370,1120 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 513,1092 V 1120 Q 513,1128 521,1128 H 596 Q 604,1128 604,1136 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 374,1228 V 1240 Q 374,1248 382,1248 H 474 Q 482,1248 482,1256 V 1292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1348 V 1368 H 480 V 1412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1468 V 1488 H 478 V 1532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1588 V 1608 H 480 V 1652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1712 V 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,944 V 964 H 482 V 1008"/>
        <rect class="dd-mask" x="360" y="1119" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="410" y="1128" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ROW COUNT MATCH…</text>
        <rect class="dd-mask" x="508" y="1109" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="558" y="1118" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ROW COUNT MISMA…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Guest searches by location, dates, guests, Geo-query listings within ra">
          <rect class="dd-mask" x="364" y="48" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="48" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest searches by location,</text>
          <text class="dd-txt-ink" x="480" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">dates, guests</text>
          <rect class="dd-mask" x="372" y="168" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="168" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Geo-query listings within</text>
          <text class="dd-txt-ink" x="480" y="208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">radius</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Filter by availability, max_guests, amenities, Return ranked results">
          <rect class="dd-mask" x="376" y="288" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="288" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="313" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Filter by availability,</text>
          <text class="dd-txt-ink" x="478" y="328" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">max_guests, amenities</text>
          <rect class="dd-mask" x="384" y="408" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="408" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="440" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return ranked results</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Guest selects listing, Compute per-night pricing via pricing_rules">
          <rect class="dd-mask" x="384" y="528" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="528" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="560" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest selects listing</text>
          <rect class="dd-mask" x="372" y="648" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="648" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="673" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compute per-night pricing</text>
          <text class="dd-txt-ink" x="480" y="688" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">via pricing_rules</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Guest clicks Reserve, Create hold with 15-min TTL">
          <rect class="dd-mask" x="392" y="768" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="768" width="180" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="800" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest clicks Reserve</text>
          <rect class="dd-mask" x="364" y="888" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="888" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="920" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create hold with 15-min TTL</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: UPDATE availability, Hold placed successfully, Dates unavailable - roll">
          <rect class="dd-mask" x="384" y="1008" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="1008" width="196" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="1014" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="412" y="1023" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="482" y="1047" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE availability</text>
          <text class="dd-txt-muted" x="482" y="1065" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WHERE status=available · AND</text>
          <text class="dd-txt-muted" x="482" y="1078" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">version matches</text>
          <rect class="dd-mask" x="264" y="1172" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="1172" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="370" y="1204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hold placed successfully</text>
          <rect class="dd-mask" x="516" y="1172" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="1172" width="176" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="1197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dates unavailable -</text>
          <text class="dd-txt-ink" x="604" y="1212" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">rollback</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Guest enters payment details, Charge via payment processor">
          <rect class="dd-mask" x="392" y="1292" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1292" width="180" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1317" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest enters payment</text>
          <text class="dd-txt-ink" x="482" y="1332" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">details</text>
          <rect class="dd-mask" x="396" y="1412" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="1412" width="168" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1437" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Charge via payment</text>
          <text class="dd-txt-ink" x="480" y="1452" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">processor</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Create booking record, UPDATE availability">
          <rect class="dd-mask" x="384" y="1532" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1532" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1564" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create booking record</text>
          <rect class="dd-mask" x="392" y="1652" width="176" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1652" width="176" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1678" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE availability</text>
          <text class="dd-txt-muted" x="480" y="1696" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=booked</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: UPDATE hold">
          <rect class="dd-mask" x="412" y="1776" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1776" width="136" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1802" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE hold</text>
          <text class="dd-txt-muted" x="480" y="1820" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=converted</text>
        </g>
        <line class="dd-rule" x1="40" y1="1868" x2="920" y2="1868" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1884" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1896" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1896" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="1896" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Hold Expiry and Cancellation Flow

```html preview title="Hold Expiry and Cancellation Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Hold Expiry and Cancellation Flow</title>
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
    <h1>Hold Expiry and Cancellation Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1444" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="29-booking-reservation-3-3-title 29-booking-reservation-3-3-desc">
        <title id="29-booking-reservation-3-3-title">Hold Expiry and Cancellation Flow</title>
        <desc id="29-booking-reservation-3-3-desc">Architecture diagram for Hold Expiry and Cancellation Flow illustrating relationships across Background job scans holds where expires_at &lt; NOW, Reset availability to available, Set hold status=expired, Increment calendar</desc>
        <defs>
          <pattern id="29-booking-reservation-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="29-booking-reservation-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="29-booking-reservation-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="29-booking-reservation-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="29-booking-reservation-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#29-booking-reservation-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 600,136 V 169 Q 600,172 597,172 H 597 Q 594,172 594,175 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 590,312 V 340 Q 590,348 598,348 H 598 Q 606,348 606,356 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 610,488 V 516 Q 610,524 602,524 H 588 Q 580,524 580,532 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 342,132 V 180 Q 342,188 350,188 H 352 Q 360,188 360,196 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 364,312 V 357 Q 364,364 357,364 H 357 Q 350,364 350,371 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 354,488 V 532 Q 354,540 346,540 H 344 Q 336,540 336,548 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 332,664 V 692 Q 332,700 340,700 H 472 Q 480,700 480,708 V 768" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#29-booking-reservation-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 455,836 V 864 Q 455,872 447,872 H 354 Q 346,872 346,880 V 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 368,1012 V 1040 Q 368,1048 376,1048 H 476 Q 484,1048 484,1056 V 1116" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 465,1184 V 1212 Q 465,1220 457,1220 H 380 Q 372,1220 372,1228 V 1304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 511,1184 V 1228 Q 511,1236 519,1236 H 608 Q 616,1236 616,1244 V 1304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 505,836 V 880 Q 505,888 513,888 H 614 Q 622,888 622,896 V 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-3-3-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 332,664 V 692 Q 332,700 340,700 H 472 Q 480,700 480,708 V 768"/>
        <rect class="dd-mask" x="384" y="853" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="862" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="402" y="1201" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="1210" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="552" y="1217" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="564" y="1226" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="552" y="869" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="564" y="878" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Background job scans holds, Guest cancels booking">
          <rect class="dd-mask" x="488" y="76" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="76" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="600" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Background job scans holds</text>
          <text class="dd-txt-muted" x="600" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">where expires_at &lt; NOW</text>
          <rect class="dd-mask" x="248" y="76" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="76" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="342" y="108" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest cancels booking</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Reset availability to available, Apply refund policy">
          <rect class="dd-mask" x="500" y="256" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="256" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="594" y="281" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reset availability to</text>
          <text class="dd-txt-ink" x="594" y="296" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">available</text>
          <rect class="dd-mask" x="272" y="256" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="272" y="256" width="176" height="56" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="360" y="288" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apply refund policy</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Set hold status=expired, Reset availability to available">
          <rect class="dd-mask" x="496" y="432" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="432" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="598" y="464" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set hold status=expired</text>
          <rect class="dd-mask" x="256" y="432" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="432" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="350" y="457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reset availability to</text>
          <text class="dd-txt-ink" x="350" y="472" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">available</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Increment calendar_version, Set booking status=cancelled">
          <rect class="dd-mask" x="468" y="608" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="468" y="608" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="580" y="640" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Increment calendar_version</text>
          <rect class="dd-mask" x="264" y="608" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="608" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="340" y="633" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set booking</text>
          <text class="dd-txt-ink" x="340" y="648" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=cancelled</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Waitlisted guests">
          <rect class="dd-mask" x="400" y="768" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="400" y="768" width="160" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="408" y="774" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="783" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="805" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waitlisted guests</text>
          <text class="dd-txt-muted" x="480" y="823" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for these dates?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Notify top-priority guest, Dates remain available">
          <rect class="dd-mask" x="248" y="956" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="956" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="356" y="988" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notify top-priority guest</text>
          <rect class="dd-mask" x="516" y="956" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="956" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="614" y="988" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dates remain available</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Guest books">
          <rect class="dd-mask" x="404" y="1116" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1116" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1122" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="1131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest books</text>
          <text class="dd-txt-muted" x="480" y="1171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">within window?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Waitlist status=converted, Notify next guest">
          <rect class="dd-mask" x="264" y="1304" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="1304" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="372" y="1336" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waitlist status=converted</text>
          <rect class="dd-mask" x="532" y="1304" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="1304" width="160" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="612" y="1336" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notify next guest</text>
        </g>
        <line class="dd-rule" x1="40" y1="1392" x2="920" y2="1392" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1408" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1420" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1428" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1420" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1428" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="285" y="1420" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1428" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Q: Why per-date rows instead of a single booking range with overlap checks?**
Per-date rows make availability checks O(1) per date (primary key lookup). Overlap detection with ranges requires checking `NOT EXISTS (SELECT 1 FROM bookings WHERE listing_id=X AND checkin < :checkout AND checkout > :checkin)` which is harder to index correctly and more prone to race conditions under concurrency.

**Q: How do you handle time zones?**
Checkin and checkout are DATE (not TIMESTAMP) because hospitality operates on dates, not times. The listing's timezone determines when "check-in on Oct 15" actually starts. Storing dates avoids time zone conversion bugs.

**Q: What if the hold expires while the user is entering their credit card?**
The payment flow should extend the hold if the user is actively progressing (e.g., extend by 5 minutes when payment form is submitted). If it truly expires, the booking attempt fails gracefully with a "dates no longer available" message.

**Q: Why not use database-level locks (SELECT FOR UPDATE) on availability?**
Database locks create contention. If 100 users are viewing the same popular listing, SELECT FOR UPDATE would serialize them. Optimistic locking with calendar_version allows all 100 to read concurrently; only the two who try to hold overlapping dates will conflict, and only one will succeed.
