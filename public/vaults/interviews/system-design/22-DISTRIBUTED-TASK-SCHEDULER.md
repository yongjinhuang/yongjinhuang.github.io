# Design a Distributed Task Scheduler (Temporal / Airflow)

## Table of Contents

1. [Requirements Clarification](#1-requirements-clarification)
2. [API Design](#2-api-design)
3. [Data Model](#3-data-model)
4. [High-Level Architecture](#4-high-level-architecture)
5. [DAG Execution Engine](#5-dag-execution-engine)
6. [Task Queue Architecture](#6-task-queue-architecture)
7. [Exactly-Once Execution](#7-exactly-once-execution)
8. [Retry Strategies](#8-retry-strategies)
9. [Cron Scheduling](#9-cron-scheduling)
10. [Worker Heartbeat and Failure Detection](#10-worker-heartbeat-and-failure-detection)
11. [Task State Machine](#11-task-state-machine)
12. [Durable Execution (Temporal)](#12-durable-execution-temporal)
13. [Saga Pattern for Distributed Transactions](#13-saga-pattern-for-distributed-transactions)
14. [Rate Limiting and Backpressure](#14-rate-limiting-and-backpressure)
15. [Multi-Tenancy and Fair Scheduling](#15-multi-tenancy-and-fair-scheduling)
16. [Scaling Strategy](#16-scaling-strategy)
17. [Comparison: Build vs Buy](#17-comparison-build-vs-buy)
18. [Trade-offs](#18-trade-offs)
19. [Common Interview Follow-ups](#19-common-interview-follow-ups)

---

## 1. Requirements Clarification

### Functional Requirements

| Category                       | Requirements                                                                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Workflow Definition**        | Define workflows as code (Temporal) or DAG configs (Airflow); support sequential, parallel, and conditional task execution; version workflows |
| **Task Scheduling**            | One-time tasks, cron-based recurring tasks, event-triggered tasks, dependency-based triggers                                                  |
| **Task Execution**             | Execute arbitrary code units (Python, Go, Java, etc.); pass inputs/outputs between tasks; support task timeouts                               |
| **Dependency Resolution**      | DAG-based dependency graph; tasks wait for upstream tasks to complete; fan-out and fan-in patterns                                            |
| **Retry & Error Handling**     | Configurable retry policies (fixed, exponential backoff, jitter); dead letter queue for permanently failed tasks                              |
| **Monitoring & Observability** | Real-time task status; workflow execution history; task logs; alerting on failures                                                            |
| **Workflow Control**           | Pause, resume, cancel, and manually retry workflows; backfill historical runs                                                                 |
| **Multi-tenancy**              | Namespace/tenant isolation; resource quotas per tenant; RBAC                                                                                  |

### Non-Functional Requirements

| Requirement                  | Target                                                   |
| ---------------------------- | -------------------------------------------------------- |
| Throughput                   | 10,000+ tasks/minute (167 tasks/sec)                     |
| Schedule-to-dispatch latency | < 1 second                                               |
| Availability                 | 99.99% (52 minutes downtime/year)                        |
| Durability                   | Zero task loss; all state persisted before execution     |
| Exactly-once semantics       | Critical workflows must not execute twice                |
| Scalability                  | Horizontal scaling of workers; 10K concurrent workflows  |
| Task execution latency       | < 100ms overhead added by scheduler                      |
| Audit trail                  | Immutable history of all workflow/task state transitions |

### Scale Estimates

```
Workflows:             10,000 concurrent active workflows
Tasks per workflow:    avg 20 tasks (range: 1-1000)
Task execution time:   avg 30 seconds (range: 100ms to 24 hours)
Total active tasks:    10,000 * 20 = 200,000 concurrent tasks

Task throughput:
  1M tasks/day / 86,400 sec = 11.6 tasks/sec avg
  Peak (10x):                  116 tasks/sec
  Burst (100x):                1,160 tasks/sec

Workflow definitions:   50,000 unique workflow types
Workers:                5,000 worker nodes (avg 40 concurrent tasks each)
Cron schedules:         100,000 active cron schedules
```

### Back-of-Envelope Calculations

```
+------------------------------+-------------------+---------------------+
| Metric                       | Average           | Peak                |
+------------------------------+-------------------+---------------------+
| Tasks dispatched/sec         | 11.6              | 116                 |
| Concurrent workflows         | 10,000            | 50,000              |
| Task state transitions/sec   | ~50               | 500                 |
| Heartbeats/sec (5K workers)  | 5,000 (1/sec ea.) | 5,000               |
| DB writes/sec (state changes)| 100               | 1,000               |
| Storage per workflow run     | ~10 KB            | --                  |
| Daily storage                | 1M * 10 KB = 10 GB| --                  |
| Retention (90 days)          | 900 GB            | --                  |
+------------------------------+-------------------+---------------------+
```

---

## 2. API Design

### Workflow Management

```
POST   /api/v1/namespaces/{namespace}/workflows
       Start a new workflow execution

GET    /api/v1/namespaces/{namespace}/workflows/{workflow_id}
       Get workflow execution details and current status

DELETE /api/v1/namespaces/{namespace}/workflows/{workflow_id}
       Cancel a running workflow

POST   /api/v1/namespaces/{namespace}/workflows/{workflow_id}/signal
       Send a signal event to a running workflow

POST   /api/v1/namespaces/{namespace}/workflows/{workflow_id}/query
       Query current state of a running workflow

GET    /api/v1/namespaces/{namespace}/workflows
       List workflows with filters (status, type, time range)

POST   /api/v1/namespaces/{namespace}/workflows/{workflow_id}/retry
       Retry a failed workflow from the point of failure
```

### Task Management

```
GET    /api/v1/namespaces/{namespace}/workflows/{workflow_id}/tasks
       List all tasks within a workflow execution

GET    /api/v1/namespaces/{namespace}/workflows/{workflow_id}/tasks/{task_id}
       Get task details, inputs, outputs, and logs

POST   /api/v1/namespaces/{namespace}/workflows/{workflow_id}/tasks/{task_id}/retry
       Manually retry a specific failed task

POST   /api/v1/namespaces/{namespace}/tasks/poll
       Worker polls for available tasks (long-polling, 20s timeout)

POST   /api/v1/namespaces/{namespace}/tasks/{task_token}/complete
       Worker reports task completion with output payload

POST   /api/v1/namespaces/{namespace}/tasks/{task_token}/fail
       Worker reports task failure with error details

POST   /api/v1/namespaces/{namespace}/tasks/{task_token}/heartbeat
       Worker sends heartbeat to indicate task is still running
```

### Schedule Management

```
POST   /api/v1/namespaces/{namespace}/schedules
       Create a cron schedule for a workflow

GET    /api/v1/namespaces/{namespace}/schedules/{schedule_id}
       Get schedule configuration and next run times

PUT    /api/v1/namespaces/{namespace}/schedules/{schedule_id}
       Update schedule (cron expression, workflow inputs, policy)

DELETE /api/v1/namespaces/{namespace}/schedules/{schedule_id}
       Pause or delete a schedule

POST   /api/v1/namespaces/{namespace}/schedules/{schedule_id}/trigger
       Manually trigger a scheduled workflow immediately

GET    /api/v1/namespaces/{namespace}/schedules/{schedule_id}/history
       List recent executions triggered by this schedule
```

### Request / Response Examples

```json
// POST /api/v1/namespaces/prod/workflows
// Request
{
  "workflow_type": "order-fulfillment",
  "workflow_id": "order-12345",      // idempotency key
  "task_queue": "fulfillment-workers",
  "input": {
    "order_id": "12345",
    "customer_id": "cust-789",
    "items": [{"sku": "ABC", "qty": 2}]
  },
  "execution_timeout": "PT24H",       // ISO 8601 duration
  "retry_policy": {
    "max_attempts": 3,
    "initial_interval": "PT5S",
    "backoff_coefficient": 2.0,
    "max_interval": "PT5M"
  },
  "memo": {"priority": "high"}
}

// Response
{
  "workflow_id": "order-12345",
  "run_id": "run-a1b2c3d4",
  "status": "RUNNING",
  "started_at": "2026-03-01T10:00:00Z",
  "namespace": "prod"
}
```

---

## 3. Data Model

### Workflow Definition Table

```sql
CREATE TABLE workflow_definitions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  namespace_id  UUID NOT NULL REFERENCES namespaces(id),
  workflow_type VARCHAR(255) NOT NULL,
  version       INT NOT NULL DEFAULT 1,
  definition    JSONB NOT NULL,       -- DAG structure or code reference
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  created_by    VARCHAR(255),

  UNIQUE(namespace_id, workflow_type, version)
);
```

### Workflow Execution Table

```sql
CREATE TABLE workflow_executions (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  namespace_id         UUID NOT NULL REFERENCES namespaces(id),
  workflow_id          VARCHAR(255) NOT NULL,  -- user-provided idempotency key
  run_id               UUID NOT NULL UNIQUE,
  workflow_type        VARCHAR(255) NOT NULL,
  task_queue           VARCHAR(255) NOT NULL,
  status               VARCHAR(50) NOT NULL,   -- RUNNING, COMPLETED, FAILED, CANCELLED, TIMED_OUT
  input                JSONB,
  result               JSONB,
  error                TEXT,
  memo                 JSONB,
  search_attributes    JSONB,
  execution_timeout    INTERVAL,
  started_at           TIMESTAMPTZ DEFAULT NOW(),
  closed_at            TIMESTAMPTZ,
  parent_workflow_id   UUID REFERENCES workflow_executions(id),

  INDEX idx_namespace_status (namespace_id, status),
  INDEX idx_workflow_id (namespace_id, workflow_id),
  INDEX idx_task_queue (task_queue, status),
  INDEX idx_started_at (started_at),
  UNIQUE(namespace_id, workflow_id)               -- enforce one active run per workflow_id
);
```

### Task / Activity Table

```sql
CREATE TABLE tasks (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_run_id   UUID NOT NULL REFERENCES workflow_executions(id),
  task_type         VARCHAR(255) NOT NULL,
  task_queue        VARCHAR(255) NOT NULL,
  sequence_number   INT NOT NULL,           -- position in workflow history
  status            VARCHAR(50) NOT NULL,   -- PENDING, SCHEDULED, RUNNING, SUCCESS, FAILED, TIMED_OUT
  priority          INT DEFAULT 0,          -- higher = more urgent
  input             JSONB,
  output            JSONB,
  error             TEXT,
  attempt           INT DEFAULT 1,
  max_attempts      INT DEFAULT 3,
  retry_policy      JSONB,
  scheduled_at      TIMESTAMPTZ,
  started_at        TIMESTAMPTZ,
  completed_at      TIMESTAMPTZ,
  timeout           INTERVAL DEFAULT '30 minutes',
  worker_id         VARCHAR(255),           -- which worker is executing
  task_token        VARCHAR(512) UNIQUE,    -- opaque token for worker callbacks
  heartbeat_at      TIMESTAMPTZ,

  INDEX idx_workflow_run (workflow_run_id),
  INDEX idx_task_queue_status (task_queue, status, priority DESC),
  INDEX idx_scheduled_at (status, scheduled_at),
  INDEX idx_heartbeat (status, heartbeat_at)
);
```

### Workflow Event History Table

```sql
-- Temporal-style: append-only event log for durable execution
CREATE TABLE workflow_events (
  id              BIGSERIAL PRIMARY KEY,
  workflow_run_id UUID NOT NULL REFERENCES workflow_executions(id),
  sequence_number INT NOT NULL,
  event_type      VARCHAR(100) NOT NULL,    -- WORKFLOW_STARTED, TASK_SCHEDULED, TASK_STARTED, etc.
  attributes      JSONB NOT NULL,           -- event-specific payload
  timestamp       TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(workflow_run_id, sequence_number),
  INDEX idx_workflow_events (workflow_run_id, sequence_number)
);
```

### Schedule Table

```sql
CREATE TABLE schedules (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  namespace_id      UUID NOT NULL REFERENCES namespaces(id),
  name              VARCHAR(255) NOT NULL,
  workflow_type     VARCHAR(255) NOT NULL,
  task_queue        VARCHAR(255) NOT NULL,
  cron_expression   VARCHAR(100),           -- "0 9 * * MON-FRI"
  timezone          VARCHAR(100) DEFAULT 'UTC',
  workflow_input    JSONB,
  retry_policy      JSONB,
  overlap_policy    VARCHAR(50) DEFAULT 'SKIP',  -- SKIP, ALLOW, BUFFER, CANCEL_OTHER
  catchup_window    INTERVAL DEFAULT '1 hour',
  is_paused         BOOLEAN DEFAULT FALSE,
  last_triggered_at TIMESTAMPTZ,
  next_trigger_at   TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(namespace_id, name),
  INDEX idx_next_trigger (is_paused, next_trigger_at)
);
```

### Namespace / Tenant Table

```sql
CREATE TABLE namespaces (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name               VARCHAR(255) UNIQUE NOT NULL,
  description        TEXT,
  retention_days     INT DEFAULT 90,
  max_concurrent_wf  INT DEFAULT 10000,       -- quota: max concurrent workflows
  max_tasks_per_sec  INT DEFAULT 1000,        -- quota: rate limit
  global_search      BOOLEAN DEFAULT FALSE,
  created_at         TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 4. High-Level Architecture

```html preview title="High-Level Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Level Architecture</title>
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
      --motion-total: 4480ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1472" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-0-0-title 22-distributed-task-scheduler-0-0-desc">
        <title id="22-distributed-task-scheduler-0-0-title">High-Level Architecture</title>
        <desc id="22-distributed-task-scheduler-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Web UI (Dashboard), CLI / SDK (Python/Go/JS), REST API Clients, gRPC API Clients and 12 related components.</desc>
        <defs>
          <pattern id="22-distributed-task-scheduler-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="22-distributed-task-scheduler-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="22-distributed-task-scheduler-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="22-distributed-task-scheduler-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="22-distributed-task-scheduler-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#22-distributed-task-scheduler-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 164,112 V 124 Q 164,132 172,132 H 408 Q 416,132 416,140 V 224" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#22-distributed-task-scheduler-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 394,112 V 140 Q 394,148 402,148 H 410 a 6,6 0 0,1 12,0 H 451 Q 459,148 459,156 V 224" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 616,112 V 156 Q 616,164 608,164 H 509 Q 501,164 501,172 V 224" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 808,112 V 172 Q 808,180 800,180 H 552 Q 544,180 544,188 V 224" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 445,308 V 320 Q 445,328 437,328 H 362 Q 354,328 354,336 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,308 V 336 Q 515,344 523,344 H 594 Q 602,344 602,352 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 358,456 V 468 Q 358,476 366,476 H 443 Q 451,476 451,484 V 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 606,456 V 484 Q 606,492 598,492 H 533 Q 525,492 525,500 V 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 425,636 V 648 Q 425,656 417,656 H 288 Q 280,656 280,664 V 732" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,636 V 672 H 484 V 732" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 535,636 V 680 Q 535,688 543,688 H 676 Q 684,688 684,696 V 732" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 243,800 V 812 Q 243,820 235,820 H 228 Q 220,820 220,828 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 284,800 V 828 Q 284,836 292,836 H 446 Q 454,836 454,844 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 325,800 V 844 Q 325,852 333,852 H 448 a 6,6 0 0,1 12,0 H 652 Q 660,852 660,860 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 441,800 V 860 Q 441,868 433,868 H 274 Q 266,868 266,876 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,800 V 876 Q 476,884 484,884 H 485 Q 493,884 493,892 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 511,800 V 892 Q 511,900 519,900 H 654 a 6,6 0 0,1 12,0 H 694 Q 702,900 702,908 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 649,800 V 908 Q 649,916 641,916 H 499 a 6,6 0 0,0 -12,0 H 460 a 6,6 0 0,0 -12,0 H 320 Q 312,916 312,924 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,800 V 924 Q 688,932 680,932 H 666 a 6,6 0 0,0 -12,0 H 540 Q 532,932 532,940 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 727,800 V 940 Q 727,948 735,948 H 736 Q 744,948 744,956 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 270,1060 V 1072 Q 270,1080 278,1080 H 417 Q 425,1080 425,1088 V 1156" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,1060 V 1092 Q 488,1096 484,1096 H 484 Q 480,1096 480,1100 V 1156" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 706,1060 V 1104 Q 706,1112 698,1112 H 543 Q 535,1112 535,1120 V 1156" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,1240 V 1255 Q 472,1260 477,1260 H 477 Q 482,1260 482,1265 V 1304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 164,112 V 124 Q 164,132 172,132 H 408 Q 416,132 416,140 V 224"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web UI (Dashboard), CLI / SDK (Python/Go/JS), REST API Clients">
          <rect class="dd-mask" x="80" y="48" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="80" y="48" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="88" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="102" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web UI (Dashboard)</text>
          <rect class="dd-mask" x="288" y="48" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="288" y="48" width="212" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="296" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="312" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CLI / SDK (Python/Go/JS)</text>
          <rect class="dd-mask" x="540" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="540" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="548" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="564" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="616" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">REST API Clients</text>
          <rect class="dd-mask" x="732" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="732" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="740" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="756" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="808" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">gRPC API Clients</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway">
          <rect class="dd-mask" x="368" y="224" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="224" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="230" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="392" y="239" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="263" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="480" y="281" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Auth (JWT/OIDC) | Rate Limiting |</text>
          <text class="dd-txt-muted" x="480" y="294" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Routing | Namespace Dispatch</text>
          <text class="dd-wm-accent" x="584" y="302" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Frontend Service, Backend Service">
          <rect class="dd-mask" x="252" y="388" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="252" y="388" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="260" y="394" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="274" y="403" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="354" y="425" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Frontend Service</text>
          <text class="dd-txt-muted" x="354" y="443" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(workflow CRUD, schedule mgmt)</text>
          <rect class="dd-mask" x="496" y="388" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="496" y="388" width="212" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="504" y="394" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="520" y="403" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="602" y="425" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Backend Service</text>
          <text class="dd-txt-muted" x="602" y="443" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(worker polling, task dispatch)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Scheduler Service (HA Cluster)">
          <rect class="dd-mask" x="364" y="536" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="536" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="542" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="386" y="551" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="480" y="575" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scheduler Service (HA</text>
          <text class="dd-txt-ink" x="480" y="590" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cluster)</text>
          <text class="dd-txt-muted" x="480" y="608" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cron Trigger | Dependency Resolver</text>
          <text class="dd-txt-muted" x="480" y="621" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(DAG) | Leader Elector (etcd) · Time…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: High Priority Queue, Normal Queue, Low Priority Queue">
          <rect class="dd-mask" x="192" y="732" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="192" y="732" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="200" y="738" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="218" y="747" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="280" y="769" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">High Priority Queue</text>
          <text class="dd-txt-muted" x="280" y="787" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis/Kafka)</text>
          <rect class="dd-mask" x="408" y="732" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="408" y="732" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="416" y="738" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="434" y="747" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="484" y="769" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Normal Queue</text>
          <text class="dd-txt-muted" x="484" y="787" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis/Kafka)</text>
          <rect class="dd-mask" x="600" y="732" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="600" y="732" width="168" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="608" y="738" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="626" y="747" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="684" y="769" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Low Priority Queue</text>
          <text class="dd-txt-muted" x="684" y="787" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis/Kafka)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Worker Pool A (Python), Worker Pool B (Go), Worker Pool C (Java)">
          <rect class="dd-mask" x="168" y="992" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="168" y="992" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="176" y="998" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="192" y="1007" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="266" y="1029" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Pool A (Python)</text>
          <text class="dd-txt-muted" x="266" y="1047" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[W1][W2][W3]</text>
          <rect class="dd-mask" x="404" y="992" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="992" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="998" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="1007" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="488" y="1029" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Pool B (Go)</text>
          <text class="dd-txt-muted" x="488" y="1047" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[W4][W5][W6]</text>
          <rect class="dd-mask" x="612" y="992" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="992" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="620" y="998" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="636" y="1007" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="702" y="1029" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Pool C (Java)</text>
          <text class="dd-txt-muted" x="702" y="1047" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[W7][W8][W9]</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Persistence Layer">
          <rect class="dd-mask" x="364" y="1156" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="1156" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="1162" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="1171" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="1195" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Persistence Layer</text>
          <text class="dd-txt-muted" x="480" y="1213" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL (state, history,</text>
          <text class="dd-txt-muted" x="480" y="1226" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">schedules) | Redis (queues, locks)…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Observability">
          <rect class="dd-mask" x="376" y="1304" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="376" y="1304" width="212" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="384" y="1310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="402" y="1319" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="482" y="1343" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Observability</text>
          <text class="dd-txt-muted" x="482" y="1361" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Prometheus (metrics) | Jaeger</text>
          <text class="dd-txt-muted" x="482" y="1374" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(traces) | Grafana (dashboards)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1420" x2="920" y2="1420" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1436" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1448" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1456" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1448" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1456" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="1448" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1456" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="385" y="1448" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1456" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-store" x="505" y="1448" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1456" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

### Scheduler Service HA with Leader Election

```
+-------------------+     etcd heartbeat      +-------------------+
|  Scheduler Node 1 |<----------------------->|  Scheduler Node 2 |
|  (LEADER)         |                         |  (STANDBY)        |
|                   |    etcd distributed     |                   |
|  - runs cron loop |         lock            |  - watches leader |
|  - dispatches     |<----------------------->|  - ready to take  |
|    tasks          |                         |    over in < 5s   |
|  - monitors       |                         |                   |
+-------------------+     +----------+        +-------------------+
                           |   etcd   |
                           | cluster  |
                           +----------+
```

---

## 5. DAG Execution Engine

### DAG Structure and Topological Sort

A workflow is modeled as a Directed Acyclic Graph (DAG) where:

- **Nodes** = individual tasks/activities
- **Edges** = dependencies (A -> B means B depends on A)

```html preview title="DAG Structure and Topological Sort"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DAG Structure and Topological Sort</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>DAG Structure and Topological Sort</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 632" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-1-1-title 22-distributed-task-scheduler-1-1-desc">
        <title id="22-distributed-task-scheduler-1-1-title">DAG Structure and Topological Sort</title>
        <desc id="22-distributed-task-scheduler-1-1-desc">Architecture diagram for DAG Structure and Topological Sort illustrating relationships across validate_order (no dependencies), charge_customer, reserve_inventory, ship_order and 2 related components.</desc>
        <defs>
          <pattern id="22-distributed-task-scheduler-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="22-distributed-task-scheduler-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="22-distributed-task-scheduler-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="22-distributed-task-scheduler-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="22-distributed-task-scheduler-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#22-distributed-task-scheduler-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 457,116 V 128 Q 457,136 449,136 H 388 Q 380,136 380,144 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 503,116 V 144 Q 503,152 511,152 H 568 Q 576,152 576,160 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 384,260 V 272 Q 384,280 392,280 H 453 Q 461,280 461,288 V 340" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#22-distributed-task-scheduler-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 580,260 V 288 Q 580,296 572,296 H 515 Q 507,296 507,304 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 453,404 V 416 Q 453,424 445,424 H 396 Q 388,424 388,432 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 499,404 V 432 Q 499,440 507,440 H 576 Q 584,440 584,448 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 384,260 V 272 Q 384,280 392,280 H 453 Q 461,280 461,288 V 340"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: validate_order">
          <rect class="dd-mask" x="404" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">validate_order</text>
          <text class="dd-txt-muted" x="480" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(no dependencies)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: charge_customer, reserve_inventory">
          <rect class="dd-mask" x="304" y="196" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="304" y="196" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="312" y="202" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="330" y="211" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="380" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">charge_customer</text>
          <rect class="dd-mask" x="496" y="196" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="196" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="202" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">reserve_inventory</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ship_order">
          <rect class="dd-mask" x="404" y="340" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="340" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="346" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="355" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ship_order</text>
          <text class="dd-wm-accent" x="548" y="398" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: send_confirm_email, update_analytics">
          <rect class="dd-mask" x="300" y="484" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="484" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">send_confirm_email</text>
          <rect class="dd-mask" x="508" y="484" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="484" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="530" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="584" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">update_analytics</text>
        </g>
        <line class="dd-rule" x1="40" y1="580" x2="920" y2="580" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="596" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="608" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="616" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="608" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="616" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="608" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="616" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Topological Sort Algorithm (Kahn's Algorithm)

```python
from collections import defaultdict, deque
from typing import List, Dict, Set

class DAGExecutionEngine:
    def __init__(self, tasks: List[dict], dependencies: List[tuple]):
        # tasks: [{"id": "A", "type": "validate_order"}, ...]
        # dependencies: [("A", "B"), ...] means B depends on A
        self.tasks = {t["id"]: t for t in tasks}
        self.dependents = defaultdict(set)    # A -> {B, C} (who depends on A)
        self.prerequisites = defaultdict(set) # B -> {A} (what B needs)
        self.in_degree = defaultdict(int)

        for (upstream, downstream) in dependencies:
            self.dependents[upstream].add(downstream)
            self.prerequisites[downstream].add(upstream)
            self.in_degree[downstream] += 1

        # Initialize with tasks that have no prerequisites
        for task_id in self.tasks:
            if self.in_degree[task_id] == 0:
                self.in_degree[task_id] = 0  # ensure key exists

    def get_runnable_tasks(self, completed: Set[str]) -> List[str]:
        """Return all tasks whose prerequisites are satisfied."""
        runnable = []
        for task_id in self.tasks:
            prereqs = self.prerequisites[task_id]
            if prereqs.issubset(completed) and task_id not in completed:
                runnable.append(task_id)
        return runnable

    def topological_order(self) -> List[str]:
        """Returns one valid execution order via Kahn's algorithm."""
        in_degree = dict(self.in_degree)
        queue = deque([t for t in self.tasks if in_degree[t] == 0])
        order = []

        while queue:
            task = queue.popleft()
            order.append(task)
            for dependent in self.dependents[task]:
                in_degree[dependent] -= 1
                if in_degree[dependent] == 0:
                    queue.append(dependent)

        if len(order) != len(self.tasks):
            raise ValueError("Cycle detected in DAG!")
        return order

    def on_task_complete(self, task_id: str, completed: Set[str]) -> List[str]:
        """Called when a task finishes. Returns newly runnable tasks."""
        completed.add(task_id)
        newly_runnable = []
        for dependent in self.dependents[task_id]:
            if self.prerequisites[dependent].issubset(completed):
                newly_runnable.append(dependent)
        return newly_runnable
```

### Parallel Execution Model

```
Time  0s:  [validate_order]                          <- depth 0 (no deps)
Time  5s:  [charge_customer] [reserve_inventory]     <- depth 1 (parallel)
Time 15s:  [ship_order]                              <- depth 2 (fan-in: waits for both)
Time 25s:  [send_confirm_email] [update_analytics]   <- depth 3 (parallel)

Total wall-clock time: 25s (vs ~50s sequential)
```

### Framework Comparison: Temporal vs Airflow vs Celery

| Feature                     | Temporal                                                    | Apache Airflow                         | Celery                          |
| --------------------------- | ----------------------------------------------------------- | -------------------------------------- | ------------------------------- |
| **Paradigm**                | Workflow-as-code (durable execution)                        | DAG-as-config (Python)                 | Task queue with chains          |
| **Workflow definition**     | Code (Go, Python, Java, TS)                                 | Python DAG files                       | Python decorators               |
| **State management**        | Event sourcing (replay)                                     | DB-backed (task instances)             | Stateless (results in Redis/DB) |
| **Durability**              | Built-in (event history)                                    | Requires careful DB setup              | Best-effort unless configured   |
| **Exactly-once**            | Yes (via idempotent SDK)                                    | Partial (idempotency not automatic)    | No (at-least-once by default)   |
| **Long-running workflows**  | Excellent (months/years)                                    | Poor (scheduler loop restarts)         | Poor (task timeouts)            |
| **Dynamic task generation** | Native (dynamic activities)                                 | Limited (dynamic task mapping in 2.3+) | Yes (chains, chords)            |
| **Visibility/UI**           | Temporal Web                                                | Airflow Web UI                         | Flower (basic)                  |
| **Versioning**              | Built-in workflow versioning                                | Limited                                | None                            |
| **Scale (tasks/sec)**       | 10K+                                                        | ~100-500                               | 10K+ (with proper broker)       |
| **Operational complexity**  | Medium (managed: Temporal Cloud)                            | High (scheduler, workers, DB)          | Low-Medium                      |
| **Best for**                | Microservice orchestration, long-running business processes | Batch ETL pipelines, data engineering  | Simple async task processing    |

### Workflow-as-Code (Temporal) vs DAG-as-Config (Airflow)

```python
# ===== TEMPORAL: Workflow-as-Code =====
# Looks like regular code; Temporal handles durability via event replay

@workflow.defn
class OrderFulfillmentWorkflow:
    @workflow.run
    async def run(self, order: OrderInput) -> OrderResult:
        # Each activity call is automatically retried and durable
        validated = await workflow.execute_activity(
            validate_order,
            order,
            start_to_close_timeout=timedelta(seconds=30)
        )

        # True parallel execution - just use asyncio
        charge_result, reserve_result = await asyncio.gather(
            workflow.execute_activity(charge_customer, validated),
            workflow.execute_activity(reserve_inventory, validated)
        )

        # Conditional logic is just Python
        if charge_result.success and reserve_result.success:
            await workflow.execute_activity(ship_order, order)
            await asyncio.gather(
                workflow.execute_activity(send_confirmation, order),
                workflow.execute_activity(update_analytics, order)
            )
        else:
            await workflow.execute_activity(issue_refund, charge_result)

        return OrderResult(status="completed")
```

```python
# ===== AIRFLOW: DAG-as-Config =====
# Declarative graph structure; scheduler evaluates it periodically

from airflow import DAG
from airflow.operators.python import PythonOperator
from datetime import datetime, timedelta

with DAG(
    dag_id="order_fulfillment",
    schedule_interval="@daily",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    default_args={"retries": 3, "retry_delay": timedelta(minutes=5)}
) as dag:

    validate   = PythonOperator(task_id="validate_order",    python_callable=validate_fn)
    charge     = PythonOperator(task_id="charge_customer",   python_callable=charge_fn)
    reserve    = PythonOperator(task_id="reserve_inventory", python_callable=reserve_fn)
    ship       = PythonOperator(task_id="ship_order",        python_callable=ship_fn)
    email      = PythonOperator(task_id="send_email",        python_callable=email_fn)
    analytics  = PythonOperator(task_id="update_analytics",  python_callable=analytics_fn)

    # Define dependency graph
    validate >> [charge, reserve]     # fan-out: parallel
    [charge, reserve] >> ship         # fan-in: wait for both
    ship >> [email, analytics]        # fan-out: parallel
```

---

## 6. Task Queue Architecture

### Queue Design

```html preview title="Queue Design"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Queue Design</title>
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
    <h1>Queue Design</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 544" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-2-2-title 22-distributed-task-scheduler-2-2-desc">
        <title id="22-distributed-task-scheduler-2-2-title">Queue Design</title>
        <desc id="22-distributed-task-scheduler-2-2-desc">Architecture diagram for Queue Design illustrating relationships across Scheduler, Queue Router (routes by task_type, tenant, priority), Priority HIGH Queue (Redis ZSET), Priority NORMAL Queue (Redis ZSET) and 3 related </desc>
        <defs>
          <pattern id="22-distributed-task-scheduler-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="22-distributed-task-scheduler-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="22-distributed-task-scheduler-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="22-distributed-task-scheduler-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="22-distributed-task-scheduler-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#22-distributed-task-scheduler-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 356,120 V 148 Q 356,152 352,152 H 352 Q 348,152 348,156 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#22-distributed-task-scheduler-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 305,296 V 308 Q 305,316 297,316 H 272 Q 264,316 264,324 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 352,296 V 324 Q 352,332 360,332 H 478 Q 486,332 486,340 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 399,296 V 340 Q 399,348 407,348 H 480 a 6,6 0 0,1 12,0 H 696 Q 704,348 704,356 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 578,132 V 160 Q 578,168 586,168 H 592 Q 600,168 600,176 V 220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 356,120 V 148 Q 356,152 352,152 H 352 Q 348,152 348,156 V 212"/>
        <rect class="dd-mask" x="356" y="176" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="406" y="185" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ENQUEUE(TASK, P…</text>
        <rect class="dd-mask" x="608" y="188" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="658" y="197" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MOVED TO MAIN Q…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Scheduler, Delayed Task Queue">
          <rect class="dd-mask" x="280" y="56" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="56" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="62" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="302" y="71" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="356" y="99" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scheduler</text>
          <rect class="dd-mask" x="472" y="48" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="472" y="48" width="212" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="480" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="498" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="578" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delayed Task Queue</text>
          <text class="dd-txt-muted" x="578" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis ZSET, score = execute_at</text>
          <text class="dd-txt-muted" x="578" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">epoch)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Queue Router, Scheduler Loop">
          <rect class="dd-mask" x="248" y="212" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="248" y="212" width="200" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="256" y="218" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="274" y="227" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="348" y="251" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Queue Router</text>
          <text class="dd-txt-muted" x="348" y="269" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(routes by task_type, tenant,</text>
          <text class="dd-txt-muted" x="348" y="282" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">priority)</text>
          <text class="dd-wm-accent" x="440" y="290" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="488" y="220" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="220" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="226" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="235" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="600" y="257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scheduler Loop</text>
          <text class="dd-txt-muted" x="600" y="275" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(polls delayed queue every 100ms)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Priority HIGH Queue, Priority NORMAL Queue, Priority LOW Queue">
          <rect class="dd-mask" x="176" y="392" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="176" y="392" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="184" y="398" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="202" y="407" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="264" y="429" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority HIGH Queue</text>
          <text class="dd-txt-muted" x="264" y="447" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis ZSET)</text>
          <rect class="dd-mask" x="392" y="392" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="392" y="392" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="400" y="398" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="418" y="407" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="486" y="429" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority NORMAL Queue</text>
          <text class="dd-txt-muted" x="486" y="447" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis ZSET)</text>
          <rect class="dd-mask" x="620" y="392" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="620" y="392" width="168" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="628" y="398" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="646" y="407" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="704" y="429" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority LOW Queue</text>
          <text class="dd-txt-muted" x="704" y="447" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis ZSET)</text>
        </g>
        <line class="dd-rule" x1="40" y1="492" x2="920" y2="492" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="508" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="520" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="520" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="520" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Redis-backed Priority Queue

```python
import redis
import json
import time
from dataclasses import dataclass

class TaskQueue:
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
        self.QUEUE_KEY = "tasks:{task_queue}:{priority}"
        self.DELAYED_KEY = "tasks:delayed"
        self.INFLIGHT_KEY = "tasks:inflight"

    VALID_PRIORITIES = ("high", "normal", "low")

    def enqueue(self, task: dict, queue: str, priority: str = "normal",
                delay_seconds: float = 0) -> str:
        if priority not in self.VALID_PRIORITIES:
            raise ValueError(f"Invalid priority '{priority}'; expected one of {self.VALID_PRIORITIES}")
        task_payload = {**task, "queue": queue, "priority": priority}
        task_json = json.dumps(task_payload)
        if delay_seconds > 0:
            execute_at = time.time() + delay_seconds
            self.redis.zadd(self.DELAYED_KEY, {task_json: execute_at})
        else:
            # FIFO ordering within the dedicated priority ZSET key
            key = self.QUEUE_KEY.format(task_queue=queue, priority=priority)
            self.redis.zadd(key, {task_json: time.time()})
        return task["id"]

    def dequeue(self, queue: str, worker_id: str) -> dict | None:
        # Try high priority first, then normal, then low
        for priority in ["high", "normal", "low"]:
            key = self.QUEUE_KEY.format(task_queue=queue, priority=priority)
            # Atomic pop-and-track with Lua script for exactly-once dequeue
            result = self.redis.zpopmin(key, 1)
            if result:
                task_json, _ = result[0]
                task = json.loads(task_json)
                # Track in-flight with expiry (heartbeat timeout)
                inflight_key = f"{self.INFLIGHT_KEY}:{task['id']}"
                self.redis.setex(inflight_key, 60, json.dumps({
                    "task": task,
                    "worker_id": worker_id,
                    "claimed_at": time.time()
                }))
                return task
        return None

    def process_delayed_queue(self):
        """Move eligible delayed tasks to main queue. Run every 100ms."""
        now = time.time()
        # Fetch all tasks with score <= now
        tasks = self.redis.zrangebyscore(self.DELAYED_KEY, 0, now, withscores=False)
        for task_json in tasks:
            task = json.loads(task_json)
            # Atomic: remove from delayed, add to main queue
            pipe = self.redis.pipeline()
            pipe.zrem(self.DELAYED_KEY, task_json)
            pipe.zadd(
                self.QUEUE_KEY.format(
                    task_queue=task["queue"],
                    priority=task.get("priority", "normal")
                ),
                {task_json: time.time()}
            )
            pipe.execute()
```

### Worker Pool Architecture

```
+------------------------------------------------------------------+
|                        WORKER POOL                                |
+------------------------------------------------------------------+

  +------------+   poll (long-poll, 20s)   +------------------+
  |  Worker 1  |<------------------------->|   Task Queue     |
  |            |                           |   (Redis/Kafka)  |
  |  Goroutine |   heartbeat every 10s     |                  |
  |  pool: 40  |-------------------------->|                  |
  |  slots     |                           +------------------+
  +------------+
  +------------+
  |  Worker 2  |   auto-scale via          +------------------+
  |            |   HPA (k8s) or            |  Scheduler       |
  |  slots: 40 |   queue depth metric ---->|  (monitors queue |
  +------------+                           |  depth, scales   |
  +------------+                           |  workers)        |
  |  Worker N  |                           +------------------+
  |            |
  +------------+

  Worker Registration:
  - On startup: register in Redis with {worker_id, capabilities, capacity}
  - Continuous: send heartbeat every 10s with current load
  - On shutdown: graceful drain (finish in-flight, stop polling)
```

---

## 7. Exactly-Once Execution

### The Challenge

```
+-------------------+
|   Scheduler       |
|                   |  (1) Enqueue task
|  Task dispatched  +---------------------> Queue
|                   |
+-------------------+
         |
         | (2) Worker dequeues, starts executing
         v
+-------------------+
|   Worker          |
|                   |
|  Executes task    |
|                   |
+-------------------+
         |
         |  CRASH happens here!
         |
         v
  Task ran but completion was not recorded.
  Scheduler thinks task still running.
  After timeout, reschedules --> DOUBLE EXECUTION!
```

### Idempotency Token Strategy

```python
class IdempotentTaskExecutor:
    def __init__(self, db, redis):
        self.db = db
        self.redis = redis

    def execute(self, task_token: str, task_fn, inputs: dict) -> dict:
        # 1. Check if already completed (idempotency check)
        cache_key = f"task:result:{task_token}"
        cached = self.redis.get(cache_key)
        if cached:
            return json.loads(cached)  # Return previously computed result

        # 2. Check DB for completed record
        existing = self.db.query(
            "SELECT output FROM tasks WHERE task_token = $1 AND status = 'SUCCESS'",
            task_token
        )
        if existing:
            result = existing[0]["output"]
            self.redis.setex(cache_key, 3600, json.dumps(result))
            return result

        # 3. Execute the task
        result = task_fn(**inputs)

        # 4. Persist result atomically BEFORE returning to caller
        self.db.execute("""
            UPDATE tasks
            SET status = 'SUCCESS', output = $1, completed_at = NOW()
            WHERE task_token = $2 AND status = 'RUNNING'
        """, json.dumps(result), task_token)

        # 5. Cache result for fast deduplication
        self.redis.setex(cache_key, 3600, json.dumps(result))
        return result
```

### Deduplication via Workflow ID Uniqueness

```sql
-- Enforce: only one active execution per workflow_id per namespace
-- The UNIQUE constraint prevents concurrent duplicate starts

INSERT INTO workflow_executions (namespace_id, workflow_id, run_id, status, ...)
VALUES ($1, $2, gen_random_uuid(), 'RUNNING', ...)
ON CONFLICT (namespace_id, workflow_id) DO NOTHING
RETURNING id;

-- If no row returned, a workflow with this ID already exists.
-- Caller should fetch the existing execution and return its run_id.
```

---

## 8. Retry Strategies

### Strategy Comparison

```
FIXED RETRY (naive):
  Attempt 1 at t=0
  Attempt 2 at t=5s
  Attempt 3 at t=5s     -- thundering herd if many tasks fail simultaneously

EXPONENTIAL BACKOFF:
  Attempt 1 at t=0
  Attempt 2 at t=2s      (base=2, multiplier=2^0 * 2 = 2)
  Attempt 3 at t=6s      (2 + 2^1 * 2 = 6)
  Attempt 4 at t=14s     (6 + 2^2 * 2 = 14)
  Attempt 5 at t=30s     (14 + 2^3 * 2 = 30)
  ... capped at max_interval

EXPONENTIAL BACKOFF + JITTER (recommended):
  Attempt N waits: min(max_interval, base * 2^(n-1)) * random(0.5, 1.5)
  Spreads retries across time to avoid thundering herd

TIMELINE:
t=0s    [TASK]--FAIL
t=2.3s  [TASK]--FAIL    (2s * jitter 1.15)
t=7.8s  [TASK]--FAIL    (4s + 2.3s * jitter 0.88)
t=19.2s [TASK]--FAIL    (8s + 7.8s * jitter 1.42)
t=MAX   [TASK]--FAIL --> DLQ (Dead Letter Queue)
```

### Retry Policy Implementation

```python
import random
import math

@dataclass
class RetryPolicy:
    max_attempts: int = 3
    initial_interval_sec: float = 1.0
    backoff_coefficient: float = 2.0
    max_interval_sec: float = 300.0   # 5 minutes
    jitter_factor: float = 0.2        # +/- 20% jitter
    non_retryable_errors: list = None  # error types that bypass retry

class RetryScheduler:
    def compute_next_retry_delay(self, policy: RetryPolicy, attempt: int) -> float:
        """Returns delay in seconds before next retry attempt."""
        if attempt >= policy.max_attempts:
            return None  # No more retries; send to DLQ

        # Exponential backoff
        backoff = policy.initial_interval_sec * (policy.backoff_coefficient ** (attempt - 1))

        # Cap at max interval
        backoff = min(backoff, policy.max_interval_sec)

        # Add jitter: uniform random in [backoff*(1-jitter), backoff*(1+jitter)]
        jitter = backoff * policy.jitter_factor
        final_delay = backoff + random.uniform(-jitter, jitter)

        return max(0, final_delay)  # ensure non-negative

    def should_retry(self, policy: RetryPolicy, error: Exception, attempt: int) -> bool:
        if attempt >= policy.max_attempts:
            return False
        if policy.non_retryable_errors:
            for err_type in policy.non_retryable_errors:
                if isinstance(error, err_type):
                    return False
        return True
```

### Dead Letter Queue (DLQ)

```
Task fails after max_attempts
         |
         v
  +---------------+
  |      DLQ      |  -- persisted in DB with full error context
  |               |
  | - task_id     |
  | - workflow_id |
  | - error log   |
  | - attempt #   |
  | - inputs      |
  +-------+-------+
          |
          +---> Alert ops team (PagerDuty / Slack)
          |
          +---> Manual retry interface (admin UI)
          |
          +---> Auto-analysis: categorize error type,
                track DLQ growth rate per task type
```

---

## 9. Cron Scheduling

### Cron Expression Parsing

```
Standard 5-field cron:
  * * * * *
  | | | | |
  | | | | +--- Day of week (0=Sun, 6=Sat)
  | | | +----- Month (1-12)
  | | +------- Day of month (1-31)
  | +--------- Hour (0-23)
  +----------- Minute (0-59)

Examples:
  "0 9 * * MON-FRI"    -- 9:00 AM Mon-Fri
  "*/15 * * * *"       -- every 15 minutes
  "0 0 1 * *"          -- midnight on 1st of each month
  "@daily"             -- alias for "0 0 * * *"
  "@hourly"            -- alias for "0 * * * *"
```

### Scheduler Loop (Airflow-style)

```python
class CronScheduler:
    def __init__(self, db, workflow_service, check_interval_sec=5):
        self.db = db
        self.workflow_service = workflow_service
        self.check_interval = check_interval_sec

    async def scheduler_loop(self):
        """Main scheduler loop: runs on leader node only."""
        while True:
            now = datetime.utcnow()

            # 1. Fetch all schedules due for execution
            due_schedules = await self.db.query("""
                SELECT * FROM schedules
                WHERE is_paused = FALSE
                  AND next_trigger_at <= $1
                ORDER BY next_trigger_at ASC
                LIMIT 1000
            """, now)

            for schedule in due_schedules:
                await self.trigger_schedule(schedule, now)

            # 2. Sleep until next check
            await asyncio.sleep(self.check_interval)

    async def trigger_schedule(self, schedule: dict, now: datetime):
        # Handle overlap policy
        if schedule["overlap_policy"] == "SKIP":
            running = await self.check_running_instance(schedule["id"])
            if running:
                # Skip this run; advance next_trigger_at anyway
                await self.advance_next_trigger(schedule, now)
                return

        # Start workflow
        await self.workflow_service.start_workflow(
            workflow_type=schedule["workflow_type"],
            workflow_id=f"{schedule['id']}-{now.isoformat()}",
            task_queue=schedule["task_queue"],
            input=schedule["workflow_input"],
        )

        # Advance next trigger time
        await self.advance_next_trigger(schedule, now)

    async def advance_next_trigger(self, schedule: dict, fired_at: datetime):
        next_run = compute_next_run(
            schedule["cron_expression"],
            schedule["timezone"],
            after=fired_at
        )
        await self.db.execute("""
            UPDATE schedules
            SET last_triggered_at = $1,
                next_trigger_at = $2
            WHERE id = $3
        """, fired_at, next_run, schedule["id"])
```

### Timezone Handling

```python
from zoneinfo import ZoneInfo
from croniter import croniter
from datetime import datetime

def compute_next_run(cron_expr: str, timezone: str, after: datetime) -> datetime:
    tz = ZoneInfo(timezone)

    # Convert 'after' to local timezone for croniter (handles DST correctly)
    after_local = after.astimezone(tz)

    cron = croniter(cron_expr, after_local)
    next_run_local = cron.get_next(datetime)

    # Convert back to UTC for storage
    return next_run_local.astimezone(ZoneInfo("UTC"))
```

### Missed Schedule Catch-up

```
Scenario: Scheduler was down for 2 hours. 8 hourly cron runs were missed.

Overlap Policy options:
  SKIP:          Fire only the latest missed run once (most common for ETL)
  BUFFER:        Queue all 8 missed runs (dangerous for long jobs)
  ALLOW:         Fire all missed runs immediately (true backfill)
  CANCEL_OTHER:  Cancel any current run, fire latest missed

Catch-up Window:
  - configurable per schedule (default: 1 hour)
  - only backfill runs within the catch-up window
  - runs older than catch-up window are silently skipped

Implementation:
  On scheduler restart:
    1. For each schedule with last_triggered_at < now:
    2. Compute all missed trigger times between last_triggered_at and now
    3. Apply overlap_policy to determine which to fire
    4. Fire the determined set (respecting catchup_window)
    5. Advance next_trigger_at to the correct future time
```

---

## 10. Worker Heartbeat and Failure Detection

### Heartbeat Protocol

```
Worker lifecycle:

  STARTUP                    RUNNING                    SHUTDOWN
     |                          |                           |
     v                          v                           v
  Register              Send heartbeat             Deregister + drain
  {worker_id,           every T seconds:           in-flight tasks
   capabilities,        {worker_id,
   max_concurrency,      in_flight_tasks,
   task_types}           current_load,
  to Redis               timestamp}
     |                          |
     |                  If heartbeat missed
     |                  for 3*T seconds:
     |                     -> Worker declared DEAD
     |                     -> In-flight tasks reclaimed
     |                     -> Tasks re-enqueued
```

### Failure Detection and Task Reclamation

```python
class HeartbeatMonitor:
    HEARTBEAT_INTERVAL = 10    # workers send every 10s
    TIMEOUT_MULTIPLIER = 3     # declare dead after 30s of silence

    def __init__(self, redis, db):
        self.redis = redis
        self.db = db

    async def monitor_loop(self):
        """Run continuously on scheduler node."""
        while True:
            await self.detect_failed_workers()
            await asyncio.sleep(5)   # check every 5 seconds

    async def detect_failed_workers(self):
        now = time.time()
        deadline = now - (self.HEARTBEAT_INTERVAL * self.TIMEOUT_MULTIPLIER)

        # Get all workers whose last heartbeat is older than deadline
        failed_workers = self.redis.zrangebyscore(
            "worker:heartbeats",
            0,
            deadline
        )

        for worker_id_bytes in failed_workers:
            worker_id = worker_id_bytes.decode()
            await self.reclaim_worker_tasks(worker_id)
            self.redis.zrem("worker:heartbeats", worker_id)

    async def reclaim_worker_tasks(self, worker_id: str):
        # Find all tasks assigned to this worker that are still RUNNING
        stuck_tasks = await self.db.query("""
            SELECT id, workflow_run_id, task_queue, attempt, retry_policy
            FROM tasks
            WHERE worker_id = $1
              AND status = 'RUNNING'
        """, worker_id)

        for task in stuck_tasks:
            # Decide: retry or fail
            retry_policy = task["retry_policy"]
            if task["attempt"] < retry_policy.get("max_attempts", 3):
                # Re-enqueue for retry
                delay = compute_retry_delay(retry_policy, task["attempt"])
                await self.enqueue_task(task, delay)
                await self.db.execute("""
                    UPDATE tasks SET status = 'SCHEDULED', worker_id = NULL,
                    attempt = attempt + 1 WHERE id = $1
                """, task["id"])
            else:
                # Max attempts reached, move to DLQ
                await self.db.execute("""
                    UPDATE tasks SET status = 'FAILED',
                    error = 'Worker died: max retries exceeded'
                    WHERE id = $1
                """, task["id"])
                await self.mark_workflow_failed(task["workflow_run_id"], task["id"])
```

---

## 11. Task State Machine

### State Transitions

```html preview title="State Transitions"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>State Transitions</title>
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
      --motion-total: 3360ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>State Transitions</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 836" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-3-3-title 22-distributed-task-scheduler-3-3-desc">
        <title id="22-distributed-task-scheduler-3-3-title">State Transitions</title>
        <desc id="22-distributed-task-scheduler-3-3-desc">State Machine diagram for State Transitions illustrating relationships across [start], PENDING, SCHEDULED, RUNNING and 3 related components.</desc>
        <defs>
          <pattern id="22-distributed-task-scheduler-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="22-distributed-task-scheduler-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="22-distributed-task-scheduler-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="22-distributed-task-scheduler-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="22-distributed-task-scheduler-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#22-distributed-task-scheduler-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 488,64 V 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 492,192 V 204 Q 492,212 500,212 H 503 Q 511,212 511,220 V 272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 484,336 V 350 Q 484,356 490,356 H 490 Q 496,356 496,362 V 400" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#22-distributed-task-scheduler-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 469,464 V 476 Q 469,484 461,484 H 388 Q 380,484 380,492 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 515,464 V 492 Q 515,500 523,500 H 603 Q 611,500 611,508 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 557,560 V 524 Q 557,516 549,516 H 386 a 6,6 0 0,0 -12,0 H 292 Q 284,516 284,508 V 236 Q 284,228 292,228 H 457 Q 465,228 465,236 V 272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 584,624 V 636 Q 584,644 576,644 H 488 Q 480,644 480,652 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-3-3-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 484,336 V 350 Q 484,356 490,356 H 490 Q 496,356 496,362 V 400"/>
        <rect class="dd-mask" x="496" y="90" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="99" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATED, WAITIN…</text>
        <rect class="dd-mask" x="519" y="236" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="569" y="245" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALL PREREQUISIT…</text>
        <rect class="dd-mask" x="504" y="372" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="554" y="381" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WORKER POLLS TA…</text>
        <rect class="dd-mask" x="384" y="491" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="424" y="500" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TASK SUCCESS</text>
        <rect class="dd-mask" x="521" y="481" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="563" y="490" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TASK FAILURE…</text>
        <rect class="dd-mask" x="292" y="366" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="342" y="375" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ATTEMPT &lt; MAX_A…</text>
        <rect class="dd-mask" x="484" y="651" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="532" y="660" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ATTEMPT &gt;= MAX…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="488" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: PENDING">
          <rect class="dd-mask" x="412" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="128" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PENDING</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: SCHEDULED">
          <rect class="dd-mask" x="412" y="272" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="272" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="278" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="287" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="315" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SCHEDULED</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: RUNNING">
          <rect class="dd-mask" x="412" y="400" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="412" y="400" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="420" y="406" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="438" y="415" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="443" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RUNNING</text>
          <text class="dd-wm-accent" x="556" y="458" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: SUCCESS, TIMED_OUT_OR_FAILED">
          <rect class="dd-mask" x="304" y="560" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="304" y="560" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="312" y="566" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="575" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="380" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SUCCESS</text>
          <rect class="dd-mask" x="496" y="560" width="176" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="560" width="176" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="566" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="575" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="584" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TIMED_OUT_OR_FAILED</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: DEAD_LETTER_QUEUE">
          <rect class="dd-mask" x="408" y="688" width="160" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="688" width="160" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="416" y="694" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="434" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="731" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DEAD_LETTER_QUEUE</text>
        </g>
        <line class="dd-rule" x1="40" y1="784" x2="920" y2="784" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="800" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="812" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="820" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="812" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="820" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

### State Machine Implementation

```python
from enum import Enum
from typing import Set

class TaskStatus(Enum):
    PENDING    = "PENDING"
    SCHEDULED  = "SCHEDULED"
    RUNNING    = "RUNNING"
    SUCCESS    = "SUCCESS"
    FAILED     = "FAILED"
    TIMED_OUT  = "TIMED_OUT"
    CANCELLED  = "CANCELLED"
    DEFERRED   = "DEFERRED"

# Valid transitions: (from, to)
VALID_TRANSITIONS: Set[tuple] = {
    (TaskStatus.PENDING,    TaskStatus.SCHEDULED),
    (TaskStatus.PENDING,    TaskStatus.CANCELLED),
    (TaskStatus.SCHEDULED,  TaskStatus.RUNNING),
    (TaskStatus.SCHEDULED,  TaskStatus.CANCELLED),
    (TaskStatus.RUNNING,    TaskStatus.SUCCESS),
    (TaskStatus.RUNNING,    TaskStatus.FAILED),
    (TaskStatus.RUNNING,    TaskStatus.TIMED_OUT),
    (TaskStatus.RUNNING,    TaskStatus.CANCELLED),
    (TaskStatus.RUNNING,    TaskStatus.DEFERRED),
    (TaskStatus.FAILED,     TaskStatus.SCHEDULED),  # retry
    (TaskStatus.TIMED_OUT,  TaskStatus.SCHEDULED),  # retry
    (TaskStatus.DEFERRED,   TaskStatus.SCHEDULED),  # signal received
}

def transition(current: TaskStatus, next_state: TaskStatus) -> TaskStatus:
    if (current, next_state) not in VALID_TRANSITIONS:
        raise ValueError(
            f"Invalid transition: {current.value} -> {next_state.value}"
        )
    return next_state
```

---

## 12. Durable Execution (Temporal)

### Event Sourcing Model

Temporal's core innovation: workflows are reconstructed by **replaying their event history**. No workflow state is stored directly -- only the append-only sequence of events.

```
Workflow Event History for order-12345:

Seq  | Event Type              | Attributes
-----|-------------------------|------------------------------------
  1  | WORKFLOW_STARTED        | {input: {order_id: "12345"}}
  2  | TASK_SCHEDULED          | {task_type: "validate_order"}
  3  | TASK_STARTED            | {worker_id: "worker-7", attempt: 1}
  4  | TASK_COMPLETED          | {output: {valid: true}}
  5  | TASK_SCHEDULED          | {task_type: "charge_customer"}
  6  | TASK_SCHEDULED          | {task_type: "reserve_inventory"}
  7  | TASK_STARTED            | {worker_id: "worker-2", attempt: 1}
  8  | TASK_STARTED            | {worker_id: "worker-9", attempt: 1}
  9  | TASK_COMPLETED          | {output: {charge_id: "ch_abc"}}
 10  | TASK_COMPLETED          | {output: {reservation_id: "res_xyz"}}
 11  | TASK_SCHEDULED          | {task_type: "ship_order"}
 ...
```

### Workflow Replay Mechanism

```
Worker crashes at event 8 (reserve_inventory running):

  1. New worker starts for workflow order-12345
  2. Temporal fetches complete event history (events 1-10)
  3. Worker REPLAYS the history:
     - Re-executes workflow code deterministically
     - When code hits "await execute_activity(validate_order)":
       --> History shows TASK_COMPLETED at seq 4 --> returns cached output
     - When code hits "await gather(charge_customer, reserve_inventory)":
       --> History shows both COMPLETED (seq 9, 10) --> returns cached outputs
     - When code hits "await execute_activity(ship_order)":
       --> No completion in history --> actually schedules new task
  4. Execution continues from where it left off

CRITICAL CONSTRAINT: Workflow code must be DETERMINISTIC
  - No random numbers directly
  - No direct time.now() calls (use workflow.now() which uses event timestamp)
  - No external calls outside of activities
  - Non-determinism = replay diverges = broken workflow
```

### Workflow Versioning for Code Changes

```python
# Problem: Deployed workflows cannot have their code changed mid-execution
# Solution: Use workflow.get_version() to branch safely

@workflow.defn
class OrderFulfillmentWorkflow:
    @workflow.run
    async def run(self, order: OrderInput) -> OrderResult:
        # v1 code always used validate_order_v1
        # v2 added a fraud check step

        version = workflow.get_version(
            "add-fraud-check",        # change ID (immutable label)
            min_supported=1,
            max_supported=2
        )

        if version == 1:
            # Old code path (for workflows started before this deployment)
            validated = await workflow.execute_activity(validate_order_v1, order)
        else:
            # New code path (version 2+)
            await workflow.execute_activity(fraud_check, order)
            validated = await workflow.execute_activity(validate_order_v2, order)

        # Continue with rest of workflow...
```

---

## 13. Saga Pattern for Distributed Transactions

### Problem: Multi-service workflows without 2PC

```
Order requires:
  1. Charge payment service    (external)
  2. Reserve inventory service (external)
  3. Book shipping service     (external)

If step 3 fails, we must UNDO steps 1 and 2.
Two-phase commit won't work across microservices.
Solution: SAGA with compensating transactions.
```

### Choreography-based Saga

```html preview title="Choreography-based Saga"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Choreography-based Saga</title>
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
      --motion-total: 3360ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Choreography-based Saga</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-4-4-title 22-distributed-task-scheduler-4-4-desc">
        <title id="22-distributed-task-scheduler-4-4-title">Choreography-based Saga</title>
        <desc id="22-distributed-task-scheduler-4-4-desc">Sequence diagram for Choreography-based Saga illustrating relationships across OrderService, PaymentService, InventoryService, ShippingService.</desc>
        <defs>
          <pattern id="22-distributed-task-scheduler-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="22-distributed-task-scheduler-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="22-distributed-task-scheduler-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="22-distributed-task-scheduler-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="22-distributed-task-scheduler-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#22-distributed-task-scheduler-4-4-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="158" y1="92" x2="158" y2="424" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="354" y1="92" x2="354" y2="424" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="552" y1="92" x2="552" y2="424" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="750" y1="92" x2="750" y2="424" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: OrderService to PaymentService">
          <line class="dd-line-link" x1="158" y1="136" x2="354" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-4-4-arrow-link)"/>
          <rect class="dd-mask" x="214" y="117" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="256" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ORDER.CREATED</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: PaymentService to InventoryService">
          <line class="dd-line-muted" x1="354" y1="184" x2="552" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-4-4-arrow)"/>
          <rect class="dd-mask" x="399" y="165" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="453" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENT.PROCESSED</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: InventoryService to ShippingService">
          <line class="dd-line-muted" x1="552" y1="232" x2="750" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-4-4-arrow)"/>
          <rect class="dd-mask" x="595" y="213" width="112" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="651" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INVENTORY.RESERVED</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: ShippingService to InventoryService">
          <line class="dd-line-muted" x1="750" y1="280" x2="552" y2="280" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#22-distributed-task-scheduler-4-4-arrow)"/>
          <rect class="dd-mask" x="603" y="261" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="651" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SHIPPING.FAILED</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: InventoryService to PaymentService">
          <line class="dd-line-muted" x1="552" y1="328" x2="354" y2="328" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#22-distributed-task-scheduler-4-4-arrow)"/>
          <rect class="dd-mask" x="397" y="309" width="112" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="453" y="318" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INVENTORY.RELEASED</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: PaymentService to OrderService">
          <line class="dd-line-accent" x1="354" y1="376" x2="158" y2="376" stroke="#bf4520" stroke-width="1.4" marker-end="url(#22-distributed-task-scheduler-4-4-arrow-accent)"/>
          <rect class="dd-mask" x="202" y="357" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="256" y="366" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENT.REFUNDED…</text>
        </g>
        <rect class="dd-mask" x="88" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="88" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="96" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="114" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="158" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OrderService</text>
        <rect class="dd-mask" x="284" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="284" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="292" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="308" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="354" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PaymentService</text>
        <rect class="dd-mask" x="480" y="32" width="144" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="32" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="488" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="502" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="552" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">InventoryService</text>
        <rect class="dd-mask" x="680" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="680" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="688" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="702" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="750" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ShippingService</text>
        <line class="dd-rule" x1="40" y1="448" x2="920" y2="448" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="464" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="480" x2="68" y2="480" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#22-distributed-task-scheduler-4-4-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="483" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="480" x2="212" y2="480" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#22-distributed-task-scheduler-4-4-arrow)"/>
        <text class="dd-txt-muted" x="220" y="483" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="480" x2="352" y2="480" stroke="#bf4520" stroke-width="1.4" marker-end="url(#22-distributed-task-scheduler-4-4-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="483" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

### Orchestration-based Saga (Recommended with Temporal)

```python
@workflow.defn
class OrderSagaWorkflow:
    @workflow.run
    async def run(self, order: OrderInput) -> OrderResult:
        # Track completed steps for compensation
        completed_steps = []

        try:
            # Step 1: Charge payment
            charge = await workflow.execute_activity(
                charge_customer,
                order,
                start_to_close_timeout=timedelta(seconds=30)
            )
            completed_steps.append(("charge", charge))

            # Step 2: Reserve inventory
            reservation = await workflow.execute_activity(
                reserve_inventory,
                order,
                start_to_close_timeout=timedelta(seconds=30)
            )
            completed_steps.append(("reservation", reservation))

            # Step 3: Book shipping
            shipping = await workflow.execute_activity(
                book_shipping,
                order,
                start_to_close_timeout=timedelta(seconds=30)
            )
            completed_steps.append(("shipping", shipping))

            return OrderResult(status="completed", shipping=shipping)

        except Exception as e:
            # Run compensating transactions in REVERSE order
            await self.compensate(completed_steps, order)
            raise

    async def compensate(self, completed_steps: list, order: OrderInput):
        for step_name, step_result in reversed(completed_steps):
            if step_name == "shipping":
                await workflow.execute_activity(
                    cancel_shipping, step_result,
                    retry_policy=RetryPolicy(max_attempts=10)  # must succeed
                )
            elif step_name == "reservation":
                await workflow.execute_activity(
                    release_inventory, step_result,
                    retry_policy=RetryPolicy(max_attempts=10)
                )
            elif step_name == "charge":
                await workflow.execute_activity(
                    refund_payment, step_result,
                    retry_policy=RetryPolicy(max_attempts=10)
                )
```

---

## 14. Rate Limiting and Backpressure

### Task Execution Rate Limiting

```
+-----------------------------------------------------------------------+
|                    RATE LIMITING LAYERS                                |
+-----------------------------------------------------------------------+

Layer 1: Namespace-level (global quota per tenant)
  - Max tasks/sec per namespace (configured in namespace table)
  - Enforced at API Gateway with token bucket algorithm

Layer 2: Task Queue level
  - Max concurrent tasks per queue (prevents queue starvation)
  - Queue depth threshold triggers worker auto-scaling

Layer 3: Worker level
  - Max concurrent goroutines/threads per worker
  - Back-pressure: worker stops polling when at capacity

Layer 4: Downstream dependency
  - Activity workers rate-limit calls to external APIs
  - E.g., Stripe API: 100 req/sec per account
```

### Token Bucket Rate Limiter (per Namespace)

```python
class NamespaceRateLimiter:
    def __init__(self, redis, namespace_id: str, max_tasks_per_sec: int):
        self.redis = redis
        self.key = f"ratelimit:{namespace_id}"
        self.max_per_sec = max_tasks_per_sec

    def allow_task(self) -> bool:
        """Returns True if task is allowed, False if rate limited."""
        now = time.time()
        window_start = int(now)  # 1-second sliding window

        pipe = self.redis.pipeline()
        pipe.zadd(self.key, {f"{now}:{random.random()}": now})
        pipe.zremrangebyscore(self.key, 0, now - 1)  # remove old entries
        pipe.zcard(self.key)
        pipe.expire(self.key, 2)
        results = pipe.execute()

        count = results[2]
        return count <= self.max_per_sec
```

### Backpressure via Queue Depth Monitoring

```
Queue Depth  |  Action
-------------|--------------------------------------------------
0-100        |  Normal: workers poll freely
101-500      |  Warning: trigger worker scale-up
501-1000     |  High: reject new task submissions with 429
1001+        |  Critical: circuit breaker engaged, alert ops
             |  New workflows queued in overflow buffer

auto-scaler watches metrics:
  queue_depth > 200 for 60s  --> scale workers up by 25%
  queue_depth < 10 for 300s  --> scale workers down by 10%
  (with min=2, max=100 workers per queue)
```

---

## 15. Multi-Tenancy and Fair Scheduling

### Namespace Isolation

```
+------------------------------------------------------------------+
|                     MULTI-TENANT SCHEDULER                        |
+------------------------------------------------------------------+

  Namespace A (prod)          Namespace B (staging)       Namespace C (batch)
  max_tasks/sec: 1000         max_tasks/sec: 100           max_tasks/sec: 500
  max_concurrent_wf: 10000    max_concurrent_wf: 1000      max_concurrent_wf: 5000
  |                           |                             |
  v                           v                             v
+----------------+         +----------------+           +----------------+
|  Task Queue A  |         |  Task Queue B  |           |  Task Queue C  |
|  (dedicated)   |         |  (dedicated)   |           |  (dedicated)   |
+----------------+         +----------------+           +----------------+
  |                           |                             |
  +---------------------------+-----------------------------+
                              |
                   +---------------------+
                   |  Fair Scheduler     |
                   |  (weighted round-   |
                   |   robin per ns)     |
                   +---------------------+
                              |
                   +---------------------+
                   |   Shared Worker     |
                   |   Pool (economy)    |
                   +---------------------+
```

### Fair Scheduling Algorithm (Weighted Fair Queuing)

```python
class FairScheduler:
    """
    Weighted Fair Queuing across namespaces.
    Prevents one noisy tenant from starving others.
    """
    def __init__(self, namespaces: list[dict]):
        # namespace: {id, name, weight, max_tasks_per_sec}
        self.queues = {ns["id"]: [] for ns in namespaces}
        self.weights = {ns["id"]: ns["weight"] for ns in namespaces}
        self.virtual_time = {ns["id"]: 0.0 for ns in namespaces}

    def enqueue(self, namespace_id: str, task: dict):
        """Add task to namespace queue with virtual finish time."""
        w = self.weights[namespace_id]
        # Virtual finish time = virtual_start + task_size / weight
        vft = self.virtual_time[namespace_id] + (1.0 / w)
        self.queues[namespace_id].append((vft, task))
        self.virtual_time[namespace_id] = vft

    def dequeue(self) -> dict | None:
        """
        Pick the task with the smallest virtual finish time
        across all non-empty namespace queues.
        """
        candidates = []
        for ns_id, queue in self.queues.items():
            if queue:
                candidates.append((queue[0][0], ns_id))  # (vft, ns_id)

        if not candidates:
            return None

        # Select namespace with minimum virtual finish time
        _, chosen_ns = min(candidates)
        _, task = self.queues[chosen_ns].pop(0)
        return task
```

---

## 16. Scaling Strategy

### Partition Strategy

```
+------------------------------------------------------------------+
|                    HORIZONTAL SCALING                             |
+------------------------------------------------------------------+

Scheduler Service:
  - Scale: 3-5 nodes (active-standby HA via leader election)
  - Partition: leader handles all scheduling; standbys are hot standby
  - Alternative: partition by namespace_id hash for active-active

Task Queues (Redis Cluster):
  - Partition: one queue per {namespace, task_type}
  - Redis Cluster with 6 shards (3 primary + 3 replica)
  - Each shard handles subset of queues (consistent hashing)

Workers:
  - Scale: horizontally per task queue
  - k8s HPA: scale based on queue_depth metric (custom metric via KEDA)
  - Target: keep queue_depth < 100 per worker
  - Spot instances for non-critical batch workloads

Database (PostgreSQL):
  - Primary: handles all writes
  - Read replicas: serve status queries (eventually consistent OK)
  - Partition workflow_executions and tasks tables by (namespace_id, started_at)
  - Archive old completed runs to cold storage (S3) after retention period

Event History (Temporal model):
  - Shard by workflow_id (128 shards default in Temporal Server)
  - Each shard owns a subset of workflows and their event histories
  - Cassandra or CockroachDB for multi-region history storage
```

### Worker Auto-Scaling with KEDA

```yaml
# k8s KEDA ScaledObject for worker auto-scaling
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: order-fulfillment-workers
spec:
  scaleTargetRef:
    name: order-fulfillment-worker
  minReplicaCount: 2
  maxReplicaCount: 50
  cooldownPeriod: 60
  triggers:
    - type: redis
      metadata:
        address: redis-cluster:6379
        listName: 'tasks:order-fulfillment:normal'
        listLength: '10' # scale up when > 10 tasks per replica
```

### Database Partitioning

```sql
-- Partition workflow_executions by month for efficient archival
CREATE TABLE workflow_executions_2026_03
  PARTITION OF workflow_executions
  FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');

-- Auto-archive completed runs older than retention_days
CREATE OR REPLACE PROCEDURE archive_old_executions()
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO workflow_executions_archive
  SELECT we.* FROM workflow_executions we
  JOIN namespaces n ON we.namespace_id = n.id
  WHERE we.status IN ('COMPLETED', 'FAILED', 'CANCELLED', 'TIMED_OUT')
    AND we.closed_at < NOW() - (n.retention_days || ' days')::interval;

  DELETE FROM workflow_executions we
  USING namespaces n
  WHERE we.namespace_id = n.id
    AND we.status IN ('COMPLETED', 'FAILED', 'CANCELLED', 'TIMED_OUT')
    AND we.closed_at < NOW() - (n.retention_days || ' days')::interval;
END;
$$;
```

---

## 17. Comparison: Build vs Buy

| Dimension                      | Build Custom                      | Temporal (managed)                  | Airflow (self-hosted)     | Celery             |
| ------------------------------ | --------------------------------- | ----------------------------------- | ------------------------- | ------------------ |
| **Setup time**                 | 6-12 months                       | Hours (Temporal Cloud)              | 1-2 weeks                 | Days               |
| **Operational cost**           | High (infra team)                 | Medium (SaaS fees)                  | High (infra + ops)        | Low-Medium         |
| **Exactly-once**               | Must build yourself               | Built-in                            | Manual effort             | No                 |
| **Durable execution**          | Complex to implement              | Core feature                        | Not supported             | No                 |
| **Long-running workflows**     | Possible                          | Excellent (years)                   | Poor                      | Poor               |
| **Visibility**                 | Custom build                      | Temporal Web UI                     | Airflow UI                | Flower             |
| **Cost at scale**              | High initially, lower long-term   | ~$0.25/1M workflow actions          | Infra cost                | Very low           |
| **DAG/ETL workflows**          | Custom                            | Possible but verbose                | Excellent                 | Limited            |
| **Microservice orchestration** | Custom                            | Excellent                           | Awkward                   | Limited            |
| **Multi-language workers**     | Custom                            | Go, Java, Python, TS, .NET, PHP     | Python-only               | Python-only        |
| **When to choose**             | Unique requirements, full control | Microservice workflows, reliability | Batch ETL, data pipelines | Simple async tasks |

---

## 18. Trade-offs

### Database-backed vs Queue-backed Scheduling

```
+----------------------------------+------------------------------------+
|  DATABASE-BACKED (polling)       |  QUEUE-BACKED (push)              |
+----------------------------------+------------------------------------+
|  Pros:                           |  Pros:                             |
|  - Strong consistency            |  - Low latency dispatch            |
|  - Easy to query/audit           |  - High throughput                 |
|  - Exactly-once via DB locks     |  - Decoupled from DB               |
|  - Simpler architecture          |  - Natural backpressure            |
+----------------------------------+------------------------------------+
|  Cons:                           |  Cons:                             |
|  - DB polling adds load          |  - Harder exactly-once guarantee   |
|  - Latency: poll interval        |  - Message loss if broker fails    |
|  - Bottleneck at high scale      |  - Complex dead letter handling    |
+----------------------------------+------------------------------------+
|  Best for: < 1K tasks/sec,       |  Best for: > 1K tasks/sec,        |
|  strong consistency needed       |  latency-sensitive                 |
+----------------------------------+------------------------------------+
```

### Workflow-as-Code vs DAG-as-Config

| Aspect                      | Workflow-as-Code (Temporal)             | DAG-as-Config (Airflow)      |
| --------------------------- | --------------------------------------- | ---------------------------- |
| **Flexibility**             | Full programming language power         | Limited to DAG operators     |
| **Testing**                 | Unit test with standard tools           | Harder to unit test          |
| **Learning curve**          | Higher (new programming model)          | Lower (Python config)        |
| **Dynamic workflows**       | Native (loops, conditionals, recursion) | Limited                      |
| **Versioning**              | Built-in workflow versioning API        | Manual (DAG file management) |
| **Determinism requirement** | Strict (replay-based)                   | None                         |

### Key Design Trade-offs

| Decision           | Option A               | Option B                    | Recommendation                                              |
| ------------------ | ---------------------- | --------------------------- | ----------------------------------------------------------- |
| Task queue backend | Redis (lower latency)  | Kafka (higher durability)   | Redis for tasks < 1MB; Kafka for event-driven triggers      |
| Scheduler HA       | Single leader (simple) | Active-active with sharding | Single leader + fast failover for < 100K schedules          |
| State storage      | PostgreSQL (ACID)      | Cassandra (scale)           | PostgreSQL up to 50K concurrent workflows; Cassandra beyond |
| Worker polling     | Short poll (1s)        | Long poll (20s)             | Long poll: reduces DB load by 20x                           |
| History storage    | Relational DB          | Append-only log (Kafka/S3)  | Append-only log for Temporal-style replay                   |

---

## 19. Common Interview Follow-ups

### Q: How do you prevent duplicate task execution?

**A:** Three layers of defense:

1. **Idempotency keys**: Every task has a unique `task_token`. Workers check for existing `SUCCESS` records before executing.
2. **Database constraints**: `UNIQUE(namespace_id, workflow_id)` prevents duplicate workflow starts.
3. **Optimistic locking**: Update task status atomically: `UPDATE tasks SET status='RUNNING' WHERE id=$1 AND status='SCHEDULED'`. If 0 rows updated, another worker claimed it.

### Q: How does Temporal handle workflow versioning when you need to change workflow code?

**A:** Temporal provides `workflow.get_version(changeId, minSupported, maxSupported)`. Running workflows are replaying their history -- you can't change the code path mid-replay. The versioning API lets you branch: old in-flight workflows follow the old code path (version 1), new workflows follow the new code path (version 2). After all v1 workflows complete, remove the v1 branch.

### Q: How do you handle a task that takes longer than expected?

**A:** Three mechanisms:

1. **Heartbeat extension**: Worker sends periodic heartbeats to extend the task deadline. If heartbeats stop, the task is timed out after `heartbeat_timeout`.
2. **Execution timeout**: Hard cap on total execution time; task is killed and retried or failed.
3. **Async tasks**: For very long operations, use async task pattern -- worker returns immediately with a callback URL, external system calls back when done (Temporal's `wait_for_signal`).

### Q: How do you scale to 100K tasks/sec?

**A:**

- **Partition task queues** by `(task_type, namespace)` -- each queue scales independently.
- **Shard the scheduler** by workflow namespace or ID hash range.
- **Use Kafka instead of Redis** for task queues at this scale (Kafka partition consumers = dedicated worker groups).
- **Separate hot and cold paths**: short-lived tasks use in-memory queues; long-running workflows use DB-backed state.
- **Horizontally scale workers** using KEDA based on queue depth metrics.

### Q: How do you implement workflow search/visibility?

**A:** Dual-write pattern:

1. All workflow state changes write to **PostgreSQL** (source of truth).
2. An async stream (Debezium CDC) indexes workflow attributes into **Elasticsearch**.
3. Search API queries Elasticsearch for filters like `status = FAILED AND started_at > 7d ago`.
4. For Temporal Cloud: they use Elasticsearch natively for workflow visibility.
5. Add `search_attributes` JSONB column to workflow_executions for custom per-workflow tags (e.g., `{"order_id": "12345", "customer_tier": "premium"}`).

### Q: How do you handle the Airflow scheduler being a single point of failure?

**A:**

- **Airflow 2.6+ High Availability**: Multiple scheduler processes using distributed locks (Postgres advisory locks or database row locking) to coordinate without stepping on each other.
- **Leader election**: Each scheduler tries to acquire a lock on each DAG. First to acquire runs the scheduling loop for that DAG.
- **Database as coordination layer**: Since Airflow's scheduler loop queries the DB to find tasks to run, multiple schedulers can run simultaneously -- they use `SELECT FOR UPDATE SKIP LOCKED` to claim DagRuns without double-processing.
- **Failover time**: < 30 seconds (next DB poll cycle of the standby picks up the work).

### Q: What's the difference between Temporal's workflow history and a traditional event log?

**A:** Temporal's history is a **deterministic replay log** -- not just an audit log. Key differences:

- It's the **ground truth for workflow state** (not a secondary audit log).
- It enables **exact replay**: given the history, you can reconstruct the exact workflow state at any point.
- It captures **both commands and responses**: `TASK_SCHEDULED`, `TASK_STARTED`, `TASK_COMPLETED` with full inputs/outputs.
- It supports **time travel debugging**: replay history up to event N to debug what happened.
- Size concern: large histories (>50K events) slow down replay. Use `continueAsNew` to reset history periodically for long-running workflows.

### Q: How do you implement fair scheduling across tenants without starvation?

**A:** **Weighted Fair Queuing (WFQ)**:

- Each namespace has a `weight` proportional to their SLA tier (e.g., paid=10, free=1).
- Track `virtual finish time` per namespace: `vft += task_cost / weight`.
- Always pick the task with the smallest `vft` across all namespaces.
- This mathematically guarantees: over any interval, each namespace gets tasks proportional to its weight, and no namespace ever starves (even low-weight free tier always makes progress).
- Additionally, enforce hard rate limits (token bucket per namespace) as a ceiling.

### Q: How does Celery compare to Temporal for microservice orchestration?

**A:** Celery is a task queue, not a workflow orchestrator:

- **Celery**: Enqueue individual tasks; use `chains` and `chords` for simple sequencing. No native saga support, no durable execution, best-effort delivery unless configured carefully with `acks_late=True` and idempotent tasks.
- **Temporal**: Workflow-centric; handles multi-step orchestration, error propagation, compensation, and long-running state natively.
- For microservice orchestration with distributed transactions, Temporal is far superior. Celery shines for simple fire-and-forget async tasks like sending emails or generating thumbnails.

### Q: How would you implement a distributed cron that doesn't fire duplicate runs?

**A:**

1. **Leader election**: Only the leader node fires cron triggers. Standbys are idle but ready to take over within 5-10 seconds via etcd watch.
2. **Idempotent trigger records**: Before starting a workflow, insert a record into a `schedule_runs` table with `UNIQUE(schedule_id, scheduled_at)`. If insert fails (duplicate), skip.
3. **Workflow ID includes timestamp**: `workflow_id = f"{schedule_id}-{scheduled_at_epoch}"`. Since `workflow_id` is unique per namespace, attempting to start a duplicate is a no-op.
4. **Distributed lock**: Use Redis `SET NX EX` (set if not exists, with expiry) as a per-trigger mutex. Only the process that acquires the lock fires the trigger.
