# Design a Task Scheduler

A task scheduler is a system that manages the execution of jobs based on schedules, priorities,
and dependencies. This problem tests your knowledge of priority queues, directed acyclic graphs
(DAGs), threading, and retry logic. It appears frequently in interviews for backend and
infrastructure roles.

---

## Table of Contents

1. [Requirements](#1-requirements)
2. [Class Diagram](#2-class-diagram)
3. [Core Implementation](#3-core-implementation)
4. [Cron-Like Scheduling](#4-cron-like-scheduling)
5. [Task Dependencies (DAG)](#5-task-dependencies-dag)
6. [Retry Logic and Dead Letter Queue](#6-retry-logic-and-dead-letter-queue)
7. [Threaded Executor](#7-threaded-executor)
8. [Interview Walkthrough](#8-interview-walkthrough)
9. [Common Follow-Up Questions](#9-common-follow-up-questions)
10. [Gotchas](#10-gotchas)
11. [Quick Reference](#11-quick-reference)

---

## 1. Requirements

### Functional Requirements

| #   | Requirement         | Details                                               |
| --- | ------------------- | ----------------------------------------------------- |
| F1  | Submit tasks        | Submit a callable with priority and schedule          |
| F2  | Priority execution  | Higher priority tasks execute first                   |
| F3  | Scheduled execution | Run tasks at specific times or intervals              |
| F4  | Task dependencies   | Task B runs only after Task A completes               |
| F5  | Retry on failure    | Configurable retry count with backoff                 |
| F6  | Dead letter queue   | Failed tasks (after retries) go to DLQ for inspection |
| F7  | Cancel tasks        | Cancel pending or scheduled tasks                     |

### Non-Functional Requirements

| #   | Requirement                                |
| --- | ------------------------------------------ |
| NF1 | Thread-safe execution                      |
| NF2 | Concurrent task execution (thread pool)    |
| NF3 | No task executed before its scheduled time |
| NF4 | Dependencies respected (topological order) |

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
      <svg viewBox="0 0 960 816" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-lld-task-scheduler-0-0-title 06-lld-task-scheduler-0-0-desc">
        <title id="06-lld-task-scheduler-0-0-title">Class Diagram</title>
        <desc id="06-lld-task-scheduler-0-0-desc">UML Class diagram for 2. Class Diagram illustrating relationships across TaskStatus, TaskPriority, RetryPolicy, CronSchedule and 3 related components.</desc>
        <defs>
          <pattern id="06-lld-task-scheduler-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-lld-task-scheduler-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-lld-task-scheduler-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-lld-task-scheduler-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-lld-task-scheduler-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="06-lld-task-scheduler-0-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="06-lld-task-scheduler-0-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-lld-task-scheduler-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 319,488 V 500 Q 319,508 311,508 H 256 Q 248,508 248,516 V 584" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#06-lld-task-scheduler-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 364,488 V 516 Q 364,524 372,524 H 472 Q 480,524 480,532 V 592" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#06-lld-task-scheduler-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 409,488 V 532 Q 409,540 417,540 H 474 a 6,6 0 0,1 12,0 H 704 Q 712,540 712,548 V 608" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#06-lld-task-scheduler-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 569,252 V 264 Q 569,272 561,272 H 402 Q 394,272 394,280 V 348" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#06-lld-task-scheduler-0-0-uml-dia)"/>
        <path class="dd-line-muted" d="M 631,252 V 280 Q 631,288 623,288 H 604 Q 596,288 596,296 V 372" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#06-lld-task-scheduler-0-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 358,224 V 296 Q 358,304 350,304 H 342 Q 334,304 334,312 V 348" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#06-lld-task-scheduler-0-0-arrow-open)"/>
        <rect class="dd-mask" x="152" y="584" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="152" y="584" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="152" y1="628" x2="344" y2="628" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="248" y="599" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="248" y="617" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TaskStatus</text>
        <text class="dd-txt-ink" x="164" y="644" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">PENDING</text>
        <text class="dd-txt-ink" x="164" y="662" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SCHEDULED</text>
        <text class="dd-txt-ink" x="164" y="680" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">RUNNING</text>
        <text class="dd-txt-ink" x="164" y="698" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">COMPLETED</text>
        <text class="dd-txt-ink" x="164" y="716" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FAILED</text>
        <rect class="dd-mask" x="384" y="592" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="592" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="636" x2="576" y2="636" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="480" y="607" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«enumeration»</text>
        <text class="dd-txt-ink" x="480" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TaskPriority</text>
        <text class="dd-txt-ink" x="396" y="652" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">LOW</text>
        <text class="dd-txt-ink" x="396" y="670" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MEDIUM</text>
        <text class="dd-txt-ink" x="396" y="688" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">HIGH</text>
        <text class="dd-txt-ink" x="396" y="706" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">CRITICAL</text>
        <rect class="dd-mask" x="616" y="608" width="192" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="616" y="608" width="192" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="616" y1="644" x2="808" y2="644" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="712" y="631" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RetryPolicy</text>
        <text class="dd-txt-ink" x="628" y="660" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+int max_retries</text>
        <text class="dd-txt-ink" x="628" y="678" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+float backoff_base</text>
        <text class="dd-txt-ink" x="628" y="696" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+float backoff_max</text>
        <rect class="dd-mask" x="500" y="372" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="500" y="372" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="500" y1="408" x2="692" y2="408" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="596" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CronSchedule</text>
        <text class="dd-txt-ink" x="512" y="424" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str expression</text>
        <line class="dd-rule" x1="500" y1="434" x2="692" y2="434" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="512" y="450" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+next_run_time() datetime</text>
        <rect class="dd-mask" x="268" y="348" width="192" height="140" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="268" y="348" width="192" height="140" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="268" y1="384" x2="460" y2="384" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="364" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Task</text>
        <text class="dd-txt-ink" x="280" y="400" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str id</text>
        <text class="dd-txt-ink" x="280" y="418" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+str name</text>
        <text class="dd-txt-ink" x="280" y="436" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Callable callable</text>
        <text class="dd-txt-ink" x="280" y="454" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+TaskPriority priority</text>
        <text class="dd-txt-ink" x="280" y="472" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+TaskStatus status</text>
        <rect class="dd-mask" x="256" y="76" width="204" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="256" y="76" width="204" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="256" y1="112" x2="460" y2="112" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="358" y="99" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DAGExecutor</text>
        <text class="dd-txt-ink" x="268" y="128" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict graph</text>
        <text class="dd-txt-ink" x="268" y="146" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Dict in_degree</text>
        <line class="dd-rule" x1="256" y1="156" x2="460" y2="156" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="268" y="172" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+add_dependency(task, dep)</text>
        <text class="dd-txt-ink" x="268" y="190" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+topological_sort() List&lt;Task&gt;</text>
        <text class="dd-txt-ink" x="268" y="208" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+execute()</text>
        <rect class="dd-mask" x="500" y="48" width="200" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="500" y="48" width="200" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="500" y1="84" x2="700" y2="84" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-ink" x="600" y="71" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TaskScheduler</text>
        <text class="dd-txt-ink" x="512" y="100" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List task_queue</text>
        <text class="dd-txt-ink" x="512" y="118" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+ThreadPoolExecutor workers</text>
        <text class="dd-txt-ink" x="512" y="136" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+List&lt;Task&gt; dead_letter_queue</text>
        <line class="dd-rule" x1="500" y1="146" x2="700" y2="146" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="512" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+submit(task)</text>
        <text class="dd-txt-ink" x="512" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+schedule(task, cron)</text>
        <text class="dd-txt-ink" x="512" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+cancel(task_id)</text>
        <text class="dd-txt-ink" x="512" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+start()</text>
        <text class="dd-txt-ink" x="512" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+shutdown()</text>
        <line class="dd-rule" x1="40" y1="764" x2="920" y2="764" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="780" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="790" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="798" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="790" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="798" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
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
from typing import Callable, Any
import uuid
import time


class TaskStatus(Enum):
    PENDING = "pending"
    SCHEDULED = "scheduled"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"
    DEAD_LETTERED = "dead_lettered"


class TaskPriority(Enum):
    LOW = 0
    MEDIUM = 1
    HIGH = 2
    CRITICAL = 3


@dataclass
class RetryPolicy:
    max_retries: int = 3
    backoff_base: float = 1.0    # seconds
    backoff_max: float = 60.0    # max backoff cap

    def get_delay(self, attempt: int) -> float:
        """Exponential backoff: base * 2^attempt, capped at max."""
        delay = self.backoff_base * (2 ** attempt)
        return min(delay, self.backoff_max)
```

### Task Class

```python
@dataclass
class Task:
    name: str
    func: Callable[[], Any]
    priority: TaskPriority = TaskPriority.MEDIUM
    retry_policy: RetryPolicy = field(default_factory=RetryPolicy)
    scheduled_at: float | None = None  # Unix timestamp, None = immediate
    dependencies: list[str] = field(default_factory=list)  # Task IDs
    task_id: str = field(default_factory=lambda: str(uuid.uuid4())[:8])
    status: TaskStatus = TaskStatus.PENDING
    result: Any = None
    error: str | None = None
    attempt: int = 0
    created_at: float = field(default_factory=time.time)

    def __lt__(self, other: "Task") -> bool:
        """Priority queue ordering: higher priority first, then earlier scheduled."""
        if self.priority != other.priority:
            return self.priority.value > other.priority.value
        scheduled_self = self.scheduled_at or 0
        scheduled_other = other.scheduled_at or 0
        return scheduled_self < scheduled_other

    def is_ready(self) -> bool:
        """Check if the task is ready to execute (scheduled time passed)."""
        if self.scheduled_at is None:
            return True
        return time.time() >= self.scheduled_at
```

---

## 4. Cron-Like Scheduling

A simplified cron expression parser for recurring tasks.

```python
from datetime import datetime, timedelta


class CronSchedule:
    """
    Simplified cron: supports interval-based scheduling.
    Real cron parsing is complex; this covers the interview case.
    """

    def __init__(self, interval_seconds: int | None = None,
                 run_at_hour: int | None = None,
                 run_at_minute: int | None = None):
        self._interval = interval_seconds
        self._run_at_hour = run_at_hour
        self._run_at_minute = run_at_minute
        self._last_run: float | None = None

    def next_run_time(self) -> float:
        """Calculate the next run time as a unix timestamp."""
        now = time.time()

        if self._interval is not None:
            if self._last_run is None:
                return now
            return self._last_run + self._interval

        # Daily at specific time
        if self._run_at_hour is not None:
            today = datetime.now().replace(
                hour=self._run_at_hour,
                minute=self._run_at_minute or 0,
                second=0,
                microsecond=0,
            )
            if today.timestamp() <= now:
                today += timedelta(days=1)
            return today.timestamp()

        return now

    def mark_executed(self) -> None:
        self._last_run = time.time()


# Usage examples:
# Every 5 minutes
every_5min = CronSchedule(interval_seconds=300)

# Daily at 2:30 AM
daily_2_30am = CronSchedule(run_at_hour=2, run_at_minute=30)
```

---

## 5. Task Dependencies (DAG)

When tasks have dependencies, they form a Directed Acyclic Graph. We use topological sort
to determine execution order.

```python
from collections import defaultdict, deque


class DAGExecutor:
    """Manages task dependencies using topological sort."""

    def __init__(self):
        self._graph: dict[str, list[str]] = defaultdict(list)  # task -> dependents
        self._in_degree: dict[str, int] = defaultdict(int)
        self._tasks: dict[str, Task] = {}

    def add_task(self, task: Task) -> None:
        self._tasks[task.task_id] = task
        if task.task_id not in self._in_degree:
            self._in_degree[task.task_id] = 0

        for dep_id in task.dependencies:
            self._graph[dep_id].append(task.task_id)
            self._in_degree[task.task_id] += 1

    def get_ready_tasks(self, completed_ids: set[str]) -> list[Task]:
        """Return tasks whose dependencies are all completed."""
        ready = []
        for task_id, task in self._tasks.items():
            if task.status != TaskStatus.PENDING:
                continue
            deps_met = all(dep in completed_ids for dep in task.dependencies)
            if deps_met:
                ready.append(task)
        return ready

    def topological_sort(self) -> list[str]:
        """Return task IDs in valid execution order. Raises if cycle detected."""
        in_degree = dict(self._in_degree)
        queue = deque([tid for tid, deg in in_degree.items() if deg == 0])
        order = []

        while queue:
            task_id = queue.popleft()
            order.append(task_id)
            for dependent in self._graph[task_id]:
                in_degree[dependent] -= 1
                if in_degree[dependent] == 0:
                    queue.append(dependent)

        if len(order) != len(self._tasks):
            raise ValueError("Circular dependency detected!")

        return order

    def has_cycle(self) -> bool:
        try:
            self.topological_sort()
            return False
        except ValueError:
            return True
```

### DAG Visualization

```html preview title="DAG Visualization"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DAG Visualization</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>DAG Visualization</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-lld-task-scheduler-1-1-title 06-lld-task-scheduler-1-1-desc">
        <title id="06-lld-task-scheduler-1-1-title">DAG Visualization</title>
        <desc id="06-lld-task-scheduler-1-1-desc">Architecture diagram for DAG Visualization illustrating relationships across Task A (no deps), Task B (no deps), Task C (depends on A, B), Task D (depends on C).</desc>
        <defs>
          <pattern id="06-lld-task-scheduler-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-lld-task-scheduler-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-lld-task-scheduler-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-lld-task-scheduler-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-lld-task-scheduler-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-lld-task-scheduler-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 384,116 V 128 Q 384,136 392,136 H 449 Q 457,136 457,144 V 196" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-lld-task-scheduler-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 576,116 V 144 Q 576,152 568,152 H 511 Q 503,152 503,160 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-lld-task-scheduler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 480,264 V 284 H 484 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-lld-task-scheduler-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 384,116 V 128 Q 384,136 392,136 H 449 Q 457,136 457,144 V 196"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Task A, Task B">
          <rect class="dd-mask" x="308" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="48" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Task A</text>
          <text class="dd-txt-muted" x="384" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(no deps)</text>
          <rect class="dd-mask" x="500" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="48" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Task B</text>
          <text class="dd-txt-muted" x="576" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(no deps)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Task C">
          <rect class="dd-mask" x="404" y="196" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="196" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="211" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="233" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Task C</text>
          <text class="dd-txt-muted" x="480" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(depends on A, B)</text>
          <text class="dd-wm-accent" x="548" y="258" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Task D">
          <rect class="dd-mask" x="404" y="328" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="328" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="334" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Task D</text>
          <text class="dd-txt-muted" x="480" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(depends on C)</text>
        </g>
        <line class="dd-rule" x1="40" y1="428" x2="920" y2="428" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="444" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="456" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="456" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

```python
# Building the DAG
dag = DAGExecutor()

task_a = Task("Fetch Data", lambda: "data_a", task_id="A")
task_b = Task("Fetch Config", lambda: "config_b", task_id="B")
task_c = Task("Process", lambda: "processed", dependencies=["A", "B"], task_id="C")
task_d = Task("Upload", lambda: "uploaded", dependencies=["C"], task_id="D")

dag.add_task(task_a)
dag.add_task(task_b)
dag.add_task(task_c)
dag.add_task(task_d)

order = dag.topological_sort()  # ["A", "B", "C", "D"] or ["B", "A", "C", "D"]
```

---

## 6. Retry Logic and Dead Letter Queue

```python
class DeadLetterQueue:
    """Stores tasks that failed after all retries for manual inspection."""

    def __init__(self):
        self._queue: list[Task] = []

    def add(self, task: Task) -> None:
        self._queue = [*self._queue, task]

    def get_all(self) -> list[Task]:
        return list(self._queue)

    def retry(self, task_id: str) -> Task | None:
        """Pull a task out of DLQ for manual retry."""
        for i, task in enumerate(self._queue):
            if task.task_id == task_id:
                self._queue = [*self._queue[:i], *self._queue[i + 1:]]
                task.status = TaskStatus.PENDING
                task.attempt = 0
                task.error = None
                return task
        return None

    def __len__(self) -> int:
        return len(self._queue)


class TaskRunner:
    """Executes a single task with retry logic."""

    def __init__(self, dlq: DeadLetterQueue):
        self._dlq = dlq

    def run(self, task: Task) -> Task:
        """Execute a task, retrying on failure according to its retry policy."""
        while task.attempt <= task.retry_policy.max_retries:
            task.status = TaskStatus.RUNNING
            try:
                task.result = task.func()
                task.status = TaskStatus.COMPLETED
                return task
            except Exception as e:
                task.attempt += 1
                task.error = str(e)

                if task.attempt > task.retry_policy.max_retries:
                    task.status = TaskStatus.DEAD_LETTERED
                    self._dlq.add(task)
                    return task

                # Wait before retry (exponential backoff)
                delay = task.retry_policy.get_delay(task.attempt - 1)
                time.sleep(delay)

        return task
```

---

## 7. Threaded Executor

Putting it all together with a thread pool for concurrent execution.

```python
import heapq
import threading
from concurrent.futures import ThreadPoolExecutor, Future


class TaskScheduler:
    def __init__(self, max_workers: int = 4):
        self._task_queue: list[Task] = []  # Min-heap (priority queue)
        self._tasks: dict[str, Task] = {}
        self._dlq = DeadLetterQueue()
        self._runner = TaskRunner(self._dlq)
        self._pool = ThreadPoolExecutor(max_workers=max_workers)
        self._lock = threading.Lock()
        self._running = False
        self._scheduler_thread: threading.Thread | None = None
        self._recurring: dict[str, CronSchedule] = {}

    def submit(self, task: Task) -> str:
        """Submit a task for execution."""
        with self._lock:
            self._tasks[task.task_id] = task
            heapq.heappush(self._task_queue, task)
        return task.task_id

    def schedule(self, task: Task, cron: CronSchedule) -> str:
        """Schedule a recurring task."""
        task.scheduled_at = cron.next_run_time()
        with self._lock:
            self._recurring[task.task_id] = cron
            self._tasks[task.task_id] = task
            heapq.heappush(self._task_queue, task)
        return task.task_id

    def cancel(self, task_id: str) -> bool:
        """Cancel a pending task."""
        with self._lock:
            if task_id in self._tasks:
                task = self._tasks[task_id]
                if task.status == TaskStatus.PENDING:
                    task.status = TaskStatus.CANCELLED
                    self._recurring.pop(task_id, None)
                    return True
            return False

    def start(self) -> None:
        """Start the scheduler loop in a background thread."""
        self._running = True
        self._scheduler_thread = threading.Thread(target=self._run_loop, daemon=True)
        self._scheduler_thread.start()

    def shutdown(self, wait: bool = True) -> None:
        """Stop the scheduler and wait for running tasks."""
        self._running = False
        if self._scheduler_thread:
            self._scheduler_thread.join(timeout=5)
        self._pool.shutdown(wait=wait)

    def get_task_status(self, task_id: str) -> TaskStatus | None:
        with self._lock:
            task = self._tasks.get(task_id)
            return task.status if task else None

    def get_dlq(self) -> list[Task]:
        return self._dlq.get_all()

    def _run_loop(self) -> None:
        """Main scheduler loop: poll queue and dispatch ready tasks."""
        while self._running:
            with self._lock:
                ready_tasks = self._get_ready_tasks()

            for task in ready_tasks:
                self._pool.submit(self._execute_task, task)

            time.sleep(0.1)  # Polling interval

    def _get_ready_tasks(self) -> list[Task]:
        """Extract tasks that are ready to run from the priority queue."""
        ready = []
        temp = []

        while self._task_queue:
            task = heapq.heappop(self._task_queue)

            if task.status == TaskStatus.CANCELLED:
                continue

            if task.is_ready() and task.status == TaskStatus.PENDING:
                ready.append(task)
            else:
                temp.append(task)

        for task in temp:
            heapq.heappush(self._task_queue, task)

        return ready

    def _execute_task(self, task: Task) -> None:
        """Execute a task and handle recurring rescheduling."""
        result_task = self._runner.run(task)
        if result_task.status != TaskStatus.COMPLETED:
            return

        # Reschedule recurring tasks atomically under lock
        with self._lock:
            cron = self._recurring.pop(result_task.task_id, None)
            if cron is not None:
                cron.mark_executed()
                new_task = Task(
                    name=result_task.name,
                    func=result_task.func,
                    priority=result_task.priority,
                    retry_policy=result_task.retry_policy,
                    scheduled_at=cron.next_run_time(),
                    task_id=result_task.task_id + "-next",
                )
                self._recurring[new_task.task_id] = cron
                self._tasks[new_task.task_id] = new_task
                heapq.heappush(self._task_queue, new_task)
```

### Usage Demo

```python
scheduler = TaskScheduler(max_workers=4)

# One-time task
task1 = Task("Send Email", lambda: print("Email sent!"), priority=TaskPriority.HIGH)
scheduler.submit(task1)

# Scheduled task (run in 5 seconds)
task2 = Task("Generate Report", lambda: print("Report generated!"),
             scheduled_at=time.time() + 5)
scheduler.submit(task2)

# Recurring task (every 60 seconds)
task3 = Task("Health Check", lambda: print("System healthy!"))
scheduler.schedule(task3, CronSchedule(interval_seconds=60))

# Task with retry
flaky_task = Task(
    "Call External API",
    lambda: (_ for _ in ()).throw(ConnectionError("Timeout")),
    retry_policy=RetryPolicy(max_retries=3, backoff_base=1.0),
)
scheduler.submit(flaky_task)

scheduler.start()
time.sleep(10)
scheduler.shutdown()

# Check DLQ
for dead_task in scheduler.get_dlq():
    print(f"DLQ: {dead_task.name} - {dead_task.error}")
```

---

## 8. Interview Walkthrough

### Step 1: Clarify (3 min)

- "What types of tasks?" (Any callable -- Python functions)
- "How are priorities handled?" (Priority queue -- higher priority first)
- "Do tasks have dependencies?" (Yes, DAG-based execution order)
- "What happens on failure?" (Retry with backoff, then dead letter queue)

### Step 2: Core Design (5 min)

Identify three key components:

1. **Task** -- the unit of work with metadata
2. **TaskScheduler** -- priority queue + thread pool
3. **DAGExecutor** -- dependency resolution

### Step 3: Implement (20-25 min)

Start with Task dataclass, then the priority queue-based scheduler, then add retry logic.

### Step 4: Extend (5 min)

Discuss: distributed scheduler (multiple workers across machines), task persistence
(store in database), monitoring dashboards.

---

## 9. Common Follow-Up Questions

### "How would you make this distributed?"

Use a shared task queue (Redis, RabbitMQ). Workers poll from the queue. Use distributed
locks for deduplication. Store task state in a database (PostgreSQL).

### "How would you handle task timeout?"

Add a `timeout` field to Task. Use `concurrent.futures.Future.result(timeout=N)`.
If it times out, cancel the future and mark the task for retry.

### "How would you persist tasks across restarts?"

Serialize tasks to a database before execution. On startup, reload pending and scheduled
tasks. Use a `task_runs` table to track execution history.

### "What about idempotency?"

Tasks should be designed to be safely re-executed. Use unique execution IDs and check
"has this already been done?" before running. Critical for retry scenarios.

---

## 10. Gotchas

- **Priority inversion:** A CRITICAL task waiting for a LOW task in the DAG. The LOW task
  should inherit the higher priority. Mention this edge case.

- **Heap reordering:** Python's `heapq` does not support re-prioritizing an existing item.
  If you need to change priority, mark the old entry as cancelled and insert a new one.

- **Thread safety in the queue:** Multiple threads calling `submit()` and `_get_ready_tasks()`
  simultaneously can corrupt the heap. Always use a lock.

- **Starvation:** Low-priority tasks never run if high-priority tasks keep arriving. Add an
  aging mechanism: increase priority over time for tasks waiting too long.

- **Cron drift:** If a task takes longer than its interval, the next run should be scheduled
  from the _intended_ time, not from completion time. Otherwise, intervals slowly drift.

---

## 11. Quick Reference

```
+----------------------------+----------------------------------------+
| Component                  | Key Responsibility                     |
+----------------------------+----------------------------------------+
| Task                       | Unit of work + metadata (priority, etc)|
| TaskScheduler              | Priority queue + thread pool dispatch   |
| CronSchedule               | Recurring schedule calculation          |
| DAGExecutor                | Dependency resolution via topo sort     |
| TaskRunner                 | Execute with retry + exponential backoff|
| DeadLetterQueue            | Store permanently failed tasks          |
+----------------------------+----------------------------------------+

Data Structures:
- Priority Queue (min-heap) -> O(log n) insert, O(log n) extract-min
- DAG (adjacency list)      -> O(V + E) topological sort
- Thread Pool               -> Bounded concurrency

Retry Strategy:
  Attempt 1: immediate
  Attempt 2: wait 1s   (backoff_base * 2^0)
  Attempt 3: wait 2s   (backoff_base * 2^1)
  Attempt 4: wait 4s   (backoff_base * 2^2)
  ... capped at backoff_max
  After max_retries: -> Dead Letter Queue
```
