# Concurrency & Multithreading Interview Preparation

A comprehensive, deep-dive guide to concurrency and multithreading for software engineering
interviews. All primary code examples are in Python, with Go comparisons where concurrency
patterns diverge significantly between the two languages.

---

## Why Concurrency Is Critical for 2026 Interviews

Concurrency has moved from a "nice to know" topic to a **core requirement** at every level:

1. **Multi-core is the default.** Every production server has dozens of cores. Interviewers
   expect you to write code that actually uses them.
2. **Async-first architectures.** Modern web frameworks (FastAPI, Go net/http, Node.js) are
   built around async I/O. You will be asked how they work internally.
3. **Distributed systems are concurrent systems.** Every system design question involves
   concurrent access to shared resources (databases, caches, queues).
4. **AI/ML workloads.** GPU scheduling, data pipeline parallelism, and model serving all
   require deep concurrency understanding.
5. **LeetCode added concurrency problems.** Problems like "Print in Order" and "Fizz Buzz
   Multithreaded" appear in real interviews at FAANG companies.

Concurrency shows up in **every** interview stage:

| Stage            | How Concurrency Appears                     |
| ---------------- | ------------------------------------------- |
| Coding           | Thread-safe data structures, LeetCode conc. |
| System Design    | Race conditions, distributed locks, queues  |
| Low-Level Design | Thread-safe singletons, concurrent caches   |
| Behavioral       | "Tell me about a concurrency bug you fixed" |

---

## Table of Contents

| #   | File                                                                    | Topics                                                                                                                | Difficulty   |
| --- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------ |
| 01  | [Fundamentals](./01-FUNDAMENTALS.md)                                    | Process vs thread vs coroutine, concurrency vs parallelism, Amdahl's law, memory models, OS scheduling                | Beginner     |
| 02  | [Synchronization Primitives](./02-SYNCHRONIZATION-PRIMITIVES.md)        | Mutex, RLock, Semaphore, Condition, Barrier, Event, ReadWriteLock, spinlock vs mutex, optimistic vs pessimistic       | Intermediate |
| 03  | [Classic Problems](./03-CLASSIC-PROBLEMS.md)                            | Dining Philosophers, Sleeping Barber, Cigarette Smokers, H2O, LeetCode concurrency problems                           | Intermediate |
| 04  | [Deadlock, Livelock & Starvation](./04-DEADLOCK-LIVELOCK-STARVATION.md) | Coffman conditions, detection algorithms, prevention strategies, Banker's algorithm, priority inversion               | Intermediate |
| 05  | [Thread-Safe Data Structures](./05-THREAD-SAFE-DATA-STRUCTURES.md)      | Blocking queue, concurrent hashmap, atomic counter, thread-safe singleton, CAS, lock-free stack, concurrent LRU cache | Advanced     |
| 06  | [Async Programming Deep Dive](./06-ASYNC-PROGRAMMING.md)                | Event loop internals, structured concurrency, TaskGroup, error handling, backpressure, async pipelines                | Advanced     |
| 07  | [Go Concurrency Model](./07-GO-CONCURRENCY.md)                          | Goroutines, channels, select, sync package, fan-in/fan-out, context, race detector                                    | Advanced     |
| 08  | [Distributed Concurrency](./08-DISTRIBUTED-CONCURRENCY.md)              | Distributed locks, optimistic/pessimistic concurrency, 2PC, sagas, CRDTs, leader election                             | Advanced     |
| 09  | [Interview Questions](./09-INTERVIEW-QUESTIONS.md)                      | 30 curated questions (Easy/Medium/Hard) with key points, follow-ups, code skeletons                                   | All Levels   |

---

## Prerequisite

This guide assumes you have read the introductory concurrency material in
[Low-Level Design: Concurrency Patterns](../../interviews/low-level-design/10-CONCURRENCY-PATTERNS.md),
which covers basic threading, asyncio, producer-consumer, reader-writer locks, and the GIL.
The files here go significantly deeper and broader.

---

## Recommended Study Order

### If you have 1 week

- **Day 1:** [01-FUNDAMENTALS.md](./01-FUNDAMENTALS.md) — build the mental model
- **Day 2:** [02-SYNCHRONIZATION-PRIMITIVES.md](./02-SYNCHRONIZATION-PRIMITIVES.md) — know every primitive cold
- **Day 3:** [03-CLASSIC-PROBLEMS.md](./03-CLASSIC-PROBLEMS.md) — practice implementation
- **Day 4:** [04-DEADLOCK-LIVELOCK-STARVATION.md](./04-DEADLOCK-LIVELOCK-STARVATION.md) — understand failure modes
- **Day 5:** [05-THREAD-SAFE-DATA-STRUCTURES.md](./05-THREAD-SAFE-DATA-STRUCTURES.md) — design-level questions
- **Day 6:** [06-ASYNC-PROGRAMMING.md](./06-ASYNC-PROGRAMMING.md) + [07-GO-CONCURRENCY.md](./07-GO-CONCURRENCY.md) — modern patterns
- **Day 7:** [08-DISTRIBUTED-CONCURRENCY.md](./08-DISTRIBUTED-CONCURRENCY.md) + [09-INTERVIEW-QUESTIONS.md](./09-INTERVIEW-QUESTIONS.md) — system design bridge + practice

### If you have 3 days

- **Day 1:** [01-FUNDAMENTALS.md](./01-FUNDAMENTALS.md) + [02-SYNCHRONIZATION-PRIMITIVES.md](./02-SYNCHRONIZATION-PRIMITIVES.md)
- **Day 2:** [03-CLASSIC-PROBLEMS.md](./03-CLASSIC-PROBLEMS.md) + [04-DEADLOCK-LIVELOCK-STARVATION.md](./04-DEADLOCK-LIVELOCK-STARVATION.md)
- **Day 3:** [09-INTERVIEW-QUESTIONS.md](./09-INTERVIEW-QUESTIONS.md) (with references back to other files)

### If you have 1 day

- **Morning:** [01-FUNDAMENTALS.md](./01-FUNDAMENTALS.md) (Quick Reference only) + [02-SYNCHRONIZATION-PRIMITIVES.md](./02-SYNCHRONIZATION-PRIMITIVES.md) (Quick Reference only)
- **Afternoon:** [04-DEADLOCK-LIVELOCK-STARVATION.md](./04-DEADLOCK-LIVELOCK-STARVATION.md) (Coffman conditions + prevention strategies) + [09-INTERVIEW-QUESTIONS.md](./09-INTERVIEW-QUESTIONS.md) (all 30 questions)

---

## How to Use These Files

1. **Read the conceptual explanation first.** Understand _why_ before memorizing _how_.
2. **Type out the code examples.** Do not copy-paste. Typing builds muscle memory.
3. **Draw the ASCII diagrams yourself.** Redraw the thread interaction diagrams on paper.
4. **Solve each problem before reading the solution.** Cover the solution with your hand.
5. **Focus on the Gotchas sections.** These are the mistakes interviewers look for.
6. **Use the Quick Reference tables for last-minute review.** Print them if needed.

---

## Key Differences from the LLD Concurrency File

The existing [low-level-design/10-CONCURRENCY-PATTERNS.md](../../interviews/low-level-design/10-CONCURRENCY-PATTERNS.md) provides a solid introduction.
These files extend it in the following ways:

| LLD File (Intro)               | This Guide (Deep Dive)                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------------------------- |
| Basic Lock, RLock, Semaphore   | ALL primitives + Barrier, Event, spinlock, CAS, optimistic locking                             |
| One producer-consumer example  | 10 classic problems with multiple solution approaches each                                     |
| Deadlock briefly mentioned     | Full Coffman conditions, detect, prevent, avoid + livelock + starvation + priority inversion   |
| Basic asyncio examples         | Event loop internals, structured concurrency, backpressure, exception groups, async pipelines  |
| Go-style via Python queues     | Full Go concurrency: goroutines, channels, select, context, sync                               |
| No distributed concurrency     | Distributed locks, 2PC, sagas, CRDTs, leader election                                          |
| No thread-safe data structures | 7 data structures with multiple locking strategies                                             |

---

## Quick Reference: Concurrency Decision Tree

```html preview title="Quick Reference: Concurrency Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Quick Reference: Concurrency Decision Tree</title>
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
      max-width: 1440px;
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
    svg { display: block; width: 100%; min-width: 1440px; }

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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Quick Reference: Concurrency Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1440 1004" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Quick Reference: Concurrency Decision Tree</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for Quick Reference: Concurrency Decision Tree illustrating relationships across What type of work are you doing?, CPU-Bound Computation, I/O-Bound (Network, Disk, DB), Shared Mutable State and 14 re</desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 587,104 V 116 Q 587,124 579,124 H 310 Q 302,124 302,132 V 216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 628,104 V 132 Q 628,140 620,140 H 552 Q 544,140 544,148 V 216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 668,104 V 148 Q 668,156 676,156 H 774 Q 782,156 782,164 V 216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 709,104 V 164 Q 709,172 717,172 H 776 a 6,6 0 0,1 12,0 H 992 Q 1000,172 1000,180 V 216" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 262,272 V 284 Q 262,292 254,292 H 184 Q 176,292 176,300 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 306,272 V 300 Q 306,308 314,308 H 410 Q 418,308 418,316 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 350,272 V 316 Q 350,324 358,324 H 412 a 6,6 0 0,1 12,0 H 642 Q 650,324 650,332 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 497,272 V 332 Q 497,340 505,340 H 644 a 6,6 0 0,1 12,0 H 886 Q 894,340 894,348 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 548,272 V 348 Q 548,356 556,356 H 644 a 6,6 0 0,1 12,0 H 888 a 6,6 0 0,1 12,0 H 1126 Q 1134,356 1134,364 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 599,272 V 364 Q 599,372 607,372 H 644 a 6,6 0 0,1 12,0 H 888 a 6,6 0 0,1 12,0 H 1128 a 6,6 0 0,1 12,0 H 1244 Q 1252,372 1252,380 V 596 Q 1252,604 1244,604 H 224 Q 216,604 216,612 V 712" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 754,272 V 380 Q 754,388 762,388 H 888 a 6,6 0 0,1 12,0 H 1128 a 6,6 0 0,1 12,0 H 1260 Q 1268,388 1268,396 V 612 Q 1268,620 1260,620 H 450 Q 442,620 442,628 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 810,272 V 396 Q 810,404 818,404 H 888 a 6,6 0 0,1 12,0 H 1128 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1276 Q 1284,404 1284,412 V 628 Q 1284,636 1276,636 H 690 Q 682,636 682,644 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 949,272 V 412 Q 949,420 957,420 H 1128 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1262 a 6,6 0 0,1 12,0 H 1292 Q 1300,420 1300,428 V 644 Q 1300,652 1292,652 H 896 Q 888,652 888,660 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 977,272 V 428 Q 977,436 985,436 H 1128 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1262 a 6,6 0 0,1 12,0 H 1278 a 6,6 0 0,1 12,0 H 1308 Q 1316,436 1316,444 V 660 Q 1316,668 1308,668 H 1092 Q 1084,668 1084,676 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1004,272 V 444 Q 1004,452 1012,452 H 1128 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1262 a 6,6 0 0,1 12,0 H 1278 a 6,6 0 0,1 12,0 H 1294 a 6,6 0 0,1 12,0 H 1324 Q 1332,452 1332,460 V 780 Q 1332,788 1324,788 H 476 Q 468,788 468,796 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1031,272 V 460 Q 1031,468 1039,468 H 1128 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1262 a 6,6 0 0,1 12,0 H 1278 a 6,6 0 0,1 12,0 H 1294 a 6,6 0 0,1 12,0 H 1310 a 6,6 0 0,1 12,0 H 1340 Q 1348,468 1348,476 V 796 Q 1348,804 1340,804 H 652 Q 644,804 644,812 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1059,272 V 476 Q 1059,484 1067,484 H 1128 a 6,6 0 0,1 12,0 H 1246 a 6,6 0 0,1 12,0 H 1262 a 6,6 0 0,1 12,0 H 1278 a 6,6 0 0,1 12,0 H 1294 a 6,6 0 0,1 12,0 H 1310 a 6,6 0 0,1 12,0 H 1326 a 6,6 0 0,1 12,0 H 1356 Q 1364,484 1364,492 V 812 Q 1364,820 1356,820 H 836 Q 828,820 828,828 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 709,104 V 164 Q 709,172 717,172 H 776 a 6,6 0 0,1 12,0 H 992 Q 1000,172 1000,180 V 216"/>
        <rect class="dd-mask" x="184" y="404" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="234" y="413" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PYTHON (DEFAULT…</text>
        <rect class="dd-mask" x="426" y="412" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="438" y="421" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GO</text>
        <rect class="dd-mask" x="460" y="305" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="500" y="314" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SHARED STATE</text>
        <rect class="dd-mask" x="646" y="321" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="696" y="330" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MANY CONNS (&gt;10…</text>
        <rect class="dd-mask" x="791" y="337" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="841" y="346" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FEW CONNS (&lt;100)</text>
        <rect class="dd-mask" x="684" y="611" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="734" y="620" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MIXED ASYNC + S…</text>
        <rect class="dd-mask" x="809" y="601" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="855" y="610" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SINGLE MACHINE</text>
        <rect class="dd-mask" x="933" y="617" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="983" y="626" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MULTIPLE MACHIN…</text>
        <rect class="dd-mask" x="1052" y="633" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1094" y="642" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SIMPLE SIGNAL</text>
        <rect class="dd-mask" x="1096" y="417" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1146" y="426" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WAIT FOR PREDIC…</text>
        <rect class="dd-mask" x="850" y="795" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="900" y="804" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LIMIT CONCURREN…</text>
        <rect class="dd-mask" x="968" y="785" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="996" y="794" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PIPELINE</text>
        <rect class="dd-mask" x="1046" y="801" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1096" y="810" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PHASE RENDEZVOUS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: What type of work are you doing?">
          <rect class="dd-mask" x="540" y="48" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="48" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="648" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">What type of work are you</text>
          <text class="dd-txt-ink" x="648" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">doing?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CPU-Bound Computation, I/O-Bound (Network, Disk, DB), Shared Mutable St">
          <rect class="dd-mask" x="208" y="216" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="208" y="216" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="302" y="248" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CPU-Bound Computation</text>
          <rect class="dd-mask" x="436" y="216" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="436" y="216" width="216" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="544" y="241" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">I/O-Bound (Network, Disk,</text>
          <text class="dd-txt-ink" x="544" y="256" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DB)</text>
          <rect class="dd-mask" x="692" y="216" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="692" y="216" width="180" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="782" y="248" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Mutable State</text>
          <rect class="dd-mask" x="912" y="216" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="912" y="216" width="176" height="56" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="1000" y="248" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Coordination</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: multiprocessing (or Python 3.13t/3.14t free-threaded), goroutines (true">
          <rect class="dd-mask" x="64" y="528" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="528" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="176" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">multiprocessing (or Python</text>
          <text class="dd-txt-ink" x="176" y="568" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3.13t/3.14t free-threaded)</text>
          <rect class="dd-mask" x="328" y="528" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="528" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="418" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">goroutines (true</text>
          <text class="dd-txt-ink" x="418" y="568" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">parallelism, no GIL)</text>
          <rect class="dd-mask" x="548" y="528" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="548" y="528" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="650" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">multiprocessing.Value /</text>
          <text class="dd-txt-ink" x="650" y="568" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Array / Manager</text>
          <rect class="dd-mask" x="792" y="528" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="792" y="528" width="204" height="56" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="894" y="560" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">asyncio / Go goroutines</text>
          <rect class="dd-mask" x="1036" y="528" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1036" y="528" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1134" y="560" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">threading / goroutines</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: asyncio.to_thread / run_in_executor, Locks, atomic ops, thread-safe str">
          <rect class="dd-mask" x="128" y="712" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="128" y="712" width="176" height="56" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="216" y="737" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">asyncio.to_thread /</text>
          <text class="dd-txt-ink" x="216" y="752" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">run_in_executor</text>
          <rect class="dd-mask" x="344" y="712" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="712" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="442" y="737" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Locks, atomic ops,</text>
          <text class="dd-txt-ink" x="442" y="752" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">thread-safe structures</text>
          <rect class="dd-mask" x="580" y="712" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="580" y="712" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="682" y="737" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Distributed locks, CAS,</text>
          <text class="dd-txt-ink" x="682" y="752" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">event sourcing</text>
          <rect class="dd-mask" x="824" y="712" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="824" y="712" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="892" y="744" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event</text>
          <rect class="dd-mask" x="1000" y="712" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1000" y="712" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1084" y="744" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Condition variable</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Semaphore, Queue / Channel, Barrier">
          <rect class="dd-mask" x="400" y="864" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="864" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="468" y="896" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Semaphore</text>
          <rect class="dd-mask" x="576" y="864" width="144" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="864" width="144" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="648" y="896" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Queue / Channel</text>
          <rect class="dd-mask" x="760" y="864" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="760" y="864" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="828" y="896" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Barrier</text>
        </g>
        <line class="dd-rule" x1="40" y1="952" x2="1400" y2="952" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="968" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="980" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="980" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="980" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="385" y="980" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="405" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

> **Python GIL Note (3.13t / 3.14t):** Standard CPython builds still enable the GIL by default, so `multiprocessing` remains the default choice for CPU-bound Python workloads. However, PEP 703 free-threaded builds (`python3.13t` experimental, `python3.14t` officially supported via PEP 779) disable the GIL and allow true multi-core `threading` parallelism—making explicit synchronization around shared Python state even more critical.

---

## Notation Used in This Guide

- `# WRONG:` and `# BUG:` mark code with intentional bugs for learning
- `# CORRECT:` and `# FIX:` mark the corrected version
- `[Thread-1]`, `[Thread-2]` label which thread executes each line
- `-->` shows causation or data flow
- `||| ` marks lines that execute in parallel
- Time flows left-to-right in ASCII timing diagrams
