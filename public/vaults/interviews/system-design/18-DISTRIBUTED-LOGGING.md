# Design a Distributed Logging & Monitoring System (ELK / Datadog)

## Table of Contents

1. [Requirements Clarification](#1-requirements-clarification)
2. [API Design](#2-api-design)
3. [Data Model](#3-data-model)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Log Collection & Ingestion](#5-log-collection--ingestion)
6. [Distributed Tracing](#6-distributed-tracing)
7. [Metrics Pipeline](#7-metrics-pipeline)
8. [Elasticsearch Deep Dive](#8-elasticsearch-deep-dive)
9. [Alerting System](#9-alerting-system)
10. [Scaling Strategy](#10-scaling-strategy)
11. [Deployment Architecture](#11-deployment-architecture)
12. [Cost Optimization](#12-cost-optimization)
13. [Comparison: Build vs Buy](#13-comparison-build-vs-buy)
14. [Common Interview Follow-ups](#14-common-interview-follow-ups)

---

## 1. Requirements Clarification

### Functional Requirements

| Category                | Requirements                                                                                                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Log Ingestion**       | Collect logs from 100K+ servers, containers, and serverless functions; support structured (JSON) and unstructured (plaintext) formats; auto-parse common formats (Apache, Nginx, syslog) |
| **Search & Query**      | Full-text search across all logs; filter by service, severity, host, time range; regex and wildcard support; saved queries and views                                                     |
| **Distributed Tracing** | Correlate requests across microservices via trace IDs; visualize request waterfall/flame chart; identify latency bottlenecks; support OpenTelemetry                                      |
| **Metrics**             | Collect system metrics (CPU, memory, disk, network); application metrics (request rate, error rate, latency percentiles); custom business metrics; aggregation and downsampling          |
| **Alerting**            | Threshold-based alerts (e.g., error rate > 5%); anomaly detection (deviation from baseline); composite alerts (multiple conditions); escalation policies and on-call rotation            |
| **Dashboards**          | Real-time dashboards with auto-refresh; customizable widgets (line charts, heatmaps, tables); template variables for environment/service filtering; shareable URLs                       |
| **Compliance**          | Audit trail for log access; data retention policies per regulation; PII redaction; role-based access control (RBAC)                                                                      |

### Non-Functional Requirements

| Requirement       | Target                                                                   |
| ----------------- | ------------------------------------------------------------------------ |
| Ingestion latency | < 5 seconds from log emission to searchability                           |
| Search latency    | < 2 seconds for queries spanning 1 hour of data                          |
| Availability      | 99.9% uptime for ingestion; 99.95% for dashboards                        |
| Data retention    | Hot: 7 days, Warm: 30 days, Cold: 1 year, Frozen/Archive: 7 years        |
| Durability        | Zero log loss under normal operation; at-most 0.01% loss during failover |
| Throughput        | Sustain 10M+ log events/second at peak                                   |
| Scalability       | Linear horizontal scaling for ingestion and storage                      |
| Security          | Encryption in transit (TLS) and at rest (AES-256); RBAC; SOC2 compliance |

### Scale Estimates

```
Servers:                     100,000 hosts (mix of bare metal, VMs, containers)
Containers:                  500,000 (avg 5 per host)
Microservices:               2,000 distinct services

Log Volume:
  Avg log lines per host:    1,000 lines/sec
  Total log lines/sec:       100,000 * 1,000 = 100M lines/sec
  Average log line size:     500 bytes
  Ingestion bandwidth:       100M * 500 B = 50 GB/sec = 400 Gbps

  Daily log volume:          50 GB/s * 86,400 = 4.32 PB/day (raw)
  With compression (5:1):    ~864 TB/day compressed
  Monthly storage (hot):     864 TB * 7 = ~6 PB (7-day hot tier)

Metrics Volume:
  Metrics per host:          500 unique time series
  Total time series:         100K * 500 = 50M active time series
  Data points per series:    1 point / 15 sec = 5,760/day
  Daily data points:         50M * 5,760 = 288 billion points/day
  Storage per point:         16 bytes (timestamp + float64)
  Daily metrics storage:     288B * 16 = ~4.6 TB/day

Traces:
  Requests per second:       5M req/sec across all services
  Avg spans per trace:       8 spans
  Trace sampling rate:       10% (head sampling)
  Sampled spans/sec:         5M * 0.1 * 8 = 4M spans/sec
  Avg span size:             400 bytes
  Daily trace storage:       4M * 400 * 86,400 = ~138 TB/day
```

### Back-of-Envelope Summary

```
+-----------------------+------------------+------------------+
| Signal                | Ingestion Rate   | Daily Storage    |
+-----------------------+------------------+------------------+
| Logs                  | 50 GB/sec        | 864 TB (compr.)  |
| Metrics               | ~75 MB/sec       | 4.6 TB           |
| Traces (10% sampled)  | 1.6 GB/sec       | 138 TB           |
+-----------------------+------------------+------------------+
| TOTAL                 | ~52 GB/sec       | ~1 PB/day        |
+-----------------------+------------------+------------------+
```

---

## 2. API Design

### 2.1 Log Ingestion API

```
POST /api/v1/logs/ingest
Content-Type: application/json
Authorization: Bearer <api-key>
X-Org-ID: org_12345

Request Body:
[
  {
    "timestamp": "2026-03-01T12:00:00.123Z",
    "severity": "ERROR",
    "service": "payment-service",
    "host": "prod-payment-07",
    "container_id": "abc123def",
    "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
    "span_id": "00f067aa0ba902b7",
    "message": "Payment processing failed: timeout after 30s",
    "attributes": {
      "payment_id": "pay_9x8y7z",
      "amount": 99.99,
      "currency": "USD",
      "error_code": "GATEWAY_TIMEOUT",
      "retry_count": 3
    },
    "resource": {
      "k8s.namespace": "production",
      "k8s.pod": "payment-service-7b9f4d-x2k9l",
      "k8s.cluster": "us-east-1-prod",
      "cloud.region": "us-east-1"
    }
  }
]

Response: 202 Accepted
{
  "accepted": 1,
  "rejected": 0,
  "request_id": "req_abc123"
}
```

### 2.2 Log Search API

```
POST /api/v1/logs/search
Authorization: Bearer <api-key>

Request Body:
{
  "query": "severity:ERROR AND service:payment-service AND message:\"timeout\"",
  "time_range": {
    "from": "2026-03-01T11:00:00Z",
    "to": "2026-03-01T12:00:00Z"
  },
  "filters": {
    "host": ["prod-payment-07", "prod-payment-08"],
    "k8s.namespace": "production"
  },
  "sort": { "field": "timestamp", "order": "desc" },
  "limit": 100,
  "offset": 0,
  "aggregations": {
    "error_count_by_service": {
      "type": "terms",
      "field": "service",
      "size": 10
    },
    "errors_over_time": {
      "type": "date_histogram",
      "field": "timestamp",
      "interval": "5m"
    }
  }
}

Response: 200 OK
{
  "total_hits": 1423,
  "took_ms": 342,
  "logs": [ ... ],
  "aggregations": {
    "error_count_by_service": {
      "buckets": [
        { "key": "payment-service", "doc_count": 892 },
        { "key": "order-service", "doc_count": 312 }
      ]
    },
    "errors_over_time": {
      "buckets": [
        { "key": "2026-03-01T11:00:00Z", "doc_count": 45 },
        { "key": "2026-03-01T11:05:00Z", "doc_count": 120 }
      ]
    }
  }
}
```

### 2.3 Metrics Query API

```
POST /api/v1/metrics/query
Authorization: Bearer <api-key>

Request Body:
{
  "query": "avg:system.cpu.usage{service:payment-service, env:production} by {host}",
  "time_range": {
    "from": "2026-03-01T11:00:00Z",
    "to": "2026-03-01T12:00:00Z"
  },
  "rollup": {
    "interval": "1m",
    "aggregation": "avg"
  }
}

Response: 200 OK
{
  "series": [
    {
      "metric": "system.cpu.usage",
      "tags": { "host": "prod-payment-07" },
      "points": [
        [1709290800, 45.2],
        [1709290860, 47.8],
        [1709290920, 92.1]
      ]
    }
  ]
}
```

### 2.4 Alert Rules API

```
POST /api/v1/alerts/rules
Authorization: Bearer <api-key>

Request Body:
{
  "name": "High Error Rate - Payment Service",
  "type": "threshold",
  "query": "count:logs{severity:ERROR, service:payment-service}.rollup(sum, 300)",
  "conditions": [
    {
      "threshold": 100,
      "comparison": "above",
      "window": "5m",
      "trigger_after": 2
    }
  ],
  "severity": "critical",
  "notification_channels": ["pagerduty-oncall", "slack-payments-team"],
  "escalation_policy": "payments-escalation",
  "tags": ["team:payments", "env:production"],
  "message": "Error rate for payment-service exceeded 100 errors in 5 minutes.\nDashboard: https://monitor.example.com/d/payments\nRunbook: https://wiki.example.com/runbooks/payment-errors"
}

Response: 201 Created
{
  "id": "alert_rule_789",
  "status": "active",
  "created_at": "2026-03-01T12:00:00Z"
}
```

### 2.5 Trace Query API

```
GET /api/v1/traces/{trace_id}
Authorization: Bearer <api-key>

Response: 200 OK
{
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "root_service": "api-gateway",
  "duration_ms": 847,
  "span_count": 12,
  "error": true,
  "spans": [
    {
      "span_id": "00f067aa0ba902b7",
      "parent_span_id": null,
      "service": "api-gateway",
      "operation": "POST /api/orders",
      "start_time": "2026-03-01T12:00:00.000Z",
      "duration_ms": 847,
      "status": "ERROR",
      "attributes": { "http.status_code": 500 },
      "events": [
        {
          "name": "exception",
          "timestamp": "2026-03-01T12:00:00.845Z",
          "attributes": {
            "exception.type": "TimeoutError",
            "exception.message": "Payment gateway timeout"
          }
        }
      ],
      "children": ["span_abc123", "span_def456"]
    }
  ]
}
```

---

## 3. Data Model

### 3.1 Log Event Schema

```json
{
  "timestamp": "datetime (nanosecond precision, UTC)",
  "observed_at": "datetime (when collector received it)",
  "severity": "enum: TRACE|DEBUG|INFO|WARN|ERROR|FATAL",
  "severity_num": "int (1-24, OpenTelemetry severity numbers)",
  "body": "string (the log message)",
  "service": "string (service name)",
  "host": "string (hostname or IP)",
  "source": "string (file path or component)",

  "trace_id": "string (128-bit hex, W3C Trace Context)",
  "span_id": "string (64-bit hex)",

  "resource": {
    "service.name": "string",
    "service.version": "string",
    "k8s.namespace": "string",
    "k8s.pod.name": "string",
    "k8s.container.name": "string",
    "k8s.cluster.name": "string",
    "cloud.provider": "string",
    "cloud.region": "string",
    "host.name": "string",
    "host.ip": "string"
  },

  "attributes": {
    "key": "value (arbitrary key-value pairs)"
  },

  "org_id": "string (tenant identifier)",
  "ingestion_id": "string (deduplication key)"
}
```

### 3.2 Elasticsearch Index Mapping

```json
{
  "mappings": {
    "properties": {
      "timestamp": {
        "type": "date",
        "format": "strict_date_optional_time_nanos"
      },
      "observed_at": { "type": "date" },
      "severity": { "type": "keyword" },
      "severity_num": { "type": "byte" },
      "body": {
        "type": "text",
        "analyzer": "standard",
        "fields": {
          "keyword": { "type": "keyword", "ignore_above": 1024 }
        }
      },
      "service": { "type": "keyword" },
      "host": { "type": "keyword" },
      "source": { "type": "keyword" },
      "trace_id": { "type": "keyword" },
      "span_id": { "type": "keyword" },
      "resource": {
        "type": "object",
        "properties": {
          "service.name": { "type": "keyword" },
          "service.version": { "type": "keyword" },
          "k8s.namespace": { "type": "keyword" },
          "k8s.pod.name": { "type": "keyword" },
          "k8s.cluster.name": { "type": "keyword" },
          "cloud.region": { "type": "keyword" }
        }
      },
      "attributes": { "type": "flattened" },
      "org_id": { "type": "keyword" },
      "ingestion_id": { "type": "keyword" }
    }
  },
  "settings": {
    "number_of_shards": 6,
    "number_of_replicas": 1,
    "index.codec": "best_compression",
    "index.refresh_interval": "5s",
    "index.translog.durability": "async",
    "index.translog.sync_interval": "5s"
  }
}
```

### 3.3 Time-Series Metrics Schema (ClickHouse)

```sql
CREATE TABLE metrics (
    org_id          UInt32,
    metric_name     LowCardinality(String),
    tag_keys        Array(LowCardinality(String)),
    tag_values      Array(String),
    timestamp       DateTime64(3, 'UTC'),
    value           Float64,
    metric_type     Enum8('gauge' = 1, 'counter' = 2, 'histogram' = 3, 'summary' = 4)
)
ENGINE = MergeTree()
PARTITION BY (org_id, toYYYYMMDD(timestamp))
ORDER BY (org_id, metric_name, tag_keys, tag_values, timestamp)
TTL timestamp + INTERVAL 90 DAY
SETTINGS index_granularity = 8192;

-- Downsampled rollup table (1-minute aggregates)
CREATE TABLE metrics_1m (
    org_id          UInt32,
    metric_name     LowCardinality(String),
    tag_keys        Array(LowCardinality(String)),
    tag_values      Array(String),
    timestamp       DateTime64(3, 'UTC'),
    min_value       Float64,
    max_value       Float64,
    avg_value       Float64,
    sum_value       Float64,
    count           UInt64
)
ENGINE = AggregatingMergeTree()
PARTITION BY (org_id, toYYYYMM(timestamp))
ORDER BY (org_id, metric_name, tag_keys, tag_values, timestamp)
TTL timestamp + INTERVAL 1 YEAR;

-- Materialized view for automatic rollup
CREATE MATERIALIZED VIEW metrics_1m_mv TO metrics_1m AS
SELECT
    org_id,
    metric_name,
    tag_keys,
    tag_values,
    toStartOfMinute(timestamp) AS timestamp,
    min(value) AS min_value,
    max(value) AS max_value,
    avg(value) AS avg_value,
    sum(value) AS sum_value,
    count() AS count
FROM metrics
GROUP BY org_id, metric_name, tag_keys, tag_values, timestamp;
```

### 3.4 Trace/Span Schema

```sql
CREATE TABLE spans (
    trace_id        FixedString(32),
    span_id         FixedString(16),
    parent_span_id  FixedString(16),
    org_id          UInt32,
    service_name    LowCardinality(String),
    operation_name  LowCardinality(String),
    span_kind       Enum8('INTERNAL'=0, 'SERVER'=1, 'CLIENT'=2, 'PRODUCER'=3, 'CONSUMER'=4),
    start_time      DateTime64(6, 'UTC'),
    duration_ns     UInt64,
    status_code     Enum8('UNSET'=0, 'OK'=1, 'ERROR'=2),
    status_message  String,
    tag_keys        Array(LowCardinality(String)),
    tag_values      Array(String),
    events          Nested(
                        name String,
                        timestamp DateTime64(6, 'UTC'),
                        attributes Map(String, String)
                    ),
    resource_tags   Map(LowCardinality(String), String)
)
ENGINE = MergeTree()
PARTITION BY (org_id, toYYYYMMDD(start_time))
ORDER BY (org_id, service_name, operation_name, start_time, trace_id)
TTL start_time + INTERVAL 14 DAY
SETTINGS index_granularity = 8192;

-- Secondary index for trace_id lookups
ALTER TABLE spans ADD INDEX idx_trace_id (trace_id) TYPE bloom_filter GRANULARITY 4;
```

### 3.5 Alert Rules Schema

```sql
CREATE TABLE alert_rules (
    id              UUID PRIMARY KEY,
    org_id          UInt32,
    name            String,
    description     String,
    type            Enum8('threshold'=1, 'anomaly'=2, 'composite'=3, 'log_pattern'=4),
    signal          Enum8('logs'=1, 'metrics'=2, 'traces'=3),
    query           String,
    conditions      JSON,      -- threshold, comparison, window, etc.
    severity        Enum8('info'=1, 'warn'=2, 'error'=3, 'critical'=4),
    notification_channels Array(String),
    escalation_policy_id  Nullable(UUID),
    tags            Array(String),
    enabled         Boolean DEFAULT true,
    mute_until      Nullable(DateTime),
    created_by      String,
    created_at      DateTime DEFAULT now(),
    updated_at      DateTime DEFAULT now()
);

CREATE TABLE alert_events (
    id              UUID,
    rule_id         UUID,
    org_id          UInt32,
    status          Enum8('triggered'=1, 'acknowledged'=2, 'resolved'=3, 'snoozed'=4),
    triggered_at    DateTime64(3, 'UTC'),
    resolved_at     Nullable(DateTime64(3, 'UTC')),
    value           Float64,
    threshold       Float64,
    message         String,
    notification_log Array(Tuple(channel String, sent_at DateTime, status String))
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(triggered_at)
ORDER BY (org_id, rule_id, triggered_at);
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
      max-width: 1444px;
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
    svg { display: block; width: 100%; min-width: 1444px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1444 1188" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="18-distributed-logging-0-0-title 18-distributed-logging-0-0-desc">
        <title id="18-distributed-logging-0-0-title">High-Level Architecture</title>
        <desc id="18-distributed-logging-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Service A (Java)&quot;] &amp; A2[&quot;Service B (Go)&quot;] &amp; A3[&quot;Service C (Python)&quot;] &amp; A4[&quot;Infra (syslog)&quot;] &amp; A5[&quot;Cloud (Lambda), OTel Agent (sidecar)</desc>
        <defs>
          <pattern id="18-distributed-logging-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="18-distributed-logging-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="18-distributed-logging-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="18-distributed-logging-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="18-distributed-logging-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#18-distributed-logging-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="352" y="64" width="264" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="364" y="68" width="108" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="77" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">APPLICATION LAYER</text>
        <path class="dd-line-accent" d="M 148,176 V 204 Q 148,212 156,212 H 1312 Q 1320,212 1320,220 V 408 Q 1320,416 1312,416 H 438 Q 430,416 430,424 V 516" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#18-distributed-logging-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 202,176 V 220 Q 202,228 210,228 H 1328 Q 1336,228 1336,236 V 424 Q 1336,432 1328,432 H 706 Q 698,432 698,440 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 256,176 V 236 Q 256,244 264,244 H 1314 a 6,6 0 0,1 12,0 H 1344 Q 1352,244 1352,252 V 440 Q 1352,448 1344,448 H 972 Q 964,448 964,456 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 434,600 V 631 Q 434,636 429,636 H 429 Q 424,636 424,641 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 702,600 V 648 Q 702,652 698,652 H 698 Q 694,652 694,656 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 968,600 V 664 Q 968,668 964,668 H 964 Q 960,668 960,672 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 387,828 V 864 Q 387,872 395,872 H 493 Q 501,872 501,880 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 662,836 V 880 Q 662,888 654,888 H 560 Q 552,888 552,896 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 927,820 V 896 Q 927,904 919,904 H 611 Q 603,904 603,912 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 461,828 V 912 Q 461,920 469,920 H 495 a 6,6 0 0,1 12,0 H 546 a 6,6 0 0,1 12,0 H 597 a 6,6 0 0,1 12,0 H 765 Q 773,920 773,928 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 726,836 V 928 Q 726,936 734,936 H 767 a 6,6 0 0,1 12,0 H 820 Q 828,936 828,944 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1001,820 V 944 Q 1001,952 993,952 H 891 Q 883,952 883,960 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 148,176 V 204 Q 148,212 156,212 H 1312 Q 1320,212 1320,220 V 408 Q 1320,416 1312,416 H 438 Q 430,416 430,424 V 516"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Service A (Java)&quot;] &amp; A2[&quot;Service B (Go)&quot;] &amp; A3[&quot;…, OTel Agent (sidecar)">
          <rect class="dd-mask" x="368" y="92" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="92" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="98" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="107" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="484" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service A (Java)&quot;] &amp;</text>
          <text class="dd-txt-ink" x="484" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">A2[&quot;Service B (Go)&quot;] &amp; A3[&quot;…</text>
          <rect class="dd-mask" x="652" y="92" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="652" y="92" width="180" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="660" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="674" y="107" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="742" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OTel Agent (sidecar)</text>
          <text class="dd-txt-muted" x="742" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Logs + Traces + Metrics</text>
          <rect class="dd-mask" x="884" y="84" width="152" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="884" y="84" width="152" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="892" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="910" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="960" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fluentd / Vector</text>
          <text class="dd-txt-ink" x="960" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(DaemonSet)</text>
          <text class="dd-txt-muted" x="960" y="155" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Logs</text>
          <rect class="dd-mask" x="1088" y="92" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1088" y="92" width="212" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1096" y="98" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1114" y="107" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="1194" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prometheus Node Exporter</text>
          <text class="dd-txt-muted" x="1194" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Metrics</text>
          <rect class="dd-mask" x="88" y="76" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="228" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="114" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="202" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MESSAGE QUEUE / BUFFER LAYER</text>
          <text class="dd-txt-ink" x="202" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Apache Kafka)</text>
          <text class="dd-txt-muted" x="202" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topic: logs (100p, 24h) | Topic:</text>
          <text class="dd-txt-muted" x="202" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">metrics (50p, 6h) | Topic: traces…</text>
          <text class="dd-wm-accent" x="308" y="170" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: StatsD / DogStatsD">
          <rect class="dd-mask" x="612" y="312" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="612" y="312" width="168" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="620" y="318" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="638" y="327" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="696" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">StatsD / DogStatsD</text>
          <text class="dd-txt-muted" x="696" y="367" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Custom Metrics</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Log Processor, Metrics Aggregator, Trace Assembler">
          <rect class="dd-mask" x="316" y="516" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="316" y="516" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="324" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="342" y="531" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="430" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Log Processor</text>
          <text class="dd-txt-muted" x="430" y="573" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Parse/grok, Enrich, PII redaction,</text>
          <text class="dd-txt-muted" x="430" y="586" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dedup</text>
          <rect class="dd-mask" x="596" y="516" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="596" y="516" width="204" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="604" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="622" y="531" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="698" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Metrics Aggregator</text>
          <text class="dd-txt-muted" x="698" y="573" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pre-aggregate, Downsample, Tag</text>
          <text class="dd-txt-muted" x="698" y="586" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">normalize</text>
          <rect class="dd-mask" x="852" y="516" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="852" y="516" width="224" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="860" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="878" y="531" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="964" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Trace Assembler</text>
          <text class="dd-txt-muted" x="964" y="573" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Span linking, Service graph, Tail</text>
          <text class="dd-txt-muted" x="964" y="586" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sampling</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Elasticsearch (Log Storage), ClickHouse / Mimir / VictoriaMetrics, Clic">
          <rect class="dd-mask" x="308" y="744" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="308" y="744" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="316" y="750" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="334" y="759" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="424" y="783" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Elasticsearch (Log Storage)</text>
          <text class="dd-txt-muted" x="424" y="801" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hot (NVMe) -&gt; Warm (SSD) -&gt; Cold</text>
          <text class="dd-txt-muted" x="424" y="814" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HDD) -&gt; Frozen (S3)</text>
          <rect class="dd-mask" x="592" y="736" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="592" y="736" width="204" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="600" y="742" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="616" y="751" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="694" y="775" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ClickHouse / Mimir /</text>
          <text class="dd-txt-ink" x="694" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VictoriaMetrics</text>
          <text class="dd-txt-muted" x="694" y="808" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Raw: 15s | 1m rollup: 90d | 1h</text>
          <text class="dd-txt-muted" x="694" y="821" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">rollup: 1yr</text>
          <rect class="dd-mask" x="848" y="752" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="848" y="752" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="856" y="758" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="874" y="767" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="964" y="789" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ClickHouse / Tempo / Jaeger</text>
          <text class="dd-txt-muted" x="964" y="807" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Recent: 14 days | Archive: S3</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Object Storage (S3 / GCS), QUERY &amp; PRESENTATION LAYER">
          <rect class="dd-mask" x="444" y="1020" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="444" y="1020" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="452" y="1026" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="470" y="1035" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="552" y="1059" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Storage (S3 / GCS)</text>
          <text class="dd-txt-muted" x="552" y="1077" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Long-term archive, compliance,</text>
          <text class="dd-txt-muted" x="552" y="1090" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">frozen tier</text>
          <rect class="dd-mask" x="712" y="1020" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="712" y="1020" width="232" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="720" y="1026" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="736" y="1035" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="828" y="1059" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">QUERY &amp; PRESENTATION LAYER</text>
          <text class="dd-txt-muted" x="828" y="1077" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Query API Gateway | Alerting Engine |</text>
          <text class="dd-txt-muted" x="828" y="1090" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dashboard (Grafana/Kibana) | CLI/SDK</text>
        </g>
        <line class="dd-rule" x1="40" y1="1136" x2="1404" y2="1136" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1152" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="1164" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1172" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="150" y="1164" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="170" y="1172" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="275" y="1164" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1172" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="395" y="1164" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1172" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

### Three Pillars of Observability

```
         +----------------------------------------------+
         |           OBSERVABILITY                       |
         |                                               |
         |   +-------+   +---------+   +--------+       |
         |   | Logs  |   | Metrics |   | Traces |       |
         |   |       |   |         |   |        |       |
         |   | WHAT  |   | HOW     |   | WHERE  |       |
         |   | hap-  |   | the     |   | the    |       |
         |   | pened |   | system  |   | request|       |
         |   |       |   | behaves |   | went   |       |
         |   +---+---+   +----+----+   +---+----+       |
         |       |            |            |             |
         |       +------------+------------+             |
         |                    |                          |
         |           Correlated by                       |
         |           trace_id, service,                  |
         |           timestamp, tags                     |
         +----------------------------------------------+
```

---

## 5. Log Collection & Ingestion

### 5.1 Agent-Based Collection

```
  Application Process
  +-----------------------------+
  |  App Code                   |
  |  +--------------------+     |           +--------------------+
  |  | Logger Library      |     |           | Container Runtime  |
  |  | (log4j / zap /     |-----+--stdout-->| (Docker/containerd)|
  |  |  structlog / slog) |     |           +----------+---------+
  |  +--------------------+     |                      |
  +-----------------------------+                      v
                                             +--------------------+
                                             | Log File / Journal |
                                             | /var/log/containers|
                                             +----------+---------+
                                                        |
                                               +--------v---------+
                                               | Collection Agent  |
                                               | (Vector/Fluentd/  |
                                               |  OTel Collector)  |
                                               |                   |
                                               |  - Tail files     |
                                               |  - Parse formats  |
                                               |  - Buffer locally |
                                               |  - Batch & send   |
                                               +--------+----------+
                                                        |
                                                        v
                                                    To Kafka
```

### 5.2 Collection Agent Comparison

| Feature           | Fluentd            | Vector              | OTel Collector          |
| ----------------- | ------------------ | ------------------- | ----------------------- |
| Language          | Ruby + C           | Rust                | Go                      |
| Memory usage      | ~40 MB             | ~15 MB              | ~30 MB                  |
| Throughput        | ~10K events/s      | ~50K events/s       | ~30K events/s           |
| Configuration     | Ruby DSL           | TOML/YAML           | YAML                    |
| Plugin ecosystem  | 800+ plugins       | Built-in transforms | Growing                 |
| Signals supported | Logs only          | Logs + Metrics      | Logs + Metrics + Traces |
| Backpressure      | Plugin-dependent   | Built-in            | Built-in                |
| Best for          | Legacy, Kubernetes | High throughput     | Unified observability   |

### 5.3 Structured Logging Best Practices

```
GOOD (structured JSON):
{
  "timestamp": "2026-03-01T12:00:00.123Z",
  "level": "ERROR",
  "service": "order-service",
  "message": "Failed to process order",
  "order_id": "ord_12345",
  "customer_id": "cust_789",
  "error": "insufficient_funds",
  "duration_ms": 234
}

BAD (unstructured):
2026-03-01 12:00:00 ERROR Failed to process order ord_12345
  for customer cust_789: insufficient_funds (took 234ms)

WHY structured is better:
  - Machine-parseable without regex/grok patterns
  - Consistent schema enables typed indexing
  - Searchable by any field without full-text parsing
  - Easily aggregatable for metrics extraction
```

### 5.4 Log Levels and When to Use Them

```
+----------+------+------------------------------------------+------------------+
| Level    | Num  | When to Use                              | Volume Impact    |
+----------+------+------------------------------------------+------------------+
| TRACE    |  1   | Detailed debugging, method entry/exit    | Extremely high   |
| DEBUG    |  5   | Diagnostic info for developers           | High             |
| INFO     |  9   | Normal operations, request completed     | Medium           |
| WARN     | 13   | Unexpected but recoverable situations    | Low              |
| ERROR    | 17   | Failed operations requiring attention    | Low              |
| FATAL    | 21   | Unrecoverable errors, process will exit  | Very rare        |
+----------+------+------------------------------------------+------------------+

Production recommendation:
  - Default level: INFO
  - Enable DEBUG per-service via dynamic config (feature flags)
  - Never log TRACE in production
  - WARN and above: always log, always alert-eligible
```

### 5.5 Sampling Strategies

```python
# Head sampling: Decide at trace/log creation time
def head_sample(trace_id, sample_rate=0.1):
    """Deterministic sampling based on trace_id hash.
    Same trace_id always gets same decision across services."""
    hash_value = fnv1a_hash(trace_id) % 10000
    return hash_value < (sample_rate * 10000)

# Tail sampling: Decide after seeing all data
def tail_sample(trace):
    """Keep all interesting traces, sample boring ones."""
    if trace.has_error:
        return True                  # Keep all errors
    if trace.duration_ms > 5000:
        return True                  # Keep slow traces
    if trace.is_new_deployment:
        return True                  # Keep canary traffic
    return random() < 0.01           # 1% of normal traces

# Dynamic sampling: Adjust rate based on volume
def dynamic_sample(service, current_rate_per_sec, target_rate=1000):
    """Automatically reduce sampling when volume spikes."""
    if current_rate_per_sec <= target_rate:
        return 1.0                   # Keep everything
    return target_rate / current_rate_per_sec
```

### 5.6 Backpressure Handling

```
Normal Flow:
  Agent --(100K/s)--> Kafka --(100K/s)--> Processor --(100K/s)--> Storage

Backpressure (storage slow):
  Agent --(100K/s)--> Kafka --(100K/s)--> Processor --(30K/s)--> Storage
                                                |                    |
                                                |  Consumer lag      | Slow writes
                                                |  increases         |
                                                v                    |
                                          Kafka buffers up to        |
                                          24h retention              |

Backpressure strategies (ordered by preference):
  1. Buffer in Kafka      - Increase partition count, extend retention
  2. Agent disk buffer    - Write to local disk when network is slow
  3. Adaptive sampling    - Reduce sample rate during spikes
  4. Priority queues      - ERROR/FATAL always ingested; DEBUG dropped first
  5. Circuit breaker      - Stop sending to prevent cascade failure
  6. Load shedding        - Drop lowest-priority data (TRACE/DEBUG)
```

---

## 6. Distributed Tracing

### 6.1 Trace and Span Model

```
  Trace: A single request flowing through the system

  +--------------------------------------------------------------------+
  | trace_id: 4bf92f3577b34da6a3ce929d0e0e4736                         |
  |                                                                     |
  | +-- api-gateway: POST /api/orders ---------------------- 847ms ---+|
  | |                                                                  ||
  | |  +-- auth-service: validateToken ---- 12ms ---+                  ||
  | |  +--------------------------------------------+                  ||
  | |                                                                  ||
  | |  +-- order-service: createOrder -------------- 820ms ---------+  ||
  | |  |                                                             |  ||
  | |  |  +-- inventory-service: checkStock -- 45ms --+              |  ||
  | |  |  +-------------------------------------------+              |  ||
  | |  |                                                             |  ||
  | |  |  +-- payment-service: charge --------- 750ms -- ERROR --+  |  ||
  | |  |  |                                                       |  |  ||
  | |  |  |  +-- stripe-client: POST /charges -- 730ms TIMEOUT -+ |  |  ||
  | |  |  |  +-------------------------------------------------+ |  |  ||
  | |  |  +-------------------------------------------------------+  |  ||
  | |  +--------------------------------------------------------------+  ||
  | +------------------------------------------------------------------+|
  +---------------------------------------------------------------------+

  Each box is a "Span":
    - span_id:        Unique ID for this unit of work
    - parent_span_id: Links child to parent span
    - service_name:   Which microservice
    - operation_name: What operation (HTTP endpoint, DB query, etc.)
    - start_time:     When it started (nanosecond precision)
    - duration:       How long it took
    - status:         OK, ERROR, or UNSET
    - attributes:     Key-value metadata (http.method, db.statement, etc.)
    - events:         Timestamped annotations (exceptions, logs)
```

### 6.2 Context Propagation

```
  Service A                    Service B                   Service C
  +-----------------+         +-----------------+         +------------------+
  |                 |  HTTP   |                 |  gRPC   |                  |
  |  Create span    |-------->|  Extract context|-------->|  Extract context |
  |  Inject context | Headers |  Create child   | Metadat |  Create child    |
  |  into headers   |         |  span           |         |  span            |
  |                 |         |  Inject context  |         |                  |
  +-----------------+         +-----------------+         +------------------+

  W3C Trace Context Headers (standard):
    traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
                 |  |                                 |                 |
                 |  trace-id (128-bit)                span-id (64-bit) |
                 version                                          trace-flags
                                                                  (01 = sampled)

    tracestate: vendor1=value1,vendor2=value2
                (vendor-specific propagation data)

  Propagation in different transports:
    HTTP:    traceparent / tracestate headers
    gRPC:    Metadata (same headers)
    Kafka:   Message headers
    SQS:     Message attributes
    Lambda:  X-Amzn-Trace-Id (converted at boundary)
```

### 6.3 Head Sampling vs Tail Sampling

```
HEAD SAMPLING (at start):
  +--------+         +------------+
  | Client |--req--> | Service A  |-- sampled=true? --> Continue tracing
  +--------+         | (decides)  |                     across all services
                     +------------+

  Pros:                              Cons:
  + Low overhead                     - May miss interesting traces
  + Simple implementation            - Cannot sample based on outcome
  + Consistent across services       - Errors/slow requests may be dropped
  + Predictable storage costs


TAIL SAMPLING (at end):
  +--------+   +-------+   +-------+   +--------------+   +--------+
  | Client |-->| Svc A |-->| Svc B |-->| Tail Sampler |-->| Storage|
  +--------+   +---+---+   +---+---+   | (collector)  |   +--------+
                   |            |       |              |
                   +--spans---->+------>| - Collect all|
                                        |   spans      |
                                        | - Wait for   |
                                        |   trace to   |
                                        |   complete   |
                                        | - Decide:    |
                                        |   keep/drop  |
                                        +--------------+

  Pros:                              Cons:
  + Can keep all errors              - Higher memory (buffer all spans)
  + Can keep slow traces             - More complex architecture
  + Better signal-to-noise ratio     - Spans must be routed by trace_id
  + Policy-driven decisions          - Latency before data available

  RECOMMENDATION: Use both!
    - Head sampling at 10% as baseline
    - Tail sampling to capture 100% of errors and slow traces
    - Results in ~15-20% effective sampling with high signal quality
```

### 6.4 Trace Storage Architecture

```
  +---------------------------------------------------------------+
  |                    Trace Storage Tiers                          |
  |                                                                |
  |  +------------------+   +-----------------+   +-------------+  |
  |  |   Hot Storage     |   |  Warm Storage    |   |   Cold      |  |
  |  |   (ClickHouse)    |   |  (ClickHouse)    |   |   (S3)      |  |
  |  |                   |   |                  |   |             |  |
  |  |   Last 48 hours   |   |  Last 14 days    |   |  90 days    |  |
  |  |   Full resolution |   |  Service graphs  |   |  Sampled    |  |
  |  |   NVMe SSD        |   |  + error traces  |   |  Parquet    |  |
  |  |                   |   |  SSD             |   |             |  |
  |  |   Query: <100ms   |   |  Query: <500ms   |   |  Query:     |  |
  |  |                   |   |                  |   |  <30sec     |  |
  |  +------------------+   +-----------------+   +-------------+  |
  +---------------------------------------------------------------+
```

---

## 7. Metrics Pipeline

### 7.1 Pull vs Push Models

```
PULL MODEL (Prometheus):
  +--------------+                    +-------------------+
  |  Application |                    |   Prometheus       |
  |              |   GET /metrics     |                   |
  |  /metrics <--+--------------------+   - Scrapes every |
  |  endpoint    |   (every 15s)      |     15 seconds    |
  |              |-------------------->   - Stores TSDB   |
  |  Exports:    |   Prometheus       |   - Service disc. |
  |  counters,   |   exposition       |     via k8s API   |
  |  gauges,     |   format           |                   |
  |  histograms  |                    +-------------------+
  +--------------+

  Pros:                              Cons:
  + Easy to debug (curl /metrics)    - Requires network access to targets
  + Service discovery driven         - Not ideal for short-lived jobs
  + No client-side buffering         - Scrape interval limits resolution
  + Central control of scrape rate   - Firewalls/NAT can be problematic


PUSH MODEL (StatsD / DogStatsD):
  +--------------+                    +-------------------+
  |  Application |  UDP/TCP push      |   StatsD Server   |
  |              |-------------------->                   |
  |  statsd.     |                    |   - Aggregates    |
  |  increment(  |  Fire-and-forget   |     locally       |
  |    'orders', |  (no response)     |   - Flushes every |
  |    tags={})  |                    |     10 seconds    |
  |              |                    |   - Forwards to   |
  +--------------+                    |     storage       |
                                      +-------------------+

  Pros:                              Cons:
  + Works behind firewalls/NAT       - Client must buffer/batch
  + Good for short-lived processes   - Potential data loss (UDP)
  + Low latency emission             - Harder to debug
  + No /metrics endpoint needed      - Client-side complexity


HYBRID (OpenTelemetry - recommended):
  Application --(OTLP push)--> OTel Collector --> Multiple backends
                                    |
                                    +--> Prometheus (remote write)
                                    +--> Datadog
                                    +--> ClickHouse
```

### 7.2 Time-Series Data Model

```
A metric data point:
  +-------------------------------------------------+
  |  Metric Name:  http_request_duration_seconds     |
  |  Labels/Tags:  {method="POST", path="/api/orders"|
  |                 service="order-svc", env="prod"}  |
  |  Timestamp:    2026-03-01T12:00:15.000Z          |
  |  Value:        0.247 (seconds)                    |
  |  Type:         histogram                          |
  +-------------------------------------------------+

Cardinality explosion warning:
  Labels with high cardinality DESTROY performance:
    BAD:   {user_id="12345", request_id="abc-def"}    -- millions of series
    GOOD:  {method="POST", status="200", env="prod"}  -- bounded combinations

  Cardinality budget:
    50M active time series = safe for a large cluster
    500M active time series = requires sharding and careful planning
    5B active time series = almost certainly a cardinality bug
```

### 7.3 Aggregation and Downsampling

```
  Raw data (15-second resolution):
  --------------------------------------------------
  12:00:00  12:00:15  12:00:30  12:00:45  12:01:00
    45.2      47.8      92.1      88.3      52.0
  --------------------------------------------------
                        |
                        v  1-minute rollup
  --------------------------------------------------
  12:00:00                                12:01:00
    min=45.2  max=92.1  avg=68.35  count=4  sum=273.4
  --------------------------------------------------
                        |
                        v  1-hour rollup
  --------------------------------------------------
  12:00:00                                 13:00:00
    min=12.1  max=98.7  avg=55.2  count=240  p99=95.3
  --------------------------------------------------

  Storage savings:
    Raw 15s:     5,760 points/day/series * 16B = 92 KB/day
    1-min:       1,440 points/day/series * 40B = 56 KB/day
    1-hour:         24 points/day/series * 40B = 960 B/day

  Retention policy:
    Raw 15s data:     7 days   (operational debugging)
    1-minute rollup:  90 days  (recent trends)
    1-hour rollup:    2 years  (long-term capacity planning)
```

### 7.4 PromQL Examples for Common Queries

```promql
# Request rate (requests per second) over last 5 minutes
rate(http_requests_total{service="api-gateway"}[5m])

# Error rate percentage
sum(rate(http_requests_total{status=~"5.."}[5m]))
/
sum(rate(http_requests_total[5m]))
* 100

# P99 latency from histogram
histogram_quantile(0.99,
  sum(rate(http_request_duration_seconds_bucket{service="order-svc"}[5m]))
  by (le)
)

# CPU usage per pod
100 - (avg by (pod) (
  rate(container_cpu_usage_seconds_total{namespace="production"}[5m])
) * 100)

# Memory usage percentage
container_memory_working_set_bytes{namespace="production"}
/
container_spec_memory_limit_bytes{namespace="production"}
* 100

# Disk space prediction (linear extrapolation)
predict_linear(node_filesystem_avail_bytes{mountpoint="/"}[6h], 24*3600)
```

---

## 8. Elasticsearch Deep Dive

### 8.1 Inverted Index

```
  Documents:
    doc_1: "payment processing failed timeout"
    doc_2: "payment gateway error connection refused"
    doc_3: "order processing completed successfully"

  Inverted Index:
  +-----------------+------------------------+
  | Term             | Posting List           |
  +-----------------+------------------------+
  | payment          | [doc_1, doc_2]         |
  | processing       | [doc_1, doc_3]         |
  | failed           | [doc_1]                |
  | timeout          | [doc_1]                |
  | gateway          | [doc_2]                |
  | error            | [doc_2]                |
  | connection       | [doc_2]                |
  | refused          | [doc_2]                |
  | order            | [doc_3]                |
  | completed        | [doc_3]                |
  | successfully     | [doc_3]                |
  +-----------------+------------------------+

  Query: "payment AND timeout"
    -> Intersect posting lists: [doc_1, doc_2] ^ [doc_1] = [doc_1]

  For log search, keyword fields use doc_values (columnar storage)
  instead of inverted index for exact match and aggregations.
```

### 8.2 Sharding Strategy

```
  Index: logs-2026.03.01
  +--------------------------------------------------------------+
  |                                                              |
  |  Shard 0 (P)    Shard 1 (P)    Shard 2 (P)    Shard 3 (P)  |
  |  +----------+   +----------+   +----------+   +----------+  |
  |  | 25% data |   | 25% data |   | 25% data |   | 25% data |  |
  |  | Node A   |   | Node B   |   | Node C   |   | Node D   |  |
  |  +----------+   +----------+   +----------+   +----------+  |
  |  +----------+   +----------+   +----------+   +----------+  |
  |  | Replica  |   | Replica  |   | Replica  |   | Replica  |  |
  |  | Node C   |   | Node D   |   | Node A   |   | Node B   |  |
  |  +----------+   +----------+   +----------+   +----------+  |
  |                                                              |
  +--------------------------------------------------------------+

  Shard sizing guidelines:
    - Target: 20-50 GB per shard
    - Max recommended: 65 GB per shard
    - Min recommended: 10 GB per shard (avoid tiny shards)

  Shards per index:
    Daily log volume per index: 864 TB / day (if single index)
    With per-service indexing: 864 TB / 2000 services = ~432 GB/service/day
    Shards per service index:  432 GB / 40 GB = ~11 shards

  Strategy: Time-based indices with rollover
    logs-payment-service-000001  (rolls over at 50GB or 1 day)
    logs-payment-service-000002
    logs-payment-service-000003
    ...
```

### 8.3 Index Lifecycle Management (ILM)

```
  +----------+      +----------+      +----------+      +----------+
  |   HOT    |----->|  WARM    |----->|  COLD    |----->|  DELETE   |
  |          |      |          |      |          |      |  / FREEZE |
  | NVMe SSD |      | SSD      |      | HDD      |      |  (S3)    |
  | 0-2 days |      | 2-30d    |      | 30-365d  |      | >365d    |
  |          |      |          |      |          |      |          |
  | Write +  |      | Read-    |      | Rare     |      | Complianc|
  | Search   |      | heavy    |      | access   |      | only     |
  +----------+      +----------+      +----------+      +----------+

  Phase transitions and actions:
  +----------+------------------+------------------------------------+
  | Phase    | Trigger          | Actions                            |
  +----------+------------------+------------------------------------+
  | Hot      | On write         | Rollover at 50GB or 1 day          |
  |          |                  | 1 replica, refresh_interval=5s     |
  +----------+------------------+------------------------------------+
  | Warm     | 2 days after     | Force merge to 1 segment           |
  |          | rollover         | Shrink from 6 shards to 1          |
  |          |                  | Enable best_compression            |
  |          |                  | Set read-only, refresh=30s         |
  +----------+------------------+------------------------------------+
  | Cold     | 30 days after    | Freeze index (no memory overhead)  |
  |          | rollover         | Move to cold nodes (HDD)           |
  |          |                  | Searchable snapshot (S3 backed)    |
  |          |                  | 0 replicas                         |
  +----------+------------------+------------------------------------+
  | Frozen   | 365 days         | Fully mounted from S3              |
  |          |                  | No local storage needed            |
  |          |                  | Very slow queries acceptable       |
  +----------+------------------+------------------------------------+
  | Delete   | Per retention    | Delete index entirely              |
  |          | policy (e.g. 7yr)|                                    |
  +----------+------------------+------------------------------------+
```

### 8.4 Hot-Warm-Cold Node Architecture

```
  +--------------------------------------------------------------------+
  |                    Elasticsearch Cluster                             |
  |                                                                     |
  |  Master Nodes (3x, dedicated, no data):                            |
  |  +---------+  +---------+  +---------+                             |
  |  |Master 1 |  |Master 2 |  |Master 3 |  Cluster state, shard      |
  |  | 8 CPU   |  | 8 CPU   |  | 8 CPU   |  allocation, ILM mgmt     |
  |  | 16 GB   |  | 16 GB   |  | 16 GB   |                            |
  |  +---------+  +---------+  +---------+                             |
  |                                                                     |
  |  Hot Nodes (20x):                                                   |
  |  +---------+  +---------+  +---------+  ...                        |
  |  | 32 CPU  |  | 32 CPU  |  | 32 CPU  |     High CPU + RAM         |
  |  | 128 GB  |  | 128 GB  |  | 128 GB  |     NVMe SSD (8 TB)       |
  |  | NVMe    |  | NVMe    |  | NVMe    |     Latest indices         |
  |  +---------+  +---------+  +---------+     Active writes           |
  |                                                                     |
  |  Warm Nodes (30x):                                                  |
  |  +---------+  +---------+  +---------+  ...                        |
  |  | 16 CPU  |  | 16 CPU  |  | 16 CPU  |     Medium CPU + RAM       |
  |  | 64 GB   |  | 64 GB   |  | 64 GB   |     SSD (16 TB)           |
  |  | SSD     |  | SSD     |  | SSD     |     Older indices          |
  |  +---------+  +---------+  +---------+     Read-only               |
  |                                                                     |
  |  Cold/Frozen Nodes (10x):                                           |
  |  +---------+  +---------+  +---------+  ...                        |
  |  | 8 CPU   |  | 8 CPU   |  | 8 CPU   |     Low CPU + RAM          |
  |  | 32 GB   |  | 32 GB   |  | 32 GB   |     HDD (50 TB) + S3      |
  |  | HDD+S3  |  | HDD+S3  |  | HDD+S3  |     Searchable snapshots  |
  |  +---------+  +---------+  +---------+     Rare queries            |
  |                                                                     |
  |  Coordinating Nodes (5x, no data):                                 |
  |  +---------+  +---------+  +---------+  ...                        |
  |  | 16 CPU  |  | 16 CPU  |  | 16 CPU  |     Scatter-gather         |
  |  | 64 GB   |  | 64 GB   |  | 64 GB   |     Query routing          |
  |  | No disk |  | No disk |  | No disk |     Result merge            |
  |  +---------+  +---------+  +---------+                             |
  +--------------------------------------------------------------------+
```

### 8.5 Search Optimization Techniques

```
  1. Index-per-day strategy:
     Query "last 1 hour" -> only searches 1 index (not all history)

  2. Routing by service:
     _routing = service_name -> all logs for a service on same shard
     Single-shard queries instead of scatter-gather across all shards

  3. Keyword vs Text fields:
     - severity: keyword (exact match, no analysis)
     - body:     text (full-text search with analyzer)
     - host:     keyword (exact match filtering)

  4. Filter context vs Query context:
     - Filters: cached, no scoring (severity:ERROR, service:payment)
     - Queries: scored, not cached (body:"timeout" with relevance)
     - Always put exact matches in filter context

  5. Date range prefiltering:
     Elasticsearch checks index names before opening shards.
     logs-2026.03.01 can be skipped entirely if query is for 2026.02.28.

  6. Avoid expensive queries:
     BAD:  wildcard leading ("*timeout*")  -> scans entire index
     GOOD: prefix ("timeout*")            -> uses index efficiently
     GOOD: exact match (severity:ERROR)   -> single term lookup

  7. Scroll / Search After for pagination:
     BAD:  from=10000, size=10 (deep pagination, O(from+size))
     GOOD: search_after=[last_sort_value] (cursor-based, O(size))
```

---

## 9. Alerting System

### 9.1 Alert Rules Engine

```html preview title="1 Alert Rules Engine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Alert Rules Engine</title>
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
    svg { display: block; width: 100%; min-width: 984px; }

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
    <h1>1 Alert Rules Engine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 984 368" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="18-distributed-logging-1-1-title 18-distributed-logging-1-1-desc">
        <title id="18-distributed-logging-1-1-title">1 Alert Rules Engine</title>
        <desc id="18-distributed-logging-1-1-desc">Architecture diagram for 9.1 Alert Rules Engine illustrating relationships across Rule Store 2000 rules/org Partitioned across workers, Evaluator (Every 60s) - Fetch data &amp; eval rules - Compare to thresholds - Update sta</desc>
        <defs>
          <pattern id="18-distributed-logging-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="18-distributed-logging-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="18-distributed-logging-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="18-distributed-logging-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="18-distributed-logging-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#18-distributed-logging-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 280,150 H 300 V 154 H 372" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#18-distributed-logging-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 604,138 H 616 Q 624,138 624,130 V 98 Q 624,90 632,90 H 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 604,162 H 632 Q 640,162 640,170 V 202 Q 640,210 648,210 H 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 280,150 H 300 V 154 H 372"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Rule Store">
          <rect class="dd-mask" x="48" y="108" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="48" y="108" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="56" y="114" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="72" y="123" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="164" y="147" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule Store</text>
          <text class="dd-txt-muted" x="164" y="165" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2000 rules/org · Partitioned across</text>
          <text class="dd-txt-muted" x="164" y="178" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">workers</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Evaluator (Every 60s)">
          <rect class="dd-mask" x="372" y="108" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="108" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="114" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="123" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="488" y="147" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evaluator (Every 60s)</text>
          <text class="dd-txt-muted" x="488" y="165" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Fetch data &amp; eval rules · - Compare</text>
          <text class="dd-txt-muted" x="488" y="178" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to thresholds · - Update state</text>
          <text class="dd-wm-accent" x="596" y="186" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: State Store (Redis + PostgreSQL), Notification Router">
          <rect class="dd-mask" x="720" y="48" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="720" y="48" width="188" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="728" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="746" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="814" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">State Store (Redis +</text>
          <text class="dd-txt-ink" x="814" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL)</text>
          <text class="dd-txt-muted" x="814" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">firing | pending | resolved</text>
          <rect class="dd-mask" x="696" y="168" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="696" y="168" width="232" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="704" y="174" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="720" y="183" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="812" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Router</text>
          <text class="dd-txt-muted" x="812" y="225" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PagerDuty | Slack | Email | Webhook |</text>
          <text class="dd-txt-muted" x="812" y="238" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">OpsGenie | MS Teams</text>
        </g>
        <line class="dd-rule" x1="40" y1="316" x2="944" y2="316" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="332" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="344" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="352" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="344" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="352" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="270" y="344" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="352" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### 9.2 Alert Types

```python
# 1. Threshold Alert
def evaluate_threshold(rule, data_points):
    """Fires when metric crosses a static threshold."""
    window = data_points.last(rule.window)  # e.g., last 5 minutes
    value = aggregate(window, rule.aggregation)  # e.g., avg, sum, count

    if rule.comparison == "above" and value > rule.threshold:
        return AlertResult(status="FIRING", value=value)
    if rule.comparison == "below" and value < rule.threshold:
        return AlertResult(status="FIRING", value=value)
    return AlertResult(status="OK", value=value)


# 2. Anomaly Detection Alert
def evaluate_anomaly(rule, data_points):
    """Fires when metric deviates from learned baseline."""
    current = data_points.last(rule.window)
    baseline = compute_baseline(
        data_points.historical(weeks=4),
        seasonality="weekly"
    )

    current_value = aggregate(current, "avg")
    expected = baseline.expected_value()
    stddev = baseline.standard_deviation()

    deviation = abs(current_value - expected) / stddev

    if deviation > rule.sensitivity:  # e.g., 3 sigma
        return AlertResult(
            status="FIRING",
            value=current_value,
            expected=expected,
            deviation_sigma=deviation
        )
    return AlertResult(status="OK")


# 3. Composite Alert
def evaluate_composite(rule, sub_alerts):
    """Fires when multiple conditions are met simultaneously."""
    # Example: high error rate AND high latency AND low throughput
    conditions_met = sum(
        1 for sub in rule.sub_conditions
        if sub_alerts[sub.alert_id].status == "FIRING"
    )

    if rule.operator == "AND" and conditions_met == len(rule.sub_conditions):
        return AlertResult(status="FIRING")
    if rule.operator == "OR" and conditions_met > 0:
        return AlertResult(status="FIRING")
    return AlertResult(status="OK")


# 4. Log Pattern Alert
def evaluate_log_pattern(rule, log_stream):
    """Fires when log pattern frequency exceeds threshold."""
    matching_logs = log_stream.query(
        query=rule.pattern,
        time_range=rule.window
    )
    count = len(matching_logs)

    if count > rule.threshold:
        return AlertResult(
            status="FIRING",
            value=count,
            sample_logs=matching_logs[:5]
        )
    return AlertResult(status="OK")
```

### 9.3 Escalation Policies

```
  Escalation Policy: "payments-critical"
  +------------------------------------------------------------------+
  |                                                                  |
  |  Step 1 (0 min):     Notify on-call engineer via PagerDuty      |
  |                      + Slack #payments-alerts                    |
  |                      Wait: 5 minutes for acknowledgment          |
  |                                                                  |
  |  Step 2 (5 min):     Notify secondary on-call via PagerDuty     |
  |                      + Phone call to primary                     |
  |                      Wait: 10 minutes for acknowledgment         |
  |                                                                  |
  |  Step 3 (15 min):    Notify Engineering Manager                  |
  |                      + Slack #payments-escalation                |
  |                      Wait: 15 minutes for acknowledgment         |
  |                                                                  |
  |  Step 4 (30 min):    Notify VP of Engineering                    |
  |                      + Incident bridge opened automatically      |
  |                                                                  |
  +------------------------------------------------------------------+

  On-Call Rotation:
  +----------+--------------+--------------+--------------+
  | Week     | Primary      | Secondary    | Manager      |
  +----------+--------------+--------------+--------------+
  | Week 1   | Alice        | Bob          | Carol        |
  | Week 2   | Bob          | Charlie      | Carol        |
  | Week 3   | Charlie      | Alice        | Carol        |
  +----------+--------------+--------------+--------------+
```

### 9.4 Alert Fatigue Prevention

```
  Problem: Too many alerts -> humans ignore them -> real incidents missed

  Strategies:
  +-----------------------+----------------------------------------------+
  | Strategy              | Description                                  |
  +-----------------------+----------------------------------------------+
  | Deduplication         | Group identical alerts (same service +       |
  |                       | same error) into a single notification       |
  +-----------------------+----------------------------------------------+
  | Grouping              | Batch alerts from same root cause            |
  |                       | (e.g., node failure triggers 50 pod alerts)  |
  +-----------------------+----------------------------------------------+
  | Cooldown / Snooze     | After alert fires, suppress re-notification  |
  |                       | for N minutes                                |
  +-----------------------+----------------------------------------------+
  | Auto-resolve          | Automatically resolve when metric recovers   |
  |                       | (within M minutes)                           |
  +-----------------------+----------------------------------------------+
  | Severity tiering      | INFO -> Slack only                           |
  |                       | WARN -> Slack + ticket                       |
  |                       | ERROR -> PagerDuty (business hours)          |
  |                       | CRITICAL -> PagerDuty (24/7) + phone         |
  +-----------------------+----------------------------------------------+
  | Actionable require.   | Every alert MUST have a runbook link.        |
  |                       | If no one knows what to do, delete the rule. |
  +-----------------------+----------------------------------------------+
  | Alert review cadence  | Monthly review: delete alerts with           |
  |                       | >90% auto-resolve rate or <5% action rate    |
  +-----------------------+----------------------------------------------+

  Key metric: Signal-to-noise ratio
    Goal: >80% of pages should require human action
    Reality at most orgs: ~30% are actionable
```

---

## 10. Scaling Strategy

### 10.1 Kafka Partitioning for Log Ingestion

```
  Topic: logs (100 partitions)
  +--------------------------------------------------------------+
  |                                                              |
  |  Partition 0  -->  Consumer Group A (Log Processors)         |
  |  Partition 1  -->  Consumer 1: partitions [0-9]              |
  |  Partition 2  -->  Consumer 2: partitions [10-19]            |
  |  ...          -->  Consumer 3: partitions [20-29]            |
  |  Partition 99 -->  ...                                       |
  |                -->  Consumer 10: partitions [90-99]           |
  |                                                              |
  +--------------------------------------------------------------+

  Partition key strategy:
    Option A: service_name    -> All logs for a service on one partition
                               (good for ordering, risk of hot partitions)

    Option B: hash(host_id)   -> Even distribution across partitions
                               (good for throughput, loses service ordering)

    Option C: hash(org_id)    -> Tenant isolation in multi-tenant systems
                               (good for isolation, hot tenants need splitting)

  RECOMMENDED: hash(service_name + host_id)
    -> Even distribution while keeping locality for a specific instance

  Throughput per partition:
    Target:  1 MB/sec per partition (Kafka default producer batch)
    With 100 partitions: 100 MB/sec = 800 Mbps
    Need 50 GB/sec? -> 50,000 partitions across multiple Kafka clusters
                       (or use Kafka tiered storage for buffer capacity)
```

### 10.2 Elasticsearch Cluster Sizing

```
  Given: 864 TB/day compressed logs, 7-day hot retention

  Hot tier sizing:
    Daily data:          864 TB compressed
    7-day retention:     864 * 7 = 6,048 TB = ~6 PB
    Replica factor:      1 (1 primary + 1 replica) = 12 PB total
    Shard size target:   40 GB
    Number of shards:    12 PB / 40 GB = 300,000 shards
    Shards per node:     max 1,000 (with 64 GB heap)
    Minimum hot nodes:   300,000 / 1,000 = 300 nodes
    Storage per node:    12 PB / 300 = 40 TB per node (use 8x 8TB NVMe)

  REALITY CHECK: This is enormous. At this scale, you likely need:
    1. Per-service Elasticsearch clusters (not one monolith)
    2. Aggressive sampling (keep 10% of DEBUG/INFO, 100% of ERROR)
    3. ClickHouse for bulk storage (5-10x better compression)
    4. Elasticsearch only for recent searchable data

  Practical architecture at this scale:
    Elasticsearch: Last 2 days of hot data (~1.7 PB, 50 nodes)
    ClickHouse:    Last 30 days of all data (compressed)
    S3 + Parquet:  Long-term archive (query with Athena/Trino)
```

### 10.3 Storage Tiering

```
  +-------------------------------------------------------------------+
  |                    Storage Tier Comparison                          |
  |                                                                    |
  |  +---------+----------+------------+--------------+------------+   |
  |  | Tier    | Storage  | Latency    | Cost/TB/mo   | Duration   |   |
  |  +---------+----------+------------+--------------+------------+   |
  |  | Hot     | NVMe SSD | <100ms     | ~$200        | 0-7 days   |   |
  |  | Warm    | SSD      | <500ms     | ~$100        | 7-30 days  |   |
  |  | Cold    | HDD      | <5s        | ~$30         | 30-365 days|   |
  |  | Frozen  | S3       | <30s       | ~$5          | 1-7 years  |   |
  |  | Archive | S3 Glac. | hours      | ~$1          | 7+ years   |   |
  |  +---------+----------+------------+--------------+------------+   |
  |                                                                    |
  |  Cost savings: Moving 1 PB from Hot to Cold saves ~$170K/month    |
  |  Cost savings: Moving 1 PB from Hot to S3 saves ~$195K/month      |
  +-------------------------------------------------------------------+
```

### 10.4 Data Retention Policies

```python
# Retention policy configuration
RETENTION_POLICIES = {
    "logs": {
        "default": {
            "hot": "7d",
            "warm": "30d",
            "cold": "365d",
            "delete": "2555d"   # 7 years
        },
        "by_severity": {
            "DEBUG": {"hot": "1d", "warm": "7d", "delete": "30d"},
            "INFO":  {"hot": "3d", "warm": "14d", "delete": "90d"},
            "WARN":  {"hot": "7d", "warm": "30d", "delete": "365d"},
            "ERROR": {"hot": "14d", "warm": "90d", "delete": "2555d"},
            "FATAL": {"hot": "30d", "warm": "180d", "delete": "2555d"},
        },
        "by_compliance": {
            "pci_dss":  {"min_retention": "365d", "encryption": "required"},
            "hipaa":    {"min_retention": "2190d", "encryption": "required"},
            "gdpr":     {"max_retention": "depends", "pii_redaction": "required"},
            "sox":      {"min_retention": "2555d", "immutable": True},
        }
    },
    "metrics": {
        "raw_15s":  "7d",
        "rollup_1m": "90d",
        "rollup_1h": "730d",   # 2 years
        "rollup_1d": "3650d",  # 10 years
    },
    "traces": {
        "full_resolution": "14d",
        "service_graphs":  "90d",
        "error_traces":    "365d",
    }
}
```

---

## 11. Deployment Architecture

### 11.1 Multi-Region Deployment

```html preview title="1 Multi-Region Deployment"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Multi-Region Deployment</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>1 Multi-Region Deployment</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1212" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="18-distributed-logging-2-2-title 18-distributed-logging-2-2-desc">
        <title id="18-distributed-logging-2-2-title">1 Multi-Region Deployment</title>
        <desc id="18-distributed-logging-2-2-desc">Architecture diagram for 11.1 Multi-Region Deployment illustrating relationships across 50K Servers + Containers, Collection Agents (Vector), Kafka Cluster (Primary, 30 brokers) Topics: logs, metrics, traces, Processing </desc>
        <defs>
          <pattern id="18-distributed-logging-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="18-distributed-logging-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="18-distributed-logging-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="18-distributed-logging-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="18-distributed-logging-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#18-distributed-logging-2-2-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="80" y="48" width="256" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="92" y="52" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="154" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">GLOBAL CONTROL PLANE</text>
        <path class="dd-line-muted" d="M 478,140 V 172 Q 478,180 470,180 H 340 Q 332,180 332,188 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 336,328 V 356 Q 336,364 344,364 H 464 Q 472,364 472,372 V 448" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#18-distributed-logging-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 437,532 V 560 Q 437,568 429,568 H 350 Q 342,568 342,576 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 326,736 V 772 H 322 V 856" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 318,940 V 968 Q 318,976 326,976 H 458 Q 466,976 466,984 V 1044" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 742,140 V 188 Q 742,196 734,196 H 616 Q 608,196 608,204 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 612,328 V 372 Q 612,380 620,380 H 860 Q 868,380 868,388 V 576 Q 868,584 860,584 H 643 Q 635,584 635,592 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 600,736 V 780 Q 600,788 608,788 H 608 Q 616,788 616,796 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,532 V 592 Q 507,600 515,600 H 557 Q 565,600 565,608 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#18-distributed-logging-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 336,328 V 356 Q 336,364 344,364 H 464 Q 472,364 472,372 V 448"/>
        <rect class="dd-mask" x="515" y="560" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="565" y="569" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">KAFKA MIRRORMAK…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 50K Servers + Containers, 50K Servers + Containers, Config Store (etcd/">
          <rect class="dd-mask" x="372" y="76" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="478" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">50K Servers + Containers</text>
          <rect class="dd-mask" x="636" y="76" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="76" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="644" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="658" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="742" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">50K Servers + Containers</text>
          <rect class="dd-mask" x="96" y="76" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="96" y="76" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="104" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="118" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="208" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Config Store (etcd/Consul)</text>
          <text class="dd-txt-ink" x="208" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">| Alert Rules (PostgreSQL…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Collection Agents (Vector), Collection Agents (Vector)">
          <rect class="dd-mask" x="220" y="264" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="220" y="264" width="224" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="228" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="242" y="279" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="332" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collection Agents (Vector)</text>
          <rect class="dd-mask" x="496" y="264" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="264" width="224" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="518" y="279" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="608" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collection Agents (Vector)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Kafka Cluster (Primary, 30 brokers)">
          <rect class="dd-mask" x="360" y="448" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="360" y="448" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="368" y="454" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="386" y="463" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="472" y="486" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Cluster (Primary, 30</text>
          <text class="dd-txt-ink" x="472" y="501" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">brokers)</text>
          <text class="dd-txt-muted" x="472" y="519" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topics: logs, metrics, traces</text>
          <text class="dd-wm-accent" x="576" y="526" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Processing Pipeline (50 workers, K8s), Kafka Cluster (Primary, 30 broke">
          <rect class="dd-mask" x="232" y="668" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="668" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="240" y="674" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="256" y="683" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="334" y="706" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Processing Pipeline (50</text>
          <text class="dd-txt-ink" x="334" y="721" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">workers, K8s)</text>
          <rect class="dd-mask" x="488" y="668" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="668" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="674" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="683" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="600" y="706" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Cluster (Primary, 30</text>
          <text class="dd-txt-ink" x="600" y="721" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">brokers)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Storage, Storage + Processing (mirrors US-EAST-1, EU data…">
          <rect class="dd-mask" x="216" y="856" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="216" y="856" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="224" y="862" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="242" y="871" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="330" y="895" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Storage</text>
          <text class="dd-txt-muted" x="330" y="913" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ES Cluster (50 nodes) | ClickHouse</text>
          <text class="dd-txt-muted" x="330" y="926" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(20 nodes) | S3 (Archive)</text>
          <rect class="dd-mask" x="496" y="864" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="864" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="870" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="879" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="612" y="902" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Storage + Processing</text>
          <text class="dd-txt-ink" x="612" y="917" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(mirrors US-EAST-1, EU data…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Query + UI Layer">
          <rect class="dd-mask" x="368" y="1044" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1044" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="1050" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="1059" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="470" y="1083" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query + UI Layer</text>
          <text class="dd-txt-muted" x="470" y="1101" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Query API (10 pods) | Alerting</text>
          <text class="dd-txt-muted" x="470" y="1114" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Engine | Grafana</text>
        </g>
        <line class="dd-rule" x1="40" y1="1160" x2="920" y2="1160" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1176" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1188" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1196" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1188" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1196" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1188" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1196" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 11.2 Disaster Recovery

```
  Recovery strategies by component:
  +------------------+-------------------+------------------------------+
  | Component        | RPO / RTO         | DR Strategy                  |
  +------------------+-------------------+------------------------------+
  | Kafka            | RPO=0, RTO<5min   | MirrorMaker 2.0 to DR region |
  |                  |                   | Async replication, lag <30s   |
  +------------------+-------------------+------------------------------+
  | Elasticsearch    | RPO<1h, RTO<30min | Snapshot to S3 every hour     |
  |                  |                   | Cross-cluster replication     |
  |                  |                   | for critical indices          |
  +------------------+-------------------+------------------------------+
  | ClickHouse       | RPO<1h, RTO<30min | Replicated tables across AZs |
  |                  |                   | S3 backups for cold data      |
  +------------------+-------------------+------------------------------+
  | Alert Rules      | RPO=0, RTO<5min   | PostgreSQL streaming replica  |
  |                  |                   | GitOps for rule definitions   |
  +------------------+-------------------+------------------------------+
  | Dashboards       | RPO<1h, RTO<15min | Dashboard-as-code (Terraform  |
  |                  |                   | or Grafana provisioning)      |
  +------------------+-------------------+------------------------------+

  Key principle: Losing logs is acceptable for DR.
  Losing alerting capability is NOT acceptable.
  Alerting must failover independently of storage.
```

---

## 12. Cost Optimization

### 12.1 Cost Breakdown at Scale

```
  Monthly cost for 100K-server monitoring platform:

  +------------------------+--------------+------------+------------+
  | Component              | Nodes/Units  | Unit Cost  | Monthly    |
  +------------------------+--------------+------------+------------+
  | Kafka brokers          | 60           | $2,000     | $120,000   |
  | ES Hot nodes (32c/128G)| 50           | $4,000     | $200,000   |
  | ES Warm nodes (16c/64G)| 80           | $2,000     | $160,000   |
  | ES Cold nodes          | 20           | $800       | $16,000    |
  | ClickHouse nodes       | 30           | $2,500     | $75,000    |
  | Processing workers     | 100          | $500       | $50,000    |
  | Collection agents      | 100,000      | $0 (OSS)   | $0*        |
  | S3 storage (archive)   | 10 PB        | $23/TB     | $230,000   |
  | Network transfer       | 5 PB         | $50/TB     | $250,000   |
  | Grafana/Kibana         | 10           | $500       | $5,000     |
  +------------------------+--------------+------------+------------+
  | TOTAL (self-hosted)    |              |            | ~$1.1M/mo  |
  +------------------------+--------------+------------+------------+
  | Datadog equivalent     | 100K hosts   | $23/host   | ~$2.3M/mo  |
  | (infrastructure only)  |              | + ingest.  | + ingest.  |
  +------------------------+--------------+------------+------------+

  * Agent CPU/memory overhead is included in server compute costs
```

### 12.2 Cost Optimization Strategies

```
  +-----------------------------+----------+-----------------------------+
  | Strategy                    | Savings  | Trade-off                   |
  +-----------------------------+----------+-----------------------------+
  | Aggressive sampling         | 50-80%   | May miss rare events        |
  | (keep 10% of DEBUG/INFO)    |          | Harder to debug edge cases  |
  +-----------------------------+----------+-----------------------------+
  | Log exclusion rules         | 10-30%   | Must maintain exclusion list|
  | (drop health checks, etc.)  |          | Risk of filtering too much  |
  +-----------------------------+----------+-----------------------------+
  | Compression (zstd)          | 60-80%   | CPU overhead for compress/  |
  |                             |          | decompress                  |
  +-----------------------------+----------+-----------------------------+
  | Metrics pre-aggregation     | 70-90%   | Lose per-instance detail    |
  | (aggregate before ingest)   |          | for old data                |
  +-----------------------------+----------+-----------------------------+
  | Short hot retention         | 40-60%   | Slow queries for older data |
  | (2 days hot vs 7 days)      |          |                             |
  +-----------------------------+----------+-----------------------------+
  | Reserved instances / spot   | 30-60%   | Commitment or interruption  |
  | (for processing workers)    |          | risk                        |
  +-----------------------------+----------+-----------------------------+
  | Tiered storage (S3 frozen)  | 90%+     | Very slow queries (seconds) |
  |                             |          | for archived data           |
  +-----------------------------+----------+-----------------------------+
```

### 12.3 Sampling vs Full Ingestion Decision Framework

```
  When to use FULL INGESTION (100%):
    - Error and Fatal severity logs (always keep)
    - Security/audit logs (compliance requirement)
    - Payment transaction logs (debugging financial issues)
    - Alert-critical metrics (SLO tracking)
    - Traces for error paths

  When to use SAMPLING:
    - DEBUG/TRACE level logs -> 1-5% sample
    - Health check logs -> exclude entirely
    - High-volume INFO logs -> 10-20% sample
    - Normal (non-error) traces -> 10% head sample
    - Per-request metrics -> pre-aggregate to per-minute

  When to use DYNAMIC SAMPLING:
    - During traffic spikes -> auto-reduce to stay within budget
    - New deployments -> temporarily increase to 100% then taper
    - After incidents -> increase for post-mortem window

  Cost impact example:
    Full ingestion:     $1.1M/month
    With sampling:      $350K/month (68% reduction)
    Key insight: 80% of logs are DEBUG/INFO that rarely get searched
```

---

## 13. Comparison: Build vs Buy

### 13.1 Platform Comparison

```
+------------------+--------------+--------------+--------------+--------------+
| Feature          | ELK Stack    | Datadog      | Grafana      | Splunk       |
|                  | (self-hosted)| (SaaS)       | Cloud (SaaS) | (SaaS/On-p.) |
+------------------+--------------+--------------+--------------+--------------+
| Logs             | Elasticsearch| Native       | Loki         | Native       |
|                  | + Kibana     |              | + Grafana    |              |
+------------------+--------------+--------------+--------------+--------------+
| Metrics          | Need to add  | Native       | Mimir        | Add-on       |
|                  | (Prometheus) |              | (Prometheus) | (ITSI)       |
+------------------+--------------+--------------+--------------+--------------+
| Traces           | Need to add  | Native (APM) | Tempo        | Add-on       |
|                  | (Jaeger)     |              |              |              |
+------------------+--------------+--------------+--------------+--------------+
| Alerting         | ElastAlert / | Native       | Grafana      | Native       |
|                  | Kibana alerts| (monitors)   | Alerting     |              |
+------------------+--------------+--------------+--------------+--------------+
| APM              | Elastic APM  | Native       | Tempo + Pyro | Splunk APM   |
+------------------+--------------+--------------+--------------+--------------+
| Ops burden       | Very High    | None         | Low-Medium   | Medium       |
+------------------+--------------+--------------+--------------+--------------+
| Cost at 100K     | ~$1.1M/mo    | ~$2.5M/mo    | ~$800K/mo    | ~$3M/mo      |
| hosts            | (infra only) | (all-in)     | (all-in)     | (all-in)     |
+------------------+--------------+--------------+--------------+--------------+
| Team required    | 5-10 SREs    | 0-1 SREs     | 2-3 SREs     | 2-3 SREs     |
+------------------+--------------+--------------+--------------+--------------+
| Search perf      | Excellent    | Excellent    | Good (Loki   | Excellent    |
|                  | (inverted    |              | uses label   |              |
|                  |  index)      |              | index, not   |              |
|                  |              |              | full-text)   |              |
+------------------+--------------+--------------+--------------+--------------+
| Data ownership   | Full         | Vendor-owned | Full (LGTM   | Vendor-owned |
|                  |              |              | stack is OSS)|              |
+------------------+--------------+--------------+--------------+--------------+
| Vendor lock-in   | None         | High         | Low          | High         |
+------------------+--------------+--------------+--------------+--------------+
| Best for         | Large teams  | All sizes,   | Cost-aware   | Enterprise   |
|                  | wanting full | especially   | teams with   | with deep    |
|                  | control      | mid-size     | k8s-native   | pockets      |
|                  |              | startups     | infra        |              |
+------------------+--------------+--------------+--------------+--------------+
```

### 13.2 Build vs Buy Decision Framework

```
  BUILD (Self-hosted ELK/LGTM stack) when:
    + You have 5+ SREs who can manage the platform
    + Data sovereignty/compliance requires on-prem or specific cloud
    + Log volume exceeds SaaS cost thresholds (usually >50TB/day)
    + You need deep customization of the pipeline
    + Organization is already running Kubernetes at scale

  BUY (Datadog/Splunk/New Relic) when:
    + Engineering team is small (<50 engineers)
    + Time-to-value matters more than cost
    + Log volume is under 10TB/day
    + You want integrated APM + logs + metrics + RUM out of box
    + On-call team is not specialized in observability infra

  HYBRID (most common at scale):
    + Metrics: Self-hosted Prometheus/Mimir (high volume, low cost)
    + Traces: SaaS or Tempo (moderate volume)
    + Logs: Self-hosted for high-volume services, SaaS for the rest
    + Alerting: Centralized SaaS (PagerDuty/OpsGenie)
    + Dashboards: Grafana (works with any backend)
```

---

## 14. Common Interview Follow-ups

### 14.1 How to Handle Log Spikes

```
  Scenario: A bad deployment causes 100x normal log volume
  (100M/sec -> 10B/sec) for one service

  Immediate response (automated):
  +----------------------------------------------------------------------+
  |                                                                      |
  |  1. Detection (within 30 seconds):                                   |
  |     - Kafka consumer lag alert fires                                 |
  |     - Log ingestion rate metric spikes                               |
  |     - Adaptive sampling kicks in automatically                       |
  |                                                                      |
  |  2. Dynamic sampling (within 1 minute):                              |
  |     - Identify the spiking service from metadata                     |
  |     - Reduce sampling for that service: 100% -> 1%                   |
  |     - Keep 100% of ERROR/FATAL regardless                           |
  |     - Other services unaffected                                      |
  |                                                                      |
  |  3. Backpressure (within 2 minutes):                                 |
  |     - Kafka buffers absorb the burst (24h retention)                 |
  |     - Agent-side disk buffering if Kafka is full                     |
  |     - Circuit breaker drops lowest priority logs                     |
  |                                                                      |
  |  4. Recovery (within 5 minutes):                                     |
  |     - Bad deployment is rolled back (or fixed)                       |
  |     - Log volume returns to normal                                   |
  |     - Kafka consumer lag drains                                      |
  |     - Sampling rates restored to normal                              |
  |                                                                      |
  +----------------------------------------------------------------------+

  Design considerations:
  - NEVER let a log spike take down the monitoring system
  - Monitoring of monitoring (meta-monitoring) is critical
  - Rate limiting per tenant/service at the ingestion gateway
  - Separate Kafka topics for high-priority (ERROR) vs low-priority (DEBUG)
```

### 14.2 Debugging a Production Issue Using Logs/Traces/Metrics

```
  Scenario: Users report "orders are failing" at 14:00 UTC

  Step-by-step investigation:
  +----------------------------------------------------------------------+
  |                                                                      |
  |  1. CHECK METRICS (30 seconds) - "How bad is it?"                   |
  |     Dashboard: order-service SLOs                                    |
  |     -> Error rate: 23% (normally 0.1%)                               |
  |     -> P99 latency: 12s (normally 200ms)                             |
  |     -> Throughput: 500 req/s (normally 2000 req/s)                   |
  |     -> Started at: 13:47 UTC                                         |
  |                                                                      |
  |  2. CHECK LOGS (1 minute) - "What errors?"                          |
  |     Query: severity:ERROR AND service:order-service                  |
  |            AND timestamp:[13:45 TO 14:00]                            |
  |     -> Top error: "connection refused: payment-service:8080"         |
  |     -> 4,500 occurrences in 15 minutes                               |
  |     -> Correlation: all from payment-service dependency              |
  |                                                                      |
  |  3. PIVOT TO PAYMENT SERVICE METRICS                                |
  |     -> payment-service pods: 0/5 running (CrashLoopBackOff)         |
  |     -> Last restart: 13:46 UTC                                       |
  |     -> Deployment: v2.4.1 deployed at 13:45 UTC                     |
  |                                                                      |
  |  4. CHECK TRACES (1 minute) - "Which requests are affected?"        |
  |     Query: service:order-service AND status:ERROR                    |
  |     -> Trace waterfall shows: order-service -> payment-service FAIL  |
  |     -> All spans to payment-service have status: UNAVAILABLE         |
  |     -> Retry spans visible (3 retries, all failed)                   |
  |                                                                      |
  |  5. ROOT CAUSE (2 minutes)                                           |
  |     payment-service logs (pre-crash):                                |
  |     -> "FATAL: OOM Killed. Memory usage 4.2GB exceeded 4GB limit"   |
  |     -> v2.4.1 introduced memory leak in connection pool              |
  |                                                                      |
  |  6. RESOLUTION                                                       |
  |     -> Rollback payment-service to v2.4.0                            |
  |     -> Pods recover, error rate drops to normal                      |
  |     -> Total time to resolution: ~5 minutes                          |
  |                                                                      |
  +----------------------------------------------------------------------+

  Key insight: The three pillars work together:
    Metrics -> DETECT (something is wrong)
    Logs    -> DIAGNOSE (what is wrong)
    Traces  -> LOCALIZE (where in the request flow)
```

### 14.3 GDPR Compliance for Logging

```
  GDPR requirements for log data:
  +----------------------------------------------------------------------+
  |                                                                      |
  |  1. PII IDENTIFICATION                                               |
  |     Log fields that may contain PII:                                 |
  |     - message body (may contain emails, names, IPs)                  |
  |     - HTTP request URLs (may contain query params with PII)          |
  |     - User-Agent (fingerprinting)                                    |
  |     - Source IP addresses (EU considers IPs as PII)                  |
  |     - Custom attributes (payment details, addresses)                 |
  |                                                                      |
  |  2. PII REDACTION PIPELINE                                           |
  |     Implemented in the processing layer (before storage):            |
  |                                                                      |
  |     Input:  "User alice@example.com failed login from 10.0.0.1"     |
  |     Output: "User [REDACTED_EMAIL] failed login from [REDACTED_IP]" |
  |                                                                      |
  |     Techniques:                                                      |
  |     - Regex patterns for emails, SSNs, credit cards                  |
  |     - Named entity recognition for names and addresses               |
  |     - IP anonymization (zero last octet: 10.0.0.0)                  |
  |     - Tokenization (replace PII with reversible token for            |
  |       authorized access)                                             |
  |                                                                      |
  |  3. RIGHT TO BE FORGOTTEN                                            |
  |     Challenge: Logs are append-only, deletion is expensive           |
  |     Solutions:                                                       |
  |     a) Pseudonymization: Replace user_id with hash(user_id + salt)  |
  |        -> To "forget": rotate the salt (all hashes become unlinkable)|
  |     b) Crypto-shredding: Encrypt PII fields with per-user key       |
  |        -> To "forget": delete the encryption key                     |
  |     c) Retention limits: Delete all logs after N days automatically  |
  |                                                                      |
  |  4. DATA RESIDENCY                                                   |
  |     - EU user logs must stay in EU regions                           |
  |     - Routing decision at collection agent level                     |
  |     - Separate Kafka clusters per region                             |
  |     - Cross-region queries use federation (not replication)          |
  |                                                                      |
  |  5. AUDIT TRAIL                                                      |
  |     - Log every query made to the logging system                     |
  |     - Who accessed what data, when, and why                          |
  |     - Tamper-proof audit log (append-only, separate storage)         |
  |                                                                      |
  +----------------------------------------------------------------------+
```

### 14.4 Real-Time Anomaly Detection

```
  Approaches to anomaly detection in observability:

  1. STATISTICAL (simple, effective for most cases):
  +----------------------------------------------------------------------+
  |                                                                      |
  |  Moving average + standard deviation:                                |
  |                                                                      |
  |  baseline = exponential_moving_average(metric, window=1h)            |
  |  stddev = rolling_stddev(metric, window=1h)                          |
  |  anomaly = abs(current - baseline) > 3 * stddev                     |
  |                                                                      |
  |  Seasonality-aware (for metrics with daily/weekly patterns):         |
  |  expected = average_of_same_time_last_4_weeks(metric)                |
  |  deviation = (current - expected) / historical_stddev                |
  |  anomaly = abs(deviation) > threshold                                |
  |                                                                      |
  +----------------------------------------------------------------------+

  2. ML-BASED (for complex patterns):
  +----------------------------------------------------------------------+
  |                                                                      |
  |  Isolation Forest:                                                   |
  |  - Unsupervised, good for multivariate anomalies                    |
  |  - Train on normal data, flag outliers                               |
  |  - Works well for infrastructure metrics                             |
  |                                                                      |
  |  LSTM Autoencoders:                                                  |
  |  - Learns temporal patterns in time series                           |
  |  - Reconstruction error indicates anomaly                            |
  |  - Good for complex seasonality                                      |
  |                                                                      |
  |  Log clustering (drain algorithm):                                   |
  |  - Parse log templates automatically                                 |
  |  - Detect new/rare log patterns as anomalies                        |
  |  - "This error message has never appeared before"                    |
  |                                                                      |
  +----------------------------------------------------------------------+

  3. PRACTICAL IMPLEMENTATION:
  +----------------------------------------------------------------------+
  |                                                                      |
  |  For interviews, recommend the hybrid approach:                      |
  |                                                                      |
  |  a) Simple threshold alerts for known failure modes                  |
  |     (error rate > 5%, latency > 2s, disk > 90%)                     |
  |                                                                      |
  |  b) Statistical anomaly detection for drift                          |
  |     (3-sigma deviation from 4-week baseline)                         |
  |                                                                      |
  |  c) ML-based detection for complex multi-signal correlations         |
  |     (only if team has ML expertise)                                  |
  |                                                                      |
  |  Key trade-off: Sensitivity vs false positives                       |
  |  - Too sensitive: alert fatigue, team ignores alerts                 |
  |  - Too conservative: miss real incidents                             |
  |  - Solution: tune per-metric, review monthly                         |
  |                                                                      |
  +----------------------------------------------------------------------+
```

### 14.5 Additional Follow-up Questions

```
Q: How do you handle multi-tenancy?
A: - Tenant ID (org_id) on every log/metric/trace
   - Kafka topics per tenant (or partition key = org_id)
   - Elasticsearch: separate indices per tenant, or index-level RBAC
   - Query-time filtering: always append org_id filter
   - Rate limiting per tenant to prevent noisy neighbor
   - Storage quotas per tenant with overage billing

Q: How do you correlate logs, metrics, and traces?
A: - trace_id links logs to traces (inject trace_id into every log)
   - service + timestamp links metrics to logs (same 5-minute window)
   - Exemplars: metrics carry sample trace_ids for drill-down
   - UI: click a metric spike -> see corresponding traces -> see logs

Q: What happens when Elasticsearch is down?
A: - Kafka buffers all logs (24h retention)
   - Alerting engine queries metrics (separate ClickHouse), not ES
   - ES recovery: consumers replay from Kafka offset
   - No data loss as long as Kafka retention > ES recovery time
   - Meta-monitoring (monitoring the monitoring) uses a separate,
     simpler system (e.g., Prometheus + Alertmanager on separate infra)

Q: How do you handle schema evolution in logs?
A: - Use Elasticsearch "flattened" type for dynamic fields
   - Schema registry for critical fields (severity, service, trace_id)
   - Processing pipeline normalizes old formats to current schema
   - Breaking changes: write to new index, alias points to both
   - Never delete fields; deprecate and stop populating

Q: How do you ensure exactly-once processing?
A: - Kafka consumer offsets + idempotent writes
   - Each log event has an ingestion_id (hash of content + timestamp)
   - Elasticsearch: use ingestion_id as document _id (upsert semantics)
   - ClickHouse: ReplacingMergeTree deduplicates on insert
   - Trade-off: exactly-once is expensive; at-least-once with
     deduplication is more practical at scale

Q: How do you handle log search across multiple data centers?
A: - Option 1: Query federation (fan-out query to each region's ES)
     Pros: Data stays local, GDPR-friendly
     Cons: Slower (cross-region latency), harder to implement
   - Option 2: Replicate all data to central cluster
     Pros: Fast queries, simple implementation
     Cons: Expensive, GDPR issues for EU data
   - Option 3: Hybrid (metadata centralized, raw data stays local)
     Query metadata index first, then fetch raw logs from source region
     Best balance of speed, cost, and compliance
```

---

## Summary: Interview Strategy

When designing a distributed logging and monitoring system in an interview, structure your answer around these key decisions:

```
  1. SCOPE: What signals? (logs, metrics, traces, or all three?)
  2. SCALE: How much data? (back-of-envelope estimation is critical)
  3. INGEST: How to collect? (agents -> queue -> process -> store)
  4. STORE: Where to put it? (hot/warm/cold tiering, TSDB vs search index)
  5. QUERY: How to search? (full-text vs label-based, latency requirements)
  6. ALERT: How to notify? (threshold vs anomaly, escalation, fatigue)
  7. COST: How to afford it? (sampling, compression, tiering, build vs buy)

  Time allocation in a 45-minute interview:
    Requirements + Scale:     8 minutes
    High-level architecture:  7 minutes
    Deep dive (pick 2-3):    20 minutes
    Trade-offs + follow-ups: 10 minutes
```
