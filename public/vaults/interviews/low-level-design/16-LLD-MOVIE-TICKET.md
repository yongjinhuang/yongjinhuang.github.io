# Design a Movie Ticket Booking System (BookMyShow)

The movie ticket booking system is a popular LLD interview question that tests your ability
to model hierarchical entities (Movie > Theater > Screen > Show > Seat), handle concurrent
seat selection, implement booking workflows with rollback, and design pricing strategies.
The core challenge is preventing double booking when multiple users try to select the same seat.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [Core Implementation](#3-core-implementation)
4. [Seat Locking Mechanism](#4-seat-locking-mechanism)
5. [Booking Workflow](#5-booking-workflow)
6. [Search and Pricing](#6-search-and-pricing)
7. [Interview Walkthrough](#7-interview-walkthrough)
8. [Common Follow-Up Questions](#8-common-follow-up-questions)
9. [Gotchas](#9-gotchas)
10. [Quick Reference](#10-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement               | Details                                          |
| --- | ------------------------- | ------------------------------------------------ |
| F1  | Movie catalog             | Movies with title, description, duration, genre  |
| F2  | Theater/Screen management | Theaters have multiple screens with seat layouts |
| F3  | Show scheduling           | Assign movies to screens at specific times       |
| F4  | Seat selection            | View available seats, select specific seats      |
| F5  | Seat types                | Regular, Premium, VIP with different pricing     |
| F6  | Booking workflow          | Select -> Lock -> Pay -> Confirm (with timeout)  |
| F7  | Concurrency               | Two users cannot book the same seat              |
| F8  | Cancellation              | Cancel booking with refund rules                 |
| F9  | Search                    | By movie, theater, city, time                    |
| F10 | Discounts                 | Coupon and promotional pricing                   |

### Non-Functional Requirements

| #   | Requirement                                           |
| --- | ----------------------------------------------------- |
| NF1 | Thread-safe seat booking (no double booking)          |
| NF2 | Seat locks expire after timeout (prevent ghost holds) |
| NF3 | Extensible pricing without modifying booking logic    |
| NF4 | Support for multiple cities and theaters              |

### Clarifying Questions to Ask

- "Do we need to support seat maps with specific row/column layouts?" (Yes)
- "How long should a seat lock last before expiring?" (10 minutes)
- "Can a user book multiple seats in one transaction?" (Yes)
- "Do we support partial refunds for cancellation?" (Yes, time-based)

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
    <p class="eyebrow">UML Class · Interviews</p>
    <h1>Class Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1344" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-lld-movie-ticket-0-0-title 16-lld-movie-ticket-0-0-desc">
        <title id="16-lld-movie-ticket-0-0-title">Class Diagram</title>
        <desc id="16-lld-movie-ticket-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across SeatType, SeatStatus, BookingStatus, Movie and 7 related components.</desc>
        <defs>
          <pattern id="16-lld-movie-ticket-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-lld-movie-ticket-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-lld-movie-ticket-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-lld-movie-ticket-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-lld-movie-ticket-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="16-lld-movie-ticket-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="16-lld-movie-ticket-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-lld-movie-ticket-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 344,400 V 440 Q 344,448 352,448 H 804 Q 812,448 812,456 V 736 Q 812,744 804,744 H 502 Q 494,744 494,752 V 900" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 464,1004 V 1068 Q 464,1076 456,1076 H 446 Q 438,1076 438,1084 V 1136" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 264,724 V 752 Q 264,760 256,760 H 240 Q 232,760 232,768 V 892" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 322,724 V 768 Q 322,776 330,776 H 426 Q 434,776 434,784 V 900" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 380,724 V 784 Q 380,792 388,792 H 428 a 6,6 0 0,1 12,0 H 488 a 6,6 0 0,1 12,0 H 658 Q 666,792 666,800 V 852" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 696,1056 V 1084 Q 696,1092 688,1092 H 506 Q 498,1092 498,1100 V 1136" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 531,428 V 456 Q 531,464 523,464 H 334 Q 326,464 326,472 V 540" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 621,428 V 472 Q 621,480 629,480 H 820 Q 828,480 828,488 V 800 Q 828,808 820,808 H 734 Q 726,808 726,816 V 852" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 576,428 V 488 Q 576,496 584,496 H 596 Q 604,496 604,504 V 596" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#16-lld-movie-ticket-0-0-arrow-open)"/>
        <rect class="dd-mask" x="136" y="56" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="136" y="56" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="136" y1="100" x2="328" y2="100" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="232" y="71" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="232" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SeatType</text>
        <text class="dd-txt-ink" x="148" y="116" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">REGULAR</text>
        <text class="dd-txt-ink" x="148" y="134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">PREMIUM</text>
        <text class="dd-txt-ink" x="148" y="152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VIP</text>
        <rect class="dd-mask" x="368" y="56" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="56" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="100" x2="560" y2="100" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="464" y="71" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="464" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SeatStatus</text>
        <text class="dd-txt-ink" x="380" y="116" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">AVAILABLE</text>
        <text class="dd-txt-ink" x="380" y="134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">LOCKED</text>
        <text class="dd-txt-ink" x="380" y="152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOKED</text>
        <rect class="dd-mask" x="600" y="48" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="48" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="600" y1="92" x2="792" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="696" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="696" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BookingStatus</text>
        <text class="dd-txt-ink" x="612" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">PENDING</text>
        <text class="dd-txt-ink" x="612" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CONFIRMED</text>
        <text class="dd-txt-ink" x="612" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CANCELLED</text>
        <text class="dd-txt-ink" x="612" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">EXPIRED</text>
        <rect class="dd-mask" x="136" y="892" width="192" height="124" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="136" y="892" width="192" height="124" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="136" y1="928" x2="328" y2="928" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="232" y="915" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Movie</text>
        <text class="dd-txt-ink" x="148" y="944" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str movie_id</text>
        <text class="dd-txt-ink" x="148" y="962" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str title</text>
        <text class="dd-txt-ink" x="148" y="980" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int duration_min</text>
        <text class="dd-txt-ink" x="148" y="998" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str genre</text>
        <rect class="dd-mask" x="368" y="1136" width="192" height="124" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="1136" width="192" height="124" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="1172" x2="560" y2="1172" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="464" y="1159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seat</text>
        <text class="dd-txt-ink" x="380" y="1188" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str seat_id</text>
        <text class="dd-txt-ink" x="380" y="1206" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str row</text>
        <text class="dd-txt-ink" x="380" y="1224" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int column</text>
        <text class="dd-txt-ink" x="380" y="1242" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+SeatType seat_type</text>
        <rect class="dd-mask" x="368" y="900" width="192" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="900" width="192" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="936" x2="560" y2="936" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="464" y="923" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Screen</text>
        <text class="dd-txt-ink" x="380" y="952" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str screen_id</text>
        <text class="dd-txt-ink" x="380" y="970" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str name</text>
        <text class="dd-txt-ink" x="380" y="988" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;Seat&gt; seats</text>
        <rect class="dd-mask" x="600" y="852" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="852" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="600" y1="888" x2="792" y2="888" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="696" y="875" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ShowSeat</text>
        <text class="dd-txt-ink" x="612" y="904" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Show show</text>
        <text class="dd-txt-ink" x="612" y="922" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Seat seat</text>
        <text class="dd-txt-ink" x="612" y="940" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+SeatStatus status</text>
        <text class="dd-txt-ink" x="612" y="958" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str locked_by</text>
        <text class="dd-txt-ink" x="612" y="976" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+datetime lock_expiry</text>
        <line class="dd-rule" x1="600" y1="986" x2="792" y2="986" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="612" y="1002" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+lock(user_id) bool</text>
        <text class="dd-txt-ink" x="612" y="1020" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+unlock()</text>
        <text class="dd-txt-ink" x="612" y="1038" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+book()</text>
        <rect class="dd-mask" x="200" y="540" width="244" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="200" y="540" width="244" height="184" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="200" y1="576" x2="444" y2="576" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="322" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Show</text>
        <text class="dd-txt-ink" x="212" y="592" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str show_id</text>
        <text class="dd-txt-ink" x="212" y="610" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Movie movie</text>
        <text class="dd-txt-ink" x="212" y="628" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Screen screen</text>
        <text class="dd-txt-ink" x="212" y="646" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+datetime start_time</text>
        <text class="dd-txt-ink" x="212" y="664" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict price_map</text>
        <line class="dd-rule" x1="200" y1="674" x2="444" y2="674" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="212" y="690" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_available_seats() List&lt;ShowSeat&gt;</text>
        <text class="dd-txt-ink" x="212" y="708" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+lock_seats(user_id, seat_ids) bool</text>
        <rect class="dd-mask" x="248" y="276" width="192" height="124" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="276" width="192" height="124" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="312" x2="440" y2="312" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="344" y="299" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Theater</text>
        <text class="dd-txt-ink" x="260" y="328" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str theater_id</text>
        <text class="dd-txt-ink" x="260" y="346" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str name</text>
        <text class="dd-txt-ink" x="260" y="364" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str city</text>
        <text class="dd-txt-ink" x="260" y="382" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;Screen&gt; screens</text>
        <rect class="dd-mask" x="480" y="244" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="244" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="280" x2="672" y2="280" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="576" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Booking</text>
        <text class="dd-txt-ink" x="492" y="296" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str booking_id</text>
        <text class="dd-txt-ink" x="492" y="314" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str user_id</text>
        <text class="dd-txt-ink" x="492" y="332" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Show show</text>
        <text class="dd-txt-ink" x="492" y="350" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;ShowSeat&gt; seats</text>
        <text class="dd-txt-ink" x="492" y="368" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int total_amount_cents</text>
        <line class="dd-rule" x1="480" y1="378" x2="672" y2="378" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="492" y="394" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+confirm()</text>
        <text class="dd-txt-ink" x="492" y="412" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+cancel()</text>
        <rect class="dd-mask" x="484" y="596" width="240" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="484" y="596" width="240" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="484" y1="640" x2="724" y2="640" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="604" y="611" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="604" y="629" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PricingStrategy</text>
        <text class="dd-txt-ink" x="496" y="656" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+calculate(base, seats, coupon)* int</text>
        <line class="dd-rule" x1="40" y1="1292" x2="920" y2="1292" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1308" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1318" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1326" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="1318" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1326" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 3. Core Implementation

### Enums and Data Classes

```python
from enum import Enum
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from abc import ABC, abstractmethod
import uuid
import threading
import time


class SeatType(Enum):
    REGULAR = "regular"
    PREMIUM = "premium"
    VIP = "vip"


class SeatStatus(Enum):
    AVAILABLE = "available"
    LOCKED = "locked"
    BOOKED = "booked"


class BookingStatus(Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


@dataclass(frozen=True)
class Movie:
    movie_id: str
    title: str
    duration_min: int
    genre: str
    description: str = ""

    @staticmethod
    def create(title: str, duration_min: int, genre: str,
               description: str = "") -> "Movie":
        return Movie(
            movie_id=str(uuid.uuid4())[:8],
            title=title,
            duration_min=duration_min,
            genre=genre,
            description=description,
        )


@dataclass(frozen=True)
class Seat:
    seat_id: str
    row: str
    column: int
    seat_type: SeatType

    @property
    def label(self) -> str:
        return f"{self.row}{self.column}"


@dataclass(frozen=True)
class Coupon:
    code: str
    discount_pct: float      # e.g. 10.0 for 10%
    max_discount: float       # Cap on discount amount
    valid_until: datetime
    min_seats: int = 1        # Minimum seats to apply

    def is_valid(self, num_seats: int) -> bool:
        return (datetime.now() < self.valid_until
                and num_seats >= self.min_seats)
```

### Screen and Show

```python
class Screen:
    def __init__(self, screen_id: str, name: str, seats: list[Seat]):
        self._screen_id = screen_id
        self._name = name
        self._seats = {s.seat_id: s for s in seats}

    @property
    def screen_id(self) -> str:
        return self._screen_id

    @property
    def name(self) -> str:
        return self._name

    @property
    def seats(self) -> list[Seat]:
        return list(self._seats.values())

    @staticmethod
    def create_standard(screen_id: str, name: str,
                        rows: int, cols: int) -> "Screen":
        """Create a screen with standard layout: first 2 rows VIP,
        next 3 Premium, rest Regular."""
        seats = []
        for r in range(rows):
            row_label = chr(ord("A") + r)
            if r < 2:
                seat_type = SeatType.VIP
            elif r < 5:
                seat_type = SeatType.PREMIUM
            else:
                seat_type = SeatType.REGULAR
            for c in range(1, cols + 1):
                seat = Seat(
                    seat_id=f"{screen_id}-{row_label}{c}",
                    row=row_label,
                    column=c,
                    seat_type=seat_type,
                )
                seats.append(seat)
        return Screen(screen_id, name, seats)
```

---

## 4. Seat Locking Mechanism

The `ShowSeat` class tracks per-show seat state with temporary locking to prevent
double booking. Locks expire after a configurable timeout.

```python
LOCK_TIMEOUT_SECONDS = 600  # 10 minutes


class ShowSeat:
    """Represents a specific seat for a specific show.
    Handles locking, booking, and expiry."""

    def __init__(self, show_id: str, seat: Seat, price: float):
        self._show_id = show_id
        self._seat = seat
        self._price = price
        self._status = SeatStatus.AVAILABLE
        self._locked_by: str | None = None
        self._lock_expiry: datetime | None = None
        self._booked_by: str | None = None

    @property
    def seat(self) -> Seat:
        return self._seat

    @property
    def price(self) -> float:
        return self._price

    @property
    def status(self) -> SeatStatus:
        self._check_lock_expiry()
        return self._status

    @property
    def locked_by(self) -> str | None:
        self._check_lock_expiry()
        return self._locked_by

    def is_available(self) -> bool:
        self._check_lock_expiry()
        return self._status == SeatStatus.AVAILABLE

    def lock(self, user_id: str) -> bool:
        """Attempt to lock this seat for a user. Returns True on success."""
        self._check_lock_expiry()
        if self._status != SeatStatus.AVAILABLE:
            return False
        self._status = SeatStatus.LOCKED
        self._locked_by = user_id
        self._lock_expiry = datetime.now() + timedelta(
            seconds=LOCK_TIMEOUT_SECONDS
        )
        return True

    def unlock(self, user_id: str) -> bool:
        """Release a lock. Only the lock holder can unlock."""
        self._check_lock_expiry()
        if self._status != SeatStatus.LOCKED:
            return False
        if self._locked_by != user_id:
            return False
        self._status = SeatStatus.AVAILABLE
        self._locked_by = None
        self._lock_expiry = None
        return True

    def book(self, user_id: str) -> bool:
        """Confirm booking. Seat must hold an unexpired lock by this user."""
        self._check_lock_expiry()
        if self._status != SeatStatus.LOCKED:
            return False
        if self._locked_by != user_id:
            return False
        self._status = SeatStatus.BOOKED
        self._booked_by = user_id
        self._locked_by = None
        self._lock_expiry = None
        return True

    def cancel(self) -> bool:
        """Cancel a booking, making the seat available again."""
        if self._status != SeatStatus.BOOKED:
            return False
        self._status = SeatStatus.AVAILABLE
        self._booked_by = None
        return True

    def _check_lock_expiry(self) -> None:
        """Auto-release expired locks."""
        if (self._status == SeatStatus.LOCKED
                and self._lock_expiry is not None
                and datetime.now() > self._lock_expiry):
            self._status = SeatStatus.AVAILABLE
            self._locked_by = None
            self._lock_expiry = None
```

### Show Class

```python
class Show:
    PRICE_MAP: dict[SeatType, float] = {
        SeatType.REGULAR: 10.00,
        SeatType.PREMIUM: 15.00,
        SeatType.VIP: 25.00,
    }

    def __init__(self, show_id: str, movie: Movie, screen: Screen,
                 start_time: datetime,
                 price_map: dict[SeatType, float] | None = None):
        self._show_id = show_id
        self._movie = movie
        self._screen = screen
        self._start_time = start_time
        self._price_map = price_map or self.PRICE_MAP
        self._lock = threading.Lock()

        # Create ShowSeat for every seat in the screen
        self._show_seats: dict[str, ShowSeat] = {}
        for seat in screen.seats:
            price = self._price_map.get(seat.seat_type, 10.00)
            self._show_seats[seat.seat_id] = ShowSeat(show_id, seat, price)

    @property
    def show_id(self) -> str:
        return self._show_id

    @property
    def movie(self) -> Movie:
        return self._movie

    @property
    def start_time(self) -> datetime:
        return self._start_time

    def get_available_seats(self) -> list[ShowSeat]:
        return [ss for ss in self._show_seats.values() if ss.is_available()]

    def get_seats_by_type(self, seat_type: SeatType) -> list[ShowSeat]:
        return [
            ss for ss in self._show_seats.values()
            if ss.seat.seat_type == seat_type and ss.is_available()
        ]

    def lock_seats(self, seat_ids: list[str],
                   user_id: str) -> list[ShowSeat]:
        """Atomically lock multiple seats. All-or-nothing."""
        with self._lock:
            # Verify all seats are available first
            show_seats = []
            for seat_id in seat_ids:
                if seat_id not in self._show_seats:
                    raise ValueError(f"Seat {seat_id} not found")
                ss = self._show_seats[seat_id]
                if not ss.is_available():
                    raise ValueError(
                        f"Seat {ss.seat.label} is not available"
                    )
                show_seats.append(ss)

            # Lock all seats atomically
            locked = []
            for ss in show_seats:
                if ss.lock(user_id):
                    locked.append(ss)
                else:
                    # Rollback: unlock everything we locked so far
                    for prev in locked:
                        prev.unlock(user_id)
                    raise ValueError(
                        f"Failed to lock seat {ss.seat.label}"
                    )
            return locked

    def book_seats(self, seat_ids: list[str], user_id: str) -> bool:
        """Confirm booking on previously locked seats."""
        with self._lock:
            for seat_id in seat_ids:
                ss = self._show_seats[seat_id]
                if not ss.book(user_id):
                    return False
            return True

    def cancel_seats(self, seat_ids: list[str]) -> None:
        """Cancel booked seats (for refund/cancellation)."""
        with self._lock:
            for seat_id in seat_ids:
                self._show_seats[seat_id].cancel()
```

---

## 5. Booking Workflow

### Pricing Strategy

```python
class PricingStrategy(ABC):
    @abstractmethod
    def calculate(self, base_prices: list[float],
                  coupon: Coupon | None = None) -> float:
        pass


class StandardPricing(PricingStrategy):
    """Sum of seat prices, apply coupon if valid."""

    def calculate(self, base_prices: list[float],
                  coupon: Coupon | None = None) -> float:
        total = sum(base_prices)
        if coupon is not None and coupon.is_valid(len(base_prices)):
            discount = min(
                total * coupon.discount_pct / 100.0,
                coupon.max_discount,
            )
            total = round(total - discount, 2)
        return round(total, 2)


class WeekendPricing(PricingStrategy):
    """20% surcharge on weekends, then apply coupon."""

    SURCHARGE = 1.20

    def calculate(self, base_prices: list[float],
                  coupon: Coupon | None = None) -> float:
        total = sum(p * self.SURCHARGE for p in base_prices)
        if coupon is not None and coupon.is_valid(len(base_prices)):
            discount = min(
                total * coupon.discount_pct / 100.0,
                coupon.max_discount,
            )
            total = round(total - discount, 2)
        return round(total, 2)
```

### Booking Manager

```python
@dataclass
class Booking:
    booking_id: str
    user_id: str
    show: Show
    seat_ids: list[str]
    total_amount: float
    status: BookingStatus
    created_at: datetime

    @staticmethod
    def create(user_id: str, show: Show, seat_ids: list[str],
               total_amount: float) -> "Booking":
        return Booking(
            booking_id=str(uuid.uuid4())[:8],
            user_id=user_id,
            show=show,
            seat_ids=list(seat_ids),
            total_amount=total_amount,
            status=BookingStatus.PENDING,
            created_at=datetime.now(),
        )


class BookingService:
    def __init__(self, pricing: PricingStrategy | None = None):
        self._bookings: dict[str, Booking] = {}
        self._pricing = pricing or StandardPricing()
        self._lock = threading.Lock()

    def start_booking(self, user_id: str, show: Show,
                      seat_ids: list[str],
                      coupon: Coupon | None = None) -> Booking:
        """Step 1: Lock seats and create pending booking."""
        # Lock seats (raises ValueError if unavailable)
        locked_seats = show.lock_seats(seat_ids, user_id)

        # Calculate price
        base_prices = [ss.price for ss in locked_seats]
        total = self._pricing.calculate(base_prices, coupon)

        booking = Booking.create(user_id, show, seat_ids, total)

        with self._lock:
            self._bookings[booking.booking_id] = booking

        return booking

    def confirm_booking(self, booking_id: str) -> Booking:
        """Step 2: After payment, confirm the booking."""
        with self._lock:
            if booking_id not in self._bookings:
                raise ValueError(f"Booking {booking_id} not found")
            booking = self._bookings[booking_id]

            if booking.status != BookingStatus.PENDING:
                raise ValueError(
                    f"Booking {booking_id} is {booking.status.value}"
                )

            success = booking.show.book_seats(
                booking.seat_ids, booking.user_id
            )
            if not success:
                booking.status = BookingStatus.EXPIRED
                raise ValueError("Seat lock expired, booking failed")

            booking.status = BookingStatus.CONFIRMED
            return booking

    def cancel_booking(self, booking_id: str) -> tuple[Booking, float]:
        """Cancel a confirmed booking. Returns booking and refund amount."""
        with self._lock:
            if booking_id not in self._bookings:
                raise ValueError(f"Booking {booking_id} not found")
            booking = self._bookings[booking_id]

            if booking.status != BookingStatus.CONFIRMED:
                raise ValueError("Can only cancel confirmed bookings")

            booking.show.cancel_seats(booking.seat_ids)
            booking.status = BookingStatus.CANCELLED

            refund = self._calculate_refund(booking)
            return booking, refund

    def _calculate_refund(self, booking: Booking) -> float:
        """Refund rules: >24h before show = 100%, >2h = 50%, else 0%."""
        time_to_show = (
            booking.show.start_time - datetime.now()
        ).total_seconds() / 3600

        if time_to_show > 24:
            return booking.total_amount
        if time_to_show > 2:
            return round(booking.total_amount * 0.5, 2)
        return 0.0
```

---

## 6. Search and Pricing

### Theater and Search

```python
class Theater:
    def __init__(self, theater_id: str, name: str, city: str,
                 screens: list[Screen]):
        self._theater_id = theater_id
        self._name = name
        self._city = city
        self._screens = {s.screen_id: s for s in screens}
        self._shows: list[Show] = []

    @property
    def theater_id(self) -> str:
        return self._theater_id

    @property
    def name(self) -> str:
        return self._name

    @property
    def city(self) -> str:
        return self._city

    def add_show(self, show: Show) -> None:
        self._shows.append(show)

    def get_shows_for_movie(self, movie_id: str) -> list[Show]:
        return [s for s in self._shows if s.movie.movie_id == movie_id]

    def get_shows_on_date(self, date: datetime) -> list[Show]:
        return [
            s for s in self._shows
            if s.start_time.date() == date.date()
        ]


class MovieSearchService:
    def __init__(self):
        self._theaters: dict[str, Theater] = {}
        self._movies: dict[str, Movie] = {}

    def add_theater(self, theater: Theater) -> None:
        self._theaters[theater.theater_id] = theater

    def add_movie(self, movie: Movie) -> None:
        self._movies[movie.movie_id] = movie

    def search_by_movie(self, title: str) -> list[Movie]:
        title_lower = title.lower()
        return [
            m for m in self._movies.values()
            if title_lower in m.title.lower()
        ]

    def search_by_city(self, city: str) -> list[Theater]:
        city_lower = city.lower()
        return [
            t for t in self._theaters.values()
            if t.city.lower() == city_lower
        ]

    def search_shows(self, movie_id: str, city: str,
                     date: datetime | None = None) -> list[Show]:
        theaters = self.search_by_city(city)
        shows = []
        for theater in theaters:
            theater_shows = theater.get_shows_for_movie(movie_id)
            if date is not None:
                theater_shows = [
                    s for s in theater_shows
                    if s.start_time.date() == date.date()
                ]
            shows.extend(theater_shows)
        return sorted(shows, key=lambda s: s.start_time)
```

---

## 7. Interview Walkthrough

### Usage Demo

```python
# Setup
movie = Movie.create("Inception", 148, "Sci-Fi")
screen = Screen.create_standard("SCR-1", "Screen 1", rows=8, cols=10)
show = Show(
    "SHOW-1", movie, screen,
    start_time=datetime.now() + timedelta(hours=48),
)

theater = Theater("TH-1", "CinePlex", "New York", [screen])
theater.add_show(show)

service = BookingService()

# User 1 books seats A1, A2 (VIP)
booking = service.start_booking(
    user_id="user-1",
    show=show,
    seat_ids=["SCR-1-A1", "SCR-1-A2"],
)
print(f"Pending booking: ${booking.total_amount:.2f}")

# Simulate payment success
confirmed = service.confirm_booking(booking.booking_id)
print(f"Confirmed: {confirmed.booking_id}")

# User 2 tries the same seats -- fails
try:
    service.start_booking(
        user_id="user-2",
        show=show,
        seat_ids=["SCR-1-A1"],
    )
except ValueError as e:
    print(f"Expected failure: {e}")

# User 2 books different seats with a coupon
coupon = Coupon(
    code="SAVE10",
    discount_pct=10.0,
    max_discount=5.00,
    valid_until=datetime.now() + timedelta(days=30),
)

booking2 = service.start_booking(
    user_id="user-2",
    show=show,
    seat_ids=["SCR-1-C3", "SCR-1-C4"],
    coupon=coupon,
)
service.confirm_booking(booking2.booking_id)
print(f"User 2 paid: ${booking2.total_amount:.2f}")

# Cancellation
cancelled, refund = service.cancel_booking(confirmed.booking_id)
print(f"Refund: ${refund:.2f}")
```

---

## 8. Common Follow-Up Questions

### "What happens if two users click the same seat at the same time?"

The `Show.lock_seats()` method uses a `threading.Lock()` so only one thread can lock
seats at a time. The second user gets a `ValueError` and must pick different seats.
In a distributed system, use Redis `SETNX` or a database row-level lock.

### "How would you handle seat maps with irregular layouts?"

Replace the simple row/column model with a `SeatLayout` class that stores a 2D grid
with null entries for gaps (aisles, pillars). Render the layout as a matrix for the
frontend.

### "How would you scale this for high-demand shows?"

Use a queue-based approach: users enter a virtual waiting room, are assigned a time slot,
and only allowed to select seats during their slot. This prevents thundering herd on
the seat lock mechanism.

### "How would you add food/beverage ordering during booking?"

Add an `AddOn` class with name, price, and category. The `Booking` holds a list of
add-ons. The `PricingStrategy` includes add-on totals in the final price.

### "How would you implement a recommendation system?"

Track user booking history (genres, theaters, times). Use collaborative filtering
or simple frequency-based recommendations. This is a system design question, not LLD.

---

## 9. Gotchas

- **Seat lock timeout is critical.** Without it, abandoned bookings permanently block
  seats. The `_check_lock_expiry()` method in `ShowSeat` auto-releases stale locks on
  every status check.

- **Atomic multi-seat locking.** If you lock seats one by one, a failure midway leaves
  some seats locked. The all-or-nothing approach in `lock_seats` with rollback prevents
  partial locks.

- **Coupon validation timing.** Validate the coupon at booking time, not at payment time.
  A coupon could expire between seat selection and payment. Store the applied discount
  on the booking.

- **Refund race condition.** A user could try to cancel while the payment processor is
  still confirming. Use the `BookingStatus` state machine to prevent illegal transitions.

- **Show time overlap.** When scheduling shows, verify that the screen is free for the
  movie duration plus cleanup time. Without this check, you can double-book a screen.

- **Price consistency.** Lock the price at booking creation time. If prices change between
  locking and confirming, the user should pay the price they saw during selection.

---

## 10. Quick Reference

```
+----------------------------+----------------------------------------+
| Entity                     | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Movie                      | Immutable catalog data                 |
| Seat                       | Physical seat: row, column, type       |
| Screen                     | Collection of seats with layout        |
| ShowSeat                   | Per-show seat: status, lock, price     |
| Show                       | Movie + Screen + time, atomic locking  |
| Theater                    | Screens + shows in a city              |
| Booking                    | User's reservation: seats + amount     |
| BookingService             | Workflow: lock -> pay -> confirm       |
| PricingStrategy (ABC)      | Calculate total with discounts         |
+----------------------------+----------------------------------------+

Booking State Machine:
  PENDING ----(payment)----> CONFIRMED
  PENDING ----(timeout)----> EXPIRED
  CONFIRMED --(cancel)-----> CANCELLED

Seat State Machine:
  AVAILABLE ---(lock)------> LOCKED
  LOCKED -----(book)-------> BOOKED
  LOCKED -----(timeout)----> AVAILABLE
  LOCKED -----(unlock)-----> AVAILABLE
  BOOKED -----(cancel)-----> AVAILABLE

Patterns used:
- Strategy       -> PricingStrategy (swappable pricing)
- State Machine  -> SeatStatus and BookingStatus transitions
- Factory        -> Static create() methods
- Composition    -> Theater has Screens, Screen has Seats
- Immutability   -> Movie, Seat, Coupon are frozen dataclasses
- Thread safety  -> Lock in Show for atomic seat operations
```
