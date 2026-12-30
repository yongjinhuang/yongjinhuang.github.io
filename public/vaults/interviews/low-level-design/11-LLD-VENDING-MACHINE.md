# Design a Vending Machine

The vending machine is a classic LLD interview question that tests your ability to implement the
State pattern, handle monetary transactions, and manage inventory. It is a great problem because
it has clear state transitions that can be drawn on a whiteboard and a natural fit for several
design patterns.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [State Machine](#3-state-machine)
4. [Core Implementation](#4-core-implementation)
5. [Payment and Change Calculation](#5-payment-and-change-calculation)
6. [Admin Operations](#6-admin-operations)
7. [Interview Walkthrough](#7-interview-walkthrough)
8. [Common Follow-Up Questions](#8-common-follow-up-questions)
9. [Gotchas](#9-gotchas)
10. [Quick Reference](#10-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement      | Details                                                    |
| --- | ---------------- | ---------------------------------------------------------- |
| F1  | Product slots    | Multiple products stored in slots with quantity tracking   |
| F2  | Insert money     | Accept coins and bills, track running balance              |
| F3  | Select product   | User selects by slot code (e.g., A1, B2)                   |
| F4  | Dispense product | Deliver product if balance is sufficient and item in stock |
| F5  | Return change    | Calculate and return change using greedy coin algorithm    |
| F6  | Refund           | User can cancel and get full refund at any point           |
| F7  | Admin restock    | Admin can restock products and collect money               |
| F8  | Display          | Show available products, prices, and current balance       |

### Non-Functional Requirements

| #   | Requirement                                              |
| --- | -------------------------------------------------------- |
| NF1 | Thread-safe (concurrent users at multi-unit deployments) |
| NF2 | Extensible for new payment types (card, mobile)          |
| NF3 | Clear state transitions with no invalid states           |

### Clarifying Questions to Ask

- "What denominations are accepted?" (Coins: 5c, 10c, 25c, 50c, $1. Bills: $1, $5)
- "Can the machine run out of change?" (Yes, handle this gracefully)
- "Is there an admin interface for restocking?" (Yes, separate from customer flow)
- "Can multiple users interact simultaneously?" (One at a time per machine, but thread-safe)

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
      <svg viewBox="0 0 960 1272" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-lld-vending-machine-0-0-title 11-lld-vending-machine-0-0-desc">
        <title id="11-lld-vending-machine-0-0-title">Class Diagram</title>
        <desc id="11-lld-vending-machine-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across Denomination, VendingState, Product, Slot and 6 related components.</desc>
        <defs>
          <pattern id="11-lld-vending-machine-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-lld-vending-machine-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-lld-vending-machine-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-lld-vending-machine-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-lld-vending-machine-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="11-lld-vending-machine-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="11-lld-vending-machine-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-lld-vending-machine-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 436,148 V 208 Q 436,216 444,216 H 780 Q 788,216 788,224 V 788 Q 788,796 780,796 H 382 Q 374,796 374,804 V 904" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-lld-vending-machine-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 668,148 V 224 Q 668,232 676,232 H 796 Q 804,232 804,240 V 804 Q 804,812 796,812 H 422 Q 414,812 414,820 V 904" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-lld-vending-machine-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 300,404 V 492 Q 300,500 308,500 H 782 a 6,6 0 0,1 12,0 H 812 Q 820,500 820,508 V 820 Q 820,828 812,828 H 462 Q 454,828 454,836 V 904" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-lld-vending-machine-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 530,480 V 508 Q 530,516 522,516 H 436 Q 428,516 428,524 V 608" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-lld-vending-machine-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 432,776 V 836 Q 432,844 440,844 H 448 a 6,6 0 0,1 12,0 H 828 Q 836,844 836,852 V 1048 Q 836,1056 828,1056 H 448 Q 440,1056 440,1064 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-lld-vending-machine-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 574,480 V 524 Q 574,532 582,532 H 654 Q 662,532 662,540 V 644" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-lld-vending-machine-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 618,480 V 540 Q 618,548 626,548 H 656 a 6,6 0 0,1 12,0 H 782 a 6,6 0 0,1 12,0 H 798 a 6,6 0 0,1 12,0 H 814 a 6,6 0 0,1 12,0 H 844 Q 852,548 852,556 V 852 Q 852,860 844,860 H 842 a 6,6 0 0,0 -12,0 H 502 Q 494,860 494,868 V 904" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-lld-vending-machine-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 486,480 V 556 Q 486,564 478,564 H 434 a 6,6 0 0,0 -12,0 H 204 Q 196,564 196,572 V 624" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-lld-vending-machine-0-0-arrow-open)"/>
        <rect class="dd-mask" x="108" y="48" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="108" y="48" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="108" y1="92" x2="300" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="204" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="204" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Denomination</text>
        <text class="dd-txt-ink" x="120" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">NICKEL_5</text>
        <text class="dd-txt-ink" x="120" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DIME_10</text>
        <text class="dd-txt-ink" x="120" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">QUARTER_25</text>
        <text class="dd-txt-ink" x="120" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">HALF_DOLLAR_50</text>
        <text class="dd-txt-ink" x="120" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DOLLAR_COIN_100</text>
        <rect class="dd-mask" x="100" y="624" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="100" y="624" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="100" y1="668" x2="292" y2="668" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="196" y="639" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="196" y="657" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VendingState</text>
        <text class="dd-txt-ink" x="112" y="684" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">IDLE</text>
        <text class="dd-txt-ink" x="112" y="702" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">HAS_MONEY</text>
        <text class="dd-txt-ink" x="112" y="720" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DISPENSING</text>
        <text class="dd-txt-ink" x="112" y="738" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">OUT_OF_SERVICE</text>
        <rect class="dd-mask" x="340" y="1100" width="192" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="340" y="1100" width="192" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="340" y1="1136" x2="532" y2="1136" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="436" y="1123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Product</text>
        <text class="dd-txt-ink" x="352" y="1152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str name</text>
        <text class="dd-txt-ink" x="352" y="1170" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int price_cents</text>
        <rect class="dd-mask" x="332" y="608" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="332" y="608" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="332" y1="644" x2="524" y2="644" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="428" y="631" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Slot</text>
        <text class="dd-txt-ink" x="344" y="660" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str code</text>
        <text class="dd-txt-ink" x="344" y="678" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Product product</text>
        <text class="dd-txt-ink" x="344" y="696" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int quantity</text>
        <text class="dd-txt-ink" x="344" y="714" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int price_cents</text>
        <line class="dd-rule" x1="332" y1="724" x2="524" y2="724" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="344" y="740" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+is_available() bool</text>
        <text class="dd-txt-ink" x="344" y="758" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+dispense() Product</text>
        <rect class="dd-mask" x="564" y="644" width="204" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="564" y="644" width="204" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="564" y1="680" x2="768" y2="680" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="666" y="667" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ChangeCalculator</text>
        <text class="dd-txt-ink" x="576" y="696" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict available_coins</text>
        <line class="dd-rule" x1="564" y1="706" x2="768" y2="706" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="576" y="722" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+make_change(amount) List&lt;int&gt;</text>
        <rect class="dd-mask" x="328" y="904" width="212" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="328" y="904" width="212" height="132" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="948" x2="540" y2="948" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="434" y="919" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="434" y="937" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">StateHandler</text>
        <text class="dd-txt-ink" x="340" y="964" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+insert_money(machine, denom)*</text>
        <text class="dd-txt-ink" x="340" y="982" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+select_product(machine, code)*</text>
        <text class="dd-txt-ink" x="340" y="1000" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+dispense(machine)*</text>
        <text class="dd-txt-ink" x="340" y="1018" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+refund(machine)*</text>
        <rect class="dd-mask" x="340" y="96" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="340" y="96" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="340" y1="132" x2="532" y2="132" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="436" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IdleState</text>
        <rect class="dd-mask" x="572" y="96" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="572" y="96" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="572" y1="132" x2="764" y2="132" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="668" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HasMoneyState</text>
        <rect class="dd-mask" x="204" y="352" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="204" y="352" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="204" y1="388" x2="396" y2="388" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="300" y="375" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DispensingState</text>
        <rect class="dd-mask" x="436" y="276" width="232" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="436" y="276" width="232" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="436" y1="312" x2="668" y2="312" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="552" y="299" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VendingMachine</text>
        <text class="dd-txt-ink" x="448" y="328" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict&lt;str, Slot&gt; slots</text>
        <text class="dd-txt-ink" x="448" y="346" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int balance_cents</text>
        <text class="dd-txt-ink" x="448" y="364" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+VendingState state</text>
        <text class="dd-txt-ink" x="448" y="382" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+ChangeCalculator change_calculator</text>
        <line class="dd-rule" x1="436" y1="392" x2="668" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="448" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+insert_money(denom)</text>
        <text class="dd-txt-ink" x="448" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+select_product(code)</text>
        <text class="dd-txt-ink" x="448" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+refund() List&lt;int&gt;</text>
        <text class="dd-txt-ink" x="448" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_display() str</text>
        <line class="dd-rule" x1="40" y1="1220" x2="920" y2="1220" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1236" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1246" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1254" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="1246" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1254" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 3. State Machine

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
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 660" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-lld-vending-machine-1-1-title 11-lld-vending-machine-1-1-desc">
        <title id="11-lld-vending-machine-1-1-title">State Machine</title>
        <desc id="11-lld-vending-machine-1-1-desc">State Machine diagram for 3. State Machine illustrating relationships across [start], IDLE, HAS_MONEY, DISPENSING and 1 related components.</desc>
        <defs>
          <pattern id="11-lld-vending-machine-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-lld-vending-machine-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-lld-vending-machine-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-lld-vending-machine-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-lld-vending-machine-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-lld-vending-machine-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 508,64 V 76 Q 508,84 516,84 H 542 Q 550,84 550,92 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-lld-vending-machine-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 485,240 V 252 Q 485,260 477,260 H 434 Q 426,260 426,268 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-lld-vending-machine-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 370,368 V 284 Q 370,276 378,276 H 420 a 6,6 0 0,1 12,0 H 446 Q 454,276 454,284 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-lld-vending-machine-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 398,368 V 300 Q 398,292 390,292 H 376 a 6,6 0 0,0 -12,0 H 324 Q 316,292 316,284 V 108 Q 316,100 324,100 H 458 Q 466,100 466,108 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-lld-vending-machine-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 412,432 V 444 Q 412,452 420,452 H 527 Q 535,452 535,460 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-lld-vending-machine-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 489,512 V 476 Q 489,468 481,468 H 308 Q 300,468 300,460 V 124 Q 300,116 308,116 H 310 a 6,6 0 0,1 12,0 H 460 a 6,6 0 0,1 12,0 H 486 Q 494,116 494,124 V 176" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#11-lld-vending-machine-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 531,240 V 300 Q 531,308 539,308 H 619 Q 627,308 627,316 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-lld-vending-machine-1-1-arrow)"/>
        <path class="dd-line-link" d="M 581,368 V 332 Q 581,324 573,324 H 460 a 6,6 0 0,0 -12,0 H 432 a 6,6 0 0,0 -12,0 H 404 a 6,6 0 0,0 -12,0 H 376 a 6,6 0 0,0 -12,0 H 292 Q 284,324 284,316 V 140 Q 284,132 292,132 H 294 a 6,6 0 0,1 12,0 H 310 a 6,6 0 0,1 12,0 H 460 a 6,6 0 0,1 12,0 H 488 a 6,6 0 0,1 12,0 H 514 Q 522,132 522,140 V 176" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#11-lld-vending-machine-1-1-arrow-link)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 508,64 V 76 Q 508,84 516,84 H 542 Q 550,84 550,92 V 176"/>
        <rect class="dd-mask" x="434" y="308" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="480" y="317" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INSERT_MONEY()</text>
        <rect class="dd-mask" x="262" y="316" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="312" y="325" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INSERT MORE MON…</text>
        <rect class="dd-mask" x="324" y="190" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="352" y="199" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REFUND()</text>
        <rect class="dd-mask" x="424" y="459" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="474" y="468" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SELECT_PRODUCT(…</text>
        <rect class="dd-mask" x="308" y="286" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="358" y="295" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DISPENSE COMPLE…</text>
        <rect class="dd-mask" x="529" y="289" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="579" y="298" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ADMIN MAINTENAN…</text>
        <rect class="dd-mask" x="382" y="331" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="432" y="340" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTOCK / REPAIR</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="508" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: IDLE">
          <rect class="dd-mask" x="432" y="176" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="432" y="176" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="440" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="458" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="508" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDLE</text>
          <text class="dd-wm-accent" x="576" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: HAS_MONEY, OUT_OF_SERVICE">
          <rect class="dd-mask" x="336" y="368" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="368" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="374" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="362" y="383" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="412" y="411" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HAS_MONEY</text>
          <rect class="dd-mask" x="528" y="368" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="368" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="374" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="554" y="383" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="604" y="411" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OUT_OF_SERVICE</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: DISPENSING">
          <rect class="dd-mask" x="432" y="512" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="432" y="512" width="152" height="64" rx="8" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="440" y="518" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="458" y="527" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="508" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DISPENSING</text>
        </g>
        <line class="dd-rule" x1="40" y1="608" x2="920" y2="608" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="624" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="636" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="644" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="636" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="644" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="275" y="636" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="644" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

**Transitions:**

| From           | Event             | To             | Action                   |
| -------------- | ----------------- | -------------- | ------------------------ |
| IDLE           | Insert money      | HAS_MONEY      | Add to balance           |
| HAS_MONEY      | Insert money      | HAS_MONEY      | Add to balance           |
| HAS_MONEY      | Select (valid)    | DISPENSING     | Begin dispensing         |
| HAS_MONEY      | Select (invalid)  | HAS_MONEY      | Show error, keep balance |
| HAS_MONEY      | Refund            | IDLE           | Return all money         |
| DISPENSING     | Dispense complete | IDLE           | Give product + change    |
| Any            | Admin maintenance | OUT_OF_SERVICE | Lock machine             |
| OUT_OF_SERVICE | Admin unlock      | IDLE           | Resume operation         |

---

## 4. Core Implementation

### Enums and Data Classes

```python
from enum import Enum
from dataclasses import dataclass
from abc import ABC, abstractmethod
import threading


class Denomination(Enum):
    NICKEL = (5, True)
    DIME = (10, True)
    QUARTER = (25, True)
    HALF_DOLLAR = (50, True)
    DOLLAR_COIN = (100, True)
    BILL_1 = (100, False)
    BILL_5 = (500, False)

    @property
    def cents(self) -> int:
        return self.value[0]

    @property
    def is_coin(self) -> bool:
        return self.value[1]


class VendingState(Enum):
    IDLE = "idle"
    HAS_MONEY = "has_money"
    DISPENSING = "dispensing"
    OUT_OF_SERVICE = "out_of_service"


@dataclass(frozen=True)
class Product:
    name: str
    price_cents: int

    def __str__(self) -> str:
        return f"{self.name} (${self.price_cents / 100:.2f})"
```

### Slot

```python
class Slot:
    def __init__(self, code: str, product: Product, quantity: int, price_cents: int):
        self._code = code
        self._product = product
        self._quantity = quantity
        self._price_cents = price_cents

    @property
    def code(self) -> str:
        return self._code

    @property
    def product(self) -> Product:
        return self._product

    @property
    def quantity(self) -> int:
        return self._quantity

    @property
    def price_cents(self) -> int:
        return self._price_cents

    @price_cents.setter
    def price_cents(self, value: int) -> None:
        if value <= 0:
            raise ValueError("Price must be positive")
        self._price_cents = value

    def is_available(self) -> bool:
        return self._quantity > 0

    def dispense(self) -> Product:
        if not self.is_available():
            raise ValueError(f"Slot {self._code} is empty")
        self._quantity -= 1
        return self._product

    def restock(self, amount: int) -> None:
        if amount < 0:
            raise ValueError("Restock amount must be non-negative")
        self._quantity += amount

    def __repr__(self) -> str:
        status = f"x{self._quantity}" if self.is_available() else "EMPTY"
        return f"[{self._code}] {self._product.name} ${self._price_cents / 100:.2f} ({status})"
```

### Change Calculator

```python
class ChangeCalculator:
    """Calculates change from a finite coin pool.

    Tries a fast greedy pass first, then falls back to bounded backtracking
    when finite coin counts cause greedy to get stuck (e.g., making 30c
    from {25c: 1, 10c: 3, 5c: 0}).
    """

    # Only coins can be returned as change (not bills)
    COIN_VALUES = [100, 50, 25, 10, 5]

    def __init__(self) -> None:
        self._coin_pool: dict[int, int] = {v: 0 for v in self.COIN_VALUES}

    @property
    def coin_pool(self) -> dict[int, int]:
        return dict(self._coin_pool)

    def add_coins(self, value: int, count: int = 1) -> None:
        if value in self._coin_pool:
            self._coin_pool[value] += count

    def make_change(
        self, amount_cents: int, extra_coins: list[int] | None = None
    ) -> list[int] | None:
        """Return coin values summing to amount_cents, or None if impossible.

        extra_coins holds escrowed customer coins from the active transaction;
        they are committed to the pool only if the transaction succeeds.
        """
        if amount_cents < 0:
            return None

        base_pool = dict(self._coin_pool)
        for coin_val in extra_coins or []:
            if coin_val in base_pool:
                base_pool[coin_val] += 1

        if amount_cents == 0:
            self._coin_pool = base_pool
            return []

        # Fast path: greedy largest-first
        greedy_change: list[int] = []
        remaining = amount_cents
        greedy_pool = dict(base_pool)
        for coin_value in self.COIN_VALUES:
            while remaining >= coin_value and greedy_pool[coin_value] > 0:
                greedy_change.append(coin_value)
                remaining -= coin_value
                greedy_pool[coin_value] -= 1

        if remaining == 0:
            self._coin_pool = greedy_pool
            return greedy_change

        # Bounded backtracking fallback for finite coin inventory
        fallback = self._backtrack_change(0, amount_cents, base_pool)
        if fallback is None:
            return None

        for coin_value in fallback:
            base_pool[coin_value] -= 1
        self._coin_pool = base_pool
        return fallback

    def _backtrack_change(
        self, idx: int, remaining: int, pool: dict[int, int]
    ) -> list[int] | None:
        if remaining == 0:
            return []
        if idx >= len(self.COIN_VALUES):
            return None

        max_remaining_val = sum(
            c * pool[c] for c in self.COIN_VALUES[idx:]
        )
        if max_remaining_val < remaining:
            return None

        coin = self.COIN_VALUES[idx]
        max_take = min(remaining // coin, pool[coin])
        for count in range(max_take, -1, -1):
            sub = self._backtrack_change(
                idx + 1, remaining - count * coin, pool
            )
            if sub is not None:
                return [coin] * count + sub
        return None

    def load_coins(self, value: int, count: int) -> None:
        """Admin loads coins into the machine for making change."""
        if value not in self._coin_pool:
            raise ValueError(f"Invalid coin value: {value}")
        self._coin_pool[value] += count
```

### State Handlers

```python
class StateHandler(ABC):
    """Base class for state-specific behavior."""

    @abstractmethod
    def insert_money(self, machine: "VendingMachine", denomination: Denomination) -> str:
        pass

    @abstractmethod
    def select_product(self, machine: "VendingMachine", slot_code: str) -> str:
        pass

    @abstractmethod
    def refund(self, machine: "VendingMachine") -> str:
        pass


class IdleStateHandler(StateHandler):
    def insert_money(self, machine: "VendingMachine", denomination: Denomination) -> str:
        machine.insert_into_escrow(denomination)
        machine.set_state(VendingState.HAS_MONEY)
        return f"Inserted {denomination.name}. Balance: ${machine.balance_cents / 100:.2f}"

    def select_product(self, machine: "VendingMachine", slot_code: str) -> str:
        return "Please insert money first."

    def refund(self, machine: "VendingMachine") -> str:
        return "No money to refund."


class HasMoneyStateHandler(StateHandler):
    def insert_money(self, machine: "VendingMachine", denomination: Denomination) -> str:
        machine.insert_into_escrow(denomination)
        return f"Inserted {denomination.name}. Balance: ${machine.balance_cents / 100:.2f}"

    def select_product(self, machine: "VendingMachine", slot_code: str) -> str:
        slot = machine.get_slot(slot_code)
        if slot is None:
            return f"Invalid slot: {slot_code}"

        if not slot.is_available():
            return f"{slot.product.name} is out of stock."

        if machine.balance_cents < slot.price_cents:
            deficit = slot.price_cents - machine.balance_cents
            return (f"Insufficient funds. {slot.product.name} costs "
                    f"${slot.price_cents / 100:.2f}. Insert ${deficit / 100:.2f} more.")

        # Attempt to make change (including escrowed customer coins) before dispensing
        change_amount = machine.balance_cents - slot.price_cents
        escrow_coins = [d.cents for d in machine.escrow if d.is_coin]
        change_coins = machine.change_calculator.make_change(
            change_amount, extra_coins=escrow_coins
        )
        if change_coins is None:
            return f"Machine cannot make change for ${change_amount / 100:.2f}. Try exact amount."

        # Dispense and settle escrow
        machine.set_state(VendingState.DISPENSING)
        product = slot.dispense()
        machine.add_revenue(slot.price_cents)
        machine.clear_escrow()
        machine.set_state(VendingState.IDLE)

        if change_coins:
            change_str = ", ".join(f"{c}c" for c in change_coins)
            return (f"Dispensed: {product.name}. "
                    f"Change: ${change_amount / 100:.2f} ({change_str})")
        return f"Dispensed: {product.name}. No change due."

    def refund(self, machine: "VendingMachine") -> str:
        amount, returned_items = machine.release_escrow()
        machine.set_state(VendingState.IDLE)
        names = ", ".join(d.name for d in returned_items)
        return f"Refunded: ${amount / 100:.2f} ({names})"


class DispensingStateHandler(StateHandler):
    def insert_money(self, machine: "VendingMachine", denomination: Denomination) -> str:
        return "Please wait, dispensing in progress."

    def select_product(self, machine: "VendingMachine", slot_code: str) -> str:
        return "Please wait, dispensing in progress."

    def refund(self, machine: "VendingMachine") -> str:
        return "Cannot refund while dispensing."


class OutOfServiceHandler(StateHandler):
    def insert_money(self, machine: "VendingMachine", denomination: Denomination) -> str:
        return "Machine is out of service."

    def select_product(self, machine: "VendingMachine", slot_code: str) -> str:
        return "Machine is out of service."

    def refund(self, machine: "VendingMachine") -> str:
        return "Machine is out of service."
```

### Vending Machine (Main Orchestrator)

```python
class VendingMachine:
    STATE_HANDLERS: dict[VendingState, StateHandler] = {
        VendingState.IDLE: IdleStateHandler(),
        VendingState.HAS_MONEY: HasMoneyStateHandler(),
        VendingState.DISPENSING: DispensingStateHandler(),
        VendingState.OUT_OF_SERVICE: OutOfServiceHandler(),
    }

    def __init__(self, slots: list[Slot]) -> None:
        self._slots: dict[str, Slot] = {s.code: s for s in slots}
        self._state = VendingState.IDLE
        self._balance_cents = 0
        self._escrow: list[Denomination] = []
        self._total_revenue_cents = 0
        self._change_calculator = ChangeCalculator()
        self._lock = threading.Lock()

    @property
    def balance_cents(self) -> int:
        return self._balance_cents

    @property
    def escrow(self) -> list[Denomination]:
        return list(self._escrow)

    @property
    def state(self) -> VendingState:
        return self._state

    @property
    def change_calculator(self) -> ChangeCalculator:
        return self._change_calculator

    def set_state(self, state: VendingState) -> None:
        self._state = state

    def insert_into_escrow(self, denomination: Denomination) -> None:
        self._escrow = [*self._escrow, denomination]
        self._balance_cents += denomination.cents

    def clear_escrow(self) -> None:
        self._escrow = []
        self._balance_cents = 0

    def release_escrow(self) -> tuple[int, list[Denomination]]:
        amount = self._balance_cents
        items = list(self._escrow)
        self.clear_escrow()
        return amount, items

    def add_revenue(self, cents: int) -> None:
        self._total_revenue_cents += cents

    def get_slot(self, code: str) -> Slot | None:
        return self._slots.get(code)

    def insert_money(self, denomination: Denomination) -> str:
        with self._lock:
            handler = self.STATE_HANDLERS[self._state]
            return handler.insert_money(self, denomination)

    def select_product(self, slot_code: str) -> str:
        with self._lock:
            handler = self.STATE_HANDLERS[self._state]
            return handler.select_product(self, slot_code)

    def refund(self) -> str:
        with self._lock:
            handler = self.STATE_HANDLERS[self._state]
            return handler.refund(self)

    def get_display(self) -> str:
        lines = [f"=== Vending Machine (State: {self._state.value}) ==="]
        lines.append(f"Balance: ${self._balance_cents / 100:.2f}")
        lines.append("---")
        for slot in self._slots.values():
            lines.append(repr(slot))
        return "\n".join(lines)
```

---

## 5. Payment and Change Calculation

With unlimited coins, a greedy algorithm is optimal for canonical US denominations `{5, 10, 25, 50, 100}`. However, a real vending machine has a **finite coin inventory**, where pure greedy can fail: for example, making `30c` from `{25: 1, 10: 3, 5: 0}` causes greedy to take `25c` and fail on the remaining `5c`, whereas `3 x 10c` succeeds. `ChangeCalculator` therefore tries greedy as a fast path and falls back to **bounded backtracking** over the finite coin pool, while customer coins sit in **escrow** until purchase succeeds:

```
Example 1 (Greedy fast path): Make change for $1.35 (135 cents)
Available coins: {100: 5, 50: 3, 25: 10, 10: 10, 5: 10}
  -> Greedy picks [100, 25, 10] ($1.00 + $0.25 + $0.10)

Example 2 (Bounded backtracking fallback): Make change for $0.30 (30 cents)
Available coins: {100: 0, 50: 0, 25: 1, 10: 3, 5: 0}
  -> Greedy picks 25c, needs 5c (none left) -> backtracks to 0 x 25c -> [10, 10, 10]

If exact change is impossible, escrowed coins remain untouched so the
customer can either cancel for a full refund or pick another item.
```

---

## 6. Admin Operations

```python
class VendingMachineAdmin:
    """Separate admin interface to keep customer and admin concerns apart."""

    def __init__(self, machine: VendingMachine, admin_pin: str = "1234") -> None:
        self._machine = machine
        self._admin_pin = admin_pin

    def authenticate(self, pin: str) -> bool:
        return pin == self._admin_pin

    def restock(self, pin: str, slot_code: str, quantity: int) -> str:
        if not self.authenticate(pin):
            return "Authentication failed."

        slot = self._machine.get_slot(slot_code)
        if slot is None:
            return f"Invalid slot: {slot_code}"

        slot.restock(quantity)
        return f"Restocked {slot_code} with {quantity} items. New quantity: {slot.quantity}"

    def change_price(self, pin: str, slot_code: str, new_price_cents: int) -> str:
        if not self.authenticate(pin):
            return "Authentication failed."

        slot = self._machine.get_slot(slot_code)
        if slot is None:
            return f"Invalid slot: {slot_code}"

        slot.price_cents = new_price_cents
        return f"Updated {slot_code} price to ${new_price_cents / 100:.2f}"

    def load_change(self, pin: str, coin_value: int, count: int) -> str:
        if not self.authenticate(pin):
            return "Authentication failed."

        self._machine.change_calculator.load_coins(coin_value, count)
        return f"Loaded {count} x {coin_value}c coins."

    def collect_revenue(self, pin: str) -> str:
        if not self.authenticate(pin):
            return "Authentication failed."

        revenue = self._machine._total_revenue_cents
        self._machine._total_revenue_cents = 0
        return f"Collected revenue: ${revenue / 100:.2f}"

    def set_out_of_service(self, pin: str) -> str:
        if not self.authenticate(pin):
            return "Authentication failed."

        self._machine.set_state(VendingState.OUT_OF_SERVICE)
        return "Machine set to OUT_OF_SERVICE."

    def resume_service(self, pin: str) -> str:
        if not self.authenticate(pin):
            return "Authentication failed."

        self._machine.set_state(VendingState.IDLE)
        return "Machine resumed to IDLE."
```

---

## 7. Interview Walkthrough

### Step 1: Build the Machine

```python
def create_sample_machine() -> VendingMachine:
    slots = [
        Slot("A1", Product("Cola", 150), quantity=10, price_cents=150),
        Slot("A2", Product("Sprite", 150), quantity=8, price_cents=150),
        Slot("B1", Product("Chips", 125), quantity=5, price_cents=125),
        Slot("B2", Product("Candy Bar", 100), quantity=12, price_cents=100),
        Slot("C1", Product("Water", 100), quantity=15, price_cents=100),
        Slot("C2", Product("Juice", 200), quantity=6, price_cents=200),
    ]
    machine = VendingMachine(slots)

    # Pre-load change coins
    for coin_value in [5, 10, 25]:
        machine.change_calculator.load_coins(coin_value, 20)

    return machine
```

### Step 2: Usage Demo

```python
machine = create_sample_machine()

# Display available products
print(machine.get_display())

# Customer inserts money
print(machine.insert_money(Denomination.DOLLAR_COIN))   # Balance: $1.00
print(machine.insert_money(Denomination.QUARTER))        # Balance: $1.25
print(machine.insert_money(Denomination.QUARTER))        # Balance: $1.50

# Select a product
print(machine.select_product("A1"))  # Dispensed: Cola. No change due.

# Another customer - needs change
print(machine.insert_money(Denomination.BILL_1))         # Balance: $1.00
print(machine.select_product("B2"))  # Dispensed: Candy Bar. Change: $0.00
# Actually $1.00 - $1.00 = no change

# Customer wants refund
print(machine.insert_money(Denomination.QUARTER))
print(machine.refund())              # Refunded: $0.25

# Admin operations
admin = VendingMachineAdmin(machine)
print(admin.restock("1234", "A1", 5))
print(admin.collect_revenue("1234"))
```

---

## 8. Common Follow-Up Questions

### "How would you add credit card support?"

Extract a `PaymentMethod` interface with `charge(amount)` and `refund(amount)`. Cash and
card become two implementations. The vending machine delegates to the active payment method.
This follows OCP -- no changes to existing code.

### "How would you handle the machine running completely out of change?"

Track whether the machine can make change for any realistic overpayment. If the change pool
is critically low, display a "EXACT CHANGE ONLY" message and only allow purchases where
`balance == price`. This is a real-world feature on most vending machines.

### "How would you handle multiple products at the same price but different slots?"

The slot-based model already handles this. Each slot is independent. The product is just
descriptive data; the slot holds the price and quantity.

### "How would you add a touchscreen display?"

Use the Observer pattern. The `VendingMachine` publishes state change events, and a
`DisplayController` subscribes to render the UI. The core logic remains unchanged.

### "How would you handle power failures?"

Persist machine state (balances, inventory, change pool) to non-volatile storage after each
transaction. On startup, restore from the last saved state. If a transaction was in progress,
refund the balance.

---

## 9. Gotchas

- **Change before dispense.** Always verify that change can be made _before_ dispensing the
  product. Once the product is out, you cannot put it back. The implementation checks
  `make_change` first, then dispenses.

- **Thread safety on balance.** Without the lock, two rapid inserts could create a race
  condition on `_balance_cents`. The lock in `VendingMachine` serializes all operations.

- **Bill vs coin denomination overlap.** A $1 bill and a $1 coin have the same value (100
  cents) but are different physical objects. Storing `(cents, is_coin)` tuples in `Denomination`
  prevents Python's `Enum` from aliasing `BILL_1` to `DOLLAR_COIN`, and ensures only escrowed
  coins (never bills) enter the change pool on purchase.

- **Greedy change failure under finite coin supply.** Even for canonical US coins, greedy fails
  when coin counts are bounded (e.g., making `30c` from one `25c` and three `10c` coins with
  zero `5c` coins). Combining a greedy fast path with bounded backtracking handles finite
  inventories cleanly.

- **State pattern vs if-else.** The interviewer may ask why you used the State pattern instead
  of a simple if-else chain. The answer: with 4 states and 3 operations, you have 12 cases.
  State objects keep each case isolated and make adding new states trivial.

- **Refund race condition.** If a user presses refund while a product is being dispensed, the
  DISPENSING state handler blocks the refund. This prevents double-spending.

---

## 10. Quick Reference

```
+----------------------------+----------------------------------------+
| Component                  | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Product (frozen)           | Immutable product data: name + price   |
| Slot                       | Inventory unit: product + quantity      |
| ChangeCalculator           | Greedy change-making from coin pool    |
| StateHandler (ABC)         | State-specific behavior for operations |
| VendingMachine             | Orchestrator: balance, slots, state    |
| VendingMachineAdmin        | Admin ops: restock, pricing, revenue   |
+----------------------------+----------------------------------------+

State Machine Summary:
+------------------+------------------+------------------+
| State            | Valid Operations | Transitions To   |
+------------------+------------------+------------------+
| IDLE             | insert_money     | HAS_MONEY        |
| HAS_MONEY        | insert, select,  | DISPENSING, IDLE |
|                  | refund           |                  |
| DISPENSING       | (none from user) | IDLE             |
| OUT_OF_SERVICE   | (admin only)     | IDLE             |
+------------------+------------------+------------------+

Patterns used:
- State          -> VendingState handlers (Idle, HasMoney, Dispensing)
- Strategy       -> ChangeCalculator (swappable change algorithm)
- Composition    -> Machine has Slots, Slot has Product
- Immutability   -> Product is frozen dataclass
- Thread safety  -> Lock in VendingMachine for concurrent access
- Separation     -> VendingMachineAdmin separates admin from customer
```
