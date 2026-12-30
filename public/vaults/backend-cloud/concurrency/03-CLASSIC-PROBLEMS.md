# Classic Concurrency Problems

These problems are the "fizzbuzz" of concurrency interviews. You must be able to implement
them from scratch, explain the invariants, and discuss trade-offs between different solutions.

---

## Table of Contents

1. [Dining Philosophers](#1-dining-philosophers)
2. [Sleeping Barber](#2-sleeping-barber)
3. [Cigarette Smokers](#3-cigarette-smokers)
4. [Print in Order (LeetCode 1114)](#4-print-in-order-leetcode-1114)
5. [Print FooBar Alternately (LeetCode 1115)](#5-print-foobar-alternately-leetcode-1115)
6. [Building H2O (LeetCode 1117)](#6-building-h2o-leetcode-1117)
7. [Fizz Buzz Multithreaded (LeetCode 1195)](#7-fizz-buzz-multithreaded-leetcode-1195)
8. [Common Interview Questions](#8-common-interview-questions)
9. [Gotchas](#9-gotchas)
10. [Quick Reference](#10-quick-reference)

---

## 1. Dining Philosophers

### Problem Statement

Five philosophers sit around a circular table. Each philosopher alternates between thinking
and eating. To eat, a philosopher needs BOTH the fork on their left AND the fork on their
right. There are exactly five forks, one between each pair of adjacent philosophers.

```
        [P0]
       /    \
     F4      F0
     /        \
   [P4]      [P1]
     \        /
     F3      F1
       \    /
        [P3]--F2--[P2]
```

Design a solution where no philosopher starves and no deadlock occurs.

### Naive Solution (DEADLOCK)

```python
import threading
import time


def dining_philosophers_deadlock():
    """BUG: All philosophers pick up left fork, then wait for right fork forever."""
    forks = [threading.Lock() for _ in range(5)]

    def philosopher(pid: int) -> None:
        left = forks[pid]
        right = forks[(pid + 1) % 5]
        for _ in range(3):
            # Think
            time.sleep(0.01)
            # Pick up left fork
            left.acquire()
            # Pick up right fork -- DEADLOCK if all hold left fork!
            right.acquire()
            # Eat
            time.sleep(0.01)
            right.release()
            left.release()

    threads = [threading.Thread(target=philosopher, args=(i,)) for i in range(5)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()  # May hang forever!
```

### Solution 1: Resource Ordering

Break the circular wait by having one philosopher pick up forks in reverse order.

```python
import threading
import time


def dining_philosophers_ordering():
    """FIX: Philosopher 4 picks up right fork first, breaking circular wait."""
    forks = [threading.Lock() for _ in range(5)]

    def philosopher(pid: int) -> None:
        left = forks[pid]
        right = forks[(pid + 1) % 5]

        # Always acquire lower-numbered fork first
        first = min(pid, (pid + 1) % 5)
        second = max(pid, (pid + 1) % 5)
        fork_first = forks[first]
        fork_second = forks[second]

        for _ in range(3):
            time.sleep(0.01)
            with fork_first:
                with fork_second:
                    time.sleep(0.01)  # Eat

    threads = [threading.Thread(target=philosopher, args=(i,)) for i in range(5)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
```

### Solution 2: Arbitrator (Waiter)

A waiter (semaphore) limits how many philosophers can try to eat at once. With only 4
allowed, at least one can always get both forks.

```python
import threading
import time


def dining_philosophers_arbitrator():
    """FIX: At most 4 philosophers can attempt to eat simultaneously."""
    forks = [threading.Lock() for _ in range(5)]
    waiter = threading.Semaphore(4)  # At most 4 can try

    def philosopher(pid: int) -> None:
        left = forks[pid]
        right = forks[(pid + 1) % 5]

        for _ in range(3):
            time.sleep(0.01)
            waiter.acquire()  # Ask waiter for permission
            with left:
                with right:
                    time.sleep(0.01)  # Eat
            waiter.release()  # Tell waiter we are done

    threads = [threading.Thread(target=philosopher, args=(i,)) for i in range(5)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
```

### Solution 3: Chandy-Misra

Each fork starts "dirty." A philosopher must request forks from neighbors. A neighbor
gives up a dirty fork (cleaning it first) but keeps a clean fork. This ensures fairness
and prevents starvation.

```python
import threading
import time
from enum import Enum


class ForkState(Enum):
    DIRTY = "dirty"
    CLEAN = "clean"


def dining_philosophers_chandy_misra():
    """Chandy-Misra solution: forks are dirty/clean, passed between neighbors.

    Non-eating (thinking or hungry) philosophers immediately clean and yield any
    requested dirty fork, keeping only clean forks until they finish eating.
    """

    class Fork:
        def __init__(self, owner: int):
            self.owner = owner
            self.state = ForkState.DIRTY
            self.requester: int | None = None

    cond = threading.Condition()
    active = set(range(5))
    # Fork i sits between philosopher (i - 1) % 5 and philosopher i;
    # assign initial dirty ownership to the lower-ID neighbor (acyclic DAG).
    forks = [Fork(owner=min(i, (i - 1) % 5)) for i in range(5)]

    def yield_dirty_forks(pid: int, left: Fork, right: Fork) -> None:
        """Must be called while holding cond: clean & yield any requested dirty fork."""
        changed = False
        for fork in (left, right):
            if (
                fork.owner == pid
                and fork.state == ForkState.DIRTY
                and fork.requester is not None
            ):
                fork.state = ForkState.CLEAN
                fork.owner = fork.requester
                fork.requester = None
                changed = True
        if changed:
            cond.notify_all()

    def philosopher(pid: int) -> None:
        left_idx = pid
        right_idx = (pid + 1) % 5
        left = forks[left_idx]
        right = forks[right_idx]

        try:
            for _ in range(3):
                # Think while remaining responsive to neighbor fork requests
                deadline = time.monotonic() + 0.01
                with cond:
                    while True:
                        yield_dirty_forks(pid, left, right)
                        remaining = deadline - time.monotonic()
                        if remaining <= 0:
                            break
                        cond.wait(timeout=remaining)

                # Hungry: yield dirty forks on request, request missing forks, wait until owning both
                with cond:
                    while True:
                        yield_dirty_forks(pid, left, right)
                        if left.owner == pid and right.owner == pid:
                            break
                        for fork in (left, right):
                            if fork.owner != pid and fork.requester != pid:
                                fork.requester = pid
                                cond.notify_all()
                        cond.wait()

                # Eat (exclusively owns both forks)
                time.sleep(0.01)

                # Done eating: forks become dirty; satisfy any deferred requests immediately
                with cond:
                    left.state = ForkState.DIRTY
                    right.state = ForkState.DIRTY
                    yield_dirty_forks(pid, left, right)
        finally:
            # Release owned forks cleanly on exit so active neighbors never block forever
            with cond:
                active.discard(pid)
                for idx, fork in ((left_idx, left), (right_idx, right)):
                    if fork.owner == pid:
                        fork.state = ForkState.DIRTY
                        if fork.requester is not None:
                            fork.state = ForkState.CLEAN
                            fork.owner = fork.requester
                            fork.requester = None
                        else:
                            neighbor = (pid - 1) % 5 if idx == pid else idx
                            if neighbor in active:
                                fork.owner = neighbor
                cond.notify_all()

    threads = [threading.Thread(target=philosopher, args=(i,)) for i in range(5)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
```

---

## 2. Sleeping Barber

### Problem Statement

A barber shop has one barber, one barber chair, and N waiting chairs. If there are no
customers, the barber sleeps. When a customer arrives: if all waiting chairs are full, the
customer leaves; if the barber is sleeping, the customer wakes the barber; otherwise, the
customer sits in a waiting chair.

```html preview title="Problem Statement"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Problem Statement</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Problem Statement</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-classic-problems-0-0-title 03-classic-problems-0-0-desc">
        <title id="03-classic-problems-0-0-title">Problem Statement</title>
        <desc id="03-classic-problems-0-0-desc">Architecture diagram for Problem Statement illustrating relationships across Shop Door (Customers arrive), Waiting Chairs (N = 3) [Chair 1] [Chair 2] [Chair 3], Barber Chair (Barber sleeps if 0 customers; wakes when cust</desc>
        <defs>
          <pattern id="03-classic-problems-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-classic-problems-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-classic-problems-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-classic-problems-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-classic-problems-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-classic-problems-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 188,150 H 208 V 154 H 280" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-classic-problems-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 480,139 H 492 Q 500,139 500,131 V 108 Q 500,100 508,100 H 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-classic-problems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,161 H 508 Q 516,161 516,169 V 192 Q 516,200 524,200 H 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-classic-problems-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 188,150 H 208 V 154 H 280"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Shop Door">
          <rect class="dd-mask" x="48" y="120" width="140" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="48" y="120" width="140" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="118" y="146" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shop Door</text>
          <text class="dd-txt-muted" x="118" y="164" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Customers arrive)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Waiting Chairs (N = 3)">
          <rect class="dd-mask" x="280" y="112" width="200" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="280" y="112" width="200" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="288" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="308" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="380" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waiting Chairs (N = 3)</text>
          <text class="dd-txt-muted" x="380" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Chair 1] [Chair 2] [Chair 3]</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Barber Chair, Customer leaves immediately">
          <rect class="dd-mask" x="580" y="64" width="216" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="580" y="64" width="216" height="72" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="688" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Barber Chair</text>
          <text class="dd-txt-muted" x="688" y="108" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Barber sleeps if 0 customers; ·</text>
          <text class="dd-txt-muted" x="688" y="121" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">wakes when customer arrives)</text>
          <rect class="dd-mask" x="572" y="172" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="572" y="172" width="232" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="688" y="204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer leaves immediately</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="920" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="340" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Solution

```python
import threading
import time
import random


class BarberShop:
    """Sleeping Barber problem solution using semaphores."""

    def __init__(self, num_waiting_chairs: int):
        self._num_waiting_chairs = num_waiting_chairs
        self._waiting_customers = 0
        self._lock = threading.Lock()

        # Semaphores for signaling
        self._customers_waiting = threading.Semaphore(0)  # Barber waits on this
        self._barber_ready = threading.Semaphore(0)       # Customers wait on this
        self._done_cutting = threading.Semaphore(0)       # Customer waits for cut

    def barber(self) -> None:
        """Barber thread: sleeps until customer arrives, then cuts hair."""
        while True:
            # Sleep until a customer arrives
            self._customers_waiting.acquire()  # Blocks if no customers

            # Signal that barber is ready
            self._barber_ready.release()

            # Cut hair
            time.sleep(random.uniform(0.05, 0.15))

            # Signal haircut is done
            self._done_cutting.release()

    def customer(self, customer_id: int) -> str:
        """Customer thread: either gets haircut or leaves if shop is full."""
        with self._lock:
            if self._waiting_customers >= self._num_waiting_chairs:
                return f"Customer {customer_id}: shop full, leaving"

            self._waiting_customers += 1

        # Wake up barber (or join waiting queue)
        self._customers_waiting.release()

        # Wait for barber to be ready
        self._barber_ready.acquire()

        with self._lock:
            self._waiting_customers -= 1

        # Wait for haircut to finish
        self._done_cutting.acquire()

        return f"Customer {customer_id}: got haircut"


def run_sleeping_barber():
    shop = BarberShop(num_waiting_chairs=3)

    # Start barber thread (daemon so it stops when main exits)
    barber_thread = threading.Thread(target=shop.barber, daemon=True)
    barber_thread.start()

    # Customers arrive at random intervals
    results = []
    threads = []

    for i in range(10):
        def visit(cid=i):
            result = shop.customer(cid)
            results.append(result)

        t = threading.Thread(target=visit)
        threads.append(t)
        t.start()
        time.sleep(random.uniform(0.01, 0.05))

    for t in threads:
        t.join()

    return results
```

---

## 3. Cigarette Smokers

### Problem Statement

Three smokers sit at a table. Each has an infinite supply of one ingredient: one has
tobacco, one has paper, one has matches. An agent places two random ingredients on the
table. The smoker who has the third ingredient picks them up, rolls a cigarette, and smokes.

The challenge: solve this WITHOUT the smokers knowing which ingredients are on the table
(they only know what they have).

### Solution

```python
import threading
import random
import time


class CigaretteSmokers:
    """Cigarette Smokers problem with pusher threads."""

    def __init__(self):
        self._lock = threading.Lock()

        # Agent places ingredients
        self._tobacco = threading.Semaphore(0)
        self._paper = threading.Semaphore(0)
        self._matches = threading.Semaphore(0)

        # Smoker signals
        self._tobacco_smoker = threading.Semaphore(0)
        self._paper_smoker = threading.Semaphore(0)
        self._matches_smoker = threading.Semaphore(0)

        # Pusher state
        self._has_tobacco = False
        self._has_paper = False
        self._has_matches = False

        self._agent_sem = threading.Semaphore(1)

    def agent(self, rounds: int) -> None:
        """Agent places two random ingredients on the table."""
        ingredients = [
            (self._tobacco, self._paper),      # Missing matches
            (self._tobacco, self._matches),    # Missing paper
            (self._paper, self._matches),      # Missing tobacco
        ]

        for _ in range(rounds):
            self._agent_sem.acquire()
            choice = random.choice(ingredients)
            choice[0].release()
            choice[1].release()

    def pusher_tobacco(self) -> None:
        """Intermediary: detects which smoker should go when tobacco appears."""
        while True:
            self._tobacco.acquire()
            with self._lock:
                if self._has_paper:
                    self._has_paper = False
                    self._matches_smoker.release()  # Matches smoker can go
                elif self._has_matches:
                    self._has_matches = False
                    self._paper_smoker.release()    # Paper smoker can go
                else:
                    self._has_tobacco = True

    def pusher_paper(self) -> None:
        """Intermediary for paper ingredient."""
        while True:
            self._paper.acquire()
            with self._lock:
                if self._has_tobacco:
                    self._has_tobacco = False
                    self._matches_smoker.release()
                elif self._has_matches:
                    self._has_matches = False
                    self._tobacco_smoker.release()
                else:
                    self._has_paper = True

    def pusher_matches(self) -> None:
        """Intermediary for matches ingredient."""
        while True:
            self._matches.acquire()
            with self._lock:
                if self._has_tobacco:
                    self._has_tobacco = False
                    self._paper_smoker.release()
                elif self._has_paper:
                    self._has_paper = False
                    self._tobacco_smoker.release()
                else:
                    self._has_matches = True

    def smoker(self, name: str, sem: threading.Semaphore, rounds: int) -> None:
        """Smoker waits for their signal, then smokes."""
        for _ in range(rounds):
            sem.acquire()
            time.sleep(0.01)  # Smoke
            self._agent_sem.release()  # Signal agent to place more


def run_cigarette_smokers():
    cs = CigaretteSmokers()

    threads = [
        threading.Thread(target=cs.agent, args=(9,)),
        threading.Thread(target=cs.pusher_tobacco, daemon=True),
        threading.Thread(target=cs.pusher_paper, daemon=True),
        threading.Thread(target=cs.pusher_matches, daemon=True),
        threading.Thread(target=cs.smoker, args=("Tobacco", cs._tobacco_smoker, 3)),
        threading.Thread(target=cs.smoker, args=("Paper", cs._paper_smoker, 3)),
        threading.Thread(target=cs.smoker, args=("Matches", cs._matches_smoker, 3)),
    ]

    for t in threads:
        t.start()
    for t in threads:
        if not t.daemon:
            t.join()
```

---

## 4. Print in Order (LeetCode 1114)

### Problem Statement

Three threads call `first()`, `second()`, and `third()` respectively. Ensure they always
execute in the order: first, second, third -- regardless of OS scheduling.

### Naive Approach (BUG)

```python
# BUG: No synchronization. Output order depends on OS scheduling.
class FooBroken:
    def first(self):
        print("first")

    def second(self):
        print("second")

    def third(self):
        print("third")
```

### Correct Solution: Events

```python
import threading


class PrintInOrder:
    """LeetCode 1114: Guarantee first -> second -> third execution order."""

    def __init__(self):
        self._first_done = threading.Event()
        self._second_done = threading.Event()

    def first(self, print_first) -> None:
        print_first()
        self._first_done.set()

    def second(self, print_second) -> None:
        self._first_done.wait()  # Block until first() completes
        print_second()
        self._second_done.set()

    def third(self, print_third) -> None:
        self._second_done.wait()  # Block until second() completes
        print_third()
```

### Alternative: Condition Variables

```python
import threading


class PrintInOrderCondition:
    """Alternative solution using Condition variables."""

    def __init__(self):
        self._order = 0
        self._condition = threading.Condition()

    def first(self, print_first) -> None:
        with self._condition:
            print_first()
            self._order = 1
            self._condition.notify_all()

    def second(self, print_second) -> None:
        with self._condition:
            while self._order < 1:
                self._condition.wait()
            print_second()
            self._order = 2
            self._condition.notify_all()

    def third(self, print_third) -> None:
        with self._condition:
            while self._order < 2:
                self._condition.wait()
            print_third()
```

---

## 5. Print FooBar Alternately (LeetCode 1115)

### Problem Statement

Two threads call `foo()` and `bar()` respectively. Ensure the output is always
"foobarfoobarfoobar..." for n iterations.

### Naive Approach (BUG)

```python
# BUG: No coordination. Could print "foofoobarbar" or any interleaving.
class FooBarBroken:
    def __init__(self, n):
        self.n = n

    def foo(self, print_foo):
        for _ in range(self.n):
            print_foo()  # No guarantee bar() runs between iterations

    def bar(self, print_bar):
        for _ in range(self.n):
            print_bar()
```

### Correct Solution: Events

```python
import threading


class FooBar:
    """LeetCode 1115: Alternate between foo and bar."""

    def __init__(self, n: int):
        self._n = n
        self._foo_event = threading.Event()
        self._bar_event = threading.Event()
        self._foo_event.set()  # foo goes first

    def foo(self, print_foo) -> None:
        for _ in range(self._n):
            self._foo_event.wait()  # Wait for our turn
            self._foo_event.clear()
            print_foo()
            self._bar_event.set()   # Signal bar's turn

    def bar(self, print_bar) -> None:
        for _ in range(self._n):
            self._bar_event.wait()  # Wait for our turn
            self._bar_event.clear()
            print_bar()
            self._foo_event.set()   # Signal foo's turn
```

### Alternative: Lock-Based

```python
import threading


class FooBarLock:
    """Alternative using two locks (like a two-phase toggle)."""

    def __init__(self, n: int):
        self._n = n
        self._foo_lock = threading.Lock()
        self._bar_lock = threading.Lock()
        self._bar_lock.acquire()  # bar starts locked

    def foo(self, print_foo) -> None:
        for _ in range(self._n):
            self._foo_lock.acquire()
            print_foo()
            self._bar_lock.release()

    def bar(self, print_bar) -> None:
        for _ in range(self._n):
            self._bar_lock.acquire()
            print_bar()
            self._foo_lock.release()
```

---

## 6. Building H2O (LeetCode 1117)

### Problem Statement

Multiple threads call either `hydrogen()` or `oxygen()`. A barrier must ensure that water
molecules are formed correctly: every group of 3 threads released must contain exactly
2 hydrogen threads and 1 oxygen thread.

### Naive Approach (BUG)

```python
# BUG: No grouping. Might release OOH or HHH instead of HHO.
class H2OBroken:
    def hydrogen(self, release_hydrogen):
        release_hydrogen()

    def oxygen(self, release_oxygen):
        release_oxygen()
```

### Correct Solution: Barrier + Semaphores

```python
import threading


class H2O:
    """LeetCode 1117: Group threads into water molecules (2H + 1O)."""

    def __init__(self):
        self._barrier = threading.Barrier(3)  # 3 threads per molecule
        self._hydrogen_sem = threading.Semaphore(2)  # Max 2 H per molecule
        self._oxygen_sem = threading.Semaphore(1)    # Max 1 O per molecule

    def hydrogen(self, release_hydrogen) -> None:
        self._hydrogen_sem.acquire()  # Only 2 H can proceed
        self._barrier.wait()          # Wait for 2H + 1O
        release_hydrogen()
        self._hydrogen_sem.release()  # Allow next molecule's H

    def oxygen(self, release_oxygen) -> None:
        self._oxygen_sem.acquire()    # Only 1 O can proceed
        self._barrier.wait()          # Wait for 2H + 1O
        release_oxygen()
        self._oxygen_sem.release()    # Allow next molecule's O


def test_h2o():
    """Test: given OOHHHH, output should be groups of HHO."""
    h2o = H2O()
    output = []
    output_lock = threading.Lock()

    def release_h():
        with output_lock:
            output.append("H")

    def release_o():
        with output_lock:
            output.append("O")

    threads = []
    # 4 hydrogen, 2 oxygen = 2 water molecules
    for _ in range(4):
        threads.append(threading.Thread(target=h2o.hydrogen, args=(release_h,)))
    for _ in range(2):
        threads.append(threading.Thread(target=h2o.oxygen, args=(release_o,)))

    for t in threads:
        t.start()
    for t in threads:
        t.join()

    # Output will be some permutation of HHOHHO
    # Each group of 3 has exactly 2 H and 1 O
    assert len(output) == 6
    assert output.count("H") == 4
    assert output.count("O") == 2
```

---

## 7. Fizz Buzz Multithreaded (LeetCode 1195)

### Problem Statement

Four threads print numbers 1 to n. Thread A prints "fizz" for multiples of 3 (not 15).
Thread B prints "buzz" for multiples of 5 (not 15). Thread C prints "fizzbuzz" for
multiples of 15. Thread D prints the number for all other cases.

### Correct Solution: Condition Variable

```python
import threading


class FizzBuzz:
    """LeetCode 1195: Four threads coordinate to print fizzbuzz sequence."""

    def __init__(self, n: int):
        self._n = n
        self._current = 1
        self._lock = threading.Lock()
        self._condition = threading.Condition(self._lock)

    def fizz(self, print_fizz) -> None:
        """Print 'fizz' for multiples of 3 that are not multiples of 5."""
        while True:
            with self._condition:
                while self._current <= self._n and not (
                    self._current % 3 == 0 and self._current % 5 != 0
                ):
                    self._condition.wait()

                if self._current > self._n:
                    return

                print_fizz()
                self._current += 1
                self._condition.notify_all()

    def buzz(self, print_buzz) -> None:
        """Print 'buzz' for multiples of 5 that are not multiples of 3."""
        while True:
            with self._condition:
                while self._current <= self._n and not (
                    self._current % 5 == 0 and self._current % 3 != 0
                ):
                    self._condition.wait()

                if self._current > self._n:
                    return

                print_buzz()
                self._current += 1
                self._condition.notify_all()

    def fizzbuzz(self, print_fizzbuzz) -> None:
        """Print 'fizzbuzz' for multiples of 15."""
        while True:
            with self._condition:
                while self._current <= self._n and not (
                    self._current % 15 == 0
                ):
                    self._condition.wait()

                if self._current > self._n:
                    return

                print_fizzbuzz()
                self._current += 1
                self._condition.notify_all()

    def number(self, print_number) -> None:
        """Print the number if not divisible by 3 or 5."""
        while True:
            with self._condition:
                while self._current <= self._n and (
                    self._current % 3 == 0 or self._current % 5 == 0
                ):
                    self._condition.wait()

                if self._current > self._n:
                    return

                print_number(self._current)
                self._current += 1
                self._condition.notify_all()


def test_fizzbuzz():
    """Test: FizzBuzz from 1 to 15."""
    output = []
    output_lock = threading.Lock()

    def print_fizz():
        with output_lock:
            output.append("fizz")

    def print_buzz():
        with output_lock:
            output.append("buzz")

    def print_fizzbuzz():
        with output_lock:
            output.append("fizzbuzz")

    def print_number(n):
        with output_lock:
            output.append(str(n))

    fb = FizzBuzz(15)
    threads = [
        threading.Thread(target=fb.fizz, args=(print_fizz,)),
        threading.Thread(target=fb.buzz, args=(print_buzz,)),
        threading.Thread(target=fb.fizzbuzz, args=(print_fizzbuzz,)),
        threading.Thread(target=fb.number, args=(print_number,)),
    ]

    for t in threads:
        t.start()
    for t in threads:
        t.join()

    expected = [
        "1", "2", "fizz", "4", "buzz", "fizz", "7", "8",
        "fizz", "buzz", "11", "fizz", "13", "14", "fizzbuzz"
    ]
    assert output == expected
```

### Alternative: Event-Based (More Efficient)

```python
import threading


class FizzBuzzEvents:
    """Alternative using targeted events instead of notify_all."""

    def __init__(self, n: int):
        self._n = n
        self._current = 1
        self._events = {
            "fizz": threading.Event(),
            "buzz": threading.Event(),
            "fizzbuzz": threading.Event(),
            "number": threading.Event(),
        }
        self._done = threading.Event()
        # Signal the first appropriate thread
        self._signal_next()

    def _signal_next(self) -> None:
        if self._current > self._n:
            self._done.set()
            for e in self._events.values():
                e.set()  # Wake all threads so they can exit
            return

        if self._current % 15 == 0:
            self._events["fizzbuzz"].set()
        elif self._current % 3 == 0:
            self._events["fizz"].set()
        elif self._current % 5 == 0:
            self._events["buzz"].set()
        else:
            self._events["number"].set()

    def _worker(self, name: str, action) -> None:
        while True:
            self._events[name].wait()
            self._events[name].clear()
            if self._done.is_set():
                return
            action()
            self._current += 1
            self._signal_next()

    def fizz(self, print_fizz) -> None:
        self._worker("fizz", print_fizz)

    def buzz(self, print_buzz) -> None:
        self._worker("buzz", print_buzz)

    def fizzbuzz(self, print_fizzbuzz) -> None:
        self._worker("fizzbuzz", print_fizzbuzz)

    def number(self, print_number) -> None:
        self._worker("number", lambda: print_number(self._current))
```

---

## 8. Common Interview Questions

1. **Why does the naive Dining Philosophers solution deadlock?**
   All philosophers grab left fork simultaneously, then all wait for right fork. This forms
   a circular wait (Coffman condition 4).

2. **What are three different ways to solve Dining Philosophers?**
   (a) Resource ordering: always pick up lower-numbered fork first.
   (b) Arbitrator: semaphore limits to N-1 philosophers trying at once.
   (c) Chandy-Misra: dirty/clean fork passing protocol.

3. **In the Sleeping Barber, why do we need both a customer semaphore and a barber semaphore?**
   Customer semaphore wakes the barber (signals customer arrival). Barber semaphore signals
   the customer that the barber is ready. Two-way handshake prevents race conditions.

4. **How do you ensure exactly 2H + 1O grouping in the H2O problem?**
   Semaphores limit hydrogen to 2 and oxygen to 1 per barrier cycle. The barrier (parties=3)
   ensures all three arrive before any are released.

5. **Why use notify_all() instead of notify() in FizzBuzz?**
   With notify(), we might wake the wrong thread (e.g., wake fizz when it is buzz's turn).
   notify_all() wakes all threads, and the while-loop predicate ensures only the correct
   one proceeds.

6. **Can you solve Print FooBar with a single condition variable?**
   Yes. Use a boolean flag `is_foo_turn`. Both threads wait on the same condition, check
   the flag, and toggle it after printing.

---

## 9. Gotchas

- **Dining Philosophers: timeout is not a complete solution.** If all philosophers timeout
  and retry simultaneously, they can livelock (repeatedly grab and release in sync). Add
  random jitter to timeouts.

- **Barrier reuse.** Python's `threading.Barrier` automatically resets after all parties
  arrive. But if a thread crashes before reaching the barrier, all other threads hang
  forever. Use `barrier.abort()` for cleanup.

- **FizzBuzz: the exit condition.** When `current > n`, ALL threads must exit. If only the
  active thread exits, the others remain blocked on `wait()`. Always signal all threads
  when the work is done.

- **H2O: semaphore ordering.** If you release the semaphore before the barrier, the next
  molecule's threads might enter before the current molecule's threads have printed. Release
  semaphores AFTER the barrier.

- **Cigarette Smokers: the agent cannot be modified.** The classic constraint is that the
  agent code is fixed. The solution requires "pusher" intermediary threads that detect which
  pair was placed and signal the correct smoker.

- **Spurious wakeups in all condition-based solutions.** Always use `while` loops, never
  `if` checks, around `condition.wait()`.

---

## 10. Quick Reference

```
+----------------------------+-------------------+------------------------------+
| Problem                    | Key Primitive     | Core Insight                 |
+----------------------------+-------------------+------------------------------+
| Dining Philosophers        | Lock + ordering   | Break circular wait          |
|                            | OR Semaphore      | Limit concurrency to N-1     |
+----------------------------+-------------------+------------------------------+
| Sleeping Barber            | 3 Semaphores      | Two-way handshake between    |
|                            |                   | barber and customer          |
+----------------------------+-------------------+------------------------------+
| Cigarette Smokers          | Semaphores +      | Pusher threads detect which  |
|                            | intermediaries    | smoker should proceed        |
+----------------------------+-------------------+------------------------------+
| Print in Order (1114)      | Event or          | Sequential gating: each step |
|                            | Condition         | enables the next             |
+----------------------------+-------------------+------------------------------+
| FooBar Alternately (1115)  | 2 Events or       | Ping-pong toggle between     |
|                            | 2 Locks           | two threads                  |
+----------------------------+-------------------+------------------------------+
| Building H2O (1117)        | Barrier +         | Semaphores limit ratio,      |
|                            | Semaphores        | barrier enforces grouping    |
+----------------------------+-------------------+------------------------------+
| FizzBuzz MT (1195)         | Condition with    | notify_all + while-loop      |
|                            | predicate         | ensures correct thread acts  |
+----------------------------+-------------------+------------------------------+

Solution Strategy Checklist:
  1. Identify what must be mutually exclusive
  2. Identify ordering constraints (A before B)
  3. Identify grouping constraints (2H + 1O)
  4. Choose primitive: Event (signal), Condition (state), Barrier (sync), Semaphore (limit)
  5. Verify: no deadlock, no starvation, no race condition
  6. Test with adversarial scheduling (all threads arrive simultaneously)
```
