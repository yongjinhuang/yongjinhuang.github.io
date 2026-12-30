# Design a Parking Lot System

The parking lot is the most frequently asked LLD interview question. It tests your ability to
identify entities, define relationships, apply inheritance and strategy patterns, and handle
real-world edge cases like payment calculation and capacity tracking.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [Core Implementation](#3-core-implementation)
4. [Payment System](#4-payment-system)
5. [Full Interview Walkthrough](#5-full-interview-walkthrough)
6. [Common Follow-Up Questions](#6-common-follow-up-questions)
7. [Gotchas](#7-gotchas)
8. [Quick Reference](#8-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement            | Details                                              |
| --- | ---------------------- | ---------------------------------------------------- |
| F1  | Multiple vehicle types | Motorcycle, Car, Bus/Truck                           |
| F2  | Multiple floors        | Each floor has spots of different sizes              |
| F3  | Entry/exit points      | Multiple entrances, track which gate was used        |
| F4  | Spot assignment        | Assign nearest available spot matching vehicle size  |
| F5  | Payment                | Calculate fee based on duration and vehicle type     |
| F6  | Capacity tracking      | Know available spots per floor per type in real-time |
| F7  | Ticket system          | Issue ticket on entry, collect on exit               |

### Non-Functional Requirements

| #   | Requirement                                           |
| --- | ----------------------------------------------------- |
| NF1 | Thread-safe (concurrent entry/exit)                   |
| NF2 | O(1) spot lookup for availability check               |
| NF3 | Extensible for new vehicle types without code changes |

### Clarifying Questions to Ask

- "Is the parking lot single or multi-floor?" (Multi-floor)
- "Can a motorcycle park in a car spot?" (Yes, smaller vehicles can use larger spots)
- "Is there a different rate per vehicle type?" (Yes)
- "Do we need a display board showing availability?" (Yes)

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
      <svg viewBox="0 0 960 1484" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-lld-parking-lot-0-0-title 03-lld-parking-lot-0-0-desc">
        <title id="03-lld-parking-lot-0-0-title">Class Diagram</title>
        <desc id="03-lld-parking-lot-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across VehicleType, SpotSize, Vehicle, Motorcycle and 9 related components.</desc>
        <defs>
          <pattern id="03-lld-parking-lot-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-lld-parking-lot-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-lld-parking-lot-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-lld-parking-lot-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-lld-parking-lot-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="03-lld-parking-lot-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="03-lld-parking-lot-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-lld-parking-lot-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 648,132 V 172 Q 648,180 656,180 H 760 Q 768,180 768,188 V 1196 Q 768,1204 760,1204 H 394 Q 386,1204 386,1212 V 1312" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 180,332 V 404 Q 180,412 188,412 H 776 Q 784,412 784,420 V 1212 Q 784,1220 776,1220 H 424 Q 416,1220 416,1228 V 1312" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 412,332 V 420 Q 412,428 420,428 H 762 a 6,6 0 0,1 12,0 H 792 Q 800,428 800,436 V 1228 Q 800,1236 792,1236 H 454 Q 446,1236 446,1244 V 1312" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 420,600 V 656 Q 420,664 412,664 H 263 Q 255,664 255,672 V 816" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 652,600 V 672 Q 652,680 644,680 H 308 Q 300,680 300,688 V 816" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 617,392 V 436 Q 617,444 625,444 H 762 a 6,6 0 0,1 12,0 H 778 a 6,6 0 0,1 12,0 H 808 Q 816,444 816,452 V 688 Q 816,696 808,696 H 806 a 6,6 0 0,0 -12,0 H 790 a 6,6 0 0,0 -12,0 H 774 a 6,6 0 0,0 -12,0 H 540 Q 532,696 532,704 V 788" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 536,920 V 932 Q 536,940 528,940 H 398 Q 390,940 390,948 V 1000" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 424,1184 V 1244 Q 424,1252 416,1252 H 392 a 6,6 0 0,0 -12,0 H 364 Q 356,1252 356,1260 V 1312" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 154,644 V 704 Q 154,712 162,712 H 249 a 6,6 0 0,1 12,0 H 294 a 6,6 0 0,1 12,0 H 526 a 6,6 0 0,1 12,0 H 762 a 6,6 0 0,1 12,0 H 778 a 6,6 0 0,1 12,0 H 794 a 6,6 0 0,1 12,0 H 824 Q 832,712 832,720 V 1260 Q 832,1268 824,1268 H 484 Q 476,1268 476,1276 V 1312" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 214,644 V 720 Q 214,728 222,728 H 249 a 6,6 0 0,1 12,0 H 294 a 6,6 0 0,1 12,0 H 526 a 6,6 0 0,1 12,0 H 762 a 6,6 0 0,1 12,0 H 778 a 6,6 0 0,1 12,0 H 794 a 6,6 0 0,1 12,0 H 840 Q 848,728 848,736 V 948 Q 848,956 840,956 H 838 a 6,6 0 0,0 -12,0 H 806 a 6,6 0 0,0 -12,0 H 790 a 6,6 0 0,0 -12,0 H 774 a 6,6 0 0,0 -12,0 H 458 Q 450,956 450,964 V 1000" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 679,392 V 452 Q 679,460 687,460 H 762 a 6,6 0 0,1 12,0 H 778 a 6,6 0 0,1 12,0 H 794 a 6,6 0 0,1 12,0 H 810 a 6,6 0 0,1 12,0 H 856 Q 864,460 864,468 V 736 Q 864,744 856,744 H 854 a 6,6 0 0,0 -12,0 H 838 a 6,6 0 0,0 -12,0 H 806 a 6,6 0 0,0 -12,0 H 790 a 6,6 0 0,0 -12,0 H 774 a 6,6 0 0,0 -12,0 H 538 a 6,6 0 0,0 -12,0 H 353 Q 345,744 345,752 V 816" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-lld-parking-lot-0-0-arrow-open)"/>
        <rect class="dd-mask" x="88" y="48" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="88" y="48" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="88" y1="92" x2="280" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="184" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="184" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VehicleType</text>
        <text class="dd-txt-ink" x="100" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MOTORCYCLE</text>
        <text class="dd-txt-ink" x="100" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CAR</text>
        <text class="dd-txt-ink" x="100" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BUS</text>
        <rect class="dd-mask" x="320" y="48" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="320" y="48" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="320" y1="92" x2="512" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="416" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="416" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SpotSize</text>
        <text class="dd-txt-ink" x="332" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SMALL</text>
        <text class="dd-txt-ink" x="332" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MEDIUM</text>
        <text class="dd-txt-ink" x="332" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">LARGE</text>
        <rect class="dd-mask" x="320" y="1312" width="192" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="320" y="1312" width="192" height="88" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="320" y1="1348" x2="512" y2="1348" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="416" y="1335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vehicle</text>
        <text class="dd-txt-ink" x="332" y="1364" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str license_plate</text>
        <text class="dd-txt-ink" x="332" y="1382" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+VehicleType vehicle_type</text>
        <rect class="dd-mask" x="552" y="80" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="552" y="80" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="552" y1="116" x2="744" y2="116" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="648" y="103" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Motorcycle</text>
        <rect class="dd-mask" x="84" y="280" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="84" y="280" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="84" y1="316" x2="276" y2="316" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="180" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Car</text>
        <rect class="dd-mask" x="316" y="280" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="316" y="280" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="316" y1="316" x2="508" y2="316" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="412" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bus</text>
        <rect class="dd-mask" x="320" y="1000" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="320" y="1000" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="320" y1="1036" x2="512" y2="1036" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="416" y="1023" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ParkingSpot</text>
        <text class="dd-txt-ink" x="332" y="1052" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str spot_id</text>
        <text class="dd-txt-ink" x="332" y="1070" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int floor</text>
        <text class="dd-txt-ink" x="332" y="1088" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+SpotSize size</text>
        <text class="dd-txt-ink" x="332" y="1106" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+bool is_available</text>
        <text class="dd-txt-ink" x="332" y="1124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Vehicle vehicle</text>
        <line class="dd-rule" x1="320" y1="1134" x2="512" y2="1134" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="332" y="1150" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+park(vehicle)</text>
        <text class="dd-txt-ink" x="332" y="1168" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+remove_vehicle()</text>
        <rect class="dd-mask" x="436" y="788" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="436" y="788" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="436" y1="824" x2="628" y2="824" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="532" y="811" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ParkingFloor</text>
        <text class="dd-txt-ink" x="448" y="840" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int floor_number</text>
        <text class="dd-txt-ink" x="448" y="858" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;ParkingSpot&gt; spots</text>
        <line class="dd-rule" x1="436" y1="868" x2="628" y2="868" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="448" y="884" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_available_spots()</text>
        <text class="dd-txt-ink" x="448" y="902" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+park_vehicle(vehicle)</text>
        <rect class="dd-mask" x="548" y="224" width="200" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="548" y="224" width="200" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="548" y1="260" x2="748" y2="260" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="648" y="247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ParkingLot</text>
        <text class="dd-txt-ink" x="560" y="276" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;ParkingFloor&gt; floors</text>
        <text class="dd-txt-ink" x="560" y="294" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List entry_gates</text>
        <text class="dd-txt-ink" x="560" y="312" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List exit_gates</text>
        <line class="dd-rule" x1="548" y1="322" x2="748" y2="322" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="560" y="338" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+enter(vehicle) ParkingTicket</text>
        <text class="dd-txt-ink" x="560" y="356" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+exit(ticket_id) float</text>
        <text class="dd-txt-ink" x="560" y="374" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_availability()</text>
        <rect class="dd-mask" x="88" y="504" width="192" height="140" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="88" y="504" width="192" height="140" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="88" y1="540" x2="280" y2="540" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="184" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ParkingTicket</text>
        <text class="dd-txt-ink" x="100" y="556" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str ticket_id</text>
        <text class="dd-txt-ink" x="100" y="574" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Vehicle vehicle</text>
        <text class="dd-txt-ink" x="100" y="592" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+ParkingSpot spot</text>
        <text class="dd-txt-ink" x="100" y="610" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+datetime entry_time</text>
        <text class="dd-txt-ink" x="100" y="628" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+datetime exit_time</text>
        <rect class="dd-mask" x="204" y="816" width="192" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="204" y="816" width="192" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="204" y1="860" x2="396" y2="860" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="831" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="300" y="849" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PaymentStrategy</text>
        <text class="dd-txt-ink" x="216" y="876" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+calculate(ticket)* float</text>
        <rect class="dd-mask" x="320" y="548" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="320" y="548" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="320" y1="584" x2="512" y2="584" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="416" y="571" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HourlyPricing</text>
        <rect class="dd-mask" x="552" y="548" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="552" y="548" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="552" y1="584" x2="744" y2="584" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="648" y="571" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FlatRatePricing</text>
        <line class="dd-rule" x1="40" y1="1432" x2="920" y2="1432" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1448" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1458" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1466" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="1458" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1466" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 3. Core Implementation

### Enums and Base Classes

```python
from enum import Enum
from dataclasses import dataclass, field
from datetime import datetime
import uuid
import threading


class VehicleType(Enum):
    MOTORCYCLE = "motorcycle"
    CAR = "car"
    BUS = "bus"


class SpotSize(Enum):
    SMALL = 1     # Fits motorcycle
    MEDIUM = 2    # Fits car
    LARGE = 3     # Fits bus


# Map vehicle types to the minimum spot size they need
VEHICLE_TO_MIN_SPOT: dict[VehicleType, SpotSize] = {
    VehicleType.MOTORCYCLE: SpotSize.SMALL,
    VehicleType.CAR: SpotSize.MEDIUM,
    VehicleType.BUS: SpotSize.LARGE,
}
```

### Vehicle

```python
@dataclass(frozen=True)
class Vehicle:
    license_plate: str
    vehicle_type: VehicleType

    def required_spot_size(self) -> SpotSize:
        return VEHICLE_TO_MIN_SPOT[self.vehicle_type]
```

### Parking Spot

```python
class ParkingSpot:
    def __init__(self, spot_id: str, floor: int, size: SpotSize):
        self._spot_id = spot_id
        self._floor = floor
        self._size = size
        self._vehicle: Vehicle | None = None

    @property
    def spot_id(self) -> str:
        return self._spot_id

    @property
    def floor(self) -> int:
        return self._floor

    @property
    def size(self) -> SpotSize:
        return self._size

    @property
    def is_available(self) -> bool:
        return self._vehicle is None

    @property
    def vehicle(self) -> Vehicle | None:
        return self._vehicle

    def can_fit(self, vehicle: Vehicle) -> bool:
        return self.is_available and self._size.value >= vehicle.required_spot_size().value

    def park(self, vehicle: Vehicle) -> None:
        if not self.can_fit(vehicle):
            raise ValueError(f"Spot {self._spot_id} cannot fit {vehicle.vehicle_type.value}")
        self._vehicle = vehicle

    def remove_vehicle(self) -> Vehicle:
        if self._vehicle is None:
            raise ValueError(f"Spot {self._spot_id} is already empty")
        vehicle = self._vehicle
        self._vehicle = None
        return vehicle

    def __repr__(self) -> str:
        status = "OPEN" if self.is_available else f"OCCUPIED({self._vehicle.license_plate})"
        return f"Spot({self._spot_id}, {self._size.name}, {status})"
```

### Parking Ticket

```python
@dataclass
class ParkingTicket:
    ticket_id: str
    vehicle: Vehicle
    spot: ParkingSpot
    entry_time: datetime
    exit_time: datetime | None = None
    amount_paid: float = 0.0

    @staticmethod
    def create(vehicle: Vehicle, spot: ParkingSpot) -> "ParkingTicket":
        return ParkingTicket(
            ticket_id=str(uuid.uuid4())[:8],
            vehicle=vehicle,
            spot=spot,
            entry_time=datetime.now(),
        )
```

### Parking Floor

```python
class ParkingFloor:
    def __init__(self, floor_number: int, spots: list[ParkingSpot]):
        self._floor_number = floor_number
        self._spots = spots

    @property
    def floor_number(self) -> int:
        return self._floor_number

    def get_available_spots(self, vehicle_type: VehicleType | None = None) -> list[ParkingSpot]:
        if vehicle_type is None:
            return [s for s in self._spots if s.is_available]

        min_size = VEHICLE_TO_MIN_SPOT[vehicle_type]
        return [
            s for s in self._spots
            if s.is_available and s.size.value >= min_size.value
        ]

    def availability_summary(self) -> dict[SpotSize, dict[str, int]]:
        summary = {}
        for size in SpotSize:
            spots_of_size = [s for s in self._spots if s.size == size]
            summary[size] = {
                "total": len(spots_of_size),
                "available": len([s for s in spots_of_size if s.is_available]),
            }
        return summary

    def find_spot_for_vehicle(self, vehicle: Vehicle) -> ParkingSpot | None:
        """Find the best available spot (exact size match first, then larger)."""
        available = self.get_available_spots(vehicle.vehicle_type)
        if not available:
            return None
        # Prefer exact size match, then smallest available
        return min(available, key=lambda s: s.size.value)
```

### Parking Lot (Main Orchestrator)

```python
class ParkingLot:
    def __init__(self, name: str, floors: list[ParkingFloor]):
        self._name = name
        self._floors = floors
        self._active_tickets: dict[str, ParkingTicket] = {}
        self._vehicle_to_ticket: dict[str, str] = {}  # license_plate -> ticket_id
        self._lock = threading.Lock()

    def enter(self, vehicle: Vehicle) -> ParkingTicket:
        with self._lock:
            if vehicle.license_plate in self._vehicle_to_ticket:
                raise ValueError(f"Vehicle {vehicle.license_plate} is already parked")

            spot = self._find_spot(vehicle)
            if spot is None:
                raise ValueError(f"No available spot for {vehicle.vehicle_type.value}")

            spot.park(vehicle)
            ticket = ParkingTicket.create(vehicle, spot)
            self._active_tickets[ticket.ticket_id] = ticket
            self._vehicle_to_ticket[vehicle.license_plate] = ticket.ticket_id
            return ticket

    def exit(self, ticket_id: str, payment_strategy: "PaymentStrategy") -> ParkingTicket:
        with self._lock:
            if ticket_id not in self._active_tickets:
                raise ValueError(f"Ticket {ticket_id} not found")

            ticket = self._active_tickets[ticket_id]
            ticket.exit_time = datetime.now()
            ticket.amount_paid = payment_strategy.calculate(ticket)

            ticket.spot.remove_vehicle()
            del self._active_tickets[ticket_id]
            del self._vehicle_to_ticket[ticket.vehicle.license_plate]
            return ticket

    def get_availability(self) -> dict[int, dict[SpotSize, dict[str, int]]]:
        result = {}
        for floor in self._floors:
            result[floor.floor_number] = floor.availability_summary()
        return result

    def _find_spot(self, vehicle: Vehicle) -> ParkingSpot | None:
        for floor in self._floors:
            spot = floor.find_spot_for_vehicle(vehicle)
            if spot is not None:
                return spot
        return None
```

---

## 4. Payment System

Using the Strategy pattern so we can swap pricing algorithms without modifying the ParkingLot.

```python
from abc import ABC, abstractmethod
import math


class PaymentStrategy(ABC):
    @abstractmethod
    def calculate(self, ticket: ParkingTicket) -> float:
        pass


class HourlyRateStrategy(PaymentStrategy):
    """Different hourly rates per vehicle type."""

    RATES: dict[VehicleType, float] = {
        VehicleType.MOTORCYCLE: 1.0,
        VehicleType.CAR: 2.0,
        VehicleType.BUS: 5.0,
    }

    def calculate(self, ticket: ParkingTicket) -> float:
        if ticket.exit_time is None:
            raise ValueError("Exit time not set")

        duration = ticket.exit_time - ticket.entry_time
        hours = math.ceil(duration.total_seconds() / 3600)
        hours = max(hours, 1)  # Minimum 1 hour
        rate = self.RATES[ticket.vehicle.vehicle_type]
        return hours * rate


class FlatRateStrategy(PaymentStrategy):
    """Flat daily rate regardless of duration."""

    RATES: dict[VehicleType, float] = {
        VehicleType.MOTORCYCLE: 5.0,
        VehicleType.CAR: 10.0,
        VehicleType.BUS: 20.0,
    }

    def calculate(self, ticket: ParkingTicket) -> float:
        return self.RATES[ticket.vehicle.vehicle_type]


class ProgressiveRateStrategy(PaymentStrategy):
    """First 2 hours at base rate, then 1.5x after that."""

    BASE_RATES: dict[VehicleType, float] = {
        VehicleType.MOTORCYCLE: 1.0,
        VehicleType.CAR: 2.0,
        VehicleType.BUS: 5.0,
    }

    def calculate(self, ticket: ParkingTicket) -> float:
        if ticket.exit_time is None:
            raise ValueError("Exit time not set")

        duration = ticket.exit_time - ticket.entry_time
        hours = math.ceil(duration.total_seconds() / 3600)
        hours = max(hours, 1)
        rate = self.BASE_RATES[ticket.vehicle.vehicle_type]

        if hours <= 2:
            return hours * rate
        return (2 * rate) + ((hours - 2) * rate * 1.5)
```

---

## 5. Full Interview Walkthrough

### Step 1: Build the Lot

```python
def create_sample_parking_lot() -> ParkingLot:
    """Build a 3-floor parking lot for demonstration."""
    floors = []
    for floor_num in range(1, 4):
        spots = []
        # 10 small spots, 20 medium spots, 5 large spots per floor
        for i in range(10):
            spots.append(ParkingSpot(f"F{floor_num}-S{i}", floor_num, SpotSize.SMALL))
        for i in range(20):
            spots.append(ParkingSpot(f"F{floor_num}-M{i}", floor_num, SpotSize.MEDIUM))
        for i in range(5):
            spots.append(ParkingSpot(f"F{floor_num}-L{i}", floor_num, SpotSize.LARGE))
        floors.append(ParkingFloor(floor_num, spots))

    return ParkingLot("Downtown Garage", floors)
```

### Step 2: Usage Demo

```python
lot = create_sample_parking_lot()

# Vehicles arrive
car = Vehicle("ABC-123", VehicleType.CAR)
motorcycle = Vehicle("MOTO-1", VehicleType.MOTORCYCLE)
bus = Vehicle("BUS-99", VehicleType.BUS)

ticket_car = lot.enter(car)
ticket_moto = lot.enter(motorcycle)
ticket_bus = lot.enter(bus)

# Check availability
availability = lot.get_availability()
for floor_num, sizes in availability.items():
    for size, counts in sizes.items():
        print(f"Floor {floor_num} {size.name}: {counts['available']}/{counts['total']}")

# Vehicle exits
pricing = HourlyRateStrategy()
result = lot.exit(ticket_car.ticket_id, pricing)
print(f"Car paid: ${result.amount_paid:.2f}")
```

---

## 6. Common Follow-Up Questions

### "How would you add an electric vehicle charging spot?"

Add a `SpotFeature` enum (REGULAR, EV_CHARGING) to `ParkingSpot`. The `find_spot_for_vehicle`
method accepts an optional feature filter. This follows OCP -- no existing code changes.

### "How would you handle reservations?"

Add a `ReservationService` that pre-assigns spots with a time window. Mark spots as
`RESERVED` (not `AVAILABLE`, not `OCCUPIED`). Expire reservations after a grace period.

### "How would you add a display board?"

Use the Observer pattern. `ParkingLot` publishes events (VEHICLE_PARKED, VEHICLE_LEFT) and
`DisplayBoard` subscribes to update its counts.

### "What if two cars arrive at the same time?"

The `threading.Lock()` in `ParkingLot.enter()` ensures only one thread assigns a spot at a time.
For a distributed system, use a distributed lock (Redis, ZooKeeper).

### "How would you find the nearest available spot to the entrance?"

Add a `distance_from_entrance` attribute to each `ParkingSpot` (or compute it from floor number
and spot position). Sort available spots by distance before returning.

---

## 7. Gotchas

- **Motorcycle in car spot:** Smaller vehicles should be able to park in larger spots. The
  `can_fit` method handles this with `size.value >= required_size.value`.

- **Concurrent access:** Without the lock, two threads could assign the same spot to different
  vehicles. Always mention thread safety in interviews.

- **Payment before exit:** In real systems, payment happens at a kiosk before the exit gate opens.
  Model this as a separate `PaymentService` that validates payment before `ParkingLot.exit()`.

- **Bus taking multiple spots:** Some designs require a bus to occupy multiple consecutive spots.
  This adds complexity -- discuss it as a follow-up, not in your initial design.

- **Re-entry with same plate:** The `vehicle_to_ticket` map prevents duplicate entries. Without
  it, a vehicle could park twice and orphan the first spot.

---

## 8. Quick Reference

```
+----------------------------+----------------------------------------+
| Entity                     | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Vehicle                    | Immutable data: plate + type           |
| ParkingSpot                | Single spot, knows if occupied         |
| ParkingFloor               | Collection of spots, availability      |
| ParkingLot                 | Orchestrator: enter, exit, find spot   |
| ParkingTicket              | Entry/exit timestamps, payment record  |
| PaymentStrategy (ABC)      | Calculate fee (hourly, flat, etc.)     |
+----------------------------+----------------------------------------+

Patterns used:
- Strategy     -> PaymentStrategy (swappable pricing)
- Factory      -> ParkingSpot creation per floor config
- Composition  -> ParkingLot has Floors, Floor has Spots
- Immutability -> Vehicle is frozen dataclass
- Thread safety-> Lock in ParkingLot for concurrent access
```
