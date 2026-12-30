# Design an Expense Sharing App (Splitwise)

Splitwise is an excellent LLD interview question that tests your ability to model financial
transactions, implement multiple split strategies, and solve the classic debt simplification
problem. It combines Strategy, Observer, and graph algorithms in a practical domain.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [Core Implementation](#3-core-implementation)
4. [Split Strategies](#4-split-strategies)
5. [Debt Simplification Algorithm](#5-debt-simplification-algorithm)
6. [Notification System](#6-notification-system)
7. [Interview Walkthrough](#7-interview-walkthrough)
8. [Common Follow-Up Questions](#8-common-follow-up-questions)
9. [Gotchas](#9-gotchas)
10. [Quick Reference](#10-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement         | Details                                       |
| --- | ------------------- | --------------------------------------------- |
| F1  | User management     | Create users with name, email, unique ID      |
| F2  | Group management    | Create groups, add/remove members             |
| F3  | Add expenses        | Record who paid, how much, split among whom   |
| F4  | Split types         | Equal, exact amount, percentage, share-based  |
| F5  | Balance tracking    | Show how much each user owes/is owed          |
| F6  | Debt simplification | Minimize number of transactions to settle     |
| F7  | Settlement          | Record payments between users                 |
| F8  | Expense history     | View past expenses per group or between users |

### Non-Functional Requirements

| #   | Requirement                                              |
| --- | -------------------------------------------------------- |
| NF1 | Thread-safe balance updates                              |
| NF2 | Extensible for new split strategies without code changes |
| NF3 | Accurate to the cent (no floating-point drift)           |
| NF4 | Notifications when balances change                       |

### Clarifying Questions to Ask

- "Do we need to support multiple currencies?" (Yes, basic support)
- "Should we simplify debts within a group or globally?" (Within a group)
- "Can a non-group-member be part of an expense?" (No, only group members)
- "Do we need to track partial settlements?" (Yes)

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
      <svg viewBox="0 0 960 1488" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-lld-splitwise-0-0-title 15-lld-splitwise-0-0-desc">
        <title id="15-lld-splitwise-0-0-title">Class Diagram</title>
        <desc id="15-lld-splitwise-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across SplitType, User, SplitStrategy, EqualSplit and 9 related components.</desc>
        <defs>
          <pattern id="15-lld-splitwise-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-lld-splitwise-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-lld-splitwise-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-lld-splitwise-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-lld-splitwise-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="15-lld-splitwise-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="15-lld-splitwise-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-lld-splitwise-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 444,140 V 192 Q 444,200 452,200 H 800 Q 808,200 808,208 V 1192 Q 808,1200 800,1200 H 413 Q 405,1200 405,1208 V 1308" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 676,140 V 208 Q 676,216 684,216 H 816 Q 824,216 824,224 V 1208 Q 824,1216 816,1216 H 456 Q 448,1216 448,1224 V 1308" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 212,348 V 396 Q 212,404 220,404 H 802 a 6,6 0 0,1 12,0 H 832 Q 840,404 840,412 V 1224 Q 840,1232 832,1232 H 499 Q 491,1232 491,1240 V 1308" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 440,348 V 412 Q 440,420 448,420 H 802 a 6,6 0 0,1 12,0 H 818 a 6,6 0 0,1 12,0 H 848 Q 856,420 856,428 V 1240 Q 856,1248 848,1248 H 543 Q 535,1248 535,1256 V 1308" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 452,632 V 644 Q 452,652 444,652 H 442 Q 434,652 434,660 V 728" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 397,632 V 660 Q 397,668 389,668 H 200 Q 192,668 192,676 V 776" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 507,632 V 676 Q 507,684 515,684 H 684 Q 692,684 692,692 V 792" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 482,932 V 944 Q 482,952 490,952 H 550 Q 558,952 558,960 V 1012" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 410,932 V 960 Q 410,968 402,968 H 328 Q 320,968 320,976 V 1028" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 324,1168 V 1256 Q 324,1264 332,1264 H 353 Q 361,1264 361,1272 V 1308" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-lld-splitwise-0-0-arrow-open)"/>
        <rect class="dd-mask" x="116" y="48" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="116" y="48" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="116" y1="92" x2="308" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="212" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="212" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SplitType</text>
        <text class="dd-txt-ink" x="128" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">EQUAL</text>
        <text class="dd-txt-ink" x="128" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">EXACT</text>
        <text class="dd-txt-ink" x="128" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">PERCENTAGE</text>
        <text class="dd-txt-ink" x="128" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SHARES</text>
        <rect class="dd-mask" x="96" y="776" width="192" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="96" y="776" width="192" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="96" y1="812" x2="288" y2="812" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="192" y="799" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User</text>
        <text class="dd-txt-ink" x="108" y="828" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str user_id</text>
        <text class="dd-txt-ink" x="108" y="846" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str name</text>
        <text class="dd-txt-ink" x="108" y="864" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str email</text>
        <rect class="dd-mask" x="308" y="1308" width="272" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="308" y="1308" width="272" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="308" y1="1352" x2="580" y2="1352" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="444" y="1323" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="444" y="1341" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SplitStrategy</text>
        <text class="dd-txt-ink" x="320" y="1368" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+validate(amount, splits)* bool</text>
        <text class="dd-txt-ink" x="320" y="1386" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+calculate(amount, splits)* Dict&lt;str, int&gt;</text>
        <rect class="dd-mask" x="348" y="88" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="88" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="124" x2="540" y2="124" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="444" y="111" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EqualSplit</text>
        <rect class="dd-mask" x="580" y="88" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="88" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="580" y1="124" x2="772" y2="124" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="676" y="111" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ExactSplit</text>
        <rect class="dd-mask" x="116" y="296" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="116" y="296" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="116" y1="332" x2="308" y2="332" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="212" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PercentageSplit</text>
        <rect class="dd-mask" x="348" y="296" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="296" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="332" x2="540" y2="332" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="444" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SharesSplit</text>
        <rect class="dd-mask" x="224" y="1028" width="192" height="140" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="224" y="1028" width="192" height="140" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="224" y1="1064" x2="416" y2="1064" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="320" y="1051" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Expense</text>
        <text class="dd-txt-ink" x="236" y="1080" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str expense_id</text>
        <text class="dd-txt-ink" x="236" y="1098" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str description</text>
        <text class="dd-txt-ink" x="236" y="1116" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int amount_cents</text>
        <text class="dd-txt-ink" x="236" y="1134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Currency currency</text>
        <text class="dd-txt-ink" x="236" y="1152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+User paid_by</text>
        <rect class="dd-mask" x="580" y="260" width="192" height="124" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="260" width="192" height="124" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="580" y1="296" x2="772" y2="296" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="676" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Settlement</text>
        <text class="dd-txt-ink" x="592" y="312" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+User from_user</text>
        <text class="dd-txt-ink" x="592" y="330" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+User to_user</text>
        <text class="dd-txt-ink" x="592" y="348" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int amount_cents</text>
        <text class="dd-txt-ink" x="592" y="366" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+datetime timestamp</text>
        <rect class="dd-mask" x="456" y="1012" width="204" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="456" y="1012" width="204" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="456" y1="1048" x2="660" y2="1048" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="558" y="1035" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BalanceSheet</text>
        <text class="dd-txt-ink" x="468" y="1064" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict balances</text>
        <line class="dd-rule" x1="456" y1="1074" x2="660" y2="1074" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="468" y="1090" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+record_expense(expense)</text>
        <text class="dd-txt-ink" x="468" y="1108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+record_settlement(settlement)</text>
        <text class="dd-txt-ink" x="468" y="1126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_balance(u1, u2) int</text>
        <text class="dd-txt-ink" x="468" y="1144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+get_net_balances() Dict</text>
        <text class="dd-txt-ink" x="468" y="1162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+simplify() List&lt;Settlement&gt;</text>
        <rect class="dd-mask" x="328" y="728" width="228" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="728" width="228" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="764" x2="556" y2="764" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="442" y="751" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Group</text>
        <text class="dd-txt-ink" x="340" y="780" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str group_id</text>
        <text class="dd-txt-ink" x="340" y="798" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str name</text>
        <text class="dd-txt-ink" x="340" y="816" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Set&lt;User&gt; members</text>
        <text class="dd-txt-ink" x="340" y="834" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;Expense&gt; expenses</text>
        <text class="dd-txt-ink" x="340" y="852" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+BalanceSheet balance_sheet</text>
        <line class="dd-rule" x1="328" y1="862" x2="556" y2="862" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="340" y="878" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+add_member(user)</text>
        <text class="dd-txt-ink" x="340" y="896" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+add_expense(expense)</text>
        <text class="dd-txt-ink" x="340" y="914" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+simplify_debts() List&lt;Settlement&gt;</text>
        <rect class="dd-mask" x="596" y="792" width="192" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="596" y="792" width="192" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="596" y1="836" x2="788" y2="836" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="692" y="807" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="692" y="825" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BalanceObserver</text>
        <text class="dd-txt-ink" x="608" y="852" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+on_balance_change(event)*</text>
        <rect class="dd-mask" x="328" y="464" width="232" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="464" width="232" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="500" x2="560" y2="500" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="444" y="487" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ExpenseService</text>
        <text class="dd-txt-ink" x="340" y="516" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict&lt;str, Group&gt; groups</text>
        <text class="dd-txt-ink" x="340" y="534" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict&lt;str, User&gt; users</text>
        <text class="dd-txt-ink" x="340" y="552" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;BalanceObserver&gt; observers</text>
        <line class="dd-rule" x1="328" y1="562" x2="560" y2="562" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="340" y="578" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+create_group(name, members) Group</text>
        <text class="dd-txt-ink" x="340" y="596" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+add_expense(...) Expense</text>
        <text class="dd-txt-ink" x="340" y="614" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+settle(from_user, to_user, amount)</text>
        <line class="dd-rule" x1="40" y1="1436" x2="920" y2="1436" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1452" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1462" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1470" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="1462" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1470" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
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
from datetime import datetime
from abc import ABC, abstractmethod
from collections import defaultdict
import uuid
import threading
import heapq


class SplitType(Enum):
    EQUAL = "equal"
    EXACT = "exact"
    PERCENTAGE = "percentage"
    SHARES = "shares"


class Currency(Enum):
    USD = "USD"
    EUR = "EUR"
    GBP = "GBP"


@dataclass(frozen=True)
class User:
    user_id: str
    name: str
    email: str

    @staticmethod
    def create(name: str, email: str) -> "User":
        return User(user_id=str(uuid.uuid4())[:8], name=name, email=email)


@dataclass(frozen=True)
class Split:
    """Represents one user's share in an expense."""
    user: User
    amount: float = 0.0        # For EXACT splits
    percentage: float = 0.0    # For PERCENTAGE splits
    shares: int = 1            # For SHARES splits
```

### Expense and Settlement

```python
@dataclass(frozen=True)
class Expense:
    expense_id: str
    description: str
    amount: float
    currency: Currency
    paid_by: User
    splits: tuple[Split, ...]
    split_type: SplitType
    timestamp: datetime

    @staticmethod
    def create(description: str, amount: float, currency: Currency,
               paid_by: User, splits: tuple[Split, ...],
               split_type: SplitType) -> "Expense":
        return Expense(
            expense_id=str(uuid.uuid4())[:8],
            description=description,
            amount=amount,
            currency=currency,
            paid_by=paid_by,
            splits=splits,
            split_type=split_type,
            timestamp=datetime.now(),
        )


@dataclass(frozen=True)
class Settlement:
    settlement_id: str
    from_user: User
    to_user: User
    amount: float
    currency: Currency
    timestamp: datetime

    @staticmethod
    def create(from_user: User, to_user: User, amount: float,
               currency: Currency) -> "Settlement":
        return Settlement(
            settlement_id=str(uuid.uuid4())[:8],
            from_user=from_user,
            to_user=to_user,
            amount=amount,
            currency=currency,
            timestamp=datetime.now(),
        )
```

---

## 4. Split Strategies

Using the Strategy pattern so each split type has its own validation and calculation logic.

```python
class SplitStrategy(ABC):
    @abstractmethod
    def validate(self, total_amount: float, splits: tuple[Split, ...]) -> bool:
        pass

    @abstractmethod
    def calculate(self, total_amount: float,
                  splits: tuple[Split, ...]) -> dict[str, float]:
        """Returns {user_id: amount_owed} for each participant."""
        pass


class EqualSplitStrategy(SplitStrategy):
    """Divide the amount equally among all participants."""

    def validate(self, total_amount: float, splits: tuple[Split, ...]) -> bool:
        return len(splits) > 0 and total_amount > 0

    def calculate(self, total_amount: float,
                  splits: tuple[Split, ...]) -> dict[str, float]:
        n = len(splits)
        per_person = round(total_amount / n, 2)
        # Handle rounding: give the remainder to the first person
        remainder = round(total_amount - (per_person * n), 2)
        result = {}
        for i, split in enumerate(splits):
            amount = per_person + (remainder if i == 0 else 0.0)
            result[split.user.user_id] = round(amount, 2)
        return result


class ExactSplitStrategy(SplitStrategy):
    """Each participant owes a specific amount."""

    def validate(self, total_amount: float, splits: tuple[Split, ...]) -> bool:
        split_total = sum(s.amount for s in splits)
        return abs(split_total - total_amount) < 0.01

    def calculate(self, total_amount: float,
                  splits: tuple[Split, ...]) -> dict[str, float]:
        return {s.user.user_id: round(s.amount, 2) for s in splits}


class PercentageSplitStrategy(SplitStrategy):
    """Each participant owes a percentage of the total."""

    def validate(self, total_amount: float, splits: tuple[Split, ...]) -> bool:
        pct_total = sum(s.percentage for s in splits)
        return abs(pct_total - 100.0) < 0.01

    def calculate(self, total_amount: float,
                  splits: tuple[Split, ...]) -> dict[str, float]:
        result = {}
        running_total = 0.0
        for i, split in enumerate(splits):
            if i == len(splits) - 1:
                # Last person gets the remainder to avoid rounding issues
                amount = round(total_amount - running_total, 2)
            else:
                amount = round(total_amount * split.percentage / 100.0, 2)
                running_total += amount
            result[split.user.user_id] = amount
        return result


class SharesSplitStrategy(SplitStrategy):
    """Split proportionally based on shares (e.g., 2:3:1)."""

    def validate(self, total_amount: float, splits: tuple[Split, ...]) -> bool:
        return all(s.shares > 0 for s in splits) and total_amount > 0

    def calculate(self, total_amount: float,
                  splits: tuple[Split, ...]) -> dict[str, float]:
        total_shares = sum(s.shares for s in splits)
        result = {}
        running_total = 0.0
        for i, split in enumerate(splits):
            if i == len(splits) - 1:
                amount = round(total_amount - running_total, 2)
            else:
                amount = round(total_amount * split.shares / total_shares, 2)
                running_total += amount
            result[split.user.user_id] = amount
        return result


# Registry to look up strategy by split type
SPLIT_STRATEGIES: dict[SplitType, SplitStrategy] = {
    SplitType.EQUAL: EqualSplitStrategy(),
    SplitType.EXACT: ExactSplitStrategy(),
    SplitType.PERCENTAGE: PercentageSplitStrategy(),
    SplitType.SHARES: SharesSplitStrategy(),
}
```

---

## 5. Debt Simplification Algorithm

This is the key algorithmic challenge. Given N users with various debts between them,
minimize the number of transactions to settle all debts.

### Balance Sheet

```python
class BalanceSheet:
    """Tracks pairwise balances between users.

    _balances[A][B] > 0 means A is owed money BY B (B owes A).
    _balances[A][B] < 0 means A owes money TO B.
    Invariant: _balances[A][B] == -_balances[B][A]
    """

    def __init__(self):
        self._balances: dict[str, dict[str, float]] = defaultdict(
            lambda: defaultdict(float)
        )
        self._lock = threading.Lock()
        self._observers: list["BalanceObserver"] = []

    def add_observer(self, observer: "BalanceObserver") -> None:
        self._observers.append(observer)

    def record_expense(self, expense: Expense,
                       amounts_owed: dict[str, float]) -> None:
        """Update balances after an expense is added."""
        payer_id = expense.paid_by.user_id
        with self._lock:
            for user_id, amount in amounts_owed.items():
                if user_id == payer_id:
                    continue
                # Payer is owed `amount` by this user
                self._balances[payer_id][user_id] = round(
                    self._balances[payer_id][user_id] + amount, 2
                )
                self._balances[user_id][payer_id] = round(
                    self._balances[user_id][payer_id] - amount, 2
                )

        self._notify_observers(payer_id, amounts_owed)

    def record_settlement(self, settlement: Settlement) -> None:
        """Update balances when a user pays another."""
        from_id = settlement.from_user.user_id
        to_id = settlement.to_user.user_id
        amount = settlement.amount
        with self._lock:
            self._balances[to_id][from_id] = round(
                self._balances[to_id][from_id] - amount, 2
            )
            self._balances[from_id][to_id] = round(
                self._balances[from_id][to_id] + amount, 2
            )

    def get_balance(self, user_a_id: str, user_b_id: str) -> float:
        """Returns how much user_a is owed by user_b (positive) or owes (negative)."""
        return self._balances[user_a_id][user_b_id]

    def get_net_balances(self, user_ids: list[str]) -> dict[str, float]:
        """Net balance per user: positive = owed money, negative = owes money."""
        net = {}
        for uid in user_ids:
            net[uid] = round(sum(self._balances[uid].values()), 2)
        return net

    def _notify_observers(self, payer_id: str,
                          amounts_owed: dict[str, float]) -> None:
        for observer in self._observers:
            observer.on_balance_change(payer_id, amounts_owed)
```

### Naive Approach: O(n^2) Pairwise Settlement

```python
def simplify_debts_naive(
    balance_sheet: BalanceSheet, user_ids: list[str]
) -> list[tuple[str, str, float]]:
    """Return list of (from_user, to_user, amount) settlements.

    Naive approach: for every pair where A owes B, create a settlement.
    This may produce up to n*(n-1)/2 transactions.
    """
    settlements = []
    seen = set()
    for uid_a in user_ids:
        for uid_b in user_ids:
            if uid_a == uid_b or (uid_b, uid_a) in seen:
                continue
            seen.add((uid_a, uid_b))
            balance = balance_sheet.get_balance(uid_a, uid_b)
            if balance > 0.01:
                # uid_b owes uid_a
                settlements.append((uid_b, uid_a, round(balance, 2)))
            elif balance < -0.01:
                # uid_a owes uid_b
                settlements.append((uid_a, uid_b, round(abs(balance), 2)))
    return settlements
```

### Optimized Approach: Greedy Net-Balance Settlement

```python
def simplify_debts_greedy(
    balance_sheet: BalanceSheet, user_ids: list[str]
) -> list[tuple[str, str, float]]:
    """Minimize transactions using net balances + greedy matching.

    Algorithm:
    1. Compute net balance for each user.
    2. Split into creditors (positive) and debtors (negative).
    3. Use two heaps (max-heap for creditors, max-heap for debtors).
    4. Match largest creditor with largest debtor repeatedly.

    This produces at most (n - 1) transactions, which is optimal
    for the general case.
    """
    net = balance_sheet.get_net_balances(user_ids)

    # Filter out zero balances
    creditors = []  # (amount, user_id) — max-heap (negate for heapq)
    debtors = []    # (amount, user_id) — max-heap (negate for heapq)

    for uid, balance in net.items():
        if balance > 0.01:
            heapq.heappush(creditors, (-balance, uid))
        elif balance < -0.01:
            heapq.heappush(debtors, (balance, uid))  # already negative

    settlements = []

    while creditors and debtors:
        credit_amt, creditor_id = heapq.heappop(creditors)
        debt_amt, debtor_id = heapq.heappop(debtors)

        credit_amt = -credit_amt  # Restore to positive
        debt_amt = -debt_amt      # Restore to positive

        settle_amount = round(min(credit_amt, debt_amt), 2)
        settlements.append((debtor_id, creditor_id, settle_amount))

        remaining_credit = round(credit_amt - settle_amount, 2)
        remaining_debt = round(debt_amt - settle_amount, 2)

        if remaining_credit > 0.01:
            heapq.heappush(creditors, (-remaining_credit, creditor_id))
        if remaining_debt > 0.01:
            heapq.heappush(debtors, (-remaining_debt, debtor_id))

    return settlements
```

**Why this works:** Each settlement fully satisfies at least one party (either the
creditor is fully paid or the debtor fully pays off). With N non-zero balances, we need
at most N - 1 transactions.

---

## 6. Notification System

Using the Observer pattern so services react to balance changes.

```python
class BalanceObserver(ABC):
    @abstractmethod
    def on_balance_change(self, payer_id: str,
                          amounts: dict[str, float]) -> None:
        pass


class EmailNotifier(BalanceObserver):
    def on_balance_change(self, payer_id: str,
                          amounts: dict[str, float]) -> None:
        for user_id, amount in amounts.items():
            if user_id != payer_id and amount > 0:
                print(f"[EMAIL] User {user_id} now owes {amount:.2f} "
                      f"to {payer_id}")


class PushNotifier(BalanceObserver):
    def on_balance_change(self, payer_id: str,
                          amounts: dict[str, float]) -> None:
        for user_id, amount in amounts.items():
            if user_id != payer_id and amount > 0:
                print(f"[PUSH] User {user_id}: new expense — "
                      f"you owe {amount:.2f}")
```

---

## 7. Interview Walkthrough

### Group and ExpenseService

```python
class Group:
    def __init__(self, group_id: str, name: str, members: list[User]):
        self._group_id = group_id
        self._name = name
        self._members = {m.user_id: m for m in members}
        self._expenses: list[Expense] = []
        self._settlements: list[Settlement] = []
        self._balance_sheet = BalanceSheet()

    @property
    def group_id(self) -> str:
        return self._group_id

    @property
    def members(self) -> dict[str, User]:
        return dict(self._members)

    @property
    def balance_sheet(self) -> BalanceSheet:
        return self._balance_sheet

    def add_member(self, user: User) -> None:
        self._members[user.user_id] = user

    def add_expense(self, description: str, amount: float,
                    currency: Currency, paid_by: User,
                    splits: tuple[Split, ...],
                    split_type: SplitType) -> Expense:
        if paid_by.user_id not in self._members:
            raise ValueError(f"Payer {paid_by.name} is not a group member")
        for split in splits:
            if split.user.user_id not in self._members:
                raise ValueError(f"{split.user.name} is not a group member")

        strategy = SPLIT_STRATEGIES[split_type]
        if not strategy.validate(amount, splits):
            raise ValueError(f"Invalid split for {split_type.value}")

        amounts_owed = strategy.calculate(amount, splits)
        expense = Expense.create(
            description=description,
            amount=amount,
            currency=currency,
            paid_by=paid_by,
            splits=splits,
            split_type=split_type,
        )
        self._expenses.append(expense)
        self._balance_sheet.record_expense(expense, amounts_owed)
        return expense

    def settle(self, from_user: User, to_user: User,
               amount: float, currency: Currency) -> Settlement:
        settlement = Settlement.create(from_user, to_user, amount, currency)
        self._settlements.append(settlement)
        self._balance_sheet.record_settlement(settlement)
        return settlement

    def get_simplified_debts(self) -> list[tuple[str, str, float]]:
        member_ids = list(self._members.keys())
        return simplify_debts_greedy(self._balance_sheet, member_ids)

    def get_expense_history(self) -> list[Expense]:
        return list(self._expenses)
```

### Usage Demo

```python
# Create users
alice = User.create("Alice", "alice@example.com")
bob = User.create("Bob", "bob@example.com")
carol = User.create("Carol", "carol@example.com")

# Create group
group = Group("trip-1", "Weekend Trip", [alice, bob, carol])

# Add observer for notifications
group.balance_sheet.add_observer(EmailNotifier())

# Expense 1: Alice pays $120 dinner, split equally
group.add_expense(
    description="Dinner",
    amount=120.00,
    currency=Currency.USD,
    paid_by=alice,
    splits=(Split(alice), Split(bob), Split(carol)),
    split_type=SplitType.EQUAL,
)

# Expense 2: Bob pays $60 taxi, exact split
group.add_expense(
    description="Taxi",
    amount=60.00,
    currency=Currency.USD,
    paid_by=bob,
    splits=(
        Split(alice, amount=20.00),
        Split(bob, amount=20.00),
        Split(carol, amount=20.00),
    ),
    split_type=SplitType.EXACT,
)

# Expense 3: Carol pays $90 hotel, percentage split
group.add_expense(
    description="Hotel",
    amount=90.00,
    currency=Currency.USD,
    paid_by=carol,
    splits=(
        Split(alice, percentage=50.0),
        Split(bob, percentage=30.0),
        Split(carol, percentage=20.0),
    ),
    split_type=SplitType.PERCENTAGE,
)

# Show simplified debts
debts = group.get_simplified_debts()
for from_id, to_id, amount in debts:
    print(f"{from_id} pays {to_id}: ${amount:.2f}")

# Settle a debt
group.settle(bob, alice, 25.00, Currency.USD)
```

---

## 8. Common Follow-Up Questions

### "How would you handle multiple currencies?"

Add a `CurrencyConverter` service that converts all amounts to a base currency before
computing balances. Store the original currency on each expense for display, but use
the converted amount for balance calculations.

### "What if someone leaves a group with an outstanding balance?"

Block removal if their net balance is non-zero. Require them to settle first, or transfer
their debt to another group member with consent.

### "How would you handle recurring expenses?"

Add a `RecurringExpense` that stores a schedule (weekly, monthly). A background job
creates `Expense` instances at each interval. Use a template pattern to define the
recurring parameters.

### "How would you make the debt simplification truly optimal?"

The greedy approach gives at most n-1 transactions but may not always find the absolute
minimum. The truly optimal solution requires finding maximum subsets that sum to zero
(NP-hard in general). For small groups (<20), use subset-sum with bitmask DP. For
larger groups, the greedy approach is sufficient.

### "How would you handle disputes on an expense?"

Add an `ExpenseStatus` enum (PENDING, CONFIRMED, DISPUTED). When disputed, freeze
that expense's effect on balances until resolved. Store dispute notes and resolution.

---

## 9. Gotchas

- **Floating-point precision.** Never compare floats with `==`. Use a tolerance
  (`abs(a - b) < 0.01`). Better yet, use integers representing cents internally
  and convert to dollars only for display.

- **Rounding errors in equal splits.** $100 split 3 ways is $33.33 + $33.33 + $33.34.
  Always assign the remainder to one participant explicitly.

- **Self-payment in splits.** The payer is often included in the split list. Make sure
  to skip the payer when recording debts (they do not owe themselves).

- **Thread safety on balance updates.** Two expenses added concurrently could corrupt
  the balance map. The lock in `BalanceSheet` protects against this.

- **Net balance invariant.** The sum of all net balances in a group must always be zero.
  This is a good sanity check after every operation.

- **Settling more than owed.** Validate that a settlement amount does not exceed the
  actual debt between two users.

---

## 10. Quick Reference

```
+----------------------------+----------------------------------------+
| Entity                     | Key Responsibility                     |
+----------------------------+----------------------------------------+
| User                       | Immutable identity: id, name, email    |
| Split                      | One user's share in an expense         |
| Expense                    | Record: who paid, amount, split config |
| Settlement                 | Record: who paid whom, how much        |
| BalanceSheet               | Track pairwise and net balances        |
| Group                      | Container: members, expenses, balances |
| SplitStrategy (ABC)        | Calculate each user's share            |
+----------------------------+----------------------------------------+

Split Strategies:
+-------------+-----------------------------+---------------------------+
| Strategy    | Input                       | How It Works              |
+-------------+-----------------------------+---------------------------+
| Equal       | Just participants           | amount / n, handle remainder |
| Exact       | Exact amount per person     | Must sum to total         |
| Percentage  | Percentage per person       | Must sum to 100%          |
| Shares      | Share count per person      | Proportional to shares    |
+-------------+-----------------------------+---------------------------+

Debt Simplification:
+----------+---------------------------+----------------------------+
| Approach | Complexity                | Result                     |
+----------+---------------------------+----------------------------+
| Naive    | O(n^2) pairwise           | Up to n*(n-1)/2 txns       |
| Greedy   | O(n log n) with heaps     | At most n-1 txns           |
| Optimal  | O(2^n) subset-sum DP      | True minimum (NP-hard)     |
+----------+---------------------------+----------------------------+

Patterns used:
- Strategy    -> SplitStrategy (swappable split algorithms)
- Observer    -> BalanceObserver (notifications on change)
- Immutability-> User, Expense, Settlement are frozen dataclasses
- Thread safety-> Lock in BalanceSheet for concurrent access
- Factory     -> Static create() methods for ID generation
```
