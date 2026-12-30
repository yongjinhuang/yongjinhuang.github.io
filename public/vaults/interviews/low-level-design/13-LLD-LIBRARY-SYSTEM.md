# Design a Library Management System

The library management system is a classic LLD interview question that covers a broad range of
OOP concepts: entity relationships, lifecycle management, search composition, observer notifications,
and strategy-based policies. It is often categorized as "easy" in difficulty but interviewers
expect a clean, extensible design with proper handling of due dates, fines, and reservation queues.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [Core Implementation](#3-core-implementation)
4. [Borrow and Return Flow](#4-borrow-and-return-flow)
5. [Fine Calculation](#5-fine-calculation)
6. [Search System](#6-search-system)
7. [Reservation Queue](#7-reservation-queue)
8. [Notification System](#8-notification-system)
9. [Interview Walkthrough](#9-interview-walkthrough)
10. [Common Follow-Up Questions](#10-common-follow-up-questions)
11. [Gotchas](#11-gotchas)
12. [Quick Reference](#12-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement   | Details                                                           |
| --- | ------------- | ----------------------------------------------------------------- |
| F1  | Book catalog  | Book metadata (title, author, ISBN, subject) with multiple copies |
| F2  | Member types  | Student and Faculty with different borrowing limits               |
| F3  | Borrow/return | Check out a book copy, return it, track due dates                 |
| F4  | Fines         | Calculate fines for overdue books based on policy                 |
| F5  | Reservations  | Members can place holds; queue per book, FIFO                     |
| F6  | Search        | Search by title, author, subject, ISBN with composable criteria   |
| F7  | Notifications | Notify on overdue, reservation available, due soon                |
| F8  | Rack location | Track physical location (rack, shelf) of each copy                |

### Non-Functional Requirements

| #   | Requirement                                           |
| --- | ----------------------------------------------------- |
| NF1 | Thread-safe borrow/return (no double-lending)         |
| NF2 | Extensible search without modifying existing criteria |
| NF3 | Pluggable fine policies (flat, progressive, capped)   |

### Clarifying Questions to Ask

- "How many copies per book?" (Variable, each copy tracked individually)
- "What are the borrowing limits?" (Students: 5 books / 14 days, Faculty: 10 books / 30 days)
- "Can a member reserve a book that is currently available?" (No, only if all copies are borrowed)
- "How are fines calculated?" (Per day overdue, different rates possible)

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
      max-width: 1136px;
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
    svg { display: block; width: 100%; min-width: 1136px; }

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
    <p class="eyebrow">UML Class · Interviews</p>
    <h1>Class Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1136 788" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="13-lld-library-system-0-0-title 13-lld-library-system-0-0-desc">
        <title id="13-lld-library-system-0-0-title">Class Diagram</title>
        <desc id="13-lld-library-system-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across BookStatus, MemberType, Book, BookItem and 10 related components.</desc>
        <defs>
          <pattern id="13-lld-library-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="13-lld-library-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="13-lld-library-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="13-lld-library-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="13-lld-library-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#13-lld-library-system-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 528,112 V 124 Q 528,132 536,132 H 1012 Q 1020,132 1020,140 V 300 Q 1020,308 1012,308 H 614 Q 606,308 606,316 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 728,112 V 140 Q 728,148 736,148 H 1028 Q 1036,148 1036,156 V 316 Q 1036,324 1028,324 H 642 Q 634,324 634,332 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 236,288 V 332 Q 236,340 228,340 H 202 Q 194,340 194,348 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 438,288 V 348 Q 438,356 430,356 H 230 Q 222,356 222,364 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 640,288 V 364 Q 640,372 632,372 H 612 a 6,6 0 0,0 -12,0 H 258 Q 250,372 250,380 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 818,288 V 380 Q 818,388 810,388 H 640 a 6,6 0 0,0 -12,0 H 612 a 6,6 0 0,0 -12,0 H 436 Q 428,388 428,396 V 496" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#13-lld-library-system-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 432,560 V 572 Q 432,580 440,580 H 501 Q 509,580 509,588 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 846,288 V 396 Q 846,404 838,404 H 640 a 6,6 0 0,0 -12,0 H 612 a 6,6 0 0,0 -12,0 H 586 Q 578,404 578,412 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 790,288 V 412 Q 790,420 782,420 H 640 a 6,6 0 0,0 -12,0 H 612 a 6,6 0 0,0 -12,0 H 584 a 6,6 0 0,0 -12,0 H 434 a 6,6 0 0,0 -12,0 H 286 Q 278,420 278,428 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 874,288 V 428 Q 874,436 866,436 H 832 Q 824,436 824,444 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 901,112 V 156 Q 901,164 909,164 H 1014 a 6,6 0 0,1 12,0 H 1044 Q 1052,164 1052,172 V 444 Q 1052,452 1044,452 H 830 a 6,6 0 0,0 -12,0 H 670 Q 662,452 662,460 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 947,112 V 172 Q 947,180 955,180 H 1014 a 6,6 0 0,1 12,0 H 1030 a 6,6 0 0,1 12,0 H 1060 Q 1068,180 1068,188 V 588 Q 1068,596 1060,596 H 563 Q 555,596 555,604 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-lld-library-system-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 818,288 V 380 Q 818,388 810,388 H 640 a 6,6 0 0,0 -12,0 H 612 a 6,6 0 0,0 -12,0 H 436 Q 428,388 428,396 V 496"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: BookStatus, MemberType, StudentMember">
          <rect class="dd-mask" x="64" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="140" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BookStatus</text>
          <rect class="dd-mask" x="256" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="332" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MemberType</text>
          <rect class="dd-mask" x="448" y="48" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="48" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="456" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="470" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="528" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">StudentMember</text>
          <rect class="dd-mask" x="648" y="48" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="48" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="728" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FacultyMember</text>
          <rect class="dd-mask" x="848" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="848" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="856" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="870" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="924" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BorrowRecord</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: FlatFine, ProgressiveFine, CappedFine">
          <rect class="dd-mask" x="160" y="224" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="160" y="224" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="168" y="230" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="182" y="239" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="236" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FlatFine</text>
          <rect class="dd-mask" x="352" y="224" width="172" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="224" width="172" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="230" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="239" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="438" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ProgressiveFine</text>
          <rect class="dd-mask" x="564" y="224" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="564" y="224" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="572" y="230" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="588" y="239" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="640" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CappedFine</text>
          <rect class="dd-mask" x="756" y="224" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="756" y="224" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="764" y="230" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="780" y="239" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="832" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Library</text>
          <text class="dd-wm-accent" x="900" y="282" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Book, Member, FineStrategy">
          <rect class="dd-mask" x="352" y="496" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="496" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="428" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Book</text>
          <rect class="dd-mask" x="544" y="496" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="496" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="566" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Member</text>
          <rect class="dd-mask" x="160" y="496" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="160" y="496" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="168" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="182" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="236" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FineStrategy</text>
          <rect class="dd-mask" x="736" y="496" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="736" y="496" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="744" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="758" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="820" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SearchCriteria</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: BookItem">
          <rect class="dd-mask" x="456" y="640" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="456" y="640" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="464" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="478" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="532" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BookItem</text>
        </g>
        <line class="dd-rule" x1="40" y1="736" x2="1096" y2="736" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="752" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="764" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="772" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="764" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="772" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## 3. Core Implementation

### Enums and Data Classes

```python
from enum import Enum
from dataclasses import dataclass, field
from datetime import date, timedelta
from abc import ABC, abstractmethod
from collections import defaultdict, deque
import uuid
import threading


class BookStatus(Enum):
    AVAILABLE = "available"
    BORROWED = "borrowed"
    RESERVED = "reserved"
    LOST = "lost"


class MemberType(Enum):
    STUDENT = "student"
    FACULTY = "faculty"


class Subject(Enum):
    FICTION = "fiction"
    SCIENCE = "science"
    HISTORY = "history"
    TECHNOLOGY = "technology"
    PHILOSOPHY = "philosophy"
    ARTS = "arts"


BORROW_LIMITS: dict[MemberType, int] = {
    MemberType.STUDENT: 5,
    MemberType.FACULTY: 10,
}

LOAN_PERIOD_DAYS: dict[MemberType, int] = {
    MemberType.STUDENT: 14,
    MemberType.FACULTY: 30,
}


@dataclass(frozen=True)
class Author:
    name: str
    biography: str = ""

    def __str__(self) -> str:
        return self.name


@dataclass(frozen=True)
class RackLocation:
    rack_id: str
    shelf: int
    position: int

    def __str__(self) -> str:
        return f"Rack {self.rack_id}, Shelf {self.shelf}, Pos {self.position}"
```

### Book and BookItem

```python
@dataclass(frozen=True)
class Book:
    isbn: str
    title: str
    authors: tuple[Author, ...]
    subject: Subject
    publication_year: int = 0

    def __str__(self) -> str:
        author_names = ", ".join(a.name for a in self.authors)
        return f'"{self.title}" by {author_names} (ISBN: {self.isbn})'


class BookItem:
    """A physical copy of a book."""

    def __init__(self, book: Book, barcode: str, location: RackLocation):
        self._book = book
        self._barcode = barcode
        self._location = location
        self._status = BookStatus.AVAILABLE
        self._due_date: date | None = None
        self._borrowed_by: "Member | None" = None
        self._reserved_for: "Member | None" = None

    @property
    def book(self) -> Book:
        return self._book

    @property
    def barcode(self) -> str:
        return self._barcode

    @property
    def location(self) -> RackLocation:
        return self._location

    @property
    def status(self) -> BookStatus:
        return self._status

    @property
    def due_date(self) -> date | None:
        return self._due_date

    @property
    def borrowed_by(self) -> "Member | None":
        return self._borrowed_by

    @property
    def reserved_for(self) -> "Member | None":
        return self._reserved_for

    def checkout(self, member: "Member", loan_days: int) -> None:
        if self._status == BookStatus.RESERVED:
            if self._reserved_for is None or self._reserved_for.member_id != member.member_id:
                raise ValueError(
                    f"Book item {self._barcode} is reserved for another member"
                )
        elif self._status != BookStatus.AVAILABLE:
            raise ValueError(
                f"Book item {self._barcode} is not available (status: {self._status.value})"
            )
        self._status = BookStatus.BORROWED
        self._borrowed_by = member
        self._reserved_for = None
        self._due_date = date.today() + timedelta(days=loan_days)

    def return_item(self) -> int:
        """Return the book. Returns days overdue (0 if on time)."""
        if self._status != BookStatus.BORROWED:
            raise ValueError(f"Book item {self._barcode} is not borrowed")
        days_overdue = 0
        if self._due_date and date.today() > self._due_date:
            days_overdue = (date.today() - self._due_date).days
        self._status = BookStatus.AVAILABLE
        self._borrowed_by = None
        self._reserved_for = None
        self._due_date = None
        return days_overdue

    def mark_reserved(self, member: "Member") -> None:
        self._status = BookStatus.RESERVED
        self._reserved_for = member

    def mark_available(self) -> None:
        self._status = BookStatus.AVAILABLE
        self._reserved_for = None

    def mark_lost(self) -> None:
        self._status = BookStatus.LOST
        self._reserved_for = None

    def is_overdue(self) -> bool:
        if self._status != BookStatus.BORROWED or self._due_date is None:
            return False
        return date.today() > self._due_date

    def __repr__(self) -> str:
        return (f"BookItem({self._barcode}, '{self._book.title}', "
                f"{self._status.value}, {self._location})")
```

### Member

```python
class Member:
    def __init__(self, name: str, email: str, member_type: MemberType):
        self._member_id = str(uuid.uuid4())[:8]
        self._name = name
        self._email = email
        self._member_type = member_type
        self._borrowed_items: list[BookItem] = []
        self._total_fines_cents = 0

    @property
    def member_id(self) -> str:
        return self._member_id

    @property
    def name(self) -> str:
        return self._name

    @property
    def email(self) -> str:
        return self._email

    @property
    def member_type(self) -> MemberType:
        return self._member_type

    @property
    def borrowed_items(self) -> list[BookItem]:
        return list(self._borrowed_items)

    @property
    def borrow_limit(self) -> int:
        return BORROW_LIMITS[self._member_type]

    @property
    def loan_period_days(self) -> int:
        return LOAN_PERIOD_DAYS[self._member_type]

    @property
    def total_fines_cents(self) -> int:
        return self._total_fines_cents

    def can_borrow(self) -> bool:
        return len(self._borrowed_items) < self.borrow_limit and self._total_fines_cents == 0

    def add_borrowed_item(self, item: BookItem) -> None:
        self._borrowed_items = [*self._borrowed_items, item]

    def remove_borrowed_item(self, item: BookItem) -> None:
        self._borrowed_items = [i for i in self._borrowed_items if i.barcode != item.barcode]

    def add_fine(self, amount_cents: int) -> None:
        self._total_fines_cents += amount_cents

    def pay_fine(self, amount_cents: int) -> int:
        paid = min(amount_cents, self._total_fines_cents)
        self._total_fines_cents -= paid
        return paid

    def __repr__(self) -> str:
        return (f"Member({self._member_id}, {self._name}, "
                f"{self._member_type.value}, borrowed={len(self._borrowed_items)})")
```

---

## 4. Borrow and Return Flow

```python
@dataclass
class BorrowRecord:
    member: Member
    book_item: BookItem
    borrow_date: date
    due_date: date
    return_date: date | None = None
    fine_cents: int = 0
```

---

## 5. Fine Calculation

```python
class FineStrategy(ABC):
    @abstractmethod
    def calculate(self, days_overdue: int) -> int:
        """Return fine amount in cents."""
        pass


class FlatFineStrategy(FineStrategy):
    """Fixed rate per day overdue."""

    def __init__(self, cents_per_day: int = 25):
        self._cents_per_day = cents_per_day

    def calculate(self, days_overdue: int) -> int:
        if days_overdue <= 0:
            return 0
        return days_overdue * self._cents_per_day


class ProgressiveFineStrategy(FineStrategy):
    """Rate increases the longer the book is overdue.

    - Days 1-7: base rate
    - Days 8-14: 2x base rate
    - Days 15+: 3x base rate
    """

    def __init__(self, base_cents_per_day: int = 25):
        self._base = base_cents_per_day

    def calculate(self, days_overdue: int) -> int:
        if days_overdue <= 0:
            return 0

        total = 0
        for day in range(1, days_overdue + 1):
            if day <= 7:
                total += self._base
            elif day <= 14:
                total += self._base * 2
            else:
                total += self._base * 3
        return total


class CappedFineStrategy(FineStrategy):
    """Fine per day but capped at a maximum amount."""

    def __init__(self, cents_per_day: int = 50, max_fine_cents: int = 2000):
        self._cents_per_day = cents_per_day
        self._max_fine_cents = max_fine_cents

    def calculate(self, days_overdue: int) -> int:
        if days_overdue <= 0:
            return 0
        return min(days_overdue * self._cents_per_day, self._max_fine_cents)
```

---

## 6. Search System

```python
class SearchCriteria(ABC):
    """Composable search criterion. Each criterion matches against a Book."""

    @abstractmethod
    def matches(self, book: Book) -> bool:
        pass


class TitleSearch(SearchCriteria):
    def __init__(self, keyword: str):
        self._keyword = keyword.lower()

    def matches(self, book: Book) -> bool:
        return self._keyword in book.title.lower()


class AuthorSearch(SearchCriteria):
    def __init__(self, author_name: str):
        self._name = author_name.lower()

    def matches(self, book: Book) -> bool:
        return any(self._name in a.name.lower() for a in book.authors)


class SubjectSearch(SearchCriteria):
    def __init__(self, subject: Subject):
        self._subject = subject

    def matches(self, book: Book) -> bool:
        return book.subject == self._subject


class ISBNSearch(SearchCriteria):
    def __init__(self, isbn: str):
        self._isbn = isbn

    def matches(self, book: Book) -> bool:
        return book.isbn == self._isbn


class AndSearch(SearchCriteria):
    """Matches if ALL criteria match."""

    def __init__(self, criteria: list[SearchCriteria]):
        self._criteria = criteria

    def matches(self, book: Book) -> bool:
        return all(c.matches(book) for c in self._criteria)


class OrSearch(SearchCriteria):
    """Matches if ANY criterion matches."""

    def __init__(self, criteria: list[SearchCriteria]):
        self._criteria = criteria

    def matches(self, book: Book) -> bool:
        return any(c.matches(book) for c in self._criteria)
```

---

## 7. Reservation Queue

```python
class ReservationQueue:
    """Per-book FIFO reservation queue.

    When all copies of a book are borrowed, members can place a hold.
    When a copy is returned, the first member in the queue is notified.
    """

    def __init__(self) -> None:
        self._queues: dict[str, deque[Member]] = defaultdict(deque)

    def place_hold(self, isbn: str, member: Member) -> int:
        """Place a hold. Returns queue position (1-based)."""
        queue = self._queues[isbn]
        if any(m.member_id == member.member_id for m in queue):
            raise ValueError(f"{member.name} already has a hold on ISBN {isbn}")
        queue.append(member)
        return len(queue)

    def cancel_hold(self, isbn: str, member: Member) -> None:
        queue = self._queues[isbn]
        self._queues[isbn] = deque(
            m for m in queue if m.member_id != member.member_id
        )

    def next_in_line(self, isbn: str) -> Member | None:
        queue = self._queues[isbn]
        if not queue:
            return None
        return queue.popleft()

    def queue_length(self, isbn: str) -> int:
        return len(self._queues[isbn])

    def get_position(self, isbn: str, member: Member) -> int | None:
        queue = self._queues[isbn]
        for i, m in enumerate(queue):
            if m.member_id == member.member_id:
                return i + 1
        return None
```

---

## 8. Notification System

```python
class LibraryEvent(Enum):
    BOOK_OVERDUE = "book_overdue"
    RESERVATION_AVAILABLE = "reservation_available"
    DUE_SOON = "due_soon"
    FINE_ADDED = "fine_added"


@dataclass(frozen=True)
class Notification:
    event: LibraryEvent
    member: Member
    message: str


class EventBus:
    """Simple observer pattern for library events."""

    def __init__(self) -> None:
        self._listeners: dict[LibraryEvent, list] = defaultdict(list)
        self._notification_log: list[Notification] = []

    def subscribe(self, event: LibraryEvent,
                  listener: "callable") -> None:
        self._listeners[event].append(listener)

    def publish(self, notification: Notification) -> None:
        self._notification_log = [*self._notification_log, notification]
        for listener in self._listeners.get(notification.event, []):
            listener(notification)

    @property
    def notification_log(self) -> list[Notification]:
        return list(self._notification_log)
```

### Library (Main Orchestrator)

```python
class Library:
    def __init__(self, name: str, fine_strategy: FineStrategy | None = None):
        self._name = name
        self._catalog: dict[str, Book] = {}           # isbn -> Book
        self._items: dict[str, BookItem] = {}          # barcode -> BookItem
        self._items_by_isbn: dict[str, list[BookItem]] = defaultdict(list)
        self._members: dict[str, Member] = {}
        self._borrow_records: list[BorrowRecord] = []
        self._reservations = ReservationQueue()
        self._event_bus = EventBus()
        self._fine_strategy = fine_strategy or FlatFineStrategy()
        self._lock = threading.Lock()

    @property
    def event_bus(self) -> EventBus:
        return self._event_bus

    # --- Catalog Management ---

    def add_book(self, book: Book) -> None:
        self._catalog[book.isbn] = book

    def add_book_item(self, book_item: BookItem) -> None:
        self._items[book_item.barcode] = book_item
        self._items_by_isbn[book_item.book.isbn].append(book_item)

    def register_member(self, name: str, email: str,
                        member_type: MemberType) -> Member:
        member = Member(name, email, member_type)
        self._members[member.member_id] = member
        return member

    # --- Search ---

    def search(self, criteria: SearchCriteria) -> list[Book]:
        return [book for book in self._catalog.values() if criteria.matches(book)]

    def get_available_copies(self, isbn: str) -> list[BookItem]:
        return [
            item for item in self._items_by_isbn.get(isbn, [])
            if item.status == BookStatus.AVAILABLE
        ]

    # --- Borrow / Return ---

    def borrow_book(self, member_id: str, barcode: str) -> BorrowRecord:
        with self._lock:
            member = self._members.get(member_id)
            if member is None:
                raise ValueError(f"Member {member_id} not found")

            if not member.can_borrow():
                if member.total_fines_cents > 0:
                    raise ValueError(
                        f"{member.name} has unpaid fines: ${member.total_fines_cents / 100:.2f}")
                raise ValueError(f"{member.name} has reached the borrow limit")

            item = self._items.get(barcode)
            if item is None:
                raise ValueError(f"Book item {barcode} not found")

            item.checkout(member, member.loan_period_days)
            member.add_borrowed_item(item)

            record = BorrowRecord(
                member=member,
                book_item=item,
                borrow_date=date.today(),
                due_date=item.due_date,
            )
            self._borrow_records = [*self._borrow_records, record]
            return record

    def return_book(self, barcode: str) -> BorrowRecord:
        with self._lock:
            item = self._items.get(barcode)
            if item is None:
                raise ValueError(f"Book item {barcode} not found")

            member = item.borrowed_by
            if member is None:
                raise ValueError(f"Book item {barcode} is not borrowed")

            days_overdue = item.return_item()
            member.remove_borrowed_item(item)

            # Calculate fine
            fine_cents = self._fine_strategy.calculate(days_overdue)
            if fine_cents > 0:
                member.add_fine(fine_cents)
                self._event_bus.publish(Notification(
                    event=LibraryEvent.FINE_ADDED,
                    member=member,
                    message=f"Fine of ${fine_cents / 100:.2f} for returning "
                            f"'{item.book.title}' {days_overdue} days late.",
                ))

            # Check reservation queue
            next_member = self._reservations.next_in_line(item.book.isbn)
            if next_member is not None:
                item.mark_reserved(next_member)
                self._event_bus.publish(Notification(
                    event=LibraryEvent.RESERVATION_AVAILABLE,
                    member=next_member,
                    message=f"'{item.book.title}' is now available for pickup.",
                ))

            # Update borrow record
            record = self._find_active_record(barcode)
            if record is not None:
                record.return_date = date.today()
                record.fine_cents = fine_cents

            return record

    # --- Reservations ---

    def place_hold(self, member_id: str, isbn: str) -> str:
        member = self._members.get(member_id)
        if member is None:
            raise ValueError(f"Member {member_id} not found")

        available = self.get_available_copies(isbn)
        if available:
            raise ValueError(
                f"'{self._catalog[isbn].title}' has available copies. "
                f"No need to place a hold -- borrow directly.")

        position = self._reservations.place_hold(isbn, member)
        return (f"Hold placed for '{self._catalog[isbn].title}'. "
                f"Queue position: {position}")

    def cancel_hold(self, member_id: str, isbn: str) -> str:
        member = self._members.get(member_id)
        if member is None:
            raise ValueError(f"Member {member_id} not found")
        self._reservations.cancel_hold(isbn, member)
        return f"Hold cancelled for ISBN {isbn}."

    # --- Overdue Check ---

    def check_overdue_items(self) -> list[Notification]:
        notifications = []
        for item in self._items.values():
            if item.is_overdue() and item.borrowed_by is not None:
                notification = Notification(
                    event=LibraryEvent.BOOK_OVERDUE,
                    member=item.borrowed_by,
                    message=(f"'{item.book.title}' was due on {item.due_date}. "
                             f"Please return it to avoid additional fines."),
                )
                self._event_bus.publish(notification)
                notifications.append(notification)
        return notifications

    # --- Helpers ---

    def _find_active_record(self, barcode: str) -> BorrowRecord | None:
        for record in reversed(self._borrow_records):
            if record.book_item.barcode == barcode and record.return_date is None:
                return record
        return None
```

---

## 9. Interview Walkthrough

### Step 1: Build the Library

```python
def create_sample_library() -> Library:
    library = Library("City Public Library", fine_strategy=ProgressiveFineStrategy())

    # Add books
    author_orwell = Author("George Orwell")
    author_tolkien = Author("J.R.R. Tolkien")

    book_1984 = Book("978-0451524935", "1984", (author_orwell,), Subject.FICTION, 1949)
    book_lotr = Book("978-0618640157", "The Lord of the Rings",
                     (author_tolkien,), Subject.FICTION, 1954)

    library.add_book(book_1984)
    library.add_book(book_lotr)

    # Add physical copies
    for i in range(3):
        library.add_book_item(BookItem(
            book_1984, f"1984-{i:03d}",
            RackLocation("A", shelf=1, position=i),
        ))
    for i in range(2):
        library.add_book_item(BookItem(
            book_lotr, f"LOTR-{i:03d}",
            RackLocation("A", shelf=2, position=i),
        ))

    return library
```

### Step 2: Usage Demo

```python
library = create_sample_library()

# Register members
student = library.register_member("Alice", "alice@school.edu", MemberType.STUDENT)
professor = library.register_member("Dr. Brown", "brown@uni.edu", MemberType.FACULTY)

# Search
results = library.search(AuthorSearch("Orwell"))
print(f"Found: {[str(b) for b in results]}")

# Composable search
criteria = AndSearch([TitleSearch("lord"), SubjectSearch(Subject.FICTION)])
results = library.search(criteria)
print(f"Found: {[str(b) for b in results]}")

# Borrow
record = library.borrow_book(student.member_id, "1984-000")
print(f"Borrowed: {record.book_item.book.title}, Due: {record.due_date}")

# Return (assume on time)
returned = library.return_book("1984-000")
print(f"Returned: {returned.book_item.book.title}, Fine: ${returned.fine_cents / 100:.2f}")

# Place a hold (borrow all copies first)
library.borrow_book(professor.member_id, "LOTR-000")
library.borrow_book(professor.member_id, "LOTR-001")
print(library.place_hold(student.member_id, "978-0618640157"))

# Subscribe to events
library.event_bus.subscribe(
    LibraryEvent.RESERVATION_AVAILABLE,
    lambda n: print(f"NOTIFY {n.member.name}: {n.message}"),
)

# Return triggers notification
library.return_book("LOTR-000")
```

---

## 10. Common Follow-Up Questions

### "How would you handle renewals?"

Add a `renew(barcode, member_id)` method to `Library`. Check that no one has a hold on the
book, then extend the `due_date` by the member's loan period. Limit renewals (e.g., max 2).

### "How would you implement a recommendation system?"

Track borrow history per member and per book. Use collaborative filtering: "Members who
borrowed X also borrowed Y." This is a separate `RecommendationService` that queries
`BorrowRecord` data.

### "How would you handle lost books?"

Mark the `BookItem` as `LOST`. Charge the member a replacement fee. If found later, mark it
`AVAILABLE` again and credit the member.

### "How would you support multiple branches?"

Each `Library` instance represents a branch. A `LibraryNetwork` aggregator searches across
branches and supports inter-branch holds (transfer a book from one branch to another).

### "How would you add e-books?"

Create an `EBookItem` subclass with no physical location. Override `checkout` to grant a
digital license instead of marking the physical copy. Implement a concurrent access limit
(e.g., 3 simultaneous digital borrows per e-book).

---

## 11. Gotchas

- **Book vs BookItem.** The `Book` is metadata (title, author, ISBN). The `BookItem` is a
  physical copy with its own barcode and location. Conflating these is the most common design
  mistake. One `Book` has many `BookItem` copies.

- **Fine blocks borrowing.** A member with unpaid fines should not be allowed to borrow more
  books. The `can_borrow()` check enforces this. Forgetting it leads to abuse.

- **Reservation on available book.** If a copy is available, the member should borrow directly
  instead of placing a hold. The `place_hold` method enforces this to prevent unnecessary
  queue buildup.

- **Thread safety on borrow.** Without the lock, two members could borrow the same copy
  simultaneously. The `threading.Lock` in `borrow_book` and `return_book` prevents this.

- **Return triggers reservation.** When a book is returned, the system must check the
  reservation queue and notify the next member. If this step is skipped, holds never resolve.

- **Overdue check is not automatic.** The `check_overdue_items` method must be called
  periodically (e.g., by a daily cron job). It does not run automatically. Mention this
  to the interviewer.

---

## 12. Quick Reference

```
+----------------------------+----------------------------------------+
| Component                  | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Book (frozen)              | Immutable metadata: title, author, ISBN|
| BookItem                   | Physical copy: barcode, status, due    |
| Author (frozen)            | Author identity                        |
| Member                     | Borrower: limits, fines, borrowed list |
| BorrowRecord               | Transaction log: dates, fines          |
| FineStrategy (ABC)         | Calculate fine (flat, progressive, cap)|
| SearchCriteria (ABC)       | Composable search (title, author, etc.)|
| ReservationQueue           | Per-book FIFO hold queue               |
| EventBus                   | Observer for notifications             |
| Library                    | Orchestrator: borrow, return, search   |
+----------------------------+----------------------------------------+

Member Limits:
+-----------+----------------+------------------+
| Type      | Borrow Limit   | Loan Period      |
+-----------+----------------+------------------+
| Student   | 5 books        | 14 days          |
| Faculty   | 10 books       | 30 days          |
+-----------+----------------+------------------+

Patterns used:
- Strategy       -> FineStrategy (swappable fine policies)
- Composite      -> AndSearch, OrSearch (composable criteria)
- Observer       -> EventBus publishes library events
- Composition    -> Book has BookItems, Library has Members
- Immutability   -> Book, Author, RackLocation are frozen
- Thread safety  -> Lock in Library for borrow/return
- Queue          -> ReservationQueue (FIFO per book)
```
