# Data Model: Analytics Platform (Mixpanel/Amplitude)

A product analytics platform ingests billions of user events, resolves user identities across devices, and enables querying patterns like funnels, retention, and cohort analysis. The data model is optimized for append-heavy writes with ClickHouse's columnar engine, uses Redis for real-time identity resolution, and pre-aggregates common metrics to serve dashboards without scanning raw events. The core challenge is linking anonymous activity (before login) to identified users (after login) across multiple devices.

---

## High-Level Architecture

```mermaid
graph TD
    WebSDK[Web SDK]
    iOSSDK[iOS SDK]
    AndroidSDK[Android SDK]

    subgraph Ingestion Layer
        Collector[Collector / Validator]
        Kafka[Kafka]
    end

    subgraph Stream Processing
        StreamProc[Stream Processor]
        IdentityRes[Identity Resolution]
        Sessionizer[Sessionization]
        Dedup[Deduplication]
    end

    subgraph Data Stores
        ClickHouse[(ClickHouse<br/>events + profiles<br/>+ aggregates)]
        Redis[(Redis<br/>Identity Graph)]
    end

    subgraph Query Layer
        QuerySvc[Query Service]
        Dashboard[Dashboard / API]
    end

    WebSDK --> Collector
    iOSSDK --> Collector
    AndroidSDK --> Collector
    Collector -- Enrich: geo, device --> Kafka
    Kafka --> StreamProc
    StreamProc --> IdentityRes
    IdentityRes --> Redis
    StreamProc --> Sessionizer
    StreamProc --> Dedup
    StreamProc --> ClickHouse
    ClickHouse --> QuerySvc
    QuerySvc --> Dashboard
```

---

## Table Responsibilities

| Table                      | Purpose                                                         | Storage                                 | Key Characteristic                                                  |
| -------------------------- | --------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------- |
| **events**                 | Immutable raw product telemetry (`page_view`, `checkout`, etc.) | ClickHouse (`ReplacingMergeTree`)       | Columnar compression (10-100x), ordered for funnel/retention scans  |
| **identity_graph**         | Maps `anonymous_id` and `device_id` to canonical `distinct_id`  | Redis (hot) + ClickHouse (durable)      | Sub-millisecond lookup in stream processor on every ingested event  |
| **user_profiles**          | Latest user traits, cohort `first_seen_at`, and `anonymous_ids` | ClickHouse (`ReplacingMergeTree`)       | Deduplicated on `(project_id, distinct_id)` during background merge |
| **event_counts_minutely**  | Continuous rollups of event counts + HyperLogLog unique sketches| ClickHouse (`AggregatingMergeTree` MV)  | Serves `< 100ms` dashboard time-series queries without raw scans    |
| **experiment_assignments** | Variant exposure logs and goal conversion status per user       | ClickHouse (`ReplacingMergeTree`)       | Powers A/B conversion rates and statistical significance engines    |

---

## Detailed Field Descriptions

### events (ClickHouse `ReplacingMergeTree`)

| Column          | Type                    | Constraints / Engine Key                                       | Why It Exists                                                                                           |
| --------------- | ----------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| project_id      | UUID                    | Partition/Sorting key #1                                       | Hard multi-tenant isolation prefix so every customer query prunes other tenants' granules immediately.  |
| event_name      | LowCardinality(String)  | Sorting key #2                                                 | Dictionary-encoded action name; placing it early in `ORDER BY` skips 99% of data on funnel queries.     |
| distinct_id     | String                  | Sorting key #3                                                 | Canonical user identifier (resolved via `identity_graph`) grouping cross-device user journeys.          |
| event_time      | DateTime64(3)           | Partitioned `toYYYYMM(event_time)`, Sorting key #4             | Client-side business timestamp (clock-skew adjusted) used for funnels, retention, and late events.      |
| insert_id       | String                  | Sorting key #5 (dedup key)                                     | Client-generated UUID dropped in stream dedup and collapsed by `ReplacingMergeTree` on SDK retries.     |
| anonymous_id    | String                  | NOT NULL                                                       | Pre-login SDK cookie/install UUID preserved so pre-login events can be stitched retroactively.          |
| device_id       | String                  | NOT NULL                                                       | Hardware/browser identifier linking multiple anonymous sessions on the same device.                     |
| session_id      | UUID                    | Assigned by Streamizer                                         | Groups events separated by `<= 30` minutes of inactivity for session-duration and bounce metrics.       |
| properties_json | Map(String, String)     | Columnar dynamic sub-columns                                   | Arbitrary customer event properties (`plan`, `cart_value`) without per-tenant schema migrations.        |
| country / city  | LowCardinality(String)  | Enriched at Collector                                          | Derived from client IP at ingest (IP discarded afterward if privacy mode enabled).                      |
| device_info     | String (JSON)           | Enriched from User-Agent                                       | OS, browser, app version, and screen dimensions for platform breakdown charts.                          |

**Why `ORDER BY (project_id, event_name, distinct_id, event_time, insert_id)` in ClickHouse?** Unlike OLTP databases that create B-tree indexes per column, ClickHouse physically sorts columnar blocks on disk by the sorting key and keeps a sparse primary index in RAM (1 mark per 8,192 rows). Putting `(project_id, event_name, distinct_id)` first lets both single-event trends and per-user funnel window functions stream contiguous compressed blocks sequentially.

### identity_graph (Redis + ClickHouse) & user_profiles (ClickHouse)

| Column                         | Type             | Constraints                     | Why It Exists                                                                                           |
| ------------------------------ | ---------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| identity_graph.project_id      | UUID             | PK (composite)                  | Prevents `anonymous_id` collisions or cross-project identity leakage.                                   |
| identity_graph.alias_id        | STRING           | PK (composite, Redis Hash key)  | Either `anonymous_id` or `device_id` looked up on every incoming event in `< 1ms`.                      |
| identity_graph.distinct_id     | STRING           | NOT NULL                        | Canonical authenticated `user_id` written when the SDK fires `identify(user_id)`.                       |
| identity_graph.linked_at       | TIMESTAMP        | NOT NULL                        | Audit timestamp used to bound retroactive backfills of recent pre-login events.                         |
| user_profiles.project_id       | UUID             | PK (composite)                  | Tenant namespace.                                                                                       |
| user_profiles.distinct_id      | String           | PK (composite)                  | Canonical user profile key.                                                                             |
| user_profiles.anonymous_ids    | `Array(String)`  | NOT NULL                        | All known device/anonymous aliases merged into this profile.                                            |
| user_profiles.traits_json      | String (JSON)    | Merged on `identify`            | Latest mutable user attributes (`tier = "enterprise"`, `company = "Acme"`) for cohort filtering.        |
| user_profiles.first_seen_at    | DateTime64(3)    | Immutable once set              | Anchors Week-0 acquisition cohorts for N-week retention matrices.                                       |
| user_profiles.last_seen_at     | DateTime64(3)    | Updated by stream processor     | Powers DAU/WAU/MAU stickiness and churn-risk cohorts.                                                   |
| user_profiles.total_events     | UInt64           | Monotonic counter               | Power-user segmentation metric.                                                                         |

### event_counts_minutely (`AggregatingMergeTree`) & experiment_assignments

| Column                                | Type                                       | Constraints                  | Why It Exists                                                                                           |
| ------------------------------------- | ------------------------------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| event_counts_minutely.project_id      | UUID                                       | PK (composite)               | Tenant partition prefix.                                                                                |
| event_counts_minutely.event_name      | LowCardinality(String)                     | PK (composite)               | Pre-aggregated event type.                                                                              |
| event_counts_minutely.minute_bucket   | DateTime                                   | PK (composite)               | `toStartOfMinute(event_time)`; supports rolling up to hourly/daily/monthly in milliseconds.             |
| event_counts_minutely.count           | `SimpleAggregateFunction(sum, UInt64)`     | Incremental sum              | Exact event count merged automatically even when late-arriving offline mobile events land days later.   |
| event_counts_minutely.unique_users    | `AggregateFunction(uniqHLL12, String)`     | 12 KB HyperLogLog sketch     | Unionable HLL sketch: merging 30 days of minute buckets yields unique monthly users without raw scans!  |
| experiment_assignments.project_id     | UUID                                       | PK (composite)               | Tenant namespace.                                                                                       |
| experiment_assignments.experiment_id  | UUID                                       | PK (composite)               | Experiment identifier.                                                                                  |
| experiment_assignments.distinct_id    | String                                     | PK (composite)               | Exposed user.                                                                                           |
| experiment_assignments.variant_key    | LowCardinality(String)                     | NOT NULL                     | Assigned bucket (`control`, `treatment_a`).                                                             |
| experiment_assignments.assigned_at    | DateTime64(3)                              | NOT NULL                     | Exposure timestamp; conversions are only counted if `conversion_time >= assigned_at`.                   |
| experiment_assignments.converted      | Boolean                                    | DEFAULT false                | Flipped to `true` when the user emits the experiment's target goal event.                               |
| experiment_assignments.converted_at   | Nullable(DateTime64(3))                    | NULLABLE                     | Time-to-convert metric for survival/experiment analysis.                                                |

---

## ER Diagram

```mermaid
erDiagram
    identity_graph ||..o{ events : "resolves anonymous_id to distinct_id"
    user_profiles ||--o{ events : "groups journey by (project_id, distinct_id)"
    events ||..o{ event_counts_minutely : "materialized view aggregates count + HLL"
    user_profiles ||--o{ experiment_assignments : "tracks variant exposure and conversion"

    events {
        UUID project_id PK
        VARCHAR event_name PK
        STRING distinct_id PK
        TIMESTAMP event_time PK
        STRING insert_id PK
        STRING anonymous_id
        STRING device_id
        UUID session_id
        MAP properties_json
        VARCHAR country
        VARCHAR city
        JSONB device_info
    }
    identity_graph {
        UUID project_id PK
        STRING alias_id PK
        STRING distinct_id
        TIMESTAMP linked_at
    }
    user_profiles {
        UUID project_id PK
        STRING distinct_id PK
        ARRAY anonymous_ids
        JSONB traits_json
        TIMESTAMP first_seen_at
        TIMESTAMP last_seen_at
        BIGINT total_events
    }
    event_counts_minutely {
        UUID project_id PK
        VARCHAR event_name PK
        TIMESTAMP minute_bucket PK
        BIGINT count
        HLL_SKETCH unique_users
    }
    experiment_assignments {
        UUID project_id PK
        UUID experiment_id PK
        STRING distinct_id PK
        VARCHAR variant_key
        TIMESTAMP assigned_at
        BOOLEAN converted
        TIMESTAMP converted_at
    }
```

---

## Data Flow

1. **Client SDK sends event** -- The SDK (web, iOS, Android) captures a user action and sends it to the collector endpoint with anonymous_id, device_id, event_name, properties, and a client-generated insert_id. Events are batched and sent every 10-30 seconds.

2. **Collector validates and enriches** -- The collector server:

   - Validates the event schema (required fields, types)
   - Performs geo-IP lookup to derive country/region/city
   - Parses user agent for device_info
   - Adjusts event_time for obvious clock skew (rejects events from the future)
   - Writes the event to Kafka for downstream processing

3. **Identity resolution** -- The stream processor queries the `identity_graph` in Redis:

   - If anonymous_id has a mapping, set distinct_id to the mapped value
   - If no mapping exists, use anonymous_id as a temporary distinct_id
   - When an `identify` call arrives (linking anonymous_id to a known user), update Redis and retroactively update recent events

4. **Sessionization** -- The stream processor groups events into sessions:

   - Events from the same distinct_id within 30 minutes of inactivity are assigned the same session_id
   - A gap of >30 minutes starts a new session
   - This is computed in the stream processor, not in the database

5. **Deduplication** -- Events with duplicate (project_id, insert_id) are dropped. This handles SDK retries. ClickHouse's ReplacingMergeTree provides eventual deduplication during compaction as a safety net.

6. **Write to ClickHouse** -- Deduplicated, enriched events are batch-inserted into the `events` table. ClickHouse handles millions of inserts per second with columnar compression.

7. **User profile update** -- The stream processor updates `user_profiles`:

   - Update last_seen_at and total_events
   - Merge new traits from `identify` or `set_profile` calls
   - Add newly discovered anonymous_ids to the array
   - ClickHouse ReplacingMergeTree handles deduplication on (project_id, distinct_id)

8. **Pre-aggregation** -- Materialized views in ClickHouse continuously aggregate new events into `event_counts_minutely`:

   - Group by (project_id, event_name, minute_bucket)
   - Increment count
   - Merge into unique_users HyperLogLog sketch
   - AggregatingMergeTree merges partial aggregates during background compaction

9. **Experiment tracking** -- When a user is assigned to an experiment variant, an `experiment_assignments` row is written. When the user completes the conversion goal (detected from events), converted=true and converted_at are set.

10. **Query service** -- Analysts and dashboards query the data:
    - **Simple metrics** (event counts, unique users): query event_counts_minutely
    - **Funnels** (step 1 → step 2 → step 3 conversion): query raw events, window-function by distinct_id
    - **Retention** (% of users who return in week 2, 3, 4): query events grouped by first_seen cohort
    - **Cohort analysis**: query user_profiles for trait-based segments, then join with events
    - **Experiment results**: query experiment_assignments, compute conversion rate per variant, run statistical significance test

### Event Ingestion Pipeline

```mermaid
flowchart TD
    A[SDK captures user action] --> B[Batch events every 10-30s]
    B --> C[Send to Collector endpoint]
    C --> D[Validate schema]
    D --> E[Geo-IP lookup]
    E --> F[Parse user agent]
    F --> G[Adjust clock skew]
    G --> H[Write to Kafka]
    H --> I[Stream Processor]
    I --> J[Query Redis Identity Graph]
    J --> K{anonymous_id<br/>mapped?}
    K -- Yes --> L[Set distinct_id from mapping]
    K -- No --> M[Use anonymous_id<br/>as temporary distinct_id]
    L --> N[Assign session_id<br/>30-min inactivity window]
    M --> N
    N --> O{Duplicate<br/>insert_id?}
    O -- Yes --> P[Drop event]
    O -- No --> Q[Batch insert to ClickHouse]
    Q --> R[Update user_profiles]
    Q --> S[Materialized view updates<br/>event_counts_minutely]
```

### Identity Resolution Flow

```mermaid
flowchart TD
    A[identify call arrives:<br/>anonymous_id + user_id] --> B[Store in Redis:<br/>anonymous_id -> user_id]
    B --> C[Store in Redis:<br/>device_id -> user_id]
    C --> D[Retroactively update<br/>recent events]
    D --> E[Add anonymous_id to<br/>user_profiles.anonymous_ids array]

    F[New event arrives] --> G[Look up anonymous_id in Redis]
    G --> H{Mapping exists?}
    H -- Yes --> I[Resolve to canonical distinct_id]
    H -- No --> J[Use anonymous_id as distinct_id]

    K[Same user logs in on Device B] --> L[Store anonymous_id_B -> user_id]
    L --> M[Events from both devices<br/>now attributed to same user]
```

---

## Interview Discussion Points

**Q: Why ClickHouse instead of Postgres or BigQuery?**
ClickHouse is purpose-built for analytics: columnar storage compresses 10-100x, vectorized query execution scans billions of rows in seconds, and MergeTree engines handle millions of inserts per second without write amplification. Postgres would collapse under this write volume. BigQuery works but has query latency (seconds, not milliseconds) and cost-per-query pricing that becomes expensive for interactive dashboards.

**Q: How does identity resolution handle merging two identified users?**
If user_123 and user_456 turn out to be the same person (e.g., same email detected), you perform an identity merge: choose a canonical ID, update all identity_graph mappings, and asynchronously update historical events. This is the hardest part of identity resolution and can create cascading merges.

**Q: Why HyperLogLog instead of exact unique counts?**
For a query like "unique users who viewed the homepage in the last 30 days," exact counting requires holding all distinct_ids in memory (potentially millions). HLL provides ~2% accuracy with 12 KB. For dashboard-level analytics, this is more than sufficient. When exact counts are needed (e.g., billing), use exact COUNT(DISTINCT) on smaller result sets.

**Q: How do you handle late-arriving events?**
Events can arrive hours or days late (mobile app in offline mode). The event_time (client timestamp) is used for analytics queries, not the insertion time. Pre-aggregated tables need to handle re-aggregation: when a late event arrives for a past minute_bucket, the aggregate is updated. AggregatingMergeTree handles this naturally by merging partial aggregates.

**Q: How do you ensure data freshness for dashboards?**
The pipeline is real-time: events flow through Kafka → stream processor → ClickHouse with end-to-end latency of 1-5 seconds. Pre-aggregated tables are updated continuously via materialized views. Dashboard queries hit pre-aggregated tables for <100ms response times.
