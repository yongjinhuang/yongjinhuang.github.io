# Design a Booking & Reservation System (Airbnb / OpenTable / Calendly)

---

## 1. Requirements Clarification

### Functional Requirements

| #   | Requirement            | Description                                                                            |
| --- | ---------------------- | -------------------------------------------------------------------------------------- |
| 1   | Listing Management     | Hosts create/update listings with availability calendars, pricing rules, and amenities |
| 2   | Availability Search    | Guests search by date range, location, capacity, amenities, and price range            |
| 3   | Booking Creation       | Guest selects time slot, places hold (TTL), completes payment to confirm               |
| 4   | Temporary Hold         | System holds slot for 15 minutes while guest completes checkout                        |
| 5   | Booking Management     | View, modify, or cancel a booking; apply refund policy at cancellation                 |
| 6   | Waitlist               | Join waitlist when slot is full; auto-promote on cancellation                          |
| 7   | Recurring Bookings     | Create repeating bookings (weekly, monthly) with exception handling                    |
| 8   | Notifications          | Confirmation, 24h reminder, post-stay review request                                   |
| 9   | Calendar Sync          | Export/import iCal; two-way sync with Google Calendar                                  |
| 10  | Dynamic Pricing        | Yield management: peak/off-peak, early-bird, last-minute pricing                       |
| 11  | Multi-Resource Booking | Book room + equipment + catering in single atomic transaction                          |
| 12  | Reviews & Ratings      | Post-stay reviews for both guest and host                                              |

### Non-Functional Requirements

| #   | Requirement              | Target                                                                           |
| --- | ------------------------ | -------------------------------------------------------------------------------- |
| 1   | Booking creation latency | < 500ms (p99)                                                                    |
| 2   | Double-booking rate      | Zero (strong consistency)                                                        |
| 3   | Availability             | 99.99% (< 53 min downtime/year)                                                  |
| 4   | Search latency           | < 200ms (p95)                                                                    |
| 5   | Calendar sync delay      | < 30 seconds end-to-end                                                          |
| 6   | Hold TTL accuracy        | +/- 1 second (expired holds released within 1s)                                  |
| 7   | Durability               | Zero booking loss (at-least-once processing, idempotent confirmation)            |
| 8   | Consistency              | Serializable isolation for booking writes; eventual consistency for search reads |

### Scale Estimates

```
Listings:              50M active listings
Bookings per day:      5M bookings/day
Concurrent searches:   500K concurrent search requests
Peak bookings/min:     10K bookings/minute (holiday seasons)
Active holds (TTL):    ~250K at any point (10K/min * 15-min TTL)
Cancellations/day:     ~500K (10% of bookings)
Calendar sync events:  ~50M/day (external calendar updates)
```

### Back-of-Envelope Calculations

**Booking Write Throughput:**

```
Bookings per day:         5M
Peak bookings/sec:        10,000/min = ~167/sec (steady),
                          burst to 500/sec during holidays
Holds per sec:            ~2x bookings = 334 holds/sec (many holds → partial converts)
Hold timeout events/sec:  334 holds/sec * 70% abandon rate = 234 releases/sec
```

**Availability Read Throughput:**

```
Concurrent searches:      500K
Avg search duration:      3 seconds
Requests/sec:             500K / 3 = ~167K search QPS
Cache hit ratio target:   90%
DB read QPS:              167K * 10% = 16,700 QPS
```

**Data Storage:**

```
Per listing:
  Availability calendar: 365 days * ~4 bytes/day = 1.46 KB/year
  50M listings * 1.46 KB = 73 GB/year availability data

Per booking record:
  ~2 KB (metadata + guest info + pricing snapshot)
  5M/day * 365 * 2 KB = 3.65 TB/year booking history

Blocked slots index:
  50M listings * 365 days = 18.25B slot-days
  At 1 byte/slot-day (bitmap): 18.25 GB (very compact)
```

**Notification Volume:**

```
Confirmations:        5M/day
24h reminders:        5M/day (for next day's check-ins)
Review requests:      4M/day (80% complete stays)
Total notifications:  ~14M/day = ~162/sec average
Peak:                 ~500/sec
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 1040" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="29-booking-reservation-0-0-title 29-booking-reservation-0-0-desc">
        <title id="29-booking-reservation-0-0-title">High-Level Architecture</title>
        <desc id="29-booking-reservation-0-0-desc">Architecture diagram for 2. High-Level Architecture illustrating relationships across Guest Web/App, Host Web/App, Admin Dashboard, API Gateway (Auth, Rate Limit, Route, SSL, CORS) and 14 related components.</desc>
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
        <path class="dd-line-link" d="M 448,112 V 124 Q 448,132 456,132 H 582 Q 590,132 590,140 V 208" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 644,112 V 145 Q 644,148 641,148 H 641 Q 638,148 638,151 V 208" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 832,112 V 156 Q 832,164 824,164 H 694 Q 686,164 686,172 V 208" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 570,292 V 304 Q 570,312 562,312 H 202 Q 194,312 194,320 V 420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 602,292 V 320 Q 602,328 594,328 H 396 Q 388,328 388,336 V 420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 634,292 V 336 Q 634,344 626,344 H 620 Q 612,344 612,352 V 420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 666,292 V 352 Q 666,360 674,360 H 832 Q 840,360 840,368 V 420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 698,292 V 368 Q 698,376 706,376 H 834 a 6,6 0 0,1 12,0 H 1054 Q 1062,376 1062,384 V 420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 365,488 V 500 Q 365,508 357,508 H 326 Q 318,508 318,516 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 541,488 V 516 Q 541,524 533,524 H 382 Q 374,524 374,532 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 218,488 V 532 Q 218,540 226,540 H 312 a 6,6 0 0,1 12,0 H 368 a 6,6 0 0,1 12,0 H 511 Q 519,540 519,548 V 696" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#29-booking-reservation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 411,488 V 548 Q 411,556 419,556 H 513 a 6,6 0 0,1 12,0 H 547 Q 555,556 555,564 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 582,488 V 567 Q 582,572 587,572 H 587 Q 592,572 592,577 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 844,488 V 580 Q 844,588 836,588 H 637 Q 629,588 629,596 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1066,488 V 596 Q 1066,604 1058,604 H 673 Q 665,604 665,612 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 526,780 V 792 Q 526,800 518,800 H 342 Q 334,800 334,808 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 570,780 V 808 Q 570,816 562,816 H 552 Q 544,816 544,824 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 614,780 V 824 Q 614,832 622,832 H 728 Q 736,832 736,840 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 658,780 V 840 Q 658,848 666,848 H 730 a 6,6 0 0,1 12,0 H 938 Q 946,848 946,856 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 622,488 V 612 Q 622,620 630,620 H 659 a 6,6 0 0,1 12,0 H 842 Q 850,620 850,628 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 663,488 V 628 Q 663,636 671,636 H 844 a 6,6 0 0,1 12,0 H 1092 Q 1100,636 1100,644 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 170,488 V 644 Q 170,652 162,652 H 148 Q 140,652 140,660 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 218,488 V 532 Q 218,540 226,540 H 312 a 6,6 0 0,1 12,0 H 368 a 6,6 0 0,1 12,0 H 511 Q 519,540 519,548 V 696"/>
        <rect class="dd-mask" x="469" y="139" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="519" y="148" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <rect class="dd-mask" x="646" y="172" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="696" y="181" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <rect class="dd-mask" x="709" y="145" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="759" y="154" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Guest Web/App, Host Web/App, Admin Dashboard">
          <rect class="dd-mask" x="372" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="396" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="448" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest Web/App</text>
          <rect class="dd-mask" x="564" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="564" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="572" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="588" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="640" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Web/App</text>
          <rect class="dd-mask" x="756" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="756" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="764" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="778" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="832" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Admin Dashboard</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway">
          <rect class="dd-mask" x="536" y="208" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="536" y="208" width="204" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="544" y="214" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="560" y="223" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="638" y="247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="638" y="265" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auth, Rate Limit, Route, SSL,</text>
          <text class="dd-txt-muted" x="638" y="278" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CORS)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Search Service, Listing Service, Booking Service">
          <rect class="dd-mask" x="116" y="420" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="116" y="420" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="124" y="426" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="138" y="435" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="194" y="457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Service</text>
          <text class="dd-txt-muted" x="194" y="475" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Avail Filter, Ranking</text>
          <rect class="dd-mask" x="312" y="420" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="420" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="320" y="426" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="334" y="435" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="388" y="457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Listing Service</text>
          <text class="dd-txt-muted" x="388" y="475" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CRUD, Calendar Mgmt</text>
          <rect class="dd-mask" x="504" y="420" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="504" y="420" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="512" y="426" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="530" y="435" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="612" y="457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Booking Service</text>
          <text class="dd-txt-muted" x="612" y="475" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hold/TTL, Confirm, State Machine</text>
          <rect class="dd-mask" x="760" y="420" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="760" y="420" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="768" y="426" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="782" y="435" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="840" y="457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pricing Service</text>
          <text class="dd-txt-muted" x="840" y="475" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dynamic Pricing, Yield</text>
          <rect class="dd-mask" x="960" y="420" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="960" y="420" width="204" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="968" y="426" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="982" y="435" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="1062" y="457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Calendar Service</text>
          <text class="dd-txt-muted" x="1062" y="475" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">iCal sync, GCal sync, Webhooks</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Inventory (Avail DB), Event Bus (Kafka), Primary DB (PostgreSQL Multi-r">
          <rect class="dd-mask" x="256" y="704" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="256" y="704" width="180" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="264" y="710" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="278" y="719" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="346" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inventory (Avail DB)</text>
          <rect class="dd-mask" x="476" y="696" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="476" y="696" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="484" y="702" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="502" y="711" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="592" y="735" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Bus (Kafka)</text>
          <text class="dd-txt-muted" x="592" y="753" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topics: booking.created,</text>
          <text class="dd-txt-muted" x="592" y="766" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">booking.cancelled, hold.expired, ava…</text>
          <text class="dd-wm-accent" x="700" y="774" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="748" y="704" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="748" y="704" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="756" y="710" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="770" y="719" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="846" y="742" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Primary DB (PostgreSQL</text>
          <text class="dd-txt-ink" x="846" y="757" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Multi-region)</text>
          <rect class="dd-mask" x="984" y="704" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="984" y="704" width="232" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="992" y="710" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1010" y="719" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1100" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache Layer (Redis Cluster)</text>
          <rect class="dd-mask" x="64" y="704" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="704" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="710" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="719" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="140" y="742" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Engine</text>
          <text class="dd-txt-ink" x="140" y="757" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Elasticsearch)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Notification Service, Waitlist Service, Analytics Service">
          <rect class="dd-mask" x="244" y="892" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="244" y="892" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="252" y="898" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="266" y="907" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="334" y="935" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
          <rect class="dd-mask" x="464" y="892" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="892" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="472" y="898" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="486" y="907" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="540" y="935" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waitlist Service</text>
          <rect class="dd-mask" x="656" y="892" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="892" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="898" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="907" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="736" y="935" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Analytics Service</text>
          <rect class="dd-mask" x="856" y="892" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="856" y="892" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="864" y="898" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="880" y="907" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="946" y="935" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Calendar Sync Worker</text>
        </g>
        <line class="dd-rule" x1="40" y1="988" x2="1240" y2="988" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1004" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1016" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1016" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="285" y="1016" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="395" y="1016" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="515" y="1016" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## 3. API Design

### Search Availability

```
GET /v1/search/availability

Query Parameters:
  checkin_date: "2026-07-01"       (required)
  checkout_date: "2026-07-07"      (required)
  location: "San Francisco, CA"    (required)
  guests: 2                        (required)
  min_price: 50                    (optional, USD/night)
  max_price: 300                   (optional)
  amenities: ["wifi","parking"]    (optional)
  property_type: "entire_home"     (optional)
  instant_book: true               (optional)
  page: 1
  page_size: 20

Response 200:
{
  "results": [
    {
      "listing_id": "lst_abc123",
      "title": "Cozy Studio in SOMA",
      "location": { "lat": 37.7749, "lng": -122.4194, "city": "San Francisco" },
      "price_per_night": 120,
      "total_price": 720,
      "cleaning_fee": 60,
      "service_fee": 90,
      "available": true,
      "instant_book": true,
      "rating": 4.87,
      "review_count": 142,
      "images": ["https://cdn.example.com/img/abc123/1.jpg"],
      "amenities": ["wifi", "parking", "kitchen"],
      "max_guests": 4
    }
  ],
  "meta": {
    "total": 1247,
    "page": 1,
    "page_size": 20,
    "search_id": "srch_xyz789"
  }
}
```

### Create Hold (Temporary Reservation)

```
POST /v1/bookings/hold

Request:
{
  "listing_id": "lst_abc123",
  "checkin_date": "2026-07-01",
  "checkout_date": "2026-07-07",
  "guest_count": 2,
  "idempotency_key": "idem_guest123_lst_abc123_20260701"
}

Response 201:
{
  "hold_id": "hold_def456",
  "listing_id": "lst_abc123",
  "checkin_date": "2026-07-01",
  "checkout_date": "2026-07-07",
  "status": "HELD",
  "expires_at": "2026-03-01T14:15:00Z",   (15 minutes from now)
  "pricing": {
    "nights": 6,
    "price_per_night": 120,
    "subtotal": 720,
    "cleaning_fee": 60,
    "service_fee": 90,
    "taxes": 87.75,
    "total": 957.75,
    "currency": "USD"
  },
  "price_locked_until": "2026-03-01T14:15:00Z"
}
```

### Confirm Booking

```
POST /v1/bookings/confirm

Request:
{
  "hold_id": "hold_def456",
  "payment_method_id": "pm_stripe_xxx",
  "special_requests": "Late check-in around 10pm",
  "idempotency_key": "idem_confirm_hold_def456"
}

Response 201:
{
  "booking_id": "bkg_ghi789",
  "hold_id": "hold_def456",
  "listing_id": "lst_abc123",
  "host_id": "usr_host111",
  "guest_id": "usr_guest222",
  "checkin_date": "2026-07-01",
  "checkout_date": "2026-07-07",
  "status": "CONFIRMED",
  "total_price": 957.75,
  "payment_status": "CAPTURED",
  "confirmation_code": "HMXK7A",
  "created_at": "2026-03-01T14:02:33Z"
}
```

### Cancel Booking

```
DELETE /v1/bookings/{booking_id}

Request:
{
  "reason": "change_of_plans",
  "idempotency_key": "idem_cancel_bkg_ghi789"
}

Response 200:
{
  "booking_id": "bkg_ghi789",
  "status": "CANCELLED",
  "refund": {
    "amount": 766.20,
    "policy_applied": "moderate",
    "refund_percentage": 80,
    "refund_id": "ref_jkl012",
    "estimated_arrival": "2026-03-06"
  },
  "cancelled_at": "2026-03-01T14:05:00Z"
}
```

### Manage Listing Availability

```
PUT /v1/listings/{listing_id}/availability

Request:
{
  "blocked_dates": ["2026-08-01", "2026-08-02"],
  "available_dates": ["2026-07-15", "2026-07-16"],
  "recurring_availability": {
    "type": "weekly",
    "days_of_week": [1, 2, 3, 4, 5],   (Mon-Fri)
    "start_date": "2026-04-01",
    "end_date": "2026-12-31",
    "exceptions": ["2026-07-04"]
  },
  "idempotency_key": "idem_avail_lst_abc123_v5"
}

Response 200:
{
  "listing_id": "lst_abc123",
  "updated_dates": 47,
  "calendar_version": 6,
  "sync_triggered": true
}
```

### Join Waitlist

```
POST /v1/bookings/waitlist

Request:
{
  "listing_id": "lst_abc123",
  "checkin_date": "2026-07-01",
  "checkout_date": "2026-07-07",
  "guest_count": 2,
  "max_price": 1100
}

Response 201:
{
  "waitlist_id": "wl_mno345",
  "position": 3,
  "estimated_availability": "low",
  "notification_preference": "email+sms"
}
```

---

## 4. Data Model

### Core Tables (PostgreSQL)

```sql
-- Listings
CREATE TABLE listings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id         UUID NOT NULL REFERENCES users(id),
  title           VARCHAR(255) NOT NULL,
  description     TEXT,
  property_type   VARCHAR(50),     -- entire_home, private_room, shared_room
  address         TEXT,
  city            VARCHAR(100),
  country         CHAR(2),
  lat             DECIMAL(9,6),
  lng             DECIMAL(9,6),
  max_guests      SMALLINT NOT NULL,
  bedrooms        SMALLINT,
  bathrooms       DECIMAL(3,1),
  amenities       TEXT[],          -- postgres array for fast contains query
  base_price      DECIMAL(10,2) NOT NULL,  -- price per night in USD
  cleaning_fee    DECIMAL(10,2),
  min_nights      SMALLINT DEFAULT 1,
  max_nights      SMALLINT DEFAULT 365,
  instant_book    BOOLEAN DEFAULT FALSE,
  rating          DECIMAL(3,2),
  review_count    INT DEFAULT 0,
  status          VARCHAR(20) DEFAULT 'active',  -- active, inactive, deleted
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_listings_host ON listings(host_id);
CREATE INDEX idx_listings_city ON listings(city);
CREATE INDEX idx_listings_geo ON listings USING GIST(point(lng, lat));
CREATE INDEX idx_listings_status ON listings(status) WHERE status = 'active';

-- Availability Calendar (one row per listing per date)
CREATE TABLE availability (
  listing_id      UUID NOT NULL REFERENCES listings(id),
  date            DATE NOT NULL,
  status          VARCHAR(20) NOT NULL,  -- AVAILABLE, BLOCKED, BOOKED, HELD
  booking_id      UUID,                 -- set when BOOKED
  hold_id         UUID,                 -- set when HELD
  price_override  DECIMAL(10,2),        -- NULL = use listing base_price
  min_nights_override SMALLINT,
  calendar_version INT NOT NULL DEFAULT 1,  -- optimistic locking
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (listing_id, date)
);

CREATE INDEX idx_avail_status_date ON availability(status, date) WHERE status = 'AVAILABLE';
CREATE INDEX idx_avail_booking ON availability(booking_id) WHERE booking_id IS NOT NULL;
CREATE INDEX idx_avail_hold ON availability(hold_id) WHERE hold_id IS NOT NULL;

-- Bookings (immutable audit log style)
CREATE TABLE bookings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      UUID NOT NULL REFERENCES listings(id),
  host_id         UUID NOT NULL,
  guest_id        UUID NOT NULL REFERENCES users(id),
  hold_id         UUID,
  checkin_date    DATE NOT NULL,
  checkout_date   DATE NOT NULL,
  guest_count     SMALLINT NOT NULL,
  nights          SMALLINT GENERATED ALWAYS AS (checkout_date - checkin_date) STORED,
  status          VARCHAR(30) NOT NULL,  -- CONFIRMED, CHECKED_IN, COMPLETED, CANCELLED, NO_SHOW
  price_per_night DECIMAL(10,2) NOT NULL,  -- snapshot at booking time
  subtotal        DECIMAL(10,2) NOT NULL,
  cleaning_fee    DECIMAL(10,2),
  service_fee     DECIMAL(10,2),
  taxes           DECIMAL(10,2),
  total_price     DECIMAL(10,2) NOT NULL,
  currency        CHAR(3) DEFAULT 'USD',
  payment_id      UUID,
  special_requests TEXT,
  cancellation_policy VARCHAR(30),     -- flexible, moderate, strict
  cancelled_at    TIMESTAMPTZ,
  cancellation_reason VARCHAR(100),
  refund_amount   DECIMAL(10,2),
  confirmation_code VARCHAR(10) UNIQUE NOT NULL,
  idempotency_key VARCHAR(255) UNIQUE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bookings_listing ON bookings(listing_id);
CREATE INDEX idx_bookings_guest ON bookings(guest_id);
CREATE INDEX idx_bookings_host ON bookings(host_id);
CREATE INDEX idx_bookings_dates ON bookings(listing_id, checkin_date, checkout_date);
CREATE INDEX idx_bookings_status ON bookings(status, checkin_date);

-- Holds (temporary reservations with TTL)
CREATE TABLE holds (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      UUID NOT NULL REFERENCES listings(id),
  guest_id        UUID NOT NULL REFERENCES users(id),
  checkin_date    DATE NOT NULL,
  checkout_date   DATE NOT NULL,
  guest_count     SMALLINT NOT NULL,
  price_snapshot  JSONB NOT NULL,      -- full pricing locked at hold time
  status          VARCHAR(20) DEFAULT 'ACTIVE',  -- ACTIVE, CONVERTED, EXPIRED, RELEASED
  expires_at      TIMESTAMPTZ NOT NULL,
  idempotency_key VARCHAR(255) UNIQUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_holds_listing ON holds(listing_id);
CREATE INDEX idx_holds_expires ON holds(expires_at) WHERE status = 'ACTIVE';
CREATE INDEX idx_holds_guest ON holds(guest_id, status);

-- Pricing Rules (dynamic pricing overlay)
CREATE TABLE pricing_rules (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      UUID NOT NULL REFERENCES listings(id),
  rule_type       VARCHAR(30) NOT NULL,  -- seasonal, weekend, early_bird, last_minute, event
  start_date      DATE,
  end_date        DATE,
  days_of_week    SMALLINT[],
  price_modifier  DECIMAL(5,4),  -- e.g., 1.50 = 50% increase, 0.80 = 20% discount
  price_override  DECIMAL(10,2), -- absolute override (overrides modifier)
  min_advance_days SMALLINT,     -- for early_bird / last_minute rules
  max_advance_days SMALLINT,
  priority        SMALLINT DEFAULT 0,   -- higher wins on conflict
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pricing_rules_listing ON pricing_rules(listing_id);

-- Waitlist
CREATE TABLE waitlist_entries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      UUID NOT NULL REFERENCES listings(id),
  guest_id        UUID NOT NULL REFERENCES users(id),
  checkin_date    DATE NOT NULL,
  checkout_date   DATE NOT NULL,
  guest_count     SMALLINT NOT NULL,
  max_price       DECIMAL(10,2),
  priority_score  INT NOT NULL DEFAULT 0,   -- higher = promoted first
  status          VARCHAR(20) DEFAULT 'WAITING',  -- WAITING, NOTIFIED, CONVERTED, EXPIRED
  notified_at     TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (id),
  UNIQUE (listing_id, guest_id, checkin_date, checkout_date)
);

CREATE INDEX idx_waitlist_listing ON waitlist_entries(listing_id, checkin_date, status);

-- Recurring Booking Templates
CREATE TABLE recurring_booking_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      UUID NOT NULL REFERENCES listings(id),
  guest_id        UUID NOT NULL REFERENCES users(id),
  recurrence_type VARCHAR(20) NOT NULL,    -- weekly, biweekly, monthly
  days_of_week    SMALLINT[],
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  series_start    DATE NOT NULL,
  series_end      DATE,
  exception_dates DATE[],                  -- skipped occurrences
  status          VARCHAR(20) DEFAULT 'active',
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Calendar Sync Subscriptions
CREATE TABLE calendar_subscriptions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      UUID NOT NULL REFERENCES listings(id),
  provider        VARCHAR(30) NOT NULL,  -- ical, google_calendar
  external_cal_id VARCHAR(255),
  ical_url        TEXT,
  sync_direction  VARCHAR(10),           -- import, export, bidirectional
  last_synced_at  TIMESTAMPTZ,
  sync_token      TEXT,                  -- for incremental Google sync
  etag            TEXT,                  -- for iCal conditional fetch
  status          VARCHAR(20) DEFAULT 'active',
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 5. Availability Calendar Design

### Time Slot Representation

A date-based model (one row per listing per date) works for Airbnb-style nightly bookings. For OpenTable-style hourly slots, we shift to a time-slot model:

```
Date-based (Airbnb):
  availability(listing_id, date)  -- 1 row per night

Time-slot based (OpenTable):
  time_slots(listing_id, slot_start TIMESTAMPTZ, slot_end TIMESTAMPTZ, capacity, booked)
```

**Bitmap representation for fast range queries:**

```
For a listing, pack 366 bits (one per day of year) into ~46 bytes:

Bit 0 = Jan 1, Bit 1 = Jan 2, ..., Bit 365 = Dec 31
  1 = available, 0 = blocked/booked

For a date range [checkin, checkout], we do bitwise AND:
  avail_bitmap & range_mask == range_mask  →  fully available

Storage: 50M listings * 46 bytes = 2.3 GB (fits in Redis)
Update: set_bit(listing_id, day_of_year, 0) on booking
Query:  bitcount(listing_id, checkin_day, checkout_day) == requested_nights
```

### Redis Availability Bitmap

```
Key:   avail:{listing_id}:{year}
Type:  Redis BITFIELD (366 bits per year)
TTL:   48 hours (refresh from DB on miss)

Commands:
  SETBIT avail:lst_abc123:2026 181 0    # Block July 1 (day 181)
  BITPOS avail:lst_abc123:2026 1 181 187  # Find first available in range
  BITCOUNT avail:lst_abc123:2026 181 187  # Count available days Jul 1-7

Multi-year booking (Dec 28 - Jan 3):
  Check avail:{id}:2026 from day 362 and avail:{id}:2027 from day 0
```

### Timezone Handling

```
+------------------+       +--------------------+       +------------------+
|  Guest Client    |       |   Booking Service  |       |   Database       |
|                  |       |                    |       |                  |
| "Book Jul 1"     |------>| - Store as DATE    |------>| checkin_date     |
| (in local tz)    |       |   not TIMESTAMPTZ  |       |   DATE (no tz)   |
|                  |       | - Listing timezone |       |                  |
|                  |       |   stored on listing|       | listing_timezone |
|                  |       | - Communicate to   |       |   VARCHAR(50)    |
|                  |       |   guest in local   |       |   e.g.           |
|                  |       |   tz at display    |       |   America/NY     |
+------------------+       +--------------------+       +------------------+

Rules:
1. checkin_date / checkout_date are always stored as DATE (not TIMESTAMPTZ)
2. "Jul 1" means midnight at the LISTING'S timezone
3. Guests see dates converted to listing's local timezone in UI
4. Reminders fire at listing_timezone midnight-relative times
5. iCal exports use DTSTART;TZID=America/New_York:20260701T000000
```

---

## 6. Double-Booking Prevention

### Optimistic Locking with Version Number

```sql
-- Check availability + increment version atomically
UPDATE availability
SET    status = 'HELD',
       hold_id = $hold_id,
       calendar_version = calendar_version + 1
WHERE  listing_id = $listing_id
  AND  date BETWEEN $checkin AND $checkout - 1
  AND  status = 'AVAILABLE'
  AND  calendar_version = $expected_version
RETURNING date;

-- If rows_affected < nights_requested → conflict → rollback
```

### Pessimistic Locking with SELECT FOR UPDATE

```sql
BEGIN;

-- Lock the rows for the date range
SELECT date, status, hold_id
FROM   availability
WHERE  listing_id = $listing_id
  AND  date BETWEEN $checkin AND $checkout - 1
FOR UPDATE NOWAIT;   -- NOWAIT: fail fast if locked by another tx

-- Verify all are AVAILABLE
-- If any row is not AVAILABLE: ROLLBACK + return 409 Conflict

-- If all available: update
UPDATE availability
SET status = 'HELD', hold_id = $hold_id
WHERE listing_id = $listing_id
  AND date BETWEEN $checkin AND $checkout - 1
  AND status = 'AVAILABLE';

COMMIT;
```

### Strategy Comparison

```
+---------------------------+------------------+------------------+
|  Aspect                   | Pessimistic      | Optimistic       |
+---------------------------+------------------+------------------+
| Lock granularity          | Row-level (DB)   | Application-level|
| Contention behavior       | Block & wait     | Retry on conflict|
| Best for                  | High-conflict    | Low-conflict     |
|                           | popular listings | normal listings  |
| Deadlock risk             | Yes (order rows) | No               |
| Throughput under load     | Lower            | Higher           |
| Implementation complexity | Lower            | Moderate         |
+---------------------------+------------------+------------------+

Recommendation:
- Use SELECT FOR UPDATE NOWAIT for booking confirmation
- Order row locks by (listing_id, date ASC) to avoid deadlock
- Use per-night Redis keys (atomic Lua MSETNX/SET NX) for fast pre-check before hitting DB:
    KEYS = [hold:{listing_id}:2026-07-01, ..., hold:{listing_id}:2026-07-06]  (EX 900)
    (Range-string keys like hold:{id}:{checkin}:{checkout} miss overlapping sub-ranges!)
    If any night key exists → rollback acquired night keys in Lua & fast-fail 409 without DB query
```

### Distributed Lock Flow

```
Guest A (Jul 1-4)          Redis (Atomic Lua)        PostgreSQL
  |                          |                            |
  |-- Acquire per-night keys |                            |
  |   hold:lst:2026-07-01..03|                            |
  |   (all-or-nothing EX 900)|                            |
  |<- OK (all 3 nights set) -|                            |
  |                          |                            |
  |--------------- BEGIN TRANSACTION ------------------>  |
  |                          |            SELECT ... FOR UPDATE NOWAIT
  |                          |            UPDATE availability ...
  |                          |            INSERT INTO holds ...
  |--------------- COMMIT ----------------------------->  |
  |                          |                            |
  |   (Keep per-night hold   |                            |
  |    keys until confirm/TTL)|                           |

Guest B (concurrent, overlapping Jul 2-5):
  |-- Acquire per-night keys |                            |
  |   hold:lst:2026-07-02..04|                            |
  |<- 0 (2026-07-02 exists!) |                            |
  |   → return 409 Conflict immediately (no DB hit)       |
```

---

## 7. Reservation State Machine

```html preview title="Reservation State Machine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reservation State Machine</title>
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
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>Reservation State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 868" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="29-booking-reservation-1-1-title 29-booking-reservation-1-1-desc">
        <title id="29-booking-reservation-1-1-title">Reservation State Machine</title>
        <desc id="29-booking-reservation-1-1-desc">State Machine diagram for 7. Reservation State Machine illustrating relationships across [start], AVAILABLE, HELD, CONFIRMED and 5 related components.</desc>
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
        <path class="dd-line-muted" d="M 488,64 V 76 Q 488,84 496,84 H 503 Q 511,84 511,92 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 488,208 V 220 Q 488,228 496,228 H 507 Q 515,228 515,236 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 469,288 V 252 Q 469,244 461,244 H 208 Q 200,244 200,236 V 108 Q 200,100 208,100 H 457 Q 465,100 465,108 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 492,352 V 368 Q 492,372 488,372 H 488 Q 484,372 484,376 V 416" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#29-booking-reservation-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 461,480 V 492 Q 461,500 453,500 H 304 Q 296,500 296,508 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 496,480 V 508 Q 496,516 488,516 H 488 Q 480,516 480,524 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 531,480 V 524 Q 531,532 539,532 H 672 Q 680,532 680,540 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 500,640 V 652 Q 500,660 508,660 H 576 Q 584,660 584,668 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 300,640 V 668 Q 300,676 308,676 H 384 Q 392,676 392,684 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-1-1-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 492,352 V 368 Q 492,372 488,372 H 488 Q 484,372 484,376 V 416"/>
        <rect class="dd-mask" x="523" y="252" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="573" y="261" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUEST PLACES HO…</text>
        <rect class="dd-mask" x="284" y="225" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="334" y="234" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TTL EXPIRES (RE…</text>
        <rect class="dd-mask" x="492" y="388" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="538" y="397" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUEST CONFIRMS</text>
        <rect class="dd-mask" x="336" y="507" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="378" y="516" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUEST ARRIVES</text>
        <rect class="dd-mask" x="488" y="540" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="549" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUEST CANCELS</text>
        <rect class="dd-mask" x="564" y="513" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="606" y="522" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUEST NO-SHOW</text>
        <rect class="dd-mask" x="494" y="667" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="676" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REFUND APPLIED…</text>
        <rect class="dd-mask" x="296" y="657" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="346" y="666" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STAY ENDS / EAR…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="488" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: AVAILABLE">
          <rect class="dd-mask" x="412" y="144" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="144" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AVAILABLE</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: HELD">
          <rect class="dd-mask" x="412" y="288" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="288" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HELD</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: CONFIRMED">
          <rect class="dd-mask" x="412" y="416" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="412" y="416" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="420" y="422" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="438" y="431" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="459" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CONFIRMED</text>
          <text class="dd-wm-accent" x="556" y="474" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: CHECKED_IN, CANCELLED, NO_SHOW">
          <rect class="dd-mask" x="220" y="576" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="220" y="576" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="228" y="582" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="246" y="591" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="296" y="619" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CHECKED_IN</text>
          <rect class="dd-mask" x="412" y="576" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="576" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="582" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="591" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="619" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CANCELLED</text>
          <rect class="dd-mask" x="604" y="576" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="604" y="576" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="612" y="582" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="591" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="680" y="619" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NO_SHOW</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: REFUNDED, COMPLETED">
          <rect class="dd-mask" x="508" y="720" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="720" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="726" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="735" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="584" y="763" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">REFUNDED</text>
          <rect class="dd-mask" x="316" y="720" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="720" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="726" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="342" y="735" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="392" y="763" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">COMPLETED</text>
        </g>
        <line class="dd-rule" x1="40" y1="816" x2="920" y2="816" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="832" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="844" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="852" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="844" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="852" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### State Transition Events (Kafka Topics)

```
booking.hold.created      → start TTL timer, lock availability, send hold email
booking.hold.expired      → release availability, notify guest, check waitlist
booking.confirmed         → capture payment, send confirmation, update calendar sync
booking.checked_in        → trigger welcome message, start damage protection window
booking.completed         → release payment to host, send review request
booking.cancelled         → apply refund policy, release slots, notify waitlist
booking.no_show           → notify host, release payment per no-show policy
```

---

## 8. Temporary Hold Pattern

### Hold Lifecycle with TTL

```html preview title="Hold Lifecycle with TTL"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Hold Lifecycle with TTL</title>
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
    <h1>Hold Lifecycle with TTL</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 692" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="29-booking-reservation-2-2-title 29-booking-reservation-2-2-desc">
        <title id="29-booking-reservation-2-2-title">Hold Lifecycle with TTL</title>
        <desc id="29-booking-reservation-2-2-desc">Sequence diagram for Hold Lifecycle with TTL illustrating relationships across Guest, Booking Service, Redis, PostgreSQL.</desc>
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
        <line class="dd-line-soft" x1="162" y1="92" x2="162" y2="616" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="358" y1="92" x2="358" y2="616" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="554" y1="92" x2="554" y2="616" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="750" y1="92" x2="750" y2="616" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Guest to Booking Service">
          <line class="dd-line-link" x1="162" y1="136" x2="358" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow-link)"/>
          <rect class="dd-mask" x="226" y="117" width="68" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="260" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /HOLD</text>
          <line class="dd-line-muted" x1="358" y1="184" x2="554" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
          <rect class="dd-mask" x="394" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LUA ACQUIRE PER-NIG…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Redis to Booking Service">
          <line class="dd-line-muted" x1="554" y1="232" x2="358" y2="232" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
          <rect class="dd-mask" x="442" y="213" width="28" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OK</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Booking Service to PostgreSQL">
          <line class="dd-line-muted" x1="358" y1="280" x2="750" y2="280" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
          <rect class="dd-mask" x="398" y="261" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BEGIN TX -&gt; SELECT…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Booking Service to Redis">
          <line class="dd-line-muted" x1="358" y1="328" x2="554" y2="328" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
          <rect class="dd-mask" x="394" y="309" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="318" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SET HOLD_META:{HOLD…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Booking Service to Guest">
          <line class="dd-line-muted" x1="358" y1="376" x2="162" y2="376" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
          <rect class="dd-mask" x="198" y="357" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="260" y="366" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">201 {HOLD_ID, EXPIR…</text>
          <line class="dd-line-muted" x1="554" y1="424" x2="358" y2="424" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
          <rect class="dd-mask" x="394" y="405" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="414" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAST PATH: REDIS KE…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Booking Service to PostgreSQL">
          <line class="dd-line-muted" x1="358" y1="472" x2="750" y2="472" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
          <rect class="dd-mask" x="398" y="453" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="462" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BEGIN TX -&gt; UPDATE…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Booking Service to PostgreSQL">
          <line class="dd-line-muted" x1="358" y1="520" x2="750" y2="520" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
          <rect class="dd-mask" x="394" y="501" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="510" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH HOLD.EXPIRE…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Booking Service to Guest">
          <line class="dd-line-accent" x1="358" y1="568" x2="162" y2="568" stroke="#bf4520" stroke-width="1.4" marker-end="url(#29-booking-reservation-2-2-arrow-accent)"/>
          <rect class="dd-mask" x="198" y="549" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="260" y="558" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET: &quot;HOLD EX…</text>
        </g>
        <rect class="dd-mask" x="92" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="92" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="100" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="118" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="162" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest</text>
        <rect class="dd-mask" x="288" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="288" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="296" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="312" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="358" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Booking Service</text>
        <rect class="dd-mask" x="484" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="484" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="492" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="510" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
        <text class="dd-txt-ink" x="554" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
        <rect class="dd-mask" x="680" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="680" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="688" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="702" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="750" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
        <line class="dd-rule" x1="40" y1="640" x2="920" y2="640" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="656" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="672" x2="68" y2="672" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#29-booking-reservation-2-2-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="675" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="672" x2="212" y2="672" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#29-booking-reservation-2-2-arrow)"/>
        <text class="dd-txt-muted" x="220" y="675" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="672" x2="352" y2="672" stroke="#bf4520" stroke-width="1.4" marker-end="url(#29-booking-reservation-2-2-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="675" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### TTL Expiry Handling

```python
# Two-layer hold expiry:
# 1. Fast path: Redis keyspace notifications (notify-keyspace-events "Ex") for ~sub-second release.
# 2. Durable safety net: Periodic DB sweeper (every 30s), because Redis Pub/Sub keyspace
#    notifications are fire-and-forget and can be missed during worker restarts or failover.

def on_hold_expired(hold_id: str):
    with db.transaction():
        hold = db.query(
            "UPDATE holds SET status='EXPIRED' WHERE id=$1 AND status='ACTIVE' RETURNING *",
            hold_id
        )
        if not hold:
            return  # already converted, released, or swept

        # Release availability rows in PostgreSQL
        db.execute(
            """UPDATE availability
               SET status='AVAILABLE', hold_id=NULL
               WHERE hold_id=$1 AND status='HELD'""",
            hold_id
        )

    # Ensure per-night Redis lock keys are cleaned up
    nights = iter_nights(hold.checkin_date, hold.checkout_date)
    redis.delete(*[f"hold:{hold.listing_id}:{night}" for night in nights])

    # Async: notify waitlist & guest
    kafka.produce('hold.expired', {'hold_id': hold_id, 'listing_id': hold.listing_id,
                                    'checkin': hold.checkin_date, 'checkout': hold.checkout_date})
    notify_guest_hold_expired(hold.guest_id, hold_id)


def sweep_expired_holds(batch_size: int = 500):
    """Scheduled every 30s to catch any holds missed by Redis Pub/Sub."""
    stale_ids = db.query_column(
        """SELECT id FROM holds
           WHERE status = 'ACTIVE' AND expires_at <= NOW()
           ORDER BY expires_at ASC
           LIMIT $1
           FOR UPDATE SKIP LOCKED""",
        batch_size
    )
    for hold_id in stale_ids:
        on_hold_expired(hold_id)
```

---

## 9. Overbooking Strategy

Used by airlines/hotels to maximize revenue when cancellation rate is predictable.

### Overbooking Formula

```
Target occupancy: 100%
Historical cancellation rate: C (e.g., 12%)
No-show rate: N (e.g., 3%)
Overbooking factor: 1 / (1 - C - N) = 1 / (1 - 0.12 - 0.03) = 1.176

For a 100-seat flight: accept 118 bookings (overbook by 18%)

Expected actual show-ups: 118 * (1 - 0.15) = 100.3  ≈ 100 ✓
```

### Overbooking Architecture

```
                  +---------------------------+
                  |  Overbooking Config Store |
                  |                           |
                  | property_type → C, N, max |
                  | seasonal adjustments      |
                  | cancellation ML model     |
                  +-------------+-------------+
                                |
                  +-------------v-------------+
                  |    Booking Service        |
                  |                           |
                  |  available_slots =        |
                  |    physical_capacity *    |
                  |    overbooking_factor     |
                  |                           |
                  |  if bookings >            |
                  |     physical_capacity:    |
                  |       flag as "overbooked"|
                  +-------------+-------------+
                                |
                  +-------------v-------------+
                  |   Voluntary Bump Service  |
                  |                           |
                  | 1. Offer compensation     |
                  |    to flexible guests     |
                  | 2. Auto-select if no      |
                  |    volunteers             |
                  | 3. Rebook at comp hotel   |
                  | 4. Issue voucher/refund   |
                  +---------------------------+
```

---

## 10. Conflict Resolution for Concurrent Bookings

```
Scenario: Guest A (Jul 1-7) and Guest B (Jul 3-5) concurrently book overlapping nights on listing L.

+-------------------------------+-------------------------------+
| Guest A (t=0ms, Jul 1-7)      | Guest B (t=5ms, Jul 3-5)      |
+-------------------------------+-------------------------------+
| Lua SET NX hold:L:Jul1..Jul6  | Lua SET NX hold:L:Jul3..Jul4  |
| → OK (6 night keys acquired)  | → 0 (hold:L:Jul3 exists!)     |
| BEGIN TX                      | → FAIL FAST: 409 Conflict     |
| SELECT FOR UPDATE NOWAIT      |                               |
| UPDATE availability → HELD    |                               |
| COMMIT                        |                               |
+-------------------------------+-------------------------------+

First-write-wins strategy (implemented):
- Redis SETNX is the tie-breaker
- Whichever request reaches Redis first wins
- All others receive 409 Conflict immediately
- No waiting, no deadlocks

Last-write-wins (NOT used for bookings):
- Dangerous: leads to double-bookings
- Suitable only for non-exclusive resources
  (e.g., "last profile update wins")
```

---

## 11. Calendar Search and Availability Query Optimization

### Naive Approach (problematic at scale)

```sql
-- Naive: full table scan per search
SELECT listing_id
FROM availability
WHERE date BETWEEN '2026-07-01' AND '2026-07-06'
  AND status = 'AVAILABLE'
GROUP BY listing_id
HAVING COUNT(*) = 6;   -- 6 nights

-- Problem: 50M listings * 365 days = 18.25B rows, slow even with index
```

### Optimized: Bitmap-Based Approach

```
Per-listing Redis bitmap (as described in section 5):

Search Algorithm:
  1. Load availability bitmap for each candidate listing (from Redis)
  2. AND with date-range mask: O(1) per listing
  3. Filter listings where AND result == range mask (all bits set)
  4. Apply additional filters (price, amenities) on passing set

For 500K concurrent searches:
  - Elasticsearch pre-filters by geo, amenities, capacity: ~10K candidates
  - Redis bitmap check on 10K candidates: ~10ms
  - Total: < 200ms with caching
```

### Interval Tree for Booked Ranges

```
Instead of storing individual dates, store booking intervals:
  Interval(start=Jul1, end=Jul7)

Interval Tree operations:
  Insert: O(log n)
  Query "is Jul 3-5 free?": O(log n + k) where k = overlapping bookings
  Delete: O(log n)

Stored in-memory per listing (Redis sorted set):
  ZADD bookings:{listing_id} {checkout_epoch} "{checkin_epoch},{checkout_epoch}"

  Overlap query:
    ZRANGEBYSCORE bookings:{listing_id} {checkin_epoch} +inf LIMIT 0 1
    → if result's checkin < requested_checkout → conflict
```

### Elasticsearch Availability Index

```json
// Listing document in ES (denormalized for fast search)
{
  "listing_id": "lst_abc123",
  "city": "San Francisco",
  "geo": { "lat": 37.7749, "lon": -122.4194 },
  "max_guests": 4,
  "amenities": ["wifi", "parking", "kitchen"],
  "base_price": 120,
  "rating": 4.87,
  "review_count": 142,
  "available_ranges": [
    { "gte": "2026-07-01", "lte": "2026-07-31" },
    { "gte": "2026-09-01", "lte": "2026-09-30" }
  ], // updated on every booking/cancellation via Kafka consumer
  "instant_book": true,
  "property_type": "entire_home",
  "updated_at": "2026-03-01T12:00:00Z"
}
```

```json
// ES Query for available listings
{
  "query": {
    "bool": {
      "filter": [
        {
          "geo_distance": {
            "distance": "50km",
            "geo": { "lat": 37.78, "lon": -122.41 }
          }
        },
        { "range": { "base_price": { "gte": 50, "lte": 300 } } },
        { "terms": { "amenities": ["wifi", "parking"] } },
        { "range": { "max_guests": { "gte": 2 } } },
        {
          "nested": {
            "path": "available_ranges",
            "query": {
              "bool": {
                "filter": [
                  {
                    "range": { "available_ranges.gte": { "lte": "2026-07-01" } }
                  },
                  {
                    "range": { "available_ranges.lte": { "gte": "2026-07-07" } }
                  }
                ]
              }
            }
          }
        }
      ]
    }
  },
  "sort": [{ "_score": "desc" }, { "rating": "desc" }]
}
```

---

## 12. Multi-Resource Booking

For conference rooms requiring equipment + catering in one atomic transaction:

```
+---------------+     +---------------+     +---------------+
| Resource A    |     | Resource B    |     | Resource C    |
| (Room 101)    |     | (Projector 3) |     | (Catering)    |
+-------+-------+     +-------+-------+     +-------+-------+
        |                     |                     |
        +----------+----------+----------+----------+
                              |
                   +----------v----------+
                   |  Multi-Resource     |
                   |  Booking Service    |
                   |                     |
                   | 1. Sort resources   |
                   |    by ID (prevent   |
                   |    deadlock)        |
                   | 2. BEGIN TX         |
                   | 3. Lock each in     |
                   |    sorted order     |
                   | 4. Check all avail  |
                   | 5. Update all       |
                   | 6. COMMIT           |
                   +---------------------+

Saga Pattern (for distributed resources across services):
  Step 1: Hold Room   → success → Step 2
  Step 2: Hold Equip  → fail    → Compensate: Release Room → return error
  Step 3: Hold Catering → success
  Step 4: Confirm all → success → DONE

  If step 4 payment fails:
    Compensate step 3: Release Catering
    Compensate step 2: Release Equipment
    Compensate step 1: Release Room
```

```sql
-- Multi-resource booking transaction
BEGIN;

-- Lock all resource availability in deterministic order
SELECT resource_id, date, status
FROM resource_availability
WHERE (resource_id, date) IN (
  ('room_101', '2026-07-01'), ('room_101', '2026-07-02'),
  ('projector_3', '2026-07-01'), ('projector_3', '2026-07-02'),
  ('catering_svc', '2026-07-01')
)
ORDER BY resource_id, date   -- deterministic order prevents deadlock
FOR UPDATE NOWAIT;

-- Verify all AVAILABLE, then update all
UPDATE resource_availability
SET status = 'HELD', hold_id = $hold_id
WHERE (resource_id, date) IN (...)
  AND status = 'AVAILABLE';

-- Insert composite booking record
INSERT INTO multi_resource_bookings (id, hold_id, resource_ids, ...)
VALUES ($booking_id, $hold_id, ARRAY['room_101','projector_3','catering_svc'], ...);

COMMIT;
```

---

## 13. Waitlist Management

### Priority Queue Design

```
Waitlist Priority Score = base_score + time_bonus + loyalty_bonus

base_score:    0 (everyone starts equal)
time_bonus:    +1 per hour waiting (FIFO within same priority tier)
loyalty_bonus: +10 for Superhost guests, +5 for verified guests
price_flex:    listings filter by max_price <= current_price

+------------------+      Kafka: booking.cancelled       +------------------+
|  Waitlist Table  |<------------------------------------|  Booking Service  |
|  (Priority Q)    |                                     +------------------+
|                  |
| Sorted by        |      +---------------------------+
| priority_score   |----->|  Waitlist Promotion Job   |
|                  |      |                           |
| entry_1: score=47|      | 1. Query top-N waitlist   |
| entry_2: score=39|      |    entries for listing    |
| entry_3: score=31|      | 2. Filter by max_price    |
+------------------+      | 3. Attempt hold for top   |
                          |    candidate              |
                          | 4. If hold success:       |
                          |    - Notify guest (email, |
                          |      SMS, push)            |
                          |    - Give 30min to confirm|
                          |    - If no confirm: next  |
                          | 5. Mark entry NOTIFIED    |
                          +---------------------------+
```

```sql
-- Auto-promote on cancellation
-- Triggered via Kafka consumer when booking.cancelled fires

SELECT we.*, l.base_price
FROM waitlist_entries we
JOIN listings l ON l.id = we.listing_id
WHERE we.listing_id = $listing_id
  AND we.checkin_date = $checkin
  AND we.checkout_date = $checkout
  AND we.status = 'WAITING'
  AND (we.max_price IS NULL OR we.max_price >= l.base_price)
ORDER BY we.priority_score DESC, we.created_at ASC
LIMIT 5;   -- promote top 5, first to confirm wins
```

---

## 14. Dynamic Pricing and Yield Management

### Pricing Engine

```
Base Price
    |
    + Seasonal Multiplier (1.5x July 4th week)
    |
    + Demand Multiplier (based on search-to-book ratio)
    |       demand_score = searches_last_7d / avg_weekly_searches
    |       if demand_score > 1.5: apply 1.0 + (demand_score - 1.0) * 0.3
    |
    + Lead-time Discount
    |       > 90 days: -10% (early bird)
    |       < 7 days:  -15% (last minute, if not high demand)
    |       < 2 days:  -25% (very last minute)
    |
    + Occupancy Multiplier (for hotel-style)
    |       occupancy 0-60%:  base
    |       occupancy 60-80%: +20%
    |       occupancy 80-90%: +40%
    |       occupancy 90%+:   +60%
    |
    = Final Price (floor: 50% of base, ceiling: 300% of base)
```

```python
def calculate_price(listing_id: str, date: date) -> Decimal:
    listing = get_listing(listing_id)
    base = listing.base_price

    # Fetch all applicable rules, sorted by priority DESC
    rules = get_pricing_rules(listing_id, date)

    price = base
    for rule in rules:
        if rule.price_override:
            price = rule.price_override
            break  # override wins, stop applying further rules
        elif rule.price_modifier:
            price *= rule.price_modifier

    # Dynamic demand adjustment (ML model output, cached 1h)
    demand_multiplier = demand_model.predict(listing_id, date)
    price *= demand_multiplier

    # Apply floor and ceiling
    price = max(price, base * Decimal('0.5'))
    price = min(price, base * Decimal('3.0'))

    return price.quantize(Decimal('0.01'))
```

---

## 15. Cancellation and Refund Policies

### Policy State Machine

```
Cancellation Policies:

FLEXIBLE:
  > 24h before checkin  →  100% refund
  < 24h before checkin  →  0% refund (first night kept)

MODERATE:
  > 5 days before checkin → 100% refund
  1-5 days before checkin → 50% refund
  < 24h before checkin    → 0% refund

STRICT:
  > 14 days before checkin → 50% refund
  < 14 days before checkin → 0% refund
  Non-refundable option    → 0% refund always (lower price shown)

SUPER STRICT (luxury/events):
  > 30 days before checkin → 50% refund
  < 30 days before checkin → 0% refund
```

```python
def calculate_refund(booking: Booking, cancelled_at: datetime) -> Decimal:
    days_before = (booking.checkin_date - cancelled_at.date()).days
    policy = booking.cancellation_policy

    if policy == 'flexible':
        pct = Decimal('1.0') if days_before > 1 else Decimal('0')
    elif policy == 'moderate':
        if days_before > 5:
            pct = Decimal('1.0')
        elif days_before >= 1:
            pct = Decimal('0.5')
        else:
            pct = Decimal('0')
    elif policy == 'strict':
        pct = Decimal('0.5') if days_before > 14 else Decimal('0')
    else:
        pct = Decimal('0')

    # Refund guest-paid total (subtotal + cleaning + guest service fee) scaled once by pct
    refundable_amount = booking.subtotal + booking.cleaning_fee + booking.service_fee
    return (refundable_amount * pct).quantize(Decimal('0.01'))
```

---

## 16. Notification Pipeline

```
+------------------+    Kafka Topics:         +------------------+
|  Booking Service |----booking.confirmed---->|                  |
|  Hold Service    |----hold.expired--------->|  Notification    |
|  Check-in Service|----booking.checked_in--->|  Orchestrator    |
|  Scheduler       |----reminder.24h_before-->|                  |
|  Review Requester|----booking.completed---->|  (Stateful FSM   |
+------------------+    review.requested      |   per booking)   |
                                              +--------+---------+
                                                       |
                  +------------------------------------+
                  |                |                   |
          +-------v-----+  +-------v------+  +---------v----+
          |   Email     |  |     SMS      |  |  Push Notif  |
          |  Service    |  |   Service    |  |   Service    |
          | (SendGrid)  |  | (Twilio)     |  | (FCM / APNs) |
          +-------------+  +--------------+  +--------------+

Notification Templates:
  BOOKING_CONFIRMED:
    - Subject: "Booking confirmed! {confirmation_code}"
    - Body: dates, address, host contact, check-in instructions
    - Send: immediately after payment captured

  REMINDER_24H:
    - Subject: "Your stay begins tomorrow"
    - Body: check-in time, door code, parking, wifi password
    - Send: 24h before checkin_date at listing's timezone 10am

  REVIEW_REQUEST:
    - Subject: "How was your stay at {listing_title}?"
    - Body: 5-star rating link, review form deep link
    - Send: 2h after checkout_date in listing's timezone

  HOST_BOOKING_REQUEST (non-instant-book):
    - Subject: "New booking request from {guest_name}"
    - Body: dates, guest profile, approve/decline links
    - Send: immediately, with 24h expiry
```

---

## 17. Recurring Bookings

### Recurrence Engine

```
Template: Weekly standup, every Monday 9am-10am, Apr 1 - Dec 31

Generation strategy: Lazy expansion
  - Store template, not individual bookings
  - Expand N weeks ahead (rolling window: always 4 weeks pre-expanded)
  - When exception added: mark specific occurrence as SKIPPED

+------------------+       +---------------------+
|  Recurring       |       |  Occurrence         |
|  Template        |       |  Expander (cron)    |
|                  |       |                     |
| recurrence_type  |       | Runs daily at 2am   |
| days_of_week     |------>| Generates bookings  |
| series_start     |       | for next 4 weeks    |
| series_end       |       | that don't exist yet|
| exception_dates  |       |                     |
+------------------+       +----------+----------+
                                      |
                           +----------v----------+
                           |  Individual Booking  |
                           |  Records created     |
                           |  with template_id ref|
                           +---------------------+
```

```sql
-- Generate recurring occurrences
-- Called by cron job: daily, look-ahead 28 days

INSERT INTO bookings (
  listing_id, guest_id, host_id, checkin_date, checkout_date,
  status, price_per_night, ..., recurring_template_id
)
SELECT
  t.listing_id, t.guest_id, l.host_id,
  d::DATE AS checkin_date,
  (d + INTERVAL '1 day')::DATE AS checkout_date,
  'CONFIRMED', l.base_price, ..., t.id
FROM recurring_booking_templates t
JOIN listings l ON l.id = t.listing_id
CROSS JOIN generate_series(
  GREATEST(t.series_start, CURRENT_DATE),
  LEAST(t.series_end, CURRENT_DATE + INTERVAL '28 days'),
  INTERVAL '1 week'
) AS d
WHERE EXTRACT(DOW FROM d) = ANY(t.days_of_week)
  AND d != ALL(t.exception_dates)
  AND t.status = 'active'
ON CONFLICT (recurring_template_id, checkin_date) DO NOTHING;
```

---

## 18. Calendar Sync (iCal / Google Calendar)

### iCal Import (blocking external calendars)

```
+------------------+    HTTP GET (polling every 15min)   +------------------+
|  Calendar Sync   |------------------------------------>|  External iCal   |
|  Worker          |<-----------------------------------|  (Airbnb, VRBO,   |
|                  |    .ics file                        |   Booking.com)   |
|  - Parse VEVENT  |                                     +------------------+
|  - Extract       |
|    DTSTART,DTEND |
|  - Compare with  |
|    known events  |
|  - Block dates   |
|    for new events|
|  - Unblock for   |
|    deleted events|
+--------+---------+
         |
         | Kafka: availability.changed
         |
+--------v---------+
|  Availability    |
|  Service         |
|  (block dates)   |
+------------------+
```

```
iCal Export (guests can subscribe):

URL: https://api.example.com/v1/listings/{listing_id}/calendar.ics?token={secret}

BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//BookingSystem//EN
X-WR-CALNAME:Cozy Studio - Booked Dates
BEGIN:VEVENT
UID:bkg_ghi789@bookingsystem.example.com
DTSTART;VALUE=DATE:20260701
DTEND;VALUE=DATE:20260708
SUMMARY:BLOCKED
DESCRIPTION:Booking confirmed
STATUS:CONFIRMED
LAST-MODIFIED:20260301T140233Z
END:VEVENT
END:VCALENDAR
```

### Google Calendar Two-Way Sync

```
Export (push):
  On booking.confirmed → Google Calendar API: events.insert() to host's calendar
  On booking.cancelled → Google Calendar API: events.delete()
  Use incremental sync with syncToken for efficiency

Import (pull via Push Notifications):
  Host blocks a date in Google Calendar
  → Google sends push notification to our webhook
  → We parse event, block date in listing availability
  → Prevents double-booking across platforms
```

---

## 19. Scaling Strategy

### Database Scaling

```
+---------------------------+         +---------------------------+
|  Write Leader (Primary)   |-------->|  Read Replica 1           |
|  (PostgreSQL, us-east-1)  |         |  (Sync replica, us-east-1)|
|                           |-------->|                           |
|  - All booking writes     |         |  Read Replica 2           |
|  - Availability updates   |         |  (us-west-2, async)       |
|  - Strong consistency     |         |                           |
+---------------------------+         +---------------------------+
              |
              | Kafka CDC (Debezium)
              |
+-------------v-------------+         +---------------------------+
|  OLAP Replica             |         |  Elasticsearch            |
|  (read-only analytics)    |         |  (search index)           |
|                           |         |  - Updated via Kafka      |
|  - Revenue reports        |         |    consumer               |
|  - Occupancy dashboards   |         |  - Eventual consistency   |
+---------------------------+         |    (~5s lag acceptable)   |
                                      +---------------------------+

Sharding Strategy (if single DB becomes bottleneck):
  Shard by listing_id (consistent hashing)
  - Co-locate listing + availability + bookings for same listing_id
  - 64 shards initially (easy to double)
  - Waitlist, pricing rules: same shard as listing

Cross-shard queries (e.g., guest's booking history):
  - Maintain secondary index: guest_id → [booking_ids] in Redis
  - Fan-out read for guest history (acceptable: rare, low QPS)
```

### Cache Architecture

```
+------------------+   L1 Cache (in-process)   +------------------+
|  Search Service  |   LRU, 10K entries,        |  Booking Service |
|                  |   TTL 30s                  |                  |
+--------+---------+                            +--------+---------+
         |                                               |
         |              +------------------+             |
         +------------->|   Redis Cluster  |<------------+
                        |                  |
                        |  Avail bitmaps   |  TTL 48h
                        |  Hold locks      |  TTL 15min
                        |  Price cache     |  TTL 1h
                        |  Session tokens  |  TTL 24h
                        |  Idempotency     |  TTL 24h
                        |  Rate limits     |  TTL 1min sliding
                        +------------------+

Redis Cluster: 6 nodes (3 primary + 3 replica)
  Partition: 16384 hash slots across 3 primaries
  Failover: automatic sentinel, < 30s RTO
  Memory: 64 GB per node = 384 GB total cluster memory
```

### Search Service Scaling

```
                    +------------------+
  Search Request -->|  Search Gateway  |
                    |  (query router)  |
                    +--------+---------+
                             |
              +--------------+--------------+
              |              |              |
     +--------v---+  +-------v----+  +------v-----+
     | ES Shard 1 |  | ES Shard 2 |  | ES Shard 3 |
     | (Americas) |  | (Europe)   |  | (Asia)     |
     +------------+  +------------+  +------------+

Geo-partitioned Elasticsearch:
  - Shard by geographic region (city prefix → shard)
  - Cross-shard query only if user spans regions
  - Replicas: 2 per shard for HA
  - 500M listing documents, ~1 KB each = 500 GB index
  - With replicas: 1.5 TB ES storage
```

---

## 20. Trade-offs

| Decision                  | Choice Made                           | Alternative               | Reason                                                   |
| ------------------------- | ------------------------------------- | ------------------------- | -------------------------------------------------------- |
| Availability storage      | Per-date rows (PostgreSQL)            | Interval ranges           | Simpler queries, easier lock granularity                 |
| Double-booking prevention | Redis SETNX + SELECT FOR UPDATE       | Pure optimistic locking   | Fail-fast without DB roundtrip for conflicts             |
| Hold mechanism            | Redis TTL + DB record                 | DB-only scheduled cleanup | Sub-second expiry accuracy vs 1-min cron lag             |
| Search index              | Elasticsearch                         | PostgreSQL full-text      | ES scales horizontally; better geo + faceted search      |
| Availability cache        | Redis bitmap                          | Materialized view         | 46 bytes/year vs 365 rows, 1000x smaller                 |
| Consistency model         | Strong for writes, eventual for reads | Full strong consistency   | Performance: read replicas/ES lag is acceptable          |
| Overbooking               | Configurable per property type        | Always exact capacity     | Revenue optimization for hotels; off for Airbnb          |
| Calendar sync             | iCal polling + Google push            | Push-only                 | iCal standard doesn't support push; polling is necessary |

---

## 21. Common Interview Follow-ups

**Q: How do you guarantee zero double-bookings at 10K bookings/min peak?**

A: Three-layer defense:

1. Redis SETNX as fast pre-check (< 1ms, no DB hit for clear conflicts)
2. PostgreSQL SELECT FOR UPDATE NOWAIT at the DB layer (serializable write)
3. Unique constraint on `(listing_id, date)` with `status='BOOKED'` as DB safety net

At 10K bookings/min = 167/sec, with 99% being non-conflicting, only ~1-2/sec even attempt the lock contention path. PostgreSQL handles this comfortably with connection pooling (PgBouncer).

**Q: What if a guest's payment fails after the hold is confirmed?**

A: The hold remains active. We retry payment up to 3 times with exponential backoff (1s, 4s, 16s) within the 15-minute TTL. If all retries fail before expiry, the hold expires automatically and availability is released. The guest receives a payment-failed notification with a link to retry with a new payment method (which creates a new hold).

**Q: How does your search handle 500K concurrent users?**

A: Horizontally scaled Elasticsearch (geo-partitioned) handles the search query itself. A 90% cache hit rate on popular searches (Redis with 5-minute TTL on common city+date combinations) means only ~50K QPS reach ES. ES is sized to handle 100K QPS across shards. Availability freshness in ES lags up to 5 seconds (via Kafka consumer), which is acceptable since the booking confirmation step performs the authoritative real-time check.

**Q: How do you handle the thundering herd when a popular listing becomes available (e.g., celebrity home cancellation)?**

A: Three mechanisms:

1. Waitlist promotion is serialized - only 1 person is notified at a time, with a 30-minute response window
2. For non-waitlisted guests, availability updates propagate to Elasticsearch within 5 seconds, but Redis SETNX ensures only one hold succeeds
3. Rate-limit hold creation for the same listing: max 1 successful hold per (listing_id, date_range) at any time

**Q: How do you handle timezone edge cases where a guest in Tokyo books a NY listing for "July 1"?**

A: Booking dates are stored as DATE type (timezone-agnostic). "July 1" always means midnight at the listing's timezone (America/New_York). The UI converts and displays: "Check-in: July 1, 2026 at 3pm (Eastern Time / July 2 at 4am Tokyo time)". The guest explicitly sees both timezones. Reminder notifications fire at listing-local time (e.g., 10am Eastern, regardless of guest's timezone).

**Q: How do you prevent a guest from gaming the hold system to block a popular listing?**

A: Rate limiting on hold creation:

- Max 3 active holds per guest at any time
- Max 1 active hold per (guest_id, listing_id) at any time
- Hold frequency: max 5 holds/hour per guest
- IP-based: max 10 holds/hour per IP
- Abuse detection: guest who creates and abandons > 80% of holds over 7 days gets reduced hold TTL (5 min) or manual review requirement

**Q: How does your system handle a recurring weekly booking when the host blocks one specific occurrence?**

A: The recurring template stores an `exception_dates` array. When the host blocks a specific occurrence:

1. Cancel the pre-generated individual booking for that date (refund applied)
2. Add the date to `exception_dates` in the template
3. Future occurrence generation skips exception_dates
4. The guest is notified and can book an alternative date

The template itself continues generating all other occurrences normally.

**Q: Walk me through the data flow when a guest cancels a booking that has waitlisted guests.**

A:

```
Guest cancels → POST /v1/bookings/{id} (DELETE)
  ↓
Booking Service:
  1. Validate cancellation eligibility and policy
  2. BEGIN TX:
     - Update bookings.status = 'CANCELLED'
     - Update availability rows: status = 'AVAILABLE'
     - Calculate refund amount
     - Record refund_id
  3. COMMIT
  4. Publish to Kafka: booking.cancelled, availability.released
  ↓
Waitlist Service (consumes booking.cancelled):
  1. Query waitlist for (listing_id, checkin, checkout), sorted by priority_score DESC
  2. Filter by max_price
  3. For top candidate: attempt to place hold (full hold flow)
  4. If hold succeeds: send "Good news! Your waitlisted dates are available" notification
     - Guest has 30 minutes to confirm
     - If no confirmation: release hold, try next waitlist candidate
  ↓
Notification Service (consumes booking.cancelled):
  1. Send cancellation confirmation to guest (with refund details)
  2. Send host notification: "Booking cancelled, dates now open"
  ↓
Payment Service (consumes booking.cancelled):
  1. Issue refund via Stripe refund API
  2. Publish payment.refunded event
  3. Notification Service sends "Refund issued" to guest
```

**Q: How do you size your database connection pool for peak booking load?**

A:

```
Peak load: 167 booking confirmations/sec
Each booking: ~50ms DB time (hold + confirm = 2 transactions)
Concurrent DB connections needed: 167 * 0.05 = ~8-9 active
With 2x headroom: 20 connections
PgBouncer (transaction-mode pooling): 20 server connections serves hundreds of app connections
App server pool: 100 connections to PgBouncer
PgBouncer → PostgreSQL: 20 connections max

This is deliberately small - most booking latency is payment API (external), not DB.
```

---

_Last updated: 2026-03-01_
