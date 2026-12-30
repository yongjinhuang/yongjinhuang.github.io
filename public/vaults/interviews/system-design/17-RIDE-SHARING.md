# Design a Ride-Sharing System (Uber/Lyft)

## 1. Requirements Clarification

### Functional Requirements

| Category     | Requirements                                                                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| **Rider**    | Request a ride (pickup/dropoff), view nearby drivers, real-time tracking, ride history, rate driver, split fare |
| **Driver**   | Go online/offline, accept/reject ride requests, navigation to pickup & dropoff, earnings dashboard, rate rider  |
| **Matching** | Match rider with optimal nearby driver, re-match on rejection/timeout, support ride pooling                     |
| **Pricing**  | Upfront fare estimate, surge/dynamic pricing, fare breakdown, promo codes                                       |
| **Payments** | Pre-authorize payment, charge on completion, tips, driver payouts, refunds                                      |
| **Safety**   | SOS button, share trip with contacts, driver/rider verification, ride recording                                 |

### Non-Functional Requirements

| Requirement               | Target                                    |
| ------------------------- | ----------------------------------------- |
| Matching latency          | < 1 minute to find a driver (p99)         |
| Location update frequency | Every 3-5 seconds from active drivers     |
| Availability              | 99.99% uptime (< 52 min downtime/year)    |
| Location accuracy         | < 10 meter precision                      |
| Real-time tracking delay  | < 2 seconds end-to-end                    |
| Peak demand handling      | 3-5x normal traffic during events/weather |

### Scale Estimates

```
Riders:              100M registered, 30M monthly active
Drivers:             5M registered, 2M weekly active
Rides per day:       20M trips/day
Concurrent rides:    ~1M at peak (20M / 24hr * peak factor)
Peak rides/sec:      ~500 ride requests/sec (20M / 86400 * 2x peak)
```

### Back-of-Envelope Calculations

**Location Updates:**

```
Active drivers at peak:    2M
Update frequency:          1 update / 4 seconds
Location updates/sec:      2,000,000 / 4 = 500,000 updates/sec
Payload per update:         ~100 bytes (driver_id, lat, lng, timestamp, heading, speed)
Bandwidth (ingest):        500,000 * 100 = 50 MB/sec = 400 Mbps
```

**Location Storage (hot data, last 24h):**

```
Updates per driver per day: 86,400 / 4 = 21,600 (if online 24h, ~8h avg = 7,200)
Total updates/day:          2M * 7,200 = 14.4B updates/day
Storage per update:         100 bytes
Daily storage:              14.4B * 100 = 1.44 TB/day
```

**Matching QPS:**

```
Ride requests/sec:          500 (peak)
Matching operations/sec:    500 (each triggers geospatial query)
Geospatial queries/sec:     500 (find nearby drivers)
Average candidates/query:   10-50 drivers evaluated
```

**Trip Data Storage:**

```
Trips per day:              20M
Average trip record:        2 KB (metadata + route summary)
Daily trip storage:         20M * 2 KB = 40 GB/day
Annual trip storage:        40 * 365 = 14.6 TB/year
```

---

## 2. High-Level Architecture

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
      max-width: 1244px;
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
    svg { display: block; width: 100%; min-width: 1244px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1244 976" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-ride-sharing-0-0-title 17-ride-sharing-0-0-desc">
        <title id="17-ride-sharing-0-0-title">High-Level Architecture</title>
        <desc id="17-ride-sharing-0-0-desc">Architecture diagram for 2. High-Level Architecture illustrating relationships across Rider Mobile App, API Gateway (Auth, Rate Limit, Route), Driver Mobile App, Location Service Geo Index, Proximity, Tracking and 11 rel</desc>
        <defs>
          <pattern id="17-ride-sharing-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-ride-sharing-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-ride-sharing-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-ride-sharing-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-ride-sharing-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-ride-sharing-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-link" d="M 512,112 V 124 Q 512,132 520,132 H 604 Q 612,132 612,140 V 192" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 708,112 V 140 Q 708,148 716,148 H 1172 Q 1180,148 1180,156 V 272 Q 1180,280 1172,280 H 206 Q 198,280 198,288 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 589,260 V 288 Q 589,296 581,296 H 418 Q 410,296 410,304 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 561,260 V 304 Q 561,312 553,312 H 416 a 6,6 0 0,0 -12,0 H 204 a 6,6 0 0,0 -12,0 H 142 Q 134,312 134,320 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 616,260 V 320 Q 616,328 624,328 H 640 Q 648,328 648,336 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 643,260 V 336 Q 643,344 651,344 H 852 Q 860,344 860,352 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 671,260 V 352 Q 671,360 679,360 H 854 a 6,6 0 0,1 12,0 H 1064 Q 1072,360 1072,368 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 138,472 V 484 Q 138,492 146,492 H 476 Q 484,492 484,500 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 414,472 V 500 Q 414,508 422,508 H 478 a 6,6 0 0,1 12,0 H 658 Q 666,508 666,516 V 616" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-ride-sharing-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 202,472 V 516 Q 202,524 210,524 H 478 a 6,6 0 0,1 12,0 H 624 Q 632,524 632,532 V 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 640,472 V 532 Q 640,540 648,540 H 660 a 6,6 0 0,1 12,0 H 692 Q 700,540 700,548 V 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 864,472 V 548 Q 864,556 856,556 H 742 Q 734,556 734,564 V 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1076,472 V 564 Q 1076,572 1068,572 H 776 Q 768,572 768,580 V 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 652,700 V 712 Q 652,720 644,720 H 168 Q 160,720 160,728 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 686,700 V 728 Q 686,736 678,736 H 398 Q 390,736 390,744 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 720,700 V 744 Q 720,752 712,752 H 634 Q 626,752 626,760 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 754,700 V 760 Q 754,768 762,768 H 832 Q 840,768 840,776 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 788,700 V 776 Q 788,784 796,784 H 834 a 6,6 0 0,1 12,0 H 1050 Q 1058,784 1058,792 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 414,472 V 500 Q 414,508 422,508 H 478 a 6,6 0 0,1 12,0 H 658 Q 666,508 666,516 V 616"/>
        <rect class="dd-mask" x="512" y="139" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="562" y="148" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <rect class="dd-mask" x="639" y="287" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="689" y="296" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET (CONT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Rider Mobile App, Driver Mobile App">
          <rect class="dd-mask" x="436" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="436" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="444" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="460" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="512" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rider Mobile App</text>
          <rect class="dd-mask" x="628" y="48" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="628" y="48" width="160" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="636" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="652" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="708" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver Mobile App</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway">
          <rect class="dd-mask" x="524" y="192" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="524" y="192" width="176" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="532" y="198" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="548" y="207" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="612" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="612" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auth, Rate Limit, Route)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Location Service, Ride Service, Matching Service">
          <rect class="dd-mask" x="64" y="404" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="64" y="404" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="72" y="410" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="90" y="419" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="166" y="441" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Location Service</text>
          <text class="dd-txt-muted" x="166" y="459" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Geo Index, Proximity, Tracking</text>
          <rect class="dd-mask" x="308" y="404" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="308" y="404" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="316" y="410" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="334" y="419" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="410" y="441" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ride Service</text>
          <text class="dd-txt-muted" x="410" y="459" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Trip CRUD, State Mgmt, History</text>
          <rect class="dd-mask" x="552" y="404" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="552" y="404" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="560" y="410" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="574" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="644" y="441" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Matching Service</text>
          <text class="dd-txt-muted" x="644" y="459" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Driver Selection, Batching</text>
          <rect class="dd-mask" x="776" y="404" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="776" y="404" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="784" y="410" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="798" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="860" y="441" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pricing Service</text>
          <text class="dd-txt-muted" x="860" y="459" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Surge, Dynamic, Upfront</text>
          <rect class="dd-mask" x="984" y="404" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="984" y="404" width="176" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="992" y="410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1008" y="419" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="1072" y="441" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
          <text class="dd-txt-muted" x="1072" y="459" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pre-auth, Charge, Payouts</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Geospatial Index, Apache Kafka">
          <rect class="dd-mask" x="408" y="624" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="408" y="624" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="416" y="630" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="434" y="639" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="484" y="661" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Geospatial Index</text>
          <text class="dd-txt-muted" x="484" y="679" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis / In-Memory)</text>
          <rect class="dd-mask" x="600" y="616" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="600" y="616" width="216" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="608" y="622" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="626" y="631" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="708" y="655" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apache Kafka</text>
          <text class="dd-txt-muted" x="708" y="673" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Event Streaming / Inter-Service</text>
          <text class="dd-txt-muted" x="708" y="686" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Communication)</text>
          <text class="dd-wm-accent" x="808" y="694" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Trip DB (Postgres), Location DB (TimeSeries), Driver DB (Postgres)">
          <rect class="dd-mask" x="76" y="828" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="76" y="828" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="84" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="98" y="843" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="160" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Trip DB (Postgres)</text>
          <rect class="dd-mask" x="284" y="828" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="284" y="828" width="212" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="292" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="306" y="843" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="390" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Location DB (TimeSeries)</text>
          <rect class="dd-mask" x="536" y="828" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="536" y="828" width="180" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="544" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="558" y="843" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="626" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver DB (Postgres)</text>
          <rect class="dd-mask" x="756" y="828" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="756" y="828" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="764" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="782" y="843" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="840" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pricing DB (Redis)</text>
          <rect class="dd-mask" x="964" y="828" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="964" y="828" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="972" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="986" y="843" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1058" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment DB (Postgres)</text>
        </g>
        <line class="dd-rule" x1="40" y1="924" x2="1204" y2="924" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="940" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="952" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="960" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="952" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="960" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="280" y="952" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="960" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="390" y="952" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="410" y="960" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="505" y="952" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="960" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Service Responsibilities

| Service                  | Responsibility                                 | Protocol                         |
| ------------------------ | ---------------------------------------------- | -------------------------------- |
| **API Gateway**          | Authentication, rate limiting, request routing | HTTPS, WebSocket                 |
| **Ride Service**         | Trip lifecycle management, state machine       | gRPC                             |
| **Location Service**     | Ingest driver locations, geospatial queries    | WebSocket (ingest), gRPC (query) |
| **Matching Service**     | Find optimal driver for ride request           | gRPC                             |
| **Pricing Service**      | Fare calculation, surge pricing                | gRPC                             |
| **Payment Service**      | Pre-auth, charge, payouts                      | gRPC                             |
| **ETA Service**          | Route calculation, time estimates              | gRPC                             |
| **Notification Service** | Push notifications, SMS                        | Kafka consumer                   |

---

## 3. Trip Lifecycle

### State Machine

```html preview title="State Machine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>State Machine</title>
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
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1268" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-ride-sharing-1-1-title 17-ride-sharing-1-1-desc">
        <title id="17-ride-sharing-1-1-title">State Machine</title>
        <desc id="17-ride-sharing-1-1-desc">State Machine diagram for State Machine illustrating relationships across [start], REQUESTED, MATCHING, CANCELLED_BY_RIDER and 9 related components.</desc>
        <defs>
          <pattern id="17-ride-sharing-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-ride-sharing-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-ride-sharing-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-ride-sharing-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-ride-sharing-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-ride-sharing-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 488,64 V 76 Q 488,84 496,84 H 503 Q 511,84 511,92 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 469,208 V 220 Q 469,228 461,228 H 415 Q 407,228 407,236 V 304" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-ride-sharing-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 515,208 V 236 Q 515,244 523,244 H 576 Q 584,244 584,252 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 365,368 V 380 Q 365,388 373,388 H 376 Q 384,388 384,396 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 361,304 V 268 Q 361,260 353,260 H 264 Q 256,260 256,252 V 108 Q 256,100 264,100 H 457 Q 465,100 465,108 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 411,368 V 396 Q 411,404 419,404 H 580 Q 588,404 588,412 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 357,512 V 532 H 352 V 592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 403,512 V 540 Q 403,548 411,548 H 572 Q 580,548 580,556 V 592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 348,656 V 668 Q 348,676 356,676 H 480 Q 488,676 488,684 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 461,784 V 796 Q 461,804 453,804 H 400 Q 392,804 392,812 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 507,784 V 812 Q 507,820 515,820 H 584 Q 592,820 592,828 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 576,928 V 940 Q 576,948 568,948 H 500 Q 492,948 492,956 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 484,1056 V 1070 Q 484,1076 490,1076 H 490 Q 496,1076 496,1082 V 1120" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 469,208 V 220 Q 469,228 461,228 H 415 Q 407,228 407,236 V 304"/>
        <rect class="dd-mask" x="526" y="225" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="234" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL</text>
        <rect class="dd-mask" x="310" y="81" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="360" y="90" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TIMEOUT / NO DR…</text>
        <rect class="dd-mask" x="476" y="385" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="500" y="394" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL</text>
        <rect class="dd-mask" x="468" y="529" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="492" y="538" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL</text>
        <rect class="dd-mask" x="386" y="683" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="692" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AT PICKUP</text>
        <rect class="dd-mask" x="384" y="811" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="820" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RIDER NO-SHOW</text>
        <rect class="dd-mask" x="516" y="801" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="810" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">START TRIP</text>
        <rect class="dd-mask" x="488" y="955" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="534" y="964" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ARRIVE AT DEST</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: REQUESTED">
          <circle class="dd-filled-dia" cx="488" cy="56" r="6" fill="#2d3142"/>
          <rect class="dd-mask" x="412" y="144" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="412" y="144" width="152" height="64" rx="8" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="420" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="438" y="159" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">REQUESTED</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: MATCHING, CANCELLED_BY_RIDER">
          <rect class="dd-mask" x="308" y="304" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="308" y="304" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="316" y="310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="334" y="319" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="384" y="347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MATCHING</text>
          <text class="dd-wm-accent" x="452" y="362" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="500" y="304" width="168" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="304" width="168" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="584" y="347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CANCELLED_BY_RIDER</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: DRIVER_ASSIGNED, CANCELLED_NO_MATCH">
          <rect class="dd-mask" x="308" y="448" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="448" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="454" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="334" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="384" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DRIVER_ASSIGNED</text>
          <rect class="dd-mask" x="500" y="448" width="168" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="448" width="168" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="454" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="584" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CANCELLED_NO_MATCH</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: DRIVER_EN_ROUTE, CANCELLED_BY_RIDER_OR_DRIVER">
          <rect class="dd-mask" x="276" y="592" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="276" y="592" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="284" y="598" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="302" y="607" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="352" y="635" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DRIVER_EN_ROUTE</text>
          <rect class="dd-mask" x="468" y="592" width="232" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="468" y="592" width="232" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="476" y="598" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="607" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="584" y="635" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CANCELLED_BY_RIDER_OR_DRIVER</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: ARRIVED">
          <rect class="dd-mask" x="412" y="720" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="720" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="726" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="735" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="763" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ARRIVED</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: NO_SHOW, IN_PROGRESS">
          <rect class="dd-mask" x="316" y="864" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="864" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="870" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="342" y="879" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="392" y="907" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NO_SHOW</text>
          <rect class="dd-mask" x="508" y="864" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="864" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="870" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="879" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="584" y="907" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IN_PROGRESS</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: COMPLETED">
          <rect class="dd-mask" x="412" y="992" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="992" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="998" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="1007" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="1035" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">COMPLETED</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: RATED">
          <rect class="dd-mask" x="412" y="1120" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1120" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="1126" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="1135" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="1163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RATED</text>
        </g>
        <line class="dd-rule" x1="40" y1="1216" x2="920" y2="1216" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1232" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1244" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1252" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1244" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1252" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="1244" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1252" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### State Transitions

| From            | To                  | Trigger                | Side Effects                                  |
| --------------- | ------------------- | ---------------------- | --------------------------------------------- |
| REQUESTED       | MATCHING            | System                 | Start matching timer, calculate upfront price |
| MATCHING        | DRIVER_ASSIGNED     | Match found            | Notify driver, start accept timer (15s)       |
| MATCHING        | CANCELLED_NO_MATCH  | Timeout (2 min)        | Notify rider, no charge                       |
| DRIVER_ASSIGNED | DRIVER_EN_ROUTE     | Driver accepts         | Notify rider, start ETA tracking              |
| DRIVER_ASSIGNED | MATCHING            | Driver rejects/timeout | Re-enter matching pool, exclude driver        |
| DRIVER_EN_ROUTE | ARRIVED             | Driver at pickup       | Notify rider, start wait timer (5 min)        |
| ARRIVED         | IN_PROGRESS         | Rider picked up        | Start metering, begin route tracking          |
| ARRIVED         | NO_SHOW             | Wait timer expires     | Charge cancellation fee, free driver          |
| IN_PROGRESS     | COMPLETED           | Arrive at destination  | Calculate final fare, charge rider            |
| COMPLETED       | RATED               | Rating submitted       | Update driver/rider rating                    |
| Any pre-trip    | CANCELLED_BY_RIDER  | Rider cancels          | Possible cancellation fee                     |
| DRIVER_ASSIGNED | CANCELLED_BY_DRIVER | Driver cancels         | Penalty to driver, re-match                   |

### Timeout Handling

```
State               Timeout    Action
---------           -------    ------
MATCHING            120s       Cancel ride, notify rider
DRIVER_ASSIGNED     15s        Skip driver, try next candidate
DRIVER_EN_ROUTE     15min      Alert ops, check on driver
ARRIVED             5min       Mark NO_SHOW, charge cancel fee
IN_PROGRESS         None       (trip continues until completion)
COMPLETED           24h        Auto-rate 5 stars if no rating
```

### Cancellation Compensation

```
Cancellation Stage          Rider Charged?     Driver Compensated?
------------------          --------------     -------------------
Before matching             No                 N/A
During matching             No                 N/A
After driver assigned       Maybe ($5 fee)     No
Driver en route (< 2min)    No                 No
Driver en route (> 2min)    Yes ($5 fee)       Yes (partial)
Driver arrived + waiting    Yes ($5-10 fee)    Yes (wait time)
```

---

## 4. Location Service

### Driver Location Update Flow

```html preview title="Driver Location Update Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Driver Location Update Flow</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Driver Location Update Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 628" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-ride-sharing-2-2-title 17-ride-sharing-2-2-desc">
        <title id="17-ride-sharing-2-2-title">Driver Location Update Flow</title>
        <desc id="17-ride-sharing-2-2-desc">Architecture diagram for Driver Location Update Flow illustrating relationships across Driver App (every 4s), Location Gateway (Connection Mgr), In-Memory Geospatial Index (Redis GEOADD), Kafka Topic: driver-location and</desc>
        <defs>
          <pattern id="17-ride-sharing-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-ride-sharing-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-ride-sharing-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-ride-sharing-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-ride-sharing-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-ride-sharing-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,116 V 136 H 484 V 180" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-ride-sharing-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,248 V 260 Q 457,268 449,268 H 392 Q 384,268 384,276 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,248 V 276 Q 503,284 511,284 H 604 Q 612,284 612,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 388,396 V 409 Q 388,416 381,416 H 381 Q 374,416 374,423 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 616,396 V 424 Q 616,432 608,432 H 586 Q 578,432 578,440 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,116 V 136 H 484 V 180"/>
        <rect class="dd-mask" x="492" y="152" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="524" y="161" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="382" y="440" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="432" y="449" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PROXIMITY QUERI…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Driver App">
          <rect class="dd-mask" x="404" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver App</text>
          <text class="dd-txt-muted" x="480" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(every 4s)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Location Gateway">
          <rect class="dd-mask" x="404" y="180" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="180" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="186" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="195" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Location Gateway</text>
          <text class="dd-txt-muted" x="480" y="235" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Connection Mgr)</text>
          <text class="dd-wm-accent" x="548" y="242" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: In-Memory Geospatial Index, Kafka Topic">
          <rect class="dd-mask" x="272" y="328" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="272" y="328" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="280" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="298" y="343" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="384" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">In-Memory Geospatial Index</text>
          <text class="dd-txt-muted" x="384" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis GEOADD)</text>
          <rect class="dd-mask" x="536" y="328" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="328" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="612" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Topic</text>
          <text class="dd-txt-muted" x="612" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">driver-location</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Matching Service, Location History">
          <rect class="dd-mask" x="296" y="476" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="476" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="304" y="482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="318" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="374" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Matching Service</text>
          <text class="dd-txt-muted" x="374" y="531" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;Find nearby drivers&#x27;</text>
          <rect class="dd-mask" x="492" y="476" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="492" y="476" width="172" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="500" y="482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="514" y="491" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="578" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Location History</text>
          <text class="dd-txt-muted" x="578" y="531" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(TimescaleDB / InfluxDB)</text>
        </g>
        <line class="dd-rule" x1="40" y1="576" x2="920" y2="576" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="592" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="604" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="604" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="604" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Location Update Payload

```json
{
  "driver_id": "d_abc123",
  "latitude": 37.7749,
  "longitude": -122.4194,
  "heading": 270,
  "speed": 35.5,
  "accuracy": 5.0,
  "timestamp": 1709308800000,
  "trip_id": "t_xyz789",
  "status": "ON_TRIP"
}
```

### Protocol Choice: WebSocket vs UDP

| Factor        | WebSocket                | UDP                        |
| ------------- | ------------------------ | -------------------------- |
| Reliability   | Guaranteed delivery      | May lose packets           |
| Overhead      | TCP + WS framing         | Minimal                    |
| Bidirectional | Yes (server can push)    | Requires separate channel  |
| Firewall      | Works through NAT        | May be blocked             |
| Battery       | Keep-alive needed        | No persistent connection   |
| **Verdict**   | **Preferred for mobile** | Good for internal services |

WebSocket is preferred because:

- Mobile networks handle TCP well, UDP can be blocked
- Bidirectional: server pushes trip assignments back to driver
- Connection state useful for detecting driver going offline

### Geospatial Indexing Approaches

#### Option 1: Geohash

```
Geohash encodes lat/lng into a string where shared prefixes
indicate spatial proximity.

World divided into grid cells:
+---------+---------+---------+---------+
|  9q8y   |  9q8z   |  9q9p   |  9q9r   |
+---------+---------+---------+---------+
|  9q8v   |  9q8w   |  9q9n   |  9q9q   |
+---------+---------+---------+---------+    Precision 4: ~39km x 19km
|  9q8t   |  9q8x   |  9q9j   |  9q9m   |    Precision 5: ~5km x 5km
+---------+---------+---------+---------+    Precision 6: ~1.2km x 0.6km
|  9q8s   |  9q8u   |  9q9h   |  9q9k   |    Precision 7: ~150m x 150m
+---------+---------+---------+---------+

Query "find drivers within 2km":
1. Compute geohash of rider location at precision 6
2. Get 8 neighboring geohashes (handles edge cases)
3. Query all 9 cells for driver locations
4. Filter by exact distance
```

#### Option 2: Google S2 Cells

```
S2 projects Earth onto a cube, then uses Hilbert curve for indexing.

Level 12: ~3.3km x 3.3km  (city blocks)
Level 14: ~800m x 800m    (neighborhood)
Level 16: ~200m x 200m    (block)
Level 18: ~50m x 50m      (intersection)

Advantages:
- No edge effects (unlike geohash)
- Hierarchical covering of arbitrary regions
- Uniform cell sizes at each level
```

#### Option 3: Quadtree

```
Recursively divide space into 4 quadrants:

+-------------------+-------------------+
|                   |                   |
|     NW            |      NE          |
|                   |    +------+------+|
|                   |    |  NE  | NE   ||
|                   |    |  NW  | NE   ||
+---------+---------+    +------+------+|
|         |         |    |  NE  | NE   ||
|   SW    |   SE    |    |  SW  | SE   ||
|         |         |    +------+------+|
|         |         |                   |
+---------+---------+-------------------+

Split when cell contains > MAX_DRIVERS (e.g., 500)
Dense areas get finer granularity automatically
```

#### Comparison

| Approach     | Pros                                   | Cons                                | Best For               |
| ------------ | -------------------------------------- | ----------------------------------- | ---------------------- |
| **Geohash**  | Simple, Redis built-in, prefix search  | Edge effects, non-uniform           | MVP, Redis-based       |
| **S2 Cells** | No edge effects, uniform, hierarchical | Complex library needed              | Production at scale    |
| **Quadtree** | Adaptive density, efficient memory     | Complex rebalancing, in-memory only | Custom in-memory index |

### Redis Geospatial Implementation

```
# Add/update driver location
GEOADD drivers:active -122.4194 37.7749 driver_abc123

# Find drivers within 3km radius
GEOSEARCH drivers:active
  FROMLONLAT -122.4194 37.7749
  BYRADIUS 3 km
  ASC
  COUNT 20
  WITHCOORD
  WITHDIST

# Result:
# 1) driver_abc123, 0.5km, (-122.4180, 37.7760)
# 2) driver_def456, 1.2km, (-122.4210, 37.7700)
# ...

# Remove driver when going offline
ZREM drivers:active driver_abc123

# Shard by city for scalability
GEOADD drivers:sf -122.4194 37.7749 driver_abc123
GEOADD drivers:nyc -73.9857 40.7484 driver_xyz789
```

### Location History Storage (TimescaleDB)

```sql
CREATE TABLE driver_locations (
    driver_id    UUID NOT NULL,
    timestamp    TIMESTAMPTZ NOT NULL,
    location     GEOGRAPHY(Point, 4326),
    heading      SMALLINT,
    speed        REAL,
    accuracy     REAL,
    trip_id      UUID,
    status       VARCHAR(20)
);

-- Convert to TimescaleDB hypertable (auto-partition by time)
SELECT create_hypertable('driver_locations', 'timestamp',
    chunk_time_interval => INTERVAL '1 hour');

-- Compression policy: compress chunks older than 1 day
SELECT add_compression_policy('driver_locations', INTERVAL '1 day');

-- Retention policy: drop data older than 30 days
SELECT add_retention_policy('driver_locations', INTERVAL '30 days');

-- Index for trip replay
CREATE INDEX idx_driver_trip ON driver_locations (trip_id, timestamp);
```

---

## 5. Driver Matching Algorithm

### Simple Nearest-Driver Matching

```
Input:  Rider location (lat, lng), desired vehicle type
Output: Best driver to assign

Algorithm:
1. Query geospatial index for drivers within radius R
   - Start with R = 2km
   - Expand to 5km, then 10km if too few candidates
2. Filter candidates:
   - Status = AVAILABLE (not on trip, not matching)
   - Vehicle type matches request
   - Not in "cooldown" (recently rejected this rider)
3. For each candidate, compute:
   - ETA to pickup (via routing engine, not straight-line)
4. Sort by ETA ascending
5. Offer ride to closest driver (lowest ETA)
6. If driver rejects/times out (15s), offer to next
```

**Problem:** Greedy nearest-match can be globally suboptimal.

```
Example of suboptimality:

    R1 ---- 2km ---- D1 ---- 1km ---- R2

Greedy: Assign D1 to R1 (closest to R1)
Result: R2 has no nearby driver, waits much longer

Optimal: Assign D1 to R2 (1km), find D2 for R1
Result: Both riders served faster overall
```

### Batched Matching (Production Approach)

```html preview title="Batched Matching (Production Approach)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Batched Matching (Production Approach)</title>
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
      max-width: 1144px;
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
    svg { display: block; width: 100%; min-width: 1144px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Batched Matching (Production Approach)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1144 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-ride-sharing-3-3-title 17-ride-sharing-3-3-desc">
        <title id="17-ride-sharing-3-3-title">Batched Matching (Production Approach)</title>
        <desc id="17-ride-sharing-3-3-desc">Architecture diagram for Batched Matching (Production Approach) illustrating relationships across Ride Requests (incoming stream), Batch Collector (2-5 second window), Available Drivers (from geo index), Candidate Genera</desc>
        <defs>
          <pattern id="17-ride-sharing-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-ride-sharing-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-ride-sharing-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-ride-sharing-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-ride-sharing-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-ride-sharing-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 204,98 H 228 V 102 H 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 208,202 H 244 V 206 H 300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 476,94 H 516 Q 524,94 524,102 V 131 Q 524,139 532,139 H 596" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-ride-sharing-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 504,198 H 532 Q 540,198 540,190 V 169 Q 540,161 548,161 H 596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 812,150 H 832 V 146 H 904" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-3-3-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 476,94 H 516 Q 524,94 524,102 V 131 Q 524,139 532,139 H 596"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Ride Requests, Available Drivers">
          <rect class="dd-mask" x="52" y="64" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="52" y="64" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="60" y="70" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="78" y="79" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="128" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ride Requests</text>
          <text class="dd-txt-muted" x="128" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(incoming stream)</text>
          <rect class="dd-mask" x="48" y="168" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="48" y="168" width="160" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="56" y="174" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="74" y="183" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="128" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Available Drivers</text>
          <text class="dd-txt-muted" x="128" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(from geo index)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Batch Collector, Candidate Generator">
          <rect class="dd-mask" x="324" y="64" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="324" y="64" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="332" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="346" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="400" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Batch Collector</text>
          <text class="dd-txt-muted" x="400" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(2-5 second window)</text>
          <rect class="dd-mask" x="300" y="168" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="300" y="168" width="204" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="308" y="174" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="326" y="183" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="402" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Candidate Generator</text>
          <text class="dd-txt-muted" x="402" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(find nearby for each request)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Bipartite Matching Engine">
          <rect class="dd-mask" x="596" y="112" width="216" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="596" y="112" width="216" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="604" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="620" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="704" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bipartite Matching Engine</text>
          <text class="dd-txt-muted" x="704" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Hungarian / Min-Cost Flow)</text>
          <text class="dd-wm-accent" x="804" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Optimal Assignments">
          <rect class="dd-mask" x="904" y="112" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="904" y="112" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="912" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="926" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="996" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Optimal Assignments</text>
          <text class="dd-txt-muted" x="996" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(minimize total wait time)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1104" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="340" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="150" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="260" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="375" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

#### Bipartite Matching Formulation

```
Riders:  {R1, R2, R3, R4}
Drivers: {D1, D2, D3, D4, D5}

Cost matrix (ETA in minutes):
         D1    D2    D3    D4    D5
    R1 [ 3     7     INF   5     INF ]
    R2 [ 5     2     8     INF   4   ]
    R3 [ INF   6     3     4     INF ]
    R4 [ 4     INF   INF   7     2   ]

INF = driver too far (> radius threshold)

Goal: Find assignment minimizing total ETA
      Subject to: each rider gets at most 1 driver
                  each driver gets at most 1 rider

Solution (Hungarian Algorithm):
    R1 -> D1 (3 min)
    R2 -> D2 (2 min)
    R3 -> D3 (3 min)
    R4 -> D5 (2 min)
    Total: 10 minutes

Greedy would give:
    R2 -> D2 (2 min)  -- D2 closest to R2
    R3 -> D3 (3 min)  -- D3 closest to R3
    R1 -> D1 (3 min)  -- D1 closest to R1
    R4 -> D5 (2 min)
    Total: 10 minutes  (same here, but differs in complex cases)
```

#### Hungarian Algorithm

```
Time complexity: O(n^3) for n x n matrix
For our scale:  batch of 50-100 requests
                50-500 candidate drivers per batch
                Runs in < 10ms

Steps:
1. Subtract row minimums from cost matrix
2. Subtract column minimums
3. Cover all zeros with minimum number of lines
4. If lines == n, optimal assignment found
5. Otherwise, adjust matrix and repeat
```

### Matching Criteria (Weighted Score)

```
Score(rider, driver) = w1 * ETA_score
                     + w2 * Rating_score
                     + w3 * AcceptRate_score
                     + w4 * VehicleMatch_score

Where:
  w1 = 0.50  (ETA is most important)
  w2 = 0.15  (driver rating: 4.5+ preferred)
  w3 = 0.15  (high acceptance rate preferred)
  w4 = 0.20  (exact vehicle match)

  ETA_score = 1 - (ETA / MAX_ETA)   [normalized 0-1]
  Rating_score = (rating - 3.0) / 2.0
  AcceptRate_score = acceptance_rate  [already 0-1]
  VehicleMatch_score = 1.0 if exact match, 0.5 if upgrade, 0.0 if no match
```

### Re-matching on Rejection

```
Driver rejects ride request:

1. Remove driver from candidate pool
2. Add "cooldown" for this (rider, driver) pair (30 min)
3. Check if batch window still open:
   a. Yes -> Add request back to batch, re-run matching
   b. No  -> Fall back to greedy next-best driver
4. If 3 consecutive rejections:
   - Expand search radius by 2x
   - Re-compute surge (demand clearly high)
5. If no driver found within 2 minutes:
   - Notify rider "No drivers available"
   - Offer to keep searching or cancel
```

---

## 6. Pricing & Surge Pricing

### Base Fare Calculation

```
fare = base_fare
     + (per_mile_rate * distance_miles)
     + (per_minute_rate * duration_minutes)
     + booking_fee
     + tolls
     + surge_multiplier_adjustment

Example (UberX in San Francisco):
  base_fare       = $2.55
  per_mile_rate   = $1.75
  per_minute_rate = $0.35
  booking_fee     = $2.75
  minimum_fare    = $7.20

  Trip: 5.2 miles, 18 minutes, no surge, $3.50 toll

  fare = $2.55 + (1.75 * 5.2) + (0.35 * 18) + $2.75 + $3.50
       = $2.55 + $9.10 + $6.30 + $2.75 + $3.50
       = $24.20
```

### Surge Pricing Pipeline

```html preview title="Surge Pricing Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Surge Pricing Pipeline</title>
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
      max-width: 1600px;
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
    svg { display: block; width: 100%; min-width: 1600px; }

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
    <h1>Surge Pricing Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1600 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-ride-sharing-4-4-title 17-ride-sharing-4-4-desc">
        <title id="17-ride-sharing-4-4-title">Surge Pricing Pipeline</title>
        <desc id="17-ride-sharing-4-4-desc">Architecture diagram for Surge Pricing Pipeline illustrating relationships across Location Updates (driver stream), Supply Counter per Geohash Cell, Ride Requests (rider stream), Demand Counter per Geohash Cell and 4 rel</desc>
        <defs>
          <pattern id="17-ride-sharing-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-ride-sharing-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-ride-sharing-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-ride-sharing-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-ride-sharing-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-ride-sharing-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 200,98 H 220 V 102 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 200,202 H 236 V 206 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-4-4-arrow)"/>
        <path class="dd-line-accent" d="M 444,94 H 456 Q 464,94 464,102 V 131 Q 464,139 472,139 H 536" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-ride-sharing-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,198 H 472 Q 480,198 480,190 V 169 Q 480,161 488,161 H 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 688,150 H 705 Q 708,150 708,147 V 147 Q 708,144 711,144 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 984,156 H 996 Q 1004,156 1004,148 V 144 Q 1004,136 1012,136 H 1076" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 1264,153 H 1281 Q 1284,153 1284,150 V 149 Q 1284,146 1287,146 H 1356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-4-4-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 444,94 H 456 Q 464,94 464,102 V 131 Q 464,139 472,139 H 536"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Location Updates, Ride Requests">
          <rect class="dd-mask" x="48" y="64" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="64" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="70" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="74" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="124" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Location Updates</text>
          <text class="dd-txt-muted" x="124" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(driver stream)</text>
          <rect class="dd-mask" x="48" y="168" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="48" y="168" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="56" y="174" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="74" y="183" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="124" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ride Requests</text>
          <text class="dd-txt-muted" x="124" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(rider stream)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Supply Counter, Demand Counter">
          <rect class="dd-mask" x="292" y="64" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="64" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Supply Counter</text>
          <text class="dd-txt-muted" x="368" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">per Geohash Cell</text>
          <rect class="dd-mask" x="292" y="168" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="168" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Demand Counter</text>
          <text class="dd-txt-muted" x="368" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">per Geohash Cell</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Supply/Demand">
          <rect class="dd-mask" x="536" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="536" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="544" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="560" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="612" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Supply/Demand</text>
          <text class="dd-txt-muted" x="612" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ratio Calculator</text>
          <text class="dd-wm-accent" x="680" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Surge Multiplier Engine">
          <rect class="dd-mask" x="780" y="116" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="116" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="882" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Surge Multiplier Engine</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Smoothing &amp; Cap Logic">
          <rect class="dd-mask" x="1076" y="116" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1076" y="116" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1084" y="122" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1102" y="131" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="1170" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Smoothing &amp; Cap Logic</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Pricing Service Cache (Redis)">
          <rect class="dd-mask" x="1356" y="112" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1356" y="112" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1364" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1382" y="127" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1450" y="150" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pricing Service Cache</text>
          <text class="dd-txt-ink" x="1450" y="165" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Redis)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1560" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="340" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Surge Multiplier Calculation

```
For each geohash cell (precision 6, ~1km x 1km):

  supply = count of available drivers in cell
  demand = count of ride requests in last 5 minutes

  ratio = demand / max(supply, 1)

  Surge multiplier table:
  ratio < 1.0   -> multiplier = 1.0x  (no surge)
  ratio 1.0-1.5 -> multiplier = 1.2x
  ratio 1.5-2.0 -> multiplier = 1.5x
  ratio 2.0-3.0 -> multiplier = 1.8x
  ratio 3.0-4.0 -> multiplier = 2.2x
  ratio 4.0-5.0 -> multiplier = 2.8x
  ratio > 5.0   -> multiplier = 3.5x  (capped)

Smoothing (prevent price cliff):
  new_multiplier = 0.7 * current_multiplier + 0.3 * calculated_multiplier
  (Exponential moving average, updates every 2 minutes)

  This prevents:
  - Sudden 1.0x -> 3.0x jumps
  - Rapid oscillation between surge levels
```

### Surge Price Cap & Transparency

```
Rules:
1. Maximum surge multiplier: 3.5x (configurable per city)
2. Rider must confirm surge before requesting
3. Display estimated fare range prominently
4. Surge notification: "Prices are higher due to increased demand"
5. No surge for trips from hospitals or disaster zones

Anti-abuse:
- Drivers cannot see surge map (prevents artificial supply reduction)
- Surge based on actual ride requests, not app opens
- Minimum duration for surge (prevent flash surges)
```

### Upfront Pricing

```
Instead of metered fare, show fixed price before trip:

1. Rider enters pickup + destination
2. System calculates:
   a. Route via routing engine
   b. Estimated distance + time
   c. Current surge multiplier
   d. Tolls on route
3. Display: "Your trip will cost $24.20"
4. Price is locked at request time

Adjustment scenarios:
- Rider changes destination mid-trip -> recalculate
- Major route deviation (road closure) -> recalculate
- Long stop requested by rider -> add wait charges
- Toll differences -> adjust at completion
```

---

## 7. ETA Estimation

### ETA Components

```
Two types of ETA:

1. Pickup ETA: Time for driver to reach rider
   - Computed by routing engine
   - Uses real-time traffic data
   - Updated every 30 seconds while driver en route

2. Trip ETA: Estimated duration of the trip
   - Pre-computed for upfront pricing
   - Updated during trip based on actual progress
   - Shown to rider as "arrival at destination"
```

### Routing Engine

```
+-------------------+      +------------------+
| Map Data          | ---> | Road Graph       |
| (OpenStreetMap /  |      | (Weighted Edges) |
| Licensed Maps)    |      +--------+---------+
+-------------------+               |
                                    v
+-------------------+      +--------+---------+
| Real-Time Traffic | ---> | Edge Weight      |
| (speed data from  |      | Adjustment       |
| driver locations) |      +--------+---------+
+-------------------+               |
                                    v
                            +-------+--------+
                            | Shortest Path  |
                            | (Dijkstra /    |
                            |  A* / CH)      |
                            +-------+--------+
                                    |
                                    v
                            +-------+--------+
                            | Route + ETA    |
                            +----------------+

Algorithms:
- Dijkstra: O(V log V), exact, slow for large graphs
- A*: Faster with heuristic, good for point-to-point
- Contraction Hierarchies (CH): Pre-processed, < 1ms query
  (Used by OSRM, Google Maps)
```

### ML-Based ETA Prediction

```
Features:
- Route distance
- Number of turns
- Time of day (rush hour vs off-peak)
- Day of week
- Weather conditions
- Historical speed on route segments
- Current traffic congestion level
- Special events nearby
- Construction zones

Model: Gradient Boosted Trees or Neural Network
Training data: Millions of completed trips with actual duration
Output: Predicted trip duration (with confidence interval)

Example prediction:
  Routing engine ETA: 22 minutes
  ML model adjustment: +3 minutes (rush hour pattern)
  Final ETA: 25 minutes
  Confidence: 80% chance between 22-28 minutes
```

### Continuous ETA Updates

```
During trip:
1. Every 30 seconds, recalculate remaining ETA
2. Compare with original estimate
3. If deviation > 20%, notify rider
4. Factors for update:
   - Actual position on route
   - Current speed vs expected speed
   - Updated traffic ahead
   - Remaining distance

During driver en route to pickup:
1. Every 15 seconds, update pickup ETA
2. Show live countdown to rider
3. Detect if driver is going wrong way
4. Alert if ETA increases significantly
```

---

## 8. Data Model

### Core Tables

```sql
-- Users (riders and drivers share a base)
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    phone           VARCHAR(20) UNIQUE NOT NULL,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    profile_photo   VARCHAR(500),
    user_type       VARCHAR(10) NOT NULL,  -- 'rider', 'driver', 'both'
    rating          DECIMAL(3,2) DEFAULT 5.00,
    total_ratings   INTEGER DEFAULT 0,
    status          VARCHAR(20) DEFAULT 'active',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Driver-specific details
CREATE TABLE driver_profiles (
    driver_id           UUID PRIMARY KEY REFERENCES users(id),
    license_number      VARCHAR(50) NOT NULL,
    license_expiry      DATE NOT NULL,
    background_check    VARCHAR(20) DEFAULT 'pending',
    onboarding_status   VARCHAR(20) DEFAULT 'incomplete',
    is_online           BOOLEAN DEFAULT FALSE,
    current_location    GEOGRAPHY(Point, 4326),
    current_city_id     UUID REFERENCES cities(id),
    acceptance_rate     DECIMAL(5,2) DEFAULT 100.00,
    cancellation_rate   DECIMAL(5,2) DEFAULT 0.00,
    total_trips         INTEGER DEFAULT 0,
    verified_at         TIMESTAMPTZ
);

-- Vehicles
CREATE TABLE vehicles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id       UUID NOT NULL REFERENCES users(id),
    make            VARCHAR(50) NOT NULL,
    model           VARCHAR(50) NOT NULL,
    year            SMALLINT NOT NULL,
    color           VARCHAR(30) NOT NULL,
    license_plate   VARCHAR(20) NOT NULL,
    vehicle_type    VARCHAR(20) NOT NULL,  -- 'economy', 'comfort', 'xl', 'luxury'
    capacity        SMALLINT NOT NULL DEFAULT 4,
    is_active       BOOLEAN DEFAULT TRUE,
    insurance_expiry DATE NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Trips (core entity with state machine)
CREATE TABLE trips (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rider_id            UUID NOT NULL REFERENCES users(id),
    driver_id           UUID REFERENCES users(id),
    vehicle_id          UUID REFERENCES vehicles(id),
    status              VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    vehicle_type        VARCHAR(20) NOT NULL,

    -- Locations
    pickup_location     GEOGRAPHY(Point, 4326) NOT NULL,
    pickup_address      VARCHAR(500),
    dropoff_location    GEOGRAPHY(Point, 4326) NOT NULL,
    dropoff_address     VARCHAR(500),

    -- Route
    estimated_distance  DECIMAL(10,2),     -- km
    actual_distance     DECIMAL(10,2),
    estimated_duration  INTEGER,           -- seconds
    actual_duration     INTEGER,
    route_polyline      TEXT,              -- encoded polyline

    -- Timing
    requested_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    matched_at          TIMESTAMPTZ,
    driver_accepted_at  TIMESTAMPTZ,
    driver_arrived_at   TIMESTAMPTZ,
    trip_started_at     TIMESTAMPTZ,
    trip_completed_at   TIMESTAMPTZ,

    -- Pricing
    base_fare           DECIMAL(10,2),
    distance_fare       DECIMAL(10,2),
    time_fare           DECIMAL(10,2),
    surge_multiplier    DECIMAL(4,2) DEFAULT 1.00,
    tolls               DECIMAL(10,2) DEFAULT 0.00,
    booking_fee         DECIMAL(10,2),
    estimated_fare      DECIMAL(10,2),
    actual_fare         DECIMAL(10,2),
    tip_amount          DECIMAL(10,2) DEFAULT 0.00,

    -- Cancellation
    cancelled_at        TIMESTAMPTZ,
    cancelled_by        VARCHAR(10),       -- 'rider', 'driver', 'system'
    cancellation_reason VARCHAR(200),
    cancellation_fee    DECIMAL(10,2) DEFAULT 0.00,

    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_trips_rider ON trips(rider_id, created_at DESC);
CREATE INDEX idx_trips_driver ON trips(driver_id, created_at DESC);
CREATE INDEX idx_trips_status ON trips(status) WHERE status NOT IN ('COMPLETED', 'RATED', 'CANCELLED_BY_RIDER');

-- Payments
CREATE TABLE payments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id         UUID NOT NULL REFERENCES trips(id),
    rider_id        UUID NOT NULL REFERENCES users(id),
    amount          DECIMAL(10,2) NOT NULL,
    currency        VARCHAR(3) DEFAULT 'USD',
    payment_method  VARCHAR(20) NOT NULL,  -- 'credit_card', 'debit', 'wallet'
    payment_type    VARCHAR(20) NOT NULL,  -- 'pre_auth', 'charge', 'refund', 'tip'
    status          VARCHAR(20) NOT NULL,  -- 'pending', 'authorized', 'captured', 'failed', 'refunded'
    stripe_id       VARCHAR(100),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Ratings
CREATE TABLE ratings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id         UUID NOT NULL REFERENCES trips(id),
    rater_id        UUID NOT NULL REFERENCES users(id),
    rated_id        UUID NOT NULL REFERENCES users(id),
    rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment         TEXT,
    tags            VARCHAR(50)[],  -- ['clean_car', 'good_music', 'safe_driving']
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(trip_id, rater_id)
);

-- Driver availability / shift tracking
CREATE TABLE driver_sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id       UUID NOT NULL REFERENCES users(id),
    city_id         UUID NOT NULL REFERENCES cities(id),
    went_online_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    went_offline_at TIMESTAMPTZ,
    total_online    INTEGER,  -- seconds
    trips_completed INTEGER DEFAULT 0,
    earnings        DECIMAL(10,2) DEFAULT 0.00
);

-- Cities / Regions
CREATE TABLE cities (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    country         VARCHAR(2) NOT NULL,
    timezone        VARCHAR(50) NOT NULL,
    currency        VARCHAR(3) NOT NULL,
    center_location GEOGRAPHY(Point, 4326),
    bounding_box    GEOGRAPHY(Polygon, 4326),
    is_active       BOOLEAN DEFAULT TRUE
);

-- Pricing configuration per city
CREATE TABLE pricing_configs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id             UUID NOT NULL REFERENCES cities(id),
    vehicle_type        VARCHAR(20) NOT NULL,
    base_fare           DECIMAL(10,2) NOT NULL,
    per_mile_rate       DECIMAL(10,4) NOT NULL,
    per_minute_rate     DECIMAL(10,4) NOT NULL,
    booking_fee         DECIMAL(10,2) NOT NULL,
    minimum_fare        DECIMAL(10,2) NOT NULL,
    cancellation_fee    DECIMAL(10,2) NOT NULL,
    max_surge           DECIMAL(4,2) DEFAULT 3.50,
    effective_from      TIMESTAMPTZ NOT NULL,
    effective_to        TIMESTAMPTZ,
    UNIQUE(city_id, vehicle_type, effective_from)
);
```

---

## 9. Real-Time Communication

### WebSocket Architecture

```
+-------------+         +-------------------+         +-------------+
| Rider App   | <--WS-->| WebSocket Gateway | <--WS-->| Driver App  |
+-------------+         +--------+----------+         +-------------+
                                 |
                    +------------+------------+
                    |                         |
             +------v------+          +------v------+
             | Connection  |          | Message     |
             | Manager     |          | Router      |
             | (user->conn |          | (topic-based|
             |  mapping)   |          |  pub/sub)   |
             +------+------+          +------+------+
                    |                         |
                    v                         v
             +------+------+          +------+------+
             | Redis        |          | Kafka       |
             | (connection  |          | (event      |
             |  registry)   |          |  source)    |
             +--------------+          +-------------+
```

### WebSocket Message Types

```json
// Driver -> Server: Location update
{
  "type": "LOCATION_UPDATE",
  "data": {
    "lat": 37.7749,
    "lng": -122.4194,
    "heading": 270,
    "speed": 35.5
  }
}

// Server -> Rider: Driver location (during trip)
{
  "type": "DRIVER_LOCATION",
  "data": {
    "trip_id": "t_xyz789",
    "lat": 37.7749,
    "lng": -122.4194,
    "heading": 270,
    "eta_seconds": 180
  }
}

// Server -> Driver: New ride request
{
  "type": "RIDE_REQUEST",
  "data": {
    "trip_id": "t_abc123",
    "pickup": { "lat": 37.77, "lng": -122.42, "address": "123 Market St" },
    "dropoff": { "lat": 37.78, "lng": -122.40, "address": "456 Mission St" },
    "estimated_fare": 24.20,
    "estimated_distance_km": 3.2,
    "surge_multiplier": 1.5,
    "accept_timeout_seconds": 15
  }
}

// Server -> Rider: Trip status change
{
  "type": "TRIP_STATUS",
  "data": {
    "trip_id": "t_abc123",
    "status": "DRIVER_EN_ROUTE",
    "driver": {
      "name": "John",
      "rating": 4.85,
      "vehicle": "Black Toyota Camry",
      "plate": "ABC1234",
      "photo_url": "..."
    },
    "eta_seconds": 300
  }
}

// Driver -> Server: Accept/reject ride
{
  "type": "RIDE_RESPONSE",
  "data": {
    "trip_id": "t_abc123",
    "action": "ACCEPT"
  }
}
```

### Real-Time Event Flow

```html preview title="Real-Time Event Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Real-Time Event Flow</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Real-Time Event Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 892" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-ride-sharing-5-5-title 17-ride-sharing-5-5-desc">
        <title id="17-ride-sharing-5-5-title">Real-Time Event Flow</title>
        <desc id="17-ride-sharing-5-5-desc">Sequence diagram for Real-Time Event Flow illustrating relationships across Rider App, API Gateway, Ride Service, Matching Service and 1 related components.</desc>
        <defs>
          <pattern id="17-ride-sharing-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-ride-sharing-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-ride-sharing-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-ride-sharing-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-ride-sharing-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-ride-sharing-5-5-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="92" x2="110" y2="816" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="290" y1="92" x2="290" y2="816" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="470" y1="92" x2="470" y2="816" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="652" y1="92" x2="652" y2="816" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="834" y1="92" x2="834" y2="816" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Rider App to API Gateway">
          <line class="dd-line-link" x1="110" y1="136" x2="290" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#17-ride-sharing-5-5-arrow-link)"/>
          <rect class="dd-mask" x="160" y="117" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQUEST RIDE</text>
          <line class="dd-line-muted" x1="290" y1="184" x2="470" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="344" y="165" width="72" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATE TRIP</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Ride Service to Matching Service">
          <line class="dd-line-muted" x1="470" y1="232" x2="652" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="527" y="213" width="68" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="561" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FIND MATCH</text>
          <path class="dd-line-muted" d="M 652 280 H 688 V 304 H 654" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="696" y="286" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="744" y="295" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUERY GEO INDEX</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Matching Service to Ride Service">
          <line class="dd-line-muted" x1="652" y1="336" x2="470" y2="336" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="525" y="317" width="72" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="561" y="326" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BEST DRIVER</text>
          <line class="dd-line-muted" x1="470" y1="384" x2="290" y2="384" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="330" y="365" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="374" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STATUS: MATCHING</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: API Gateway to Rider App">
          <line class="dd-line-muted" x1="290" y1="432" x2="110" y2="432" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="160" y="413" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="200" y="422" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WS: MATCHING</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Ride Service to Driver App">
          <line class="dd-line-muted" x1="470" y1="480" x2="834" y2="480" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="511" y="461" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="561" y="470" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WS: RIDE REQUEST</text>
          <line class="dd-line-muted" x1="834" y1="528" x2="470" y2="528" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="527" y="509" width="68" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="561" y="518" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WS: ACCEPT</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Ride Service to API Gateway">
          <line class="dd-line-muted" x1="470" y1="576" x2="290" y2="576" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="318" y="557" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="566" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STATUS: DRIVER ASSI…</text>
          <line class="dd-line-muted" x1="290" y1="624" x2="110" y2="624" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="142" y="605" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="200" y="614" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WS: DRIVER ASSIGNED</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Driver App to Ride Service">
          <line class="dd-line-muted" x1="834" y1="672" x2="470" y2="672" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="499" y="653" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="561" y="662" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WS: LOCATION UPDATE…</text>
          <line class="dd-line-muted" x1="470" y1="720" x2="290" y2="720" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
          <rect class="dd-mask" x="330" y="701" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="710" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORWARD LOCATION</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: API Gateway to Rider App">
          <line class="dd-line-accent" x1="290" y1="768" x2="110" y2="768" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-ride-sharing-5-5-arrow-accent)"/>
          <rect class="dd-mask" x="142" y="749" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="200" y="758" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WS: DRIVER LOCATION</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rider App</text>
        <rect class="dd-mask" x="220" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="220" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="228" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="244" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="290" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        <rect class="dd-mask" x="400" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="400" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="408" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="424" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="470" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ride Service</text>
        <rect class="dd-mask" x="580" y="32" width="144" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="32" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="588" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="602" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="652" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Matching Service</text>
        <rect class="dd-mask" x="764" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="764" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="772" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="788" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="834" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver App</text>
        <line class="dd-rule" x1="40" y1="840" x2="920" y2="840" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="856" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="872" x2="68" y2="872" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#17-ride-sharing-5-5-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="875" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="872" x2="212" y2="872" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#17-ride-sharing-5-5-arrow)"/>
        <text class="dd-txt-muted" x="220" y="875" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="872" x2="352" y2="872" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-ride-sharing-5-5-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="875" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Push Notifications (Fallback)

```
When WebSocket is disconnected (app in background):

Trip Events -> Notification Service -> APNs (iOS) / FCM (Android)

Notification triggers:
- Driver found (high priority)
- Driver arriving (high priority)
- Trip completed (normal priority)
- Receipt ready (normal priority)
- Surge pricing alert (normal priority)
- Promo code available (low priority)
```

---

## 10. Payment Integration

### Payment Flow

```
+-------------------------------------------------------------------+
|                        PAYMENT LIFECYCLE                          |
+-------------------------------------------------------------------+

1. RIDE REQUESTED
   +----------+     +-----------+     +----------+
   | Rider    | --> | Payment   | --> | Stripe   |
   | requests |     | Service   |     | Pre-Auth |
   | ride     |     | pre-auth  |     | $50 hold |
   +----------+     +-----------+     +----------+

2. TRIP IN PROGRESS
   (No payment action, meter running)

3. TRIP COMPLETED
   +-----------+     +-----------+     +----------+
   | Ride Svc  | --> | Payment   | --> | Stripe   |
   | sends     |     | Service   |     | Capture  |
   | final fare|     | capture   |     | $24.20   |
   +-----------+     +-----------+     +----------+

   Release remaining hold: $50 - $24.20 = $25.80

4. TIP (within 24 hours)
   +----------+     +-----------+     +----------+
   | Rider    | --> | Payment   | --> | Stripe   |
   | adds tip |     | Service   |     | Charge   |
   | $5.00    |     | new charge|     | $5.00    |
   +----------+     +-----------+     +----------+

5. DRIVER PAYOUT (weekly batch)
   +----------+     +-----------+     +-----------+
   | Payout   | --> | Calculate | --> | Stripe    |
   | Scheduler|     | earnings  |     | Connect   |
   | (weekly) |     | - fees    |     | Transfer  |
   +----------+     +-----------+     +-----------+
```

### Payment Failure Handling

```
Scenario: Payment fails mid-trip

1. Pre-auth fails at ride request:
   -> Block ride request
   -> Prompt rider to update payment method
   -> Retry with new method

2. Capture fails at trip completion:
   -> Trip still marked COMPLETED
   -> Retry capture 3 times with exponential backoff
   -> If all fail: mark payment as PENDING
   -> Add to "failed payment" queue
   -> Send rider notification to update payment
   -> Block future rides until resolved
   -> After 7 days: send to collections

3. Mid-trip card declined:
   -> Not possible (pre-authorized)
   -> Pre-auth covers estimated fare + buffer

Buffer strategy:
  pre_auth_amount = estimated_fare * 1.5 + $20
  (covers surge increase, route deviation, tips)
```

### Fare Split

```
Rider requests split with 2 friends:

1. Rider shares trip invite link
2. Friends accept and add payment method
3. At completion:
   Total fare: $30.00
   Split: $10.00 each to 3 riders
4. Three separate charges processed
5. If one payment fails:
   -> Charge remaining to primary rider
   -> Create debt record for failed payer
```

### Driver Payout Calculation

```
Weekly earnings example:

  Gross fares:           $1,500.00
  Platform commission:   -$375.00   (25%)
  Tips:                  +$120.00
  Surge bonus:           +$45.00
  Quest bonus:           +$50.00    (complete 80 trips)
  Tolls reimbursed:      +$32.00
  --------------------------------
  Net payout:            $1,372.00

  Payout via: Stripe Connect (instant or weekly)
```

---

## 11. Safety Features

### SOS Button

```
+----------+     +-----------+     +------------------+
| SOS      | --> | Safety    | --> | Emergency        |
| Button   |     | Service   |     | Services (911)   |
| pressed  |     |           |     +------------------+
+----------+     |           |
                 |           | --> +------------------+
                 |           |     | Emergency        |
                 |           |     | Contacts         |
                 |           |     | (SMS + Location) |
                 |           |     +------------------+
                 |           |
                 |           | --> +------------------+
                 |           |     | Ops Dashboard    |
                 |           |     | (real-time alert)|
                 +-----------+     +------------------+

SOS triggers:
1. Call local emergency number (911)
2. Send current GPS location to designated contacts
3. Start audio recording
4. Alert Uber safety team
5. Share live trip details with responders
```

### Trip Sharing

```
Rider shares trip with 3 contacts:

Shared information:
- Driver name, photo, vehicle details, license plate
- Real-time GPS location on map
- ETA to destination
- Route being taken
- Link expires after trip ends + 30 minutes

Implementation:
- Generate unique sharing URL
- WebSocket feed for real-time tracking
- No authentication needed for viewers
- Rate limit: 10 viewers per trip
```

### Verification

```
Driver verification:
  - Government ID check
  - Background check (criminal, driving record)
  - Vehicle inspection
  - Insurance verification
  - Selfie match with profile photo (periodic)
  - Real-time face check before going online

Rider verification:
  - Phone number verification (OTP)
  - Payment method verification
  - Email verification
  - Photo ID for certain ride types
```

---

## 12. Supply Positioning (Demand Forecasting)

### Demand Prediction System

```
+-------------------+     +---------------------+     +------------------+
| Historical Data   | --> | Feature Engineering | --> | ML Model         |
| - Past rides      |     | - Time features     |     | (Gradient Boost  |
| - Events calendar |     | - Location features |     |  / LSTM)         |
| - Weather data    |     | - Weather features  |     +--------+---------+
| - Holiday data    |     | - Event features    |              |
+-------------------+     +---------------------+     +--------v---------+
                                                      | Demand Heatmap   |
                                                      | per Geohash Cell |
                                                      | per 15-min Slot  |
                                                      +--------+---------+
                                                               |
                          +---------------------+     +--------v---------+
                          | Driver Incentive    | <-- | Supply Gap       |
                          | Engine              |     | Analysis         |
                          | (Surge zones,       |     | (Demand - Supply |
                          |  Quest bonuses)     |     |  per cell)       |
                          +---------------------+     +------------------+
```

### Demand Heatmap

```
San Francisco at 5:00 PM Friday:

            Financial    SoMa    Mission    Castro    Sunset
            District
  Demand:   [  HIGH  ] [ HIGH ] [ MEDIUM ] [  LOW  ] [  LOW  ]
  Supply:   [ MEDIUM ] [  LOW ] [ MEDIUM ] [ MEDIUM] [ HIGH ]
  Gap:      [  +40%  ] [ +80% ] [   0%   ] [ -30%  ] [ -60% ]
  Action:   [  Surge ] [SURGE!] [  None  ] [Repos. ] [Repos. ]

  +--------+--------+--------+--------+--------+
  |  1.5x  |  2.2x  |  1.0x  |  1.0x  |  1.0x  |
  | $$ 23  | $$$ 18 |    15  |    12  |     8  | (available drivers)
  |    38  |    45  |    15  |     5  |     2  | (pending requests)
  +--------+--------+--------+--------+--------+
  |  1.2x  |  1.8x  |  1.0x  |  1.0x  |  1.0x  |
  |    18  |    12  |    20  |     8  |     5  |
  |    22  |    30  |    18  |     6  |     3  |
  +--------+--------+--------+--------+--------+

  Legend: Top = surge multiplier
          Middle = available drivers
          Bottom = pending requests in last 5 min
```

### Driver Repositioning Incentives

```
Shown on driver app:

  "Drive to SoMa district for higher earnings!"
  - Current surge: 2.2x
  - Predicted demand: High for next 2 hours
  - Estimated additional earnings: +$15/hour

Incentive types:
1. Surge pricing (natural market signal)
2. Boost zones ($3-$10 extra per trip in target area)
3. Quest bonuses (complete X trips in Y hours)
4. Consecutive trip bonuses
5. Guaranteed hourly minimum in target area
```

### ML Features for Demand Prediction

```
Temporal features:
  - Hour of day (0-23)
  - Day of week (0-6)
  - Month (1-12)
  - Is holiday (bool)
  - Minutes since last major event ended

Spatial features:
  - Geohash cell ID
  - Proximity to POIs (airports, stadiums, bars)
  - Neighborhood type (residential, commercial, entertainment)
  - Historical avg demand for this cell + time

External features:
  - Weather (rain, snow, temperature)
  - Scheduled events (concerts, sports)
  - Public transit disruptions
  - School/university schedule

Lag features:
  - Demand in this cell 15min ago
  - Demand in this cell same time yesterday
  - Demand in this cell same time last week
```

---

## 13. Scaling

### Location Service Scaling

```
Challenge: 500,000 location updates/sec

Strategy: Shard by geographic region

+-------------------+     +--------------------+
| Driver Location   | --> | Geohash Router     |
| Update (lat, lng) |     | (extract prefix)   |
+-------------------+     +---------+----------+
                                    |
              +---------------------+---------------------+
              |                     |                     |
     +--------v--------+  +--------v--------+  +---------v-------+
     | Shard: West US   |  | Shard: East US   |  | Shard: Europe   |
     | (geohash 9q*)    |  | (geohash dr*)    |  | (geohash gc*)   |
     |                  |  |                  |  |                 |
     | Redis Cluster    |  | Redis Cluster    |  | Redis Cluster   |
     | 100K updates/s   |  | 200K updates/s   |  | 150K updates/s  |
     +-----------------+  +-----------------+  +-----------------+

Each shard:
  - 3 Redis nodes (1 primary, 2 replicas)
  - Handles GEOADD + GEOSEARCH for its region
  - Independent scaling based on driver density

Cross-region queries (rare):
  - Scatter-gather across relevant shards
  - Merge results by distance
  - Only needed for border areas
```

### Matching Service Partitioning

```
Partition by city (natural isolation):

+-------------+     +---+     +-----------------+
| SF Requests | --> |   | --> | SF Matcher      |
+-------------+    |   |    | (batched matching|
                    | K |    | per 2s window)  |
+-------------+    | a |    +-----------------+
| NYC Requests| --> | f |
+-------------+    | k | --> +-----------------+
                    | a |    | NYC Matcher     |
+-------------+    |   |    +-----------------+
| LA Requests | --> |   |
+-------------+    +---+ --> +-----------------+
                              | LA Matcher      |
                              +-----------------+

Benefits:
- City-level isolation (one city's spike doesn't affect others)
- Independent scaling per city
- Local optimization (different surge, pricing per city)
- Data locality (drivers rarely cross city boundaries)
```

### Kafka Event Streaming

```
Topics:
  driver-location-updates    (500K msgs/sec, partitioned by geohash)
  ride-requests              (500 msgs/sec, partitioned by city)
  ride-status-changes        (2K msgs/sec, partitioned by trip_id)
  payment-events             (500 msgs/sec, partitioned by trip_id)
  driver-availability        (10K msgs/sec, partitioned by driver_id)
  surge-updates              (100 msgs/sec, partitioned by geohash)
  analytics-events           (50K msgs/sec, partitioned by event_type)

Partition strategy:
  driver-location-updates: 256 partitions (by geohash prefix)
    - Consumer groups: location-indexer, analytics, ETA-service
  ride-requests: 64 partitions (by city_id)
    - Consumer groups: matcher, pricing, notification
```

### Database Sharding Strategy

```
Trips table: Shard by rider_id (hash-based)
  - Most queries are "my trip history" (by rider)
  - Driver queries use secondary index or separate read replica

  Shard 0: rider_id hash % 16 == 0
  Shard 1: rider_id hash % 16 == 1
  ...
  Shard 15: rider_id hash % 16 == 15

Driver profiles: Shard by city_id (range-based)
  - Most queries are within a city
  - Driver search is always city-scoped

Location history: Partitioned by time (TimescaleDB)
  - Automatic hourly chunks
  - Old chunks compressed then dropped
  - No explicit sharding needed (time is natural partition)

Payments: Shard by trip_id
  - Payment always queried in context of a trip
  - Consistent with trip sharding
```

### City-Level Isolation

```
Each city operates as a semi-independent unit:

+------------------------------------------------------------------+
|                        GLOBAL LAYER                               |
| User accounts, payment methods, global config                     |
+------------------------------------------------------------------+
         |              |              |              |
+--------v---+  +-------v----+  +-----v------+  +---v--------+
| San        |  | New York   |  | London     |  | Tokyo      |
| Francisco  |  | City       |  |            |  |            |
+------------+  +------------+  +------------+  +------------+
| Location   |  | Location   |  | Location   |  | Location   |
| Matching   |  | Matching   |  | Matching   |  | Matching   |
| Pricing    |  | Pricing    |  | Pricing    |  | Pricing    |
| Surge      |  | Surge      |  | Surge      |  | Surge      |
| ETA        |  | ETA        |  | ETA        |  | ETA        |
+------------+  +------------+  +------------+  +------------+

Benefits:
- Fault isolation (SF outage doesn't affect NYC)
- Independent deployment and configuration
- Regulatory compliance (EU data stays in EU)
- Local optimization (currency, language, pricing)
```

---

## 14. Deployment Architecture

### Multi-Region Setup

```html preview title="Multi-Region Setup"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Multi-Region Setup</title>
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
      --motion-total: 1680ms;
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
      max-width: 1152px;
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
    svg { display: block; width: 100%; min-width: 1152px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Multi-Region Setup</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1152 700" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-ride-sharing-6-6-title 17-ride-sharing-6-6-desc">
        <title id="17-ride-sharing-6-6-title">Multi-Region Setup</title>
        <desc id="17-ride-sharing-6-6-desc">Architecture diagram for Multi-Region Setup illustrating relationships across Global DNS (Route 53), US-West Region (Primary), US-East Region (Secondary), EU Region (GDPR Zone) and 4 related components.</desc>
        <defs>
          <pattern id="17-ride-sharing-6-6-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-ride-sharing-6-6-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-ride-sharing-6-6-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-ride-sharing-6-6-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-ride-sharing-6-6-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-ride-sharing-6-6-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 266,148 V 188 Q 266,196 258,196 H 202 Q 194,196 194,204 V 336" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-ride-sharing-6-6-arrow-accent)"/>
        <path class="dd-line-muted" d="M 310,148 V 204 Q 310,212 318,212 H 456 Q 464,212 464,220 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 354,148 V 220 Q 354,228 362,228 H 458 a 6,6 0 0,1 12,0 H 714 Q 722,228 722,236 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 814,160 V 236 Q 814,244 822,244 H 948 Q 956,244 956,252 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 558,160 V 252 Q 558,260 566,260 H 716 a 6,6 0 0,1 12,0 H 950 a 6,6 0 0,1 12,0 H 1056 Q 1064,260 1064,268 V 440 Q 1064,448 1056,448 H 603 Q 595,448 595,456 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-6-6-arrow)"/>
        <path class="dd-line-muted" d="M 960,412 V 456 Q 960,464 952,464 H 601 a 6,6 0 0,0 -12,0 H 549 Q 541,464 541,472 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-ride-sharing-6-6-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 266,148 V 188 Q 266,196 258,196 H 202 Q 194,196 194,204 V 336"/>
        <rect class="dd-mask" x="702" y="445" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="750" y="454" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SYNC / FAILOVER</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Global DNS (Route 53), K8s Cluster, K8s Cluster">
          <rect class="dd-mask" x="216" y="84" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="216" y="84" width="188" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="224" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="240" y="99" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="310" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global DNS (Route 53)</text>
          <text class="dd-wm-accent" x="396" y="142" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="712" y="76" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="712" y="76" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="720" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="734" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="814" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">K8s Cluster</text>
          <text class="dd-txt-muted" x="814" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">API GW, Ride, Location, Match,</text>
          <text class="dd-txt-muted" x="814" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pricing, Payment Svcs</text>
          <rect class="dd-mask" x="456" y="76" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="456" y="76" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="464" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="478" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="558" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">K8s Cluster</text>
          <text class="dd-txt-muted" x="558" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">API GW, Ride, Location, Match,</text>
          <text class="dd-txt-muted" x="558" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pricing, Payment Svcs</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: US-West Region (Primary), US-East Region (Secondary), EU Region (GDPR Z">
          <rect class="dd-mask" x="88" y="336" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="336" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="194" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">US-West Region (Primary)</text>
          <rect class="dd-mask" x="352" y="336" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="336" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="464" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">US-East Region (Secondary)</text>
          <rect class="dd-mask" x="628" y="336" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="336" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="636" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="650" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="722" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EU Region (GDPR Zone)</text>
          <rect class="dd-mask" x="868" y="328" width="176" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="868" y="328" width="176" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="876" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="894" y="343" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="956" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Layer</text>
          <text class="dd-txt-muted" x="956" y="385" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL, Redis, Kafka,</text>
          <text class="dd-txt-muted" x="956" y="398" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TimescaleDB</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Data Layer">
          <rect class="dd-mask" x="480" y="532" width="176" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="480" y="532" width="176" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="488" y="538" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="506" y="547" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="568" y="571" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Layer</text>
          <text class="dd-txt-muted" x="568" y="589" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL, Redis, Kafka,</text>
          <text class="dd-txt-muted" x="568" y="602" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TimescaleDB</text>
        </g>
        <line class="dd-rule" x1="40" y1="648" x2="1112" y2="648" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="664" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="676" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="684" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="676" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="684" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="676" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="684" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

### City-Level Service Deployment

```
Within each region, services are deployed per city group:

US-West Region K8s Cluster:
+--------------------------------------------------+
| Namespace: sf-metro                              |
| +------------------------------------------+    |
| | Location Service  (8 pods, autoscale)    |    |
| | Matching Service  (4 pods, autoscale)    |    |
| | Redis Geo Index   (6-node cluster)       |    |
| +------------------------------------------+    |
|                                                  |
| Namespace: la-metro                              |
| +------------------------------------------+    |
| | Location Service  (12 pods, autoscale)   |    |
| | Matching Service  (6 pods, autoscale)    |    |
| | Redis Geo Index   (6-node cluster)       |    |
| +------------------------------------------+    |
|                                                  |
| Namespace: shared-services                       |
| +------------------------------------------+    |
| | API Gateway       (20 pods, autoscale)   |    |
| | Payment Service   (8 pods)               |    |
| | Notification Svc  (6 pods)               |    |
| | ETA Service       (10 pods)              |    |
| +------------------------------------------+    |
+--------------------------------------------------+

Autoscaling rules:
  Location Service:  scale on CPU > 60% OR connections > 50K/pod
  Matching Service:  scale on queue depth > 100 pending matches
  API Gateway:       scale on requests > 10K RPS/pod
```

### Disaster Recovery

```
RPO (Recovery Point Objective): < 1 minute
RTO (Recovery Time Objective): < 5 minutes

Strategy:
1. Active-Active across 2 US regions
2. Synchronous replication for trip state (PostgreSQL)
3. Asynchronous replication for analytics data
4. Redis geo-index rebuilt from Kafka replay on failover
5. WebSocket reconnection with automatic region failover

Failover sequence:
  1. Health check fails for US-West (3 consecutive, 10s each)
  2. DNS updated: US traffic -> US-East (30s TTL)
  3. US-East Location Service replays last 30s of Kafka events
  4. US-East Redis geo-index catches up (< 10s)
  5. Active trips continue (state in PostgreSQL, already replicated)
  6. Drivers reconnect WebSocket to US-East (automatic)
  7. Total disruption: ~30-60 seconds
```

---

## 15. Common Interview Follow-ups

### How to Handle Ride Pooling (Shared Rides)?

```
Ride pooling matches multiple riders going in similar directions:

Matching algorithm changes:
1. When rider requests pool ride:
   a. Check existing in-progress pool trips nearby
   b. Calculate detour for each candidate pool:
      - Additional pickup time
      - Additional dropoff time
      - Route deviation percentage
   c. If detour < threshold (e.g., < 25% extra time):
      -> Add rider to existing pool
   d. Otherwise:
      -> Create new pool trip, match with driver
      -> Keep pool "open" for 2-3 min for additional riders

Pool capacity:
  - UberPool/Lyft Shared: max 2-3 riders (separate groups)
  - Each rider has own pickup and dropoff
  - Fare split based on individual distance + shared savings

Routing for pool trips:
  - TSP (Traveling Salesman) for optimal pickup/dropoff order
  - Constraint: no rider's trip more than 50% longer than direct route
  - Re-optimize route when new rider added

Pricing for pool:
  base_fare = regular_fare * pool_discount (0.4-0.6)
  Each rider pays their discounted share
  Driver receives full fare equivalent
  Platform subsidizes if needed to incentivize pooling
```

### How to Implement Scheduled Rides?

```
Scheduled ride (e.g., "Airport pickup at 6 AM tomorrow"):

1. BOOKING:
   - Rider sets pickup time, location, destination
   - System calculates fare at current rates (no surge guarantee)
   - Payment pre-authorized

2. PRE-MATCHING (T - 30 minutes):
   - Enter matching queue with higher priority
   - Search radius wider than on-demand
   - Offer higher incentive to drivers

3. DRIVER ASSIGNMENT (T - 15 minutes):
   - Confirm driver assignment
   - Notify rider of driver details
   - Driver starts navigation to pickup

4. EXECUTION (T - 0):
   - Standard trip flow from DRIVER_EN_ROUTE
   - Grace period: +/- 5 minutes

Challenges:
- Driver cancellation: immediate re-match with priority queue
- No-show driver: alert ops team, assign backup
- Overbooking: maintain 1.2x driver pool for scheduled rides
- Price guarantee: honor booked price even if current surge is higher
```

### How to Handle Cross-City Rides?

```
Example: San Francisco to San Jose (50 miles)

Challenges:
1. Driver may not want to be 50 miles from home base
2. Pricing spans two city pricing zones
3. Driver needs to get back (empty return trip)

Solutions:
1. Long-trip notification to driver before accepting:
   "This trip goes to San Jose (50 miles, ~1 hour)"
   Driver can decline without penalty

2. Pricing:
   - Use origin city pricing for first 10 miles
   - Use blended rate for remainder
   - Include long-distance surcharge if applicable

3. Return incentive:
   - Automatically offer driver boost in destination city
   - "Complete 1 trip in San Jose for $10 bonus"
   - Or: allow driver to set "return to home city" mode
     (only matched for trips heading back)

4. System design:
   - Trip created in origin city's partition
   - Driver transferred to destination city's geo-index on arrival
   - Trip state managed by origin city (no handoff mid-trip)
```

### How to Prevent Fraud (Fake Rides / GPS Spoofing)?

```
Fraud types and detection:

1. GPS Spoofing (fake location):
   Detection:
   - Cross-reference with cell tower triangulation
   - Check location jumps (impossible speed between updates)
   - Compare with accelerometer/gyroscope data
   - ML model: location vs speed vs sensor data consistency
   Action: Flag account, require in-person verification

2. Fake rides (driver and rider collude):
   Detection:
   - Same rider-driver pair > 5 times in 30 days
   - Very short trips in surge zones
   - Trip starts and ends at same location
   - Unusual rating patterns (always 5 stars)
   Action: Withhold payment, investigate accounts

3. Promo code abuse:
   Detection:
   - Multiple accounts from same device ID
   - Same payment method across accounts
   - Same pickup/dropoff patterns
   - New account creation rate from same IP
   Action: Block promo, flag device fingerprint

4. Fare manipulation (driver takes long route):
   Detection:
   - Actual route vs optimal route comparison
   - Trip duration vs estimated duration (> 1.5x)
   - Frequent deviations from suggested route
   Action: Auto-adjust fare to optimal route price, warn driver

Fraud scoring system:
  Each account has fraud_score (0-100)
  Score updated by ML model based on:
  - Trip patterns, device signals, payment patterns
  - Score > 70: flag for review
  - Score > 90: temporary suspension
```

### How to Handle Driver Supply Shortage?

```
Strategies ordered by priority:

1. Surge pricing (automatic):
   - Higher prices reduce demand
   - Higher earnings attract more drivers online
   - Natural market equilibrium

2. Driver incentives (proactive):
   - Push notifications to offline drivers: "High demand in your area!"
   - Guaranteed hourly minimum: "$35/hr guaranteed for next 2 hours"
   - Quest bonuses: "Complete 10 trips tonight, earn $50 extra"

3. Demand management:
   - Suggest alternative pickup points with shorter wait
   - Offer scheduled ride for later time slot
   - Recommend alternative vehicle types with more supply
   - Partner with public transit (suggest bus/train + ride combo)

4. Supply expansion (strategic):
   - Rental car program for new drivers
   - Flexible work: allow part-time, peak-only drivers
   - Cross-train: allow delivery drivers to do ride-sharing
   - Partnerships with fleet operators

5. Predictive positioning:
   - Forecast demand 30 min ahead
   - Reposition drivers to predicted hotspots
   - Pre-stage drivers near event venues before events end
```

### How to Implement Ride Cancellation Policies?

```
Cancellation policy engine:

Input: trip state, elapsed time, city config
Output: cancellation_allowed, fee_amount, driver_compensation

Rules:

Before matching:
  - Always free cancellation
  - No penalty to anyone

During matching:
  - Free cancellation
  - Request removed from matching queue

After driver assigned (within 2 min):
  - Free cancellation for rider
  - Free cancellation for driver
  - No penalty

After driver assigned (2+ min):
  - Rider cancels: $5 fee (compensate driver for time/gas)
  - Driver cancels: warning (3 cancels = timeout)
  - Exception: driver taking unusually long (> 2x ETA)

After driver arrived:
  - Rider cancels: $5-10 fee
  - Rider no-show (5 min timer): $10 fee
  - Driver cancels: $0 to rider, driver penalized

During trip:
  - Rider cancels: charged for distance traveled + cancellation fee
  - Driver cancels: no charge to rider, driver severely penalized
  - Emergency: no penalty to either party

Driver penalty system:
  Cancel 1-2 in a week:  Warning
  Cancel 3-4 in a week:  15-minute timeout
  Cancel 5+ in a week:   24-hour deactivation
  Consistent pattern:    Account review
```

---

## Summary: Key Design Decisions

| Decision           | Choice                     | Rationale                                        |
| ------------------ | -------------------------- | ------------------------------------------------ |
| Location protocol  | WebSocket                  | Bidirectional, mobile-friendly, connection state |
| Geospatial index   | Redis GEOSEARCH + S2 Cells | Built-in, fast, horizontally scalable            |
| Matching approach  | Batched bipartite matching | Globally optimal, sub-second latency             |
| Event streaming    | Apache Kafka               | Durable, high throughput, replay capability      |
| Trip state DB      | PostgreSQL                 | ACID for financial data, strong consistency      |
| Location history   | TimescaleDB                | Time-series optimized, auto-partitioning         |
| Pricing cache      | Redis                      | Sub-ms reads for surge multipliers               |
| Inter-service comm | gRPC + Kafka               | Low-latency sync + async event-driven            |
| Deployment         | K8s per city namespace     | Fault isolation, independent scaling             |
| Sharding key       | City-based (most services) | Natural partition, data locality                 |
