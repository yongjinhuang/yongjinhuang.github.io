# Design a Hotel Reservation System

The hotel reservation system is a popular LLD interview question that tests your ability to
model complex lifecycles, implement pricing strategies, and handle date-range queries. It
combines multiple design patterns and has real-world edge cases around overbooking,
cancellation policies, and dynamic pricing.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [Reservation Lifecycle](#3-reservation-lifecycle)
4. [Core Implementation](#4-core-implementation)
5. [Pricing Strategy](#5-pricing-strategy)
6. [Room Allocation Algorithm](#6-room-allocation-algorithm)
7. [Cancellation and Payment](#7-cancellation-and-payment)
8. [Interview Walkthrough](#8-interview-walkthrough)
9. [Common Follow-Up Questions](#9-common-follow-up-questions)
10. [Gotchas](#10-gotchas)
11. [Quick Reference](#11-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement           | Details                                                         |
| --- | --------------------- | --------------------------------------------------------------- |
| F1  | Room types            | Single, Double, Suite, Deluxe with different capacities         |
| F2  | Search availability   | Find available rooms for a date range and room type             |
| F3  | Make reservation      | Book a room with guest details and dates                        |
| F4  | Reservation lifecycle | Pending -> Confirmed -> CheckedIn -> CheckedOut / Cancelled     |
| F5  | Pricing               | Base rate, seasonal pricing, weekend surcharge, dynamic pricing |
| F6  | Cancellation          | Free cancellation window, penalties after cutoff                |
| F7  | Guest management      | Store guest info, track booking history                         |
| F8  | Payment               | Deposit on booking, full payment at checkout, refund on cancel  |

### Non-Functional Requirements

| #   | Requirement                                              |
| --- | -------------------------------------------------------- |
| NF1 | Thread-safe room allocation (no double-booking)          |
| NF2 | Extensible pricing without modifying existing strategies |
| NF3 | Efficient availability queries across date ranges        |

### Clarifying Questions to Ask

- "How far in advance can guests book?" (Up to 365 days)
- "Is overbooking allowed?" (Yes, with a configurable ratio)
- "What is the cancellation policy?" (Free within 48 hours of booking, 50% penalty after)
- "Are there different rates for weekdays vs weekends?" (Yes)

---

## 2. Class Diagram

```html preview title="Class Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Class Diagram</title>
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
      max-width: 1080px;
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
    svg { width: 100%; min-width: 1080px; display: block; }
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
    <p class="eyebrow">UML Class · Interviews</p>
    <h1>Class Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1080 1288" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-lld-hotel-booking-0-0-title 12-lld-hotel-booking-0-0-desc">
        <title id="12-lld-hotel-booking-0-0-title">Class Diagram</title>
        <desc id="12-lld-hotel-booking-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across RoomType, ReservationStatus, Guest, Room and 9 related components.</desc>
        <defs>
          <pattern id="12-lld-hotel-booking-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-lld-hotel-booking-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-lld-hotel-booking-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-lld-hotel-booking-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-lld-hotel-booking-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="12-lld-hotel-booking-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="12-lld-hotel-booking-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-lld-hotel-booking-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 488,140 V 192 Q 488,200 496,200 H 920 Q 928,200 928,208 V 624 Q 928,632 920,632 H 414 Q 406,632 406,640 V 836" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 720,140 V 208 Q 720,216 728,216 H 936 Q 944,216 944,224 V 640 Q 944,648 936,648 H 466 Q 458,648 458,656 V 836" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 256,312 V 324 Q 256,332 264,332 H 922 a 6,6 0 0,1 12,0 H 952 Q 960,332 960,340 V 656 Q 960,664 952,664 H 518 Q 510,664 510,672 V 836" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 492,312 V 340 Q 492,348 500,348 H 922 a 6,6 0 0,1 12,0 H 938 a 6,6 0 0,1 12,0 H 968 Q 976,348 976,356 V 672 Q 976,680 968,680 H 766 Q 758,680 758,688 V 836" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 724,312 V 356 Q 724,364 732,364 H 922 a 6,6 0 0,1 12,0 H 938 a 6,6 0 0,1 12,0 H 954 a 6,6 0 0,1 12,0 H 984 Q 992,364 992,372 V 688 Q 992,696 984,696 H 838 Q 830,696 830,704 V 836" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 564,612 V 704 Q 564,712 572,712 H 752 a 6,6 0 0,1 12,0 H 824 a 6,6 0 0,1 12,0 H 1000 Q 1008,712 1008,720 V 956 Q 1008,964 1000,964 H 769 Q 761,964 761,972 V 1056" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 392,612 V 720 Q 392,728 384,728 H 168 Q 160,728 160,736 V 804" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 164,944 V 972 Q 164,980 172,980 H 444 Q 452,980 452,988 V 1068" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 209,944 V 988 Q 209,996 217,996 H 446 a 6,6 0 0,1 12,0 H 671 Q 679,996 679,1004 V 1056" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 119,944 V 1004 Q 119,1012 127,1012 H 216 Q 224,1012 224,1020 V 1056" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 449,612 V 736 Q 449,744 441,744 H 412 a 6,6 0 0,0 -12,0 H 362 Q 354,744 354,752 V 836" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 507,612 V 752 Q 507,760 515,760 H 678 Q 686,760 686,768 V 836" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#12-lld-hotel-booking-0-0-arrow-open)"/>
        <rect class="dd-mask" x="160" y="48" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="160" y="48" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="160" y1="92" x2="352" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="256" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="256" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RoomType</text>
        <text class="dd-txt-ink" x="172" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SINGLE</text>
        <text class="dd-txt-ink" x="172" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DOUBLE</text>
        <text class="dd-txt-ink" x="172" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SUITE</text>
        <text class="dd-txt-ink" x="172" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DELUXE</text>
        <rect class="dd-mask" x="128" y="1056" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="128" y="1056" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="128" y1="1100" x2="320" y2="1100" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="224" y="1071" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="224" y="1089" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ReservationStatus</text>
        <text class="dd-txt-ink" x="140" y="1116" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">PENDING</text>
        <text class="dd-txt-ink" x="140" y="1134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CONFIRMED</text>
        <text class="dd-txt-ink" x="140" y="1152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CHECKED_IN</text>
        <text class="dd-txt-ink" x="140" y="1170" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CHECKED_OUT</text>
        <text class="dd-txt-ink" x="140" y="1188" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CANCELLED</text>
        <rect class="dd-mask" x="360" y="1068" width="192" height="124" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="360" y="1068" width="192" height="124" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="360" y1="1104" x2="552" y2="1104" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="456" y="1091" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guest</text>
        <text class="dd-txt-ink" x="372" y="1120" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str guest_id</text>
        <text class="dd-txt-ink" x="372" y="1138" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str name</text>
        <text class="dd-txt-ink" x="372" y="1156" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str email</text>
        <text class="dd-txt-ink" x="372" y="1174" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str phone</text>
        <rect class="dd-mask" x="592" y="1056" width="256" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="592" y="1056" width="256" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="592" y1="1092" x2="848" y2="1092" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="720" y="1079" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Room</text>
        <text class="dd-txt-ink" x="604" y="1108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str room_number</text>
        <text class="dd-txt-ink" x="604" y="1126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+RoomType room_type</text>
        <text class="dd-txt-ink" x="604" y="1144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int floor</text>
        <text class="dd-txt-ink" x="604" y="1162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int base_rate_cents</text>
        <line class="dd-rule" x1="592" y1="1172" x2="848" y2="1172" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="604" y="1188" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+is_available(check_in, check_out) bool</text>
        <rect class="dd-mask" x="64" y="804" width="192" height="140" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="64" y="804" width="192" height="140" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="64" y1="840" x2="256" y2="840" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="160" y="827" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reservation</text>
        <text class="dd-txt-ink" x="76" y="856" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str reservation_id</text>
        <text class="dd-txt-ink" x="76" y="874" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Guest guest</text>
        <text class="dd-txt-ink" x="76" y="892" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Room room</text>
        <text class="dd-txt-ink" x="76" y="910" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+date check_in_date</text>
        <text class="dd-txt-ink" x="76" y="928" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+date check_out_date</text>
        <rect class="dd-mask" x="296" y="836" width="272" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="296" y="836" width="272" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="296" y1="880" x2="568" y2="880" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="432" y="851" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="432" y="869" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PricingStrategy</text>
        <text class="dd-txt-ink" x="308" y="896" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+calculate(room, check_in, check_out)* int</text>
        <rect class="dd-mask" x="392" y="88" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="392" y="88" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="392" y1="124" x2="584" y2="124" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="488" y="111" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BasePricing</text>
        <rect class="dd-mask" x="624" y="88" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="624" y="88" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="624" y1="124" x2="816" y2="124" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="720" y="111" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SeasonalPricing</text>
        <rect class="dd-mask" x="160" y="260" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="160" y="260" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="160" y1="296" x2="352" y2="296" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="256" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WeekendPricing</text>
        <rect class="dd-mask" x="608" y="836" width="300" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="608" y="836" width="300" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="608" y1="880" x2="908" y2="880" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="758" y="851" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="758" y="869" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CancellationPolicy</text>
        <text class="dd-txt-ink" x="620" y="896" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+calculate_refund(reservation, cancel_date)* int</text>
        <rect class="dd-mask" x="392" y="260" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="392" y="260" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="392" y1="296" x2="584" y2="296" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="488" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FreeCancellation</text>
        <rect class="dd-mask" x="624" y="260" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="624" y="260" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="624" y1="296" x2="816" y2="296" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="720" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TimeBasedCancellation</text>
        <rect class="dd-mask" x="336" y="408" width="300" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="336" y="408" width="300" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="336" y1="444" x2="636" y2="444" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="486" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hotel</text>
        <text class="dd-txt-ink" x="348" y="460" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict&lt;str, Room&gt; rooms</text>
        <text class="dd-txt-ink" x="348" y="478" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict&lt;str, Reservation&gt; reservations</text>
        <text class="dd-txt-ink" x="348" y="496" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+PricingStrategy pricing_strategy</text>
        <line class="dd-rule" x1="336" y1="506" x2="636" y2="506" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="348" y="522" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+search_available(room_type, check_in, check_out…</text>
        <text class="dd-txt-ink" x="348" y="540" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+make_reservation(guest, room, check_in, check_o…</text>
        <text class="dd-txt-ink" x="348" y="558" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+check_in(reservation_id)</text>
        <text class="dd-txt-ink" x="348" y="576" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+check_out(reservation_id)</text>
        <text class="dd-txt-ink" x="348" y="594" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+cancel(reservation_id) int</text>
        <line class="dd-rule" x1="40" y1="1236" x2="1040" y2="1236" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1252" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1262" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1270" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="1262" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1270" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 3. Reservation Lifecycle

```html preview title="Reservation Lifecycle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reservation Lifecycle</title>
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
    <h1>Reservation Lifecycle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 804" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-lld-hotel-booking-1-1-title 12-lld-hotel-booking-1-1-desc">
        <title id="12-lld-hotel-booking-1-1-title">Reservation Lifecycle</title>
        <desc id="12-lld-hotel-booking-1-1-desc">State Machine diagram for 3. Reservation Lifecycle illustrating relationships across [start], PENDING, CONFIRMED, CANCELLED and 4 related components.</desc>
        <defs>
          <pattern id="12-lld-hotel-booking-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-lld-hotel-booking-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-lld-hotel-booking-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-lld-hotel-booking-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-lld-hotel-booking-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-lld-hotel-booking-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 472,64 V 128" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-lld-hotel-booking-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,192 V 204 Q 449,212 457,212 H 468 Q 476,212 476,220 V 272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-lld-hotel-booking-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 495,192 V 220 Q 495,228 503,228 H 656 Q 664,228 664,236 V 348 Q 664,356 656,356 H 407 Q 399,356 399,364 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-lld-hotel-booking-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 453,336 V 364 Q 453,372 445,372 H 405 a 6,6 0 0,0 -12,0 H 361 Q 353,372 353,380 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-lld-hotel-booking-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 499,336 V 380 Q 499,388 507,388 H 560 Q 568,388 568,396 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-lld-hotel-booking-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 572,496 V 508 Q 572,516 564,516 H 512 Q 504,516 504,524 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-lld-hotel-booking-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 508,640 V 652 Q 508,660 500,660 H 480 Q 472,660 472,668 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-lld-hotel-booking-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 376,496 V 600" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-lld-hotel-booking-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 472,64 V 128"/>
        <rect class="dd-mask" x="480" y="90" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="530" y="99" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESERVATION CRE…</text>
        <rect class="dd-mask" x="484" y="236" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="524" y="245" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DEPOSIT PAID</text>
        <rect class="dd-mask" x="482" y="363" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="532" y="372" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL (FULL RE…</text>
        <rect class="dd-mask" x="355" y="353" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="403" y="362" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL (REFUND…</text>
        <rect class="dd-mask" x="492" y="395" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="534" y="404" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUEST ARRIVES</text>
        <rect class="dd-mask" x="488" y="523" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="532" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUEST DEPARTS (…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="472" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: PENDING">
          <rect class="dd-mask" x="396" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="128" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="422" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PENDING</text>
          <text class="dd-wm-accent" x="540" y="186" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: CONFIRMED">
          <rect class="dd-mask" x="396" y="272" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="272" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="278" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="287" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="315" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CONFIRMED</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: CANCELLED, CHECKED_IN">
          <rect class="dd-mask" x="300" y="432" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="432" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="326" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="376" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CANCELLED</text>
          <rect class="dd-mask" x="492" y="432" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="432" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="568" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CHECKED_IN</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: CHECKED_OUT">
          <rect class="dd-mask" x="424" y="576" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="576" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="582" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="591" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="619" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CHECKED_OUT</text>
          <circle class="dd-hollow-tri" cx="376" cy="608" r="8" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <circle class="dd-filled-dia" cx="376" cy="608" r="4.5" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Transition">
          <circle class="dd-hollow-tri" cx="472" cy="712" r="8" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <circle class="dd-filled-dia" cx="472" cy="712" r="4.5" fill="#2d3142"/>
        </g>
        <line class="dd-rule" x1="40" y1="752" x2="920" y2="752" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="768" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="780" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="780" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

**Transitions:**

| From       | Event         | To          | Action                         |
| ---------- | ------------- | ----------- | ------------------------------ |
| PENDING    | Deposit paid  | CONFIRMED   | Record payment                 |
| PENDING    | Cancel        | CANCELLED   | Full refund                    |
| CONFIRMED  | Guest arrives | CHECKED_IN  | Verify identity                |
| CONFIRMED  | Cancel        | CANCELLED   | Refund per cancellation policy |
| CHECKED_IN | Guest departs | CHECKED_OUT | Charge remaining balance       |
| CHECKED_IN | Cancel        | Not allowed | Must check out instead         |

---

## 4. Core Implementation

### Enums and Data Classes

```python
from enum import Enum
from dataclasses import dataclass, field
from datetime import date, timedelta
from abc import ABC, abstractmethod
import uuid
import threading


class RoomType(Enum):
    SINGLE = "single"
    DOUBLE = "double"
    SUITE = "suite"
    DELUXE = "deluxe"


ROOM_CAPACITY: dict[RoomType, int] = {
    RoomType.SINGLE: 1,
    RoomType.DOUBLE: 2,
    RoomType.SUITE: 4,
    RoomType.DELUXE: 3,
}


class ReservationStatus(Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CHECKED_IN = "checked_in"
    CHECKED_OUT = "checked_out"
    CANCELLED = "cancelled"


@dataclass(frozen=True)
class Guest:
    guest_id: str
    name: str
    email: str
    phone: str

    @staticmethod
    def create(name: str, email: str, phone: str) -> "Guest":
        return Guest(
            guest_id=str(uuid.uuid4())[:8],
            name=name,
            email=email,
            phone=phone,
        )
```

### Room

```python
class Room:
    def __init__(self, room_number: str, room_type: RoomType,
                 floor: int, base_rate_cents: int):
        self._room_number = room_number
        self._room_type = room_type
        self._floor = floor
        self._base_rate_cents = base_rate_cents

    @property
    def room_number(self) -> str:
        return self._room_number

    @property
    def room_type(self) -> RoomType:
        return self._room_type

    @property
    def floor(self) -> int:
        return self._floor

    @property
    def base_rate_cents(self) -> int:
        return self._base_rate_cents

    @property
    def capacity(self) -> int:
        return ROOM_CAPACITY[self._room_type]

    def __repr__(self) -> str:
        return (f"Room({self._room_number}, {self._room_type.value}, "
                f"floor={self._floor}, ${self._base_rate_cents / 100:.2f}/night)")
```

### Reservation

```python
class Reservation:
    def __init__(self, guest: Guest, room: Room,
                 check_in_date: date, check_out_date: date,
                 total_price_cents: int):
        self._reservation_id = str(uuid.uuid4())[:8]
        self._guest = guest
        self._room = room
        self._check_in_date = check_in_date
        self._check_out_date = check_out_date
        self._status = ReservationStatus.PENDING
        self._total_price_cents = total_price_cents
        self._amount_paid_cents = 0
        self._created_at = date.today()

    @property
    def reservation_id(self) -> str:
        return self._reservation_id

    @property
    def guest(self) -> Guest:
        return self._guest

    @property
    def room(self) -> Room:
        return self._room

    @property
    def check_in_date(self) -> date:
        return self._check_in_date

    @property
    def check_out_date(self) -> date:
        return self._check_out_date

    @property
    def status(self) -> ReservationStatus:
        return self._status

    @property
    def total_price_cents(self) -> int:
        return self._total_price_cents

    @property
    def amount_paid_cents(self) -> int:
        return self._amount_paid_cents

    @property
    def created_at(self) -> date:
        return self._created_at

    @property
    def nights(self) -> int:
        return (self._check_out_date - self._check_in_date).days

    def confirm(self, deposit_cents: int) -> None:
        if self._status != ReservationStatus.PENDING:
            raise ValueError(f"Cannot confirm reservation in state: {self._status.value}")
        self._amount_paid_cents += deposit_cents
        self._status = ReservationStatus.CONFIRMED

    def check_in(self) -> None:
        if self._status != ReservationStatus.CONFIRMED:
            raise ValueError(f"Cannot check in from state: {self._status.value}")
        self._status = ReservationStatus.CHECKED_IN

    def check_out(self) -> int:
        if self._status != ReservationStatus.CHECKED_IN:
            raise ValueError(f"Cannot check out from state: {self._status.value}")
        remaining = self._total_price_cents - self._amount_paid_cents
        self._amount_paid_cents = self._total_price_cents
        self._status = ReservationStatus.CHECKED_OUT
        return remaining

    def cancel(self, refund_cents: int) -> None:
        if self._status in (ReservationStatus.CHECKED_OUT, ReservationStatus.CANCELLED):
            raise ValueError(f"Cannot cancel reservation in state: {self._status.value}")
        if self._status == ReservationStatus.CHECKED_IN:
            raise ValueError("Cannot cancel after check-in. Please check out instead.")
        self._amount_paid_cents -= refund_cents
        self._status = ReservationStatus.CANCELLED

    def overlaps(self, start: date, end: date) -> bool:
        """Check if this reservation overlaps with a date range."""
        if self._status == ReservationStatus.CANCELLED:
            return False
        return self._check_in_date < end and self._check_out_date > start

    def __repr__(self) -> str:
        return (f"Reservation({self._reservation_id}, {self._guest.name}, "
                f"Room {self._room.room_number}, {self._check_in_date} to "
                f"{self._check_out_date}, {self._status.value})")
```

---

## 5. Pricing Strategy

```python
class PricingStrategy(ABC):
    @abstractmethod
    def calculate_total(self, room: Room, check_in: date, check_out: date) -> int:
        """Return total price in cents for the stay."""
        pass


class BaseRateStrategy(PricingStrategy):
    """Simple flat rate per night based on room's base rate."""

    def calculate_total(self, room: Room, check_in: date, check_out: date) -> int:
        nights = (check_out - check_in).days
        return room.base_rate_cents * nights


class SeasonalPricingStrategy(PricingStrategy):
    """Higher rates during peak seasons."""

    PEAK_MONTHS = {6, 7, 8, 12}  # Summer + December holidays
    PEAK_MULTIPLIER = 1.5

    def calculate_total(self, room: Room, check_in: date, check_out: date) -> int:
        total = 0
        current = check_in
        while current < check_out:
            rate = room.base_rate_cents
            if current.month in self.PEAK_MONTHS:
                rate = int(rate * self.PEAK_MULTIPLIER)
            total += rate
            current += timedelta(days=1)
        return total


class WeekendPricingStrategy(PricingStrategy):
    """Weekend surcharge on Friday and Saturday nights."""

    WEEKEND_DAYS = {4, 5}  # Friday=4, Saturday=5 (weekday() values)
    WEEKEND_MULTIPLIER = 1.25

    def calculate_total(self, room: Room, check_in: date, check_out: date) -> int:
        total = 0
        current = check_in
        while current < check_out:
            rate = room.base_rate_cents
            if current.weekday() in self.WEEKEND_DAYS:
                rate = int(rate * self.WEEKEND_MULTIPLIER)
            total += rate
            current += timedelta(days=1)
        return total


class CompositePricingStrategy(PricingStrategy):
    """Combines multiple pricing factors by layering multipliers per night.

    Instead of running each strategy independently, this calculates a
    per-night multiplier from all active modifiers and applies it once.
    """

    def __init__(self) -> None:
        self._peak_months: set[int] = {6, 7, 8, 12}
        self._peak_multiplier: float = 1.5
        self._weekend_days: set[int] = {4, 5}
        self._weekend_multiplier: float = 1.25

    def calculate_total(self, room: Room, check_in: date, check_out: date) -> int:
        total = 0
        current = check_in
        while current < check_out:
            multiplier = 1.0
            if current.month in self._peak_months:
                multiplier *= self._peak_multiplier
            if current.weekday() in self._weekend_days:
                multiplier *= self._weekend_multiplier
            total += int(room.base_rate_cents * multiplier)
            current += timedelta(days=1)
        return total
```

---

## 6. Room Allocation Algorithm

```python
class RoomAllocator:
    """Finds available rooms for a date range, considering existing reservations.

    The algorithm checks each room against all active (non-cancelled) reservations.
    A room is available if no active reservation overlaps the requested dates.
    """

    def __init__(self, rooms: list[Room], reservations: list[Reservation]):
        self._rooms = rooms
        self._reservations = reservations

    def find_available_rooms(self, check_in: date, check_out: date,
                             room_type: RoomType | None = None,
                             guest_count: int = 1) -> list[Room]:
        """Return rooms available for the entire date range."""
        if check_in >= check_out:
            raise ValueError("Check-in date must be before check-out date")

        available = []
        for room in self._rooms:
            if room_type is not None and room.room_type != room_type:
                continue
            if room.capacity < guest_count:
                continue
            if self.is_room_available(room, check_in, check_out):
                available.append(room)

        # Sort by floor (lower first), then by base rate (cheaper first)
        return sorted(available, key=lambda r: (r.floor, r.base_rate_cents))

    def is_room_available(self, room: Room, check_in: date, check_out: date) -> bool:
        for reservation in self._reservations:
            if reservation.room.room_number == room.room_number:
                if reservation.overlaps(check_in, check_out):
                    return False
        return True

    def count_available(self, target_date: date,
                        room_type: RoomType | None = None) -> int:
        """Count available rooms for a single date."""
        check_out = target_date + timedelta(days=1)
        return len(self.find_available_rooms(target_date, check_out, room_type))
```

---

## 7. Cancellation and Payment

```python
class CancellationPolicy(ABC):
    @abstractmethod
    def calculate_refund(self, reservation: Reservation) -> int:
        """Return refund amount in cents."""
        pass


class FreeCancellationPolicy(CancellationPolicy):
    """Full refund regardless of when you cancel."""

    def calculate_refund(self, reservation: Reservation) -> int:
        return reservation.amount_paid_cents


class TimeBasedCancellationPolicy(CancellationPolicy):
    """Free cancellation within a window; penalty after.

    - Cancel within `free_window_days` of booking: full refund
    - Cancel after: keep `penalty_percent` of total price
    """

    def __init__(self, free_window_days: int = 2, penalty_percent: float = 50.0):
        self._free_window_days = free_window_days
        self._penalty_percent = penalty_percent

    def calculate_refund(self, reservation: Reservation) -> int:
        days_since_booking = (date.today() - reservation.created_at).days

        if days_since_booking <= self._free_window_days:
            return reservation.amount_paid_cents

        penalty = int(reservation.total_price_cents * self._penalty_percent / 100)
        refund = max(0, reservation.amount_paid_cents - penalty)
        return refund


class Hotel:
    def __init__(self, name: str, rooms: list[Room],
                 pricing: PricingStrategy | None = None,
                 cancellation: CancellationPolicy | None = None,
                 overbooking_ratio: float = 1.0):
        self._name = name
        self._rooms = rooms
        self._reservations: list[Reservation] = []
        self._guests: dict[str, Guest] = {}
        self._pricing = pricing or CompositePricingStrategy()
        self._cancellation = cancellation or TimeBasedCancellationPolicy()
        self._overbooking_ratio = overbooking_ratio
        self._lock = threading.Lock()

    def register_guest(self, name: str, email: str, phone: str) -> Guest:
        guest = Guest.create(name, email, phone)
        self._guests[guest.guest_id] = guest
        return guest

    def search_available(self, check_in: date, check_out: date,
                         room_type: RoomType | None = None,
                         guest_count: int = 1) -> list[Room]:
        allocator = RoomAllocator(self._rooms, self._reservations)
        return allocator.find_available_rooms(check_in, check_out,
                                              room_type, guest_count)

    def make_reservation(self, guest: Guest, room: Room,
                         check_in: date, check_out: date) -> Reservation:
        if check_in >= check_out:
            raise ValueError("Check-in date must be before check-out date")

        with self._lock:
            allocator = RoomAllocator(self._rooms, self._reservations)

            # Prevent overlapping bookings on the same physical room
            if not allocator.is_room_available(room, check_in, check_out):
                raise ValueError(
                    f"Room {room.room_number} is already booked between "
                    f"{check_in} and {check_out}"
                )

            # Verify room-type capacity across every night in [check_in, check_out)
            total_of_type = sum(
                1 for r in self._rooms if r.room_type == room.room_type
            )
            max_bookings = int(total_of_type * self._overbooking_ratio)

            current = check_in
            while current < check_out:
                available_count = allocator.count_available(current, room.room_type)
                booked_count = total_of_type - available_count
                if booked_count >= max_bookings:
                    raise ValueError(
                        f"No {room.room_type.value} rooms available on {current} "
                        f"for stay {check_in} to {check_out}"
                    )
                current += timedelta(days=1)

            total_price = self._pricing.calculate_total(room, check_in, check_out)
            reservation = Reservation(guest, room, check_in, check_out, total_price)
            self._reservations = [*self._reservations, reservation]
            return reservation

    def confirm_reservation(self, reservation_id: str, deposit_cents: int) -> str:
        reservation = self._find_reservation(reservation_id)
        reservation.confirm(deposit_cents)
        return (f"Reservation {reservation_id} confirmed. "
                f"Deposit: ${deposit_cents / 100:.2f}")

    def check_in(self, reservation_id: str) -> str:
        reservation = self._find_reservation(reservation_id)
        reservation.check_in()
        return (f"Checked in: {reservation.guest.name} -> "
                f"Room {reservation.room.room_number}")

    def check_out(self, reservation_id: str) -> str:
        reservation = self._find_reservation(reservation_id)
        remaining = reservation.check_out()
        return (f"Checked out: {reservation.guest.name}. "
                f"Remaining charge: ${remaining / 100:.2f}")

    def cancel_reservation(self, reservation_id: str) -> str:
        reservation = self._find_reservation(reservation_id)
        refund = self._cancellation.calculate_refund(reservation)
        reservation.cancel(refund)
        return (f"Reservation {reservation_id} cancelled. "
                f"Refund: ${refund / 100:.2f}")

    def _find_reservation(self, reservation_id: str) -> Reservation:
        for r in self._reservations:
            if r.reservation_id == reservation_id:
                return r
        raise ValueError(f"Reservation {reservation_id} not found")
```

---

## 8. Interview Walkthrough

### Step 1: Build the Hotel

```python
def create_sample_hotel() -> Hotel:
    rooms = []
    # Floor 1: 5 Single rooms
    for i in range(1, 6):
        rooms.append(Room(f"1{i:02d}", RoomType.SINGLE, floor=1, base_rate_cents=10000))
    # Floor 2: 5 Double rooms
    for i in range(1, 6):
        rooms.append(Room(f"2{i:02d}", RoomType.DOUBLE, floor=2, base_rate_cents=15000))
    # Floor 3: 3 Suite rooms
    for i in range(1, 4):
        rooms.append(Room(f"3{i:02d}", RoomType.SUITE, floor=3, base_rate_cents=30000))
    # Floor 4: 2 Deluxe rooms
    for i in range(1, 3):
        rooms.append(Room(f"4{i:02d}", RoomType.DELUXE, floor=4, base_rate_cents=25000))

    return Hotel(
        name="Grand Hotel",
        rooms=rooms,
        pricing=CompositePricingStrategy(),
        cancellation=TimeBasedCancellationPolicy(free_window_days=2, penalty_percent=50),
        overbooking_ratio=1.1,  # Allow 10% overbooking
    )
```

### Step 2: Usage Demo

```python
hotel = create_sample_hotel()

# Register a guest
guest = hotel.register_guest("Alice Smith", "alice@example.com", "555-0100")

# Search for available rooms
check_in = date(2025, 7, 15)
check_out = date(2025, 7, 18)
available = hotel.search_available(check_in, check_out, RoomType.DOUBLE)
print(f"Available double rooms: {len(available)}")
for room in available:
    print(f"  {room}")

# Make a reservation
reservation = hotel.make_reservation(guest, available[0], check_in, check_out)
print(f"Total price: ${reservation.total_price_cents / 100:.2f}")

# Confirm with deposit (50%)
deposit = reservation.total_price_cents // 2
print(hotel.confirm_reservation(reservation.reservation_id, deposit))

# Check in
print(hotel.check_in(reservation.reservation_id))

# Check out
print(hotel.check_out(reservation.reservation_id))
```

---

## 9. Common Follow-Up Questions

### "How would you handle overbooking?"

The `overbooking_ratio` allows booking more rooms than physically available (e.g., 1.1 means
10% overbooking). If all rooms are occupied at check-in, offer the guest an upgrade to a
higher room type or partner hotel accommodation. Track overbooking statistics to tune the ratio.

### "How would you add loyalty tiers (Gold, Platinum)?"

Add a `LoyaltyTier` enum to `Guest`. Create a `LoyaltyPricingDecorator` that wraps any
`PricingStrategy` and applies tier-based discounts. This follows OCP -- existing strategies
remain unchanged.

### "How would you handle group bookings?"

Create a `GroupReservation` that contains multiple `Reservation` objects linked by a group ID.
Apply group discounts at the `PricingStrategy` level. The lifecycle transitions apply to
each room individually.

### "How would you scale this for a hotel chain?"

Each `Hotel` instance manages its own rooms. A `HotelChain` aggregator searches across
multiple hotels. For a distributed system, use a centralized reservation service with
database-level locks to prevent double-booking across instances.

---

## 10. Gotchas

- **Date range overlap logic.** Two reservations overlap if `start_a < end_b AND start_b < end_a`.
  Getting this wrong causes double-booking or phantom availability. The `overlaps` method uses
  strict less-than because check-out day is not a booked night.

- **Overbooking race condition.** Two concurrent reservations could both pass the availability
  check. The `threading.Lock` in `make_reservation` serializes booking operations. In a real
  system, use database-level optimistic locking.

- **Check-in date is not a check-out date.** A guest checking in on July 15 and out on July 18
  books 3 nights (15, 16, 17). A room becoming free on the 18th is available for a new guest
  checking in on the 18th. The overlap check must handle this boundary correctly.

- **Cancelled reservations still exist.** The `overlaps` method must skip cancelled reservations
  when checking availability. Forgetting this makes cancelled rooms permanently unavailable.

- **Pricing per night vs per stay.** Seasonal and weekend pricing vary by night. The pricing
  strategy must iterate day-by-day, not multiply a flat rate by the number of nights.

- **Deposit vs full payment.** Confirm requires a deposit. Check-out charges the remainder.
  If the deposit exceeds the total (e.g., from a price adjustment), the check-out should
  handle negative remaining amounts as a refund.

---

## 11. Quick Reference

```
+----------------------------+----------------------------------------+
| Component                  | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Guest (frozen)             | Immutable guest data: name, email      |
| Room                       | Physical room: type, floor, base rate  |
| Reservation                | Lifecycle: status, dates, payment      |
| PricingStrategy (ABC)      | Calculate total (base, seasonal, etc.) |
| CancellationPolicy (ABC)   | Calculate refund based on policy       |
| RoomAllocator              | Find available rooms for date range    |
| Hotel                      | Orchestrator: book, check-in/out       |
+----------------------------+----------------------------------------+

Reservation Lifecycle:
+------------------+------------------+------------------+
| Status           | Entry Action     | Exit To          |
+------------------+------------------+------------------+
| PENDING          | Created          | CONFIRMED,       |
|                  |                  | CANCELLED        |
| CONFIRMED        | Deposit paid     | CHECKED_IN,      |
|                  |                  | CANCELLED        |
| CHECKED_IN       | Guest arrived    | CHECKED_OUT      |
| CHECKED_OUT      | Final payment    | (terminal)       |
| CANCELLED        | Refund processed | (terminal)       |
+------------------+------------------+------------------+

Patterns used:
- Strategy       -> PricingStrategy, CancellationPolicy (swappable)
- Composite      -> CompositePricingStrategy layers multiple factors
- State          -> Reservation status transitions with guards
- Composition    -> Hotel has Rooms, Reservation links Guest + Room
- Immutability   -> Guest is frozen dataclass
- Thread safety  -> Lock in Hotel for concurrent booking
```
