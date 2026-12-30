# Design an Analytics Platform (Mixpanel / Amplitude / Google Analytics)

## Table of Contents

1. [Requirements Clarification](#1-requirements-clarification)
2. [API Design](#2-api-design)
3. [Data Model](#3-data-model)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Event Ingestion Pipeline](#5-event-ingestion-pipeline)
6. [Event Schema Design](#6-event-schema-design)
7. [User Identity Resolution](#7-user-identity-resolution)
8. [Funnel Analysis](#8-funnel-analysis)
9. [Cohort Analysis](#9-cohort-analysis)
10. [Retention Analysis](#10-retention-analysis)
11. [Real-Time Dashboards](#11-real-time-dashboards)
12. [Session Reconstruction](#12-session-reconstruction)
13. [OLAP Storage Engine](#13-olap-storage-engine)
14. [Query Engine](#14-query-engine)
15. [A/B Testing Integration](#15-ab-testing-integration)
16. [Data Sampling](#16-data-sampling)
17. [Privacy and Consent](#17-privacy-and-consent)
18. [Client SDK Design](#18-client-sdk-design)
19. [Data Pipeline Stages](#19-data-pipeline-stages)
20. [Scaling Strategy](#20-scaling-strategy)
21. [Trade-offs](#21-trade-offs)
22. [Comparison: Analytics Platforms](#22-comparison-analytics-platforms)
23. [Common Interview Follow-ups](#23-common-interview-follow-ups)

---

## 1. Requirements Clarification

### Functional Requirements

| Category               | Requirements                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Event Tracking**     | Ingest arbitrary user events with custom properties; track page views, clicks, form submissions, purchases; support server-side and client-side events; identify users across devices |
| **User Analytics**     | User profiles with event history; anonymous-to-identified user stitching; cross-device identity resolution; user segmentation by properties and behaviors                             |
| **Funnel Analysis**    | Define multi-step conversion funnels; calculate step-by-step conversion rates; time-windowed funnels (e.g., convert within 7 days); drop-off analysis with user lists                 |
| **Cohort Analysis**    | Retention cohorts by first-seen date; behavioral cohorts by any event; cohort comparison across time periods; exportable cohort user lists                                            |
| **Retention Analysis** | Day-N retention (Day 1, 7, 14, 30); rolling retention; unbounded retention; N-day retention curves with cohort breakdown                                                              |
| **Dashboards**         | Real-time and historical charts; event counts, unique users, conversion rates; custom date ranges; shareable and embeddable dashboards                                                |
| **Segmentation**       | Filter any report by arbitrary user/event properties; AND/OR condition builder; saved segments for reuse                                                                              |
| **A/B Testing**        | Experiment assignment tracking; conversion rate by variant; statistical significance calculation; sample size calculator                                                              |
| **Data Export**        | Raw event export via API; warehouse sync (BigQuery, Snowflake, Redshift); CSV download for cohort lists                                                                               |

### Non-Functional Requirements

| Requirement             | Target                                                      |
| ----------------------- | ----------------------------------------------------------- |
| Event ingestion latency | < 5 seconds end-to-end (SDK send to queryable)              |
| Dashboard query latency | < 3 seconds for 30-day date ranges                          |
| Availability            | 99.9% uptime for ingestion; 99.95% for query                |
| Ingestion throughput    | 2M+ events/second sustained peak                            |
| Data durability         | Zero event loss (at-least-once delivery with deduplication) |
| Hot data retention      | 30 days in fast query tier                                  |
| Scalability             | Linear horizontal scaling; no single points of failure      |
| Multi-tenancy           | Strict data isolation per project/organization              |
| Security                | TLS in transit; AES-256 at rest; RBAC; SOC 2 Type II        |

### Scale Estimates

```
Daily active users (DAU):       100M unique users
Events per user per day:        1,000 events/user/day (avg)
Total events per day:           100M * 1,000 = 100B events/day

Events per second (peak 2x avg):
  Average:                      100B / 86,400 = ~1.16M events/sec
  Peak (2x):                    ~2.3M events/sec  (target: 2M+ sustained)

Event payload size:
  Average event JSON:           500 bytes (uncompressed)
  With Snappy compression:      ~200 bytes
  Ingestion bandwidth:          2M * 200 B = 400 MB/sec compressed

Daily storage:
  Raw events:                   100B * 500 B = 50 TB/day (uncompressed)
  Columnar + compressed (10:1): ~5 TB/day in ClickHouse/Druid
  30-day hot tier:              5 TB * 30 = 150 TB
  1-year cold tier:             5 TB * 365 = ~1.8 PB

Kafka throughput:
  Partitions needed:            2M events/sec / 50K events/partition = 40 partitions
  Replication factor:           3  (across AZs)
  Kafka cluster:                20 brokers * 2 NVMe SSDs @ ~500 MB/s sequential write each

Pre-computed aggregations:
  Event types per project:      ~500 unique events
  Properties per event:         ~20 dimensions
  Daily aggregation rows:       500 * 20 * 1,440 minutes = 14.4M rows/day/project
  For 10K projects:             ~144B aggregation rows/day

Query load:
  Concurrent dashboard users:   50K
  Queries per hour:             10K complex queries/hour
  p99 query target:             < 3 seconds for 30-day range
```

### Back-of-Envelope Summary

```
+--------------------------------+-----------------------+-------------------+
| Metric                         | Value                 | Notes             |
+--------------------------------+-----------------------+-------------------+
| Events per day                 | 100 Billion           | 100M users        |
| Peak ingestion rate            | 2M+ events/sec        | 2x daily avg      |
| Ingestion bandwidth            | ~400 MB/sec           | compressed        |
| Raw storage per day            | 50 TB                 | uncompressed      |
| Columnar storage per day       | 5 TB                  | 10:1 compression  |
| 30-day hot storage             | 150 TB                | ClickHouse/Druid  |
| Query throughput               | 10K queries/hour      | p99 < 3 seconds   |
| Unique users                   | 100M                  | identity graph    |
+--------------------------------+-----------------------+-------------------+
```

---

## 2. API Design

### 2.1 Event Ingestion API

```
POST /api/v1/track
Content-Type: application/json
Authorization: Bearer <project-api-key>

Request Body (batch):
{
  "batch": [
    {
      "event": "Purchase Completed",
      "distinct_id": "user_abc123",
      "anonymous_id": "anon_xyz789",
      "session_id": "sess_001",
      "timestamp": "2026-03-01T12:00:00.123Z",
      "properties": {
        "product_id": "prod_456",
        "price": 49.99,
        "currency": "USD",
        "category": "Electronics",
        "referrer": "google",
        "utm_campaign": "spring_sale"
      },
      "context": {
        "device": {
          "type": "mobile",
          "os": "iOS",
          "os_version": "17.2",
          "model": "iPhone 15"
        },
        "app": {
          "version": "3.4.1",
          "build": "341"
        },
        "network": {
          "wifi": true,
          "carrier": "AT&T"
        },
        "screen": {
          "width": 390,
          "height": 844,
          "density": 3.0
        },
        "locale": "en-US",
        "timezone": "America/New_York",
        "ip": "203.0.113.45",
        "library": {
          "name": "analytics-ios",
          "version": "4.2.0"
        }
      },
      "insert_id": "evt_dedup_key_unique_abc123"
    }
  ],
  "sent_at": "2026-03-01T12:00:01.000Z"
}

Response: 200 OK
{
  "status": "success",
  "accepted": 1,
  "rejected": 0
}
```

### 2.2 User Identification API

```
POST /api/v1/identify
Authorization: Bearer <project-api-key>

Request Body:
{
  "distinct_id": "user_abc123",
  "anonymous_id": "anon_xyz789",
  "timestamp": "2026-03-01T12:00:00Z",
  "traits": {
    "email": "alice@example.com",
    "name": "Alice Johnson",
    "plan": "pro",
    "company": "Acme Corp",
    "created_at": "2024-01-15T08:00:00Z",
    "age": 30,
    "country": "US"
  }
}

Response: 200 OK
{
  "status": "success",
  "merged_profile_id": "user_abc123"
}
```

### 2.3 Funnel Query API

```
POST /api/v1/query/funnels
Authorization: Bearer <project-api-key>

Request Body:
{
  "steps": [
    { "event": "Page Viewed", "filters": [{ "property": "page_name", "op": "equals", "value": "Pricing" }] },
    { "event": "Sign Up Clicked" },
    { "event": "Account Created" },
    { "event": "Purchase Completed" }
  ],
  "conversion_window": { "value": 7, "unit": "days" },
  "time_range": { "from": "2026-02-01T00:00:00Z", "to": "2026-03-01T00:00:00Z" },
  "group_by": "country",
  "filters": [
    { "property": "plan", "op": "equals", "value": "pro" }
  ]
}

Response: 200 OK
{
  "steps": [
    { "name": "Page Viewed",       "count": 1000000, "conversion_from_prev": null,   "conversion_from_first": 1.0  },
    { "name": "Sign Up Clicked",   "count": 350000,  "conversion_from_prev": 0.35,   "conversion_from_first": 0.35 },
    { "name": "Account Created",   "count": 280000,  "conversion_from_prev": 0.80,   "conversion_from_first": 0.28 },
    { "name": "Purchase Completed","count": 42000,   "conversion_from_prev": 0.15,   "conversion_from_first": 0.042}
  ],
  "median_time_between_steps": [null, "PT2H30M", "PT0H15M", "P2DT4H"],
  "query_time_ms": 1240
}
```

### 2.4 Retention Query API

```
POST /api/v1/query/retention
Authorization: Bearer <project-api-key>

Request Body:
{
  "cohort_event": "Account Created",
  "retention_event": "Session Started",
  "retention_type": "day_n",
  "time_range": { "from": "2026-01-01T00:00:00Z", "to": "2026-03-01T00:00:00Z" },
  "intervals": [0, 1, 7, 14, 30, 60, 90]
}

Response: 200 OK
{
  "cohorts": [
    {
      "cohort_date": "2026-01-01",
      "cohort_size": 12500,
      "retention": {
        "day_0":  1.000,
        "day_1":  0.420,
        "day_7":  0.230,
        "day_14": 0.180,
        "day_30": 0.120,
        "day_60": 0.085,
        "day_90": 0.062
      }
    }
  ],
  "query_time_ms": 890
}
```

### 2.5 Segment Export API

```
POST /api/v1/segments/export
Authorization: Bearer <project-api-key>

Request Body:
{
  "segment": {
    "conditions": [
      { "type": "event", "event": "Purchase Completed", "op": "at_least", "value": 2,
        "time_range": { "from": "2026-02-01T00:00:00Z", "to": "2026-03-01T00:00:00Z" } },
      { "type": "user_property", "property": "country", "op": "equals", "value": "US" }
    ],
    "operator": "AND"
  },
  "output": {
    "fields": ["distinct_id", "email", "created_at"],
    "format": "csv"
  }
}

Response: 202 Accepted
{
  "export_id": "exp_abc123",
  "status": "processing",
  "estimated_rows": 45000,
  "download_url": null
}
```

---

## 3. Data Model

### 3.1 Raw Events Table (ClickHouse)

```sql
CREATE TABLE events (
    -- Identity
    project_id       UInt32,
    distinct_id      String,          -- identified user ID
    anonymous_id     String,          -- pre-identification ID
    device_id        String,          -- stable device identifier
    session_id       String,

    -- Event core
    event_name       String,
    insert_id        String,          -- client-provided dedup key
    event_time       DateTime64(3),   -- millisecond precision
    received_time    DateTime64(3),   -- server ingestion time
    processed_time   DateTime64(3),

    -- Properties (nested/dynamic)
    properties       Map(String, String),   -- string-encoded values
    properties_json  String,               -- raw JSON blob

    -- Context
    ip               String,
    country          LowCardinality(String),
    region           String,
    city             String,
    device_type      LowCardinality(String),
    os               LowCardinality(String),
    os_version       String,
    browser          LowCardinality(String),
    browser_version  String,
    app_version      String,
    sdk_name         LowCardinality(String),
    sdk_version      String,

    -- UTM / Attribution
    utm_source       String,
    utm_medium       String,
    utm_campaign     String,
    utm_content      String,
    utm_term         String,
    referrer         String,

    -- Experiment
    experiment_id    String,
    variant_id       String,

    -- Partitioning
    date             Date MATERIALIZED toDate(event_time)
)
ENGINE = MergeTree()
PARTITION BY (project_id, date)
ORDER BY (project_id, event_name, distinct_id, event_time)
SETTINGS index_granularity = 8192;
```

### 3.2 User Profiles Table

```sql
CREATE TABLE user_profiles (
    project_id       UInt32,
    distinct_id      String,
    anonymous_ids    Array(String),    -- all linked anon IDs
    device_ids       Array(String),    -- all linked device IDs
    traits           Map(String, String),
    created_at       DateTime64(3),
    updated_at       DateTime64(3),
    first_seen_at    DateTime64(3),
    last_seen_at     DateTime64(3),
    first_event      String,
    total_events     UInt64,
    is_identified    UInt8             -- 0=anonymous, 1=identified
)
ENGINE = ReplacingMergeTree(updated_at)
ORDER BY (project_id, distinct_id);
```

### 3.3 Pre-Aggregated Counts Table

```sql
CREATE TABLE event_counts_minutely (
    project_id    UInt32,
    event_name    String,
    minute_bucket DateTime,           -- truncated to minute
    count         UInt64,
    unique_users  AggregateFunction(uniqHLL12, String)  -- HyperLogLog
)
ENGINE = AggregatingMergeTree()
PARTITION BY toYYYYMM(minute_bucket)
ORDER BY (project_id, event_name, minute_bucket);
```

### 3.4 Identity Graph (Redis / Key-Value)

```
Schema:
  anon:{project_id}:{anonymous_id}    -> distinct_id     (string)
  device:{project_id}:{device_id}     -> distinct_id     (string)
  user:{project_id}:{distinct_id}     -> {
      anonymous_ids: [anon_1, anon_2],
      device_ids:    [dev_1, dev_2],
      merged_into:   null | distinct_id   (for merged users)
  }

Identity resolution lookup:
  1. Client sends anonymous_id="anon_xyz", distinct_id="user_abc"
  2. GET anon:{pid}:anon_xyz  -> "user_abc" (already linked, no-op)
     OR
  2. SET anon:{pid}:anon_xyz -> "user_abc"  (new link)
  3. SADD user:{pid}:user_abc:anon_ids "anon_xyz"
```

### 3.5 Experiment Assignment Table

```sql
CREATE TABLE experiment_assignments (
    project_id      UInt32,
    experiment_id   String,
    variant_id      String,
    distinct_id     String,
    assigned_at     DateTime64(3),
    first_event_at  DateTime64(3),
    converted       UInt8,
    converted_at    DateTime64(3)
)
ENGINE = ReplacingMergeTree(assigned_at)
ORDER BY (project_id, experiment_id, distinct_id);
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
      <svg viewBox="0 0 960 1628" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="32-analytics-platform-0-0-title 32-analytics-platform-0-0-desc">
        <title id="32-analytics-platform-0-0-title">High-Level Architecture</title>
        <desc id="32-analytics-platform-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Web Browser (JS SDK), Mobile App (iOS/Android), Server-Side (HTTP API), Load Balancer (L7) (AWS ALB / Nginx / Envoy) and 14 related co</desc>
        <defs>
          <pattern id="32-analytics-platform-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="32-analytics-platform-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="32-analytics-platform-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="32-analytics-platform-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="32-analytics-platform-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#32-analytics-platform-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 234,112 V 124 Q 234,132 242,132 H 431 Q 439,132 439,140 V 208" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#32-analytics-platform-0-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 470,112 V 143 Q 470,148 475,148 H 475 Q 480,148 480,153 V 208" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 714,112 V 156 Q 714,164 706,164 H 529 Q 521,164 521,172 V 208" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 443,276 V 288 Q 443,296 435,296 H 216 Q 208,296 208,304 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,276 V 308 Q 484,312 480,312 H 480 Q 476,312 476,316 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 525,276 V 320 Q 525,328 533,328 H 744 Q 752,328 752,336 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 212,436 V 448 Q 212,456 220,456 H 424 Q 432,456 432,464 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,436 V 469 Q 488,472 485,472 H 485 Q 482,472 482,475 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 756,436 V 480 Q 756,488 748,488 H 540 Q 532,488 532,496 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 449,616 V 628 Q 449,636 441,636 H 352 Q 344,636 344,644 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,616 V 644 Q 515,652 523,652 H 600 Q 608,652 608,660 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 612,796 V 809 Q 612,816 605,816 H 605 Q 598,816 598,823 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 348,796 V 824 Q 348,832 356,832 H 358 Q 366,832 366,840 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 324,944 V 956 Q 324,964 316,964 H 212 Q 204,964 204,972 V 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 370,944 V 972 Q 370,980 378,980 H 484 Q 492,980 492,988 V 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 416,944 V 988 Q 416,996 424,996 H 486 a 6,6 0 0,1 12,0 H 740 Q 748,996 748,1004 V 1048" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 216,1124 V 1136 Q 216,1144 224,1144 H 438 Q 446,1144 446,1152 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 473,1124 V 1152 Q 473,1160 481,1160 H 510 Q 518,1160 518,1168 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 482,1288 V 1308 H 480 V 1352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,1416 V 1436 H 482 V 1480" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 234,112 V 124 Q 234,132 242,132 H 431 Q 439,132 439,140 V 208"/>
        <rect class="dd-mask" x="288" y="139" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="336" y="148" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / TLS 1.3</text>
        <rect class="dd-mask" x="488" y="172" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="536" y="181" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / TLS 1.3</text>
        <rect class="dd-mask" x="570" y="145" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="618" y="154" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / TLS 1.3</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web Browser (JS SDK), Mobile App (iOS/Android), Server-Side (HTTP API)">
          <rect class="dd-mask" x="144" y="48" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="144" y="48" width="180" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="152" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="168" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="234" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web Browser (JS SDK)</text>
          <rect class="dd-mask" x="364" y="48" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="48" width="212" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="388" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="470" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile App (iOS/Android)</text>
          <rect class="dd-mask" x="616" y="48" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="48" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="714" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Server-Side (HTTP API)</text>
          <rect class="dd-mask" x="392" y="208" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="208" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="214" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="223" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="245" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer (L7)</text>
          <text class="dd-txt-muted" x="480" y="263" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(AWS ALB / Nginx / Envoy)</text>
          <text class="dd-wm-accent" x="560" y="270" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Collector Pod 1 (Stateless), Collector Pod 2 (Stateless), Collector Pod">
          <rect class="dd-mask" x="92" y="372" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="92" y="372" width="232" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="100" y="378" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="118" y="387" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="208" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collector Pod 1 (Stateless)</text>
          <rect class="dd-mask" x="364" y="372" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="372" width="232" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="378" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="387" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collector Pod 2 (Stateless)</text>
          <rect class="dd-mask" x="636" y="372" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="636" y="372" width="232" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="644" y="378" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="662" y="387" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="752" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collector Pod 3 (Stateless)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Apache Kafka (raw-events topic)">
          <rect class="dd-mask" x="376" y="532" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="532" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="538" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="547" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="482" y="570" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apache Kafka (raw-events</text>
          <text class="dd-txt-ink" x="482" y="585" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">topic)</text>
          <text class="dd-txt-muted" x="482" y="603" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">40+ partitions, 3x replication</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Stream Processor (Flink / Spark), Stream Processor (Identity Join)">
          <rect class="dd-mask" x="236" y="696" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="236" y="696" width="216" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="244" y="702" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="262" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="344" y="735" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stream Processor (Flink /</text>
          <text class="dd-txt-ink" x="344" y="750" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Spark)</text>
          <text class="dd-txt-muted" x="344" y="768" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sessionize, Deduplicate, Enrich,</text>
          <text class="dd-txt-muted" x="344" y="781" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Schema valid.</text>
          <rect class="dd-mask" x="492" y="696" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="492" y="696" width="232" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="500" y="702" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="518" y="711" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="608" y="735" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stream Processor (Identity</text>
          <text class="dd-txt-ink" x="608" y="750" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Join)</text>
          <text class="dd-txt-muted" x="608" y="768" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Anon-&gt;User map, Cross-device, Merge</text>
          <text class="dd-txt-muted" x="608" y="781" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">profiles</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Identity Graph (Redis Cluster), Kafka (enriched-events topic), ClickHou">
          <rect class="dd-mask" x="504" y="876" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="504" y="876" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="512" y="882" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="530" y="891" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="598" y="914" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Identity Graph (Redis</text>
          <text class="dd-txt-ink" x="598" y="929" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cluster)</text>
          <rect class="dd-mask" x="268" y="876" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="876" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="276" y="882" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="294" y="891" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="366" y="914" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka (enriched-events</text>
          <text class="dd-txt-ink" x="366" y="929" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">topic)</text>
          <rect class="dd-mask" x="92" y="1040" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="92" y="1040" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="100" y="1046" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="116" y="1055" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="208" y="1078" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ClickHouse Cluster (Hot: 30</text>
          <text class="dd-txt-ink" x="208" y="1093" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">days)</text>
          <text class="dd-txt-muted" x="208" y="1111" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Raw events, Materialized views, OLAP</text>
          <rect class="dd-mask" x="364" y="1040" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="1040" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="1046" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="1055" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="1078" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Real-Time Aggregator (Druid</text>
          <text class="dd-txt-ink" x="480" y="1093" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ Redis)</text>
          <text class="dd-txt-muted" x="480" y="1111" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Minute-level counters, Live charts</text>
          <rect class="dd-mask" x="636" y="1048" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="636" y="1048" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="644" y="1054" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="662" y="1063" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="752" y="1085" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Warehouse Sync (Spark)</text>
          <text class="dd-txt-muted" x="752" y="1103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">BigQuery / Snowflake / Redshift</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Query Service (Go / Java API)">
          <rect class="dd-mask" x="368" y="1204" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1204" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="1210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="1219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="482" y="1242" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Service (Go / Java</text>
          <text class="dd-txt-ink" x="482" y="1257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API)</text>
          <text class="dd-txt-muted" x="482" y="1275" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Funnel, Retention, Cohort, Segment</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Cache Layer (Redis / CDN)">
          <rect class="dd-mask" x="372" y="1352" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="1352" width="216" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="1358" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="1367" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="1395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache Layer (Redis / CDN)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Dashboard UI (React)">
          <rect class="dd-mask" x="392" y="1480" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1480" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="1486" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="1495" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="1523" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dashboard UI (React)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1576" x2="920" y2="1576" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1592" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1604" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1604" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1604" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1604" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

---

## 5. Event Ingestion Pipeline

### 5.1 Pipeline Stages Overview

```
Client SDK
    |
    | (1) Batch + compress + retry
    v
Collector Service (stateless, horizontally scaled)
    |
    | (2) Auth check, payload validation, geo-IP enrichment
    v
Kafka "raw-events" Topic
    |
    | (3) Flink stream processor reads partitions
    v
Flink Processing Layer
    |-- (3a) Deduplication (Bloom filter / exact Redis set)
    |-- (3b) Schema validation & coercion
    |-- (3c) Identity join (anon_id -> user_id via Redis lookup)
    |-- (3d) Session assignment
    |-- (3e) UTM attribution propagation
    v
Kafka "enriched-events" Topic
    |
    +-------> ClickHouse Writer (batch inserts, 10-sec windows)
    |
    +-------> Real-Time Aggregator (Druid / custom Redis counters)
    |
    +-------> Warehouse Sync (Spark streaming -> Parquet on S3)
```

### 5.2 Collector Service Design

```
+-----------------------------------------------------------+
| Collector Service (single request lifecycle)              |
|                                                           |
| 1. Parse HTTP request body (JSON / gzip+JSON / protobuf)  |
| 2. Authenticate: validate API key against project DB      |
| 3. Rate limit check: token bucket per project_id          |
| 4. Validate top-level schema (required fields present)    |
| 5. Enrich each event:                                     |
|      - Parse IP -> geo (country, region, city)            |
|      - Parse User-Agent -> device, browser, OS            |
|      - Stamp server received_time                         |
|      - Assign insert_id if missing (UUID v7)              |
| 6. Serialize to Avro (schema registry)                    |
| 7. Publish to Kafka partition by (project_id, distinct_id)|
| 8. Return 200 immediately (async processing)              |
+-----------------------------------------------------------+

Capacity:
  - 8 vCPU, 16 GB RAM per pod
  - 50K events/sec per pod (after geo-IP warm cache)
  - 40 pods needed for 2M events/sec peak
  - Geo-IP DB: MaxMind GeoIP2 loaded in memory (~100 MB)
```

### 5.3 Deduplication Strategy

```
Problem: Client retries cause duplicate events
Solution: Multi-layer deduplication

Layer 1: Bloom Filter (Flink in-memory)
  - Check insert_id against per-shard Bloom filter
  - False positive rate: 0.1% (acceptable)
  - Memory: 2^24 bits per shard = 2 MB per shard
  - TTL: rotate hourly (events dedup within 1 hour window)

Layer 2: Redis Exact Dedup (for high-value events)
  - SET dedup:{project_id}:{insert_id} 1 EX 3600
  - Only for "Purchase", "Subscription" event types
  - Cost: ~50 bytes * 2M events/hr = 100 GB Redis RAM (acceptable)

Layer 3: ClickHouse ReplacingMergeTree
  - insert_id is part of unique key
  - FINAL keyword on reads collapses duplicates at query time
```

---

## 6. Event Schema Design

### 6.1 Canonical Event Structure

```json
{
  "schema_version": "1.0",
  "project_id": "proj_abc123",

  // Identity fields
  "distinct_id": "user_42", // identified user (post-login)
  "anonymous_id": "anon_device_xyz", // anonymous identifier (pre-login)
  "device_id": "dev_iphone_001", // stable hardware ID (IDFV on iOS)
  "session_id": "sess_20260301_001", // session-scoped grouping

  // Event core
  "event_name": "Purchase Completed",
  "insert_id": "evt_unique_abc123", // idempotency key
  "event_time": "2026-03-01T12:00:00.123Z", // client timestamp
  "received_time": "2026-03-01T12:00:00.512Z", // server stamp

  // Custom properties (free-form)
  "properties": {
    "product_id": "prod_456",
    "price": 49.99,
    "currency": "USD",
    "category": "Electronics",
    "quantity": 2,
    "coupon_code": "SPRING10"
  },

  // Auto-collected context
  "context": {
    "ip": "203.0.113.45",
    "country": "US", // geo-enriched server-side
    "region": "NY",
    "city": "New York",
    "device_type": "mobile",
    "os": "iOS",
    "os_version": "17.2",
    "browser": null,
    "app_version": "3.4.1",
    "screen_width": 390,
    "screen_height": 844,
    "locale": "en-US",
    "timezone": "America/New_York"
  },

  // Attribution
  "utm_source": "google",
  "utm_medium": "cpc",
  "utm_campaign": "spring_sale_2026",
  "referrer": "https://google.com/search?q=..."
}
```

### 6.2 Property Type System

```
String properties:   stored as LowCardinality(String) for high-freq values
Numeric properties:  stored as Float64 / Int64
Boolean properties:  stored as UInt8 (0/1)
Array properties:    stored as Array(String) - serialized
Object properties:   stored as JSON blob, queryable via JSONExtract()

Type coercion rules:
  "true" -> true (Boolean)
  "123"  -> 123  (Number if parseable, else String)
  null   -> omitted (not stored)
  {}     -> skipped (empty object)
```

---

## 7. User Identity Resolution

### 7.1 Anonymous-to-Identified Stitching

```
Timeline of a user's journey:

Day 1: Visit website anonymously
  anonymous_id = "anon_browser_abc"  (stored in localStorage)
  Events: Page Viewed, Sign Up Button Clicked

Day 2: Create account
  Client calls identify("user_42", anonymous_id="anon_browser_abc")
  Server:
    1. Create link: anon_browser_abc -> user_42
    2. Retroactively re-attribute past anon events to user_42
    3. Merge anonymous profile into user_42 profile

Result: All events before + after login attributed to user_42

+------------------+     identify()     +------------------+
| anon_browser_abc |  ===============>  |    user_42       |
| (3 events)       |                    | (3 + N events)   |
+------------------+                    +------------------+
```

### 7.2 Cross-Device Identity Graph

```
Device A (iPhone):  device_id = "dev_iphone_001"
Device B (MacBook): device_id = "dev_mac_002"
Device C (iPad):    device_id = "dev_ipad_003"

User logs in on all three devices with user_42:

+---------------+     +---------------+     +---------------+
| dev_iphone_001|     | dev_mac_002   |     | dev_ipad_003  |
+-------+-------+     +-------+-------+     +-------+-------+
        |                     |                     |
        +---------------------+---------------------+
                              |
                        +-----v------+
                        |  user_42   |  (canonical identity)
                        +------------+
                        | Properties |
                        | History    |
                        | Cohorts    |
                        +------------+

Identity Graph Storage (Redis):
  device:proj1:dev_iphone_001 -> "user_42"
  device:proj1:dev_mac_002    -> "user_42"
  device:proj1:dev_ipad_003   -> "user_42"
  user:proj1:user_42:devices  -> {"dev_iphone_001", "dev_mac_002", "dev_ipad_003"}

Query time resolution:
  Given device_id, look up canonical user_id in O(1)
  Cross-device funnel: union all device events by resolved user_id
```

### 7.3 User Merge (Alias)

```
Scenario: User creates account on phone (user_phone_99)
          then logs in on web where old account exists (user_web_55)
          These are the same person -> merge

POST /api/v1/alias
{
  "alias":     "user_phone_99",
  "distinct_id": "user_web_55"
}

Resolution:
  1. Mark user_phone_99 as "merged_into: user_web_55"
  2. All future events from user_phone_99 routed to user_web_55
  3. Historical events re-attributed (async backfill job)
  4. Properties merged: user_web_55 properties win on conflict

Merge is NOT bidirectional - canonical ID wins
```

---

## 8. Funnel Analysis

### 8.1 Ordered Step Conversion Algorithm

```
Funnel: [Step A] -> [Step B] -> [Step C]
Conversion window: 7 days

Naive SQL approach (ClickHouse):

WITH
  a_events AS (
    SELECT distinct_id, min(event_time) AS step_a_time
    FROM events
    WHERE event_name = 'Page Viewed' AND project_id = 123
      AND event_time BETWEEN '2026-02-01' AND '2026-03-01'
    GROUP BY distinct_id
  ),
  b_events AS (
    SELECT e.distinct_id, min(e.event_time) AS step_b_time
    FROM events e
    JOIN a_events a ON e.distinct_id = a.distinct_id
    WHERE e.event_name = 'Sign Up Clicked'
      AND e.event_time > a.step_a_time
      AND e.event_time <= a.step_a_time + INTERVAL 7 DAY
    GROUP BY e.distinct_id
  ),
  c_events AS (
    SELECT e.distinct_id, min(e.event_time) AS step_c_time
    FROM events e
    JOIN b_events b ON e.distinct_id = b.distinct_id
    WHERE e.event_name = 'Account Created'
      AND e.event_time > b.step_b_time
      AND e.event_time <= b.step_b_time + INTERVAL 7 DAY
    GROUP BY e.distinct_id
  )
SELECT
  (SELECT count(*) FROM a_events)              AS step_a_count,
  (SELECT count(*) FROM b_events)              AS step_b_count,
  (SELECT count(*) FROM c_events)              AS step_c_count;

Performance optimization:
  - Read only distinct_id, event_name, event_time from columnar store
  - Filter partition by date range first
  - Use bitmap intersections for large-scale funnels
  - Pre-compute user-event occurrence timestamps in posting lists
```

### 8.2 Time-Windowed Funnels

```
Window types:

1. Session window: All steps must occur within same session
   - Strict: steps in exact order within session
   - Any order: all steps occur in session regardless of order

2. Day window: Convert within N calendar days
   - Window resets at midnight
   - Example: Step A on Monday, Step B must be by next Monday

3. Sliding window: N days from Step A completion
   - Example: Step A at 3pm Tuesday, window closes 3pm next Tuesday

4. Unordered funnel: All steps completed regardless of order
   - Used for feature adoption analysis

+------ 7-Day Conversion Window ------+
|                                      |
| Day 0: [Step A]                      |
| Day 1: ...                           |
| Day 3: [Step B]                      |
| Day 7: [Step C]  <- last day allowed |
| Day 8: too late!                     |
+--------------------------------------+
```

### 8.3 Drop-Off Analysis

```
After computing funnel counts:
  Step A: 1,000,000 users
  Step B:   350,000 users  (650,000 dropped after A)
  Step C:   280,000 users  ( 70,000 dropped after B)
  Step D:    42,000 users  (238,000 dropped after C)

Drop-off analysis features:
  1. Who dropped: Export user list for each drop-off segment
  2. Why they dropped: Common properties of dropped users vs converters
     - "US users convert 2x better than EU users at Step B"
     - "iOS users drop at Step C 30% more than Android"
  3. When they dropped: Time distribution histogram
     - Most drop within first hour, or spike at 3-7 days
  4. Where they went: Next events after dropping
     - 40% of Step B drop-offs viewed competitor page
```

---

## 9. Cohort Analysis

### 9.1 Retention Cohorts

```
Retention Cohort Table (Day-N format):

Cohort     | Size   | Day 0 | Day 1 | Day 7 | Day 14 | Day 30
-----------+--------+-------+-------+-------+--------+--------
Jan Week 1 | 12,500 | 100%  | 42%   | 23%   | 18%    | 12%
Jan Week 2 | 11,800 | 100%  | 44%   | 25%   | 19%    | 13%
Jan Week 3 | 10,200 | 100%  | 38%   | 20%   | 15%    | 10%
Feb Week 1 | 13,100 | 100%  | 46%   | 27%   | 21%    | N/A

Color coding: >30% green, 20-30% yellow, <20% red
Helps spot product changes that impacted retention
```

### 9.2 Behavioral Cohorts

```
Behavioral cohort: Users grouped by action they DID or DID NOT take

Examples:
  - "Users who completed onboarding tutorial within Day 1"
  - "Users who invited >= 3 friends within 7 days of signup"
  - "Users who never enabled notifications"
  - "Power users: >= 10 sessions in first 30 days"

Cohort builder:
  Cohort = {
    name: "Tutorial Completers",
    criteria: [
      { event: "Tutorial Completed", time_from_signup: "0d", time_to_signup: "1d" }
    ]
  }

Cohort computation (ClickHouse):
  CREATE MATERIALIZED VIEW cohort_tutorial_completers
  AS SELECT DISTINCT distinct_id
  FROM events
  WHERE event_name = 'Tutorial Completed'
    AND event_time <= (
      SELECT first_seen_at + INTERVAL 1 DAY
      FROM user_profiles WHERE distinct_id = events.distinct_id
    );

Then compare retention of tutorial_completers vs others:
  Tutorial Completers Day-30 retention: 24%
  Non-completers Day-30 retention:       8%
  -> Tutorial completion is 3x retention predictor
```

### 9.3 Cohort Comparison

```
Compare multiple cohorts side-by-side:

              Day 1  Day 7  Day 14  Day 30
Tutorial:     62%    35%    28%     24%
No Tutorial:  38%    18%    12%      8%
Invited User: 71%    45%    38%     31%
Paid Plan:    80%    60%    52%     45%

Visualized as overlapping line charts
Statistical significance: chi-squared test between cohorts
Export: CSV download of user_ids per cohort for retargeting
```

---

## 10. Retention Analysis

### 10.1 Day-N Retention

```
Definition: % of users from cohort who performed return_event exactly N days
after their cohort_event date (calendar day difference).

Computation:
  cohort_date = date(first "Account Created" event)
  return_date = date(any "Session Started" event)
  N = return_date - cohort_date

  Day-7 retention = count(users with N=7) / cohort_size

ClickHouse query:
  WITH cohorts AS (
    SELECT
      project_id,
      distinct_id,
      toDate(first_seen_at) AS cohort_date
    FROM user_profiles FINAL
    WHERE project_id = 123
  )
  SELECT
    c.cohort_date,
    uniqExact(c.distinct_id)                                                         AS cohort_size,
    uniqExactIf(e.distinct_id, dateDiff('day', c.cohort_date, toDate(e.event_time)) = 1)  / cohort_size AS day_1,
    uniqExactIf(e.distinct_id, dateDiff('day', c.cohort_date, toDate(e.event_time)) = 7)  / cohort_size AS day_7,
    uniqExactIf(e.distinct_id, dateDiff('day', c.cohort_date, toDate(e.event_time)) = 30) / cohort_size AS day_30
  FROM cohorts c
  LEFT JOIN events e
    ON c.project_id = e.project_id
   AND c.distinct_id = e.distinct_id
   AND e.event_name = 'Session Started'
  GROUP BY c.cohort_date
  ORDER BY c.cohort_date;
```

### 10.2 Rolling Retention

```
Definition: % of users who performed the return_event on day N OR ANY day after N.
This answers: "Are they still active 30+ days in?"

Rolling Day-30 = count(users with at least one event on day >= 30) / cohort_size

More forgiving than Day-N: user might skip Day 30 but come back Day 32

Rolling vs Day-N comparison:
  Day-N  retention at Day 30: 12% (came back exactly on day 30)
  Rolling retention at Day 30: 35% (active at any point after day 30)
```

### 10.3 Unbounded Retention

```
Definition: % of the original cohort who have ever returned after N days,
with no upper bound on the return window.

Useful for measuring long-term product value:
  "Of users who signed up in Jan 2024, what % ever came back after 1 year?"

Unbounded Day-365 = 8% for most consumer apps (healthy: 15-20%)

Implementation:
  Pre-compute per user: last_active_date
  JOIN with cohort date, compute days_since_cohort for last_active
  Unbounded Day-N = count(last_active_days_since_cohort >= N) / cohort_size
```

---

## 11. Real-Time Dashboards

### 11.1 Streaming Aggregation Architecture

```
Kafka enriched-events topic
          |
          | (consume at 2M events/sec)
          v
+----------------------------+
|   Flink Streaming Job      |
|                            |
|   Window: 1-minute tumbling|
|   Key by: (project, event) |
|                            |
|   Aggregates:              |
|   - count()                |
|   - approx_count_distinct()|  <- HyperLogLog for unique users
|   - sum(numeric_property)  |
|   - p50/p95/p99 (t-digest) |
+----------+-----------------+
           |
           | (every 60 seconds, emit aggregated rows)
           v
+----------------------------+      +----------------------------+
|   Redis Time Series        |      |  ClickHouse               |
|   (real-time: last 24h)    |      |  (historical: 30+ days)   |
|                            |      |                            |
|   Key: {proj}:{event}      |      |  Table: event_counts_1min  |
|   Value: (count, uniq_hll) |      |  Partition: by month       |
+----------------------------+      +----------------------------+
           |                                   |
           +-----------------------------------+
                         |
                +--------v--------+
                |  Query Service  |
                |                 |
                | last 1h  -> Redis (< 10ms)
                | last 24h -> Redis (< 50ms)
                | last 30d -> ClickHouse (< 3s)
                +-----------------+
```

### 11.2 Pre-Computed vs On-Demand Queries

```
+-----------------------------+---------------------------+
| Pre-Computed (Materialized) | On-Demand (Ad Hoc)        |
+-----------------------------+---------------------------+
| Simple event counts         | Complex multi-step funnels|
| Unique user counts (HLL)    | Arbitrary property filters|
| Time series per event       | Cohort comparisons        |
| Top property values         | Custom formula metrics    |
| Retention day-N grids       | Cross-project analytics   |
+-----------------------------+---------------------------+
| Response: < 100ms           | Response: 1-10 seconds    |
| Storage: high (many rows)   | Storage: raw events only  |
| Freshness: 60-second lag    | Freshness: real-time      |
+-----------------------------+---------------------------+

Decision: pre-compute standard reports, on-demand for ad-hoc

Pre-computation schedule:
  Minutely: event counts, unique users (HLL)
  Hourly:   top property breakdowns, funnel macro stats
  Daily:    retention cohort matrices, full user segments
  Weekly:   executive summary reports, A/B test results
```

---

## 12. Session Reconstruction

### 12.1 Sessionization Algorithm

```
Problem: Client events have no session boundaries.
         Need to group events into sessions.

Algorithm: 30-minute inactivity timeout (industry standard)

Flink Stateful Sessionization:
  State: per (project_id, distinct_id) -> {
    current_session_id: String,
    last_event_time: Timestamp
  }

  For each incoming event (ordered by event_time):
    gap = event_time - last_event_time

    IF gap > 30 minutes OR no previous session:
      session_id = generate_session_id()  // UUID v7
      session_start = event_time
    ELSE:
      session_id = current_session_id

    Annotate event with session_id
    Update state: {current_session_id, last_event_time = event_time}

  Session timeout: Flink session window or TTL on state

Edge cases:
  - Background app events: don't extend session
  - Timezone changes: use UTC throughout
  - Clock skew: accept events up to 5 min in future, 24h in past
```

### 12.2 Page Flow (Sankey Diagram)

```
Session reconstruction enables page flow analysis:

Session 1 (user_42):
  /home -> /pricing -> /signup -> /onboarding -> /dashboard

Session 2 (user_43):
  /home -> /pricing -> (30 min gap) new session -> /pricing -> exit

Page flow Sankey:
  /home (100K) ---60%---> /pricing (60K) ---30%---> /signup (18K)
               ---25%---> /features (25K)
               ---15%---> exit (15K)

Computation:
  SELECT
    page_from,
    page_to,
    count() AS transitions
  FROM (
    SELECT
      properties['page_path'] AS page_from,
      leadInFrame(properties['page_path']) OVER (
        PARTITION BY session_id ORDER BY event_time
        ROWS BETWEEN CURRENT ROW AND 1 FOLLOWING
      ) AS page_to
    FROM events
    WHERE project_id = 123 AND event_name = 'Page Viewed'
  )
  WHERE page_to != ''
  GROUP BY page_from, page_to
  ORDER BY transitions DESC;
```

### 12.3 Session Metrics

```
Session-level aggregates (computed post-sessionization):

CREATE TABLE sessions AS
SELECT
  project_id,
  distinct_id,
  session_id,
  min(event_time)                    AS session_start,
  max(event_time)                    AS session_end,
  dateDiff('second', min(event_time), max(event_time)) AS duration_seconds,
  count()                            AS event_count,
  countIf(event_name = 'Page Viewed') AS page_views,
  any(country)                       AS country,
  any(device_type)                   AS device_type,
  any(utm_source)                    AS utm_source
FROM events
GROUP BY project_id, distinct_id, session_id;

Typical session metrics:
  Avg session duration:  4m 32s
  Avg pages per session: 3.8
  Bounce rate (1 page):  38%
  Sessions per user/day: 2.1
```

---

## 13. OLAP Storage Engine

### 13.1 ClickHouse Architecture

```
Why ClickHouse for analytics:
  - Columnar storage: reads only needed columns (10-100x speedup)
  - Vectorized query execution: SIMD operations on column batches
  - MergeTree engine: sorted primary key for range scans
  - LZ4/ZSTD compression: 10:1 ratio on event data
  - Horizontal sharding via Distributed tables
  - Async materialized views for pre-aggregation

ClickHouse cluster layout:
  +---------------+     +---------------+     +---------------+
  |   Shard 1     |     |   Shard 2     |     |   Shard 3     |
  |               |     |               |     |               |
  | Replica 1 (R) |     | Replica 1 (R) |     | Replica 1 (R) |
  | Replica 2 (R) |     | Replica 2 (R) |     | Replica 2 (R) |
  +-------+-------+     +-------+-------+     +-------+-------+
          |                     |                     |
          +---------------------+---------------------+
                                |
                    +-----------v-----------+
                    |   ClickHouse Keeper   |
                    |   (ZooKeeper API,     |
                    |    native ClickHouse) |
                    +-----------------------+

Sharding key: cityHash64(project_id, distinct_id)
Replication: async via ReplicatedMergeTree (per shard, 2 replicas)
Reads: Distributed table fans out to all shards, merges results
```

### 13.2 Star Schema Design

```
Fact Table: events (columnar, 100B rows/day)
  - event_time, project_id, distinct_id, event_name
  - All properties (dynamic columns or JSON)

Dimension Tables (small, cached):
  - dim_projects  (project_id -> api_key, name, settings)
  - dim_users     (distinct_id -> traits, cohort memberships)
  - dim_events    (event_name -> schema definition, display name)

Pre-aggregated Fact Tables:
  - event_counts_1min     (project, event, minute -> count, hll)
  - event_counts_1hour    (project, event, hour -> count, hll)
  - event_counts_1day     (project, event, day -> count, hll)
  - property_breakdown_1d (project, event, property, value, day -> count)
  - funnel_daily          (project, funnel_id, date -> step counts)
  - retention_grid        (project, cohort_date, N -> retained_count)

Data flow:
  raw events -> 1min aggregates (Flink) -> 1h rollup (scheduled) -> 1d rollup
```

### 13.3 Druid for Real-Time OLAP

```
Apache Druid excels at sub-second analytics on streaming data:

Druid ingestion:
  Kafka -> Druid Real-Time Tasks (indexing in memory)
              -> Publish to Historical Nodes (every 10 min)

Druid segment layout:
  Segment = time chunk (1 hour) * shard by dimension
  Each segment: columnar, compressed, with bitmap indexes

Druid vs ClickHouse:
  ClickHouse: better for complex SQL, large batch queries
  Druid:      better for real-time ingestion, sub-second slice-and-dice

Hybrid approach:
  Real-time (< 1 hour):  Druid (< 500ms response)
  Historical (> 1 hour): ClickHouse (< 3s for 30 days)
  Query router: checks time range, routes accordingly
```

---

## 14. Query Engine

### 14.1 Dimensional Roll-Up

```
Roll-up hierarchy: minute -> hour -> day -> week -> month

Query planner chooses pre-aggregated table based on:
  - Time range requested
  - Granularity requested
  - Presence of dimension filters

Example: "Show page views per day for last 30 days, grouped by country"
  -> Use event_counts_1day table (not raw events)
  -> 30 rows * 200 countries = 6,000 rows scanned (vs 100B raw events)
  -> Response time: 50ms vs 30 seconds

Roll-up table selection logic:
  time_range > 7 days  AND granularity = day   -> use event_counts_1day
  time_range > 1 day   AND granularity = hour  -> use event_counts_1hour
  time_range > 1 hour  AND granularity = min   -> use event_counts_1min
  time_range < 1 hour  OR  custom filters      -> use raw events table
```

### 14.2 Time Series Bucketing

```
ClickHouse time bucketing functions:
  toStartOfMinute(event_time)    -- minute buckets
  toStartOfHour(event_time)      -- hour buckets
  toStartOfDay(event_time)       -- day buckets
  toStartOfWeek(event_time)      -- ISO week buckets
  toStartOfMonth(event_time)     -- month buckets

Example query (events per hour for last 7 days):
  SELECT
    toStartOfHour(event_time) AS hour,
    count()                   AS events,
    uniqHLL12(distinct_id)    AS unique_users
  FROM events
  WHERE project_id = 123
    AND event_name = 'Page Viewed'
    AND event_time >= now() - INTERVAL 7 DAY
  GROUP BY hour
  ORDER BY hour;

Gap filling for missing time buckets:
  Use WITH FILL ... STEP INTERVAL 1 HOUR in ORDER BY
  to ensure every hour appears even with zero events
```

### 14.3 Approximate Counting (HyperLogLog)

```
Problem: COUNT(DISTINCT user_id) for 100B events is slow and memory-intensive

Solution: HyperLogLog (HLL) - probabilistic cardinality estimator

Properties:
  Error rate:    0.81% / sqrt(m) where m = register count
  Memory:        12 KB for 2^14 registers (standard HLL)
  Accuracy:      ~1-2% error with 16KB state
  Mergeability:  HLL sketches can be combined (union = OR)

ClickHouse implementation:
  -- Store HLL sketch during pre-aggregation:
  INSERT INTO event_counts_minutely
  SELECT
    project_id,
    event_name,
    toStartOfMinute(event_time)     AS minute_bucket,
    count()                         AS count,
    uniqHLL12State(distinct_id)     AS unique_users
  FROM events
  GROUP BY project_id, event_name, minute_bucket;

  -- Query: merge HLL sketches across time buckets:
  SELECT
    event_name,
    sum(count)                       AS total_events,
    uniqHLL12Merge(unique_users)     AS unique_users
  FROM event_counts_minutely
  WHERE project_id = 123
    AND minute_bucket BETWEEN '2026-02-01 00:00:00' AND '2026-03-01 00:00:00'
  GROUP BY event_name;

  -- Merge HLL for 10K minute buckets = microseconds vs 100B row scan
```

---

## 15. A/B Testing Integration

### 15.1 Experiment Assignment

```
Assignment flow:
  1. User makes request to your product
  2. Experiment service called: GET /assign?user_id=42&experiment=exp_123
  3. Deterministic hash: bucket = murmurhash(user_id + exp_id) % 100
     bucket 0-49  -> control   (variant_a)
     bucket 50-99 -> treatment (variant_b)
  4. Assignment logged: track("Experiment Viewed", { experiment_id, variant_id })
  5. Assignment cached: Redis TTL 30 days (sticky assignment)

+---------------+    hash(user+exp)    +------------------+
| Experiment    | ===================> | Variant          |
| Service       |      % 100           | Assignment       |
|               |                      | (deterministic)  |
+---------------+                      +------------------+
        |                                      |
        v                                      v
  Log "Experiment                      Cache in Redis
   Viewed" event                       (sticky sessions)
```

### 15.2 Statistical Significance

```
Experiment results table:
  Variant A (Control):  50,000 users, 2,500 conversions (5.0%)
  Variant B (Treatment): 50,200 users, 3,014 conversions (6.0%)

Statistical test: Two-proportion Z-test
  p_A = 2500 / 50000 = 0.050
  p_B = 3014 / 50200 = 0.060
  p_pool = (2500 + 3014) / (50000 + 50200) = 0.0551

  SE = sqrt(p_pool * (1 - p_pool) * (1/n_A + 1/n_B))
     = sqrt(0.0551 * 0.9449 * (1/50000 + 1/50200))
     = 0.00145

  Z = (p_B - p_A) / SE = (0.060 - 0.050) / 0.00145 = 6.90

  p-value < 0.0001  (threshold: 0.05)
  Confidence: 99.99%  -> Statistically significant!

  Relative lift: (6.0 - 5.0) / 5.0 = 20% improvement

Bayesian alternative (Amplitude's approach):
  Model conversion as Beta distribution
  P(variant_B > variant_A) computed as integral
  More intuitive: "91% probability treatment is better"
  No fixed sample size needed; monitor continuously
```

### 15.3 Sample Size Calculator

```
Given:
  Baseline conversion rate: p = 5%
  Minimum detectable effect: 10% relative (0.5% absolute)
  Statistical power: 80%  (beta = 0.20)
  Significance level: 5%  (alpha = 0.05)

Formula:
  n = 2 * (z_alpha + z_beta)^2 * p * (1 - p) / (delta^2)
    = 2 * (1.96 + 0.84)^2 * 0.05 * 0.95 / (0.005)^2
    = 2 * 7.84 * 0.0475 / 0.000025
    = ~29,800 per variant

  Total users needed: ~60,000
  At 1000 exposures/day: ~60 days to reach significance

API:
  POST /api/v1/experiments/sample-size
  {
    "baseline_rate": 0.05,
    "minimum_detectable_effect": 0.10,
    "power": 0.80,
    "significance": 0.05,
    "daily_traffic": 1000
  }

  Response:
  {
    "sample_size_per_variant": 29800,
    "total_sample_size": 59600,
    "days_to_significance": 60
  }
```

---

## 16. Data Sampling

### 16.1 Progressive Sampling for UI Responsiveness

```
Problem: User queries 12 months of data. Full scan = 30 seconds.
Goal:    Return approximate result in < 2 seconds.

Progressive sampling strategy:
  1. Run query on 1% sample first (< 200ms)
     Show result immediately with "~1% sample" indicator
  2. Simultaneously run query on 10% sample (< 1s)
     Update result with tighter confidence interval
  3. Run on 100% sample in background (3-30s)
     Final update removes sampling indicator

ClickHouse SAMPLE clause:
  SELECT count() * 100 AS estimated_count    -- scale by sample factor
  FROM events SAMPLE 0.01                     -- 1% random sample
  WHERE project_id = 123
    AND event_name = 'Purchase Completed'
    AND event_time >= '2025-01-01'

Confidence interval display:
  Estimated: 4,230,000 ± 42,000 (99% CI at 1% sample)
  Show progress bar while full query runs
```

### 16.2 Stratified Sampling

```
Problem: Random sampling misses rare events (conversion rate 0.1%)
Solution: Stratified sampling preserves distribution

Stratify by:
  - Event type: ensure rare events sampled proportionally
  - User segment: ensure small cohorts represented
  - Time bucket: ensure each time period represented equally

Implementation in ClickHouse:
  SELECT *
  FROM events
  WHERE project_id = 123
    AND (
      event_name = 'Purchase Completed'   -- 100% sample rare conversions
      OR (
        event_name != 'Purchase Completed'
        AND cityHash64(distinct_id) % 100 < 10  -- 10% sample common events
      )
    )

Weighted aggregation:
  SELECT
    event_name,
    sum(CASE WHEN event_name = 'Purchase Completed' THEN 1 ELSE 10 END) AS weighted_count
  FROM sampled_events
  GROUP BY event_name;
```

---

## 17. Privacy and Consent

### 17.1 Cookie-Less Tracking

```
Traditional: Third-party cookies for cross-site tracking
             -> Blocked by Safari ITP, Firefox ETP, Chrome CHIPS

Cookie-less alternatives:

1. First-party device fingerprint:
   - Canvas fingerprint + screen resolution + fonts
   - User-Agent + timezone + language
   - Deterministic hash -> pseudonymous device_id
   - Limitation: ~5% collision rate, changes with browser updates

2. Server-side session ID:
   - Set HttpOnly, SameSite=Strict first-party cookie
   - Rotated every session for privacy
   - Works within same domain; not cross-site

3. Client hints (browser API):
   - Accept-CH header requests Sec-CH-UA-* headers
   - More stable than User-Agent sniffing
   - Privacy preserving by design

4. PPID (Publisher-Provided ID):
   - User logs in -> hash(email) -> stable cross-session ID
   - No PII stored; deterministic hash is irreversible

Recommendation: Combine (2) + (4) for authenticated users,
               (1) for anonymous users with consent.
```

### 17.2 Server-Side Events

```
Problem: Ad blockers block client SDK calls to analytics domains

Solution: Proxy via first-party domain (same origin as product)

Architecture:
  Browser -> POST /analytics/collect (your domain, not analytics vendor)
                |
                v (server-side, hidden from ad blocker)
            Your Server -> Analytics Collector

Implementation:
  // Nginx reverse proxy
  location /analytics/collect {
    proxy_pass https://api.your-analytics.com/v1/track;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_hide_header X-Analytics-*;
  }

Benefits:
  - Bypasses browser-level ad blockers
  - IP is your server's IP (privacy benefit for users)
  - No cross-origin request issues

Server-side enrichment:
  Can add server-validated properties (e.g., user tier from auth service)
  Cannot be spoofed by client (unlike client-side properties)
```

### 17.3 GDPR Data Deletion

```
GDPR Right to Erasure: Delete all user data within 30 days of request

Challenge: Event data is stored in immutable columnar tables.
           Cannot delete individual rows efficiently.

Strategy: Pseudonymization + Key Rotation

1. All events store pseudonymous_id (not real user_id)
   Map: real_user_id -> pseudonymous_id (stored in separate table)

2. On deletion request:
   DELETE FROM identity_map WHERE user_id = 'user_42'
   -> pseudonymous_id becomes orphaned, unresolvable to any person
   -> Events remain but are no longer linkable to the user

3. For truly PII properties (email in event payload):
   Run async deletion job:
     UPDATE events SET properties = mapDelete(properties, 'email')
     WHERE distinct_id IN (
       SELECT pseudonymous_id FROM deleted_users
       WHERE deleted_at > now() - INTERVAL 30 DAY
     )
   ClickHouse supports mutations (ALTER TABLE ... DELETE/UPDATE)
   Schedule for off-peak hours (expensive operation)

4. Consent management:
   Track consent per user per purpose:
   { user_id, purpose: "analytics", consented: true, timestamp }
   Reject ingestion for users who revoked consent

5. Data retention enforcement:
   TTL on raw events table:
   ALTER TABLE events MODIFY TTL date + INTERVAL 365 DAY;
   ClickHouse automatically drops expired partitions.
```

---

## 18. Client SDK Design

### 18.1 SDK Architecture

```
+--------------------------------------------------+
|              Analytics Client SDK                |
|                                                  |
|  +------------+    +----------+    +----------+  |
|  | Public API |    | Batcher  |    | Storage  |  |
|  | track()    | -> | Queue    | -> | (disk)   |  |
|  | identify() |    | (memory) |    | Offline  |  |
|  | page()     |    +----+-----+    | Queue    |  |
|  +------------+         |         +----------+  |
|                    +----v-----+                  |
|                    | Flusher  |                  |
|                    |          |                  |
|                    | Batch up |                  |
|                    | to 100   |                  |
|                    | events   |                  |
|                    | or 5 sec |                  |
|                    +----+-----+                  |
|                         |                        |
|                    +----v-----+                  |
|                    | HTTP     |                  |
|                    | Client   |                  |
|                    |          |                  |
|                    | Compress |                  |
|                    | Retry    |                  |
|                    | Backoff  |                  |
|                    +----------+                  |
+--------------------------------------------------+
```

### 18.2 Batching Strategy

```
Flush triggers (whichever comes first):
  1. Batch size >= 100 events
  2. Time elapsed >= 5 seconds since last flush
  3. App goes to background (iOS UIApplicationWillResignActive)
  4. SDK.flush() called explicitly (e.g., before logout)

Batch payload construction:
  {
    "batch": [ event1, event2, ..., event100 ],
    "sent_at": "2026-03-01T12:00:01.000Z"
  }
  Gzip compressed -> ~80% size reduction
  Content-Encoding: gzip header

Memory queue capacity: 500 events max
  If queue full: drop oldest event, log warning
  Alternative: write to disk (more expensive)
```

### 18.3 Retry with Exponential Backoff

```
Retry policy:
  Attempt 1: immediate
  Attempt 2: 1 second delay
  Attempt 3: 2 seconds delay
  Attempt 4: 4 seconds delay
  Attempt 5: 8 seconds delay
  Max attempts: 5
  Max delay: 30 seconds

  delay = min(base * 2^attempt + jitter, max_delay)
  jitter = random(0, 1000ms)  -- prevent thundering herd

Retry conditions:
  Retry on:    5xx errors, network timeout, DNS failure
  Do NOT retry: 4xx errors (auth failure, bad payload - client bug)

Code pattern (TypeScript):
  async function sendWithRetry(batch: Event[], attempt = 0): Promise<void> {
    try {
      await httpClient.post('/v1/track', batch, { timeout: 10000 })
    } catch (error) {
      if (attempt >= MAX_RETRIES || !isRetryable(error)) {
        persistToOfflineQueue(batch)
        return
      }
      const delay = Math.min(BASE_DELAY * Math.pow(2, attempt) + jitter(), MAX_DELAY)
      await sleep(delay)
      await sendWithRetry(batch, attempt + 1)
    }
  }
```

### 18.4 Offline Queue

```
Mobile use case: user loses connectivity, events must not be lost

Offline queue implementation:
  Storage: SQLite on device (iOS/Android)
  Schema:
    CREATE TABLE offline_queue (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      payload    TEXT NOT NULL,         -- JSON encoded event batch
      created_at INTEGER NOT NULL,      -- Unix timestamp
      attempts   INTEGER DEFAULT 0
    );

  On network offline:  write batch to SQLite instead of HTTP
  On network restored: read from SQLite, send in order, delete on success
  Max offline storage: 100,000 events (configurable)
  Eviction policy: drop oldest when limit exceeded

  iOS lifecycle integration:
    - Listen to Reachability changes (SCNetworkReachability)
    - Flush on WillResignActive (app background)
    - Process queue on DidBecomeActive (app foreground)
```

### 18.5 Payload Compression

```
Before sending:
  Raw JSON payload: 50,000 bytes (100 events * 500 bytes)
  After Gzip:       ~10,000 bytes (80% reduction)
  After Snappy:     ~15,000 bytes (70% reduction, faster)

Browser SDK:
  fetch('/v1/track', {
    method: 'POST',
    headers: { 'Content-Encoding': 'gzip', 'Content-Type': 'application/json' },
    body: await compress(JSON.stringify(payload))  // CompressionStream API
  })

Mobile SDK:
  NSData *compressed = [NSData dataWithBytes:... length:...];  // zlib
  request.HTTPBody = [payload compressedDataUsingAlgorithm:LZFSE];

Server-side decompression:
  Collector auto-detects Content-Encoding header
  Supported: gzip, deflate, br (Brotli), zstd
```

---

## 19. Data Pipeline Stages

### 19.1 Pipeline Overview

```
Stage 1: RAW
  - Events as received from client SDK
  - Minimal validation (required fields present)
  - Stored in Kafka indefinitely (configurable retention)
  - Schema: as-is from client, no transformation

Stage 2: CLEANED
  - Invalid events filtered (malformed JSON, missing project_id)
  - PII fields redacted (email, phone -> hashed or removed)
  - Timestamps normalized to UTC
  - insert_id deduplication applied
  - Schema: same as raw + server stamps

Stage 3: ENRICHED
  - Identity resolution applied (anon -> user)
  - Geo-IP lookup completed (country, city)
  - User-Agent parsed (device, browser, OS)
  - Session ID assigned
  - UTM attribution propagated (first-touch / last-touch)
  - Schema: raw + identity_resolved_distinct_id, session_id, geo_*, device_*

Stage 4: AGGREGATED
  - Rolled up to time buckets (1min, 1hr, 1day)
  - HyperLogLog sketches computed for unique users
  - Property value distributions computed
  - Funnel step completion counts
  - Retention grid updates
  - Schema: dimensional aggregates, not individual events
```

### 19.2 Schema-on-Read vs Schema-on-Write

```
+-----------------------+---------------------------+
| Schema-on-Write       | Schema-on-Read            |
+-----------------------+---------------------------+
| Define columns ahead  | Store JSON blob raw       |
| Strict type checking  | Parse at query time       |
| Fast reads            | Flexible schema evolution |
| Less storage (typed)  | More storage (verbose)    |
| Harder to add fields  | No migration needed       |
+-----------------------+---------------------------+

Analytics platform approach: HYBRID

Core fields: Schema-on-Write (event_name, distinct_id, timestamp)
  - Indexed, strongly typed, fast queries

Custom properties: Schema-on-Read (properties JSON blob)
  - Flexible: customers define their own event schemas
  - JSONExtract at query time: JSONExtractString(properties, 'product_id')
  - ClickHouse supports JSON path pushdown for performance

Property schema registry (optional):
  Customers can define schemas per event type
  Enables: type validation at ingestion, autocomplete in UI
  Storage: registered schemas in PostgreSQL
```

---

## 20. Scaling Strategy

### 20.1 Ingestion Layer Scaling

```
Collector service:
  - Stateless; scale horizontally with HPA (Kubernetes)
  - Target: 50K events/pod/sec
  - At 2M events/sec: 40 pods * 2 for HA = 80 pods
  - Auto-scale trigger: CPU > 60% or queue depth > 10K

Kafka scaling:
  - Add partitions to raw-events topic as throughput grows
  - Partition count = max_throughput / throughput_per_partition
  - At 2M events/sec / 50K per partition = 40 partitions
  - Brokers: 20 brokers for 40 partitions with replication factor 3
  - Tiered storage: Kafka -> S3 for infinite retention

Flink scaling:
  - Parallelism = partition count (40 task slots)
  - State backend: RocksDB (spills to disk, handles large state)
  - Checkpointing: every 30 seconds to S3 for fault tolerance
```

### 20.2 Storage Layer Scaling

```
ClickHouse scaling strategy:

Vertical scaling (per node):
  - More RAM: larger caches, faster GROUP BY
  - More CPU: faster vectorized computation
  - NVMe SSD: faster MergeTree compaction

Horizontal sharding:
  - Shard by project_id (tenant isolation)
  - Each shard has 2 replicas (fault tolerance)
  - Distributed table: fan-out reads across all shards
  - Add shards as storage grows: linear scale

Hot/Warm/Cold tiering:
  Hot (0-30 days):   Local NVMe SSD, ClickHouse cluster
  Warm (30-90 days): Attached EBS volumes, query on-demand
  Cold (90+ days):   Parquet on S3, query via ClickHouse S3 engine
  Archive (2+ years): Glacier, restored on request

Query caching:
  Redis: cache dashboard queries (TTL 60 seconds)
  Query hash: MD5(project_id + query_params + time_range_bucket)
  Hit rate target: 70%+ for standard dashboard queries
```

### 20.3 Multi-Tenancy Isolation

```
Tenant isolation strategies:

1. Shared cluster, logical isolation (default):
   - All tenants in same ClickHouse cluster
   - project_id in every WHERE clause
   - Partitioned by (project_id, date)
   - Row-level security via query middleware
   - Cost: cheap; Risk: noisy neighbor

2. Dedicated cluster per large tenant:
   - Enterprise customers with high query volume
   - Dedicated Kafka topic, ClickHouse shard
   - Complete data isolation
   - Cost: expensive; Risk: over-provisioned

3. Resource quotas (middle ground):
   - ClickHouse user quotas per project_id
   - Max concurrent queries: 10 per project
   - Max memory per query: 16 GB
   - Max query duration: 60 seconds
   - Rate limit on Collector API: per API key
```

---

## 21. Trade-offs

### 21.1 Key Design Trade-offs

| Decision             | Option A                 | Option B                      | Choice        | Reasoning                                                  |
| -------------------- | ------------------------ | ----------------------------- | ------------- | ---------------------------------------------------------- |
| Query engine         | ClickHouse               | BigQuery                      | ClickHouse    | Lower latency (<3s vs 5-30s), self-hosted, cost-controlled |
| Streaming            | Kafka + Flink            | Kinesis + Lambda              | Kafka + Flink | Higher throughput, stateful processing, no per-event cost  |
| Identity resolution  | Synchronous (in-request) | Asynchronous (post-ingestion) | Async         | Collector stays fast (<10ms); identity join offline        |
| Unique user counting | Exact COUNT DISTINCT     | HyperLogLog                   | HLL           | 1-2% error acceptable; 100x memory savings                 |
| Funnel computation   | Pre-computed             | On-demand                     | Hybrid        | Pre-compute common funnels; on-demand for ad-hoc           |
| Session boundaries   | Client-side              | Server-side                   | Server-side   | Consistent sessionization; clients can't be trusted        |
| Schema               | Fixed schema             | Dynamic JSON                  | Hybrid        | Core fields fixed; custom properties in JSON blob          |
| Sampling             | No sampling              | Progressive sampling          | Progressive   | UX: show result in 200ms vs 30s; accuracy on-demand        |

### 21.2 Consistency vs Availability

```
Analytics platform favors AVAILABILITY over CONSISTENCY (AP in CAP):

Reasons:
  - Losing an event is worse than showing slightly stale counts
  - Dashboard reads can tolerate 60-second staleness
  - Real-time exact counts less important than fast response

Accepted inconsistencies:
  - Dashboard event counts may lag by 1-2 minutes
  - Unique user counts are approximate (HLL ~1% error)
  - Funnel results computed on eventual-consistent snapshot
  - Deleted users may appear in reports for up to 24 hours

Guaranteed consistency:
  - Event ingestion: at-least-once (Kafka acks)
  - Deduplication: eventual via insert_id
  - Identity merges: eventually propagated to all queries
```

---

## 22. Comparison: Analytics Platforms

| Feature                  | Mixpanel                     | Amplitude                       | Google Analytics 4           | PostHog                           |
| ------------------------ | ---------------------------- | ------------------------------- | ---------------------------- | --------------------------------- |
| **Primary Focus**        | User behavior analytics      | Product analytics               | Web/app traffic              | Open-source product analytics     |
| **Funnel Analysis**      | Excellent (best-in-class)    | Excellent                       | Basic                        | Good                              |
| **Cohort Analysis**      | Good                         | Excellent (Journeys)            | Limited                      | Good                              |
| **Session Analysis**     | Limited                      | Limited                         | Excellent                    | Good                              |
| **Real-Time**            | Yes (< 1 min)                | Yes (< 1 min)                   | Yes (streaming)              | Yes (< 1 min)                     |
| **A/B Testing**          | Via Experiments              | Yes (built-in)                  | Google Optimize (deprecated) | Feature Flags + Experiments       |
| **SQL Access**           | No (proprietary query)       | Yes (Amplitude SQL)             | BigQuery export              | Yes (PostHog SQL)                 |
| **Data Ownership**       | Vendor holds data            | Vendor holds data               | Google holds data            | Self-hosted option                |
| **Privacy / GDPR**       | EU data residency            | EU data residency               | Data retention limits        | Full control (self-hosted)        |
| **Sampling**             | No sampling (<=1B events/mo) | Sampling above quota            | Heavy sampling (GA4)         | No sampling                       |
| **Warehouse Sync**       | Yes (Mixpanel -> BQ)         | Yes (Amplitude -> BQ/Snowflake) | Native BigQuery              | Yes (PostHog -> BQ/Snowflake)     |
| **Pricing Model**        | MTU-based                    | Monthly Tracked Users           | Free + 360 (enterprise)      | Events-based (generous free tier) |
| **SDK Support**          | JS, iOS, Android, server     | JS, iOS, Android, server        | gtag.js, Firebase            | JS, iOS, Android, 15+ SDKs        |
| **Offline Support**      | Client SDK queues            | Client SDK queues               | Basic buffering              | Client SDK queues                 |
| **Storage Architecture** | Proprietary columnar         | Snowflake-based                 | BigQuery                     | ClickHouse                        |
| **Best For**             | Startups, B2C apps           | Enterprise product teams        | Marketing/SEO teams          | Privacy-conscious, open-source    |

### 22.1 Query Language Comparison

```
Mixpanel (JQL - JavaScript Query Language):
  function main() {
    return Events({
      from_date: '2026-02-01',
      to_date: '2026-03-01',
      event_selectors: [{ event: 'Purchase Completed' }]
    }).groupByUser(['properties.country'], mixpanel.reducer.count());
  }

Amplitude (Amplitude SQL / Chart UI):
  SELECT user_id, count(*) as purchases
  FROM events
  WHERE event_type = 'Purchase Completed'
    AND event_time BETWEEN '2026-02-01' AND '2026-03-01'
  GROUP BY user_id
  HAVING purchases >= 2;

Google Analytics 4 (BigQuery SQL):
  SELECT event_name, COUNT(*) as count
  FROM `myproject.analytics_123456789.events_*`
  WHERE _TABLE_SUFFIX BETWEEN '20260201' AND '20260301'
    AND event_name = 'purchase'
  GROUP BY event_name;

PostHog (HogQL - ClickHouse-compatible SQL):
  SELECT properties.country, count() as events
  FROM events
  WHERE event = 'Purchase Completed'
    AND toDate(timestamp) BETWEEN '2026-02-01' AND '2026-03-01'
  GROUP BY properties.country
  ORDER BY events DESC;
```

---

## 23. Common Interview Follow-ups

**Q: How do you handle events that arrive out of order or late?**

A: Accept events with timestamps up to 24 hours in the past (configurable per project). Flink uses event-time processing with a watermark strategy: advance watermark to `max(event_time) - 5 minutes`. Events within the watermark window are processed normally; late events beyond the watermark are sent to a side output for delayed processing. ClickHouse partitions by event date, so late events insert into the correct partition. Pre-aggregated materialized views are re-computed for affected time buckets via a delayed refresh job.

---

**Q: How does the identity graph scale to 100M users?**

A: The identity graph is a key-value store (Redis Cluster) with 3 shard keys: `anon:{project}:{anon_id}`, `device:{project}:{device_id}`, and `user:{project}:{user_id}`. At 100M users with 2 devices average each, we have 300M keys. Each key is ~100 bytes -> 30 GB total, easily fits in Redis (3 nodes \* 64 GB). For very large enterprises, we use a persistent graph store (Apache TinkerPop / Amazon Neptune) for complex multi-hop queries, with Redis as a fast lookup cache.

---

**Q: How do you compute funnels efficiently at scale?**

A: Three strategies depending on funnel complexity. For simple 3-step funnels with common events, use pre-computed materialized views updated every hour. For ad-hoc funnels, use ClickHouse window functions with `windowFunnel()` built-in: `SELECT windowFunnel(604800)(event_time, event='A', event='B', event='C') FROM events WHERE project_id=123 GROUP BY distinct_id`. This processes events per-user in a single table scan. For very large datasets (>30 day ranges), use approximate bitmaps: represent each step's user set as RoaringBitmap, compute intersection for conversion count. Bitmap intersection on 100M bits is microseconds.

---

**Q: How do you prevent one noisy tenant from affecting others?**

A: Multi-layer isolation: (1) Rate limiting at the Collector using a token bucket per API key (configurable per plan tier). (2) Kafka topics partitioned by project_id with dedicated consumer groups per large tenant. (3) ClickHouse query quotas per user: max_concurrent_queries=10, max_memory_usage=16GB, max_execution_time=60s. (4) Query queuing: large tenants get their own query queue, small tenants share a pool. (5) For enterprise SLA customers, dedicated ClickHouse shards with no sharing.

---

**Q: How does GDPR deletion work without breaking pre-aggregated data?**

A: Deletion operates at two levels. For raw events: we use pseudonymous IDs in the event store; deleting the identity map entry makes the user's events unresolvable to PII without destroying the aggregate data. For pre-aggregated counts: counts do not contain PII, so they are retained. The count may be off by ±1 user after deletion, which is acceptable. For user profiles with PII traits: hard delete from the user_profiles table and identity graph within 24 hours. For large-scale deletion requests (e.g., company-wide data purge), ClickHouse ALTER TABLE DETACH PARTITION for the user's date partitions, then DROP.

---

**Q: How do you ensure exactly-once event processing?**

A: True exactly-once is expensive; we use at-least-once with idempotent deduplication. Clients include a unique `insert_id` per event (UUID v7, client-generated). Flink deduplicates using a Bloom filter (layer 1) and Redis SETNX (layer 2) within a 24-hour window. ClickHouse ReplacingMergeTree ensures the final stored copy is unique by `(project_id, insert_id)` - though multiple copies may exist briefly and are collapsed at merge time. Queries use `FINAL` modifier or `SELECT DISTINCT insert_id` for exact dedup at read time.

---

**Q: How do you design the SDK to minimize impact on app performance?**

A: The SDK runs on a background thread/queue to never block the main thread. JavaScript SDK uses a Web Worker or requestIdleCallback for batching. Events are enqueued in memory (O(1) operation from the caller's perspective) and flushed asynchronously. Payload is Gzip-compressed before sending (80% size reduction). Retry logic has exponential backoff with jitter to avoid thundering herd. The in-memory queue is capped at 500 events; if full, old events are dropped. Disk-based offline queue is used only for mobile apps, not web. Total SDK footprint: <15 KB gzipped for JS, <500 KB binary for iOS/Android.

---

**Q: What is your strategy for hot vs cold data?**

A: Three-tier storage: Hot (0-30 days) in ClickHouse on NVMe SSDs for sub-3-second queries; Warm (30-90 days) in ClickHouse on cheaper EBS volumes with slightly slower queries (5-15 seconds); Cold (90+ days) as Parquet files on S3 queryable via ClickHouse's S3 engine or Trino/Athena for one-off historical analyses. TTL rules in ClickHouse automatically move partitions between tiers based on data age. Users are shown query time estimates before running cold queries ("This query covers cold storage and may take 30-60 seconds"). For self-serve warehouse export, we sync raw Parquet to the customer's BigQuery/Snowflake at no query cost.

---

**Q: How do you handle A/B test assignment consistency across devices?**

A: Assignment is deterministic based on `hash(user_id + experiment_id) % 100`. Any device logged into the same user account gets the same variant. For anonymous users (pre-login), assignment is based on `hash(anonymous_id + experiment_id) % 100` and cached in localStorage/cookie. On login (identity resolution), if the user was previously assigned in another device/session, we check for conflict: if same experiment, no-op (same bucket). If they were in control on web and treatment on mobile (rare), we keep the oldest assignment. Assignments are stored server-side in Redis with TTL 30 days; after TTL, re-assign deterministically (same result for same user_id).
