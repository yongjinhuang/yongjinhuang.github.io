# Design an ATM Machine

The ATM machine is a classic LLD interview question that tests your ability to model state
machines, implement the Command pattern for transactions, handle cash denomination selection,
and design robust error handling. The State pattern is the central design element, making
this problem a favorite for testing pattern knowledge in practice.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [State Machine](#3-state-machine)
4. [Core Implementation](#4-core-implementation)
5. [Transaction Commands](#5-transaction-commands)
6. [Cash Dispenser Algorithm](#6-cash-dispenser-algorithm)
7. [Transaction Processing Chain](#7-transaction-processing-chain)
8. [Interview Walkthrough](#8-interview-walkthrough)
9. [Common Follow-Up Questions](#9-common-follow-up-questions)
10. [Gotchas](#10-gotchas)
11. [Quick Reference](#11-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement        | Details                             |
| --- | ------------------ | ----------------------------------- |
| F1  | Card validation    | Read card, verify with bank         |
| F2  | PIN authentication | 3 attempts, then lock card          |
| F3  | Withdrawal         | Select amount, dispense cash        |
| F4  | Deposit            | Accept cash/check                   |
| F5  | Balance inquiry    | Display current balance             |
| F6  | Transfer           | Between accounts                    |
| F7  | Cash denomination  | Dispense optimal mix of bills       |
| F8  | Daily limit        | Track and enforce withdrawal limits |
| F9  | Receipt            | Generate transaction receipt        |
| F10 | Audit logging      | Log every action for compliance     |

### Non-Functional Requirements

| #   | Requirement                                         |
| --- | --------------------------------------------------- |
| NF1 | State machine for ATM flow (no invalid transitions) |
| NF2 | Thread-safe cash inventory                          |
| NF3 | Extensible for new transaction types                |
| NF4 | Comprehensive error handling and recovery           |

### Clarifying Questions to Ask

- "How many denominations does the ATM hold?" ($100, $50, $20, $10, $5)
- "Is there a per-transaction limit or just daily?" (Both)
- "Should we integrate with a real bank API?" (Mock it with an interface)
- "Do we need to handle power failure mid-transaction?" (Discuss, not implement)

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
      <svg viewBox="0 0 960 1220" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-lld-atm-0-0-title 17-lld-atm-0-0-desc">
        <title id="17-lld-atm-0-0-title">Class Diagram</title>
        <desc id="17-lld-atm-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across ATMState, TransactionType, Card, BankService and 8 related components.</desc>
        <defs>
          <pattern id="17-lld-atm-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-lld-atm-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-lld-atm-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-lld-atm-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-lld-atm-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="17-lld-atm-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="17-lld-atm-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-lld-atm-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 656,140 V 192 Q 656,200 664,200 H 796 Q 804,200 804,208 V 900 Q 804,908 796,908 H 244 Q 236,908 236,916 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 192,296 V 308 Q 192,316 200,316 H 812 Q 820,316 820,324 V 916 Q 820,924 812,924 H 274 Q 266,924 266,932 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 424,296 V 324 Q 424,332 432,332 H 798 a 6,6 0 0,1 12,0 H 828 Q 836,332 836,340 V 932 Q 836,940 828,940 H 304 Q 296,940 296,948 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 660,296 V 340 Q 660,348 668,348 H 798 a 6,6 0 0,1 12,0 H 814 a 6,6 0 0,1 12,0 H 844 Q 852,348 852,356 V 948 Q 852,956 844,956 H 334 Q 326,956 326,964 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 428,612 V 624 Q 428,632 436,632 H 668 Q 676,632 676,640 V 748" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 397,612 V 640 Q 397,648 405,648 H 408 Q 416,648 416,656 V 740" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 459,612 V 656 Q 459,664 467,664 H 670 a 6,6 0 0,1 12,0 H 798 a 6,6 0 0,1 12,0 H 814 a 6,6 0 0,1 12,0 H 830 a 6,6 0 0,1 12,0 H 860 Q 868,664 868,672 V 964 Q 868,972 860,972 H 364 Q 356,972 356,980 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 491,612 V 672 Q 491,680 499,680 H 670 a 6,6 0 0,1 12,0 H 798 a 6,6 0 0,1 12,0 H 814 a 6,6 0 0,1 12,0 H 830 a 6,6 0 0,1 12,0 H 846 a 6,6 0 0,1 12,0 H 876 Q 884,680 884,688 V 980 Q 884,988 876,988 H 548 Q 540,988 540,996 V 1032" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 365,612 V 688 Q 365,696 357,696 H 176 Q 168,696 168,704 V 764" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#17-lld-atm-0-0-arrow-open)"/>
        <rect class="dd-mask" x="96" y="48" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="96" y="48" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="96" y1="92" x2="288" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="192" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="192" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ATMState</text>
        <text class="dd-txt-ink" x="108" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">IDLE</text>
        <text class="dd-txt-ink" x="108" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CARD_INSERTED</text>
        <text class="dd-txt-ink" x="108" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">PIN_VALIDATED</text>
        <text class="dd-txt-ink" x="108" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TRANSACTION_SELECTED</text>
        <rect class="dd-mask" x="328" y="48" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="48" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="92" x2="520" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="424" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="424" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TransactionType</text>
        <text class="dd-txt-ink" x="340" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">WITHDRAWAL</text>
        <text class="dd-txt-ink" x="340" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DEPOSIT</text>
        <text class="dd-txt-ink" x="340" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BALANCE_INQUIRY</text>
        <text class="dd-txt-ink" x="340" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TRANSFER</text>
        <rect class="dd-mask" x="72" y="764" width="192" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="72" y="764" width="192" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="72" y1="800" x2="264" y2="800" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="168" y="787" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Card</text>
        <text class="dd-txt-ink" x="84" y="816" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str card_number</text>
        <text class="dd-txt-ink" x="84" y="834" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str account_id</text>
        <text class="dd-txt-ink" x="84" y="852" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+bool is_locked</text>
        <rect class="dd-mask" x="304" y="740" width="224" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="304" y="740" width="224" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="304" y1="784" x2="528" y2="784" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="416" y="755" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="416" y="773" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BankService</text>
        <text class="dd-txt-ink" x="316" y="800" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+validate_card(card_no)* bool</text>
        <text class="dd-txt-ink" x="316" y="818" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+verify_pin(card_no, pin)* bool</text>
        <text class="dd-txt-ink" x="316" y="836" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_balance(account_id)* int</text>
        <text class="dd-txt-ink" x="316" y="854" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+debit(account_id, amount)* bool</text>
        <text class="dd-txt-ink" x="316" y="872" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+credit(account_id, amount)* bool</text>
        <rect class="dd-mask" x="568" y="748" width="216" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="568" y="748" width="216" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="568" y1="784" x2="784" y2="784" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="676" y="771" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CashDispenser</text>
        <text class="dd-txt-ink" x="580" y="800" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict&lt;int, int&gt; inventory</text>
        <line class="dd-rule" x1="568" y1="810" x2="784" y2="810" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="580" y="826" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+dispense(amount) Dict&lt;int, int&gt;</text>
        <text class="dd-txt-ink" x="580" y="844" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+add_cash(denom, count)</text>
        <text class="dd-txt-ink" x="580" y="862" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_total() int</text>
        <rect class="dd-mask" x="200" y="1036" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="200" y="1036" width="192" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="200" y1="1080" x2="392" y2="1080" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="296" y="1051" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="296" y="1069" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transaction</text>
        <text class="dd-txt-ink" x="212" y="1096" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+execute(context)*</text>
        <text class="dd-txt-ink" x="212" y="1114" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+rollback(context)*</text>
        <rect class="dd-mask" x="560" y="88" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="560" y="88" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="560" y1="124" x2="752" y2="124" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="656" y="111" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WithdrawalTxn</text>
        <rect class="dd-mask" x="96" y="244" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="96" y="244" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="96" y1="280" x2="288" y2="280" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="192" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DepositTxn</text>
        <rect class="dd-mask" x="328" y="244" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="244" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="280" x2="520" y2="280" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="424" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BalanceInquiryTxn</text>
        <rect class="dd-mask" x="560" y="244" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="560" y="244" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="560" y1="280" x2="752" y2="280" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="656" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TransferTxn</text>
        <rect class="dd-mask" x="432" y="1032" width="216" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="432" y="1032" width="216" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="432" y1="1076" x2="648" y2="1076" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="540" y="1047" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="540" y="1065" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TransactionHandler</text>
        <text class="dd-txt-ink" x="444" y="1092" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+TransactionHandler next_handler</text>
        <line class="dd-rule" x1="432" y1="1102" x2="648" y2="1102" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="444" y="1118" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+handle(context)*</text>
        <rect class="dd-mask" x="328" y="392" width="200" height="220" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="392" width="200" height="220" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="428" x2="528" y2="428" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="428" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ATM</text>
        <text class="dd-txt-ink" x="340" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+ATMState state</text>
        <text class="dd-txt-ink" x="340" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+CashDispenser cash_dispenser</text>
        <text class="dd-txt-ink" x="340" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+BankService bank_service</text>
        <text class="dd-txt-ink" x="340" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+AuditLogger audit_logger</text>
        <line class="dd-rule" x1="328" y1="508" x2="528" y2="508" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="340" y="524" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+insert_card(card)</text>
        <text class="dd-txt-ink" x="340" y="542" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+enter_pin(pin)</text>
        <text class="dd-txt-ink" x="340" y="560" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+select_transaction(txn_type)</text>
        <text class="dd-txt-ink" x="340" y="578" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+execute(params)</text>
        <text class="dd-txt-ink" x="340" y="596" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+cancel()</text>
        <line class="dd-rule" x1="40" y1="1168" x2="920" y2="1168" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1184" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1194" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1202" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="1194" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1202" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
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
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 804" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-lld-atm-1-1-title 17-lld-atm-1-1-desc">
        <title id="17-lld-atm-1-1-title">State Machine</title>
        <desc id="17-lld-atm-1-1-desc">State Machine diagram for 3. State Machine illustrating relationships across [start], IDLE, CARD_INSERTED, CARD_LOCKED and 2 related components.</desc>
        <defs>
          <pattern id="17-lld-atm-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-lld-atm-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-lld-atm-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-lld-atm-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-lld-atm-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-lld-atm-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 516,64 V 76 Q 516,84 524,84 H 555 Q 563,84 563,92 V 192" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-lld-atm-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 520,256 V 268 Q 520,276 528,276 H 535 Q 543,276 543,284 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-lld-atm-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 497,336 V 300 Q 497,292 489,292 H 332 Q 324,292 324,284 V 108 Q 324,100 332,100 H 461 Q 469,100 469,108 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-lld-atm-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 489,400 V 412 Q 489,420 481,420 H 451 Q 443,420 443,428 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-lld-atm-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 397,512 V 444 Q 397,436 389,436 H 316 Q 308,436 308,428 V 124 Q 308,116 316,116 H 318 a 6,6 0 0,1 12,0 H 463 a 6,6 0 0,1 12,0 H 485 Q 493,116 493,124 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-lld-atm-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 535,400 V 444 Q 535,452 543,452 H 627 Q 635,452 635,460 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-lld-atm-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 589,512 V 476 Q 589,468 581,468 H 449 a 6,6 0 0,0 -12,0 H 403 a 6,6 0 0,0 -12,0 H 300 Q 292,468 292,460 V 140 Q 292,132 300,132 H 302 a 6,6 0 0,1 12,0 H 318 a 6,6 0 0,1 12,0 H 463 a 6,6 0 0,1 12,0 H 487 a 6,6 0 0,1 12,0 H 508 Q 516,132 516,140 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-lld-atm-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 612,576 V 588 Q 612,596 604,596 H 555 Q 547,596 547,604 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-lld-atm-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 501,656 V 620 Q 501,612 493,612 H 284 Q 276,612 276,604 V 156 Q 276,148 284,148 H 286 a 6,6 0 0,1 12,0 H 302 a 6,6 0 0,1 12,0 H 318 a 6,6 0 0,1 12,0 H 463 a 6,6 0 0,1 12,0 H 487 a 6,6 0 0,1 12,0 H 510 a 6,6 0 0,1 12,0 H 531 Q 539,148 539,156 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-lld-atm-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 516,64 V 76 Q 516,84 524,84 H 555 Q 563,84 563,92 V 192"/>
        <rect class="dd-mask" x="551" y="300" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="593" y="309" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INSERT_CARD()</text>
        <rect class="dd-mask" x="332" y="190" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="360" y="199" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL()</text>
        <rect class="dd-mask" x="451" y="460" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="497" y="469" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3 PIN FAILURES</text>
        <rect class="dd-mask" x="316" y="270" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="350" y="279" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EJECT CARD</text>
        <rect class="dd-mask" x="535" y="433" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="585" y="442" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ENTER_PIN() (VA…</text>
        <rect class="dd-mask" x="300" y="294" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="328" y="303" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL()</text>
        <rect class="dd-mask" x="540" y="603" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="580" y="612" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SELECT_TXN()</text>
        <rect class="dd-mask" x="284" y="374" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="334" y="383" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL() / EXEC…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="516" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: IDLE">
          <rect class="dd-mask" x="440" y="192" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="440" y="192" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="448" y="198" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="466" y="207" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="516" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDLE</text>
          <text class="dd-wm-accent" x="584" y="250" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: CARD_INSERTED">
          <rect class="dd-mask" x="440" y="336" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="440" y="336" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="448" y="342" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="466" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="516" y="379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CARD_INSERTED</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: CARD_LOCKED, PIN_VALIDATED">
          <rect class="dd-mask" x="344" y="512" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="512" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="518" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="370" y="527" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="420" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CARD_LOCKED</text>
          <rect class="dd-mask" x="536" y="512" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="512" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="518" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="527" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="612" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PIN_VALIDATED</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: TXN_SELECTED">
          <rect class="dd-mask" x="440" y="656" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="440" y="656" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="448" y="662" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="466" y="671" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="516" y="699" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TXN_SELECTED</text>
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

**Transitions:**

| From           | Event                | To            | Action                        |
| -------------- | -------------------- | ------------- | ----------------------------- |
| IDLE           | insert_card()        | CARD_INSERTED | Validate card with bank       |
| CARD_INSERTED  | enter_pin() OK       | PIN_VALIDATED | Reset PIN counter             |
| CARD_INSERTED  | enter_pin() FAIL x3  | IDLE          | Lock card, eject              |
| PIN_VALIDATED  | select_transaction() | TXN_SELECTED  | Store transaction type        |
| TXN_SELECTED   | execute()            | IDLE          | Process, dispense, eject card |
| Any (non-IDLE) | cancel()             | IDLE          | Eject card, abort             |

---

## 4. Core Implementation

### Enums and Data Classes

```python
from enum import Enum
from dataclasses import dataclass, field
from datetime import datetime, date
from abc import ABC, abstractmethod
from collections import defaultdict
import uuid
import threading


class ATMState(Enum):
    IDLE = "idle"
    CARD_INSERTED = "card_inserted"
    PIN_VALIDATED = "pin_validated"
    TRANSACTION_SELECTED = "transaction_selected"


class TransactionType(Enum):
    WITHDRAWAL = "withdrawal"
    DEPOSIT = "deposit"
    BALANCE_INQUIRY = "balance_inquiry"
    TRANSFER = "transfer"


@dataclass(frozen=True)
class Card:
    card_number: str
    account_id: str


@dataclass(frozen=True)
class AuditEntry:
    entry_id: str
    timestamp: datetime
    card_number: str
    action: str
    details: str
    success: bool
```

### Bank Service Interface

```python
class BankService(ABC):
    """Interface for bank communication. Mocked for interviews."""

    @abstractmethod
    def validate_card(self, card_number: str) -> bool:
        pass

    @abstractmethod
    def verify_pin(self, card_number: str, pin: str) -> bool:
        pass

    @abstractmethod
    def get_balance(self, account_id: str) -> float:
        pass

    @abstractmethod
    def debit(self, account_id: str, amount: float) -> bool:
        pass

    @abstractmethod
    def credit(self, account_id: str, amount: float) -> bool:
        pass


class MockBankService(BankService):
    """In-memory bank for demonstration."""

    def __init__(self):
        self._accounts: dict[str, float] = {}
        self._cards: dict[str, str] = {}  # card_number -> account_id
        self._pins: dict[str, str] = {}   # card_number -> pin
        self._locked_cards: set[str] = set()

    def register(self, card_number: str, account_id: str,
                 pin: str, balance: float) -> None:
        self._cards[card_number] = account_id
        self._pins[card_number] = pin
        self._accounts[account_id] = balance

    def validate_card(self, card_number: str) -> bool:
        return (card_number in self._cards
                and card_number not in self._locked_cards)

    def verify_pin(self, card_number: str, pin: str) -> bool:
        return self._pins.get(card_number) == pin

    def get_balance(self, account_id: str) -> float:
        return self._accounts.get(account_id, 0.0)

    def debit(self, account_id: str, amount: float) -> bool:
        if self._accounts.get(account_id, 0.0) < amount:
            return False
        self._accounts[account_id] = round(
            self._accounts[account_id] - amount, 2
        )
        return True

    def credit(self, account_id: str, amount: float) -> bool:
        self._accounts[account_id] = round(
            self._accounts.get(account_id, 0.0) + amount, 2
        )
        return True

    def lock_card(self, card_number: str) -> None:
        self._locked_cards.add(card_number)
```

### Audit Logger

```python
class AuditLogger:
    def __init__(self):
        self._logs: list[AuditEntry] = []
        self._lock = threading.Lock()

    def log(self, card_number: str, action: str,
            details: str, success: bool) -> None:
        entry = AuditEntry(
            entry_id=str(uuid.uuid4())[:8],
            timestamp=datetime.now(),
            card_number=card_number,
            action=action,
            details=details,
            success=success,
        )
        with self._lock:
            self._logs.append(entry)

    def get_logs(self, card_number: str | None = None) -> list[AuditEntry]:
        if card_number is None:
            return list(self._logs)
        return [e for e in self._logs if e.card_number == card_number]
```

---

## 5. Transaction Commands

Each transaction type is a Command that can be executed and rolled back.

```python
@dataclass
class TransactionContext:
    """Shared context passed through the transaction pipeline."""
    card: Card
    transaction_type: TransactionType
    amount: float = 0.0
    target_account: str = ""  # For transfers
    balance: float = 0.0
    success: bool = False
    message: str = ""
    receipt_lines: list[str] = field(default_factory=list)


class Transaction(ABC):
    @abstractmethod
    def execute(self, context: TransactionContext,
                bank: BankService,
                dispenser: "CashDispenser") -> TransactionContext:
        pass

    @abstractmethod
    def rollback(self, context: TransactionContext,
                 bank: BankService,
                 dispenser: "CashDispenser") -> None:
        pass


class WithdrawalTransaction(Transaction):
    def execute(self, context: TransactionContext,
                bank: BankService,
                dispenser: "CashDispenser") -> TransactionContext:
        if context.amount <= 0:
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                amount=context.amount,
                success=False,
                message="Invalid withdrawal amount",
            )

        # Check dispenser has enough cash
        if dispenser.get_total() < context.amount:
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                amount=context.amount,
                success=False,
                message="ATM has insufficient cash",
            )

        # Check bank account
        if not bank.debit(context.card.account_id, context.amount):
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                amount=context.amount,
                success=False,
                message="Insufficient funds in account",
            )

        # Dispense cash
        bills = dispenser.dispense(context.amount)
        if bills is None:
            # Rollback bank debit
            bank.credit(context.card.account_id, context.amount)
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                amount=context.amount,
                success=False,
                message="Cannot dispense exact amount",
            )

        receipt = [
            f"WITHDRAWAL: ${context.amount:.2f}",
            f"Bills: {bills}",
            f"Balance: ${bank.get_balance(context.card.account_id):.2f}",
        ]
        return TransactionContext(
            card=context.card,
            transaction_type=context.transaction_type,
            amount=context.amount,
            balance=bank.get_balance(context.card.account_id),
            success=True,
            message="Withdrawal successful",
            receipt_lines=receipt,
        )

    def rollback(self, context: TransactionContext,
                 bank: BankService,
                 dispenser: "CashDispenser") -> None:
        bank.credit(context.card.account_id, context.amount)


class DepositTransaction(Transaction):
    def execute(self, context: TransactionContext,
                bank: BankService,
                dispenser: "CashDispenser") -> TransactionContext:
        if context.amount <= 0:
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                amount=context.amount,
                success=False,
                message="Invalid deposit amount",
            )

        bank.credit(context.card.account_id, context.amount)
        receipt = [
            f"DEPOSIT: ${context.amount:.2f}",
            f"Balance: ${bank.get_balance(context.card.account_id):.2f}",
        ]
        return TransactionContext(
            card=context.card,
            transaction_type=context.transaction_type,
            amount=context.amount,
            balance=bank.get_balance(context.card.account_id),
            success=True,
            message="Deposit successful",
            receipt_lines=receipt,
        )

    def rollback(self, context: TransactionContext,
                 bank: BankService,
                 dispenser: "CashDispenser") -> None:
        bank.debit(context.card.account_id, context.amount)


class BalanceInquiryTransaction(Transaction):
    def execute(self, context: TransactionContext,
                bank: BankService,
                dispenser: "CashDispenser") -> TransactionContext:
        balance = bank.get_balance(context.card.account_id)
        receipt = [f"BALANCE: ${balance:.2f}"]
        return TransactionContext(
            card=context.card,
            transaction_type=context.transaction_type,
            balance=balance,
            success=True,
            message=f"Current balance: ${balance:.2f}",
            receipt_lines=receipt,
        )

    def rollback(self, context: TransactionContext,
                 bank: BankService,
                 dispenser: "CashDispenser") -> None:
        pass  # Read-only, nothing to rollback


class TransferTransaction(Transaction):
    def execute(self, context: TransactionContext,
                bank: BankService,
                dispenser: "CashDispenser") -> TransactionContext:
        if context.amount <= 0 or not context.target_account:
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                amount=context.amount,
                success=False,
                message="Invalid transfer parameters",
            )

        if not bank.debit(context.card.account_id, context.amount):
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                amount=context.amount,
                success=False,
                message="Insufficient funds for transfer",
            )

        bank.credit(context.target_account, context.amount)
        receipt = [
            f"TRANSFER: ${context.amount:.2f}",
            f"To account: {context.target_account}",
            f"Balance: ${bank.get_balance(context.card.account_id):.2f}",
        ]
        return TransactionContext(
            card=context.card,
            transaction_type=context.transaction_type,
            amount=context.amount,
            target_account=context.target_account,
            balance=bank.get_balance(context.card.account_id),
            success=True,
            message="Transfer successful",
            receipt_lines=receipt,
        )

    def rollback(self, context: TransactionContext,
                 bank: BankService,
                 dispenser: "CashDispenser") -> None:
        bank.debit(context.target_account, context.amount)
        bank.credit(context.card.account_id, context.amount)


TRANSACTION_REGISTRY: dict[TransactionType, Transaction] = {
    TransactionType.WITHDRAWAL: WithdrawalTransaction(),
    TransactionType.DEPOSIT: DepositTransaction(),
    TransactionType.BALANCE_INQUIRY: BalanceInquiryTransaction(),
    TransactionType.TRANSFER: TransferTransaction(),
}
```

---

## 6. Cash Dispenser Algorithm

The dispenser must select the optimal combination of bills. We use a greedy approach
(largest bills first) with backtracking fallback for exact amounts.

```python
class CashDispenser:
    DENOMINATIONS = [100, 50, 20, 10, 5]

    def __init__(self):
        self._inventory: dict[int, int] = {d: 0 for d in self.DENOMINATIONS}
        self._lock = threading.Lock()

    def add_cash(self, denomination: int, count: int) -> None:
        if denomination not in self._inventory:
            raise ValueError(f"Invalid denomination: {denomination}")
        with self._lock:
            self._inventory[denomination] = (
                self._inventory[denomination] + count
            )

    def get_total(self) -> float:
        return sum(d * c for d, c in self._inventory.items())

    def get_inventory(self) -> dict[int, int]:
        return dict(self._inventory)

    def dispense(self, amount: float) -> dict[int, int] | None:
        """Dispense exact amount using available bills.

        Uses greedy approach first, falls back to backtracking.
        Returns {denomination: count} or None if impossible.
        """
        cents = int(round(amount * 100))
        if cents % 500 != 0:
            return None  # Cannot dispense non-$5 amounts

        target = int(amount)
        with self._lock:
            # Try greedy first (fastest for common cases)
            result = self._greedy_dispense(target)
            if result is not None:
                self._deduct(result)
                return result

            # Fall back to backtracking for exact amount
            result = self._backtrack_dispense(target)
            if result is not None:
                self._deduct(result)
                return result

            return None

    def _greedy_dispense(self, amount: int) -> dict[int, int] | None:
        """Greedy: use largest bills first."""
        remaining = amount
        result: dict[int, int] = {}

        for denom in self.DENOMINATIONS:
            if remaining <= 0:
                break
            available = self._inventory[denom]
            needed = remaining // denom
            used = min(needed, available)
            if used > 0:
                result[denom] = used
                remaining -= denom * used

        if remaining == 0:
            return result
        return None

    def _backtrack_dispense(self, amount: int) -> dict[int, int] | None:
        """Backtracking: find any valid combination."""
        result: dict[int, int] = {}

        def backtrack(remaining: int, denom_idx: int) -> bool:
            if remaining == 0:
                return True
            if remaining < 0 or denom_idx >= len(self.DENOMINATIONS):
                return False

            denom = self.DENOMINATIONS[denom_idx]
            available = self._inventory[denom]
            max_use = min(remaining // denom, available)

            # Try using this denomination from max down to 0
            for count in range(max_use, -1, -1):
                if count > 0:
                    result[denom] = count
                if backtrack(remaining - denom * count, denom_idx + 1):
                    return True
                if count > 0:
                    del result[denom]

            return False

        if backtrack(amount, 0):
            return result
        return None

    def _deduct(self, bills: dict[int, int]) -> None:
        """Remove dispensed bills from inventory."""
        for denom, count in bills.items():
            self._inventory[denom] = self._inventory[denom] - count
```

---

## 7. Transaction Processing Chain

Using Chain of Responsibility: validate -> authorize -> execute -> log.

```python
class TransactionHandler(ABC):
    def __init__(self):
        self._next: TransactionHandler | None = None

    def set_next(self, handler: "TransactionHandler") -> "TransactionHandler":
        self._next = handler
        return handler

    @abstractmethod
    def handle(self, context: TransactionContext,
               atm: "ATM") -> TransactionContext:
        pass

    def pass_to_next(self, context: TransactionContext,
                     atm: "ATM") -> TransactionContext:
        if self._next is not None:
            return self._next.handle(context, atm)
        return context


class ValidationHandler(TransactionHandler):
    """Validate the transaction parameters."""

    def handle(self, context: TransactionContext,
               atm: "ATM") -> TransactionContext:
        if context.transaction_type == TransactionType.WITHDRAWAL:
            if context.amount <= 0:
                return TransactionContext(
                    card=context.card,
                    transaction_type=context.transaction_type,
                    success=False,
                    message="Amount must be positive",
                )
            if context.amount % 5 != 0:
                return TransactionContext(
                    card=context.card,
                    transaction_type=context.transaction_type,
                    success=False,
                    message="Amount must be a multiple of $5",
                )
        return self.pass_to_next(context, atm)


class DailyLimitHandler(TransactionHandler):
    """Enforce daily withdrawal limits."""

    DAILY_LIMIT = 1000.0

    def __init__(self):
        super().__init__()
        # card_number -> {date -> total_withdrawn}
        self._daily_totals: dict[str, dict[str, float]] = defaultdict(
            lambda: defaultdict(float)
        )

    def handle(self, context: TransactionContext,
               atm: "ATM") -> TransactionContext:
        if context.transaction_type != TransactionType.WITHDRAWAL:
            return self.pass_to_next(context, atm)

        today = date.today().isoformat()
        card_num = context.card.card_number
        withdrawn_today = self._daily_totals[card_num][today]

        if withdrawn_today + context.amount > self.DAILY_LIMIT:
            remaining = self.DAILY_LIMIT - withdrawn_today
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                amount=context.amount,
                success=False,
                message=f"Daily limit exceeded. Remaining: ${remaining:.2f}",
            )

        result = self.pass_to_next(context, atm)

        if result.success:
            self._daily_totals[card_num][today] = round(
                withdrawn_today + context.amount, 2
            )

        return result


class ExecutionHandler(TransactionHandler):
    """Execute the actual transaction command."""

    def handle(self, context: TransactionContext,
               atm: "ATM") -> TransactionContext:
        transaction = TRANSACTION_REGISTRY.get(context.transaction_type)
        if transaction is None:
            return TransactionContext(
                card=context.card,
                transaction_type=context.transaction_type,
                success=False,
                message="Unknown transaction type",
            )
        return transaction.execute(context, atm.bank_service, atm.dispenser)


class AuditHandler(TransactionHandler):
    """Log the transaction result."""

    def handle(self, context: TransactionContext,
               atm: "ATM") -> TransactionContext:
        result = self.pass_to_next(context, atm)
        atm.audit_logger.log(
            card_number=context.card.card_number,
            action=context.transaction_type.value,
            details=result.message,
            success=result.success,
        )
        return result
```

### ATM (Main Orchestrator)

```python
class ATM:
    MAX_PIN_ATTEMPTS = 3

    def __init__(self, atm_id: str, bank_service: BankService):
        self._atm_id = atm_id
        self._bank_service = bank_service
        self._dispenser = CashDispenser()
        self._audit_logger = AuditLogger()
        self._state = ATMState.IDLE
        self._current_card: Card | None = None
        self._pin_attempts = 0
        self._selected_type: TransactionType | None = None
        self._lock = threading.Lock()

        # Build the processing chain
        self._chain = self._build_chain()

    @property
    def bank_service(self) -> BankService:
        return self._bank_service

    @property
    def dispenser(self) -> CashDispenser:
        return self._dispenser

    @property
    def audit_logger(self) -> AuditLogger:
        return self._audit_logger

    def _build_chain(self) -> TransactionHandler:
        audit = AuditHandler()
        validation = ValidationHandler()
        daily_limit = DailyLimitHandler()
        execution = ExecutionHandler()

        # Chain: audit -> validation -> daily_limit -> execution
        audit.set_next(validation)
        validation.set_next(daily_limit)
        daily_limit.set_next(execution)
        return audit

    def insert_card(self, card: Card) -> str:
        with self._lock:
            if self._state != ATMState.IDLE:
                return "ATM is busy. Please wait."

            if not self._bank_service.validate_card(card.card_number):
                self._audit_logger.log(
                    card.card_number, "card_insert",
                    "Card validation failed", False,
                )
                return "Card is invalid or locked."

            self._current_card = card
            self._pin_attempts = 0
            self._state = ATMState.CARD_INSERTED
            self._audit_logger.log(
                card.card_number, "card_insert",
                "Card accepted", True,
            )
            return "Card accepted. Please enter your PIN."

    def enter_pin(self, pin: str) -> str:
        with self._lock:
            if self._state != ATMState.CARD_INSERTED:
                return "Please insert your card first."

            if self._current_card is None:
                return "No card inserted."

            card_num = self._current_card.card_number

            if self._bank_service.verify_pin(card_num, pin):
                self._state = ATMState.PIN_VALIDATED
                self._pin_attempts = 0
                self._audit_logger.log(
                    card_num, "pin_verify", "PIN accepted", True,
                )
                return "PIN accepted. Select a transaction."

            self._pin_attempts += 1
            remaining = self.MAX_PIN_ATTEMPTS - self._pin_attempts

            if self._pin_attempts >= self.MAX_PIN_ATTEMPTS:
                if isinstance(self._bank_service, MockBankService):
                    self._bank_service.lock_card(card_num)
                self._audit_logger.log(
                    card_num, "pin_verify",
                    "Card locked after 3 failed attempts", False,
                )
                self._reset()
                return "Card locked. Too many incorrect PIN attempts."

            self._audit_logger.log(
                card_num, "pin_verify",
                f"Incorrect PIN. {remaining} attempts left", False,
            )
            return f"Incorrect PIN. {remaining} attempts remaining."

    def select_transaction(self,
                           txn_type: TransactionType) -> str:
        with self._lock:
            if self._state != ATMState.PIN_VALIDATED:
                return "Please authenticate first."

            self._selected_type = txn_type
            self._state = ATMState.TRANSACTION_SELECTED
            return f"Selected: {txn_type.value}. Provide details."

    def execute(self, amount: float = 0.0,
                target_account: str = "") -> TransactionContext:
        with self._lock:
            if self._state != ATMState.TRANSACTION_SELECTED:
                return TransactionContext(
                    card=Card("", ""),
                    transaction_type=TransactionType.BALANCE_INQUIRY,
                    success=False,
                    message="No transaction selected.",
                )

            context = TransactionContext(
                card=self._current_card,
                transaction_type=self._selected_type,
                amount=amount,
                target_account=target_account,
            )

            result = self._chain.handle(context, self)
            self._reset()
            return result

    def cancel(self) -> str:
        with self._lock:
            if self._state == ATMState.IDLE:
                return "No active session."
            card_num = (self._current_card.card_number
                        if self._current_card else "unknown")
            self._audit_logger.log(
                card_num, "cancel", "Session cancelled", True,
            )
            self._reset()
            return "Session cancelled. Card ejected."

    def _reset(self) -> None:
        self._state = ATMState.IDLE
        self._current_card = None
        self._pin_attempts = 0
        self._selected_type = None
```

---

## 8. Interview Walkthrough

### Usage Demo

```python
# Setup
bank = MockBankService()
bank.register("4111-1111", "ACC-001", "1234", 5000.00)
bank.register("4222-2222", "ACC-002", "5678", 3000.00)

atm = ATM("ATM-001", bank)
atm.dispenser.add_cash(100, 20)  # 20 x $100
atm.dispenser.add_cash(50, 30)   # 30 x $50
atm.dispenser.add_cash(20, 50)   # 50 x $20
atm.dispenser.add_cash(10, 40)   # 40 x $10
atm.dispenser.add_cash(5, 50)    # 50 x $5

card = Card("4111-1111", "ACC-001")

# Full workflow
print(atm.insert_card(card))
print(atm.enter_pin("1234"))
print(atm.select_transaction(TransactionType.WITHDRAWAL))
result = atm.execute(amount=275.00)
print(result.message)
for line in result.receipt_lines:
    print(f"  {line}")

# Balance inquiry
print(atm.insert_card(card))
print(atm.enter_pin("1234"))
print(atm.select_transaction(TransactionType.BALANCE_INQUIRY))
result = atm.execute()
print(result.message)

# Wrong PIN scenario
print(atm.insert_card(card))
print(atm.enter_pin("0000"))  # Wrong
print(atm.enter_pin("0000"))  # Wrong
print(atm.enter_pin("0000"))  # Locked

# Transfer
card2 = Card("4222-2222", "ACC-002")
print(atm.insert_card(card2))
print(atm.enter_pin("5678"))
print(atm.select_transaction(TransactionType.TRANSFER))
result = atm.execute(amount=500.00, target_account="ACC-001")
print(result.message)
```

---

## 9. Common Follow-Up Questions

### "How would you handle power failure mid-dispensing?"

Use a transaction log (write-ahead log). Before dispensing, write the intent to disk.
On restart, check the log: if debit happened but dispensing did not, credit the account
back. This is the same principle as database crash recovery.

### "How would you handle the ATM running low on certain denominations?"

Add a threshold alert to `CashDispenser`. When any denomination drops below a configured
minimum, trigger a notification to the cash management team. Temporarily restrict
withdrawal amounts to what can be dispensed.

### "How would you support multiple languages?"

Use the Strategy pattern for display messages. Create a `DisplayStrategy` interface with
`get_message(key)` method. Implement `EnglishDisplay`, `SpanishDisplay`, etc. Select
the strategy based on user preference stored on the card or selected at start.

### "How would you prevent card skimming?"

This is more hardware/security than LLD, but discuss: card reader encryption,
jitter detection, session timeouts, and anomaly detection on transaction patterns.

### "How would you handle check deposits?"

Add a `CheckDeposit` transaction type. The check amount is held (not available for
withdrawal) until verified. Add a `hold_amount` field to the account that clears
after bank verification.

---

## 10. Gotchas

- **PIN attempts must persist across re-insertion.** If a user inserts the card, fails
  twice, removes the card, and re-inserts, the counter should still show 1 remaining.
  In this design, the counter resets on removal for simplicity, but in real systems
  the bank tracks failed attempts.

- **Cash dispenser atomicity.** The debit-then-dispense sequence is dangerous. If
  dispensing fails after debit, the customer loses money. Always attempt dispensing
  first (or use a two-phase commit with the bank).

- **Denomination selection is not always greedy-solvable.** If the ATM has only $50 and
  $20 bills and the user requests $30, greedy fails. The backtracking algorithm handles
  this edge case.

- **Daily limit is per-card, not per-account.** A user with two cards on the same
  account could withdraw 2x the daily limit. In real systems, enforce limits at the
  account level via the bank.

- **Concurrent access.** A physical ATM is single-user, but the system design may manage
  multiple ATMs. The bank service must handle concurrent debits from different ATMs on
  the same account.

- **Receipt generation must happen after successful dispensing.** Never print a receipt
  for a failed transaction, as it confuses the customer and creates audit issues.

---

## 11. Quick Reference

```
+----------------------------+----------------------------------------+
| Entity                     | Key Responsibility                     |
+----------------------------+----------------------------------------+
| ATM                        | State machine orchestrator             |
| Card                       | Immutable card/account reference       |
| BankService (ABC)          | Interface to bank backend              |
| CashDispenser              | Bill inventory + dispensing algorithm  |
| Transaction (ABC/Command)  | Execute/rollback transaction types     |
| TransactionHandler (CoR)   | Pipeline: validate -> limit -> execute |
| AuditLogger                | Compliance logging                     |
+----------------------------+----------------------------------------+

State Machine:
  IDLE -> CARD_INSERTED -> PIN_VALIDATED -> TXN_SELECTED -> IDLE

Cash Dispenser:
+----------+---------------------------+----------------------------+
| Approach | When Used                 | Trade-off                  |
+----------+---------------------------+----------------------------+
| Greedy   | Most withdrawals          | Fast, may miss solutions   |
| Backtrack| Greedy fails              | Slower, always exact       |
+----------+---------------------------+----------------------------+

Patterns used:
- State Machine       -> ATMState transitions
- Command             -> Transaction execute/rollback
- Chain of Responsibility -> TransactionHandler pipeline
- Strategy            -> BankService (swappable backend)
- Factory             -> TRANSACTION_REGISTRY
- Thread safety       -> Locks on ATM, CashDispenser, AuditLogger
```
