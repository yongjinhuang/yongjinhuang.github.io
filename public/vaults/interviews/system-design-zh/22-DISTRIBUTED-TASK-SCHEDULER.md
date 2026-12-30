# 设计分布式任务调度器 (Temporal / Airflow)

## 目录

1. [需求澄清](#1-需求澄清)
2. [API 设计](#2-api-设计)
3. [数据模型](#3-数据模型)
4. [高层架构](#4-高层架构)
5. [DAG 执行引擎](#5-dag-执行引擎)
6. [任务队列架构](#6-任务队列架构)
7. [精确一次执行](#7-精确一次执行)
8. [重试策略](#8-重试策略)
9. [Cron 调度](#9-cron-调度)
10. [Worker 心跳与故障检测](#10-worker-心跳与故障检测)
11. [任务状态机](#11-任务状态机)
12. [持久化执行 (Temporal)](#12-持久化执行temporal)
13. [Saga 模式实现分布式事务](#13-saga-模式实现分布式事务)
14. [限流与背压](#14-限流与背压)
15. [多租户与公平调度](#15-多租户与公平调度)
16. [扩展策略](#16-扩展策略)
17. [对比：自建 vs 采购](#17-对比自建-vs-采购)
18. [权衡取舍](#18-权衡取舍)
19. [常见面试追问](#19-常见面试追问)

---

## 1. 需求澄清

### 功能性需求

| 类别               | 需求                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| **Workflow 定义**  | 以代码形式定义 workflow（Temporal）或 DAG 配置形式（Airflow）；支持顺序、并行和条件任务执行；workflow 版本管理 |
| **任务调度**       | 一次性任务、基于 cron 的周期性任务、事件触发任务、依赖触发任务                                                 |
| **任务执行**       | 执行任意代码单元（Python、Go、Java 等）；在任务间传递输入/输出；支持任务超时                                   |
| **依赖解析**       | 基于 DAG 的依赖图；任务等待上游任务完成；fan-out 和 fan-in 模式                                                |
| **重试与错误处理** | 可配置重试策略（固定间隔、指数退避、抖动）；永久失败任务进入死信队列                                           |
| **监控与可观测性** | 实时任务状态；workflow 执行历史；任务日志；失败告警                                                            |
| **Workflow 控制**  | 暂停、恢复、取消和手动重试 workflow；回填历史执行                                                              |
| **多租户**         | Namespace/租户隔离；按租户分配资源配额；RBAC                                                                   |

### 非功能性需求

| 需求           | 目标                                   |
| -------------- | -------------------------------------- |
| 吞吐量         | 10,000+ 任务/分钟（167 任务/秒）       |
| 调度到分发延迟 | < 1 秒                                 |
| 可用性         | 99.99%（每年 52 分钟停机时间）         |
| 持久性         | 零任务丢失；执行前所有状态已持久化     |
| 精确一次语义   | 关键 workflow 不能执行两次             |
| 可扩展性       | Worker 水平扩展；10K 并发 workflow     |
| 任务执行延迟   | 调度器增加的开销 < 100ms               |
| 审计追踪       | 所有 workflow/任务状态变更的不可变历史 |

### 规模估算

```
Workflow:              10,000 个并发活跃 workflow
每个 workflow 的任务:    平均 20 个任务（范围：1-1000）
任务执行时间:           平均 30 秒（范围：100ms 到 24 小时）
总活跃任务:            10,000 * 20 = 200,000 个并发任务

任务吞吐量:
  1M 任务/天 / 86,400 秒 = 11.6 任务/秒（平均）
  峰值 (10x):                  116 任务/秒
  突发 (100x):                 1,160 任务/秒

Workflow 定义:          50,000 种唯一 workflow 类型
Worker:                 5,000 个 worker 节点（每个平均 40 个并发任务）
Cron 调度:              100,000 个活跃 cron 调度
```

### 粗略计算

```
+------------------------------+-------------------+---------------------+
| 指标                          | 平均值             | 峰值                 |
+------------------------------+-------------------+---------------------+
| 分发任务数/秒                  | 11.6              | 116                 |
| 并发 workflow                 | 10,000            | 50,000              |
| 任务状态变更/秒                | ~50               | 500                 |
| 心跳/秒（5K worker）           | 5,000（每个1次/秒） | 5,000               |
| 数据库写入/秒（状态变更）        | 100               | 1,000               |
| 每次 workflow 运行存储         | ~10 KB            | --                  |
| 每日存储                      | 1M * 10 KB = 10 GB| --                  |
| 保留期（90 天）                | 900 GB            | --                  |
+------------------------------+-------------------+---------------------+
```

---

## 2. API 设计

### Workflow 管理

```
POST   /api/v1/namespaces/{namespace}/workflows
       启动新的 workflow 执行

GET    /api/v1/namespaces/{namespace}/workflows/{workflow_id}
       获取 workflow 执行详情和当前状态

DELETE /api/v1/namespaces/{namespace}/workflows/{workflow_id}
       取消正在运行的 workflow

POST   /api/v1/namespaces/{namespace}/workflows/{workflow_id}/signal
       向运行中的 workflow 发送信号事件

POST   /api/v1/namespaces/{namespace}/workflows/{workflow_id}/query
       查询运行中的 workflow 当前状态

GET    /api/v1/namespaces/{namespace}/workflows
       列出 workflow，支持过滤（状态、类型、时间范围）

POST   /api/v1/namespaces/{namespace}/workflows/{workflow_id}/retry
       从失败点重试失败的 workflow
```

### 任务管理

```
GET    /api/v1/namespaces/{namespace}/workflows/{workflow_id}/tasks
       列出 workflow 执行中的所有任务

GET    /api/v1/namespaces/{namespace}/workflows/{workflow_id}/tasks/{task_id}
       获取任务详情、输入、输出和日志

POST   /api/v1/namespaces/{namespace}/workflows/{workflow_id}/tasks/{task_id}/retry
       手动重试特定的失败任务

POST   /api/v1/namespaces/{namespace}/tasks/poll
       Worker 轮询可用任务（长轮询，20 秒超时）

POST   /api/v1/namespaces/{namespace}/tasks/{task_token}/complete
       Worker 报告任务完成并附带输出数据

POST   /api/v1/namespaces/{namespace}/tasks/{task_token}/fail
       Worker 报告任务失败并附带错误详情

POST   /api/v1/namespaces/{namespace}/tasks/{task_token}/heartbeat
       Worker 发送心跳表明任务仍在运行
```

### 调度管理

```
POST   /api/v1/namespaces/{namespace}/schedules
       为 workflow 创建 cron 调度

GET    /api/v1/namespaces/{namespace}/schedules/{schedule_id}
       获取调度配置和下次运行时间

PUT    /api/v1/namespaces/{namespace}/schedules/{schedule_id}
       更新调度（cron 表达式、workflow 输入、策略）

DELETE /api/v1/namespaces/{namespace}/schedules/{schedule_id}
       暂停或删除调度

POST   /api/v1/namespaces/{namespace}/schedules/{schedule_id}/trigger
       立即手动触发已调度的 workflow

GET    /api/v1/namespaces/{namespace}/schedules/{schedule_id}/history
       列出该调度触发的最近执行记录
```

### 请求/响应示例

```json
// POST /api/v1/namespaces/prod/workflows
// 请求
{
  "workflow_type": "order-fulfillment",
  "workflow_id": "order-12345",      // 幂等键
  "task_queue": "fulfillment-workers",
  "input": {
    "order_id": "12345",
    "customer_id": "cust-789",
    "items": [{"sku": "ABC", "qty": 2}]
  },
  "execution_timeout": "PT24H",       // ISO 8601 时间段
  "retry_policy": {
    "max_attempts": 3,
    "initial_interval": "PT5S",
    "backoff_coefficient": 2.0,
    "max_interval": "PT5M"
  },
  "memo": {"priority": "high"}
}

// 响应
{
  "workflow_id": "order-12345",
  "run_id": "run-a1b2c3d4",
  "status": "RUNNING",
  "started_at": "2026-03-01T10:00:00Z",
  "namespace": "prod"
}
```

---

## 3. 数据模型

### Workflow 定义表

```sql
CREATE TABLE workflow_definitions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  namespace_id  UUID NOT NULL REFERENCES namespaces(id),
  workflow_type VARCHAR(255) NOT NULL,
  version       INT NOT NULL DEFAULT 1,
  definition    JSONB NOT NULL,       -- DAG 结构或代码引用
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  created_by    VARCHAR(255),

  UNIQUE(namespace_id, workflow_type, version)
);
```

### Workflow 执行表

```sql
CREATE TABLE workflow_executions (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  namespace_id         UUID NOT NULL REFERENCES namespaces(id),
  workflow_id          VARCHAR(255) NOT NULL,  -- 用户提供的幂等键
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
  UNIQUE(namespace_id, workflow_id)               -- 强制每个 workflow_id 只有一个活跃运行
);
```

### 任务/Activity 表

```sql
CREATE TABLE tasks (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_run_id   UUID NOT NULL REFERENCES workflow_executions(id),
  task_type         VARCHAR(255) NOT NULL,
  task_queue        VARCHAR(255) NOT NULL,
  sequence_number   INT NOT NULL,           -- 在 workflow 历史中的位置
  status            VARCHAR(50) NOT NULL,   -- PENDING, SCHEDULED, RUNNING, SUCCESS, FAILED, TIMED_OUT
  priority          INT DEFAULT 0,          -- 值越高越紧急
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
  worker_id         VARCHAR(255),           -- 哪个 worker 正在执行
  task_token        VARCHAR(512) UNIQUE,    -- 用于 worker 回调的不透明令牌
  heartbeat_at      TIMESTAMPTZ,

  INDEX idx_workflow_run (workflow_run_id),
  INDEX idx_task_queue_status (task_queue, status, priority DESC),
  INDEX idx_scheduled_at (status, scheduled_at),
  INDEX idx_heartbeat (status, heartbeat_at)
);
```

### Workflow 事件历史表

```sql
-- Temporal 风格：用于持久化执行的追加型事件日志
CREATE TABLE workflow_events (
  id              BIGSERIAL PRIMARY KEY,
  workflow_run_id UUID NOT NULL REFERENCES workflow_executions(id),
  sequence_number INT NOT NULL,
  event_type      VARCHAR(100) NOT NULL,    -- WORKFLOW_STARTED, TASK_SCHEDULED, TASK_STARTED 等
  attributes      JSONB NOT NULL,           -- 事件特定的负载数据
  timestamp       TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(workflow_run_id, sequence_number),
  INDEX idx_workflow_events (workflow_run_id, sequence_number)
);
```

### 调度表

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

### Namespace/租户表

```sql
CREATE TABLE namespaces (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name               VARCHAR(255) UNIQUE NOT NULL,
  description        TEXT,
  retention_days     INT DEFAULT 90,
  max_concurrent_wf  INT DEFAULT 10000,       -- 配额：最大并发 workflow 数
  max_tasks_per_sec  INT DEFAULT 1000,        -- 配额：速率限制
  global_search      BOOLEAN DEFAULT FALSE,
  created_at         TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 4. 高层架构

```html preview title="高层架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>高层架构</title>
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
    <h1>高层架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1472" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-0-0-title 22-distributed-task-scheduler-0-0-desc">
        <title id="22-distributed-task-scheduler-0-0-title">高层架构</title>
        <desc id="22-distributed-task-scheduler-0-0-desc">4. 高层架构：Architecture图，展示 Web UI (Dashboard), CLI / SDK (Python/Go/JS), REST API Clients, gRPC API Clients 等关键节点 之间的关系与流转。</desc>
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

### 调度器服务基于 Leader 选举的高可用

```
+-------------------+     etcd 心跳           +-------------------+
|  调度器节点 1      |<----------------------->|  调度器节点 2      |
|  (LEADER)         |                         |  (STANDBY)        |
|                   |    etcd 分布式            |                   |
|  - 运行 cron 循环  |         锁              |  - 监视 leader    |
|  - 分发            |<----------------------->|  - 准备在 < 5s    |
|    任务            |                         |    内接管          |
|  - 监控            |                         |                   |
+-------------------+     +----------+        +-------------------+
                           |   etcd   |
                           | 集群     |
                           +----------+
```

---

## 5. DAG 执行引擎

### DAG 结构与拓扑排序

Workflow 被建模为有向无环图（DAG），其中：

- **节点** = 单个任务/活动
- **边** = 依赖关系（A -> B 表示 B 依赖于 A）

```html preview title="DAG 结构与拓扑排序"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DAG 结构与拓扑排序</title>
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
    <h1>DAG 结构与拓扑排序</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 632" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-1-1-title 22-distributed-task-scheduler-1-1-desc">
        <title id="22-distributed-task-scheduler-1-1-title">DAG 结构与拓扑排序</title>
        <desc id="22-distributed-task-scheduler-1-1-desc">DAG 结构与拓扑排序：Architecture图，展示 validate_order (no dependencies), charge_customer, reserve_inventory, ship_order 等关键节点 之间的关系与流转。</desc>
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

### 拓扑排序算法（Kahn 算法）

```python
from collections import defaultdict, deque
from typing import List, Dict, Set

class DAGExecutionEngine:
    def __init__(self, tasks: List[dict], dependencies: List[tuple]):
        # tasks: [{"id": "A", "type": "validate_order"}, ...]
        # dependencies: [("A", "B"), ...] 表示 B 依赖于 A
        self.tasks = {t["id"]: t for t in tasks}
        self.dependents = defaultdict(set)    # A -> {B, C}（谁依赖 A）
        self.prerequisites = defaultdict(set) # B -> {A}（B 需要什么）
        self.in_degree = defaultdict(int)

        for (upstream, downstream) in dependencies:
            self.dependents[upstream].add(downstream)
            self.prerequisites[downstream].add(upstream)
            self.in_degree[downstream] += 1

        # 初始化没有前置依赖的任务
        for task_id in self.tasks:
            if self.in_degree[task_id] == 0:
                self.in_degree[task_id] = 0  # 确保键存在

    def get_runnable_tasks(self, completed: Set[str]) -> List[str]:
        """返回所有前置条件已满足的任务。"""
        runnable = []
        for task_id in self.tasks:
            prereqs = self.prerequisites[task_id]
            if prereqs.issubset(completed) and task_id not in completed:
                runnable.append(task_id)
        return runnable

    def topological_order(self) -> List[str]:
        """通过 Kahn 算法返回一个有效的执行顺序。"""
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
            raise ValueError("DAG 中检测到环！")
        return order

    def on_task_complete(self, task_id: str, completed: Set[str]) -> List[str]:
        """当任务完成时调用。返回新的可运行任务。"""
        completed.add(task_id)
        newly_runnable = []
        for dependent in self.dependents[task_id]:
            if self.prerequisites[dependent].issubset(completed):
                newly_runnable.append(dependent)
        return newly_runnable
```

### 并行执行模型

```
时间  0s:  [validate_order]                          <- 深度 0（无依赖）
时间  5s:  [charge_customer] [reserve_inventory]     <- 深度 1（并行）
时间 15s:  [ship_order]                              <- 深度 2（fan-in：等待两者完成）
时间 25s:  [send_confirm_email] [update_analytics]   <- 深度 3（并行）

总挂钟时间：25s（相比顺序执行约 50s）
```

### 框架比较：Temporal vs Airflow vs Celery

| 特性                    | Temporal                       | Apache Airflow                  | Celery                        |
| ----------------------- | ------------------------------ | ------------------------------- | ----------------------------- |
| **范式**                | Workflow-as-code（持久化执行） | DAG-as-config（Python）         | 带有链的任务队列              |
| **Workflow 定义**       | 代码（Go、Python、Java、TS）   | Python DAG 文件                 | Python 装饰器                 |
| **状态管理**            | Event sourcing（重放）         | 数据库支持（任务实例）          | 无状态（结果存储在 Redis/DB） |
| **持久性**              | 内置（事件历史）               | 需要仔细的数据库配置            | 除非特别配置否则是尽力而为    |
| **精确一次**            | 是（通过幂等 SDK）             | 部分支持（幂等性非自动）        | 否（默认至少一次）            |
| **长时间运行 workflow** | 优秀（可运行数月/年）          | 差（调度器循环重启）            | 差（任务超时）                |
| **动态任务生成**        | 原生支持（动态 activity）      | 有限（2.3+ 版本的动态任务映射） | 是（chains、chords）          |
| **可视化/UI**           | Temporal Web                   | Airflow Web UI                  | Flower（基础）                |
| **版本管理**            | 内置 workflow 版本管理         | 有限                            | 无                            |
| **规模（任务/秒）**     | 10K+                           | ~100-500                        | 10K+（需要合适的 broker）     |
| **运维复杂度**          | 中等（托管版：Temporal Cloud） | 高（调度器、worker、数据库）    | 低-中等                       |
| **最适用场景**          | 微服务编排、长时间运行业务流程 | 批处理 ETL 管道、数据工程       | 简单异步任务处理              |

### Workflow-as-Code（Temporal）vs DAG-as-Config（Airflow）

```python
# ===== TEMPORAL: Workflow-as-Code =====
# 看起来像普通代码；Temporal 通过事件重放处理持久性

@workflow.defn
class OrderFulfillmentWorkflow:
    @workflow.run
    async def run(self, order: OrderInput) -> OrderResult:
        # 每个 activity 调用都会自动重试并具有持久性
        validated = await workflow.execute_activity(
            validate_order,
            order,
            start_to_close_timeout=timedelta(seconds=30)
        )

        # 真正的并行执行 - 只需使用 asyncio
        charge_result, reserve_result = await asyncio.gather(
            workflow.execute_activity(charge_customer, validated),
            workflow.execute_activity(reserve_inventory, validated)
        )

        # 条件逻辑就是普通 Python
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
# 声明式图结构；调度器周期性地评估它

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

    # 定义依赖图
    validate >> [charge, reserve]     # fan-out：并行
    [charge, reserve] >> ship         # fan-in：等待两者完成
    ship >> [email, analytics]        # fan-out：并行
```

---

## 6. 任务队列架构

### 队列设计

```html preview title="队列设计"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>队列设计</title>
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
    <h1>队列设计</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 544" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-2-2-title 22-distributed-task-scheduler-2-2-desc">
        <title id="22-distributed-task-scheduler-2-2-title">队列设计</title>
        <desc id="22-distributed-task-scheduler-2-2-desc">队列设计：Architecture图，展示 Scheduler, Queue Router (routes by task_type, tenant, priority), Priority HIGH Queue (Redis ZSET), Priority NORMAL Queue (Redis ZSET) 等关键节点 之间的关系与流转。</desc>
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

### 基于 Redis 的优先级队列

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

    def enqueue(self, task: dict, queue: str, priority: int = 0,
                delay_seconds: float = 0) -> str:
        task_json = json.dumps(task)
        if delay_seconds > 0:
            execute_at = time.time() + delay_seconds
            self.redis.zadd(self.DELAYED_KEY, {task_json: execute_at})
        else:
            # Score = -priority，这样最高优先级先出队
            score = -priority * 1e12 + time.time()
            key = self.QUEUE_KEY.format(task_queue=queue, priority=priority)
            self.redis.zadd(key, {task_json: score})
        return task["id"]

    def dequeue(self, queue: str, worker_id: str) -> dict | None:
        # 先尝试高优先级，然后普通，然后低优先级
        for priority in ["high", "normal", "low"]:
            key = self.QUEUE_KEY.format(task_queue=queue, priority=priority)
            # 使用 Lua 脚本原子性地弹出并跟踪，实现精确一次出队
            result = self.redis.zpopmin(key, 1)
            if result:
                task_json, _ = result[0]
                task = json.loads(task_json)
                # 跟踪进行中的任务并设置过期时间（心跳超时）
                inflight_key = f"{self.INFLIGHT_KEY}:{task['id']}"
                self.redis.setex(inflight_key, 60, json.dumps({
                    "task": task,
                    "worker_id": worker_id,
                    "claimed_at": time.time()
                }))
                return task
        return None

    def process_delayed_queue(self):
        """将符合条件的延迟任务移动到主队列。每 100ms 运行一次。"""
        now = time.time()
        # 获取所有 score <= now 的任务
        tasks = self.redis.zrangebyscore(self.DELAYED_KEY, 0, now, withscores=False)
        for task_json in tasks:
            task = json.loads(task_json)
            # 原子操作：从延迟队列移除，添加到主队列
            pipe = self.redis.pipeline()
            pipe.zrem(self.DELAYED_KEY, task_json)
            pipe.zadd(
                self.QUEUE_KEY.format(task_queue=task["queue"], priority="normal"),
                {task_json: time.time()}
            )
            pipe.execute()
```

### Worker 池架构

```
+------------------------------------------------------------------+
|                        WORKER 池                                   |
+------------------------------------------------------------------+

  +------------+   poll（长轮询，20s）    +------------------+
  |  Worker 1  |<------------------------->|   任务队列        |
  |            |                           |   (Redis/Kafka)  |
  |  Goroutine |   每 10s 发送心跳          |                  |
  |  池: 40    |-------------------------->|                  |
  |  个槽位     |                           +------------------+
  +------------+
  +------------+
  |  Worker 2  |   通过                    +------------------+
  |            |   HPA (k8s) 或            |  调度器            |
  |  槽位: 40  |   队列深度指标自动扩展 ---->|  (监控队列          |
  +------------+                           |  深度，扩展        |
  +------------+                           |  worker)          |
  |  Worker N  |                           +------------------+
  |            |
  +------------+

  Worker 注册：
  - 启动时：在 Redis 中注册 {worker_id, capabilities, capacity}
  - 持续：每 10s 发送心跳及当前负载
  - 关闭时：优雅排空（完成进行中的任务，停止轮询）
```

---

## 7. 精确一次执行

### 挑战

```
+-------------------+
|   调度器           |
|                   |  (1) 入队任务
|  任务已分发        +---------------------> 队列
|                   |
+-------------------+
         |
         | (2) Worker 出队，开始执行
         v
+-------------------+
|   Worker          |
|                   |
|  执行任务          |
|                   |
+-------------------+
         |
         |  此处发生崩溃！
         |
         v
  任务已运行但完成状态未记录。
  调度器认为任务仍在运行。
  超时后重新调度 --> 双重执行！
```

### 幂等令牌策略

```python
class IdempotentTaskExecutor:
    def __init__(self, db, redis):
        self.db = db
        self.redis = redis

    def execute(self, task_token: str, task_fn, inputs: dict) -> dict:
        # 1. 检查是否已完成（幂等性检查）
        cache_key = f"task:result:{task_token}"
        cached = self.redis.get(cache_key)
        if cached:
            return json.loads(cached)  # 返回之前计算的结果

        # 2. 检查数据库中的完成记录
        existing = self.db.query(
            "SELECT output FROM tasks WHERE task_token = $1 AND status = 'SUCCESS'",
            task_token
        )
        if existing:
            result = existing[0]["output"]
            self.redis.setex(cache_key, 3600, json.dumps(result))
            return result

        # 3. 执行任务
        result = task_fn(**inputs)

        # 4. 在返回给调用者之前原子性地持久化结果
        self.db.execute("""
            UPDATE tasks
            SET status = 'SUCCESS', output = $1, completed_at = NOW()
            WHERE task_token = $2 AND status = 'RUNNING'
        """, json.dumps(result), task_token)

        # 5. 缓存结果以便快速去重
        self.redis.setex(cache_key, 3600, json.dumps(result))
        return result
```

### 通过 Workflow ID 唯一性进行去重

```sql
-- 强制：每个 namespace 中每个 workflow_id 只有一个活跃执行
-- UNIQUE 约束防止并发重复启动

INSERT INTO workflow_executions (namespace_id, workflow_id, run_id, status, ...)
VALUES ($1, $2, gen_random_uuid(), 'RUNNING', ...)
ON CONFLICT (namespace_id, workflow_id) DO NOTHING
RETURNING id;

-- 如果没有返回行，说明该 ID 的 workflow 已存在。
-- 调用者应获取现有执行并返回其 run_id。
```

---

## 8. 重试策略

### 策略比较

```
固定重试（朴素方式）：
  第 1 次尝试 t=0
  第 2 次尝试 t=5s
  第 3 次尝试 t=5s     -- 如果很多任务同时失败会产生惊群效应

指数退避：
  第 1 次尝试 t=0
  第 2 次尝试 t=2s      (base=2, multiplier=2^0 * 2 = 2)
  第 3 次尝试 t=6s      (2 + 2^1 * 2 = 6)
  第 4 次尝试 t=14s     (6 + 2^2 * 2 = 14)
  第 5 次尝试 t=30s     (14 + 2^3 * 2 = 30)
  ... 上限为 max_interval

指数退避 + 抖动（推荐）：
  第 N 次等待：min(max_interval, base * 2^(n-1)) * random(0.5, 1.5)
  将重试分散在时间上以避免惊群效应

时间线：
t=0s    [任务]--失败
t=2.3s  [任务]--失败    (2s * 抖动 1.15)
t=7.8s  [任务]--失败    (4s + 2.3s * 抖动 0.88)
t=19.2s [任务]--失败    (8s + 7.8s * 抖动 1.42)
t=MAX   [任务]--失败 --> DLQ（死信队列）
```

### 重试策略实现

```python
import random
import math

@dataclass
class RetryPolicy:
    max_attempts: int = 3
    initial_interval_sec: float = 1.0
    backoff_coefficient: float = 2.0
    max_interval_sec: float = 300.0   # 5 分钟
    jitter_factor: float = 0.2        # +/- 20% 抖动
    non_retryable_errors: list = None  # 绕过重试的错误类型

class RetryScheduler:
    def compute_next_retry_delay(self, policy: RetryPolicy, attempt: int) -> float:
        """返回下次重试前的延迟秒数。"""
        if attempt >= policy.max_attempts:
            return None  # 不再重试；发送到 DLQ

        # 指数退避
        backoff = policy.initial_interval_sec * (policy.backoff_coefficient ** (attempt - 1))

        # 上限为最大间隔
        backoff = min(backoff, policy.max_interval_sec)

        # 添加抖动：在 [backoff*(1-jitter), backoff*(1+jitter)] 范围内均匀随机
        jitter = backoff * policy.jitter_factor
        final_delay = backoff + random.uniform(-jitter, jitter)

        return max(0, final_delay)  # 确保非负

    def should_retry(self, policy: RetryPolicy, error: Exception, attempt: int) -> bool:
        if attempt >= policy.max_attempts:
            return False
        if policy.non_retryable_errors:
            for err_type in policy.non_retryable_errors:
                if isinstance(error, err_type):
                    return False
        return True
```

### 死信队列（DLQ）

```
任务在 max_attempts 次后失败
         |
         v
  +---------------+
  |      DLQ      |  -- 持久化到数据库中，包含完整错误上下文
  |               |
  | - task_id     |
  | - workflow_id |
  | - 错误日志     |
  | - 尝试次数     |
  | - 输入数据     |
  +-------+-------+
          |
          +---> 告警运维团队（PagerDuty / Slack）
          |
          +---> 手动重试界面（管理后台 UI）
          |
          +---> 自动分析：分类错误类型，
                跟踪每种任务类型的 DLQ 增长率
```

---

## 9. Cron 调度

### Cron 表达式解析

```
标准 5 字段 cron：
  * * * * *
  | | | | |
  | | | | +--- 星期几 (0=周日, 6=周六)
  | | | +----- 月份 (1-12)
  | | +------- 月中日 (1-31)
  | +--------- 小时 (0-23)
  +----------- 分钟 (0-59)

示例：
  "0 9 * * MON-FRI"    -- 周一到周五上午 9:00
  "*/15 * * * *"       -- 每 15 分钟
  "0 0 1 * *"          -- 每月 1 号午夜
  "@daily"             -- "0 0 * * *" 的别名
  "@hourly"            -- "0 * * * *" 的别名
```

### 调度器循环（Airflow 风格）

```python
class CronScheduler:
    def __init__(self, db, workflow_service, check_interval_sec=5):
        self.db = db
        self.workflow_service = workflow_service
        self.check_interval = check_interval_sec

    async def scheduler_loop(self):
        """主调度循环：仅在 leader 节点运行。"""
        while True:
            now = datetime.utcnow()

            # 1. 获取所有到期的调度
            due_schedules = await self.db.query("""
                SELECT * FROM schedules
                WHERE is_paused = FALSE
                  AND next_trigger_at <= $1
                ORDER BY next_trigger_at ASC
                LIMIT 1000
            """, now)

            for schedule in due_schedules:
                await self.trigger_schedule(schedule, now)

            # 2. 休眠到下次检查
            await asyncio.sleep(self.check_interval)

    async def trigger_schedule(self, schedule: dict, now: datetime):
        # 处理重叠策略
        if schedule["overlap_policy"] == "SKIP":
            running = await self.check_running_instance(schedule["id"])
            if running:
                # 跳过本次运行；仍然推进 next_trigger_at
                await self.advance_next_trigger(schedule, now)
                return

        # 启动 workflow
        await self.workflow_service.start_workflow(
            workflow_type=schedule["workflow_type"],
            workflow_id=f"{schedule['id']}-{now.isoformat()}",
            task_queue=schedule["task_queue"],
            input=schedule["workflow_input"],
        )

        # 推进下次触发时间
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

### 时区处理

```python
from zoneinfo import ZoneInfo
from croniter import croniter
from datetime import datetime

def compute_next_run(cron_expr: str, timezone: str, after: datetime) -> datetime:
    tz = ZoneInfo(timezone)

    # 将 'after' 转换为本地时区供 croniter 使用（正确处理夏令时）
    after_local = after.astimezone(tz)

    cron = croniter(cron_expr, after_local)
    next_run_local = cron.get_next(datetime)

    # 转换回 UTC 进行存储
    return next_run_local.astimezone(ZoneInfo("UTC"))
```

### 错过调度的补偿

```
场景：调度器宕机 2 小时。错过了 8 次每小时的 cron 运行。

重叠策略选项：
  SKIP:          仅触发最近错过的一次运行（ETL 最常用）
  BUFFER:        将所有 8 次错过的运行排队（对长任务有风险）
  ALLOW:         立即触发所有错过的运行（真正的回填）
  CANCEL_OTHER:  取消当前正在运行的，触发最近错过的

补偿窗口：
  - 每个调度可配置（默认：1 小时）
  - 仅回填补偿窗口内的运行
  - 超出补偿窗口的运行被静默跳过

实现：
  调度器重启时：
    1. 对于每个 last_triggered_at < now 的调度：
    2. 计算 last_triggered_at 和 now 之间所有错过的触发时间
    3. 应用 overlap_policy 确定哪些需要触发
    4. 触发确定的集合（遵守 catchup_window）
    5. 将 next_trigger_at 推进到正确的未来时间
```

---

## 10. Worker 心跳与故障检测

### 心跳协议

```
Worker 生命周期：

  启动                       运行中                      关闭
     |                          |                           |
     v                          v                           v
  注册                     每 T 秒发送心跳              注销 + 排空
  {worker_id,              {worker_id,                 进行中的任务
   capabilities,            in_flight_tasks,
   max_concurrency,         current_load,
   task_types}              timestamp}
  到 Redis
     |                          |
     |                  如果心跳缺失
     |                  超过 3*T 秒：
     |                     -> Worker 被声明为死亡
     |                     -> 进行中的任务被回收
     |                     -> 任务重新入队
```

### 故障检测与任务回收

```python
class HeartbeatMonitor:
    HEARTBEAT_INTERVAL = 10    # worker 每 10s 发送一次
    TIMEOUT_MULTIPLIER = 3     # 30s 无响应后声明死亡

    def __init__(self, redis, db):
        self.redis = redis
        self.db = db

    async def monitor_loop(self):
        """在调度器节点上持续运行。"""
        while True:
            await self.detect_failed_workers()
            await asyncio.sleep(5)   # 每 5 秒检查一次

    async def detect_failed_workers(self):
        now = time.time()
        deadline = now - (self.HEARTBEAT_INTERVAL * self.TIMEOUT_MULTIPLIER)

        # 获取所有最后心跳早于截止时间的 worker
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
        # 查找分配给该 worker 且仍在 RUNNING 状态的所有任务
        stuck_tasks = await self.db.query("""
            SELECT id, workflow_run_id, task_queue, attempt, retry_policy
            FROM tasks
            WHERE worker_id = $1
              AND status = 'RUNNING'
        """, worker_id)

        for task in stuck_tasks:
            # 决定：重试还是失败
            retry_policy = task["retry_policy"]
            if task["attempt"] < retry_policy.get("max_attempts", 3):
                # 重新入队进行重试
                delay = compute_retry_delay(retry_policy, task["attempt"])
                await self.enqueue_task(task, delay)
                await self.db.execute("""
                    UPDATE tasks SET status = 'SCHEDULED', worker_id = NULL,
                    attempt = attempt + 1 WHERE id = $1
                """, task["id"])
            else:
                # 已达最大尝试次数，移到 DLQ
                await self.db.execute("""
                    UPDATE tasks SET status = 'FAILED',
                    error = 'Worker 死亡：已超过最大重试次数'
                    WHERE id = $1
                """, task["id"])
                await self.mark_workflow_failed(task["workflow_run_id"], task["id"])
```

---

## 11. 任务状态机

### 状态转换

```html preview title="状态转换"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>状态转换</title>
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
    <h1>状态转换</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 836" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-3-3-title 22-distributed-task-scheduler-3-3-desc">
        <title id="22-distributed-task-scheduler-3-3-title">状态转换</title>
        <desc id="22-distributed-task-scheduler-3-3-desc">状态转换：State Machine图，展示 [start], PENDING, SCHEDULED, RUNNING 等关键节点 之间的关系与流转。</desc>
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

### 状态机实现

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

# 有效转换：(从, 到)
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
    (TaskStatus.FAILED,     TaskStatus.SCHEDULED),  # 重试
    (TaskStatus.TIMED_OUT,  TaskStatus.SCHEDULED),  # 重试
    (TaskStatus.DEFERRED,   TaskStatus.SCHEDULED),  # 收到信号
}

def transition(current: TaskStatus, next_state: TaskStatus) -> TaskStatus:
    if (current, next_state) not in VALID_TRANSITIONS:
        raise ValueError(
            f"无效的状态转换：{current.value} -> {next_state.value}"
        )
    return next_state
```

---

## 12. 持久化执行（Temporal）

### Event Sourcing 模型

Temporal 的核心创新：workflow 通过**重放其事件历史**来重建。不直接存储 workflow 状态——只存储追加型的事件序列。

```
Workflow order-12345 的事件历史：

序号 | 事件类型                 | 属性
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

### Workflow 重放机制

```
Worker 在事件 8 处崩溃（reserve_inventory 正在运行）：

  1. 新 worker 为 workflow order-12345 启动
  2. Temporal 获取完整的事件历史（事件 1-10）
  3. Worker 重放历史：
     - 确定性地重新执行 workflow 代码
     - 当代码执行到 "await execute_activity(validate_order)"：
       --> 历史显示 TASK_COMPLETED 在序号 4 --> 返回缓存的输出
     - 当代码执行到 "await gather(charge_customer, reserve_inventory)"：
       --> 历史显示两者都 COMPLETED（序号 9、10）--> 返回缓存的输出
     - 当代码执行到 "await execute_activity(ship_order)"：
       --> 历史中没有完成记录 --> 实际调度新任务
  4. 从中断处继续执行

关键约束：Workflow 代码必须是确定性的
  - 不能直接使用随机数
  - 不能直接调用 time.now()（使用 workflow.now() 代替，它使用事件时间戳）
  - 不能在 activity 之外进行外部调用
  - 非确定性 = 重放偏离 = workflow 损坏
```

### 代码变更的 Workflow 版本管理

```python
# 问题：已部署的 workflow 不能在执行过程中更改代码
# 解决方案：使用 workflow.get_version() 安全地分支

@workflow.defn
class OrderFulfillmentWorkflow:
    @workflow.run
    async def run(self, order: OrderInput) -> OrderResult:
        # v1 代码始终使用 validate_order_v1
        # v2 添加了欺诈检查步骤

        version = workflow.get_version(
            "add-fraud-check",        # 变更 ID（不可变标签）
            min_supported=1,
            max_supported=2
        )

        if version == 1:
            # 旧代码路径（用于此次部署前启动的 workflow）
            validated = await workflow.execute_activity(validate_order_v1, order)
        else:
            # 新代码路径（version 2+）
            await workflow.execute_activity(fraud_check, order)
            validated = await workflow.execute_activity(validate_order_v2, order)

        # 继续 workflow 的其余部分...
```

---

## 13. Saga 模式实现分布式事务

### 问题：没有 2PC 的多服务 workflow

```
订单需要：
  1. 向支付服务收费    （外部服务）
  2. 向库存服务预留    （外部服务）
  3. 向物流服务下单    （外部服务）

如果步骤 3 失败，我们必须撤销步骤 1 和 2。
跨微服务无法使用两阶段提交。
解决方案：带补偿事务的 SAGA。
```

### 基于编排的 Saga

```html preview title="基于编排的 Saga"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>基于编排的 Saga</title>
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
    <h1>基于编排的 Saga</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="22-distributed-task-scheduler-4-4-title 22-distributed-task-scheduler-4-4-desc">
        <title id="22-distributed-task-scheduler-4-4-title">基于编排的 Saga</title>
        <desc id="22-distributed-task-scheduler-4-4-desc">基于编排的 Saga：Sequence图，展示 OrderService, PaymentService, InventoryService, ShippingService 之间的关系与流转。</desc>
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

### 基于协调器的 Saga（推荐与 Temporal 配合使用）

```python
@workflow.defn
class OrderSagaWorkflow:
    @workflow.run
    async def run(self, order: OrderInput) -> OrderResult:
        # 跟踪已完成步骤以便补偿
        completed_steps = []

        try:
            # 步骤 1：收取付款
            charge = await workflow.execute_activity(
                charge_customer,
                order,
                start_to_close_timeout=timedelta(seconds=30)
            )
            completed_steps.append(("charge", charge))

            # 步骤 2：预留库存
            reservation = await workflow.execute_activity(
                reserve_inventory,
                order,
                start_to_close_timeout=timedelta(seconds=30)
            )
            completed_steps.append(("reservation", reservation))

            # 步骤 3：预订物流
            shipping = await workflow.execute_activity(
                book_shipping,
                order,
                start_to_close_timeout=timedelta(seconds=30)
            )
            completed_steps.append(("shipping", shipping))

            return OrderResult(status="completed", shipping=shipping)

        except Exception as e:
            # 以逆序运行补偿事务
            await self.compensate(completed_steps, order)
            raise

    async def compensate(self, completed_steps: list, order: OrderInput):
        for step_name, step_result in reversed(completed_steps):
            if step_name == "shipping":
                await workflow.execute_activity(
                    cancel_shipping, step_result,
                    retry_policy=RetryPolicy(max_attempts=10)  # 必须成功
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

## 14. 限流与背压

### 任务执行限流

```
+-----------------------------------------------------------------------+
|                    限流层                                               |
+-----------------------------------------------------------------------+

第 1 层：Namespace 级别（每个租户的全局配额）
  - 每个 namespace 的最大任务数/秒（在 namespace 表中配置）
  - 在 API Gateway 使用令牌桶算法强制执行

第 2 层：任务队列级别
  - 每个队列的最大并发任务数（防止队列饥饿）
  - 队列深度阈值触发 worker 自动扩展

第 3 层：Worker 级别
  - 每个 worker 的最大并发 goroutine/线程
  - 背压：worker 达到容量上限时停止轮询

第 4 层：下游依赖
  - Activity worker 对外部 API 调用进行限流
  - 例如，Stripe API：每个账户 100 请求/秒
```

### 令牌桶限流器（按 Namespace）

```python
class NamespaceRateLimiter:
    def __init__(self, redis, namespace_id: str, max_tasks_per_sec: int):
        self.redis = redis
        self.key = f"ratelimit:{namespace_id}"
        self.max_per_sec = max_tasks_per_sec

    def allow_task(self) -> bool:
        """如果允许任务返回 True，如果被限流返回 False。"""
        now = time.time()
        window_start = int(now)  # 1 秒滑动窗口

        pipe = self.redis.pipeline()
        pipe.zadd(self.key, {f"{now}:{random.random()}": now})
        pipe.zremrangebyscore(self.key, 0, now - 1)  # 移除旧条目
        pipe.zcard(self.key)
        pipe.expire(self.key, 2)
        results = pipe.execute()

        count = results[2]
        return count <= self.max_per_sec
```

### 通过队列深度监控实现背压

```
队列深度    |  动作
-------------|--------------------------------------------------
0-100        |  正常：worker 自由轮询
101-500      |  警告：触发 worker 扩容
501-1000     |  高负载：以 429 拒绝新任务提交
1001+        |  严重：启动断路器，告警运维
             |  新 workflow 排队到溢出缓冲区

自动扩展器监控指标：
  queue_depth > 200 持续 60s  --> worker 扩容 25%
  queue_depth < 10 持续 300s  --> worker 缩容 10%
  （每个队列最小=2，最大=100 个 worker）
```

---

## 15. 多租户与公平调度

### Namespace 隔离

```
+------------------------------------------------------------------+
|                     多租户调度器                                     |
+------------------------------------------------------------------+

  Namespace A (prod)          Namespace B (staging)       Namespace C (batch)
  max_tasks/sec: 1000         max_tasks/sec: 100           max_tasks/sec: 500
  max_concurrent_wf: 10000    max_concurrent_wf: 1000      max_concurrent_wf: 5000
  |                           |                             |
  v                           v                             v
+----------------+         +----------------+           +----------------+
|  任务队列 A     |         |  任务队列 B     |           |  任务队列 C     |
|  (专用)         |         |  (专用)         |           |  (专用)         |
+----------------+         +----------------+           +----------------+
  |                           |                             |
  +---------------------------+-----------------------------+
                              |
                   +---------------------+
                   |  公平调度器           |
                   |  (按 namespace       |
                   |   加权轮询)           |
                   +---------------------+
                              |
                   +---------------------+
                   |   共享 Worker        |
                   |   池（经济模式）       |
                   +---------------------+
```

### 公平调度算法（加权公平队列）

```python
class FairScheduler:
    """
    跨 namespace 的加权公平队列。
    防止某个嘈杂租户饿死其他租户。
    """
    def __init__(self, namespaces: list[dict]):
        # namespace: {id, name, weight, max_tasks_per_sec}
        self.queues = {ns["id"]: [] for ns in namespaces}
        self.weights = {ns["id"]: ns["weight"] for ns in namespaces}
        self.virtual_time = {ns["id"]: 0.0 for ns in namespaces}

    def enqueue(self, namespace_id: str, task: dict):
        """将任务添加到 namespace 队列，附带虚拟完成时间。"""
        w = self.weights[namespace_id]
        # 虚拟完成时间 = 虚拟开始时间 + 任务大小 / 权重
        vft = self.virtual_time[namespace_id] + (1.0 / w)
        self.queues[namespace_id].append((vft, task))
        self.virtual_time[namespace_id] = vft

    def dequeue(self) -> dict | None:
        """
        从所有非空 namespace 队列中选择虚拟完成时间最小的任务。
        """
        candidates = []
        for ns_id, queue in self.queues.items():
            if queue:
                candidates.append((queue[0][0], ns_id))  # (vft, ns_id)

        if not candidates:
            return None

        # 选择虚拟完成时间最小的 namespace
        _, chosen_ns = min(candidates)
        _, task = self.queues[chosen_ns].pop(0)
        return task
```

---

## 16. 扩展策略

### 分区策略

```
+------------------------------------------------------------------+
|                    水平扩展                                        |
+------------------------------------------------------------------+

调度器服务：
  - 规模：3-5 个节点（通过 leader 选举实现主备高可用）
  - 分区：leader 处理所有调度；备用节点为热备
  - 替代方案：按 namespace_id 哈希分区实现 active-active

任务队列（Redis Cluster）：
  - 分区：每个 {namespace, task_type} 一个队列
  - Redis Cluster 包含 6 个分片（3 个主节点 + 3 个副本）
  - 每个分片处理队列的子集（一致性哈希）

Worker：
  - 规模：按任务队列水平扩展
  - k8s HPA：基于 queue_depth 指标扩展（通过 KEDA 自定义指标）
  - 目标：保持每个 worker 的 queue_depth < 100
  - 非关键批处理工作负载使用 Spot 实例

数据库（PostgreSQL）：
  - 主节点：处理所有写入
  - 只读副本：服务状态查询（最终一致性可接受）
  - 按 (namespace_id, started_at) 对 workflow_executions 和 tasks 表分区
  - 保留期后将已完成的旧运行归档到冷存储（S3）

事件历史（Temporal 模型）：
  - 按 workflow_id 分片（Temporal Server 默认 128 个分片）
  - 每个分片拥有 workflow 的子集及其事件历史
  - 使用 Cassandra 或 CockroachDB 进行多区域历史存储
```

### 使用 KEDA 自动扩展 Worker

```yaml
# k8s KEDA ScaledObject 用于 worker 自动扩展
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
        listLength: '10' # 当每个副本 > 10 个任务时扩容
```

### 数据库分区

```sql
-- 按月对 workflow_executions 分区以便高效归档
CREATE TABLE workflow_executions_2026_03
  PARTITION OF workflow_executions
  FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');

-- 自动归档超过 retention_days 的已完成运行
CREATE OR REPLACE PROCEDURE archive_old_executions()
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO workflow_executions_archive
  SELECT we.* FROM workflow_executions we
  JOIN namespaces n ON we.namespace_id = n.id
  WHERE we.status IN ('SUCCESS', 'FAILED', 'CANCELLED')
    AND we.closed_at < NOW() - (n.retention_days || ' days')::interval;

  DELETE FROM workflow_executions we
  USING namespaces n
  WHERE we.namespace_id = n.id
    AND we.status IN ('SUCCESS', 'FAILED', 'CANCELLED')
    AND we.closed_at < NOW() - (n.retention_days || ' days')::interval;
END;
$$;
```

---

## 17. 对比：自建 vs 采购

| 维度                    | 自建                   | Temporal（托管）                | Airflow（自托管）     | Celery       |
| ----------------------- | ---------------------- | ------------------------------- | --------------------- | ------------ |
| **搭建时间**            | 6-12 个月              | 数小时（Temporal Cloud）        | 1-2 周                | 数天         |
| **运维成本**            | 高（需要基础设施团队） | 中等（SaaS 费用）               | 高（基础设施 + 运维） | 低-中等      |
| **精确一次**            | 必须自行构建           | 内置                            | 需要手动实现          | 不支持       |
| **持久化执行**          | 实现复杂               | 核心功能                        | 不支持                | 不支持       |
| **长时间运行 workflow** | 可能                   | 优秀（可达数年）                | 差                    | 差           |
| **可视化**              | 需自建                 | Temporal Web UI                 | Airflow UI            | Flower       |
| **大规模成本**          | 初期高，长期较低       | ~$0.25/百万 workflow 操作       | 基础设施成本          | 非常低       |
| **DAG/ETL workflow**    | 需自建                 | 可行但代码冗长                  | 优秀                  | 有限         |
| **微服务编排**          | 需自建                 | 优秀                            | 不太适合              | 有限         |
| **多语言 worker**       | 需自建                 | Go、Java、Python、TS、.NET、PHP | 仅 Python             | 仅 Python    |
| **适用场景**            | 独特需求，需要完全控制 | 微服务 workflow，高可靠性       | 批处理 ETL，数据管道  | 简单异步任务 |

---

## 18. 权衡取舍

### 数据库驱动 vs 队列驱动调度

```
+----------------------------------+------------------------------------+
|  数据库驱动（轮询）               |  队列驱动（推送）                    |
+----------------------------------+------------------------------------+
|  优点：                          |  优点：                              |
|  - 强一致性                      |  - 低延迟分发                        |
|  - 易于查询/审计                  |  - 高吞吐量                          |
|  - 通过数据库锁实现精确一次        |  - 与数据库解耦                      |
|  - 架构更简单                    |  - 天然的背压机制                     |
+----------------------------------+------------------------------------+
|  缺点：                          |  缺点：                              |
|  - 数据库轮询增加负载              |  - 精确一次保证更难                   |
|  - 延迟：轮询间隔                 |  - Broker 故障可能导致消息丢失        |
|  - 高规模时的瓶颈                 |  - 死信处理更复杂                     |
+----------------------------------+------------------------------------+
|  适用于：< 1K 任务/秒,           |  适用于：> 1K 任务/秒,              |
|  需要强一致性                    |  对延迟敏感                          |
+----------------------------------+------------------------------------+
```

### Workflow-as-Code vs DAG-as-Config

| 方面              | Workflow-as-Code (Temporal)  | DAG-as-Config (Airflow)  |
| ----------------- | ---------------------------- | ------------------------ |
| **灵活性**        | 完整编程语言能力             | 受限于 DAG 操作符        |
| **测试**          | 使用标准工具进行单元测试     | 单元测试更困难           |
| **学习曲线**      | 较高（新的编程模型）         | 较低（Python 配置）      |
| **动态 workflow** | 原生支持（循环、条件、递归） | 有限                     |
| **版本管理**      | 内置 workflow 版本管理 API   | 手动管理（DAG 文件管理） |
| **确定性要求**    | 严格（基于重放）             | 无要求                   |

### 关键设计权衡

| 决策         | 选项 A            | 选项 B                 | 建议                                                    |
| ------------ | ----------------- | ---------------------- | ------------------------------------------------------- |
| 任务队列后端 | Redis（更低延迟） | Kafka（更高持久性）    | 任务 < 1MB 用 Redis；事件驱动触发用 Kafka               |
| 调度器高可用 | 单 leader（简单） | 分片 active-active     | 单 leader + 快速故障转移适用于 < 100K 调度              |
| 状态存储     | PostgreSQL (ACID) | Cassandra（可扩展）    | 5 万并发 workflow 以内用 PostgreSQL；超过后用 Cassandra |
| Worker 轮询  | 短轮询（1s）      | 长轮询（20s）          | 长轮询：降低 20 倍数据库负载                            |
| 历史存储     | 关系型数据库      | 追加型日志（Kafka/S3） | Temporal 风格重放使用追加型日志                         |

---

## 19. 常见面试追问

### 问：如何防止任务重复执行？

**答：** 三层防御：

1. **幂等键**：每个任务都有唯一的 `task_token`。Worker 在执行前检查是否已有 `SUCCESS` 记录。
2. **数据库约束**：`UNIQUE(namespace_id, workflow_id)` 防止重复启动 workflow。
3. **乐观锁**：原子性更新任务状态：`UPDATE tasks SET status='RUNNING' WHERE id=$1 AND status='SCHEDULED'`。如果更新 0 行，说明另一个 worker 已认领。

### 问：当需要更改 workflow 代码时，Temporal 如何处理 workflow 版本管理？

**答：** Temporal 提供 `workflow.get_version(changeId, minSupported, maxSupported)`。正在运行的 workflow 正在重放其历史——你不能在重放过程中更改代码路径。版本管理 API 允许你分支：旧的进行中 workflow 走旧代码路径（version 1），新 workflow 走新代码路径（version 2）。在所有 v1 workflow 完成后，移除 v1 分支。

### 问：如何处理执行时间超出预期的任务？

**答：** 三种机制：

1. **心跳延期**：Worker 发送周期性心跳来延长任务截止时间。如果心跳停止，任务在 `heartbeat_timeout` 后超时。
2. **执行超时**：总执行时间的硬上限；任务被终止后重试或标记为失败。
3. **异步任务**：对于非常耗时的操作，使用异步任务模式——worker 立即返回并附带回调 URL，外部系统完成后回调（Temporal 的 `wait_for_signal`）。

### 问：如何扩展到 100K 任务/秒？

**答：**

- **按 `(task_type, namespace)` 分区任务队列**——每个队列独立扩展。
- **按 workflow namespace 或 ID 哈希范围分片调度器**。
- **此规模下使用 Kafka 代替 Redis** 作为任务队列（Kafka 分区消费者 = 专用 worker 组）。
- **分离热路径和冷路径**：短生命周期任务使用内存队列；长时间运行 workflow 使用数据库支持的状态。
- **使用 KEDA 水平扩展 worker**，基于队列深度指标。

### 问：如何实现 workflow 搜索/可见性？

**答：** 双写模式：

1. 所有 workflow 状态变更写入 **PostgreSQL**（真实数据源）。
2. 异步流（Debezium CDC）将 workflow 属性索引到 **Elasticsearch**。
3. 搜索 API 查询 Elasticsearch 进行过滤，如 `status = FAILED AND started_at > 7 天前`。
4. 对于 Temporal Cloud：他们原生使用 Elasticsearch 实现 workflow 可见性。
5. 在 workflow_executions 中添加 `search_attributes` JSONB 列用于每个 workflow 的自定义标签（例如 `{"order_id": "12345", "customer_tier": "premium"}`）。

### 问：如何处理 Airflow 调度器的单点故障？

**答：**

- **Airflow 2.6+ 高可用**：多个调度器进程使用分布式锁（Postgres 咨询锁或数据库行锁）来协调，互不干扰。
- **Leader 选举**：每个调度器尝试获取每个 DAG 的锁。第一个获取锁的运行该 DAG 的调度循环。
- **数据库作为协调层**：由于 Airflow 的调度器循环查询数据库来发现待运行的任务，多个调度器可以同时运行——它们使用 `SELECT FOR UPDATE SKIP LOCKED` 来认领 DagRun 而不会重复处理。
- **故障转移时间**：< 30 秒（备用调度器的下一次数据库轮询周期接管工作）。

### 问：Temporal 的 workflow 历史与传统事件日志有什么区别？

**答：** Temporal 的历史是一个**确定性重放日志**——不仅仅是审计日志。关键区别：

- 它是 **workflow 状态的真实数据源**（不是二级审计日志）。
- 它实现**精确重放**：给定历史，你可以在任何时间点重建确切的 workflow 状态。
- 它同时捕获**命令和响应**：`TASK_SCHEDULED`、`TASK_STARTED`、`TASK_COMPLETED` 以及完整的输入/输出。
- 它支持**时间旅行调试**：重放历史到事件 N 来调试发生了什么。
- 大小问题：大型历史（>50K 事件）会减慢重放速度。对于长时间运行的 workflow，使用 `continueAsNew` 定期重置历史。

### 问：如何在租户之间实现公平调度而不产生饥饿？

**答：** **加权公平队列（WFQ）**：

- 每个 namespace 有一个与其 SLA 等级成比例的 `weight`（例如，付费=10，免费=1）。
- 跟踪每个 namespace 的 `virtual finish time`：`vft += task_cost / weight`。
- 始终选择所有 namespace 中 `vft` 最小的任务。
- 这在数学上保证：在任何时间间隔内，每个 namespace 获得的任务与其权重成正比，且没有 namespace 会被饿死（即使低权重的免费层也始终在进展）。
- 此外，强制执行硬限流（每个 namespace 的令牌桶）作为上限。

### 问：Celery 与 Temporal 在微服务编排方面相比如何？

**答：** Celery 是任务队列，不是 workflow 编排器：

- **Celery**：入队单个任务；使用 `chains` 和 `chords` 实现简单排序。没有原生 saga 支持，没有持久化执行，除非仔细配置 `acks_late=True` 和幂等任务，否则是尽力交付。
- **Temporal**：以 workflow 为中心；原生处理多步编排、错误传播、补偿和长时间运行状态。
- 对于带分布式事务的微服务编排，Temporal 远优于 Celery。Celery 适合简单的即发即忘异步任务，如发送邮件或生成缩略图。

### 问：如何实现不触发重复运行的分布式 cron？

**答：**

1. **Leader 选举**：只有 leader 节点触发 cron。备用节点处于空闲状态但准备在 5-10 秒内通过 etcd watch 接管。
2. **幂等触发记录**：在启动 workflow 之前，向 `schedule_runs` 表插入带有 `UNIQUE(schedule_id, scheduled_at)` 的记录。如果插入失败（重复），则跳过。
3. **Workflow ID 包含时间戳**：`workflow_id = f"{schedule_id}-{scheduled_at_epoch}"`。由于 `workflow_id` 在每个 namespace 中是唯一的，尝试启动重复的是空操作。
4. **分布式锁**：使用 Redis `SET NX EX`（不存在则设置，带过期时间）作为每次触发的互斥锁。只有获取到锁的进程才触发。
