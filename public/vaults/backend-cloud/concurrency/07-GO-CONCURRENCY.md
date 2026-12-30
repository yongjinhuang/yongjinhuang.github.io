# Go Concurrency Model

Go's concurrency model is fundamentally different from Python's and is frequently asked
about in interviews, even at companies that do not use Go. The "share by communicating"
philosophy, goroutines, and channels represent a distinct approach to concurrent programming
that every senior engineer should understand.

---

## Table of Contents

1. [Goroutines](#1-goroutines)
2. [Channels](#2-channels)
3. [Select Statement](#3-select-statement)
4. [sync Package](#4-sync-package)
5. [Common Concurrency Patterns](#5-common-concurrency-patterns)
6. [Context Package](#6-context-package)
7. [Data Race Detection](#7-data-race-detection)
8. [Goroutine Leaks](#8-goroutine-leaks)
9. [Go vs Python Concurrency](#9-go-vs-python-concurrency)
10. [Complete Examples](#10-complete-examples)
11. [Common Interview Questions](#11-common-interview-questions)
12. [Gotchas](#12-gotchas)
13. [Quick Reference](#13-quick-reference)

---

## 1. Goroutines

Goroutines are Go's lightweight threads. They are multiplexed onto OS threads by Go's
runtime scheduler (M:N scheduling model).

### Key Properties

```
Goroutine vs OS Thread:
+-------------------+-------------------+-------------------+
| Property          | Goroutine         | OS Thread         |
+-------------------+-------------------+-------------------+
| Stack size        | 2 KB (growable)   | 1-8 MB (fixed)    |
| Creation cost     | ~0.3 us           | ~1000 us          |
| Context switch    | ~0.2 us           | ~5-50 us          |
| Scheduling        | Go runtime (M:N)  | OS kernel (1:1)   |
| Max practical     | 100K - 1M+        | ~10K               |
+-------------------+-------------------+-------------------+
```

### Basic Goroutine

```go
package main

import (
    "fmt"
    "sync"
    "time"
)

func worker(id int, wg *sync.WaitGroup) {
    defer wg.Done() // Signal completion when function returns
    fmt.Printf("Worker %d starting\n", id)
    time.Sleep(100 * time.Millisecond) // Simulate work
    fmt.Printf("Worker %d done\n", id)
}

func main() {
    var wg sync.WaitGroup

    for i := 0; i < 5; i++ {
        wg.Add(1)
        go worker(i, &wg) // Launch goroutine
    }

    wg.Wait() // Block until all goroutines complete
    fmt.Println("All workers done")
}
```

### GMP Scheduler Model

```html preview title="GMP Scheduler Model"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GMP Scheduler Model</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>GMP Scheduler Model</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 852" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="07-go-concurrency-0-0-title 07-go-concurrency-0-0-desc">
        <title id="07-go-concurrency-0-0-title">GMP Scheduler Model</title>
        <desc id="07-go-concurrency-0-0-desc">Architecture diagram for GMP Scheduler Model illustrating relationships across Global Run Queue: [G8, G9], P0 (Logical Processor) Local Queue: [G1, G2, G3], M0 (OS Thread), P1 (Logical Processor) Local Queue: [G4, G5, G6</desc>
        <defs>
          <pattern id="07-go-concurrency-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="07-go-concurrency-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="07-go-concurrency-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="07-go-concurrency-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="07-go-concurrency-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#07-go-concurrency-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="120" y="48" width="680" height="736" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="132" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="198" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">GO RUNTIME GMP SCHEDU…</text>
        <path class="dd-line-muted" d="M 234,584 V 612 Q 234,620 242,620 H 352 Q 360,620 360,628 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#07-go-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 482,584 V 628 Q 482,636 490,636 H 556 Q 564,636 564,644 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#07-go-concurrency-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 508,348 V 376 Q 508,384 516,384 H 700 Q 708,384 708,392 V 516" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#07-go-concurrency-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 456,144 V 172 Q 456,180 464,180 H 812 Q 820,180 820,188 V 392 Q 820,400 812,400 H 714 a 6,6 0 0,0 -12,0 H 273 Q 265,400 265,408 V 516" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#07-go-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 491,144 V 188 Q 491,196 499,196 H 828 Q 836,196 836,204 V 408 Q 836,416 828,416 H 714 a 6,6 0 0,0 -12,0 H 521 Q 513,416 513,424 V 516" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#07-go-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 421,144 V 204 Q 421,212 429,212 H 458 Q 466,212 466,220 V 280" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#07-go-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 416,348 V 424 Q 416,432 408,432 H 271 a 6,6 0 0,0 -12,0 H 211 Q 203,432 203,440 V 516" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#07-go-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 462,348 V 443 Q 462,448 457,448 H 456 Q 451,448 451,453 V 516" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#07-go-concurrency-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 508,348 V 376 Q 508,384 516,384 H 700 Q 708,384 708,392 V 516"/>
        <rect class="dd-mask" x="500" y="381" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="390" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FALLBACK PULL</text>
        <rect class="dd-mask" x="622" y="177" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="664" y="186" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FALLBACK PULL</text>
        <rect class="dd-mask" x="429" y="172" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="471" y="181" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FALLBACK PULL</text>
        <rect class="dd-mask" x="260" y="413" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="310" y="422" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WORK STEALING W…</text>
        <rect class="dd-mask" x="354" y="392" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="401" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WORK STEALING W…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Global Run Queue">
          <rect class="dd-mask" x="384" y="76" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="76" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="410" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="460" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Run Queue</text>
          <text class="dd-txt-muted" x="460" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[G8, G9]</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: P2 (Logical Processor)">
          <rect class="dd-mask" x="364" y="280" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="280" width="196" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="286" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="390" y="295" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="462" y="317" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">P2 (Logical Processor)</text>
          <text class="dd-txt-muted" x="462" y="335" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Queue: [G7]</text>
          <text class="dd-wm-accent" x="552" y="342" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: P0 (Logical Processor), P1 (Logical Processor), M2 (OS Thread)">
          <rect class="dd-mask" x="136" y="516" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="136" y="516" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="144" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="162" y="531" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="234" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">P0 (Logical Processor)</text>
          <text class="dd-txt-muted" x="234" y="571" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Queue: [G1, G2, G3]</text>
          <rect class="dd-mask" x="384" y="516" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="516" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="410" y="531" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="482" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">P1 (Logical Processor)</text>
          <text class="dd-txt-muted" x="482" y="571" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Queue: [G4, G5, G6]</text>
          <rect class="dd-mask" x="632" y="516" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="632" y="516" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="640" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="654" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="708" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M2 (OS Thread)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: M0 (OS Thread), M1 (OS Thread)">
          <rect class="dd-mask" x="284" y="704" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="704" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="292" y="710" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="719" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M0 (OS Thread)</text>
          <rect class="dd-mask" x="488" y="704" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="704" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="710" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="719" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="564" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (OS Thread)</text>
        </g>
        <line class="dd-rule" x1="40" y1="800" x2="920" y2="800" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="816" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="828" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="836" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="828" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="836" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="828" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="836" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## 2. Channels

Channels are Go's primary mechanism for communication between goroutines. They enforce
the principle: "Don't communicate by sharing memory; share memory by communicating."

### Unbuffered Channels

```go
// Unbuffered channel: sender blocks until receiver is ready (synchronous)
func unbufferedExample() {
    ch := make(chan int) // Unbuffered

    go func() {
        ch <- 42 // Blocks until someone receives
    }()

    value := <-ch // Blocks until someone sends
    fmt.Println(value) // 42
}
```

### Buffered Channels

```go
// Buffered channel: sender blocks only when buffer is full (async up to buffer size)
func bufferedExample() {
    ch := make(chan int, 3) // Buffer size 3

    ch <- 1 // Does not block (buffer has space)
    ch <- 2 // Does not block
    ch <- 3 // Does not block
    // ch <- 4 // Would block! Buffer is full.

    fmt.Println(<-ch) // 1
    fmt.Println(<-ch) // 2
    fmt.Println(<-ch) // 3
}
```

### Directional Channels

```go
// Send-only channel: chan<- T
// Receive-only channel: <-chan T
// Bidirectional: chan T

func producer(out chan<- int) {
    for i := 0; i < 10; i++ {
        out <- i
    }
    close(out) // Signal no more values
}

func consumer(in <-chan int) {
    for val := range in { // Iterates until channel is closed
        fmt.Println(val)
    }
}

func main() {
    ch := make(chan int, 5)
    go producer(ch)
    consumer(ch)
}
```

### Comparison with Python

```
Go Channel                          Python Equivalent
-----------                         -----------------
ch := make(chan int)                 q = queue.Queue(maxsize=0)  (unbounded)
ch := make(chan int, 5)             q = queue.Queue(maxsize=5)
ch <- value                         q.put(value)
value := <-ch                       value = q.get()
close(ch)                           q.put(None)  (sentinel)
for v := range ch                   while (v := q.get()) is not None
```

---

## 3. Select Statement

The `select` statement multiplexes communication operations on multiple channels. It is
analogous to a `switch` statement but for channel operations.

### Basic Select

```go
func selectExample() {
    ch1 := make(chan string)
    ch2 := make(chan string)

    go func() {
        time.Sleep(100 * time.Millisecond)
        ch1 <- "from ch1"
    }()

    go func() {
        time.Sleep(200 * time.Millisecond)
        ch2 <- "from ch2"
    }()

    // select blocks until ONE case is ready
    select {
    case msg1 := <-ch1:
        fmt.Println(msg1)
    case msg2 := <-ch2:
        fmt.Println(msg2)
    }
}
```

### Timeout with Select

```go
func withTimeout() {
    ch := make(chan string)

    go func() {
        time.Sleep(5 * time.Second)
        ch <- "result"
    }()

    select {
    case result := <-ch:
        fmt.Println("Got:", result)
    case <-time.After(2 * time.Second):
        fmt.Println("Timeout!")
    }
}
```

### Non-Blocking with Default

```go
func nonBlocking() {
    ch := make(chan int, 1)

    // Non-blocking send
    select {
    case ch <- 42:
        fmt.Println("Sent")
    default:
        fmt.Println("Channel full, skipping")
    }

    // Non-blocking receive
    select {
    case val := <-ch:
        fmt.Println("Received:", val)
    default:
        fmt.Println("No data available")
    }
}
```

---

## 4. sync Package

Go's `sync` package provides traditional synchronization primitives alongside channels.

### Mutex and RWMutex

```go
type SafeCounter struct {
    mu    sync.Mutex
    count int
}

func (c *SafeCounter) Increment() {
    c.mu.Lock()
    defer c.mu.Unlock()
    c.count++
}

func (c *SafeCounter) Get() int {
    c.mu.Lock()
    defer c.mu.Unlock()
    return c.count
}

// RWMutex: multiple readers OR single writer
type Config struct {
    mu   sync.RWMutex
    data map[string]string
}

func (c *Config) Get(key string) string {
    c.mu.RLock()         // Multiple goroutines can read simultaneously
    defer c.mu.RUnlock()
    return c.data[key]
}

func (c *Config) Set(key, value string) {
    c.mu.Lock()          // Exclusive access for writes
    defer c.mu.Unlock()
    c.data[key] = value
}
```

### WaitGroup

```go
func waitGroupExample() {
    var wg sync.WaitGroup

    for i := 0; i < 10; i++ {
        wg.Add(1)
        go func(id int) {
            defer wg.Done()
            fmt.Printf("Task %d complete\n", id)
        }(i)
    }

    wg.Wait() // Block until counter reaches 0
}
```

### Once (Thread-Safe Initialization)

```go
type Database struct {
    once sync.Once
    conn *sql.DB
}

func (db *Database) GetConnection() *sql.DB {
    db.once.Do(func() {
        // This function runs EXACTLY once, even with concurrent calls
        db.conn, _ = sql.Open("postgres", "connection-string")
    })
    return db.conn
}
```

### Pool (Object Reuse)

```go
var bufferPool = sync.Pool{
    New: func() interface{} {
        return make([]byte, 1024) // Create new buffer if pool is empty
    },
}

func processRequest() {
    buf := bufferPool.Get().([]byte) // Get buffer from pool (or create new)
    defer bufferPool.Put(buf)        // Return to pool when done

    // Use buffer...
}
```

### sync.Map (Concurrent Map)

```go
func syncMapExample() {
    var m sync.Map

    // Store
    m.Store("key1", "value1")
    m.Store("key2", "value2")

    // Load
    if val, ok := m.Load("key1"); ok {
        fmt.Println(val)
    }

    // LoadOrStore (get existing or store new)
    actual, loaded := m.LoadOrStore("key3", "value3")
    // loaded=false means we stored a new value

    // Range (iterate)
    m.Range(func(key, value interface{}) bool {
        fmt.Printf("%s: %s\n", key, value)
        return true // return false to stop iteration
    })
}
```

---

## 5. Common Concurrency Patterns

### Fan-Out, Fan-In

```go
// Fan-out: one channel distributes work to multiple goroutines
// Fan-in: multiple channels merge into one

func fanOutFanIn() {
    jobs := make(chan int, 100)
    results := make(chan int, 100)

    // Fan-out: 3 workers read from the same jobs channel
    var wg sync.WaitGroup
    for w := 0; w < 3; w++ {
        wg.Add(1)
        go func(workerID int) {
            defer wg.Done()
            for job := range jobs {
                results <- job * job // Process and send result
            }
        }(w)
    }

    // Send jobs
    go func() {
        for i := 0; i < 20; i++ {
            jobs <- i
        }
        close(jobs) // Signal no more jobs
    }()

    // Close results when all workers are done
    go func() {
        wg.Wait()
        close(results)
    }()

    // Fan-in: collect all results
    for result := range results {
        fmt.Println(result)
    }
}
```

### Pipeline

```go
func pipeline() {
    // Stage 1: Generate numbers
    gen := func(nums ...int) <-chan int {
        out := make(chan int)
        go func() {
            for _, n := range nums {
                out <- n
            }
            close(out)
        }()
        return out
    }

    // Stage 2: Square numbers
    square := func(in <-chan int) <-chan int {
        out := make(chan int)
        go func() {
            for n := range in {
                out <- n * n
            }
            close(out)
        }()
        return out
    }

    // Stage 3: Double numbers
    double := func(in <-chan int) <-chan int {
        out := make(chan int)
        go func() {
            for n := range in {
                out <- n * 2
            }
            close(out)
        }()
        return out
    }

    // Connect pipeline: gen -> square -> double
    ch := double(square(gen(1, 2, 3, 4, 5)))
    for result := range ch {
        fmt.Println(result) // 2, 8, 18, 32, 50
    }
}
```

### Worker Pool

```go
func workerPool() {
    const numWorkers = 5
    jobs := make(chan int, 100)
    results := make(chan string, 100)

    // Start workers
    var wg sync.WaitGroup
    for i := 0; i < numWorkers; i++ {
        wg.Add(1)
        go func(workerID int) {
            defer wg.Done()
            for job := range jobs {
                time.Sleep(50 * time.Millisecond) // Simulate work
                results <- fmt.Sprintf("Worker %d processed job %d", workerID, job)
            }
        }(i)
    }

    // Send jobs
    go func() {
        for i := 0; i < 20; i++ {
            jobs <- i
        }
        close(jobs)
    }()

    // Collect results
    go func() {
        wg.Wait()
        close(results)
    }()

    for result := range results {
        fmt.Println(result)
    }
}
```

### Rate Limiter

```go
func rateLimiter() {
    // Token bucket rate limiter using a ticker
    limiter := time.NewTicker(100 * time.Millisecond) // 10 requests per second
    defer limiter.Stop()

    requests := make(chan int, 5)
    go func() {
        for i := 0; i < 10; i++ {
            requests <- i
        }
        close(requests)
    }()

    for req := range requests {
        <-limiter.C // Wait for next tick (rate limit)
        fmt.Printf("Processing request %d at %s\n", req, time.Now().Format("15:04:05.000"))
    }
}
```

---

## 6. Context Package

Go's `context` package provides cancellation propagation, deadlines, and request-scoped
values. It is essential for writing well-behaved concurrent Go programs.

### Cancellation

```go
func contextCancellation() {
    ctx, cancel := context.WithCancel(context.Background())

    go func() {
        for {
            select {
            case <-ctx.Done():
                fmt.Println("Worker: cancelled, cleaning up")
                return
            default:
                fmt.Println("Worker: doing work")
                time.Sleep(500 * time.Millisecond)
            }
        }
    }()

    time.Sleep(2 * time.Second)
    cancel() // Signal all goroutines using this context to stop
    time.Sleep(100 * time.Millisecond) // Wait for cleanup
}
```

### Timeout

```go
func contextTimeout() {
    // Context automatically cancels after 3 seconds
    ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
    defer cancel()

    select {
    case result := <-longOperation(ctx):
        fmt.Println("Got result:", result)
    case <-ctx.Done():
        fmt.Println("Operation timed out:", ctx.Err())
    }
}

func longOperation(ctx context.Context) <-chan string {
    ch := make(chan string)
    go func() {
        // Check context periodically during long operations
        for i := 0; i < 10; i++ {
            select {
            case <-ctx.Done():
                return // Stop if context is cancelled
            default:
                time.Sleep(1 * time.Second)
            }
        }
        ch <- "completed"
    }()
    return ch
}
```

### Context Propagation in HTTP Servers

```go
func httpHandler(w http.ResponseWriter, r *http.Request) {
    // r.Context() is cancelled when the client disconnects
    ctx := r.Context()

    result, err := queryDatabase(ctx, "SELECT * FROM users")
    if err != nil {
        if ctx.Err() == context.Canceled {
            // Client disconnected, no need to send response
            return
        }
        http.Error(w, err.Error(), 500)
        return
    }

    json.NewEncoder(w).Encode(result)
}

func queryDatabase(ctx context.Context, query string) (interface{}, error) {
    // Pass context to database driver -- query is cancelled if context expires
    rows, err := db.QueryContext(ctx, query)
    if err != nil {
        return nil, err
    }
    defer rows.Close()
    // Process rows...
    return nil, nil
}
```

---

## 7. Data Race Detection

Go has a built-in race detector that finds data races at runtime.

```bash
# Run with race detector
go run -race main.go
go test -race ./...
```

### Example: Data Race

```go
// BUG: Data race -- two goroutines access 'count' without synchronization
func dataRace() {
    count := 0

    var wg sync.WaitGroup
    for i := 0; i < 1000; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            count++ // DATA RACE: unsynchronized read-modify-write
        }()
    }

    wg.Wait()
    fmt.Println(count) // Undefined! Could be anything from 1 to 1000
}

// FIX 1: Use mutex
func fixedWithMutex() {
    var mu sync.Mutex
    count := 0

    var wg sync.WaitGroup
    for i := 0; i < 1000; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            mu.Lock()
            count++
            mu.Unlock()
        }()
    }
    wg.Wait()
    fmt.Println(count) // Always 1000
}

// FIX 2: Use atomic operations
func fixedWithAtomic() {
    var count int64

    var wg sync.WaitGroup
    for i := 0; i < 1000; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            atomic.AddInt64(&count, 1)
        }()
    }
    wg.Wait()
    fmt.Println(count) // Always 1000
}

// FIX 3: Use channel (share by communicating)
func fixedWithChannel() {
    ch := make(chan int)

    go func() {
        count := 0
        for delta := range ch {
            count += delta
        }
        fmt.Println(count) // Always 1000
    }()

    for i := 0; i < 1000; i++ {
        ch <- 1
    }
    close(ch)
}
```

---

## 8. Goroutine Leaks

A goroutine leak occurs when a goroutine is started but never finishes because it is blocked
on a channel operation or waiting for something that never comes.

### Common Leak Patterns

```go
// LEAK 1: Sending to unbuffered channel with no receiver
func leak1() {
    ch := make(chan int)
    go func() {
        ch <- 42 // Blocks forever! No one receives.
    }()
    // Goroutine is leaked
}

// LEAK 2: Receiving from channel that is never closed
func leak2() {
    ch := make(chan int)
    go func() {
        for val := range ch { // Blocks forever! Channel never closed.
            fmt.Println(val)
        }
    }()
    // Goroutine is leaked
}

// LEAK 3: Worker goroutine without cancellation
func leak3() {
    go func() {
        for {
            // Infinite loop with no way to stop
            time.Sleep(time.Second)
        }
    }()
    // Goroutine is leaked
}
```

### Prevention: Always Use Context for Cancellation

```go
func noLeak() {
    ctx, cancel := context.WithCancel(context.Background())

    ch := make(chan int)
    go func() {
        defer close(ch)
        for {
            select {
            case <-ctx.Done():
                return // Clean exit
            case ch <- produceValue():
                // Sent value
            }
        }
    }()

    // Use channel...
    cancel() // Signal goroutine to stop
}

func produceValue() int {
    return 42
}
```

---

## 9. Go vs Python Concurrency

```
+----------------------------+----------------------------+----------------------------+
| Aspect                     | Go                         | Python                     |
+----------------------------+----------------------------+----------------------------+
| Concurrency model          | CSP (goroutines + channels)| Shared memory + locks      |
|                            |                            | OR asyncio event loop      |
+----------------------------+----------------------------+----------------------------+
| Lightweight threads        | Goroutines (2KB, M:N)      | Coroutines (~KB, N:1)      |
|                            |                            | Threads (~MB, 1:1)         |
+----------------------------+----------------------------+----------------------------+
| True parallelism           | Yes (GOMAXPROCS cores)     | No for threads (GIL)       |
|                            |                            | Yes for multiprocessing    |
+----------------------------+----------------------------+----------------------------+
| Primary communication      | Channels                   | Queues, shared variables   |
+----------------------------+----------------------------+----------------------------+
| Cancellation               | context.Context            | asyncio.Task.cancel()      |
|                            |                            | threading.Event            |
+----------------------------+----------------------------+----------------------------+
| Race detection             | go run -race (built-in)    | No built-in tool           |
+----------------------------+----------------------------+----------------------------+
| Error handling             | Return error values        | Exceptions                 |
+----------------------------+----------------------------+----------------------------+
| Typical max goroutines/    | 100K - 1M goroutines       | 10K threads, 100K async    |
| coroutines                 |                            | coroutines                 |
+----------------------------+----------------------------+----------------------------+
| CPU-bound concurrency      | goroutines (true parallel) | multiprocessing (separate  |
|                            |                            | processes, bypass GIL)     |
+----------------------------+----------------------------+----------------------------+

Philosophy comparison:
  Go:     "Don't communicate by sharing memory;
           share memory by communicating." (channels)
  Python: "Communicate by sharing memory." (locks on shared state)
           OR "Use asyncio for I/O concurrency." (event loop)
```

---

## 10. Complete Examples

### Concurrent Web Crawler

```go
package main

import (
    "context"
    "fmt"
    "sync"
    "time"
)

type CrawlResult struct {
    URL   string
    Links []string
    Error error
}

func crawl(ctx context.Context, startURL string, maxDepth int, maxConcurrent int) []CrawlResult {
    var (
        mu      sync.Mutex
        results []CrawlResult
        visited = make(map[string]bool)
        wg      sync.WaitGroup
        sem     = make(chan struct{}, maxConcurrent)
    )

    var crawlURL func(url string, depth int)
    crawlURL = func(url string, depth int) {
        defer wg.Done()

        if depth > maxDepth {
            return
        }

        select {
        case <-ctx.Done():
            return
        case sem <- struct{}{}: // Acquire semaphore
            defer func() { <-sem }() // Release semaphore
        }

        mu.Lock()
        if visited[url] {
            mu.Unlock()
            return
        }
        visited[url] = true
        mu.Unlock()

        // Simulate fetching URL
        time.Sleep(50 * time.Millisecond)
        links := []string{
            url + "/page1",
            url + "/page2",
        }

        result := CrawlResult{URL: url, Links: links}
        mu.Lock()
        results = append(results, result)
        mu.Unlock()

        // Crawl discovered links
        for _, link := range links {
            wg.Add(1)
            go crawlURL(link, depth+1)
        }
    }

    wg.Add(1)
    go crawlURL(startURL, 0)
    wg.Wait()

    return results
}
```

### Rate-Limited API Client

```go
package main

import (
    "context"
    "fmt"
    "sync"
    "time"
)

type APIClient struct {
    ticker     *time.Ticker
    maxRetries int
}

func NewAPIClient(requestsPerSecond int, maxRetries int) *APIClient {
    return &APIClient{
        ticker:     time.NewTicker(time.Second / time.Duration(requestsPerSecond)),
        maxRetries: maxRetries,
    }
}

func (c *APIClient) Close() {
    c.ticker.Stop()
}

func (c *APIClient) Request(ctx context.Context, endpoint string) (string, error) {
    for attempt := 0; attempt <= c.maxRetries; attempt++ {
        select {
        case <-ctx.Done():
            return "", ctx.Err()
        case <-c.ticker.C:
            // Rate limit: wait for next slot
        }

        // Simulate API call
        time.Sleep(50 * time.Millisecond)
        return fmt.Sprintf("Response from %s", endpoint), nil
    }
    return "", fmt.Errorf("max retries exceeded for %s", endpoint)
}

func (c *APIClient) BatchRequest(ctx context.Context, endpoints []string) []string {
    results := make([]string, len(endpoints))
    var wg sync.WaitGroup

    for i, endpoint := range endpoints {
        wg.Add(1)
        go func(idx int, ep string) {
            defer wg.Done()
            result, err := c.Request(ctx, ep)
            if err != nil {
                results[idx] = fmt.Sprintf("ERROR: %s", err)
            } else {
                results[idx] = result
            }
        }(i, endpoint)
    }

    wg.Wait()
    return results
}
```

---

## 11. Common Interview Questions

1. **What are goroutines and how do they differ from threads?**
   Goroutines are lightweight user-space threads managed by Go's runtime. They use 2KB
   stack (growable), are M:N scheduled onto OS threads, cost ~0.3us to create (vs ~1ms
   for threads), and you can run millions of them.

2. **Explain buffered vs unbuffered channels.**
   Unbuffered: sender blocks until receiver is ready (synchronous handshake). Buffered:
   sender blocks only when buffer is full. Unbuffered for synchronization, buffered for
   decoupling speed differences.

3. **What is the select statement used for?**
   Multiplexes channel operations. Blocks until one case is ready. Used for timeouts,
   non-blocking operations (with default), and listening on multiple channels simultaneously.

4. **How does context.Context work?**
   Provides cancellation propagation, deadlines, and request-scoped values. When a parent
   context is cancelled, all derived contexts are also cancelled. Used in HTTP servers to
   handle client disconnections.

5. **What is a goroutine leak and how do you prevent it?**
   A goroutine that blocks forever on a channel or loop. Prevent with: context cancellation,
   buffered channels, close() on channels, and always having a way for goroutines to exit.

6. **When should you use channels vs mutexes?**
   Channels for passing data ownership between goroutines (pipeline, fan-out/fan-in).
   Mutexes for protecting shared state accessed by multiple goroutines. Channels are for
   communication, mutexes are for synchronization.

7. **How does the Go race detector work?**
   Instruments memory accesses at compile time. Detects when two goroutines access the same
   variable concurrently without synchronization and at least one is a write. Run with
   `go run -race` or `go test -race`.

---

## 12. Gotchas

- **Goroutine closure over loop variable.** Before Go 1.22, `go func() { use(i) }()` in a
  loop captured the SAME variable `i`, not its value. Fix: pass as parameter or use Go 1.22+
  which fixes this.

- **Sending on a closed channel panics.** Only the sender should close a channel. Never
  close a channel from the receiver side. If multiple senders exist, use a WaitGroup to
  coordinate closing.

- **Reading from a closed channel returns zero value.** `val := <-closedCh` returns the
  zero value of the channel's type. Use `val, ok := <-ch` to check if the channel is closed.

- **sync.WaitGroup Add() must be called before goroutine starts.** If you call `wg.Add(1)`
  inside the goroutine, there is a race between `wg.Wait()` and `wg.Add()`.

- **sync.Mutex is not reentrant.** Unlike Python's RLock, Go's Mutex deadlocks if the same
  goroutine tries to lock it twice. Restructure code to avoid nested locking.

- **Channel direction restrictions catch bugs at compile time.** Use `chan<-` (send-only) and
  `<-chan` (receive-only) in function signatures to prevent misuse.

---

## 13. Quick Reference

```
Go Concurrency Primitives:
+-------------------+----------------------------+----------------------------+
| Primitive         | Use Case                   | Key Point                  |
+-------------------+----------------------------+----------------------------+
| goroutine         | Concurrent execution       | 2KB stack, M:N scheduled   |
| chan T             | Communication between      | Unbuf=sync, Buf=async      |
|                   | goroutines                 |                            |
| select            | Multiplex channel ops      | Timeout, non-blocking      |
| sync.Mutex        | Protect shared state       | Not reentrant!             |
| sync.RWMutex      | Read-heavy shared state    | Multiple readers OR writer |
| sync.WaitGroup    | Wait for N goroutines      | Add before go, Done defer  |
| sync.Once         | One-time initialization    | Thread-safe singleton      |
| sync.Pool         | Object reuse               | Reduce GC pressure         |
| sync.Map          | Concurrent map             | No generics, use sparingly |
| context.Context   | Cancellation + timeout     | Propagate through call tree|
| atomic.*          | Lock-free counter ops      | AddInt64, LoadInt64, etc   |
+-------------------+----------------------------+----------------------------+

Pattern Cheat Sheet:
  Fan-out:    Multiple goroutines read from one channel
  Fan-in:     Multiple channels write to one channel
  Pipeline:   chain of stages connected by channels
  Worker Pool: N goroutines + jobs channel + results channel
  Rate Limit: time.Ticker + select
  Timeout:    context.WithTimeout or time.After in select
  Graceful:   context.WithCancel + select on ctx.Done()

Channel Decision:
  Need sync handshake?     --> Unbuffered channel
  Need to decouple speeds? --> Buffered channel
  Need to signal done?     --> close(ch)
  Need timeout?            --> select + time.After
  Need non-blocking?       --> select + default
```
