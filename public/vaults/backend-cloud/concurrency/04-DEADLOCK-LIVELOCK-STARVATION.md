# Deadlock, Livelock & Starvation

These are the three failure modes of concurrent programs. Interviewers expect you to define
each precisely, demonstrate with code, and propose solutions. This file goes far beyond the
basics covered in the LLD concurrency file.

---

## Table of Contents

1. [Coffman Conditions for Deadlock](#1-coffman-conditions-for-deadlock)
2. [Deadlock Detection](#2-deadlock-detection)
3. [Deadlock Prevention Strategies](#3-deadlock-prevention-strategies)
4. [Deadlock Avoidance: Banker's Algorithm](#4-deadlock-avoidance-bankers-algorithm)
5. [Livelock](#5-livelock)
6. [Starvation and Fairness](#6-starvation-and-fairness)
7. [Priority Inversion](#7-priority-inversion)
8. [Real-World Deadlock Examples](#8-real-world-deadlock-examples)
9. [Common Interview Questions](#9-common-interview-questions)
10. [Gotchas](#10-gotchas)
11. [Quick Reference](#11-quick-reference)

---

## 1. Coffman Conditions for Deadlock

Deadlock occurs if and only if ALL four of the following conditions hold simultaneously.
Breaking ANY one condition prevents deadlock.

```html preview title="Coffman Conditions for Deadlock"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Coffman Conditions for Deadlock</title>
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
      max-width: 1232px;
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
    svg { width: 100%; min-width: 1232px; display: block; }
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Coffman Conditions for Deadlock</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1232 244" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-deadlock-livelock-starvation-0-0-title 04-deadlock-livelock-starvation-0-0-desc">
        <title id="04-deadlock-livelock-starvation-0-0-title">Coffman Conditions for Deadlock</title>
        <desc id="04-deadlock-livelock-starvation-0-0-desc">Architecture diagram for 1. Coffman Conditions for Deadlock illustrating relationships across 1. Mutual Exclusion Resource held in non-sharable mode, 2. Hold and Wait Thread holds one resource while waiting for another, </desc>
        <defs>
          <pattern id="04-deadlock-livelock-starvation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-deadlock-livelock-starvation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-deadlock-livelock-starvation-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1088" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">COFFMAN CONDITIONS (A…</text>
          <rect class="dd-mask" x="88" y="84" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="84" width="228" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="99" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="202" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Mutual Exclusion</text>
          <text class="dd-txt-muted" x="202" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Resource held in non-sharable mode</text>
          <text class="dd-wm-accent" x="308" y="146" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="368" y="76" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="76" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="474" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Hold and Wait</text>
          <text class="dd-txt-muted" x="474" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Thread holds one resource while</text>
          <text class="dd-txt-muted" x="474" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">waiting for another</text>
          <rect class="dd-mask" x="632" y="76" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="632" y="76" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="640" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="654" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="746" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. No Preemption</text>
          <text class="dd-txt-muted" x="746" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Resources cannot be forcibly taken</text>
          <text class="dd-txt-muted" x="746" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">away</text>
          <rect class="dd-mask" x="912" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="912" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="920" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="934" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1028" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Circular Wait</text>
          <text class="dd-txt-muted" x="1028" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">T1 waits for R1 (held by T2) -&gt; T2</text>
          <text class="dd-txt-muted" x="1028" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">waits for R2 (held by T3) -&gt; T3 wait…</text>
        <line class="dd-rule" x1="40" y1="192" x2="1192" y2="192" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="208" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="220" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="228" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="220" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="228" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

### Demonstrating Each Condition

```python
import threading
import time


def deadlock_demonstration():
    """All 4 Coffman conditions present = DEADLOCK."""

    lock_a = threading.Lock()
    lock_b = threading.Lock()

    def thread_1():
        lock_a.acquire()       # Condition 1: Mutual exclusion (lock is exclusive)
        time.sleep(0.1)        # Condition 2: Hold lock_a, wait for lock_b
        lock_b.acquire()       # Condition 3: Cannot preempt lock_b from thread_2
        lock_b.release()       # Condition 4: T1->lock_b->T2->lock_a->T1 (circular)
        lock_a.release()

    def thread_2():
        lock_b.acquire()
        time.sleep(0.1)
        lock_a.acquire()       # Deadlock: T2 holds lock_b, waits for lock_a
        lock_a.release()
        lock_b.release()

    t1 = threading.Thread(target=thread_1)
    t2 = threading.Thread(target=thread_2)
    t1.start()
    t2.start()
    # t1.join() and t2.join() will hang forever
```

---

## 2. Deadlock Detection

### Wait-For Graph

Build a directed graph where an edge from T_i to T_j means "thread i is waiting for a
resource held by thread j." Deadlock exists if and only if there is a cycle in this graph.

```html preview title="Wait-For Graph"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wait-For Graph</title>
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
    <h1>Wait-For Graph</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 436" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-deadlock-livelock-starvation-1-1-title 04-deadlock-livelock-starvation-1-1-desc">
        <title id="04-deadlock-livelock-starvation-1-1-title">Wait-For Graph</title>
        <desc id="04-deadlock-livelock-starvation-1-1-desc">Architecture diagram for Wait-For Graph illustrating relationships across T1, T2, T3, T1 and 2 related components.</desc>
        <defs>
          <pattern id="04-deadlock-livelock-starvation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-deadlock-livelock-starvation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-deadlock-livelock-starvation-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 240,248 H 276 V 252 H 372" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-deadlock-livelock-starvation-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 524,244 H 554 Q 560,244 560,250 V 250 Q 560,256 566,256 H 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-deadlock-livelock-starvation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 240,148 H 292 V 152 H 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-deadlock-livelock-starvation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 524,144 H 568 Q 576,144 576,152 V 153 Q 576,161 584,161 H 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-deadlock-livelock-starvation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 664,139 H 600 Q 592,139 592,131 V 100 Q 592,92 584,92 H 32 Q 24,92 24,100 V 148 Q 24,156 32,156 H 88" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-deadlock-livelock-starvation-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 240,248 H 276 V 252 H 372"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: T1, T1">
          <rect class="dd-mask" x="88" y="216" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="216" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="222" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="231" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="259" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T1</text>
          <rect class="dd-mask" x="88" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T1</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: T2, T2">
          <rect class="dd-mask" x="372" y="216" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="216" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="222" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="231" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="448" y="259" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T2</text>
          <text class="dd-wm-accent" x="516" y="274" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="448" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T2</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: T3, T3">
          <rect class="dd-mask" x="664" y="224" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="664" y="224" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="672" y="230" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="686" y="239" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="740" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T3</text>
          <rect class="dd-mask" x="664" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="664" y="112" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="672" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="686" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="740" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T3</text>
        </g>
        <line class="dd-rule" x1="40" y1="384" x2="920" y2="384" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="400" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="412" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="420" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="412" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="420" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Cycle Detection Implementation

```python
from collections import defaultdict


class DeadlockDetector:
    """Detect deadlock by finding cycles in the wait-for graph.

    This is the algorithm used by database systems to detect deadlocks
    among transactions.
    """

    def __init__(self):
        # thread_id -> set of thread_ids it is waiting for
        self._wait_for: dict[str, set[str]] = defaultdict(set)

    def add_wait(self, waiter: str, holder: str) -> None:
        """Record that 'waiter' is waiting for a resource held by 'holder'."""
        self._wait_for[waiter] = {*self._wait_for[waiter], holder}

    def remove_wait(self, waiter: str, holder: str) -> None:
        """Remove a wait edge (resource was acquired or waiter gave up)."""
        if waiter in self._wait_for:
            self._wait_for[waiter] = self._wait_for[waiter] - {holder}
            if not self._wait_for[waiter]:
                del self._wait_for[waiter]

    def detect_deadlock(self) -> list[str] | None:
        """Return a deadlock cycle if one exists, or None.

        Uses DFS with coloring:
          WHITE = unvisited
          GRAY  = in current DFS path (cycle detection)
          BLACK = fully explored
        """
        white, gray, black = 0, 1, 2
        color: dict[str, int] = {}
        parent: dict[str, str | None] = {}

        # Initialize all nodes
        all_nodes: set[str] = set()
        for waiter, holders in self._wait_for.items():
            all_nodes.add(waiter)
            all_nodes = all_nodes | holders
        for node in all_nodes:
            color[node] = white

        def dfs(node: str) -> list[str] | None:
            color[node] = gray

            for neighbor in self._wait_for.get(node, set()):
                if color.get(neighbor, white) == gray:
                    # Found cycle! Reconstruct it.
                    cycle = [neighbor, node]
                    current = node
                    while parent.get(current) != neighbor:
                        current = parent.get(current, "")
                        if current:
                            cycle.append(current)
                    return list(reversed(cycle))

                if color.get(neighbor, white) == white:
                    parent[neighbor] = node
                    result = dfs(neighbor)
                    if result is not None:
                        return result

            color[node] = black
            return None

        for node in all_nodes:
            if color[node] == white:
                result = dfs(node)
                if result is not None:
                    return result

        return None


def test_deadlock_detection():
    detector = DeadlockDetector()

    # No deadlock
    detector.add_wait("T1", "T2")
    detector.add_wait("T2", "T3")
    assert detector.detect_deadlock() is None

    # Add circular wait -> deadlock
    detector.add_wait("T3", "T1")
    cycle = detector.detect_deadlock()
    assert cycle is not None  # ["T1", "T2", "T3", "T1"] or similar
```

### Periodic Detection Strategy

```html preview title="Periodic Detection Strategy"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Periodic Detection Strategy</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Backend Cloud</p>
    <h1>Periodic Detection Strategy</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-deadlock-livelock-starvation-2-2-title 04-deadlock-livelock-starvation-2-2-desc">
        <title id="04-deadlock-livelock-starvation-2-2-title">Periodic Detection Strategy</title>
        <desc id="04-deadlock-livelock-starvation-2-2-desc">Steps diagram for Periodic Detection Strategy illustrating relationships across 1. Run cycle detector periodically, 2. Cycle found -&gt; Choose VICTIM thread (least work done, fewest resources, youngest), 3. Abort victim &amp; </desc>
        <defs>
          <pattern id="04-deadlock-livelock-starvation-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-deadlock-livelock-starvation-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-deadlock-livelock-starvation-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-deadlock-livelock-starvation-2-2-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Run cycle detector periodi…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Run cycle detector periodi…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Cycle found -&gt; Choose VICT…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cycle found -&gt; Choose VICT…</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(least work done, fewest resources,</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">youngest)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Abort victim &amp; rollback tr…">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Abort victim &amp; rollback tr…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Release victim&#x27;s resources">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Release victim&#x27;s resources</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Remaining threads proceed">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Remaining threads proceed</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

---

## 3. Deadlock Prevention Strategies

Each strategy breaks one of the four Coffman conditions.

### Strategy 1: Break Mutual Exclusion

Use lock-free data structures or read-only shared data. Not always possible (some resources
are inherently exclusive, like a printer or file write lock).

### Strategy 2: Break Hold and Wait

Require threads to request ALL resources at once, atomically. If any resource is unavailable,
release all and retry.

```python
import threading
import time
import random


class AllOrNothingLock:
    """Break Hold-and-Wait: acquire all locks or none."""

    def __init__(self):
        self._meta_lock = threading.Lock()

    def acquire_all(
        self, locks: list[threading.Lock], timeout: float = 1.0
    ) -> bool:
        """Attempt to acquire all locks atomically. Release all on failure."""
        with self._meta_lock:
            acquired: list[threading.Lock] = []
            for lock in locks:
                if lock.acquire(blocking=False):
                    acquired.append(lock)
                else:
                    # Cannot get this lock. Release everything.
                    for acq in acquired:
                        acq.release()
                    return False
            return True

    def release_all(self, locks: list[threading.Lock]) -> None:
        for lock in locks:
            lock.release()


def transfer_all_or_nothing(
    locker: AllOrNothingLock,
    accounts: list,
    locks: list[threading.Lock],
    from_idx: int,
    to_idx: int,
    amount: float,
) -> bool:
    """Transfer money using all-or-nothing lock acquisition."""
    needed_locks = [locks[from_idx], locks[to_idx]]

    for attempt in range(5):
        if locker.acquire_all(needed_locks):
            try:
                if accounts[from_idx] >= amount:
                    accounts[from_idx] -= amount
                    accounts[to_idx] += amount
                    return True
                return False
            finally:
                locker.release_all(needed_locks)
        # Back off before retry
        time.sleep(random.uniform(0.001, 0.01))

    return False
```

### Strategy 3: Break No Preemption (Try-Lock with Timeout)

If a thread cannot acquire a lock within a timeout, it releases all held locks and retries.

```python
import threading
import time
import random


def transfer_with_timeout(
    account_a: dict,
    account_b: dict,
    lock_a: threading.Lock,
    lock_b: threading.Lock,
    amount: float,
    max_retries: int = 5,
) -> bool:
    """Break No-Preemption: give up locks if we cannot get all of them."""
    for attempt in range(max_retries):
        acquired_a = lock_a.acquire(timeout=0.1)
        if not acquired_a:
            continue  # Could not get lock_a, retry

        acquired_b = lock_b.acquire(timeout=0.1)
        if not acquired_b:
            lock_a.release()  # Preempt: release lock_a
            # Random backoff to break synchronization
            time.sleep(random.uniform(0.001, 0.01 * (attempt + 1)))
            continue  # Retry both

        try:
            # Got both locks
            if account_a["balance"] >= amount:
                account_a["balance"] -= amount
                account_b["balance"] += amount
                return True
            return False
        finally:
            lock_b.release()
            lock_a.release()

    return False  # Exhausted retries
```

### Strategy 4: Break Circular Wait (Lock Ordering)

Assign a total order to all locks. Always acquire locks in ascending order. This makes
circular wait impossible.

```python
import threading


class OrderedLockManager:
    """Break Circular Wait: enforce a global lock ordering.

    Each lock is assigned a unique ID. Threads must acquire locks in
    ascending ID order. This prevents circular wait.
    """

    _next_id = 0
    _id_lock = threading.Lock()

    @classmethod
    def _get_next_id(cls) -> int:
        with cls._id_lock:
            current = cls._next_id
            cls._next_id += 1
            return current

    def __init__(self):
        self.lock = threading.Lock()
        self.lock_id = OrderedLockManager._get_next_id()

    @staticmethod
    def acquire_ordered(*locks: "OrderedLockManager") -> list["OrderedLockManager"]:
        """Acquire multiple locks in order of their IDs."""
        ordered = sorted(locks, key=lambda l: l.lock_id)
        for lock in ordered:
            lock.lock.acquire()
        return ordered

    @staticmethod
    def release_all(locks: list["OrderedLockManager"]) -> None:
        """Release locks in reverse order (good practice, not strictly required)."""
        for lock in reversed(locks):
            lock.lock.release()


def safe_transfer_ordered():
    """Deadlock-free transfer using lock ordering."""
    lock_a = OrderedLockManager()
    lock_b = OrderedLockManager()

    account_a = {"balance": 1000}
    account_b = {"balance": 500}

    # No matter which thread calls this, locks are always acquired in the same order
    ordered = OrderedLockManager.acquire_ordered(lock_a, lock_b)
    try:
        if account_a["balance"] >= 100:
            account_a["balance"] -= 100
            account_b["balance"] += 100
    finally:
        OrderedLockManager.release_all(ordered)
```

---

## 4. Deadlock Avoidance: Banker's Algorithm

The Banker's Algorithm determines whether granting a resource request leaves the system in a
**safe state** (can complete all threads without deadlock). Used in OS resource management.

### Concept

```
Safe State: There exists at least one sequence of thread completions that allows
ALL threads to finish without deadlock.

Unsafe State: No such sequence exists. Deadlock MAY occur (not guaranteed).

Banker's Algorithm: Before granting a resource request, simulate the allocation.
If the resulting state is safe, grant. If unsafe, deny (make thread wait).
```

### Implementation

```python
class BankersAlgorithm:
    """Deadlock avoidance using the Banker's Algorithm.

    Determines if granting a resource request is safe.
    """

    def __init__(self, num_threads: int, num_resources: int):
        self._num_threads = num_threads
        self._num_resources = num_resources

        # Available[j] = number of available instances of resource j
        self._available = [0] * num_resources

        # Max[i][j] = max demand of thread i for resource j
        self._max_demand = [[0] * num_resources for _ in range(num_threads)]

        # Allocation[i][j] = currently allocated to thread i of resource j
        self._allocation = [[0] * num_resources for _ in range(num_threads)]

    def set_available(self, available: list[int]) -> None:
        self._available = list(available)

    def set_max_demand(self, thread_id: int, demand: list[int]) -> None:
        self._max_demand[thread_id] = list(demand)

    def set_allocation(self, thread_id: int, alloc: list[int]) -> None:
        self._allocation[thread_id] = list(alloc)

    def _need(self, thread_id: int) -> list[int]:
        """Need[i] = Max[i] - Allocation[i]."""
        return [
            self._max_demand[thread_id][j] - self._allocation[thread_id][j]
            for j in range(self._num_resources)
        ]

    def is_safe_state(self) -> tuple[bool, list[int]]:
        """Check if current state is safe. Returns (is_safe, safe_sequence)."""
        work = list(self._available)
        finish = [False] * self._num_threads
        safe_sequence: list[int] = []

        while True:
            found = False
            for i in range(self._num_threads):
                if finish[i]:
                    continue

                need_i = self._need(i)
                # Can thread i finish with available resources?
                if all(need_i[j] <= work[j] for j in range(self._num_resources)):
                    # Thread i can finish. Release its resources.
                    work = [
                        work[j] + self._allocation[i][j]
                        for j in range(self._num_resources)
                    ]
                    finish[i] = True
                    safe_sequence.append(i)
                    found = True

            if not found:
                break

        is_safe = all(finish)
        return is_safe, safe_sequence

    def request_resources(
        self, thread_id: int, request: list[int]
    ) -> bool:
        """Try to grant a resource request. Returns True if safe to grant."""
        need = self._need(thread_id)

        # Check if request exceeds max need
        if any(request[j] > need[j] for j in range(self._num_resources)):
            return False  # Error: exceeds declared max

        # Check if request exceeds available
        if any(request[j] > self._available[j] for j in range(self._num_resources)):
            return False  # Must wait

        # Simulate granting the request
        old_available = list(self._available)
        old_allocation = list(self._allocation[thread_id])

        self._available = [
            self._available[j] - request[j]
            for j in range(self._num_resources)
        ]
        self._allocation[thread_id] = [
            self._allocation[thread_id][j] + request[j]
            for j in range(self._num_resources)
        ]

        # Check if resulting state is safe
        is_safe, _ = self.is_safe_state()

        if not is_safe:
            # Rollback
            self._available = old_available
            self._allocation[thread_id] = old_allocation
            return False

        return True


def test_bankers():
    """Example: 5 threads, 3 resource types."""
    banker = BankersAlgorithm(num_threads=5, num_resources=3)

    banker.set_available([3, 3, 2])

    # Max demand for each thread
    banker.set_max_demand(0, [7, 5, 3])
    banker.set_max_demand(1, [3, 2, 2])
    banker.set_max_demand(2, [9, 0, 2])
    banker.set_max_demand(3, [2, 2, 2])
    banker.set_max_demand(4, [4, 3, 3])

    # Current allocation
    banker.set_allocation(0, [0, 1, 0])
    banker.set_allocation(1, [2, 0, 0])
    banker.set_allocation(2, [3, 0, 2])
    banker.set_allocation(3, [2, 1, 1])
    banker.set_allocation(4, [0, 0, 2])

    is_safe, sequence = banker.is_safe_state()
    assert is_safe  # Safe sequence exists: [1, 3, 4, 0, 2]

    # Thread 1 requests [1, 0, 2]
    granted = banker.request_resources(1, [1, 0, 2])
    assert granted  # Safe to grant
```

---

## 5. Livelock

A livelock occurs when threads are not blocked but are unable to make progress because they
keep responding to each other. Unlike deadlock, the threads are actively running.

### Classic Example: Hallway Collision

```
Livelock (two people in a hallway):

Person A: steps left --> sees B on left --> steps right
Person B: steps right --> sees A on right --> steps left
Person A: steps left --> sees B on left --> steps right
Person B: steps right --> sees A on right --> steps left
... forever (both are moving but neither passes)
```

### Code Example: Polite Lock Acquisition

```python
import threading
import time
import random


def livelock_demonstration():
    """BUG: Both threads keep yielding to each other, no progress."""
    lock_a = threading.Lock()
    lock_b = threading.Lock()
    count = {"transfers": 0}

    def polite_transfer_1():
        for _ in range(100):
            while True:
                lock_a.acquire()
                if lock_b.acquire(blocking=False):
                    # Got both locks
                    count["transfers"] += 1
                    lock_b.release()
                    lock_a.release()
                    break
                else:
                    # Be "polite": release lock_a so other thread can use it
                    lock_a.release()
                    # BUG: No randomness! Both threads retry in lockstep

    def polite_transfer_2():
        for _ in range(100):
            while True:
                lock_b.acquire()
                if lock_a.acquire(blocking=False):
                    count["transfers"] += 1
                    lock_a.release()
                    lock_b.release()
                    break
                else:
                    lock_b.release()
                    # BUG: Same timing, retries are synchronized

    t1 = threading.Thread(target=polite_transfer_1)
    t2 = threading.Thread(target=polite_transfer_2)
    t1.start()
    t2.start()
    # May run for a very long time or never complete
```

### Fix: Random Backoff

```python
import threading
import time
import random


def livelock_fix():
    """FIX: Random backoff breaks the synchronized retry pattern."""
    lock_a = threading.Lock()
    lock_b = threading.Lock()
    count = {"transfers": 0}

    def transfer_with_backoff(
        first_lock: threading.Lock,
        second_lock: threading.Lock,
        num_transfers: int,
    ) -> None:
        for _ in range(num_transfers):
            while True:
                first_lock.acquire()
                if second_lock.acquire(blocking=False):
                    count["transfers"] += 1
                    second_lock.release()
                    first_lock.release()
                    break
                else:
                    first_lock.release()
                    # FIX: Random backoff desynchronizes the threads
                    time.sleep(random.uniform(0.001, 0.01))

    t1 = threading.Thread(
        target=transfer_with_backoff, args=(lock_a, lock_b, 100)
    )
    t2 = threading.Thread(
        target=transfer_with_backoff, args=(lock_b, lock_a, 100)
    )
    t1.start()
    t2.start()
    t1.join()
    t2.join()
    assert count["transfers"] == 200
```

### Exponential Backoff

```python
import random
import time


def exponential_backoff(
    attempt: int, base_delay: float = 0.001, max_delay: float = 1.0
) -> None:
    """Exponential backoff with jitter. Used in networking, databases, etc."""
    delay = min(base_delay * (2 ** attempt), max_delay)
    jitter = random.uniform(0, delay)
    time.sleep(jitter)
```

---

## 6. Starvation and Fairness

Starvation occurs when a thread is perpetually denied access to a resource because other
threads always have priority.

### Reader-Writer Starvation

```
Writer Starvation (reader-preference lock):

Reader 1: [acquire_read]---[reading]---[release_read]
Reader 2:     [acquire_read]---[reading]---[release_read]
Reader 3:         [acquire_read]---[reading]---[release_read]
Reader 4:             [acquire_read]---[reading]---[release_read]
Writer:   [acquire_write: BLOCKED forever because readers keep arriving]

If readers keep arriving before all current readers finish,
the writer NEVER gets the lock. This is starvation.
```

### Fair Lock Implementation

```python
import threading
from collections import deque


class FairLock:
    """FIFO lock that prevents starvation. Threads are served in arrival order."""

    def __init__(self):
        self._lock = threading.Lock()
        self._queue: deque[threading.Event] = deque()
        self._locked = False

    def acquire(self) -> None:
        event = threading.Event()

        with self._lock:
            if not self._locked and len(self._queue) == 0:
                self._locked = True
                return
            self._queue.append(event)

        # Wait for our turn (FIFO order)
        event.wait()

    def release(self) -> None:
        with self._lock:
            if self._queue:
                next_event = self._queue.popleft()
                next_event.set()  # Wake the next thread in line
            else:
                self._locked = False

    def __enter__(self):
        self.acquire()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.release()
```

### Fair ReadWriteLock

```python
import threading


class FairReadWriteLock:
    """Phase-fair RWLock that prevents both reader and writer starvation.

    When a writer is active or waiting, newly arriving readers join the next
    read phase instead of barging ahead. When a writer releases, it opens that
    waiting read phase before letting the next waiting writer proceed, so
    reader cohorts and writers alternate fairly.
    """

    def __init__(self):
        self._lock = threading.Lock()
        self._readers_ok = threading.Condition(self._lock)
        self._writers_ok = threading.Condition(self._lock)
        self._active_readers = 0
        self._active_writers = 0
        self._waiting_writers = 0
        self._waiting_readers = 0
        self._pending_phase_readers = 0
        self._next_read_phase = 0
        self._open_read_phase = -1

    def acquire_read(self) -> None:
        with self._lock:
            if self._active_writers == 0 and self._waiting_writers == 0:
                self._active_readers += 1
                return

            phase = self._next_read_phase
            self._waiting_readers += 1
            while self._open_read_phase < phase:
                self._readers_ok.wait()
            self._pending_phase_readers -= 1
            self._active_readers += 1

    def release_read(self) -> None:
        with self._lock:
            self._active_readers -= 1
            if (
                self._active_readers == 0
                and self._pending_phase_readers == 0
                and self._waiting_writers > 0
            ):
                self._writers_ok.notify()

    def acquire_write(self) -> None:
        with self._lock:
            self._waiting_writers += 1
            while (
                self._active_readers > 0
                or self._active_writers > 0
                or self._pending_phase_readers > 0
            ):
                self._writers_ok.wait()
            self._waiting_writers -= 1
            self._active_writers += 1

    def release_write(self) -> None:
        with self._lock:
            self._active_writers -= 1
            if self._waiting_readers > 0:
                # Alternate to waiting readers so writers cannot starve them
                self._pending_phase_readers = self._waiting_readers
                self._waiting_readers = 0
                self._open_read_phase = self._next_read_phase
                self._next_read_phase += 1
                self._readers_ok.notify_all()
            elif self._waiting_writers > 0:
                self._writers_ok.notify()
```

---

## 7. Priority Inversion

Priority inversion occurs when a high-priority thread is blocked by a low-priority thread,
but a medium-priority thread runs instead, effectively inverting the priority ordering.

### The Problem

```
Priority Inversion:

High Priority (H):   [needs Lock L]---[BLOCKED waiting for L]..........
Medium Priority (M): .............[RUNNING (does not need L)]..........
Low Priority (L):    [holds Lock L]---[PREEMPTED by M]---[WAITING]....

Timeline:
1. L acquires Lock L
2. H arrives, needs Lock L, blocks (waiting for L to release)
3. M arrives, preempts L (M > L priority)
4. M runs to completion
5. L finally runs again, releases Lock L
6. H can proceed

H is effectively running at L's priority -- INVERTED.
This caused the Mars Pathfinder reboot bug in 1997.
```

### Solution 1: Priority Inheritance

Temporarily boost the low-priority thread's priority to match the highest-priority thread
waiting for its resource.

```python
import threading
import time
from dataclasses import dataclass, field


@dataclass
class PriorityThread:
    name: str
    base_priority: int
    effective_priority: int = 0
    held_locks: list = field(default_factory=list)

    def __post_init__(self):
        self.effective_priority = self.base_priority


class PriorityInheritanceLock:
    """Lock that implements priority inheritance protocol.

    When a high-priority thread blocks on this lock, the holder's
    effective priority is boosted.
    """

    def __init__(self):
        self._lock = threading.Lock()
        self._holder: PriorityThread | None = None
        self._waiters: list[PriorityThread] = []
        self._internal = threading.Lock()

    def acquire(self, thread: PriorityThread) -> None:
        with self._internal:
            if self._holder is None:
                self._holder = thread
                thread.held_locks.append(self)
                return

            # Priority inheritance: boost holder's priority
            if thread.effective_priority > self._holder.effective_priority:
                self._holder.effective_priority = thread.effective_priority

            self._waiters.append(thread)

        # Wait for lock (simplified -- real implementation uses OS primitives)
        while True:
            with self._internal:
                if self._holder is None:
                    self._holder = thread
                    self._waiters = [w for w in self._waiters if w != thread]
                    thread.held_locks.append(self)
                    return
            time.sleep(0.001)

    def release(self, thread: PriorityThread) -> None:
        with self._internal:
            assert self._holder == thread
            self._holder = None
            thread.held_locks = [l for l in thread.held_locks if l != self]

            # Restore priority: max of base priority and priority inherited
            # from any other locks still held
            thread.effective_priority = thread.base_priority
            for held_lock in thread.held_locks:
                for waiter in held_lock._waiters:
                    if waiter.effective_priority > thread.effective_priority:
                        thread.effective_priority = waiter.effective_priority
```

### Solution 2: Priority Ceiling

Each lock is assigned a "ceiling priority" equal to the highest priority of any thread that
might use it. When a thread acquires the lock, its priority is immediately boosted to the
ceiling. This prevents priority inversion entirely.

```
Priority Ceiling Protocol:
Lock L has ceiling = max priority of all threads that use L

Thread L (low, priority=1) acquires Lock L:
  L's effective priority = ceiling(L) = 10 (highest possible)
  M (priority=5) cannot preempt L (because L runs at priority 10)
  H (priority=10) does not need to wait long

Benefit: Prevents unbounded priority inversion
Drawback: Thread runs at high priority even when no high-priority thread is waiting
```

---

## 8. Real-World Deadlock Examples

### Database Deadlock

```
Transaction T1:                    Transaction T2:
UPDATE accounts SET balance=900    UPDATE accounts SET balance=400
  WHERE id=1;                        WHERE id=2;
  -- Holds row lock on id=1          -- Holds row lock on id=2

UPDATE accounts SET balance=600    UPDATE accounts SET balance=700
  WHERE id=2;                        WHERE id=1;
  -- Waits for row lock on id=2!     -- Waits for row lock on id=1!

DEADLOCK! Database detects cycle, aborts one transaction.
```

### Distributed System Deadlock

```
Service A                          Service B
  calls B.transfer() -->             calls A.getBalance() -->
  holds connection to B              holds connection to A
  waiting for B to respond           waiting for A to respond
  DEADLOCK (circular RPC dependency)

Solution: Timeout on RPC calls + retry with backoff
```

### Python `import` Lock Deadlock

```python
# module_a.py
import module_b  # Acquires import lock, triggers module_b import

# module_b.py
import module_a  # Tries to acquire import lock -- DEADLOCK!

# Solution: restructure to avoid circular imports
# or use lazy imports (import inside function)
```

---

## 9. Common Interview Questions

1. **What are the four Coffman conditions?**
   Mutual exclusion, hold and wait, no preemption, circular wait. All four must hold for
   deadlock. Breaking any one prevents deadlock.

2. **How do you detect a deadlock?**
   Build a wait-for graph (thread -> resource -> thread edges). Run cycle detection (DFS).
   If a cycle exists, deadlock exists. Databases do this automatically.

3. **What is the difference between deadlock prevention and deadlock avoidance?**
   Prevention ensures deadlock is structurally impossible (break a Coffman condition).
   Avoidance dynamically checks each resource request (Banker's Algorithm) and denies
   unsafe requests. Prevention is simpler; avoidance allows more concurrency.

4. **How is livelock different from deadlock?**
   In deadlock, threads are blocked and do nothing. In livelock, threads are running but
   making no progress (continually reacting to each other). Fix livelock with random backoff.

5. **What is priority inversion and how do you fix it?**
   A high-priority thread is blocked by a low-priority thread while a medium-priority thread
   runs. Fix with priority inheritance (boost holder's priority) or priority ceiling protocol.

6. **How does a database handle deadlocks?**
   Periodic deadlock detection via wait-for graph. When cycle found, one transaction is
   chosen as victim and rolled back. The victim is usually the youngest or cheapest to abort.

7. **Explain the Banker's Algorithm.**
   Before granting a resource request, simulate the allocation and check if the resulting
   state is safe (all threads can complete). If safe, grant. If unsafe, deny and wait.

---

## 10. Gotchas

- **Deadlock is not the same as indefinite blocking.** A thread waiting on a lock held by
  a running thread is NOT deadlocked. Deadlock requires a CYCLE.

- **Lock ordering must be GLOBAL.** If module A orders locks (1, 2) but module B orders them
  (2, 1), you still get deadlock. The ordering must be consistent across the entire codebase.

- **Timeout does not prevent deadlock, it recovers from it.** The deadlock still occurs
  momentarily. Timeout is a detection/recovery strategy, not prevention.

- **Banker's Algorithm is impractical for most applications.** It requires knowing maximum
  resource demand in advance, which is rarely possible in general-purpose software. It is
  used in embedded systems and OS resource management.

- **Livelock is harder to detect than deadlock.** CPU usage is high (threads are running),
  no error is thrown, and progress metrics may look normal. Monitor for lack of forward
  progress, not just thread state.

- **Priority inversion can happen in user-space schedulers too.** If your async event loop
  or goroutine scheduler does not account for task priority, you can get the same problem.

---

## 11. Quick Reference

```
+--------------------+---------------------------+-------------------------------+
| Failure Mode       | Symptom                   | Fix                           |
+--------------------+---------------------------+-------------------------------+
| Deadlock           | Threads blocked, no CPU   | Lock ordering, timeout,       |
|                    | usage, no progress        | all-or-nothing, detection     |
+--------------------+---------------------------+-------------------------------+
| Livelock           | Threads running, high CPU | Random backoff, exponential   |
|                    | but no progress           | backoff with jitter           |
+--------------------+---------------------------+-------------------------------+
| Starvation         | Some threads run, others  | Fair locks (FIFO), fair       |
|                    | never get scheduled       | RWLock, bounded waiting       |
+--------------------+---------------------------+-------------------------------+
| Priority Inversion | High-priority thread      | Priority inheritance,         |
|                    | blocked by low-priority   | priority ceiling protocol     |
+--------------------+---------------------------+-------------------------------+

Coffman Conditions & How to Break Them:
+--------------------+-------------------------------+
| Condition          | Prevention Strategy           |
+--------------------+-------------------------------+
| Mutual Exclusion   | Lock-free algorithms, CAS     |
| Hold and Wait      | All-or-nothing acquisition    |
| No Preemption      | Try-lock with timeout         |
| Circular Wait      | Global lock ordering          |
+--------------------+-------------------------------+

Detection vs Prevention vs Avoidance:
+--------------------+-------------------------------------------+
| Approach           | Description                               |
+--------------------+-------------------------------------------+
| Prevention         | Structurally impossible (design-time)     |
| Avoidance          | Dynamically deny unsafe requests (runtime)|
| Detection+Recovery | Allow deadlock, detect and abort victim   |
+--------------------+-------------------------------------------+
```
