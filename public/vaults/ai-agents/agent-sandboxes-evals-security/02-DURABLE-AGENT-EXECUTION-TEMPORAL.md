# Durable Execution for Long-Running Agents: Temporal, Restate & Checkpointing

A standard agent loop (`while stop_reason == "tool_use":`) running inside an HTTP handler or background thread holds its entire execution state—conversation history, preserved `thinking` blocks, loop counters, partial tool results, and pending human approvals—in **volatile process memory**. For a 3-second single-turn Q&A call, volatile memory is acceptable. For an autonomous software engineering, incident remediation, or financial operations agent spanning **15 to 200 turns** over **minutes to days**, volatile execution guarantees catastrophic production failures.

**Durable Execution** transforms the agent harness into a crash-proof state machine: every non-deterministic boundary (LLM generation, MCP tool invocation, sandbox run, human approval) is journaled to persistent storage before advancing. If a Kubernetes pod is `SIGKILL`-evicted on step 19 of 20, a replacement worker reconstructs steps 1 through 18 in milliseconds **without re-calling the LLM or re-executing external side effects**, and resumes seamlessly at step 19.

---

## 1. Why Naive Queues Fail Where Durable Execution Succeeds

Teams often try to bolt reliability onto in-memory agents by wrapping the entire `run_agent()` function inside a background job queue (`Celery`, `Sidekiq`, `BullMQ`, `AWS SQS`). When the worker crashes at step 14, the queue redelivers the original job message from scratch.

| Failure Scenario at Turn 14 of 20 | In-Memory HTTP / WebSocket | Standard Job Queue (`SQS` / `BullMQ`) | Durable Execution (`Temporal` / `Restate`) |
| :--- | :--- | :--- | :--- |
| **Kubernetes Rolling Deploy / Spot Preemption** | Connection drops; user sees `502 Bad Gateway`; all progress lost | Retries from Turn 1; re-bills 13 LLM turns; duplicates external writes | Replays cached history in ~8 ms on new pod; resumes exact Turn 14 |
| **LLM Provider `529 Overloaded` for 4 Minutes** | Exceeds 60s load-balancer timeout; trajectory lost | Exhausts worker thread pool sleeping; retries whole run | Activity backs off exponentially across minutes; Workflow holds zero threads |
| **Human Approval Takes 18 Hours** | Impossible to hold socket open | Requires custom DB state machine + cron pollers + webhook glue | Native `wait_condition` suspends workflow to disk at zero compute cost |
| **Preserved Thinking Block Continuity** | Lost on process exit | Re-generated differently on retry, altering entire trajectory | Exact serialized `response.content` restored byte-for-byte via Claim-Check |
| **Partial Multi-System Mutation Rollback** | Leaves orphaned Jira tickets / half-applied config | Leaves orphaned mutations + creates duplicates on retry | Deterministic **Saga compensation** unwinds completed steps in reverse order |

---

## 2. Comparing Durable Agent Runtimes

Four architectural approaches dominate production agent durability in 2026–2027. Choose based on your latency sensitivity, multi-language requirements, and operational footprint.

| Dimension | Temporal | Restate | LangGraph Checkpointer (Postgres) | DBOS / Inngest |
| :--- | :--- | :--- | :--- | :--- |
| **Core Abstraction** | Event-sourced deterministic Workflows + stateless Activities | Journaled RPC over Virtual Objects & Workflows (Rust engine) | Graph super-step state snapshots (`CheckpointTuple`) | Decorator/step-function journal backed by Postgres or serverless events |
| **Step Transition Overhead** | 8–35 ms per Activity | **1–5 ms** per journaled step | 5–20 ms per graph node write | 10–50 ms per step |
| **Determinism Requirement** | **Strict** inside `@workflow.defn` (sandbox-enforced) | Strict up to journal tail inside handler replay | Node functions re-run from last super-step checkpoint | Step closures skipped if step ID already recorded |
| **Multi-Day HITL Signals** | Native (`@workflow.signal` + `wait_condition` + timers) | Native (`ctx.awakeable()` / durable promises) | Supported via `interrupt()` + external resume API call | Native (`step.waitForEvent`) |
| **Max Single-Event Payload** | 2 MB (use S3 Claim-Check for larger) | 10 MB+ configurable | Bounded by Postgres `BYTEA` / `JSONB` (~1 GB theoretical, keep < 5 MB) | 512 KB–4 MB depending on tier |
| **Polyglot SDK Support** | Python, TypeScript, Go, Java, C#, Ruby, PHP | TypeScript, Python, Go, Java, Kotlin, Rust | Python, TypeScript | Python, TypeScript, Go |
| **Best Production Fit** | Enterprise multi-agent orchestration, long-horizon ops, strict SLAs | Low-latency stateful per-session agents & serverless RPC | Rapid Python/TS graph prototyping with moderate durability needs | Lightweight Postgres-only stacks avoiding a separate cluster |

---

## 3. Deterministic Orchestration vs. Non-Deterministic Activities

The foundational mental model of Temporal and Restate is splitting agent code across an impermeable boundary:

1. **The Workflow (Deterministic Orchestrator)**: Pure control flow—`while` loops, tool-routing `if/else` branches, turn/token budget counters, human-approval state machines, timers, and Saga compensation stacks. When recovering from a crash, the engine **re-executes the Workflow function from line 1**, feeding recorded outputs from the Event History whenever it hits an `await workflow.execute_activity(...)` statement.
2. **Activities (Non-Deterministic Side-Effect Boundary)**: Every operation whose output can vary across runs or touch the outside world—LLM API calls, MCP Gateway invocations, Firecracker sandbox runs, S3 blob uploads, database queries, and Slack notifications. Activities **never re-execute during replay** once their `ActivityTaskCompleted` event is persisted.

```html preview title="Deterministic Orchestration vs. Non-Deterministic Activ"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deterministic Orchestration vs. Non-Deterministic Activ</title>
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
      --motion-total: 3920ms;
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
      max-width: 1164px;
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
    svg { display: block; width: 100%; min-width: 1164px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Deterministic Orchestration vs. Non-Deterministic Activ</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1164 1424" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-durable-agent-execution-temporal-0-title 02-durable-agent-execution-temporal-0-desc">
        <title id="02-durable-agent-execution-temporal-0-title">Deterministic Orchestration vs. Non-Deterministic Activ</title>
        <desc id="02-durable-agent-execution-temporal-0-desc">Architecture diagram for 3. Deterministic Orchestration vs. Non-Deterministic Activ illustrating relationships across Workflow Start (incident_id, tenant_id), Turns Remaining and Budget OK?, Schedule LLM Activity (Pass T</desc>
        <defs>
          <pattern id="02-durable-agent-execution-temporal-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-durable-agent-execution-temporal-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-durable-agent-execution-temporal-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-durable-agent-execution-temporal-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-durable-agent-execution-temporal-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-durable-agent-execution-temporal-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 610,136 V 164 Q 610,172 618,172 H 642 Q 650,172 650,180 V 288" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-durable-agent-execution-temporal-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 604,356 V 387 Q 604,392 609,392 H 609 Q 614,392 614,397 V 460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 579,520 V 548 Q 579,556 571,556 H 492 Q 484,556 484,564 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 447,708 V 736 Q 447,744 439,744 H 242 Q 234,744 234,752 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,708 V 757 Q 488,760 491,760 H 491 Q 494,760 494,763 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 529,708 V 768 Q 529,776 537,776 H 702 Q 710,776 710,784 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 678,936 V 964 Q 678,972 670,972 H 415 Q 407,972 407,980 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 742,936 V 980 Q 742,988 734,988 H 639 Q 631,988 631,996 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 438,876 V 800 Q 438,792 430,792 H 240 a 6,6 0 0,0 -12,0 H 132 Q 124,792 124,784 V 196 Q 124,188 132,188 H 558 Q 566,188 566,196 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 341,1104 V 1012 Q 341,1004 333,1004 H 116 Q 108,1004 108,996 V 212 Q 108,204 116,204 H 118 a 6,6 0 0,1 12,0 H 560 a 6,6 0 0,1 12,0 H 586 Q 594,204 594,212 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 585,1104 V 1028 Q 585,1020 577,1020 H 413 a 6,6 0 0,0 -12,0 H 347 a 6,6 0 0,0 -12,0 H 100 Q 92,1020 92,1012 V 228 Q 92,220 100,220 H 102 a 6,6 0 0,1 12,0 H 118 a 6,6 0 0,1 12,0 H 560 a 6,6 0 0,1 12,0 H 588 a 6,6 0 0,1 12,0 H 614 Q 622,220 622,228 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 641,520 V 564 Q 641,572 649,572 H 714 Q 722,572 722,580 V 644" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 466,932 V 1028 Q 466,1036 474,1036 H 579 a 6,6 0 0,1 12,0 H 625 a 6,6 0 0,1 12,0 H 834 Q 842,1036 842,1044 V 1112" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 374,1180 V 1208 Q 374,1216 382,1216 H 592 Q 600,1216 600,1224 V 1284" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path class="dd-line-muted" d="M 726,704 V 800 Q 726,808 734,808 H 962 Q 970,808 970,816 V 876" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-durable-agent-execution-temporal-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 610,136 V 164 Q 610,172 618,172 H 642 Q 650,172 650,180 V 288"/>
        <rect class="dd-mask" x="622" y="420" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="638" y="429" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="312" y="725" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="340" y="734" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">END_TURN</text>
        <rect class="dd-mask" x="502" y="812" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="821" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TOOL_USE (READ…</text>
        <rect class="dd-mask" x="570" y="757" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="620" y="766" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TOOL_USE (DESTR…</text>
        <rect class="dd-mask" x="494" y="953" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="962" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">APPROVED SIGNAL</text>
        <rect class="dd-mask" x="639" y="1040" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="689" y="1049" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REJECTED OR TIM…</text>
        <rect class="dd-mask" x="632" y="553" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="682" y="562" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STREAM + HEARTB…</text>
        <rect class="dd-mask" x="622" y="1017" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="654" y="1026" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OBO TOKEN</text>
        <rect class="dd-mask" x="437" y="1197" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="487" y="1206" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HMAC IDEMPOTENC…</text>
        <rect class="dd-mask" x="806" y="789" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="848" y="798" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ZSTD SNAPSHOT</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Workflow Start">
          <rect class="dd-mask" x="524" y="76" width="172" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="76" width="172" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="610" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Workflow Start</text>
          <text class="dd-txt-muted" x="610" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(incident_id, tenant_id)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Turns Remaining">
          <rect class="dd-mask" x="532" y="288" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="532" y="288" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="540" y="294" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="560" y="303" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="608" y="325" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Turns Remaining</text>
          <text class="dd-txt-muted" x="608" y="343" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Budget OK?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Schedule LLM Activity">
          <rect class="dd-mask" x="512" y="460" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="512" y="460" width="196" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="610" y="486" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Schedule LLM Activity</text>
          <text class="dd-txt-muted" x="610" y="504" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Pass Transcript S3 Pointer)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Inspect stop_reason, Claude Opus 5.5 API">
          <rect class="dd-mask" x="396" y="640" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="640" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="646" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="484" y="677" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inspect stop_reason</text>
          <text class="dd-txt-muted" x="484" y="695" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Tool Annotations</text>
          <rect class="dd-mask" x="624" y="644" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="624" y="644" width="196" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="722" y="670" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Claude Opus 5.5 API</text>
          <text class="dd-txt-muted" x="722" y="688" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Preserved Thinking + Cache)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Return Final Outcome, Execute Parallel MCP Activities, Send Approval Re">
          <rect class="dd-mask" x="144" y="876" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="144" y="876" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="234" y="908" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return Final Outcome</text>
          <rect class="dd-mask" x="376" y="876" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="876" width="180" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="466" y="901" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Execute Parallel MCP</text>
          <text class="dd-txt-ink" x="466" y="916" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Activities</text>
          <rect class="dd-mask" x="608" y="876" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="608" y="876" width="204" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="710" y="902" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send Approval Request +</text>
          <text class="dd-txt-muted" x="710" y="920" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">wait_condition(24h)</text>
          <rect class="dd-mask" x="864" y="876" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="864" y="876" width="212" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="970" y="901" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Encrypted S3 Claim-Check</text>
          <text class="dd-txt-ink" x="970" y="916" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Execute Idempotent Write Activity, Append Rejection tool_result, Multi-">
          <rect class="dd-mask" x="268" y="1104" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="1104" width="212" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="374" y="1131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Execute Idempotent Write</text>
          <text class="dd-txt-ink" x="374" y="1146" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Activity</text>
          <text class="dd-txt-muted" x="374" y="1164" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Push Saga Undo</text>
          <rect class="dd-mask" x="532" y="1104" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="1104" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="608" y="1131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Append Rejection</text>
          <text class="dd-txt-ink" x="608" y="1146" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">tool_result</text>
          <text class="dd-txt-muted" x="608" y="1164" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">so Model Replans</text>
          <rect class="dd-mask" x="736" y="1112" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="736" y="1112" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="842" y="1144" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Multi-Tenant MCP Gateway</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: External SaaS / Infra API">
          <rect class="dd-mask" x="500" y="1284" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="500" y="1284" width="216" height="56" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="608" y="1316" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">External SaaS / Infra API</text>
        </g>
        <line class="dd-rule" x1="40" y1="1372" x2="1124" y2="1372" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1388" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1400" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1408" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1400" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1408" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1400" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1408" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="385" y="1400" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1408" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-external" x="495" y="1400" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="1408" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

### The Five Replay Rules (Violating Any One Causes `NonDeterministicError`)

Inside a Workflow definition, **never**:
1. Call `datetime.now()` or `time.time()` -> Use `workflow.now()`.
2. Call `uuid.uuid4()` or `random.random()` -> Use `workflow.uuid4()` or `workflow.random()`.
3. Make direct network, filesystem, Redis, or LLM SDK calls -> Wrap them in `@activity.defn`.
4. Iterate over unordered sets/dicts whose iteration order depends on hash randomization -> Sort keys deterministically (`sorted(...)`).
5. Branch directly on mutable environment variables (`os.getenv("FEATURE_X")`) -> Pass configuration explicitly in the Workflow input dataclass or read via a Side Effect / Activity.

---

## 4. Solving Event-History Bloat & Preserved Thinking Continuity

Long-running frontier agents encounter a subtle clash between **LLM API requirements** and **Durable Engine storage limits**:
- **Preserved Thinking & Compaction Invariant**: Models like `claude-opus-5-5` and `claude-fable-5-2` cryptographically bind `thinking` blocks to the conversation history. Editing, stripping, or re-serializing earlier message blocks invalidates thinking continuity (or fails the history-editing check with a `400`). Furthermore, server-side `compaction` blocks in `response.content` must be appended verbatim.
- **Temporal History Limits**: Temporal enforces a **2 MB limit per gRPC payload** and a **50 MB / 51,200-event limit per Workflow run**. Passing a 400,000-token `messages[]` array into and out of 30 consecutive LLM Activities writes $30 \times 1.5\text{ MB} = 45\text{ MB}$ into the Temporal event log, crashing the workflow mid-task.

### Solution: Immutable S3 Claim-Check + `continue_as_new`

Store the exact append-only `messages[]` list as Zstandard-compressed, KMS-encrypted snapshots in object storage (`s3://agent-state/{tenant_id}/{workflow_id}/turn-{turn:04d}.json.zst`). Pass **only a 200-byte immutable `TranscriptRef`** through Temporal:

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class TranscriptRef:
    s3_uri: str
    sha256: str
    turn_index: int
    cumulative_output_tokens: int
    last_stop_reason: str
    pending_tool_calls: list[dict]  # Lightweight metadata (< 8 KB) for Workflow routing
```

When `workflow.info().is_continue_as_new_suggested()` returns `True` (typically around 10,000 events or 100+ turns), the Workflow calls `workflow.continue_as_new(AgentWorkflowInput(transcript_ref=current_ref, ...))`, rolling over to a fresh 0-byte Temporal event log while retaining 100% of the S3-backed LLM conversation history!

---

## 5. Human-in-the-Loop (HITL) Signals & Cryptographic Idempotency

### 5.1 Zero-Compute Multi-Day Pause & Resume

When an agent proposes a high-blast-radius action (e.g., terminating production EC2 instances, issuing a USD 12,000 customer credit, merging a database migration), polling a database in a `while` loop wastes worker slots. Durable Signals suspend the workflow cleanly to persistent storage:

```html preview title="1 Zero-Compute Multi-Day Pause & Resume"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Zero-Compute Multi-Day Pause &amp; Resume</title>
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
    <p class="eyebrow">Sequence · Ai Agents</p>
    <h1>1 Zero-Compute Multi-Day Pause &amp; Resume</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 476" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-durable-agent-execution-temporal-1-title 02-durable-agent-execution-temporal-1-desc">
        <title id="02-durable-agent-execution-temporal-1-title">1 Zero-Compute Multi-Day Pause &amp; Resume</title>
        <desc id="02-durable-agent-execution-temporal-1-desc">Sequence diagram for 5.1 Zero-Compute Multi-Day Pause &amp; Resume illustrating relationships across Temporal Agent Workflow, Notification Activity, Approver (Slack / Portal), Approval Webhook API.</desc>
        <defs>
          <pattern id="02-durable-agent-execution-temporal-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-durable-agent-execution-temporal-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-durable-agent-execution-temporal-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-durable-agent-execution-temporal-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-durable-agent-execution-temporal-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-durable-agent-execution-temporal-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="126" y1="108" x2="126" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="342" y1="108" x2="342" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="558" y1="108" x2="558" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="770" y1="108" x2="770" y2="400" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Temporal Agent Workflow to Notification Activity">
          <line class="dd-line-link" x1="126" y1="152" x2="342" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-1-arrow-link)"/>
          <rect class="dd-mask" x="172" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="234" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SEND_APPROVAL_REQ(W…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Notification Activity to Approver">
          <line class="dd-line-muted" x1="342" y1="200" x2="558" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-1-arrow)"/>
          <rect class="dd-mask" x="388" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="450" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INTERACTIVE CARD (A…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Approver to Approval Webhook API">
          <line class="dd-line-muted" x1="558" y1="248" x2="770" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-1-arrow)"/>
          <rect class="dd-mask" x="602" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="664" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /APPROVALS (OI…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Approval Webhook API to Temporal Agent Workflow">
          <line class="dd-line-accent" x1="770" y1="296" x2="126" y2="296" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-durable-agent-execution-temporal-1-arrow-accent)"/>
          <rect class="dd-mask" x="172" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="234" y="286" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WORKFLOW_HANDLE.SIG…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Temporal Agent Workflow to Temporal Agent Workflow">
          <path class="dd-line-link" d="M 126 344 H 162 V 368 H 128" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-1-arrow-link)"/>
          <rect class="dd-mask" x="170" y="350" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="232" y="359" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">APPEND TOOL_RESULT(…</text>
        </g>
        <rect class="dd-mask" x="56" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="56" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="64" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="78" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
        <text class="dd-txt-ink" x="126" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Temporal Agent</text>
        <text class="dd-txt-ink" x="126" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Workflow</text>
        <rect class="dd-mask" x="252" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="252" y="32" width="180" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="260" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="274" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="342" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Activity</text>
        <rect class="dd-mask" x="488" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="488" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <rect class="dd-tag-soft" x="496" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="512" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="558" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Approver</text>
        <text class="dd-txt-muted" x="558" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Slack / Portal</text>
        <rect class="dd-mask" x="684" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="684" y="32" width="172" height="76" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <rect class="dd-tag-soft" x="692" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="708" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="770" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Approval Webhook API</text>
        <line class="dd-rule" x1="40" y1="424" x2="920" y2="424" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="440" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="456" x2="68" y2="456" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-durable-agent-execution-temporal-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="459" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="456" x2="212" y2="456" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-durable-agent-execution-temporal-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="459" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="456" x2="352" y2="456" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-durable-agent-execution-temporal-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="459" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

Notice the critical agentic UX detail: **a human rejection should rarely throw an unhandled exception that kills the entire run**. Returning the human's rationale inside a structured `tool_result` (`is_error: True`) allows the LLM to adjust its plan (e.g., capping the refund or choosing a read-only diagnostic fallback) while preserving every prior turn's context.

### 5.2 Deterministic Idempotency Keys for At-Least-Once Activities

Temporal and Restate guarantee **at-least-once** execution of Activities. Suppose your worker sends `POST /v1/refunds` to Stripe, Stripe commits the refund, and the worker's network socket drops 5 milliseconds before receiving the `200 OK`. Temporal marks the Activity timed out and schedules Attempt #2.

To achieve **effective exactly-once external mutations**, derive a deterministic cryptographic idempotency key from immutable workflow coordinates:

$$K_{\text{idem}} = \text{Hex}\!\left(\text{HMAC-SHA256}\!\left(\text{Secret}_{\text{tenant}},\; \text{workflow\_id} \parallel \text{":"} \parallel \text{turn\_index} \parallel \text{":"} \parallel \text{tool\_use\_id}\right)\right)$$

> **Fatal Pitfall — Never Include `activity.info().attempt` in $K_{\text{idem}}$!**
> If you hash `attempt=1` on the first try and `attempt=2` on the retry, you generate two distinct idempotency keys, guaranteeing a double-charge on network timeout. Hash **only** the logical coordinate `(workflow_id, turn_index, tool_use_id)`.

For legacy internal APIs or databases that do not support an `Idempotency-Key` HTTP header, wrap the Activity in a **Postgres Deduplication Lease**:
1. `INSERT INTO tool_idempotency_ledger (idem_key, status, expires_at) VALUES ($1, 'IN_FLIGHT', now() + interval '10 minutes') ON CONFLICT (idem_key) DO NOTHING RETURNING idem_key;`
2. If 0 rows returned: read existing row—if `'COMPLETED'`, return stored `response_json` immediately without calling the downstream API; if `'IN_FLIGHT'` (concurrent zombie worker), raise retryable error to wait out the lease.
3. Execute external mutation, then `UPDATE tool_idempotency_ledger SET status = 'COMPLETED', response_json = $2 WHERE idem_key = $1`.

---

## 6. Reference Implementation: Temporal + Claude Opus 5.5 Agent

The implementation below demonstrates production-grade Activity heartbeating during LLM streaming, non-retryable vs. retryable error classification, Claim-Check transcript persistence, HITL Signal handling, and HMAC idempotency keys.

```python
import asyncio
import hashlib
import hmac
from dataclasses import dataclass, field
from datetime import timedelta
import anthropic
from temporalio import activity, workflow
from temporalio.common import RetryPolicy
from temporalio.exceptions import ApplicationError

# --- Data Contracts ---

@dataclass
class ApprovalDecision:
    tool_use_id: str
    approved: bool
    reviewer_id: str
    reason: str = ""

@dataclass
class AgentRunInput:
    tenant_id: str
    user_sub: str
    initial_prompt: str
    transcript_s3_uri: str | None = None
    turn_index: int = 0
    remaining_task_tokens: int = 96_000

@dataclass
class LLMTurnOutput:
    next_transcript_s3_uri: str
    stop_reason: str
    final_text: str
    tool_calls: list[dict]
    turn_tokens_spent: int

# --- Non-Deterministic Activities ---

@activity.defn
async def run_claude_streaming_turn(
    tenant_id: str,
    transcript_s3_uri: str | None,
    initial_prompt: str,
    appended_tool_results: list[dict],
    remaining_budget: int,
) -> LLMTurnOutput:
    """
    Streams Claude Opus 5.5 while emitting Temporal heartbeats every 2 seconds.
    If a worker dies mid-stream, Temporal detects missed heartbeats within 15s
    instead of waiting out a 10-minute full-generation timeout.
    """
    messages = await load_transcript_from_s3(transcript_s3_uri) if transcript_s3_uri else [
        {"role": "user", "content": initial_prompt}
    ]
    if appended_tool_results:
        messages.append({"role": "user", "content": appended_tool_results})

    client = anthropic.AsyncAnthropic()
    last_heartbeat = asyncio.get_running_loop().time()

    try:
        async with client.beta.messages.stream(
            model="claude-opus-5-5",
            max_tokens=32_000,
            thinking={"type": "adaptive"},
            output_config={
                "effort": "high",
                "task_budget": {
                    "type": "tokens",
                    "total": 96_000,
                    "remaining": max(20_000, remaining_budget),
                },
            },
            betas=["task-budgets-2026-03-13", "server-side-fallback-2026-07-01"],
            fallbacks="default",
            cache_control={"type": "ephemeral"},
            tools=get_frozen_enterprise_tools(),
            messages=messages,
        ) as stream:
            async for _event in stream:
                now = asyncio.get_running_loop().time()
                if now - last_heartbeat >= 2.0:
                    activity.heartbeat("streaming_tokens")
                    last_heartbeat = now

            response = await stream.get_final_message()

    except anthropic.BadRequestError as exc:
        # 400 schema / prompt errors will never succeed on blind retry — fail fast!
        raise ApplicationError(f"Non-retryable Claude 400: {exc.message}", non_retryable=True) from exc
    except anthropic.AuthenticationError as exc:
        raise ApplicationError("Invalid Anthropic credentials", non_retryable=True) from exc
    # RateLimitError (429), InternalServerError (5xx), APIConnectionError propagate
    # naturally so Temporal's RetryPolicy applies exponential backoff.

    if response.stop_reason == "refusal":
        category = response.stop_details.category if response.stop_details else "unknown"
        raise ApplicationError(f"Safety refusal ({category})", non_retryable=True)

    # CRITICAL: Append full response.content verbatim to preserve thinking & compaction blocks!
    messages.append({"role": "assistant", "content": [block.model_dump() for block in response.content]})
    next_uri = await save_transcript_to_s3(tenant_id, activity.info().workflow_id, messages)

    tool_calls = [
        {"id": b.id, "name": b.name, "input": b.input, "destructive": is_destructive_tool(b.name)}
        for b in response.content
        if b.type == "tool_use"
    ]
    final_text = "\n".join(b.text for b in response.content if b.type == "text")

    return LLMTurnOutput(
        next_transcript_s3_uri=next_uri,
        stop_reason=response.stop_reason,
        final_text=final_text,
        tool_calls=tool_calls,
        turn_tokens_spent=response.usage.output_tokens,
    )

@activity.defn
async def invoke_mcp_tool_idempotent(
    tenant_id: str,
    workflow_id: str,
    turn_index: int,
    tool_call: dict,
) -> dict:
    secret = await get_tenant_hmac_key(tenant_id)
    coord = f"{workflow_id}:{turn_index}:{tool_call['id']}".encode("utf-8")
    idem_key = hmac.new(secret, coord, hashlib.sha256).hexdigest()

    result_text, is_err = await dispatch_to_mcp_gateway(
        tenant_id=tenant_id,
        tool_name=tool_call["name"],
        arguments=tool_call["input"],
        idempotency_key=idem_key,
    )
    return {
        "type": "tool_result",
        "tool_use_id": tool_call["id"],
        "is_error": is_err,
        "content": result_text,
    }

# --- Deterministic Workflow ---

@workflow.defn
class HardenedEnterpriseAgentWorkflow:
    def __init__(self) -> None:
        self._approvals: dict[str, ApprovalDecision] = {}

    @workflow.signal
    async def submit_approval(self, decision: ApprovalDecision) -> None:
        self._approvals[decision.tool_use_id] = decision

    @workflow.run
    async def run(self, params: AgentRunInput) -> str:
        transcript_uri = params.transcript_s3_uri
        turn = params.turn_index
        remaining_tokens = params.remaining_task_tokens
        pending_results: list[dict] = []

        llm_retry = RetryPolicy(
            initial_interval=timedelta(seconds=2),
            backoff_coefficient=2.0,
            maximum_interval=timedelta(seconds=90),
            maximum_attempts=6,
        )

        while turn < 40:
            if workflow.info().is_continue_as_new_suggested():
                workflow.continue_as_new(
                    AgentRunInput(
                        tenant_id=params.tenant_id,
                        user_sub=params.user_sub,
                        initial_prompt=params.initial_prompt,
                        transcript_s3_uri=transcript_uri,
                        turn_index=turn,
                        remaining_task_tokens=remaining_tokens,
                    )
                )

            llm_out = await workflow.execute_activity(
                run_claude_streaming_turn,
                args=[params.tenant_id, transcript_uri, params.initial_prompt, pending_results, remaining_tokens],
                start_to_close_timeout=timedelta(minutes=10),
                heartbeat_timeout=timedelta(seconds=15),
                retry_policy=llm_retry,
            )

            transcript_uri = llm_out.next_transcript_s3_uri
            remaining_tokens = max(20_000, remaining_tokens - llm_out.turn_tokens_spent)
            pending_results = []
            turn += 1

            if llm_out.stop_reason == "end_turn" or not llm_out.tool_calls:
                return llm_out.final_text

            # Execute approved / read-only tools and collect all tool_results for single user turn
            tasks = []
            immediate_rejections: list[dict] = []

            for call in llm_out.tool_calls:
                if call["destructive"]:
                    await workflow.execute_activity(
                        notify_human_approver,
                        args=[workflow.info().workflow_id, call],
                        start_to_close_timeout=timedelta(seconds=20),
                    )
                    try:
                        await workflow.wait_condition(
                            lambda cid=call["id"]: cid in self._approvals,
                            timeout=timedelta(hours=24),
                        )
                        decision = self._approvals[call["id"]]
                    except asyncio.TimeoutError:
                        decision = ApprovalDecision(
                            tool_use_id=call["id"],
                            approved=False,
                            reviewer_id="system-timeout",
                            reason="Approval timed out after 24 hours; propose a non-destructive alternative.",
                        )

                    if not decision.approved:
                        immediate_rejections.append({
                            "type": "tool_result",
                            "tool_use_id": call["id"],
                            "is_error": True,
                            "content": f"Action denied by {decision.reviewer_id}: {decision.reason}",
                        })
                        continue

                tasks.append(
                    workflow.execute_activity(
                        invoke_mcp_tool_idempotent,
                        args=[params.tenant_id, workflow.info().workflow_id, turn, call],
                        start_to_close_timeout=timedelta(minutes=3),
                        retry_policy=llm_retry,
                    )
                )

            executed_results = await asyncio.gather(*tasks) if tasks else []
            # Preserve all parallel tool_results inside a single user turn!
            pending_results = list(executed_results) + immediate_rejections

        raise ApplicationError("Agent exceeded 40-turn hard safety cap", non_retryable=True)
```

---

## 7. Safe Deployment Versioning & Saga Compensations

### 7.1 Versioning Live Sleeping Workflows

Suppose 1,200 agent workflows are currently sleeping inside `wait_condition` awaiting Monday-morning manager approval, and on Sunday night you deploy a code change adding an extra pre-flight validation Activity inside the loop. When a sleeping workflow wakes up on Monday and replays its Friday history against Sunday's code, the Activity sequence no longer matches Friday's recorded history—triggering `NonDeterministicError`!

Production teams prevent replay divergence via two mechanisms:
1. **Worker Versioning (Build ID Pinning — Preferred)**: Pin running workflows to the container image Build ID (`v2026.11.24`) that started them while routing *new* workflow executions to `v2026.11.25`, draining old workers once in-flight trajectories complete.
2. **Explicit Patch Gates (`workflow.patched`)**: When migrating ultra-long-lived workflows onto new workers, guard control-flow changes explicitly:
   ```python
   if workflow.patched("add-preflight-compliance-check-v1"):
       await workflow.execute_activity(
           run_compliance_check,
           args=[params.tenant_id],
           start_to_close_timeout=timedelta(seconds=15),
       )
   ```

### 7.2 Saga Compensations for Partial Multi-System Mutations

When an agent executes a composite business transaction across heterogeneous APIs—Step A reserves cloud quota, Step B provisions an RDS instance, and Step C fails permanently on IAM policy validation—durable execution alone cannot magically "undo" Steps A and B. Implement a deterministic **Saga Compensation Stack**:

- Maintain `compensations: list[CompensationAction] = []` inside Workflow state.
- Immediately after each mutating Activity succeeds, push its inverse Activity (`release_cloud_quota`, `delete_rds_instance`) with its deterministic rollback idempotency key onto `compensations`.
- If an unrecoverable `ApplicationError` or human abort fires, iterate `reversed(compensations)` inside `try ... except` compensation blocks before marking the workflow failed.

With crash-proof orchestration and exactly-once external tool invocation established, the next critical gap is **what happens when the tool itself executes untrusted code, shell commands, or SQL generated by the model**. Proceed to **[03-SECURE-CODE-SANDBOXES-MICROVMS.md](03-SECURE-CODE-SANDBOXES-MICROVMS.md)**.
