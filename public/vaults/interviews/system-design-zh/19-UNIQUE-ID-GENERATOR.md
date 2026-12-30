# 设计唯一 ID 生成器（Snowflake / ULID）

唯一 ID 生成器用于生成全局唯一的标识符，通常具有时间可排序性，适用于没有单一节点能够协调分配的分布式系统。Twitter 的 Snowflake、Discord 的 ID 以及 MongoDB 的 ObjectID 都是真实世界中的例子。这是最具技巧性的系统设计问题之一，因为正确性保证（唯一性、单调性、时钟安全性）与分布式系统的关注点深度交织。

---

## 目录

1. [需求澄清](#1-需求澄清)
2. [API 设计](#2-api-设计)
3. [数据模型](#3-数据模型)
4. [高层架构](#4-高层架构)
5. [ID 生成方案](#5-id-生成方案)
6. [Twitter Snowflake 深入剖析](#6-twitter-snowflake-深入剖析)
7. [UUID 深入剖析](#7-uuid-深入剖析)
8. [ULID 和 TSID](#8-ulid-和-tsid)
9. [时钟同步与 Clock Drift](#9-时钟同步与-clock-drift)
10. [Worker ID 分配](#10-worker-id-分配)
11. [数据库自增与 Ticket Server](#11-数据库自增与-ticket-server)
12. [单调性与 K-Sortability](#12-单调性与-k-sortability)
13. [碰撞概率数学分析](#13-碰撞概率数学分析)
14. [扩展策略](#14-扩展策略)
15. [权衡与替代方案](#15-权衡与替代方案)
16. [常见面试追问](#16-常见面试追问)

---

## 1. 需求澄清

### 1.1 功能需求

| #   | 需求         | 详情                                             |
| --- | ------------ | ------------------------------------------------ |
| F1  | 生成唯一 ID  | 每个生成的 ID 必须在所有节点间全局唯一           |
| F2  | 时间有序     | 后生成的 ID 应排在先生成的 ID 之后（k-sortable） |
| F3  | 数值型       | ID 应能放入 64 位整数（兼容大多数数据库）        |
| F4  | 高吞吐量     | 支持每个节点以极高速率生成 ID                    |
| F5  | 低延迟       | 生成必须近乎即时，无需网络往返                   |
| F6  | 去中心化     | ID 生成时无需中心化协调                          |
| F7  | 可嵌入元数据 | 可从 ID 本身提取数据中心、机器和时间戳信息       |

### 1.2 非功能需求

| #   | 需求     | 目标                                |
| --- | -------- | ----------------------------------- |
| NF1 | 吞吐量   | 每个节点 100,000+ ID/秒             |
| NF2 | 延迟     | ID 生成 p99 < 1 ms                  |
| NF3 | 唯一性   | 正常运行下保证零碰撞                |
| NF4 | 排序     | 跨集群时间可排序（k-sorted）        |
| NF5 | 可用性   | 99.999%（< 5 分钟停机/年）          |
| NF6 | 时钟安全 | 优雅处理 NTP clock drift 和时钟回跳 |
| NF7 | 紧凑性   | ID 必须适合 64 位（long/int64）     |

### 1.3 规模估算

**假设：**

```
峰值 ID 生成速率              : 整个集群 100,000 ID/秒
数据中心数量                   : 4 (us-east, us-west, eu-west, ap-southeast)
每个数据中心的机器数           : 8 个生成器节点
总生成器节点数                 : 4 * 8 = 32 个节点
每个节点每秒 ID 数             : 100,000 / 32 = ~3,125 ID/秒
每个节点每毫秒 ID 数           : ~3 ID/ms（远在 12 位序列号 = 4,096/ms 范围内）

位空间耗尽：
  Snowflake 时间戳位数        : 41 位
  Epoch 偏移（2010-01-01）    : 自定义 epoch
  最大时间戳值                : 2^41 ms = 2,199,023,255,552 ms = ~69.7 年
  耗尽年份                    : 2010 + 69.7 = ~2079

64 位空间（无符号）：
  最大 ID 总数                : 2^63 - 1 = 9,223,372,036,854,775,807
  以 100K ID/秒计算           : 9.2 * 10^18 / 100,000 = 29 亿秒
  即                          : ~92 年以峰值速率持续生成
```

**粗略估算摘要：**

```
+----------------------------------+---------------------+
| 指标                             | 值                  |
+----------------------------------+---------------------+
| 峰值生成速率                     | 100,000 ID/秒       |
| 单节点峰值速率                   | 3,125 ID/秒         |
| 每毫秒每节点序列号空间           | 4,096（12 位）       |
| Snowflake 布局最大节点数         | 1,024（10 位）       |
| 每毫秒最大 ID 数（所有节点）     | 1,024 * 4,096 = 4M  |
| 时间戳使用寿命                   | ~69.7 年             |
| ID 大小                         | 64 位（8 字节）       |
+----------------------------------+---------------------+
```

---

## 2. API 设计

ID 生成器为无法直接嵌入库的服务暴露简单的 HTTP 接口。高性能服务将生成器作为库嵌入，以避免网络开销。

### 2.1 生成单个 ID

```
GET /api/v1/id
Authorization: Bearer <service-token>

Response: 200 OK
{
  "id": "1541815603606036480",
  "id_hex": "0x1563A9FE38E40500",
  "timestamp_ms": 1709290800123,
  "datacenter_id": 2,
  "machine_id": 5,
  "sequence": 0,
  "generated_at": "2026-03-01T12:00:00.123Z"
}
```

### 2.2 批量生成 ID

```
POST /api/v1/ids/batch
Content-Type: application/json
Authorization: Bearer <service-token>

Request Body:
{
  "count": 100,
  "type": "snowflake"
}

Response: 200 OK
{
  "ids": [
    "1541815603606036480",
    "1541815603606036481",
    "1541815603606036482",
    ...
  ],
  "count": 100,
  "generated_at": "2026-03-01T12:00:00.123Z",
  "generator_node": "idgen-dc2-m5"
}
```

### 2.3 解码 ID（内省）

```
GET /api/v1/id/decode/{id}
Authorization: Bearer <service-token>

Response: 200 OK
{
  "id": "1541815603606036480",
  "components": {
    "sign_bit": 0,
    "timestamp_ms": 1709290800123,
    "timestamp_offset_ms": 1247816400123,
    "datacenter_id": 2,
    "machine_id": 5,
    "sequence": 0
  },
  "human_readable": {
    "generated_at": "2026-03-01T12:00:00.123Z",
    "datacenter": "us-east-2",
    "machine": "idgen-dc2-m5",
    "ids_in_same_ms": 1
  }
}
```

### 2.4 健康检查和节点信息

```
GET /api/v1/health
Authorization: Bearer <service-token>

Response: 200 OK
{
  "status": "healthy",
  "node_id": 45,
  "datacenter_id": 2,
  "machine_id": 5,
  "current_timestamp_ms": 1709290800123,
  "sequence": 37,
  "ids_generated_total": 4827391024,
  "ids_generated_last_sec": 8241,
  "clock_last_synced": "2026-03-01T11:59:00.000Z",
  "ntp_offset_ms": 0.3
}
```

---

## 3. 数据模型

### 3.1 生成器节点注册表

跟踪所有已注册的生成器节点及其分配的 worker ID。

```sql
CREATE TABLE id_generator_nodes (
    node_id         INT         PRIMARY KEY,          -- 组合值: (datacenter_id << 5) | machine_id
    datacenter_id   SMALLINT    NOT NULL,              -- 0-31 (5 位)
    machine_id      SMALLINT    NOT NULL,              -- 0-31 (5 位)
    hostname        VARCHAR(255) NOT NULL,
    ip_address      VARCHAR(45) NOT NULL,
    registered_at   TIMESTAMP   NOT NULL DEFAULT NOW(),
    last_heartbeat  TIMESTAMP   NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'active', -- active | retired | failed
    lease_expires   TIMESTAMP,                         -- 用于基于租约的分配
    UNIQUE (datacenter_id, machine_id)
);
```

### 3.2 ID 生成审计日志（可选）

用于调试和事故调查；不在热路径中写入。

```sql
CREATE TABLE id_generation_events (
    event_id        BIGINT      PRIMARY KEY,
    node_id         INT         NOT NULL,
    generated_id    BIGINT      NOT NULL,
    generated_at_ms BIGINT      NOT NULL,             -- Unix 毫秒
    sequence        INT         NOT NULL,
    batch_size      INT         NOT NULL DEFAULT 1,
    client_service  VARCHAR(255),
    logged_at       TIMESTAMP   NOT NULL DEFAULT NOW()
);

-- 按天分区以管理数据保留
-- 按 generated_id 建立索引用于查询
CREATE INDEX idx_generated_id ON id_generation_events(generated_id);
```

### 3.3 内存中的生成器状态

每个生成器进程维护的节点级内存状态。

```
+-------------------------------+
| 生成器节点状态                 |
+-------------------------------+
| datacenter_id  : uint8        | -- 5 位, 0-31
| machine_id     : uint8        | -- 5 位, 0-31
| last_timestamp : int64        | -- 最后生成 ID 的 Unix 毫秒时间戳
| sequence       : int32        | -- 12 位, 0-4095
| mutex          : sync.Mutex   | -- 确保原子性
+-------------------------------+
```

### 3.4 ZooKeeper / etcd 租约节点 Schema

```
/id-generator/
  workers/
    dc1/
      machine-0  -> { "hostname": "idgen-01", "ip": "10.0.1.1", "expires": 1709290860000 }
      machine-1  -> { "hostname": "idgen-02", "ip": "10.0.1.2", "expires": 1709290860000 }
    dc2/
      machine-0  -> { "hostname": "idgen-11", "ip": "10.0.2.1", "expires": 1709290860000 }
  config/
    epoch        -> 1262304000000    -- 自定义 Epoch: 2010-01-01T00:00:00Z（毫秒）
    max_sequence -> 4095
    version      -> "2.1.0"
```

---

## 4. 高层架构

### 4.1 库嵌入式生成（推荐）

```html preview title="1 库嵌入式生成（推荐）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 库嵌入式生成（推荐）</title>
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
      --motion-total: 1600ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>1 库嵌入式生成（推荐）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-0-0-title 19-unique-id-generator-0-0-desc">
        <title id="19-unique-id-generator-0-0-title">1 库嵌入式生成（推荐）</title>
        <desc id="19-unique-id-generator-0-0-desc">4.1 库嵌入式生成（推荐）：Architecture图，展示 Order Service [Snowflake Lib, node_id=5], User Service [Snowflake Lib, node_id=6], Feed Service [Snowflake Lib, node_id=7], ZooKeeper Cluster /id-gen/workers/dc1/machine-0..1 等关键节点 之间的关系与流</desc>
        <defs>
          <pattern id="19-unique-id-generator-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="136" y="48" width="688" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="148" y="52" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="196" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CLIENT SERVICES</text>
        <path class="dd-line-accent" d="M 215,144 V 172 Q 215,180 223,180 H 281 Q 289,180 289,188 V 328" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 273,144 V 188 Q 273,196 281,196 H 283 a 6,6 0 0,1 12,0 H 551 Q 559,196 559,204 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 451,144 V 204 Q 451,212 443,212 H 348 Q 340,212 340,220 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 509,144 V 220 Q 509,228 517,228 H 553 a 6,6 0 0,1 12,0 H 604 Q 612,228 612,236 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 687,144 V 236 Q 687,244 679,244 H 618 a 6,6 0 0,0 -12,0 H 565 a 6,6 0 0,0 -12,0 H 399 Q 391,244 391,252 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 745,144 V 252 Q 745,260 737,260 H 673 Q 665,260 665,268 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 215,144 V 172 Q 215,180 223,180 H 281 Q 289,180 289,188 V 328"/>
        <rect class="dd-mask" x="297" y="248" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="347" y="257" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="366" y="177" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="186" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="348" y="264" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="273" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="510" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="218" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="489" y="225" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="539" y="234" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="753" y="196" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="803" y="205" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Order Service, User Service, Feed Service">
          <rect class="dd-mask" x="152" y="76" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="152" y="76" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="160" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="178" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="244" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <text class="dd-txt-muted" x="244" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Snowflake Lib, node_id=5]</text>
          <rect class="dd-mask" x="388" y="76" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="76" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="396" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="414" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Service</text>
          <text class="dd-txt-muted" x="480" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Snowflake Lib, node_id=6]</text>
          <rect class="dd-mask" x="624" y="76" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="624" y="76" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="632" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="650" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="716" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Feed Service</text>
          <text class="dd-txt-muted" x="716" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Snowflake Lib, node_id=7]</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ZooKeeper Cluster, etcd Cluster (alternative)">
          <rect class="dd-mask" x="232" y="328" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="232" y="328" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="240" y="334" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="256" y="343" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="340" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper Cluster</text>
          <text class="dd-txt-muted" x="340" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/id-gen/workers/dc1/machine-0..1</text>
          <text class="dd-wm-accent" x="440" y="390" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="500" y="328" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="328" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="334" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="343" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="612" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">etcd Cluster (alternative)</text>
          <text class="dd-txt-muted" x="612" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/id-gen/workers/dc2/machine-0..1</text>
        </g>
        <line class="dd-rule" x1="40" y1="428" x2="920" y2="428" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="444" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="456" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="456" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

### 4.2 集中式生成器服务（备选 / HTTP API）

```html preview title="2 集中式生成器服务（备选 / HTTP API）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 集中式生成器服务（备选 / HTTP API）</title>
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
    <h1>2 集中式生成器服务（备选 / HTTP API）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 672" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-1-1-title 19-unique-id-generator-1-1-desc">
        <title id="19-unique-id-generator-1-1-title">2 集中式生成器服务（备选 / HTTP API）</title>
        <desc id="19-unique-id-generator-1-1-desc">4.2 集中式生成器服务（备选 / HTTP API）：Architecture图，展示 Service A (cannot embed library), Service B (mobile app backend), Service C (lambda func), Load Balancer (L4 / L7) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="19-unique-id-generator-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 288,116 V 128 Q 288,136 296,136 H 422 Q 430,136 430,144 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 484,116 V 149 Q 484,152 481,152 H 481 Q 478,152 478,155 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 676,116 V 160 Q 676,168 668,168 H 534 Q 526,168 526,176 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 446,276 V 288 Q 446,296 438,296 H 356 Q 348,296 348,304 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 510,276 V 304 Q 510,312 518,312 H 604 Q 612,312 612,320 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 352,440 V 452 Q 352,460 360,460 H 447 Q 455,460 455,468 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 616,440 V 468 Q 616,476 608,476 H 513 Q 505,476 505,484 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 288,116 V 128 Q 288,136 296,136 H 422 Q 430,136 430,144 V 212"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Service A, Service B, Service C">
          <rect class="dd-mask" x="208" y="48" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="208" y="48" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="216" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="230" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service A</text>
          <text class="dd-txt-muted" x="288" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(cannot embed library)</text>
          <rect class="dd-mask" x="408" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="408" y="48" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="416" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="432" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="484" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service B</text>
          <text class="dd-txt-muted" x="484" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(mobile app backend)</text>
          <rect class="dd-mask" x="600" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="48" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="608" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="622" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="676" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service C</text>
          <text class="dd-txt-muted" x="676" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(lambda func)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer (L4 / L7)">
          <rect class="dd-mask" x="376" y="212" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="212" width="204" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="218" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="227" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="478" y="255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer (L4 / L7)</text>
          <text class="dd-wm-accent" x="572" y="270" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ID Generator Node A, ID Generator Node B">
          <rect class="dd-mask" x="236" y="356" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="236" y="356" width="224" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="244" y="362" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="262" y="371" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="348" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ID Generator Node A</text>
          <text class="dd-txt-muted" x="348" y="413" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dc=1, machine=0 · [Snowflake Lib]</text>
          <text class="dd-txt-muted" x="348" y="426" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">last_ts, sequence=42</text>
          <rect class="dd-mask" x="500" y="356" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="356" width="224" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="362" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="526" y="371" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="612" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ID Generator Node B</text>
          <text class="dd-txt-muted" x="612" y="413" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dc=1, machine=1 · [Snowflake Lib]</text>
          <text class="dd-txt-muted" x="612" y="426" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">last_ts, sequence=7</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: ZooKeeper">
          <rect class="dd-mask" x="400" y="520" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="520" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="526" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="535" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="480" y="557" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper</text>
          <text class="dd-txt-muted" x="480" y="575" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Worker ID Assignment)</text>
        </g>
        <line class="dd-rule" x1="40" y1="620" x2="920" y2="620" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="636" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="648" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="648" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="648" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="648" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 4.3 多数据中心部署

```html preview title="3 多数据中心部署"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3 多数据中心部署</title>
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
      --motion-total: 1600ms;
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
      max-width: 1260px;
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
    svg { display: block; width: 100%; min-width: 1260px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>3 多数据中心部署</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1260 444" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-2-2-title 19-unique-id-generator-2-2-desc">
        <title id="19-unique-id-generator-2-2-title">3 多数据中心部署</title>
        <desc id="19-unique-id-generator-2-2-desc">4.3 多数据中心部署：Architecture图，展示 IDGen M0 (dc=0 m=0) | IDGen M1 (dc=0 m=1), ZooKeeper (dc0-zk), IDGen M0 (dc=1 m=0) | IDGen M1 (dc=1 m=1), ZooKeeper (dc1-zk) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="19-unique-id-generator-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-2-2-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1116" height="328" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="148" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">GLOBAL ID GENERATION…</text>
        <path class="dd-line-accent" d="M 204,144 V 172 Q 204,180 212,180 H 292 Q 300,180 300,188 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 488,144 V 188 Q 488,196 496,196 H 512 Q 520,196 520,204 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 772,144 V 204 Q 772,212 764,212 H 748 Q 740,212 740,220 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 1056,144 V 220 Q 1056,228 1048,228 H 968 Q 960,228 960,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 204,144 V 172 Q 204,180 212,180 H 292 Q 300,180 300,188 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: IDGen M0 (dc=0 m=0) | IDGen M1 (dc=0 m=1), IDGen M0 (dc=1 m=0) | IDGen ">
          <rect class="dd-mask" x="88" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="204" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDGen M0 (dc=0 m=0) | IDGen</text>
          <text class="dd-txt-ink" x="204" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (dc=0 m=1)</text>
          <text class="dd-wm-accent" x="312" y="138" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDGen M0 (dc=1 m=0) | IDGen</text>
          <text class="dd-txt-ink" x="488" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (dc=1 m=1)</text>
          <rect class="dd-mask" x="656" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="76" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="772" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDGen M0 (dc=2 m=0) | IDGen</text>
          <text class="dd-txt-ink" x="772" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (dc=2 m=1)</text>
          <rect class="dd-mask" x="940" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="76" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1056" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDGen M0 (dc=3 m=0) | IDGen</text>
          <text class="dd-txt-ink" x="1056" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (dc=3 m=1)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ZooKeeper (dc0-zk), ZooKeeper (dc1-zk), ZooKeeper (dc2-zk)">
          <rect class="dd-mask" x="216" y="296" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="216" y="296" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="224" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="238" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="300" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper (dc0-zk)</text>
          <rect class="dd-mask" x="436" y="296" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="296" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="520" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper (dc1-zk)</text>
          <rect class="dd-mask" x="656" y="296" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="296" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="740" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper (dc2-zk)</text>
          <rect class="dd-mask" x="876" y="296" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="876" y="296" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="884" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="898" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="960" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper (dc3-zk)</text>
        </g>
        <line class="dd-rule" x1="40" y1="392" x2="1220" y2="392" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="408" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="420" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="428" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="420" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="428" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

## 5. ID 生成方案

### 5.1 方案对比表

| 方案                    | 大小   | 格式           | 时间有序       | 全局唯一     | 协调方式          | 数据库性能     |
| ----------------------- | ------ | -------------- | -------------- | ------------ | ----------------- | -------------- |
| DB Auto-Increment       | 64 位  | 整数           | 是（单分片内） | 否（多分片） | 需要              | 优秀           |
| UUID v4                 | 128 位 | 十六进制字符串 | 否             | 是（概率性） | 无                | 差（随机插入） |
| UUID v7                 | 128 位 | 十六进制字符串 | 是             | 是（概率性） | 无                | 良好           |
| Ticket Server（Flickr） | 64 位  | 整数           | 部分           | 是           | 需要（中心化 DB） | 良好           |
| Twitter Snowflake       | 64 位  | 整数           | 是（k-sorted） | 是（保证性） | 仅启动时          | 优秀           |
| ULID                    | 128 位 | Base32         | 是（k-sorted） | 是（概率性） | 无                | 良好           |
| TSID                    | 64 位  | 整数           | 是（k-sorted） | 是（保证性） | 仅启动时          | 优秀           |
| MongoDB ObjectID        | 96 位  | 十六进制字符串 | 是             | 是（概率性） | 无                | 良好           |

### 5.2 面试决策矩阵

```html preview title="2 面试决策矩阵"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 面试决策矩阵</title>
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
      max-width: 1016px;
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
    svg { display: block; width: 100%; min-width: 1016px; }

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
    <h1>2 面试决策矩阵</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1016 528" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-3-3-title 19-unique-id-generator-3-3-desc">
        <title id="19-unique-id-generator-3-3-title">2 面试决策矩阵</title>
        <desc id="19-unique-id-generator-3-3-desc">5.2 面试决策矩阵：Architecture图，展示 Are IDs required to fit in 64 bits?, Is global uniqueness guaranteed required?, Twitter Snowflake or TSID, Database Auto-Increment (single shard) or Ticket Server (multi-shard) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="19-unique-id-generator-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 481,108 V 120 Q 481,128 473,128 H 418 Q 410,128 410,136 V 188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 382,256 V 268 Q 382,276 374,276 H 180 Q 172,276 172,284 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 438,256 V 284 Q 438,292 430,292 H 430 Q 422,292 422,300 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 535,108 V 136 Q 535,144 543,144 H 608 Q 616,144 616,152 V 188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 593,256 V 300 Q 593,308 601,308 H 628 Q 636,308 636,316 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 639,256 V 316 Q 639,324 647,324 H 842 Q 850,324 850,332 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 481,108 V 120 Q 481,128 473,128 H 418 Q 410,128 410,136 V 188"/>
        <rect class="dd-mask" x="430" y="135" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="446" y="144" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="261" y="257" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="277" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="430" y="324" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="442" y="333" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="564" y="125" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="576" y="134" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="644" y="336" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="660" y="345" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="732" y="305" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="744" y="314" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Are IDs required to">
          <rect class="dd-mask" x="420" y="48" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="48" width="176" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="508" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Are IDs required to</text>
          <text class="dd-txt-muted" x="508" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">fit in 64 bits?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Is global uniqueness, Is time-ordering">
          <rect class="dd-mask" x="320" y="188" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="320" y="188" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="328" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="348" y="203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="410" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is global uniqueness</text>
          <text class="dd-txt-muted" x="410" y="243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">guaranteed required?</text>
          <rect class="dd-mask" x="540" y="188" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="188" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="568" y="203" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="616" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is time-ordering</text>
          <text class="dd-txt-muted" x="616" y="243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">required?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Twitter Snowflake or TSID, Database Auto-Increment (single shard), ULID">
          <rect class="dd-mask" x="64" y="376" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="64" y="376" width="216" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="172" y="408" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Twitter Snowflake or TSID</text>
          <rect class="dd-mask" x="320" y="368" width="204" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="320" y="368" width="204" height="76" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="422" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Database Auto-Increment</text>
          <text class="dd-txt-ink" x="422" y="410" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(single shard)</text>
          <text class="dd-txt-muted" x="422" y="428" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or Ticket Server (multi-shard)</text>
          <rect class="dd-mask" x="564" y="376" width="144" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="564" y="376" width="144" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="636" y="408" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ULID or UUID v7</text>
          <rect class="dd-mask" x="748" y="376" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="748" y="376" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="850" y="401" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UUID v4 (simplest, zero</text>
          <text class="dd-txt-ink" x="850" y="416" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">coordination)</text>
        </g>
        <line class="dd-rule" x1="40" y1="476" x2="976" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="492" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="504" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="504" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="504" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

---

## 6. Twitter Snowflake 深入剖析

### 6.1 位布局（64 位整数）

```
 63      62                  22           17          12          0
  +-------+------------------+------------+-----------+-----------+
  | 符号  |    时间戳         | 数据中心    |  机器     | 序列号    |
  | 位    |    (41 位)        |  (5 位)    |  (5 位)   | (12 位)   |
  +-------+------------------+------------+-----------+-----------+
     1 位      41 位              5 位        5 位       12 位
                                  |               |          |
                         0-31 DC (32个)     0-31 台机器    0-4095/毫秒
```

**位字段详情：**

```
+-------------+--------+--------------------------------------------------+
| 字段        | 位数   | 描述                                              |
+-------------+--------+--------------------------------------------------+
| 符号位      | 1      | 始终为 0（确保有符号 64 位整数为正）               |
| 时间戳      | 41     | 自定义 epoch（2010-01-01）以来的毫秒数             |
|             |        | 最大值: 2^41 ms = 69.7 年                         |
| 数据中心    | 5      | 0-31，标识数据中心（共 32 个）                     |
| 机器        | 5      | 0-31，标识数据中心内的节点                         |
| 序列号      | 12     | 0-4095，同一毫秒内的单调递增计数器                 |
+-------------+--------+--------------------------------------------------+

Worker 位数组合: 5 + 5 = 10 位 = 共 1,024 个唯一节点
每毫秒序列号:    12 位 = 每节点每毫秒 4,096 个 ID
单节点峰值:      4,096,000 ID/秒（理论最大值）
```

### 6.2 位运算

```
自定义 Epoch（自 2010-01-01T00:00:00Z 起的毫秒数）:
  EPOCH = 1262304000000

生成 ID:
  timestamp_offset = current_time_ms - EPOCH
  id = (timestamp_offset << 22) | (datacenter_id << 17) | (machine_id << 12) | sequence

从 ID 中提取字段:
  timestamp_offset = id >> 22
  current_time_ms  = timestamp_offset + EPOCH
  datacenter_id    = (id >> 17) & 0x1F      -- 掩码 5 位
  machine_id       = (id >> 12) & 0x1F      -- 掩码 5 位
  sequence         = id & 0xFFF             -- 掩码 12 位
```

### 6.3 参考实现（Go）

```go
package snowflake

import (
    "errors"
    "sync"
    "time"
)

const (
    epoch         = int64(1262304000000) // 2010-01-01T00:00:00Z in ms
    sequenceBits  = 12
    machineBits   = 5
    datacenterBits= 5
    maxSequence   = -1 ^ (-1 << sequenceBits)   // 4095
    maxMachineID  = -1 ^ (-1 << machineBits)    // 31
    maxDatacenterID = -1 ^ (-1 << datacenterBits) // 31
    machineShift  = sequenceBits                 // 12
    datacenterShift = sequenceBits + machineBits // 17
    timestampShift = datacenterShift + datacenterBits // 22
)

type Generator struct {
    mu           sync.Mutex
    lastTimestamp int64
    sequence     int64
    datacenterID int64
    machineID    int64
}

func NewGenerator(datacenterID, machineID int64) (*Generator, error) {
    if datacenterID < 0 || datacenterID > maxDatacenterID {
        return nil, errors.New("datacenter ID out of range")
    }
    if machineID < 0 || machineID > maxMachineID {
        return nil, errors.New("machine ID out of range")
    }
    return &Generator{
        datacenterID:  datacenterID,
        machineID:     machineID,
        lastTimestamp: -1,
        sequence:      0,
    }, nil
}

func (g *Generator) NextID() (int64, error) {
    g.mu.Lock()
    defer g.mu.Unlock()

    now := currentMillis()

    if now < g.lastTimestamp {
        // 时钟回退 — 拒绝生成以避免重复
        drift := g.lastTimestamp - now
        if drift <= 5 {
            // 小漂移：等待时钟追上
            time.Sleep(time.Duration(drift+1) * time.Millisecond)
            now = currentMillis()
        } else {
            // 大漂移：严重错误 — 需要运维干预
            return 0, fmt.Errorf("clock moved backward by %d ms", drift)
        }
    }

    if now == g.lastTimestamp {
        // 同一毫秒：递增序列号
        g.sequence = (g.sequence + 1) & maxSequence
        if g.sequence == 0 {
            // 序列号耗尽：等待下一毫秒
            now = g.waitNextMillis(now)
        }
    } else {
        // 新毫秒：重置序列号
        g.sequence = 0
    }

    g.lastTimestamp = now

    id := ((now - epoch) << timestampShift) |
          (g.datacenterID << datacenterShift) |
          (g.machineID << machineShift) |
          g.sequence

    return id, nil
}

func (g *Generator) waitNextMillis(lastTs int64) int64 {
    ts := currentMillis()
    for ts <= lastTs {
        ts = currentMillis()
    }
    return ts
}

func currentMillis() int64 {
    return time.Now().UnixNano() / int64(time.Millisecond)
}
```

### 6.4 单毫秒内的序列号耗尽

```
单毫秒内的时间线（t = 1709290800123）：

ms=1709290800123, seq=0    -> ID: ...123_00_05_0000
ms=1709290800123, seq=1    -> ID: ...123_00_05_0001
ms=1709290800123, seq=2    -> ID: ...123_00_05_0002
...
ms=1709290800123, seq=4094 -> ID: ...123_00_05_4094
ms=1709290800123, seq=4095 -> ID: ...123_00_05_4095  <-- 序列号达到上限
ms=1709290800123, seq=?    -> 等待下一毫秒（忙等待）

ms=1709290800124, seq=0    -> ID: ...124_00_05_0000  <-- 新毫秒，重置
ms=1709290800124, seq=1    -> ID: ...124_00_05_0001

单节点最大吞吐量：
  4,096 ID/ms = 4,096,000 ID/秒（理论值）
  实际限制：~500,000-1,000,000 ID/秒（系统调用开销）
```

---

## 7. UUID 深入剖析

### 7.1 UUID 版本对比

| 版本 | 格式        | 时间戳               | 随机性     | 时间有序 | 使用场景          |
| ---- | ----------- | -------------------- | ---------- | -------- | ----------------- |
| v1   | 基于时间    | 自 1582 年起的 100ns | 48 位 MAC  | 是       | 遗留系统          |
| v3   | 基于名称    | 无                   | MD5 哈希   | 否       | 确定性命名空间 ID |
| v4   | 随机        | 无                   | 122 位     | 否       | 通用、无状态      |
| v5   | 基于名称    | 无                   | SHA-1 哈希 | 否       | 确定性命名空间 ID |
| v6   | 重排的 v1   | 100ns（重排）        | 48 位 MAC  | 是       | 改进版 v1         |
| v7   | Unix 时间戳 | Unix 毫秒 epoch      | 74 位      | 是       | 现代、数据库友好  |

### 7.2 UUID 结构（RFC 9562，128 位）

```
UUID v4（随机，8-4-4-4-12 十六进制格式 = 32 个 hex 字符 = 128 位）：
 0                   47 48  51 52    63 64 65 66                   127
+----------------------+------+--------+-----+------------------------+
|       random_a       | ver  | rand_b | var |        random_c        |
|       (48 位)        |(4 位)|(12 位) |(2位)|        (62 位)         |
+----------------------+------+--------+-----+------------------------+
 xxxxxxxx-xxxx          -4xxx          -yxxx -xxxxxxxxxxxx
                         ^  ^           ^
                         |  |           +-- 首字符 y ∈ {8,9,a,b} (二进制 10xx)：
                         |  |               高 2 位固定为 variant = 10₂，低 2 位属 random_c
                         |  +-------------- 后 3 个 hex 字符 = 12 位随机数 (rand_b)
                         +----------------- 首字符固定为 4 (二进制 0100₂ = version 4)

位宽校验：48 + 4 + 12 + 2 + 62 = 128 位
有效随机位数：48 + 12 + 62 = 122 位（4 位 version + 2 位 variant 共 6 位固定）
碰撞概率：生日悖论下生成 n = 2^61 ≈ 2.3 × 10^18 个 ID 时碰撞概率才达 ~50%

UUID v7（Unix 毫秒时间戳 + 随机，RFC 9562）：
 0                   47 48  51 52    63 64 65 66                   127
+----------------------+------+--------+-----+------------------------+
|      unix_ts_ms      | ver  | rand_a | var |         rand_b         |
|       (48 位)        |(4 位)|(12 位) |(2位)|        (62 位)         |
+----------------------+------+--------+-----+------------------------+
 tttttttt-tttt          -7xxx          -yxxx -xxxxxxxxxxxx
 |___________|           |__|           |________________|
 48 位 Unix 毫秒时间戳    4 位 ver(0111₂) 2 位 var(10₂) + 62 位随机 (rand_b)
                         + 12 位随机/亚毫秒计数器 (rand_a)

位宽校验：48 + 4 + 12 + 2 + 62 = 128 位
时间位：48 位 -> 毫秒精度，可持续到公元 10889 年
随机位：12 + 62 = 74 位 -> 极高碰撞抵抗力（rand_a 可选作同毫秒单调计数器）
时间有序：是，大端字节序与字符串字典序天然按时间递增，B-Tree 索引友好
```

### 7.3 为什么 UUID v4 会损害数据库性能

```
使用顺序 ID（Snowflake）的 B-Tree 索引：
+----------+    +----------+    +----------+
|  Page 1  |    |  Page 2  |    |  Page 3  |
| ID 1000  |--->| ID 2000  |--->| ID 3000  |
| ID 1001  |    | ID 2001  |    | ID 3001  |
| ID 1002  |    | ID 2002  |    | ID 3002  |
+----------+    +----------+    +----------+
新 ID 3003 -> 总是追加到最后一页 -> 热页
结果：最少的页分裂，良好的缓存局部性，快速插入

使用随机 UUID v4 的 B-Tree 索引：
+----------+    +----------+    +----------+
|  Page 1  |    |  Page 2  |    |  Page 3  |
| 3a8f...  |--->| 7c12...  |--->| f4ab...  |
| 5b22...  |    | 9e77...  |    | b3d1...  |
| 1d94...  |    | 2a63...  |    | e8c9...  |
+----------+    +----------+    +----------+
新 ID f1a9... -> 必须插入到 Page 3，满时需分裂
新 ID 4c33... -> 必须插入到 Page 1，满时需分裂
结果：在整棵树上随机页分裂
        缓冲池抖动（冷页被驱逐，然后又被需要）
        频繁页分裂导致写放大
        INSERT 变为 O(log n)，常数因子很高

基准测试（PostgreSQL，1000 万行）：
  UUID v4 插入:      ~35,000 行/秒
  UUID v7 插入:      ~85,000 行/秒
  Snowflake ID 插入: ~120,000 行/秒
  BIGSERIAL 插入:    ~150,000 行/秒
```

---

## 8. ULID 和 TSID

### 8.1 ULID（通用唯一字典序可排序标识符）

```
ULID 结构（128 位，Crockford Base32 编码 26 个字符）：

  01AN4Z07BY      79KA1307SR9X4MV3
  |-----------|   |---------------|
  48 位时间戳     80 位随机数
  毫秒精度       密码学随机

格式: TTTTTTTTTTRRRRRRRRRRRRRRRRR（26 个字符）
  T = 时间戳字符（10 个字符 = 48 位）
  R = 随机字符  （16 个字符 = 80 位）

示例: 01HQWJK3T4XVZGMB5NPYQR78AB

特性：
  - 字典序可排序（同一毫秒内：按随机后缀排序）
  - 大小写不敏感（Crockford Base32 避免易混淆字符：I, L, O, U）
  - URL 安全
  - 128 位（Snowflake 的 2 倍，但以字符串编码而非整数）
  - 无需 worker ID 分配
  - 同毫秒内的单调性：递增随机后缀
```

**ULID 生成伪代码：**

```python
import os
import time

ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"  # Crockford Base32

class ULIDGenerator:
    def __init__(self):
        self.last_ms = 0
        self.last_random = 0

    def generate(self):
        now_ms = int(time.time() * 1000)

        if now_ms == self.last_ms:
            # 同一毫秒：递增随机数以保证单调性
            self.last_random += 1
            if self.last_random >= (1 << 80):
                # 随机分量溢出：等待下一毫秒
                while int(time.time() * 1000) == self.last_ms:
                    pass
                now_ms = int(time.time() * 1000)
                self.last_random = int.from_bytes(os.urandom(10), 'big')
        else:
            # 新毫秒：生成全新的随机分量
            self.last_random = int.from_bytes(os.urandom(10), 'big')

        self.last_ms = now_ms

        return self._encode_timestamp(now_ms) + self._encode_random(self.last_random)

    def _encode_timestamp(self, ms):
        result = []
        for _ in range(10):
            result.append(ENCODING[ms & 0x1F])
            ms >>= 5
        return ''.join(reversed(result))

    def _encode_random(self, rand):
        result = []
        for _ in range(16):
            result.append(ENCODING[rand & 0x1F])
            rand >>= 5
        return ''.join(reversed(result))
```

### 8.2 TSID（时间排序 ID）

TSID 是一种 64 位 ID 格式，类似于 Snowflake 但不需要数据中心位。它常用于基于 JVM 的系统，通过 `f4b6a3/tsid-creator` 库实现。

```
TSID 布局（64 位）：

 63      42                   0
  +-------+-------------------+
  |  时间  |   随机 / 节点     |
  | 42 位  |      22 位        |
  +-------+-------------------+

时间戳: 42 位 = 自 2020-01-01T00:00:00Z 起的毫秒数
  最大持续时间: 2^42 ms = ~139 年（直到 ~2159 年）
  比 Snowflake 的 41 位时间戳更有前瞻性

节点 / 随机: 22 位
  方案 A: 全随机（无需 worker 注册，概率性唯一）
  方案 B: 拆分为 node_id（N 位）+ sequence（22-N 位）
    10 位 node + 12 位 sequence: 与 Snowflake 结构相同
    20 位 node + 2 位 sequence: 支持 100 万节点，4 ID/ms/节点

字符串编码: Base32 Crockford（13 个字符）
  示例: 0AWE1ZAM2SS0N
```

### 8.3 MongoDB ObjectID（供参考）

```
ObjectID 结构（96 位 = 12 字节）：

+--------+--------+--------+--------+
|4 字节  |3 字节  |2 字节  |3 字节  |
|Unix ts |机器    |PID     |计数器  |
|(秒)    |哈希    |        |(随机)  |
+--------+--------+--------+--------+

时间戳: 4 字节 = Unix 秒（不是毫秒！）
  - 仅秒级精度；同秒内的 ID 不按时间排序
  - 在 2106 年耗尽

机器哈希: 3 字节 = 主机名的 MD5（相似主机名有碰撞风险）
PID: 2 字节 = 进程 ID（同机器多进程时会碰撞）
计数器: 3 字节 = 单调计数器（每次进程启动时重置）

弱点: 在对抗性条件下不是真正的全局唯一。
优点: 零协调需求，嵌入了生成上下文。
```

---

## 9. 时钟同步与 Clock Drift

### 9.1 时钟问题

```
核心问题：物理时钟并非完美同步

 节点 A（快时钟）                节点 B（慢时钟）
 time=1000 ms                   time=998 ms

 在 t=1000 时生成 ID             在 t=998 时生成 ID

 ID_A = (1000 << 22) | ...      ID_B = (998 << 22) | ...
 ID_A > ID_B

 但 ID_A 是在 ID_B 之后生成的！
 K-sort 排序被违反。

 更糟的情况：时钟回跳
 t=1000: 用 timestamp=1000 生成 ID
 t=997 : NTP 将时钟向后修正了 3ms
 t=997 : 用 timestamp=997 生成 ID

 新 ID 的时间戳比之前的 ID 更低。
 如果序列号重置为 0：可能产生重复！
 （相同的时间戳 + 相同的序列号 + 相同的节点 = 重复）
```

### 9.2 NTP 行为与 Slewing

```
NTP 时钟调整策略：

1. SLEW（渐进调整，安全）：
   NTP 调整时钟速率（非跳变），最多 500 ppm
   10ms 的偏移需要 20 秒来修正
   时钟永不回退
   Linux 默认：小偏移使用 slew

2. STEP（瞬时跳变，对 ID 生成危险）：
   NTP 突然将时钟设为正确时间
   可以向后跳变任意量
   当偏移 > 128ms（ntpd）或 > 1s（chronyd）时触发
   风险：ID 生成器产生带有过去时间戳的 ID

3. PANIC（拒绝并停止）：
   如果偏移 > 1000s（默认值），NTP 拒绝调整
   需要人工干预

对 ID 生成器的建议：
  - 使用 chrony 并在首次同步后禁用 makestep
  - 使用 SO_TIMESTAMPING 获取内核级时间
  - 监控 NTP 同步质量（stratum、offset、jitter）
  - 偏移 > 5ms 时发出告警
```

### 9.3 Clock Drift 缓解策略

```
策略 1: 拒绝生成（强安全性）
+-------------------------------------------+
| if current_time < last_timestamp:         |
|   return ERROR("clock moved backward")    |
+-------------------------------------------+
  优点: 绝对安全保证
  缺点: NTP 修正期间影响可用性

策略 2: 等待时钟（小漂移）
+-------------------------------------------+
| if current_time < last_timestamp:         |
|   drift = last_timestamp - current_time   |
|   if drift <= THRESHOLD (例如 5ms):       |
|     sleep(drift + 1ms)                    |
|     current_time = now()                  |
|   else:                                   |
|     return ERROR("large clock drift")     |
+-------------------------------------------+
  优点: 小漂移对调用方透明
  缺点: 最多增加阈值时长的延迟

策略 3: 逻辑时钟（始终单调）
+-------------------------------------------+
| last_timestamp = max(last_timestamp + 1,  |
|                      current_time)        |
+-------------------------------------------+
  优点: 始终单调，永不阻塞
  缺点: 修正期间 ID 偏离墙上时钟
        序列号可能"借用"未来的时间戳

策略 4: Guard Bits
+-------------------------------------------+
| 专门使用 3 位作为"guard"计数器             |
| 每次时钟重置时递增 guard                   |
| Guard 位编码节点的"世代"                   |
+-------------------------------------------+
  优点: 可以经受多次时钟重置
  缺点: 减少可用的序列号或机器位

生产环境建议（Discord 方案）：
  1. 小漂移（< 5ms）：等待时钟追上
  2. 中等漂移（5-500ms）：记录警告，继续使用 last_timestamp
  3. 大漂移（> 500ms）：告警值班人员，暂停生成
  4. 监控 ntpstat，同步丢失超过 60 秒时告警
```

### 9.4 逻辑时钟（Lamport 和混合逻辑时钟）

```
Lamport Clock（无需墙上时间的排序）：
  每个节点维护一个计数器 L
  发送时: L = L + 1；将 L 附加到消息
  接收时: L = max(L, L_received) + 1
  保证: 如果 A happens-before B，则 L(A) < L(B)
  局限: L(A) < L(B) 不代表 A happens-before B

Hybrid Logical Clock (HLC)：
  将物理时间与 Lamport 计数器结合
  状态: (physical_time_ms, logical_counter)

  发送/本地事件时:
    pt = max(wall_clock_ms, physical_time_ms)
    if pt == physical_time_ms:
      logical_counter += 1
    else:
      physical_time_ms = pt
      logical_counter = 0

  接收(带有 (pt_m, lc_m) 的消息)时:
    pt = max(wall_clock_ms, physical_time_ms, pt_m)
    if pt == physical_time_ms == pt_m:
      logical_counter = max(logical_counter, lc_m) + 1
    elif pt == physical_time_ms:
      logical_counter += 1
    elif pt == pt_m:
      logical_counter = lc_m + 1
    else:
      logical_counter = 0
    physical_time_ms = pt

  HLC 在 ID 中的应用:
    - 保持接近墙上时钟（在 epsilon 范围内）
    - 因果相关事件间严格单调
    - CockroachDB 将其用于 MVCC 时间戳
```

---

## 10. Worker ID 分配

### 10.1 Worker ID 问题

在 Snowflake 中，每个节点需要在生成 ID 之前分配一个唯一的 (datacenter_id, machine_id) 对。如果没有协调，两个节点可能声明相同的对并生成重复的 ID。10 位的 worker 空间（1,024 个节点）必须被安全管理。

### 10.2 基于 ZooKeeper 的分配

```
启动流程：

+------------------+          +---------------------+
|   ID 生成器      |          |   ZooKeeper 集群    |
|   节点启动       |          |                     |
+--------+---------+          +----------+----------+
         |                               |
         | 1. 列出 /id-gen/workers/dc0/ |
         |------------------------------>|
         |                               |
         | 2. 找到未占用的 machine ID    |
         |<------------------------------|
         |                               |
         | 3. 创建 EPHEMERAL 节点:       |
         |    /id-gen/workers/dc0/m5     |
         |    包含自身 IP/hostname        |
         |------------------------------>|
         |                               |
         | 4. ZK 在唯一时创建节点        |
         |    返回: OK 或 CONFLICT       |
         |<------------------------------|
         |                               |
         | 如果 CONFLICT: 重试 m6        |
         | 如果 OK: 开始生成             |

崩溃/关闭时：
  - EPHEMERAL ZK 节点自动删除
  - Machine ID 可供重新使用
  - 防止幽灵 worker ID

代码示意:
  func claimWorkerID(zk *ZooKeeper, datacenterID int) (int, error) {
    for machineID := 0; machineID <= 31; machineID++ {
      path := fmt.Sprintf("/id-gen/workers/dc%d/m%d", datacenterID, machineID)
      data := nodeMetadata{Hostname: hostname(), IP: myIP(), StartedAt: time.Now()}
      err := zk.CreateEphemeral(path, marshal(data))
      if err == nil {
        return machineID, nil   // 成功声明
      }
      if err != ErrNodeExists {
        return 0, err           // 意外错误
      }
      // ErrNodeExists: 尝试下一个 machineID
    }
    return 0, errors.New("all machine IDs in use")
  }
```

### 10.3 基于 etcd 租约的分配

```
etcd 使用有时间限制的租约代替临时节点。

  func claimWithLease(etcd *etcdClient, datacenterID int) (int, context.CancelFunc, error) {
    // 创建 30 秒租约
    lease, err := etcd.Grant(ctx, 30)

    for machineID := 0; machineID <= 31; machineID++ {
      key := fmt.Sprintf("/id-gen/workers/dc%d/m%d", datacenterID, machineID)

      // 原子操作：仅在 key 不存在时设置
      txn := etcd.Txn(ctx).
        If(clientv3.Compare(clientv3.CreateRevision(key), "=", 0)).
        Then(clientv3.OpPut(key, nodeMetadata(), clientv3.WithLease(lease.ID))).
        Commit()

      if txn.Succeeded {
        // 启动后台 goroutine 每 10 秒续约一次
        cancel := startLeaseRenewal(etcd, lease.ID, 10*time.Second)
        return machineID, cancel, nil
      }
    }
    return 0, nil, errors.New("all machine IDs in use")
  }

租约续期失败：
  - 如果续期失败（节点崩溃、网络分区），etcd 租约过期
  - TTL 后，key 自动删除
  - 另一个节点可以声明该 machine ID
  - 间隙：如果原节点发生网络分区但未崩溃，在租约过期后最多 30 秒内
    可能仍在生成 ID。
  - 缓解：节点应监控自身的租约状态，如果续期失败则停止生成 ID。
```

### 10.4 环境变量 / ConfigMap 分配

对于 Kubernetes 部署，可以通过 Downward API 或 ConfigMap 分配 worker ID，避免小集群使用 ZooKeeper 的复杂性。

```yaml
# Kubernetes StatefulSet: Pod 索引作为 machine ID
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: id-generator
spec:
  serviceName: id-generator
  replicas: 8
  template:
    spec:
      containers:
        - name: id-generator
          env:
            - name: POD_INDEX
              valueFrom:
                fieldRef:
                  fieldPath: metadata.annotations['apps.kubernetes.io/pod-index']
            - name: DATACENTER_ID
              value: '2'
            - name: MACHINE_ID
              valueFrom:
                fieldRef:
                  fieldPath: metadata.annotations['apps.kubernetes.io/pod-index']
          # Pod 0 -> machine_id=0, Pod 1 -> machine_id=1，依此类推
```

---

## 11. 数据库自增与 Ticket Server

### 11.1 数据库自增

```
单数据库自增：

+--------+    INSERT    +------------------+
| 客户端  |------------>| 数据库           |
|        |<------------| (Auto-Increment) |
+--------+  id=100001  | id | data        |
                       |----|-------------|
                       |  1 | ...         |
                       |  2 | ...         |
                       |  3 | ...         |
                       +------------------+

优点：
  - 简单，每个 RDBMS 都内置
  - 完全顺序，无间隙（通常情况下）
  - 零应用层代码

缺点：
  - 单点故障
  - 写瓶颈（所有插入在 ID 生成上序列化）
  - 无法分片：分片 A 和分片 B 都从 1 开始
  - 泄露业务指标（竞争对手可从 ID 推断订单量）
  - 无法离线或在应用层生成 ID

多分片自增（MySQL 方案）：
  分片 A: auto_increment_increment=2, auto_increment_offset=1 -> 1, 3, 5, 7...
  分片 B: auto_increment_increment=2, auto_increment_offset=2 -> 2, 4, 6, 8...

  3 个分片时（increment=3）：
  分片 A: offset=1 -> 1, 4, 7, 10...
  分片 B: offset=2 -> 2, 5, 8, 11...
  分片 C: offset=3 -> 3, 6, 9, 12...

  问题: 添加第 4 个分片需要重新配置所有分片（破坏性操作）。
  问题: ID 在跨分片时不是单调递增的。
```

### 11.2 Ticket Server（Flickr 方案）

```
架构：

+----------+    +----------+    +----------+
| App Srv 1|    | App Srv 2|    | App Srv 3|
+----+-----+    +----+-----+    +----+-----+
     |               |               |
     +---------------+---------------+
                     |
              +------+------+
              | Ticket DB A | (活跃)
              |             |
              | REPLACE INTO|
              | Tickets SET |
              | id=LAST_INSERT_ID(id+1) |
              +------+------+
                     |
              +------+------+
              | Ticket DB B | (备用 / 热备切换)
              +------+------+

Flickr 的实际 SQL 技巧：
  -- Tickets64 表（每种实体类型一行）
  CREATE TABLE Tickets64 (
    id        BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    stub      CHAR(1)    NOT NULL DEFAULT '',
    PRIMARY KEY (id),
    UNIQUE KEY stub (stub)
  ) ENGINE=MyISAM;

  -- 生成下一个 ID（MySQL 上原子操作）
  REPLACE INTO Tickets64 (stub) VALUES ('a');
  SELECT LAST_INSERT_ID();

优点：
  - 简单：标准 MySQL，无需新基础设施
  - 顺序 ID（单服务器内无间隙）
  - 双服务器设置提供故障转移
  - 适用于多种实体类型（每种类型一张表）

缺点：
  - 写瓶颈：所有 ID 生成都通过 ticket DB 路由
  - 延迟：每个 ID 需要一次 DB 往返（~1-5ms）
  - 单点故障（即使有热备，故障转移需要数秒）
  - 非时间有序：ID 1001 可能在 ID 1000 写入前生成
  - ID 耗尽攻击：攻击者可通过发起请求耗尽序列
  - 容量：MySQL ticket server 最多处理 ~30,000-50,000 ID/秒

适用场景：
  - 低吞吐量系统（< 10,000 ID/秒）
  - 严格要求顺序且不接受间隙
  - 优先考虑更简单的基础设施而非 ZooKeeper/etcd
```

### 11.3 基于段的 Ticket Server（优化方案）

```
为减少每个 ID 的数据库往返，批量获取 ID 段：

+----------+                     +------------------+
| App Srv  |  获取段 1000        | Ticket DB        |
|          |-------------------->| current=50000    |
| 内存     |<--------------------| 返回: [50001,    |
| 缓冲区:  |   [50001..51000]    |  51000]          |
| 50001    |                     | 设置 current=    |
| 50002    |                     | 51000            |
| ...      |                     +------------------+
| 51000    |
+----------+

应用服务器使用本地缓冲区；仅在段耗尽时重新获取。

DB 访问频率: 每 1000 个 ID 一次往返（而非每个 ID）
以 100,000 ID/秒计算: 100 次 DB 往返/秒（完全可承受）

权衡: 如果应用服务器在段中间崩溃，最多浪费 1000 个 ID。
  在实际中间隙是可以接受的（不用于顺序发票号等场景）
```

---

## 12. 单调性与 K-Sortability

### 12.1 定义

```
严格顺序: ID 形成无间隙序列 1, 2, 3, 4, 5...
  - 需要中心化协调
  - 泄露业务信息
  - 在分布式系统中难以实现

单调性: 给定节点的每个新 ID 都大于前一个
  - Snowflake 保证单节点内的单调性
  - 不保证跨节点（即使后生成，节点 A 的 ID 可能 < 节点 B 的 ID，
    由于 clock skew）

K-Sorted: ID 在某个 K 范围内可排序
  - "在 K 毫秒内生成的所有 ID 将正确排序"
  - 在 < 1ms clock skew 下，Snowflake 实际上是 k=1ms 的 k-sorted
  - 使用 NTP 时，典型偏差 < 10ms，所以实际中 k=10ms

全局有序: 每个 ID，无论哪个节点生成，
  都按严格的生成顺序排列。
  - 在没有协调的分布式系统中不可能（CAP 定理）
  - 每个 ID 需要一轮 Paxos/Raft 共识（太慢）
```

### 12.2 各方案的单调性保证

```
+-----------------------+----------+-------------+-------------------+
| 方案                  | 节点内   | 跨节点      | 时钟跳变后         |
|                       | 单调     | 单调        | 仍然单调？         |
+-----------------------+----------+-------------+-------------------+
| DB Auto-Increment     | 是       | 是          | 是（DB 处理）      |
| Ticket Server         | 是       | 是          | 是                 |
| UUID v4               | 否       | 否          | 不适用（无时间）   |
| UUID v7               | 是*      | 否          | 是*（新随机数）    |
| Snowflake (strict)    | 是       | 否          | 否（报错/等待）    |
| Snowflake (logical)   | 是       | 否          | 是（借用时间戳）   |
| ULID                  | 是*      | 否          | 是*（递增）        |
+-----------------------+----------+-------------+-------------------+
* 在同一毫秒窗口内
```

### 12.3 K-Sorted ID 的数据库索引行为

```
使用 Snowflake ID 的 B-Tree 插入模式：

时间 t=0ms: 所有节点生成 timestamp=0 的 ID
  节点 0: ID 0..4095   (位: 000_00000_00000_000000000000)
  节点 1: ID 4096..8191 (位: 000_00000_00001_000000000000)
  ...
  节点 31: ID 126976.. (位: 000_00000_11111_000000000000)

同一毫秒内的这些 ID 有重叠范围，但它们在数值上
彼此接近，将聚集在相邻的 B-Tree 页中。

时间 t=1ms: 新一批 ID
  所有 1ms 的 ID 都大于所有 0ms 的 ID（时间戳部分占主导）
  B-Tree 在右边缘获得新的"热区"，但之前的页变冷。

与 UUID v4 相比: 冷页读写发生在整棵树上。
与 Snowflake 相比: 冷页读取仅发生在最近 ~10ms 窗口内。

对 B-Tree 数据库（PostgreSQL, MySQL InnoDB）的结果：
  - 写放大: 低（主要追加到右侧）
  - 缓存效率: 好（只有最近的页是热的）
  - 碎片化: 最小
  - VACUUM/ANALYZE: 工作量更少（顺序删除/更新聚集）
```

---

## 13. 碰撞概率数学分析

### 13.1 生日问题基础

```
在 N 个可能值的空间中，需要生成多少个才能使
碰撞概率达到 p？

n ≈ sqrt(2N * ln(1/(1-p)))

对于 p = 0.5（50% 碰撞概率）：
  n ≈ 1.177 * sqrt(N)
```

### 13.2 UUID v4 碰撞分析

```
UUID v4 有 122 个随机位：
  N = 2^122 = 5.3 * 10^36

50% 碰撞概率时：
  n ≈ 1.177 * sqrt(2^122)
  n ≈ 1.177 * 2^61
  n ≈ 2.7 * 10^18

以 10 亿 UUID/秒计算：
  达到 50% 碰撞的时间 = 2.7 * 10^18 / 10^9 = 2.7 * 10^9 秒
                       = ~85 年

实际结论: 在真实系统中 UUID v4 碰撞几乎不可能发生
（生成数十亿个 UUID，而非 10^18 个）。

对于 p = 万亿分之一 (10^-12)，以 10^9 UUID/秒：
  n ≈ sqrt(2 * 5.3*10^36 * 10^-12) ≈ 3.3 * 10^12 个 UUID
  时间 = 3.3 * 10^12 / 10^9 = 3,300 秒 = ~55 分钟

即使在极高速率下，UUID v4 在实际中也是安全的。
```

### 13.3 Snowflake 碰撞分析

```
当以下条件满足时，Snowflake 保证零碰撞：
  1. Worker ID 唯一（由 ZooKeeper/etcd 保证）
  2. 时钟不回退（由算法强制执行）
  3. 序列号空间未耗尽（每毫秒最多 4,096）

碰撞发生的条件（必须同时满足）：
  - 两个节点具有相同的 (datacenter_id, machine_id)    [由协调防止]
  - 两者在同一毫秒生成                                [常见]
  - 两者的序列号计数器相同                            [由原子性防止]

如果 worker ID 唯一性失败（两个节点都声明 machine_id=5）：
  同毫秒、同序列号 ID 概率：
  P(same seq) = 1 / 4096 每个 ID 对 = 0.024%
  以每节点 3,000 ID/秒：大约每 1.4 秒 1 次碰撞

这就是为什么 worker ID 唯一性至关重要。

Snowflake 序列号溢出风险：
  每节点 4,096 ID/ms = 每节点 4,096,000 ID/秒
  以 100,000 ID/秒峰值：序列号耗尽概率 = ~2.4%
  （通过等待下一毫秒处理，不是碰撞风险）
```

### 13.4 64 位空间耗尽时间线

```
Snowflake 时间戳字段: 41 位
  2^41 毫秒 = 2,199,023,255,552 ms
             = 2,199,023,255 秒
             = 36,650,387 分钟
             = 610,839 小时
             = 25,451 天
             = 69.7 年

以 2010-01-01 为 epoch：
  耗尽日期 = 2010 + 69.7 = ~2079 年

耗尽后：
  - 时间戳回绕到 0（如果天真地使用无符号运算）
  - 所有生成的 ID 看起来都来自 2010 年
  - 排序被破坏；如果序列号/worker 仍然不同则唯一性保持

2079 年后的缓解方案：
  1. 将 epoch 更改为当前日期（需要迁移现有 ID）
  2. 扩展为 63 位整数（保持符号位 = 0），使用 42 位时间戳
  3. 转向 128 位 ID（ULID, UUID v7）- 48 位时间戳在公元 10889 年耗尽
  4. 提前迁移到新 ID 方案（系统很少存活 70 年）

如果以 10K ID/秒生成，64 位无符号空间（非 Snowflake）：
  总空间: 2^64 = 1.84 * 10^19
  以 10,000 ID/秒: 1.84 * 10^19 / 10^4 = 1.84 * 10^15 秒
                  = 5840 万年
  时间戳布局是约束瓶颈（69.7 年），而非位空间。
```

---

## 14. 扩展策略

### 14.1 水平扩展

```
扩展 ID 生成器集群

+------------------------------+
| 当前: 32 节点 (4 DC * 8)     |
| 容量: 4096 ID/ms/节点        |
| = 131,072 ID/ms 全集群       |
| = 1.31 亿 ID/秒 最大值       |
+------------------------------+

添加更多节点：
  1. 配置新 VM/容器
  2. 节点在启动时联系 ZooKeeper/etcd
  3. 接收下一个可用的 (datacenter_id, machine_id) 对
  4. 立即开始生成
  5. 无需与现有节点协调

移除节点：
  1. 排水：停止接受新的 ID 生成请求
  2. 完成进行中的请求
  3. 从 ZooKeeper 注销（EPHEMERAL 节点被删除）
  4. Machine ID 变为可用
  5. 对其他节点无影响

超过 1,024 节点时的瓶颈：
  - Snowflake 的 10 位 worker 支持 1,024 个唯一节点
  - 如果需要更多：增加 worker 位数，减少序列号位数
  - 权衡：每节点每毫秒 ID 数更少，总节点数更多
  - 替代方案：TSID 有 20 位 worker 空间（1,048,576 个节点）
```

### 14.2 按区域分片

```
按区域分配 datacenter_id 范围以简化管理：

+----------------------+----------------------+
| Datacenter ID 范围   | 区域                 |
+----------------------+----------------------+
| 0-7   (8 个 DC)     | us-east              |
| 8-15  (8 个 DC)     | us-west              |
| 16-23 (8 个 DC)     | eu-west              |
| 24-31 (8 个 DC)     | ap-southeast         |
+----------------------+----------------------+

每个数据中心内：
  machine_id=0..31（每个数据中心 32 个节点）

每个区域独立运行。
ID 生成无需跨区域协调。
区域 ZooKeeper 管理其数据中心范围内的 machine ID。
```

### 14.3 高可用设计

```
+========================================================+
|              ID 生成器高可用设计                         |
+========================================================+

 每个节点：
 - 进程重启: < 1 秒（ZK 租约尚未过期）
 - 新机器声明: < 100ms（ZK ephemeral 创建）
 - 影响: 该节点 ID 生成短暂暂停

 负载均衡器健康检查：
 - 每 5 秒 HTTP GET /health
 - 连续 2 次失败则从池中移除节点
 - 流量即时重新分配到剩余节点

 ZooKeeper 集群：
 - 5 节点仲裁（容忍 2 个故障）
 - 多可用区部署
 - 仅在启动时查询（不在热路径中）
 - 如果 ZK 不可用：现有节点继续运行；新节点无法启动

 优雅降级：
 - 序列号耗尽时：等待最多 1ms（对客户端不是错误）
 - Clock drift < 5ms：等待时钟（不是错误）
 - Clock drift 5-500ms：记录警告，继续使用上次时间戳
 - Clock drift > 500ms：返回错误，触发告警

 ID 生成器服务的熔断器：
 - 如果 HTTP 服务不可用：嵌入式库回退
 - 或者：预配置的离线缓存（启动时预拉取 10K ID）
```

### 14.4 可观测性与监控

```
需要导出的关键指标：
  - ids_generated_total（计数器）
  - ids_generated_per_second（仪表）
  - sequence_per_millisecond_max（直方图）
  - clock_drift_ms（仪表）
  - ntp_sync_offset_ms（仪表）
  - worker_id_claim_duration_seconds（直方图）
  - sequence_exhaustion_events_total（计数器）
  - clock_backward_events_total（计数器）

告警：
  - sequence_exhaustion_events > 0/分钟：生成器接近容量
  - clock_backward_events > 0：NTP 或 VM 迁移问题
  - ntp_sync_offset_ms > 10：时钟同步降级
  - ids_generated_per_second < 预期值：生成器节点宕机
  - 数据中心所有节点离线：整个 DC 故障
```

---

## 15. 权衡与替代方案

### 15.1 完整对比

```
+----------------+----------+----------+--------+----------+--------+----------+
| 方案           | 唯一     | 有序     | 64 位  | 协调方式 | 延迟   | 吞吐量   |
+----------------+----------+----------+--------+----------+--------+----------+
| DB auto-incr   | 是*      | 是       | 是     | 需要/每次| 1-5ms  | ~50K/s   |
| Ticket server  | 是       | 部分     | 是     | 需要/每次| 1-5ms  | ~50K/s   |
| UUID v4        | 概率性   | 否       | 否     | 无       | <0.1ms | >10M/s   |
| UUID v7        | 概率性   | 是       | 否     | 无       | <0.1ms | >10M/s   |
| Snowflake      | 是**     | 是       | 是     | 仅启动时 | <0.1ms | ~4M/s    |
| ULID           | 概率性   | 是       | 否     | 无       | <0.1ms | >5M/s    |
| TSID           | 是**     | 是       | 是     | 仅启动时 | <0.1ms | ~4M/s    |
+----------------+----------+----------+--------+----------+--------+----------+
* 仅限单分片
** 当 worker ID 唯一时保证
```

### 15.2 何时选择每种方案

```
选择 DB Auto-Increment 当：
  - 单数据库，永远不需要分片
  - 严格要求顺序（审计日志、发票编号）
  - 简单性至上

选择 Ticket Server 当：
  - 多服务器但低吞吐量（< 50K ID/秒）
  - 无法更改数据库 schema 以使用 Snowflake
  - 可接受故障转移延迟（秒级，非毫秒级）

选择 UUID v4 当：
  - 最简单的实现
  - ID 从不用作数据库主键
  - 不需要时间排序
  - 没有可用的 ZooKeeper/etcd 基础设施

选择 UUID v7 当：
  - 128 位 ID 可接受
  - 需要时间排序但没有 ZooKeeper
  - 现代系统；期望符合 RFC 9562

选择 Snowflake 当：
  - 必须适合 64 位整数（DB 兼容性、存储效率）
  - 需要时间排序和 k-sortability
  - 需要高吞吐量（> 100K ID/秒）
  - 可以配置 ZooKeeper 或 etcd 进行启动协调
  - 使用者：Twitter、Discord、Instagram、Mastodon

选择 ULID 当：
  - 128 位可接受但不想要 UUID 格式
  - 偏好人类可读的编码 ID
  - 没有可用的协调基础设施
  - 使用者：许多现代 Web 应用
```

### 15.3 Instagram 的方案

Instagram 通过 Postgres 函数解决了这个问题，避免了外部协调：

```sql
-- Instagram 的 ID 生成函数（简化版）
-- Shard ID 按 Postgres 实例分配
CREATE OR REPLACE FUNCTION next_id(OUT result BIGINT) AS $$
DECLARE
  our_epoch BIGINT := 1314220021721;  -- 自定义 epoch（毫秒）
  seq_id    BIGINT;
  now_ms    BIGINT;
  shard_id  INT := 5;  -- 每个 DB 实例硬编码
BEGIN
  SELECT nextval('global_id_sequence') % 1024 INTO seq_id;
  SELECT FLOOR(EXTRACT(EPOCH FROM clock_timestamp()) * 1000) INTO now_ms;

  result := (now_ms - our_epoch) << 23;  -- 41 位时间戳
  result := result | (shard_id << 10);   -- 13 位 shard
  result := result | (seq_id);           -- 10 位序列号
END;
$$ LANGUAGE PLPGSQL;
```

与 Snowflake 的区别：Shard ID 在每个数据库实例中硬编码，而非动态分配。更简单但在添加 Postgres 分片时需要手动配置。

### 15.4 Discord 的 Snowflake 变体

```
Discord 使用自定义 Snowflake epoch（2015-01-01T00:00:00Z）：

  DISCORD_EPOCH = 1420070400000  -- 自 2015-01-01 起的毫秒数

Discord ID 编码：
  42 位: 时间戳（自 Discord epoch 起的毫秒数，不是 41 位）
  10 位: 内部 worker ID
  12 位: 进程递增计数器

42 位时间戳: 在 2^42 ms / 86400000 / 365.25 = 139.5 年后耗尽
  耗尽日期: ~2154 年（比 Twitter 的 2079 年安全裕度大得多）

额外的时间戳位来自布局中其他位的牺牲。
Discord 选择将 datacenter+machine 合并为单一的 10 位"worker ID"。
```

---

## 16. 常见面试追问

### Q1: 当 Snowflake 节点的时钟发生回退时会怎样？

**回答：**

生成器在 `if current_time < last_timestamp` 检查中检测到这种情况。标准方法是：(1) 对大漂移（> 5ms）产生硬错误以防止重复，或 (2) 对小漂移（<= 5ms）等待时钟追上。关键洞察是 Snowflake 永远不能使用比最后生成 ID 的时间戳更早的时间戳，因为这样做可能产生与之前生成的 ID 相同的 (timestamp, sequence) 对。仅靠序列号计数器是不够的：如果我们在过去的时间戳重置为 0，就会碰撞。

### Q2: 如何处理 Snowflake 节点运行超过 69.7 年的情况？

**回答：**

41 位时间戳字段在自定义 epoch 后 69.7 年耗尽。缓解策略包括：(1) 选择一个近期的 epoch 以尽可能推迟耗尽，(2) 在耗尽前规划迁移到更宽的时间戳格式（例如 42 位 = 139 年，48 位 = 8,925 年），(3) 使用 ULID 或 UUID v7，它们有 48 位时间戳，在公元 10889 年才耗尽。实际上，大多数 ID 方案会在其时间戳耗尽之前就被替换，因为系统架构以 5-10 年为周期演进。

### Q3: 两个 Snowflake 节点能否生成相同的 ID？

**回答：**

是的，如果它们的 (datacenter_id, machine_id) 对相同。这就是为什么通过 ZooKeeper 或 etcd 进行 worker ID 分配至关重要。如果 ZooKeeper 在启动时不可用，新节点应该拒绝启动而不是猜测 worker ID。在网络分区期间存在一个短暂窗口，一个节点可能在租约过期后继续生成，而另一个节点声明了相同的 worker ID。这是系统中可用性与安全性之间的主要权衡。

### Q4: 为什么不到处使用 UUID v4？

**回答：**

UUID v4 有三个主要问题：(1) 它是 128 位的，需要两个 64 位整数或数据库中的 VARCHAR(36) 字符串，与 64 位 Snowflake ID 相比索引内存翻倍；(2) 随机插入导致 B-Tree 页在整个索引范围内分裂，与时间有序 ID 相比造成写放大和缓存局部性差；(3) 无法从 ID 本身提取元数据（生成时间、节点）。对于用户可见的不透明 ID，如果这些问题不适用，UUID v4 完全可行。

### Q5: 如何确保同一毫秒内的单调性？

**回答：**

在单一毫秒内，序列号计数器（标准 Snowflake 中为 12 位）对每个生成的 ID 原子递增。序列号受 mutex（或原子 compare-and-swap）保护，使得 `NextID()` 的并发调用永远不会看到相同的 (timestamp, sequence) 对。当序列号达到 4,095 时，生成器忙等待到下一毫秒再继续。这保证了单节点的严格单调性；跨节点时，同一毫秒的 ID 按 worker ID 排序，这可能不反映因果顺序。

### Q6: 什么是 k-sortability，为什么它对数据库很重要？

**回答：**

K-sortability 意味着在 K 个时间单位窗口内生成的 ID 将按大致相同的生成顺序排列。Snowflake ID 对于 K 等于跨节点最大 clock skew（使用 NTP 通常 < 10ms）是 k-sorted 的。这对数据库很重要，因为时间有序的 ID 将最近的数据聚集在 B-Tree 的窄范围页中。对最近数据的查询（常见情况）只命中少量热页，这些页保持在缓冲池中。随机 UUID 将最近的数据分散到整棵树中，需要许多冷页读取。K-sortability 还意味着索引碎片化低，且基于时间范围的范围扫描高效。

### Q7: 单个 Snowflake 节点的最大吞吐量是多少？

**回答：**

理论上，单个 Snowflake 节点可以每毫秒生成 4,096 个 ID = 每秒 4,096,000 个 ID。实际上，系统调用开销（获取当前时间）和 mutex 竞争将其降低到大约 500,000-1,000,000 ID/秒。如果需要单进程更高的吞吐量：(1) 批量生成（一次返回 N 个 ID，原子递增序列号 N），(2) 使用多个生成器 goroutine/线程，每个有自己的 machine ID，(3) 使用无锁原子操作代替 mutex。

### Q8: 如何从 Snowflake ID 中提取生成时间？

**回答：**

```python
EPOCH = 1262304000000  # 2010-01-01T00:00:00Z in ms

def decode_snowflake(id: int) -> dict:
    timestamp_ms = (id >> 22) + EPOCH
    datacenter_id = (id >> 17) & 0x1F   # bits 17-21
    machine_id    = (id >> 12) & 0x1F   # bits 12-16
    sequence      = id & 0xFFF           # bits 0-11

    from datetime import datetime, timezone
    generated_at = datetime.fromtimestamp(
        timestamp_ms / 1000,
        tz=timezone.utc
    )

    return {
        "timestamp_ms":   timestamp_ms,
        "generated_at":   generated_at.isoformat(),
        "datacenter_id":  datacenter_id,
        "machine_id":     machine_id,
        "sequence":       sequence,
    }

# 示例:
# decode_snowflake(1541815603606036480)
# -> { "timestamp_ms": 1709290800123,
#      "generated_at": "2026-03-01T12:00:00.123Z",
#      "datacenter_id": 2, "machine_id": 5, "sequence": 0 }
```

### Q9: 时间有序 ID 有哪些安全影响？

**回答：**

时间有序 ID 会向任何能观察到它们的人泄露创建时间。攻击者可以确定：(1) 记录的确切创建时间，(2) 通过观察连续 ID 推断大致生成速率（Instagram 订单量、Twitter 推文速率），(3) 创建记录的数据中心和机器（来自 Snowflake 的位字段）。缓解措施包括：(1) 用户可见 ID 使用 UUID，数据库主键使用内部 Snowflake ID，在两者之间建立映射层；(2) 在对外暴露前将 Snowflake ID 与每租户密钥进行 XOR（保持租户内排序，隐藏结构）；(3) 使用 HMAC-SHA256 从内部 ID 创建不透明 token。如果编码在其中的业务指标是敏感的，永远不要在公共 API 中暴露原始 Snowflake ID。

### Q10: Snowflake 如何处理跨 5 个以上数据中心的部署？

**回答：**

使用 5 位 datacenter ID，Snowflake 支持最多 32 个数据中心（2^5 = 32）。对于 5 个数据中心这很简单：分配 datacenter_id 0-4。对于超过 32 个数据中心，选项有：(1) 从 machine ID 借位（例如 6 位 datacenter + 4 位 machine = 64 个 DC，每 DC 16 台机器，总共仍是 1,024 个节点）；(2) 切换到 TSID，有 20 位 worker 空间（1,048,576 个唯一节点）；(3) 迁移到 128 位 ID（ULID/UUID v7），由于使用随机性而非分配 ID，没有实际的 worker 限制。位布局在 Snowflake 中是可配置常量；Twitter 的经典布局只是一种选择，而非唯一选择。

---

## 总结速查表

```
+=========================================================+
|          唯一 ID 生成器 - 面试速查表                      |
+=========================================================+

Snowflake 布局（必须记住！）：
  [1 符号位][41 时间戳][5 数据中心][5 机器][12 序列号]
  = 共 64 位
  Epoch: 自定义（例如 2010-01-01）
  时间戳寿命: 69.7 年
  最大节点数: 1,024（32 DC x 32 台机器）
  最大 ID 数/ms/节点: 4,096

关键保证：
  唯一性: 当 worker ID 唯一时保证
  单调性: 单节点内保证（非跨节点）
  K-sortability: 在 clock skew 窗口内保证

Clock Drift 处理：
  小漂移（< 5ms）：等待时钟追上
  大漂移（> 5ms）：返回错误，告警值班人员

Worker ID 分配：
  ZooKeeper: ephemeral 节点，崩溃时自动释放
  etcd: 有时间限制的租约加续约 goroutine
  K8s: StatefulSet pod ordinal（简单，无需额外基础设施）

何时使用什么：
  64 位 + 保证唯一 + 有序       -> Snowflake / TSID
  128 位 + 有序 + 无需协调      -> ULID / UUID v7
  最简单的方案                  -> UUID v4
  低吞吐量顺序                  -> Ticket Server

碰撞数学（生日问题）：
  UUID v4（122 随机位）：~2.7 * 10^18 个 ID 内安全
  Snowflake: 零碰撞（通过构造保证，非概率性）

64 位耗尽（以 10K ID/秒）：
  时间戳约束: ~69.7 年（约束瓶颈）
  总位空间: ~5800 万年（非约束瓶颈）
+=========================================================+
```
