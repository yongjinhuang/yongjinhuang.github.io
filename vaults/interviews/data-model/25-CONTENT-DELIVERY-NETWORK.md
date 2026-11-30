# Data Model: Content Delivery Network (Cloudflare)

A CDN accelerates content delivery by caching content at edge locations close to users. The data model must capture content metadata, cache state across hundreds of edge POPs (Points of Presence), routing rules, and origin server health. The tiered caching architecture (L1 edge, L2 regional, origin shield) is a key design choice that reduces origin load.

## High-Level Architecture

```mermaid
graph TD
    User[User / Browser] -->|DNS Query| GeoDNS[GeoDNS / Anycast BGP]
    GeoDNS --> L1[L1 Edge POP<br/>Closest to user]

    subgraph CDN Tiered Cache
        L1 -->|Cache Miss| L2[L2 Regional POP<br/>Aggregates L1 misses]
        L2 -->|Cache Miss| Shield[Origin Shield POP<br/>Last cache layer]
    end

    Shield -->|Cache Miss| Origin[Origin Server]

    L1 -->|Cache Hit| User
    L2 -->|Cache Hit| L1
    Shield -->|Cache Hit| L2

    Admin[Customer / Admin] --> RulesAPI[Routing Rules API]
    RulesAPI --> ConfigDB[(PostgreSQL<br/>routing_rules, origins,<br/>content_objects)]

    Admin -->|Purge Request| PurgeAPI[Purge API]
    PurgeAPI --> L1
    PurgeAPI --> L2
    PurgeAPI --> Shield
```

---

## Table Responsibilities

| Table                  | Purpose                                                    | Storage                           | Key Characteristic                                            |
| ---------------------- | ---------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------- |
| **origins**            | Customer upstream server endpoints and health status       | PostgreSQL (replicated to edge)   | Active health-check state drives origin failover/stale serve  |
| **routing_rules**      | Ordered host/path matching rules and cache behavior        | PostgreSQL (replicated to edge)   | Evaluated locally in memory at every L1 POP in priority order |
| **content_objects**    | Canonical asset metadata, TTLs, tags, and `purge_version`  | Control-plane DB + edge gossip    | Monotonic `purge_version` powers lazy global invalidation     |
| **edge_pops**          | Topology of L1 edge, L2 regional, and origin shield POPs   | PostgreSQL (config state)         | Defines the 3-tier cache hierarchy and Anycast BGP prefixes   |
| **edge_cache_entries** | Per-POP cached object index (RAM + NVMe byte ranges)       | Local POP memory + NVMe SSD       | Autonomous per-POP eviction (LRU/TinyLFU), zero global locks  |

---

## Detailed Field Descriptions

### origins (PostgreSQL)

| Column               | Type                 | Constraints                  | Why It Exists                                                                                           |
| -------------------- | -------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| origin_id            | UUID                 | PK                           | Unique upstream origin server group identifier.                                                         |
| customer_id          | UUID                 | NOT NULL, INDEX              | Multi-tenant owner of the domain/zone configuration.                                                    |
| hostname             | VARCHAR(255)         | NOT NULL                     | Upstream origin DNS name or IP (e.g., `origin.shop.example.com`).                                       |
| port                 | INT                  | NOT NULL, DEFAULT 443        | Upstream TCP/QUIC port.                                                                                 |
| protocol             | ENUM('http', 'https')| NOT NULL                     | Enforces TLS encryption between the origin shield and customer origin.                                  |
| origin_shield_pop_id | VARCHAR(16)          | FK -> edge_pops.pop_id       | Designates the single POP closest to the origin that collapses L2 cache misses into 1 origin fetch.     |
| health_check_path    | VARCHAR(255)         | NOT NULL, DEFAULT `'/healthz'`| Endpoint probed periodically by shield POPs to detect upstream outages.                                |
| is_healthy           | BOOLEAN              | NOT NULL, DEFAULT true       | When `false`, POPs serve stale cached content (`stale-if-error`) instead of cascading timeouts.         |
| last_checked_at      | TIMESTAMP            | NOT NULL                     | Timestamp of the latest health probe transition.                                                        |

### routing_rules (PostgreSQL -> Edge Config Snapshot)

| Column                      | Type                                                        | Constraints             | Why It Exists                                                                                          |
| --------------------------- | ----------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| rule_id                     | UUID                                                        | PK                      | Unique routing rule identifier.                                                                        |
| origin_id                   | UUID                                                        | FK -> origins, NOT NULL | Target upstream origin when the rule forwards or populates cache.                                      |
| host_pattern                | VARCHAR(255)                                                | NOT NULL, INDEX         | Domain pattern (e.g., `cdn.example.com`, `*.assets.io`) matched on the incoming HTTP `Host` header.    |
| path_pattern                | VARCHAR(255)                                                | NOT NULL                | Prefix or glob (e.g., `/static/*`, `/api/v1/*`) matched after `host_pattern`.                          |
| priority                    | INT                                                         | NOT NULL                | Deterministic evaluation order so specific rules (`/api/auth/*` passthrough) beat broad rules (`/*`).  |
| action                      | ENUM('cache', 'passthrough', 'redirect', 'edge_function')   | NOT NULL                | Controls whether the POP looks up `edge_cache_entries`, bypasses cache, redirects, or runs edge WASM.  |
| vary_headers                | `VARCHAR[]`                                                 | DEFAULT `'{}'`          | Headers folded into `cache_key` (e.g., `Accept-Encoding`, `Accept-Language`) so gzip/br do not collide.|
| ttl_override                | INT                                                         | NULLABLE                | Overrides origin `Cache-Control` `s-maxage` when customers force edge caching via dashboard rules.     |
| stale_while_revalidate_sec  | INT                                                         | DEFAULT 0               | Window in which expired objects may still be served immediately while an async background refresh runs.|
| is_active                   | BOOLEAN                                                     | NOT NULL, DEFAULT true  | Instant toggle propagated to edge POPs within seconds.                                                 |

### content_objects (Control Plane + Purge Stream)

| Column           | Type         | Constraints             | Why It Exists                                                                                           |
| ---------------- | ------------ | ----------------------- | ------------------------------------------------------------------------------------------------------- |
| object_id        | UUID         | PK                      | Logical identifier for a canonical origin resource `(origin_id, url_path)`.                             |
| origin_id        | UUID         | FK -> origins, INDEX    | Links the object back to its owning origin server.                                                      |
| url_path         | TEXT         | NOT NULL                | Normalized URL path and sorted query string (after stripping tracking params like `utm_*`).             |
| etag             | VARCHAR(128) | NULLABLE                | Upstream validator used for lightweight `If-None-Match` (`304 Not Modified`) revalidation requests.     |
| content_type     | VARCHAR(128) | NOT NULL                | MIME type (`image/avif`, `video/mp2t`) driving compression and streaming chunk size policies.           |
| size_bytes       | BIGINT       | NOT NULL                | Payload size; multi-GB files are split into fixed-size chunk ranges so partial `206` requests cache well.|
| ttl_seconds      | INT          | NOT NULL                | Default cache lifetime parsed from origin `Cache-Control` / `Expires` headers.                          |
| purge_version    | BIGINT       | NOT NULL, DEFAULT 1     | Incremented on purge API calls; POPs treat any local entry with a lower `purge_version` as a miss.      |
| cache_tags       | `VARCHAR[]`  | GIN INDEX               | Surrogate keys (`product:42`, `homepage`) enabling O(1) bulk invalidation of thousands of related URLs. |
| last_modified_at | TIMESTAMP    | NULLABLE                | Origin `Last-Modified` timestamp for conditional `If-Modified-Since` revalidation.                      |

**Why increment `purge_version` instead of synchronously deleting files on 300 POPs?** A synchronous delete across 300 global POPs fails whenever a single POP is partitioned or rebooting. Streaming a tiny monotonic version bump (via gossip/pub-sub) lets every POP lazily invalidate stale entries on next read and guarantees eventual consistency even across transient network splits.

### edge_pops (PostgreSQL)

| Column         | Type                                        | Constraints                     | Why It Exists                                                                                         |
| -------------- | ------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| pop_id         | VARCHAR(16)                                 | PK                              | Airport-code identifier (e.g., `SJC-01`, `FRA-02`, `IAD-SHIELD`).                                     |
| tier           | ENUM('L1_edge', 'L2_regional', 'origin_shield') | NOT NULL                    | Defines the POP's role in the 3-tier cache hierarchy.                                                 |
| parent_pop_id  | VARCHAR(16)                                 | FK -> edge_pops.pop_id, NULLABLE| Deterministic next-hop upstream tier (`L1 -> L2 -> origin_shield`); `NULL` for shield POPs.           |
| region         | VARCHAR(64)                                 | NOT NULL                        | Geographic region used by GeoDNS to steer end-users and map L1 POPs to nearby L2 aggregators.         |
| anycast_prefix | CIDR                                        | NOT NULL                        | BGP Anycast IP block advertised by this POP; withdrawing the prefix drains traffic during maintenance.|
| capacity_gbps  | INT                                         | NOT NULL                        | NIC egress capacity used by traffic engineering to prevent POP saturation during traffic spikes.       |
| status         | ENUM('active', 'draining', 'offline')       | NOT NULL                        | Operational state controlling DNS/Anycast advertisement.                                              |

### edge_cache_entries (Local POP In-Memory Index + NVMe)

| Column        | Type                 | Constraints               | Why It Exists                                                                                           |
| ------------- | -------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------- |
| pop_id        | VARCHAR(16)          | PK (composite)            | Scopes the cache entry to the specific POP holding the bytes.                                           |
| cache_key     | VARCHAR(512)         | PK (composite)            | SHA-256 / structured key built from `host + normalized_url + vary_header_values`.                       |
| object_id     | UUID                 | INDEX                     | Associates multiple encoding variants (`gzip`, `br`) with their logical `content_objects` record.       |
| purge_version | BIGINT               | NOT NULL                  | Snapshot of `content_objects.purge_version` at write time; compared on read for lazy invalidation.      |
| storage_tier  | ENUM('ram', 'nvme')  | NOT NULL                  | Hot small assets sit in RAM; cold or large video segments sit on NVMe SSDs.                             |
| disk_offset   | BIGINT               | NULLABLE                  | Direct block offset in the POP's raw circular NVMe store, bypassing filesystem metadata overhead.       |
| byte_size     | BIGINT               | NOT NULL                  | Tracks footprint for TinyLFU/LRU eviction accounting.                                                   |
| hit_count     | BIGINT               | NOT NULL, DEFAULT 0       | Drives promotion from NVMe to RAM (`hit_count > threshold`) and protects popular assets from eviction.  |
| is_stale      | BOOLEAN              | NOT NULL, DEFAULT false   | Marks expired entries still eligible for `stale-while-revalidate` or `stale-if-error` serving.          |
| cached_at     | TIMESTAMP            | NOT NULL                  | Insertion time used to compute the HTTP `Age` response header.                                          |
| expires_at    | TIMESTAMP            | NOT NULL, INDEX           | Freshness deadline (`cached_at + effective_ttl`).                                                       |

---

## ER Diagram

```mermaid
erDiagram
    edge_pops ||--o{ edge_pops : "L1_edge routes misses to parent L2/shield"
    edge_pops ||--o{ origins : "acts as origin_shield_pop_id"
    origins ||--o{ routing_rules : "targeted by host/path rules"
    origins ||--o{ content_objects : "serves canonical objects"
    edge_pops ||--o{ edge_cache_entries : "stores local RAM/NVMe entries"
    content_objects ||..o{ edge_cache_entries : "cached as vary-keyed variants"

    origins {
        UUID origin_id PK
        UUID customer_id
        VARCHAR hostname
        INT port
        ENUM protocol
        VARCHAR origin_shield_pop_id FK
        VARCHAR health_check_path
        BOOLEAN is_healthy
        TIMESTAMP last_checked_at
    }
    routing_rules {
        UUID rule_id PK
        UUID origin_id FK
        VARCHAR host_pattern
        VARCHAR path_pattern
        INT priority
        ENUM action
        ARRAY vary_headers
        INT ttl_override
        INT stale_while_revalidate_sec
        BOOLEAN is_active
    }
    content_objects {
        UUID object_id PK
        UUID origin_id FK
        TEXT url_path
        VARCHAR etag
        VARCHAR content_type
        BIGINT size_bytes
        INT ttl_seconds
        BIGINT purge_version
        ARRAY cache_tags
        TIMESTAMP last_modified_at
    }
    edge_pops {
        VARCHAR pop_id PK
        ENUM tier
        VARCHAR parent_pop_id FK
        VARCHAR region
        CIDR anycast_prefix
        INT capacity_gbps
        ENUM status
    }
    edge_cache_entries {
        VARCHAR pop_id PK, FK
        VARCHAR cache_key PK
        UUID object_id FK
        BIGINT purge_version
        ENUM storage_tier
        BIGINT disk_offset
        BIGINT byte_size
        BIGINT hit_count
        BOOLEAN is_stale
        TIMESTAMP cached_at
        TIMESTAMP expires_at
    }
```

---

## Data Flow

1. **DNS resolution** -- Client makes a DNS query. GeoDNS (or anycast BGP) routes the query to the nearest L1 edge POP based on the client's geographic location and the POP's anycast_prefix.

2. **Request arrives at edge** -- The L1 edge POP receives the HTTP request. It evaluates `routing_rules` in priority order, matching on host and path to determine the action (cache, passthrough, redirect, edge_function).

3. **Cache lookup (L1)** -- If action=cache, the POP constructs the cache_key from the URL + vary header values and looks up `edge_cache_entries` for this POP. If found and not expired (or is_stale=true with stale-while-revalidate), serve it. Increment hit_count.

4. **L2 regional fallback** -- On L1 miss, the request is forwarded to the L2 regional POP (determined by edge_pops.tier). The L2 POP performs the same cache lookup. This aggregation layer prevents many L1 misses from all hitting the origin.

5. **Origin shield** -- On L2 miss, the request reaches the origin_shield POP. This is the last cache layer. A miss here means the content truly is not cached anywhere in the CDN.

6. **Origin fetch** -- On origin shield miss, the CDN fetches from the `origins` server. If `is_healthy=false`, it either serves stale content or returns an error. On success, it populates the content_objects metadata (etag, size, content_type).

7. **Cache population** -- The response is cached at each tier it passed through (origin shield, L2, L1), creating `edge_cache_entries` at each POP with appropriate TTLs derived from content_objects.ttl_seconds or routing_rules.ttl_override.

8. **Cache invalidation** -- When content changes, a purge request increments `purge_version` on the content_object. POPs lazily invalidate: on the next request, they compare their cached purge_version against the current one and treat mismatches as cache misses. Tag-based purging invalidates all content_objects matching a given tag.

9. **Response to client** -- The content is served with appropriate Cache-Control headers. The client and any intermediate proxies can cache based on these headers.

```mermaid
flowchart TD
    A[Client DNS query] --> B[GeoDNS / Anycast routes<br/>to nearest L1 Edge POP]
    B --> C[Evaluate routing_rules<br/>by priority: host + path match]
    C --> D{Action?}
    D -->|passthrough| E[Forward directly to origin]
    D -->|redirect| F[Return redirect response]
    D -->|cache| G[Construct cache_key<br/>URL + vary header values]
    G --> H{L1 cache hit?}
    H -->|Hit| I[Serve from L1<br/>Increment hit_count]
    H -->|Miss| J{L2 regional<br/>cache hit?}
    J -->|Hit| K[Serve from L2<br/>Cache at L1]
    J -->|Miss| L{Origin shield<br/>cache hit?}
    L -->|Hit| M[Serve from shield<br/>Cache at L2 + L1]
    L -->|Miss| N{Origin healthy?}
    N -->|Yes| O[Fetch from origin server]
    N -->|No| P[Serve stale content<br/>or return error]
    O --> Q[Cache response at<br/>shield, L2, and L1]
    Q --> R[Serve to client with<br/>Cache-Control headers]

    S[Content changes] --> T[Purge: increment purge_version]
    T --> U[POPs lazily invalidate<br/>on next request via version mismatch]
```

---

## Interview Discussion Points

**Q: Why tiered caching instead of every POP going directly to origin?**
If you have 300 edge POPs and a popular asset expires, 300 simultaneous origin requests create a thundering herd. Tiered caching funnels these through ~20 L2 POPs and then a single origin shield, so the origin sees 1 request instead of 300. This is the most critical scalability feature of a CDN.

**Q: How does cache invalidation work at scale?**
Two strategies: (1) TTL-based expiration -- set short TTLs for dynamic content, long TTLs for static assets. (2) Active purge -- increment purge_version for immediate invalidation. Tag-based purging enables invalidating groups of related content with a single operation.

**Q: Why is the cache_key per-POP rather than global?**
Each POP manages its own cache independently. A global cache would require distributed consensus (slow) and would not reflect geographic locality. The cache_key includes vary header values so the same URL can have multiple cache entries (e.g., gzip vs brotli).

**Q: How do you handle cache stampede (thundering herd at a single POP)?**
Request coalescing: when multiple concurrent requests arrive at a POP for the same uncached URL, only one request goes to the next tier. The others wait and are served from the cache entry that the first request populates. This is implemented at the POP level, not in the data model, but is critical to mention.
