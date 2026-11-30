# Data Model Design for System Design Interviews

This topic covers **how to design data models** for the 43 system design problems. Each file provides:

- **Table Responsibilities** -- what each table stores and why it exists
- **Detailed Field Descriptions** -- every field with its type and purpose
- **ER Diagrams** -- Mermaid entity-relationship diagrams & interactive visualizers showing table relationships
- **Data Flow** -- step-by-step description of how data moves through the tables

## Why Data Models Matter in Interviews

Data model design reveals your understanding of:

1. **Entity identification** -- what are the core objects in the system?
2. **Relationship modeling** -- 1:1, 1:N, N:M between entities
3. **Storage engine selection** -- PostgreSQL vs Cassandra vs Redis vs ClickHouse
4. **Consistency trade-offs** -- strong consistency for payments, eventual for feeds
5. **Access pattern optimization** -- partition keys, indexes, denormalization

## Problem Index

### Tier 1 -- Most Frequently Asked

| #   | Problem                                         | Key Data Model Concepts                                         |
| --- | ----------------------------------------------- | --------------------------------------------------------------- |
| 01  | [URL Shortener](./01-URL-SHORTENER.md)          | Hash-based dedup, analytics partitioning                        |
| 02  | [Rate Limiter](./02-RATE-LIMITER.md)            | Redis counters, token bucket state                              |
| 03  | [Chat System](./03-CHAT-SYSTEM.md)              | Cassandra partitioning by conversation, message status tracking |
| 04  | [News Feed](./04-NEWS-FEED.md)                  | Fan-out cache (Redis sorted sets), follow graph                 |
| 05  | [Notification System](./05-NOTIFICATION-SYSTEM.md) | Multi-channel preferences, delivery log, idempotency         |
| 06  | [Distributed Cache](./06-DISTRIBUTED-CACHE.md)  | Hash slots, consistent hashing ring topology                    |

### Tier 2 -- Common

| #   | Problem                                             | Key Data Model Concepts                                 |
| --- | --------------------------------------------------- | ------------------------------------------------------- |
| 07  | [Search Autocomplete](./07-SEARCH-AUTOCOMPLETE.md)  | Trie structure, frequency aggregation                   |
| 08  | [Video Streaming](./08-VIDEO-STREAMING.md)          | Multi-resolution encodings, watch history (time-series) |
| 09  | [Message Queue](./09-MESSAGE-QUEUE.md)              | Append-only log segments, consumer offset tracking      |
| 10  | [Key-Value Store](./10-KEY-VALUE-STORE.md)          | Vector clocks for versioning, ring topology             |
| 11  | [Web Crawler](./11-WEB-CRAWLER.md)                  | URL frontier with priority, content dedup (SimHash)     |
| 12  | [Proximity Service](./12-PROXIMITY-SERVICE.md)      | Geohash indexing, spatial queries                       |

### Tier 3 -- Important

| #   | Problem                                             | Key Data Model Concepts                                |
| --- | --------------------------------------------------- | ------------------------------------------------------ |
| 13  | [RAG & LLM Serving](./13-RAG-LLM-SERVING.md)        | Vector embeddings, chunk-document hierarchy            |
| 14  | [ML Recommendation](./14-ML-RECOMMENDATION.md)      | Feature store (online/offline), interaction events     |
| 15  | [Payment System](./15-PAYMENT-SYSTEM.md)            | Double-entry ledger, payment state machine             |
| 16  | [Google Maps](./16-GOOGLE-MAPS.md)                  | Road graph (nodes/edges), map tile hierarchy           |
| 17  | [Ride-Sharing](./17-RIDE-SHARING.md)                | Real-time geo index (Redis GEOSEARCH), trip state machine |
| 18  | [Distributed Logging](./18-DISTRIBUTED-LOGGING.md)  | Time-series metrics, trace spans, log events           |

### Tier 4 -- Specialized

| #   | Problem                                                      | Key Data Model Concepts                                  |
| --- | ------------------------------------------------------------ | -------------------------------------------------------- |
| 19  | [Unique ID Generator](./19-UNIQUE-ID-GENERATOR.md)           | Snowflake bit layout, worker lease coordination          |
| 20  | [Collaborative Editor](./20-COLLABORATIVE-EDITOR.md)         | Append-only ops log, periodic snapshots                  |
| 21  | [Object Storage](./21-OBJECT-STORAGE.md)                     | Bucket/object metadata, multipart upload, erasure coding |
| 22  | [Task Scheduler](./22-DISTRIBUTED-TASK-SCHEDULER.md)         | Workflow DAG, task queues, event sourcing                |
| 23  | [AI Agent Orchestration](./23-AI-AGENT-ORCHESTRATION.md)     | ReAct step logging, vector memory, tool registry         |
| 24  | [Event Sourcing & CQRS](./24-EVENT-SOURCING-CQRS.md)         | Immutable event store, read projections, snapshots       |

### Tier 5 -- Infrastructure

| #   | Problem                                                      | Key Data Model Concepts                                      |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| 25  | [CDN](./25-CONTENT-DELIVERY-NETWORK.md)                      | 3-tier cache entries, POP topology, routing rules            |
| 26  | [E-commerce Inventory](./26-ECOMMERCE-INVENTORY.md)          | TTL-based reservations, optimistic locking, price snapshots  |
| 27  | [Auth & SSO](./27-AUTH-SSO-SYSTEM.md)                        | OAuth flows (codes/tokens/sessions), RBAC, MFA credentials   |
| 28  | [Ad Serving & RTB](./28-AD-SERVING-RTB.md)                   | Campaign hierarchy, ClickHouse event tables, budget counters |

### Tier 6 -- Business Domain

| #   | Problem                                                | Key Data Model Concepts                                   |
| --- | ------------------------------------------------------ | --------------------------------------------------------- |
| 29  | [Booking & Reservation](./29-BOOKING-RESERVATION.md)   | Per-date availability, hold TTL, pricing rules            |
| 30  | [Food Delivery](./30-FOOD-DELIVERY.md)                 | 3-party coordination, driver geo-matching, split payouts  |
| 31  | [Search Engine](./31-SEARCH-ENGINE.md)                 | Inverted index, term dictionary (FST), immutable segments |
| 32  | [Analytics Platform](./32-ANALYTICS-PLATFORM.md)       | Identity graph, HyperLogLog uniques, pre-aggregation      |
| 33  | [Marketplace](./33-MARKETPLACE.md)                     | Escrow payments, bilateral reviews, category hierarchy    |

### Tier 7 -- Platform & SaaS

| #   | Problem                                                  | Key Data Model Concepts                                    |
| --- | -------------------------------------------------------- | ---------------------------------------------------------- |
| 34  | [Content Moderation](./34-CONTENT-MODERATION.md)         | ML pipeline + human review queue, perceptual hashing       |
| 35  | [Digital Wallet](./35-DIGITAL-WALLET.md)                 | Double-entry bookkeeping, append-only ledger, idempotency  |
| 36  | [API Gateway](./36-API-GATEWAY.md)                       | Route config, circuit breaker state, rate limit counters   |
| 37  | [Subscription Billing](./37-SUBSCRIPTION-BILLING.md)     | Plan/price separation, metered usage, dunning retry        |
| 38  | [Multi-Tenant SaaS](./38-MULTI-TENANT-SAAS.md)           | RLS isolation, per-tenant config, usage quotas             |
| 39  | [Feature Flags](./39-FEATURE-FLAGS.md)                   | Local SDK evaluation, targeting rules, experiment tracking |

### Tier 8 -- Vertical Applications

| #   | Problem                                              | Key Data Model Concepts                                          |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------- |
| 40  | [CMS](./40-CMS.md)                                   | User-defined content types, version history, locale-aware fields |
| 41  | [Ticketing System](./41-TICKETING-SYSTEM.md)         | SLA tracking, skill-based routing, automation rules              |
| 42  | [Loyalty & Rewards](./42-LOYALTY-REWARDS.md)         | FIFO lot expiration, append-only ledger, tier qualification      |
| 43  | [E-Learning Platform](./43-ELEARNING-PLATFORM.md)    | Course hierarchy, HLS video assets, progress tracking            |

## Cross-Cutting Patterns

| Pattern                          | Used In                                                                                                                                                                                                            | Purpose                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| **Double-entry ledger**          | [15](./15-PAYMENT-SYSTEM.md), [35](./35-DIGITAL-WALLET.md), [42](./42-LOYALTY-REWARDS.md)                                                                                                                          | Financial accuracy, audit trail             |
| **Append-only log**              | [09](./09-MESSAGE-QUEUE.md), [20](./20-COLLABORATIVE-EDITOR.md), [24](./24-EVENT-SOURCING-CQRS.md), [35](./35-DIGITAL-WALLET.md), [42](./42-LOYALTY-REWARDS.md)                                                    | Immutability, replay, audit                 |
| **Optimistic locking (version)** | [26](./26-ECOMMERCE-INVENTORY.md), [29](./29-BOOKING-RESERVATION.md), [35](./35-DIGITAL-WALLET.md), [42](./42-LOYALTY-REWARDS.md)                                                                                  | Concurrent write safety without locks       |
| **Idempotency key**              | [05](./05-NOTIFICATION-SYSTEM.md), [15](./15-PAYMENT-SYSTEM.md), [26](./26-ECOMMERCE-INVENTORY.md), [29](./29-BOOKING-RESERVATION.md), [33](./33-MARKETPLACE.md), [35](./35-DIGITAL-WALLET.md), [37](./37-SUBSCRIPTION-BILLING.md), [42](./42-LOYALTY-REWARDS.md) | Exactly-once semantics |
| **FIFO lot tracking**            | [42](./42-LOYALTY-REWARDS.md)                                                                                                                                                                                      | Points/inventory expiration                 |
| **Snowflake IDs**                | [03](./03-CHAT-SYSTEM.md), [04](./04-NEWS-FEED.md), [08](./08-VIDEO-STREAMING.md), [19](./19-UNIQUE-ID-GENERATOR.md)                                                                                               | Sortable distributed unique IDs             |
| **Geohash / geo-index**          | [12](./12-PROXIMITY-SERVICE.md), [17](./17-RIDE-SHARING.md), [30](./30-FOOD-DELIVERY.md)                                                                                                                           | Spatial proximity queries                   |
| **Redis sorted sets**            | [04](./04-NEWS-FEED.md), [07](./07-SEARCH-AUTOCOMPLETE.md)                                                                                                                                                         | Ranked feeds, leaderboards                  |
| **Cassandra time-series**        | [03](./03-CHAT-SYSTEM.md), [08](./08-VIDEO-STREAMING.md), [17](./17-RIDE-SHARING.md), [18](./18-DISTRIBUTED-LOGGING.md)                                                                                            | High-write append, time-ordered reads       |
| **ClickHouse columnar**          | [18](./18-DISTRIBUTED-LOGGING.md), [28](./28-AD-SERVING-RTB.md), [32](./32-ANALYTICS-PLATFORM.md)                                                                                                                  | Analytics aggregation at scale              |
| **Vector embeddings**            | [13](./13-RAG-LLM-SERVING.md), [14](./14-ML-RECOMMENDATION.md), [23](./23-AI-AGENT-ORCHESTRATION.md)                                                                                                               | Semantic similarity search                  |
| **TTL-based holds**              | [26](./26-ECOMMERCE-INVENTORY.md), [29](./29-BOOKING-RESERVATION.md)                                                                                                                                               | Temporary resource reservation              |
| **State machine**                | [15](./15-PAYMENT-SYSTEM.md), [17](./17-RIDE-SHARING.md), [26](./26-ECOMMERCE-INVENTORY.md), [30](./30-FOOD-DELIVERY.md), [37](./37-SUBSCRIPTION-BILLING.md)                                                       | Lifecycle management with valid transitions |
| **Row-level security**           | [38](./38-MULTI-TENANT-SAAS.md)                                                                                                                                                                                    | Multi-tenant data isolation                 |

## Study Approach

1. **Start with Tier 1-2** -- these are asked most frequently
2. **For each problem**, understand the core entities first, then relationships
3. **Draw the ER diagram** from memory before checking the reference
4. **Trace the data flow** end-to-end for each major operation
5. **Know the storage engine** choice and why (SQL vs NoSQL vs in-memory)
6. **Identify cross-cutting patterns** -- interviewers love when you reference similar solutions from other systems
