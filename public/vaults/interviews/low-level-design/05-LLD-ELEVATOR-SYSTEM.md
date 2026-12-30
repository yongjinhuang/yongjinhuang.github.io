# Design an Elevator System

The elevator system is a challenging LLD problem that tests your ability to model state machines,
implement scheduling algorithms, and manage concurrent requests. It is frequently asked at senior
levels because it has real complexity in coordinating multiple elevators efficiently.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [State Machine](#3-state-machine)
4. [Scheduling Algorithms](#4-scheduling-algorithms)
5. [Core Implementation](#5-core-implementation)
6. [Request Queue and Dispatcher](#6-request-queue-and-dispatcher)
7. [Interview Walkthrough](#7-interview-walkthrough)
8. [Common Follow-Up Questions](#8-common-follow-up-questions)
9. [Gotchas](#9-gotchas)
10. [Quick Reference](#10-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement        | Details                                                         |
| --- | ------------------ | --------------------------------------------------------------- |
| F1  | Multiple elevators | N elevators serving M floors                                    |
| F2  | Request types      | External (hall button up/down), Internal (floor button in car)  |
| F3  | Scheduling         | Efficiently assign requests to elevators                        |
| F4  | Direction handling | Elevator continues in one direction, picks up en-route requests |
| F5  | Door control       | Open/close doors, handle door obstruction                       |
| F6  | Priority requests  | Emergency, VIP, maintenance override                            |
| F7  | Display            | Show current floor and direction on each elevator               |

### Non-Functional Requirements

| #   | Requirement                       |
| --- | --------------------------------- |
| NF1 | Minimize average wait time        |
| NF2 | Minimize average travel time      |
| NF3 | Handle concurrent requests safely |
| NF4 | Extensible scheduling algorithm   |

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
      <svg viewBox="0 0 960 988" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-lld-elevator-system-0-0-title 05-lld-elevator-system-0-0-desc">
        <title id="05-lld-elevator-system-0-0-title">Class Diagram</title>
        <desc id="05-lld-elevator-system-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across Direction, ElevatorState, RequestType, Request and 6 related components.</desc>
        <defs>
          <pattern id="05-lld-elevator-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-lld-elevator-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-lld-elevator-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-lld-elevator-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-lld-elevator-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="05-lld-elevator-system-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="05-lld-elevator-system-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-lld-elevator-system-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 220,312 V 324 Q 220,332 228,332 H 820 Q 828,332 828,340 V 552 Q 828,560 820,560 H 671 Q 663,560 663,568 V 756" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-lld-elevator-system-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 452,312 V 340 Q 452,348 460,348 H 836 Q 844,348 844,356 V 568 Q 844,576 836,576 H 717 Q 709,576 709,584 V 756" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-lld-elevator-system-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 684,312 V 356 Q 684,364 692,364 H 822 a 6,6 0 0,1 12,0 H 852 Q 860,364 860,372 V 584 Q 860,592 852,592 H 764 Q 756,592 756,600 V 756" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-lld-elevator-system-0-0-uml-tri)"/>
        <path class="dd-line-muted" d="M 456,540 V 600 Q 456,608 448,608 H 436 Q 428,608 428,616 V 684" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-lld-elevator-system-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 501,540 V 616 Q 501,624 509,624 H 608 Q 616,624 616,632 V 756" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-lld-elevator-system-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 411,540 V 632 Q 411,640 403,640 H 204 Q 196,640 196,648 V 724" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#05-lld-elevator-system-0-0-arrow-open)"/>
        <rect class="dd-mask" x="124" y="64" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="124" y="64" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="124" y1="108" x2="316" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="220" y="79" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="220" y="97" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Direction</text>
        <text class="dd-txt-ink" x="136" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UP</text>
        <text class="dd-txt-ink" x="136" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DOWN</text>
        <text class="dd-txt-ink" x="136" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">IDLE</text>
        <rect class="dd-mask" x="356" y="48" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="48" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="92" x2="548" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="452" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="452" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ElevatorState</text>
        <text class="dd-txt-ink" x="368" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">IDLE</text>
        <text class="dd-txt-ink" x="368" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MOVING_UP</text>
        <text class="dd-txt-ink" x="368" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MOVING_DOWN</text>
        <text class="dd-txt-ink" x="368" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DOOR_OPEN</text>
        <text class="dd-txt-ink" x="368" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MAINTENANCE</text>
        <rect class="dd-mask" x="588" y="64" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="588" y="64" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="588" y1="108" x2="780" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="684" y="79" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="684" y="97" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RequestType</text>
        <text class="dd-txt-ink" x="600" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">EXTERNAL</text>
        <text class="dd-txt-ink" x="600" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INTERNAL</text>
        <text class="dd-txt-ink" x="600" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">EMERGENCY</text>
        <rect class="dd-mask" x="100" y="724" width="192" height="140" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="100" y="724" width="192" height="140" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="100" y1="760" x2="292" y2="760" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="196" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Request</text>
        <text class="dd-txt-ink" x="112" y="776" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int floor</text>
        <text class="dd-txt-ink" x="112" y="794" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Direction direction</text>
        <text class="dd-txt-ink" x="112" y="812" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+RequestType request_type</text>
        <text class="dd-txt-ink" x="112" y="830" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+float timestamp</text>
        <text class="dd-txt-ink" x="112" y="848" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int priority</text>
        <rect class="dd-mask" x="332" y="684" width="192" height="220" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="332" y="684" width="192" height="220" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="332" y1="720" x2="524" y2="720" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="428" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Elevator</text>
        <text class="dd-txt-ink" x="344" y="736" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int id</text>
        <text class="dd-txt-ink" x="344" y="754" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int current_floor</text>
        <text class="dd-txt-ink" x="344" y="772" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+ElevatorState state</text>
        <text class="dd-txt-ink" x="344" y="790" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Direction direction</text>
        <text class="dd-txt-ink" x="344" y="808" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Set&lt;int&gt; request_queue</text>
        <line class="dd-rule" x1="332" y1="818" x2="524" y2="818" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="344" y="834" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+move()</text>
        <text class="dd-txt-ink" x="344" y="852" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+add_request(floor)</text>
        <text class="dd-txt-ink" x="344" y="870" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+open_door()</text>
        <text class="dd-txt-ink" x="344" y="888" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+close_door()</text>
        <rect class="dd-mask" x="564" y="756" width="244" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="564" y="756" width="244" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="564" y1="800" x2="808" y2="800" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="686" y="771" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«abstract»</text>
        <text class="dd-txt-ink" x="686" y="789" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ScheduleStrategy</text>
        <text class="dd-txt-ink" x="576" y="816" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+assign(request, elevators)* Elevator</text>
        <rect class="dd-mask" x="124" y="260" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="124" y="260" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="124" y1="296" x2="316" y2="296" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="220" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SCANStrategy</text>
        <rect class="dd-mask" x="356" y="260" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="260" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="296" x2="548" y2="296" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="452" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LOOKStrategy</text>
        <rect class="dd-mask" x="588" y="260" width="192" height="52" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="588" y="260" width="192" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="588" y1="296" x2="780" y2="296" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="684" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SSFStrategy</text>
        <rect class="dd-mask" x="356" y="408" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="408" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="444" x2="548" y2="444" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="452" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ElevatorController</text>
        <text class="dd-txt-ink" x="368" y="460" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;Elevator&gt; elevators</text>
        <text class="dd-txt-ink" x="368" y="478" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+ScheduleStrategy strategy</text>
        <line class="dd-rule" x1="356" y1="488" x2="548" y2="488" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="368" y="504" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+request(floor, direction)</text>
        <text class="dd-txt-ink" x="368" y="522" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+step()</text>
        <line class="dd-rule" x1="40" y1="936" x2="920" y2="936" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="952" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="962" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="970" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="962" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="970" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 3. State Machine

Each elevator operates as a finite state machine:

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
      <svg viewBox="0 0 960 820" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-lld-elevator-system-1-1-title 05-lld-elevator-system-1-1-desc">
        <title id="05-lld-elevator-system-1-1-title">State Machine</title>
        <desc id="05-lld-elevator-system-1-1-desc">State Machine diagram for 3. State Machine illustrating relationships across [start], IDLE, MOVING_UP, MOVING_DOWN and 2 related components.</desc>
        <defs>
          <pattern id="05-lld-elevator-system-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-lld-elevator-system-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-lld-elevator-system-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-lld-elevator-system-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-lld-elevator-system-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-lld-elevator-system-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 508,64 V 76 Q 508,84 516,84 H 523 Q 531,84 531,92 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 489,208 V 220 Q 489,228 481,228 H 434 Q 426,228 426,236 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 535,208 V 236 Q 535,244 543,244 H 610 Q 618,244 618,252 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 370,352 V 268 Q 370,260 378,260 H 420 a 6,6 0 0,1 12,0 H 446 Q 454,260 454,268 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 562,352 V 284 Q 562,276 570,276 H 612 a 6,6 0 0,1 12,0 H 638 Q 646,276 646,284 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 412,416 V 428 Q 412,436 420,436 H 519 Q 527,436 527,444 V 544" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-lld-elevator-system-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 604,416 V 444 Q 604,452 596,452 H 559 Q 551,452 551,460 V 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 457,544 V 476 Q 457,468 449,468 H 324 Q 316,468 316,460 V 300 Q 316,292 324,292 H 364 a 6,6 0 0,1 12,0 H 390 Q 398,292 398,300 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 481,544 V 492 Q 481,484 473,484 H 463 a 6,6 0 0,0 -12,0 H 308 Q 300,484 300,476 V 316 Q 300,308 308,308 H 310 a 6,6 0 0,1 12,0 H 364 a 6,6 0 0,1 12,0 H 392 a 6,6 0 0,1 12,0 H 420 a 6,6 0 0,1 12,0 H 448 a 6,6 0 0,1 12,0 H 556 a 6,6 0 0,1 12,0 H 582 Q 590,308 590,316 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 504,544 V 508 Q 504,500 496,500 H 487 a 6,6 0 0,0 -12,0 H 463 a 6,6 0 0,0 -12,0 H 292 Q 284,500 284,492 V 108 Q 284,100 292,100 H 477 Q 485,100 485,108 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 508,608 V 628 H 512 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-lld-elevator-system-1-1-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 412,416 V 428 Q 412,436 420,436 H 519 Q 527,436 527,444 V 544"/>
        <rect class="dd-mask" x="434" y="284" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="468" y="293" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQUEST UP</text>
        <rect class="dd-mask" x="626" y="292" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="666" y="301" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQUEST DOWN</text>
        <rect class="dd-mask" x="378" y="300" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="406" y="309" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONTINUE</text>
        <rect class="dd-mask" x="576" y="257" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="604" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONTINUE</text>
        <rect class="dd-mask" x="420" y="443" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="470" y="452" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ARRIVED AT TARG…</text>
        <rect class="dd-mask" x="559" y="492" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="609" y="501" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ARRIVED AT TARG…</text>
        <rect class="dd-mask" x="208" y="374" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="258" y="383" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MORE UP REQUESTS</text>
        <rect class="dd-mask" x="344" y="465" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="390" y="474" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MORE DOWN REQS</text>
        <rect class="dd-mask" x="292" y="294" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="328" y="303" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUEUE EMPTY</text>
        <rect class="dd-mask" x="520" y="644" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="653" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EMERGENCY</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="508" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: IDLE">
          <rect class="dd-mask" x="432" y="144" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="432" y="144" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="440" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="508" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDLE</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: MOVING_UP, MOVING_DOWN">
          <rect class="dd-mask" x="336" y="352" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="352" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="358" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="362" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="412" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MOVING_UP</text>
          <rect class="dd-mask" x="528" y="352" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="352" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="358" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="554" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="604" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MOVING_DOWN</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: DOOR_OPEN">
          <rect class="dd-mask" x="432" y="544" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="432" y="544" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="440" y="550" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="458" y="559" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="508" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DOOR_OPEN</text>
          <text class="dd-wm-accent" x="576" y="602" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: MAINTENANCE">
          <rect class="dd-mask" x="432" y="672" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="432" y="672" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="440" y="678" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="687" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="508" y="715" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MAINTENANCE</text>
        </g>
        <line class="dd-rule" x1="40" y1="768" x2="920" y2="768" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="784" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="796" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="804" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="796" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="804" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

| From        | Event                      | To                  | Action                 |
| ----------- | -------------------------- | ------------------- | ---------------------- |
| IDLE        | Request UP                 | MOVING_UP           | Start moving up        |
| IDLE        | Request DOWN               | MOVING_DOWN         | Start moving down      |
| IDLE        | Request same floor         | DOOR_OPEN           | Open doors immediately |
| MOVING_UP   | Arrived at requested floor | DOOR_OPEN           | Stop, open doors       |
| MOVING_UP   | More requests above        | MOVING_UP           | Continue up            |
| MOVING_UP   | No more requests above     | IDLE or MOVING_DOWN | Reverse or idle        |
| MOVING_DOWN | Arrived at requested floor | DOOR_OPEN           | Stop, open doors       |
| DOOR_OPEN   | Timer expired              | IDLE / MOVING\_\*   | Close doors, continue  |
| Any         | Emergency                  | MAINTENANCE         | Stop immediately       |

---

## 4. Scheduling Algorithms

### SCAN (Elevator Algorithm)

The elevator moves in one direction, serving all requests, then reverses. Like a disk head.

```
Floor 10: ....
Floor  9: ....
Floor  8: [REQ] ................. <-- served on way up
Floor  7: ....
Floor  6: ....       ELEVATOR ---> moving UP
Floor  5: [REQ] ................. <-- served on way up
Floor  4: ....
Floor  3: [REQ] ................. <-- served on way DOWN (after reversal)
Floor  2: ....
Floor  1: [REQ] ................. <-- served on way DOWN
```

### LOOK

Like SCAN, but the elevator only goes as far as the farthest request in the current direction
(does not travel to the end of the shaft unnecessarily).

### Shortest Seek First (SSF)

Always go to the nearest requested floor. Simple but can cause starvation for distant floors.

---

## 5. Core Implementation

### Enums and Data Classes

```python
from enum import Enum
from dataclasses import dataclass, field
from abc import ABC, abstractmethod
import time
import heapq
import threading


class Direction(Enum):
    UP = 1
    DOWN = -1
    IDLE = 0


class ElevatorState(Enum):
    IDLE = "idle"
    MOVING_UP = "moving_up"
    MOVING_DOWN = "moving_down"
    DOOR_OPEN = "door_open"
    MAINTENANCE = "maintenance"


class RequestType(Enum):
    EXTERNAL = "external"   # Hall button
    INTERNAL = "internal"   # Inside elevator
    EMERGENCY = "emergency"


class Priority(Enum):
    NORMAL = 0
    VIP = 1
    EMERGENCY = 2


@dataclass(frozen=True)
class Request:
    floor: int
    direction: Direction
    request_type: RequestType
    priority: Priority = Priority.NORMAL
    timestamp: float = field(default_factory=time.time)

    def __lt__(self, other: "Request") -> bool:
        """Higher priority first, then earlier timestamp."""
        if self.priority != other.priority:
            return self.priority.value > other.priority.value
        return self.timestamp < other.timestamp
```

### Elevator Class

```python
class Elevator:
    def __init__(self, elevator_id: int, min_floor: int = 1, max_floor: int = 10):
        self._id = elevator_id
        self._min_floor = min_floor
        self._max_floor = max_floor
        self._current_floor = 1
        self._state = ElevatorState.IDLE
        self._direction = Direction.IDLE
        self._destinations: set[int] = set()
        self._lock = threading.Lock()

    @property
    def id(self) -> int:
        return self._id

    @property
    def current_floor(self) -> int:
        return self._current_floor

    @property
    def state(self) -> ElevatorState:
        return self._state

    @property
    def direction(self) -> Direction:
        return self._direction

    @property
    def destination_count(self) -> int:
        return len(self._destinations)

    def is_idle(self) -> bool:
        return self._state == ElevatorState.IDLE

    def is_moving_towards(self, floor: int) -> bool:
        """Check if elevator is moving towards the given floor."""
        if self._direction == Direction.UP:
            return floor >= self._current_floor
        if self._direction == Direction.DOWN:
            return floor <= self._current_floor
        return True  # IDLE can go either way

    def add_destination(self, floor: int) -> None:
        with self._lock:
            if floor < self._min_floor or floor > self._max_floor:
                raise ValueError(f"Floor {floor} out of range")
            self._destinations.add(floor)
            if self._state == ElevatorState.IDLE:
                self._update_direction()

    def step(self) -> str:
        """Advance the elevator by one step. Returns a status message."""
        with self._lock:
            if self._state == ElevatorState.MAINTENANCE:
                return f"Elevator {self._id}: MAINTENANCE mode"

            if self._state == ElevatorState.DOOR_OPEN:
                self._state = ElevatorState.IDLE
                self._update_direction()
                return f"Elevator {self._id}: Doors closed at floor {self._current_floor}"

            if not self._destinations:
                self._state = ElevatorState.IDLE
                self._direction = Direction.IDLE
                return f"Elevator {self._id}: Idle at floor {self._current_floor}"

            # Move one floor in current direction
            self._current_floor += self._direction.value

            if self._current_floor in self._destinations:
                self._destinations.discard(self._current_floor)
                self._state = ElevatorState.DOOR_OPEN
                return f"Elevator {self._id}: Arrived at floor {self._current_floor}, doors open"

            self._state = (
                ElevatorState.MOVING_UP if self._direction == Direction.UP
                else ElevatorState.MOVING_DOWN
            )
            return f"Elevator {self._id}: Moving to floor {self._current_floor}"

    def _update_direction(self) -> None:
        """Determine direction based on remaining destinations."""
        if not self._destinations:
            self._direction = Direction.IDLE
            return

        above = [f for f in self._destinations if f > self._current_floor]
        below = [f for f in self._destinations if f < self._current_floor]

        if self._current_floor in self._destinations:
            self._state = ElevatorState.DOOR_OPEN
            self._destinations.discard(self._current_floor)
            return

        if self._direction == Direction.UP and above:
            return  # Keep going up
        if self._direction == Direction.DOWN and below:
            return  # Keep going down

        # Reverse or pick direction
        if above:
            self._direction = Direction.UP
            self._state = ElevatorState.MOVING_UP
        elif below:
            self._direction = Direction.DOWN
            self._state = ElevatorState.MOVING_DOWN

    def distance_to(self, floor: int) -> int:
        """Calculate effective distance considering current direction."""
        if self.is_idle():
            return abs(self._current_floor - floor)

        if self.is_moving_towards(floor):
            return abs(self._current_floor - floor)

        # Must finish current direction first, then come back
        if self._direction == Direction.UP:
            max_dest = max(self._destinations) if self._destinations else self._current_floor
            return (max_dest - self._current_floor) + (max_dest - floor)
        else:
            min_dest = min(self._destinations) if self._destinations else self._current_floor
            return (self._current_floor - min_dest) + (floor - min_dest)

    def __repr__(self) -> str:
        return (f"Elevator({self._id}, floor={self._current_floor}, "
                f"state={self._state.value}, dest={sorted(self._destinations)})")
```

---

## 6. Request Queue and Dispatcher

### Scheduling Strategies

```python
class SchedulingStrategy(ABC):
    @abstractmethod
    def select_elevator(self, request: Request,
                        elevators: list[Elevator]) -> Elevator | None:
        pass


class LOOKStrategy(SchedulingStrategy):
    """
    Prefer an elevator that is:
    1. Moving towards the requested floor in the right direction
    2. Closest to the requested floor
    3. Idle (as fallback)
    """

    def select_elevator(self, request: Request,
                        elevators: list[Elevator]) -> Elevator | None:
        available = [e for e in elevators if e.state != ElevatorState.MAINTENANCE]
        if not available:
            return None

        best = None
        best_score = float("inf")

        for elevator in available:
            score = self._calculate_score(elevator, request)
            if score < best_score:
                best_score = score
                best = elevator

        return best

    def _calculate_score(self, elevator: Elevator, request: Request) -> float:
        distance = elevator.distance_to(request.floor)

        # Bonus for idle elevators (small penalty to break ties)
        if elevator.is_idle():
            return distance + 0.5

        # Bonus for elevators moving towards the request
        if elevator.is_moving_towards(request.floor):
            # Check direction match for external requests
            if request.request_type == RequestType.EXTERNAL:
                if elevator.direction == request.direction:
                    return distance  # Best case: same direction
            return distance + 1  # Moving towards but maybe wrong direction

        # Penalty for elevators moving away
        return distance + 100


class ShortestSeekFirstStrategy(SchedulingStrategy):
    """Always assign to the nearest idle or closest elevator."""

    def select_elevator(self, request: Request,
                        elevators: list[Elevator]) -> Elevator | None:
        available = [e for e in elevators if e.state != ElevatorState.MAINTENANCE]
        if not available:
            return None

        return min(available, key=lambda e: e.distance_to(request.floor))
```

### Elevator Controller

```python
class ElevatorController:
    def __init__(self, num_elevators: int, num_floors: int,
                 strategy: SchedulingStrategy | None = None):
        self._elevators = [
            Elevator(i, min_floor=1, max_floor=num_floors)
            for i in range(num_elevators)
        ]
        self._strategy = strategy or LOOKStrategy()
        self._pending_requests: list[Request] = []
        self._lock = threading.Lock()

    @property
    def elevators(self) -> list[Elevator]:
        return list(self._elevators)

    def request(self, floor: int, direction: Direction,
                request_type: RequestType = RequestType.EXTERNAL,
                priority: Priority = Priority.NORMAL) -> str:
        """Handle a new elevator request."""
        req = Request(
            floor=floor,
            direction=direction,
            request_type=request_type,
            priority=priority,
        )

        with self._lock:
            if priority == Priority.EMERGENCY:
                return self._handle_emergency(req)

            elevator = self._strategy.select_elevator(req, self._elevators)
            if elevator is None:
                self._pending_requests.append(req)
                return "All elevators unavailable. Request queued."

            elevator.add_destination(floor)
            return f"Request assigned to Elevator {elevator.id}"

    def step(self) -> list[str]:
        """Advance all elevators by one step."""
        messages = []
        for elevator in self._elevators:
            msg = elevator.step()
            messages.append(msg)

        # Try to assign pending requests
        with self._lock:
            remaining = []
            for req in self._pending_requests:
                elevator = self._strategy.select_elevator(req, self._elevators)
                if elevator is not None:
                    elevator.add_destination(req.floor)
                else:
                    remaining.append(req)
            self._pending_requests = remaining

        return messages

    def _handle_emergency(self, request: Request) -> str:
        """Send nearest elevator to emergency floor, override normal operation."""
        available = [
            e for e in self._elevators
            if e.state != ElevatorState.MAINTENANCE
        ]
        if not available:
            return "EMERGENCY: No elevators available!"

        nearest = min(available, key=lambda e: abs(e.current_floor - request.floor))
        nearest.add_destination(request.floor)
        return f"EMERGENCY: Elevator {nearest.id} dispatched to floor {request.floor}"

    def get_status(self) -> list[str]:
        return [repr(e) for e in self._elevators]
```

### Usage Demo

```python
controller = ElevatorController(num_elevators=3, num_floors=10)

# Requests come in
controller.request(5, Direction.UP)
controller.request(3, Direction.DOWN)
controller.request(8, Direction.UP)

# Simulate time steps
for _ in range(15):
    messages = controller.step()
    for msg in messages:
        print(msg)
    print("---")
```

---

## 7. Interview Walkthrough

### Step 1: Clarify Requirements (3 min)

- "How many elevators and floors?" (Variable -- design for N elevators, M floors)
- "What scheduling algorithm?" (Start with LOOK, mention SCAN and SSF as alternatives)
- "Do we need to handle emergency stops?" (Yes, priority system)
- "Real-time simulation or just the data model?" (Data model with step-based simulation)

### Step 2: Identify Entities (5 min)

Draw the class diagram. Key insight: separate the Elevator (physical thing) from the
ElevatorController (brain that dispatches). Use Strategy pattern for scheduling.

### Step 3: Model the State Machine (5 min)

Draw the state transitions. This shows the interviewer you think about edge cases.

### Step 4: Implement Core Classes (20 min)

Elevator, Request, ElevatorController. Keep the scheduling strategy simple initially.

### Step 5: Discuss Extensions (5 min)

Emergency handling, VIP floors, weight limits, energy efficiency.

---

## 8. Common Follow-Up Questions

### "How would you handle a fire alarm?"

All elevators go to ground floor, doors open, and enter MAINTENANCE state.
Override all existing requests. This is the EMERGENCY priority path.

### "How would you optimize for energy efficiency?"

Batch requests in the same direction. Prefer elevators already in motion
(momentum) over idle ones. Park idle elevators at floors with highest
historical demand.

### "What if an elevator breaks down mid-journey?"

Transition to MAINTENANCE state. Redistribute all its pending destinations
to other elevators. Notify the controller to avoid assigning new requests.

### "How would you handle peak hours (morning rush)?"

Pre-position elevators at lobby during morning rush. Use demand prediction
based on historical data. Dedicate some elevators to express (only certain floors).

---

## 9. Gotchas

- **Direction matters for external requests.** If someone on floor 5 presses "DOWN", do not
  send an elevator that is passing floor 5 on its way UP. It would stop, open doors, and
  the passenger would get confused.

- **Starvation with SSF.** If floor 1 gets constant requests and someone is waiting at floor 10,
  they could wait forever. LOOK/SCAN algorithms prevent this.

- **Door timing.** In real systems, doors stay open for ~3 seconds. Model this as a DOOR_OPEN
  state that transitions automatically after a delay.

- **Concurrent access.** Multiple people press buttons simultaneously. The controller must
  be thread-safe. Use locks on the request queue and elevator state.

- **Same-floor request.** If someone on floor 3 requests floor 3, immediately open the doors
  instead of moving.

---

## 10. Quick Reference

```
+----------------------------+----------------------------------------+
| Component                  | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Elevator                   | Physical state: floor, direction, door |
| ElevatorController         | Dispatch: assign requests to elevators |
| SchedulingStrategy (ABC)   | Algorithm: LOOK, SCAN, SSF             |
| Request                    | Data: floor, direction, priority       |
+----------------------------+----------------------------------------+

Scheduling Algorithms:
+----------+---------------------------+----------------------------+
| Algorithm| How It Works              | Trade-off                  |
+----------+---------------------------+----------------------------+
| SCAN     | Go end-to-end, reverse    | Fair but wasteful travel   |
| LOOK     | Go to farthest request    | Efficient, fair            |
| SSF      | Always nearest floor      | Fast avg, starvation risk  |
+----------+---------------------------+----------------------------+

Patterns used:
- State Machine  -> Elevator states and transitions
- Strategy       -> SchedulingStrategy (swappable algorithm)
- Observer       -> Controller monitors elevator states (extendable)
- Command        -> Request objects encapsulate user intent
```
