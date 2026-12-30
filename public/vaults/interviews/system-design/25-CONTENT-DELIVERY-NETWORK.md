# Design a Content Delivery Network (Cloudflare / CloudFront)

## 1. Requirements Clarification

### Functional Requirements

| #   | Requirement          | Description                                                                       |
| --- | -------------------- | --------------------------------------------------------------------------------- |
| 1   | Content Delivery     | Serve static assets (images, JS, CSS, video) from edge locations close to users   |
| 2   | Origin Fetching      | Pull content from origin on cache miss; push content proactively for known assets |
| 3   | Cache Management     | Store, serve, and expire cached content at edge nodes                             |
| 4   | Cache Invalidation   | Support TTL expiry, manual purge by URL/tag, and stale-while-revalidate           |
| 5   | DNS-based Routing    | Route clients to the nearest/fastest edge POP via GeoDNS or anycast               |
| 6   | TLS Termination      | Terminate HTTPS at the edge with managed certificates                             |
| 7   | Edge Compute         | Execute lightweight logic (A/B testing, auth, rewrites) at edge nodes             |
| 8   | Analytics            | Provide per-POP metrics: cache hit ratio, bandwidth, error rates, latency         |
| 9   | Multi-origin Support | Route different URL paths to different origin servers                             |
| 10  | DDoS / WAF           | Rate limiting, bot detection, and web application firewall at edge                |

### Non-Functional Requirements

| #   | Requirement       | Target                                                      |
| --- | ----------------- | ----------------------------------------------------------- |
| 1   | Latency           | < 50ms to nearest edge for 99th percentile (globally)       |
| 2   | Cache Hit Ratio   | > 95% for static content                                    |
| 3   | Availability      | 99.999% (< 5 min downtime/year)                             |
| 4   | Throughput        | Millions of requests/second globally across all POPs        |
| 5   | Purge Propagation | < 5 seconds globally after purge request                    |
| 6   | Durability        | Cached content available until TTL expiry or explicit purge |
| 7   | Scalability       | Auto-scale per-POP capacity horizontally                    |
| 8   | Security          | TLS 1.3, OCSP stapling, HSTS, certificate auto-renewal      |
| 9   | Consistency       | Eventual consistency for cache invalidation across POPs     |
| 10  | Observability     | Real-time metrics, per-request logs, distributed tracing    |

### Scale Estimation

```
Traffic:
  - 10 billion requests/day globally
  - 10B / 86,400s = ~115,000 requests/second average
  - Peak: 5x average = ~575,000 requests/second

Cache Hit Ratio: 95%
  - Cache hits:  10B * 0.95  = 9.5B requests served from edge
  - Origin hits: 10B * 0.05  = 500M requests forwarded to origin

Bandwidth:
  - Average response size: 200 KB
  - Total data served: 10B * 200 KB = 2,000 TB/day = ~2 PB/day (egress)
  - Origin fetches: 500M * 200 KB = 100 TB/day (origin egress)
  - CDN saves origin: 95% of bandwidth = 1,900 TB/day

Storage (Edge Cache):
  - Unique cacheable objects: ~100M
  - Average object size: 200 KB
  - Total: 100M * 200 KB = 20 TB
  - Distributed across ~300 POPs: ~67 GB hot cache per POP (L1 SSD)

POPs (Points of Presence):
  - ~300 global POPs (similar to Cloudflare)
  - Each POP: 50-500 servers depending on traffic region

Purge Propagation:
  - 300 POPs must receive purge signal in < 5 seconds
  - Gossip or fan-out pub/sub message to all POPs
```

---

## 2. API Design

### 2.1 Content Management API

```
# Upload / Register content (Push CDN model)
POST /v1/cdn/content
Body: {
  "url": "https://cdn.example.com/assets/logo.png",
  "ttl": 86400,
  "cache_control": "public, max-age=86400",
  "tags": ["assets", "images"],
  "origin_url": "https://origin.example.com/assets/logo.png"
}
Response: {
  "cdn_url": "https://cdn.example.com/assets/logo.png",
  "edge_locations": ["us-east", "eu-west", "ap-south"],
  "cached_until": "2026-03-02T00:00:00Z"
}

# Get content metadata
GET /v1/cdn/content?url=https://cdn.example.com/assets/logo.png
Response: {
  "url": "...",
  "ttl": 86400,
  "cache_status": "HIT",
  "edge_hits": 4200000,
  "origin_hits": 210000,
  "last_fetched": "2026-03-01T10:00:00Z",
  "tags": ["assets", "images"]
}
```

### 2.2 Cache Purge / Invalidation API

```
# Purge single URL
DELETE /v1/cdn/cache
Body: {
  "urls": ["https://cdn.example.com/assets/logo.png"]
}
Response: {
  "purge_id": "purge-uuid-1234",
  "estimated_propagation_ms": 3000,
  "affected_pops": 297
}

# Purge by tag
DELETE /v1/cdn/cache/tags
Body: {
  "tags": ["images", "assets"]
}
Response: {
  "purge_id": "purge-uuid-5678",
  "estimated_objects_purged": 450000,
  "estimated_propagation_ms": 4500
}

# Purge by prefix
DELETE /v1/cdn/cache/prefix
Body: {
  "prefix": "https://cdn.example.com/assets/"
}

# Check purge status
GET /v1/cdn/purge/{purge_id}
Response: {
  "purge_id": "purge-uuid-1234",
  "status": "completed",           // pending | in_progress | completed
  "pops_confirmed": 297,
  "pops_pending": 3,
  "started_at": "2026-03-01T12:00:00Z",
  "completed_at": "2026-03-01T12:00:04Z"
}
```

### 2.3 Analytics API

```
# Real-time metrics per POP
GET /v1/cdn/analytics/realtime?pop=us-east-1&window=60s
Response: {
  "pop": "us-east-1",
  "requests_per_second": 12400,
  "cache_hit_ratio": 0.967,
  "bandwidth_gbps": 42.3,
  "error_rate": 0.0012,
  "latency_p50_ms": 8,
  "latency_p99_ms": 45
}

# Historical metrics (time series)
GET /v1/cdn/analytics/timeseries
Query: ?metric=cache_hit_ratio&granularity=1h&from=2026-03-01&to=2026-03-02&pop=all
Response: {
  "metric": "cache_hit_ratio",
  "data_points": [
    { "timestamp": "2026-03-01T00:00:00Z", "value": 0.952 },
    { "timestamp": "2026-03-01T01:00:00Z", "value": 0.961 },
    ...
  ]
}

# Top cached URLs
GET /v1/cdn/analytics/top-urls?limit=100&sort=requests
Response: {
  "urls": [
    { "url": "https://cdn.example.com/assets/main.js", "requests": 8400000, "cache_hit_ratio": 0.99 },
    ...
  ]
}
```

---

## 3. Data Model

### 3.1 Content Metadata

```sql
-- Stored in origin / control plane database
TABLE content_objects (
  id             UUID          PRIMARY KEY,
  cdn_url        VARCHAR(2048) NOT NULL UNIQUE,
  origin_url     VARCHAR(2048) NOT NULL,
  content_type   VARCHAR(256),
  ttl_seconds    INT           DEFAULT 86400,
  cache_control  VARCHAR(512),
  vary_headers   VARCHAR(512),          -- e.g. "Accept-Encoding, Accept"
  tags           TEXT[],                -- for tag-based purge
  size_bytes     BIGINT,
  etag           VARCHAR(256),
  last_modified  TIMESTAMP,
  created_at     TIMESTAMP     DEFAULT NOW(),
  updated_at     TIMESTAMP     DEFAULT NOW()
);

-- Per-edge cache state (stored at edge, eventually consistent)
TABLE edge_cache_entries (
  cache_key      VARCHAR(4096) PRIMARY KEY,  -- composed key
  cdn_url        VARCHAR(2048),
  pop_id         VARCHAR(64),
  cached_at      TIMESTAMP,
  expires_at     TIMESTAMP,
  hit_count      BIGINT DEFAULT 0,
  size_bytes     BIGINT,
  etag           VARCHAR(256),
  stale          BOOLEAN DEFAULT FALSE,
  purge_version  BIGINT DEFAULT 0           -- compare against global purge counter
);
```

### 3.2 Edge Location Config

```sql
TABLE edge_pops (
  pop_id         VARCHAR(64)   PRIMARY KEY,  -- e.g. "us-east-1-iad"
  region         VARCHAR(64),                -- e.g. "us-east"
  city           VARCHAR(128),
  country        VARCHAR(64),
  latitude       DECIMAL(9,6),
  longitude      DECIMAL(9,6),
  anycast_prefix VARCHAR(64),               -- BGP anycast IP block
  capacity_gbps  INT,
  is_active      BOOLEAN DEFAULT TRUE,
  tier           ENUM('L1_EDGE', 'L2_REGIONAL', 'ORIGIN_SHIELD'),
  parent_pop_id  VARCHAR(64) REFERENCES edge_pops(pop_id)
);

TABLE pop_server_pool (
  server_id      UUID          PRIMARY KEY,
  pop_id         VARCHAR(64)   REFERENCES edge_pops(pop_id),
  ip_address     INET,
  capacity_rps   INT,
  cache_size_gb  INT,
  is_healthy     BOOLEAN DEFAULT TRUE,
  last_heartbeat TIMESTAMP
);
```

### 3.3 Routing Rules

```sql
TABLE routing_rules (
  id             UUID          PRIMARY KEY,
  customer_id    UUID,
  priority       INT,
  match_host     VARCHAR(256),
  match_path     VARCHAR(1024),            -- prefix or regex
  match_method   VARCHAR(64) DEFAULT '*',
  action         ENUM('cache', 'pass_through', 'redirect', 'edge_function'),
  ttl_override   INT,
  origin_id      UUID REFERENCES origins(id),
  edge_function  VARCHAR(256),
  cache_key_rules JSONB,                  -- which headers/cookies/params to include
  created_at     TIMESTAMP DEFAULT NOW()
);

TABLE origins (
  id             UUID          PRIMARY KEY,
  customer_id    UUID,
  name           VARCHAR(256),
  url            VARCHAR(2048),
  health_check_path VARCHAR(512) DEFAULT '/',
  timeout_ms     INT DEFAULT 30000,
  retry_attempts INT DEFAULT 2,
  is_healthy     BOOLEAN DEFAULT TRUE
);
```

---

## 4. High-Level Architecture

### 4.1 Overall CDN Architecture

```html preview title="1 Overall CDN Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Overall CDN Architecture</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>1 Overall CDN Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 776" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-0-0-title 25-content-delivery-network-0-0-desc">
        <title id="25-content-delivery-network-0-0-title">1 Overall CDN Architecture</title>
        <desc id="25-content-delivery-network-0-0-desc">Architecture diagram for 4.1 Overall CDN Architecture illustrating relationships across End Client (Browser / App), Authoritative DNS (GeoDNS / Anycast), Edge PoP (L1) TLS Termination | HTTP/2 or HTTP/3 (QUIC) WAF / DDoS</desc>
        <defs>
          <pattern id="25-content-delivery-network-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="25-content-delivery-network-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="25-content-delivery-network-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="25-content-delivery-network-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="25-content-delivery-network-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#25-content-delivery-network-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 457,116 V 128 Q 457,136 449,136 H 352 Q 344,136 344,144 V 204" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#25-content-delivery-network-0-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 503,116 V 144 Q 503,152 511,152 H 570 Q 578,152 578,160 V 196" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 582,280 V 292 Q 582,300 574,300 H 486 Q 478,300 478,308 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 482,412 V 432 H 486 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 490,560 V 572 Q 490,580 482,580 H 482 Q 474,580 474,588 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 457,116 V 128 Q 457,136 449,136 H 352 Q 344,136 344,144 V 204"/>
        <rect class="dd-mask" x="352" y="143" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="400" y="152" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DNS QUERY / IP…</text>
        <rect class="dd-mask" x="498" y="133" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="540" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS REQUEST</text>
        <rect class="dd-mask" x="496" y="307" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="316" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <rect class="dd-mask" x="494" y="448" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="528" y="457" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <rect class="dd-mask" x="482" y="596" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="516" y="605" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: End Client">
          <rect class="dd-mask" x="404" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="48" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">End Client</text>
          <text class="dd-txt-muted" x="480" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Browser / App)</text>
          <text class="dd-wm-accent" x="548" y="110" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Authoritative DNS, Edge PoP (L1)">
          <rect class="dd-mask" x="264" y="204" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="264" y="204" width="160" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="272" y="210" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="288" y="219" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="344" y="241" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Authoritative DNS</text>
          <text class="dd-txt-muted" x="344" y="259" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(GeoDNS / Anycast)</text>
          <rect class="dd-mask" x="464" y="196" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="464" y="196" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="472" y="202" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="490" y="211" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="578" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge PoP (L1)</text>
          <text class="dd-txt-muted" x="578" y="253" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TLS Termination | HTTP/2 or HTTP/3</text>
          <text class="dd-txt-muted" x="578" y="266" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(QUIC) · WAF / DDoS Filter | Edge C…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Regional PoP (L2)">
          <rect class="dd-mask" x="376" y="344" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="344" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="350" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="402" y="359" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="478" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Regional PoP (L2)</text>
          <text class="dd-txt-muted" x="478" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">L2 Cache (SSD, ~500 GB/region)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Origin Shield">
          <rect class="dd-mask" x="368" y="476" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="476" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="482" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="491" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="482" y="515" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Shield</text>
          <text class="dd-txt-muted" x="482" y="533" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Large Cache (HDD/SSD, ~5 TB/shield</text>
          <text class="dd-txt-muted" x="482" y="546" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">node)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Origin Server">
          <rect class="dd-mask" x="384" y="624" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="624" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="630" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="410" y="639" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="482" y="661" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Server</text>
          <text class="dd-txt-muted" x="482" y="679" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Customer&#x27;s Web Server / S3)</text>
        </g>
        <line class="dd-rule" x1="40" y1="724" x2="920" y2="724" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="740" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="752" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-security" x="160" y="752" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="180" y="760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="290" y="752" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="310" y="760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 4.2 Control Plane Architecture

```html preview title="2 Control Plane Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Control Plane Architecture</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>2 Control Plane Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 824" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-1-1-title 25-content-delivery-network-1-1-desc">
        <title id="25-content-delivery-network-1-1-title">2 Control Plane Architecture</title>
        <desc id="25-content-delivery-network-1-1-desc">Architecture diagram for 4.2 Control Plane Architecture illustrating relationships across Customer Portal (Dashboard / CLI), CDN Control Plane (REST API Gateway), Config Service (routing rules, cache policies), Config St</desc>
        <defs>
          <pattern id="25-content-delivery-network-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="25-content-delivery-network-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="25-content-delivery-network-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="25-content-delivery-network-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="25-content-delivery-network-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#25-content-delivery-network-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,116 V 136 H 484 V 180" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#25-content-delivery-network-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 439,248 V 260 Q 439,268 431,268 H 258 Q 250,268 250,276 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 254,412 V 424 Q 254,432 262,432 H 272 Q 280,432 280,440 V 508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 476,248 V 277 Q 476,284 483,284 H 483 Q 490,284 490,291 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 494,412 V 440 Q 494,448 486,448 H 480 Q 472,448 472,456 V 508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 513,248 V 292 Q 513,300 521,300 H 710 Q 718,300 718,308 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 722,412 V 456 Q 722,464 714,464 H 680 Q 672,464 672,472 V 508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 284,576 V 588 Q 284,596 292,596 H 435 Q 443,596 443,604 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,576 V 604 Q 468,612 476,612 H 509 Q 517,612 517,620 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,116 V 136 H 484 V 180"/>
        <rect class="dd-mask" x="492" y="152" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="524" y="161" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">API CALLS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Customer Portal">
          <rect class="dd-mask" x="404" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="48" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="428" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer Portal</text>
          <text class="dd-txt-muted" x="480" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dashboard / CLI)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN Control Plane">
          <rect class="dd-mask" x="400" y="180" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="400" y="180" width="160" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="408" y="186" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="426" y="195" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN Control Plane</text>
          <text class="dd-txt-muted" x="480" y="235" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(REST API Gateway)</text>
          <text class="dd-wm-accent" x="552" y="242" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Config Service, Purge Service, Analytics Service">
          <rect class="dd-mask" x="144" y="344" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="144" y="344" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="152" y="350" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="170" y="359" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="250" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Config Service</text>
          <text class="dd-txt-muted" x="250" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(routing rules, cache policies)</text>
          <rect class="dd-mask" x="396" y="344" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="344" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="350" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="359" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="490" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Purge Service</text>
          <text class="dd-txt-muted" x="490" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(invalidation, propagation)</text>
          <rect class="dd-mask" x="624" y="344" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="624" y="344" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="632" y="350" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="650" y="359" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="718" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Analytics Service</text>
          <text class="dd-txt-muted" x="718" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(metrics, logs, dashboards)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Config Store, Message Broker, Time Series DB">
          <rect class="dd-mask" x="204" y="508" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="204" y="508" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="212" y="514" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="230" y="523" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="280" y="545" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Config Store</text>
          <text class="dd-txt-muted" x="280" y="563" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(distributed KV)</text>
          <rect class="dd-mask" x="396" y="508" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="508" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="514" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="523" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="472" y="545" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Broker</text>
          <text class="dd-txt-muted" x="472" y="563" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Kafka / NATS)</text>
          <rect class="dd-mask" x="588" y="508" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="588" y="508" width="168" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="596" y="514" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="610" y="523" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="672" y="545" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Time Series DB</text>
          <text class="dd-txt-muted" x="672" y="563" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ClickHouse / InfluxDB)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: All Edge PoPs (300+ globally)">
          <rect class="dd-mask" x="364" y="656" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="656" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="662" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="671" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="694" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">All Edge PoPs (300+</text>
          <text class="dd-txt-ink" x="480" y="709" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">globally)</text>
          <text class="dd-txt-muted" x="480" y="727" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Config sync + Purge pub/sub fan-out</text>
        </g>
        <line class="dd-rule" x1="40" y1="772" x2="920" y2="772" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="788" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="800" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="808" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="800" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="808" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="270" y="800" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="808" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="380" y="800" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="808" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

---

## 5. Deep Dive Sections

### 5.1 CDN Fundamentals: Why CDN, Latency Reduction, Bandwidth Savings

A CDN is a geographically distributed network of proxy servers that caches content closer to end users. Without a CDN, every request travels from client to a single origin data center, incurring:

- **Network latency**: TCP round-trip time across continents (e.g. 200ms US to Asia)
- **Bandwidth costs**: All traffic exits from origin data center
- **Origin overload**: Every request hits origin servers directly

With a CDN:

- A user in Tokyo hits a POP in Tokyo (< 5ms network hop) instead of origin in Virginia (150ms+)
- 95%+ of requests are served from cache, origin only sees 5% of traffic
- Bandwidth costs shift from expensive origin egress to cheaper CDN bulk pricing

```
Without CDN:
  Client (Tokyo) ---[150ms RTT]---> Origin (Virginia)

With CDN:
  Client (Tokyo) ---[5ms RTT]---> POP (Tokyo) ---[cache HIT]---> response
                                              ---[cache MISS]---> Origin (Virginia) [once]
```

### 5.2 Push vs Pull CDN Models

```
+----------------------------------------------------------------------+
|                   Push CDN vs Pull CDN                                |
+---------------------------+------------------------------------------+
| Feature                   | Push CDN          | Pull CDN             |
+---------------------------+-------------------+----------------------+
| Content loading           | Customer uploads  | CDN fetches on miss  |
| Initial latency on miss   | None (pre-loaded) | First request slow   |
| Storage used              | All uploaded      | Only popular content |
| Control over eviction     | Full control      | CDN decides          |
| Best for                  | Static, known     | Dynamic, long-tail   |
| Examples                  | Software releases | News sites, blogs    |
| Origin load               | Zero after push   | On cache miss        |
| Complexity                | Higher (CI/CD)    | Lower (automatic)    |
+---------------------------+-------------------+----------------------+
```

**When to use Push CDN:**

- Software distribution (OS updates, game patches) - content is known ahead of time
- Marketing campaigns - ensure content is pre-warmed before launch
- Video content where you control encoding and upload pipeline

**When to use Pull CDN:**

- Websites with millions of URLs (news, e-commerce) - impractical to push all
- Dynamic content that changes frequently
- Long-tail content where only some URLs get traffic

**Hybrid approach** (most production CDNs): Pull by default, push for critical/predictable assets.

### 5.3 DNS-Based Routing: GeoDNS, Anycast, Latency-Based Routing

#### GeoDNS

```
DNS Resolution Flow:

Client (Tokyo)
    |
    | 1. DNS query for cdn.example.com
    v
Recursive Resolver (ISP)
    |
    | 2. Query authoritative DNS
    v
Authoritative DNS (GeoDNS)
    |  - Detects client IP geolocation: Japan
    |  - Looks up nearest POP for Japan: Tokyo POP
    |
    | 3. Returns A record: 203.0.113.10 (Tokyo POP IP)
    v
Client sends HTTPS request to 203.0.113.10
    |
    v
Tokyo Edge POP
```

GeoDNS maps client IP ranges to POP IPs using a GeoIP database. TTL is typically 60-300 seconds to allow for fast failover.

#### Anycast Routing

```
Anycast: Multiple POPs advertise the SAME IP address via BGP.
BGP routing automatically selects the topologically nearest POP.

                    [IP: 1.1.1.1]
                         |
          +--------------+--------------+
          |              |              |
    [POP: NY]       [POP: London]  [POP: Tokyo]
    BGP AS 1234     BGP AS 1234    BGP AS 1234
    Announces       Announces      Announces
    1.1.1.1/32      1.1.1.1/32     1.1.1.1/32

Client in Europe -> Internet routing -> London POP (shortest BGP path)
Client in US     -> Internet routing -> NY POP
Client in Asia   -> Internet routing -> Tokyo POP

Advantage: No DNS-level routing needed, works at network layer.
Used by: Cloudflare, Google (8.8.8.8), Fastly
```

#### Latency-Based Routing

DNS resolver measures actual RTT to each POP and returns the IP of the lowest-latency POP for that resolver. More accurate than pure geo-IP but requires active probing infrastructure.

### 5.4 Cache Hierarchy: L1 Edge -> L2 Regional -> Origin Shield -> Origin

```
Request flow with cache hierarchy:

Client Request
     |
     v
+--------------------+
|  L1 Edge Cache     |  (SSD, ~67 GB, hot data, <5ms local)
|  e.g. Tokyo POP    |
+--------------------+
     | HIT: return immediately
     | MISS: check parent
     v
+--------------------+
|  L2 Regional Cache |  (SSD/NVMe, ~500 GB, warm data, one per region)
|  e.g. AP-Northeast |
+--------------------+
     | HIT: return + populate L1
     | MISS: check Origin Shield
     v
+--------------------+
|  Origin Shield     |  (Large SSD/HDD, ~5 TB, collapse all POPs)
|  (single location) |
+--------------------+
     | HIT: return + populate L2 + L1
     | MISS: fetch from origin
     v
+--------------------+
|  Origin Server     |  (Customer infrastructure)
+--------------------+
     | Returns content
     | Populate Shield -> L2 -> L1

Cache hit ratios per tier (example):
  L1 Edge:      85% of total requests
  L2 Regional:  7%  of total requests (arrive after L1 miss)
  Origin Shield: 3%  of total requests (arrive after L2 miss)
  Origin:        5%  of total requests
```

Benefits of tiered cache:

- L1 provides sub-millisecond cache lookups for hot content
- L2 reduces duplicate fetches from multiple L1 POPs in same region
- Origin Shield ensures origin only sees a single request per unique cache miss globally

### 5.5 Cache Key Design

The cache key determines what counts as a "unique" cacheable object.

```
Default cache key:
  scheme + host + path + query_string
  e.g. https://cdn.example.com/image.jpg?size=large&format=webp

Cache key components:

+------------------+------------------------------------------+-------------------+
| Component        | Include in cache key?                    | Example           |
+------------------+------------------------------------------+-------------------+
| URL (path)       | Always                                   | /assets/logo.png  |
| Query params     | Configurable (whitelist/blacklist)       | ?version=3        |
| Cookie           | Usually NO (would fragment cache badly)  | session_id        |
| Accept-Encoding  | YES via Vary header                      | gzip, br          |
| Accept           | YES for content negotiation              | image/webp        |
| User-Agent       | NO (too many variants, bad hit ratio)   |                   |
| X-Country-Code   | YES for geo-personalized content         | US                |
| Authorization    | NO for public CDN; private content only |                   |
+------------------+------------------------------------------+-------------------+

Vary header:
  Origin responds with: Vary: Accept-Encoding, Accept
  CDN stores separate cache entries per combination of these headers.

Cache key normalization:
  - Sort query params alphabetically (a=1&b=2 == b=2&a=1)
  - Lowercase scheme and host
  - Remove tracking params (utm_source, fbclid) from cache key but not from URL

Consistent hashing within a POP:
  Within a POP, multiple cache servers use consistent hashing on cache key
  to distribute objects and avoid thundering herd on miss.

  +--------+  +--------+  +--------+  +--------+
  | Cache0 |  | Cache1 |  | Cache2 |  | Cache3 |
  | hash   |  | hash   |  | hash   |  | hash   |
  | 0-90   |  | 91-180 |  | 181-270|  | 271-360|
  +--------+  +--------+  +--------+  +--------+

  hash("/assets/logo.png") = 142 -> Cache1 handles this object
```

### 5.6 Cache Invalidation Strategies

```
+----------------------+------------------+--------------------+-------------------+
| Strategy             | Propagation Time | Use Case           | Complexity        |
+----------------------+------------------+--------------------+-------------------+
| TTL Expiry           | Automatic        | General purpose    | Low               |
| URL Purge            | < 5 seconds      | Immediate update   | Medium            |
| Tag-based Purge      | < 5 seconds      | Bulk invalidation  | Medium            |
| Prefix Purge         | < 5 seconds      | Directory clear    | Medium            |
| stale-while-revalidate| Immediate serve | High-traffic assets| Low               |
| stale-if-error       | Immediate serve  | Error resilience   | Low               |
| Versioned URLs       | Never needed     | Immutable assets   | Low (deploy-time) |
+----------------------+------------------+--------------------+-------------------+
```

**TTL Expiry:**

```
Cache-Control: public, max-age=86400
# After 86400 seconds, CDN re-fetches from origin on next request
```

**stale-while-revalidate:**

```
Cache-Control: max-age=60, stale-while-revalidate=600
# Serve stale content for up to 660 seconds
# Revalidate in background when content is between 60-660 seconds old
# No latency penalty for revalidation

Timeline:
  t=0    -> Cache fresh, serve from cache
  t=60   -> Cache stale, serve stale immediately, trigger background fetch
  t=660  -> Cache expired, must wait for origin fetch
```

**Tag-based Purge (most powerful):**

```
1. Content is tagged at response time via CDN-Cache-Tag header:
   CDN-Cache-Tag: product-123, category-shoes, homepage

2. When product-123 updates, purge by tag:
   DELETE /v1/cdn/cache/tags  { "tags": ["product-123"] }

3. CDN purges all objects tagged with "product-123" across all POPs
   - Could affect: product page, related carousel, category page, etc.
```

**Purge propagation mechanism:**

```
Purge Service
     |
     | Publish purge event to message broker
     v
+-------------+
|  Kafka Topic |   (purge-events)
+-------------+
     |
     | Fan-out to all POP consumers
     +----+----+----+----+----+
     v    v    v    v    v    v
  POP1 POP2 POP3 POP4 POP5 ... (300 POPs)
  Each POP has a consumer that:
    1. Receives purge event
    2. Marks cached objects as stale/deleted
    3. Acknowledges back to Purge Service
```

### 5.7 Origin Shield: Reducing Origin Load

```
Without Origin Shield:
  300 POPs all suffer cache miss simultaneously -> 300 requests to origin
  (thundering herd during traffic spike or after purge)

With Origin Shield:
  300 POPs miss -> all 300 route to single Origin Shield POP
  Origin Shield collapses 300 concurrent requests into 1 origin fetch
  (request coalescing / request collapsing)

  +------+  +------+  +------+
  | POP1 |  | POP2 |  | POP3 |  (all miss L1 and L2)
  +------+  +------+  +------+
      \          |        /
       \         |       /
        v        v      v
     +------------------------+
     |    Origin Shield       |
     |  (request coalescing)  |
     |  3 requests -> 1 fetch |
     +------------------------+
              |
              | Single fetch
              v
     +------------------+
     |   Origin Server  |
     +------------------+

Origin Shield placement:
  - Select POP geographically close to origin for low shield-to-origin latency
  - Often in same cloud region as origin (e.g. us-east-1 for AWS us-east-1 origin)

Request coalescing algorithm:
  1. First request for URL arrives at Shield -> forward to origin, register as "in-flight"
  2. Subsequent requests for same URL arrive -> wait on in-flight response
  3. Origin responds -> Shield caches it, returns to all waiting requests
  4. Future requests -> served from Shield cache
```

### 5.8 TLS Termination at Edge

```
TLS Handshake at Edge:

Client (Tokyo)
    |
    | ClientHello (TLS 1.3)
    v
Tokyo Edge POP
    | - Has TLS certificate for cdn.example.com
    | - Stored in edge memory (no disk I/O for certs)
    |
    | ServerHello + Certificate + Finished (TLS 1.3 1-RTT)
    v
Client (encrypted session established)
    |
    | HTTP/2 GET /assets/logo.png
    v
Tokyo Edge POP (serves from cache or fetches origin)
    |
    | Note: Origin connection uses separate TLS or internal network
    | Edge to Origin Shield: mTLS for authentication
    v
Response encrypted back to client

TLS features at CDN edge:
  - TLS 1.3: reduces handshake to 1-RTT (vs 2-RTT for TLS 1.2)
  - 0-RTT (TLS 1.3 early data): resumption with 0-RTT for repeat visitors
    * Trade-off: replay attack risk, typically used for GET requests only
  - OCSP Stapling: edge includes OCSP response in handshake
    * Client doesn't need separate OCSP request to CA (saves RTT)
  - Session Resumption: TLS session tickets stored at edge
  - Certificate Management:
    * Automated via ACME protocol (Let's Encrypt or DigiCert)
    * Wildcard certs for customer subdomains
    * Certificates distributed to all POPs via control plane
    * Auto-renewal 30 days before expiry
  - SNI (Server Name Indication): allows multiple certs per IP
```

### 5.9 HTTP/2 and HTTP/3 (QUIC)

```
HTTP/1.1 Problems:
  - Head-of-line blocking: requests queue behind slow requests
  - No multiplexing: need multiple TCP connections
  - High overhead per request (verbose headers)

HTTP/2 Solutions:
  - Multiplexing: multiple streams over single TCP connection
  - Header compression (HPACK)
  - Server push (push resources before browser requests them)
  Problem: TCP head-of-line blocking still exists at transport layer

HTTP/3 (QUIC) Solutions:
  - Built on UDP instead of TCP
  - Per-stream flow control: packet loss only blocks affected stream
  - 0-RTT connection establishment for repeat visitors
  - Connection migration: client IP change doesn't break connection
    (important for mobile clients switching WiFi <-> cellular)

HTTP/3 at CDN edge:
+---------------------------+    QUIC/UDP    +------------------+
|    Client (browser)       | <-----------> | Edge POP         |
|  Supports HTTP/3?  Y/N    |               | Terminates QUIC  |
|  HTTP/3 via Alt-Svc:      |               | Internally uses  |
|  h3="cdn.example.com:443" |               | HTTP/2 to origin |
+---------------------------+               +------------------+

Connection migration example (mobile):
  Client on 4G connects to POP (connection ID: abc123)
  Client switches to WiFi (IP changes)
  HTTP/3: connection persists via connection ID abc123
  HTTP/2: connection drops, new TCP handshake needed (200ms penalty)

0-RTT Connection:
  First visit:  1-RTT QUIC handshake  (similar to TLS 1.3)
  Return visit: 0-RTT resumption, first packet carries application data
  Trade-off:    Replay vulnerability, limit to idempotent requests
```

### 5.10 Edge Compute: Workers, Lambda@Edge, WebAssembly

```
Traditional CDN:
  Request -> Cache Check -> Cache HIT/MISS -> Response
  (no custom logic at edge)

Edge Compute:
  Request -> Edge Function -> Cache Check -> Response
  (arbitrary code runs at edge, < 2ms overhead)

Edge Compute Architecture:

+------------------------------------------+
|           Edge POP                        |
|                                          |
|  +----------+     +-----------------+   |
|  | Incoming |---->| Edge Function   |   |
|  | Request  |     | (Isolate / WASM)|   |
|  +----------+     +-----------------+   |
|                           |             |
|                   +-------+-------+     |
|                   |       |       |     |
|               Serve   Cache   Forward   |
|               custom  lookup  to origin |
|               response                  |
+------------------------------------------+

Cloudflare Workers: V8 Isolates (not VMs, not containers)
  - Cold start: < 0ms (isolates share V8 heap, no process fork)
  - Memory: 128 MB per isolate
  - CPU: 50ms CPU time per request
  - Language: JavaScript, TypeScript, WASM

Lambda@Edge: Node.js / Python Lambda functions at CloudFront POPs
  - Cold start: 100-300ms (Lambda container spin-up)
  - Triggers: viewer-request, origin-request, origin-response, viewer-response

WebAssembly at edge:
  - Run compiled Rust/C++/Go code at edge in WASM sandbox
  - Near-native performance for compute-intensive operations

Common edge compute use cases:
  1. A/B Testing:    Route 10% traffic to B variant without origin logic
  2. Auth at edge:   Validate JWT/session before hitting origin
  3. URL rewrites:   Rewrite /old-path -> /new-path at edge
  4. Geo-blocking:   Block requests from specific countries
  5. Bot detection:  Challenge suspicious patterns
  6. Image resizing: Resize/optimize images at edge via WASM
  7. API aggregation: Combine multiple origin responses at edge

Edge KV Store (Cloudflare KV, CloudFront Functions + DynamoDB):
  - Globally replicated key-value store
  - Used by edge functions to read config, feature flags, rate limits
  - Eventually consistent (writes propagate in ~60 seconds)
```

### 5.11 Video Delivery: HLS/DASH, Adaptive Bitrate, Chunked Transfer

```
Video Delivery Architecture:

+-------------+    Upload     +------------+    Transcode   +------------+
|  Content    | -----------> | Ingest     | ------------> | Encoding   |
|  Creator    |              | Service    |               | Farm       |
+-------------+              +------------+               +------------+
                                                                |
                                          Store segments to S3/origin
                                                                |
                                                                v
+------------------------------------------------------------------+
|                          CDN                                      |
|                                                                  |
|  Origin (S3):                                                    |
|    /video/abc/manifest.m3u8        (HLS master playlist)        |
|    /video/abc/720p/seg001.ts       (2-second segments)          |
|    /video/abc/720p/seg002.ts                                     |
|    /video/abc/1080p/seg001.ts                                    |
|    /video/abc/1080p/seg002.ts                                    |
|                                                                  |
|  Edge Cache:                                                     |
|    manifest.m3u8: TTL 5s  (updated frequently)                  |
|    seg*.ts files: TTL 365d (immutable once created)             |
+------------------------------------------------------------------+
                    |
              Client (browser/app)
              Adaptive Bitrate Player (HLS.js / Shaka Player)

Adaptive Bitrate (ABR) Algorithm:
  Player monitors network bandwidth continuously
  Network good (10 Mbps) -> request 1080p segments
  Network degrades (2 Mbps) -> switch to 720p segments
  Network poor (500 Kbps) -> switch to 360p segments

  Player decision: chosen_bitrate <= estimated_bandwidth * 0.8

HLS vs DASH:
  HLS:  Apple standard, .m3u8 playlist, .ts segments
  DASH: MPEG standard, .mpd manifest, .mp4 segments (CMAF)
  Both supported at CDN edge with format negotiation

Cache strategy for video:
  - Segments (immutable): Cache-Control: public, max-age=31536000, immutable
  - Manifests (live): Cache-Control: public, max-age=2, stale-while-revalidate=60
  - For live streams: use short TTL + stale-while-revalidate

Chunked transfer for large files:
  CDN uses Range requests and chunked encoding:
  1. Client requests /video/seg001.ts with Range: bytes=0-1048575
  2. CDN checks if it has segment cached
  3. On miss, CDN fetches from origin using Range requests
  4. CDN can begin streaming to client before full segment is cached
     (byte-range caching + streaming)
```

### 5.12 DDoS Protection at CDN Edge

```
DDoS Protection Layers:

Layer 3/4 (Network Layer):
  - Anycast absorbs volumetric attacks (each POP absorbs traffic)
  - BGP blackholing for extreme attacks (null-route at ISP level)
  - Rate limiting by IP at packet level (iptables/XDP/eBPF)

Layer 7 (Application Layer):
  - WAF (Web Application Firewall): OWASP rules, custom rules
  - Rate limiting by IP, ASN, country, user agent
  - Challenge pages (Captcha, JS challenge) for suspicious traffic
  - Bot fingerprinting: TLS fingerprint, browser fingerprint

+----------------------------+
|  Incoming Request          |
+----------------------------+
          |
          v
+----------------------------+
|  IP Reputation Check       |  Block known malicious IPs
+----------------------------+
          |
          v
+----------------------------+
|  Rate Limiter              |  10,000 req/min per IP sliding window
+----------------------------+
          |
          v
+----------------------------+
|  WAF Rules                 |  SQL injection, XSS, RCE patterns
+----------------------------+
          |
          v
+----------------------------+
|  Bot Detection             |  JS challenge, Captcha, TLS fingerprint
+----------------------------+
          |
          v
+----------------------------+
|  Edge Cache / Origin       |  Only legitimate traffic reaches here
+----------------------------+

Anycast DDoS absorption:
  Attack generates 10 Tbps of traffic
  Traffic is distributed across 300 POPs via anycast
  Each POP handles 10 Tbps / 300 = ~33 Gbps (within capacity)
  Volumetric attack is absorbed; no single POP is overwhelmed

Rate limiting algorithms:
  - Token bucket: allows bursting, good for API rate limits
  - Sliding window: smooth rate enforcement
  - Fixed window: simple, cheaper but allows burst at boundaries
```

### 5.13 Cache Hit Ratio Optimization

```
Target: > 95% cache hit ratio for static content

Factors reducing cache hit ratio:
  1. Query string proliferation: /img.jpg?ts=1234567890 (unique per request)
  2. Cookie-keyed cache: each user session = unique cache entry
  3. Low TTL: too short TTL causes frequent origin fetches
  4. Low popularity: long-tail content misses frequently
  5. Cache eviction: LRU eviction removes content before it's requested again

Optimization techniques:

1. Query parameter normalization and stripping:
   - Identify tracking params: utm_*, fbclid, gclid
   - Strip from cache key (but forward to origin for analytics)
   - Sort remaining params alphabetically: b=2&a=1 -> a=1&b=2

2. Cache warming (pre-population):
   - Before deploying new content, CDN proactively fetches it
   - Use sitemap.xml to discover URLs to pre-warm
   - Especially important for launch events or marketing campaigns

3. Prefetching:
   - Analyze access patterns: if /page/1 is requested, prefetch /page/2
   - Edge function can trigger async prefetch on cache hit

4. Long-tail content strategies:
   - Long-tail: 80% of URLs get < 1% of traffic
   - Strategy: Don't try to cache all long-tail, focus on top 20%
   - Use larger L2/Shield caches to handle long-tail with fewer origin hits

5. Cache key tuning:
   - Reduce Vary header fields to minimum necessary
   - Use Accept-Encoding in cache key but normalize (gzip vs br -> two entries)

6. Monitoring and alerting:
   - Alert if cache hit ratio drops below 90% (possible query string attack)
   - Monitor by content type (images should be near 99%, HTML near 80%)

Expected hit ratios by content type:
  Static images (immutable with hash): 99%+
  CSS/JS (versioned):                  99%+
  HTML pages:                          70-85%
  API responses:                       20-60%
  Personalized content:                0% (not cached)
```

### 5.14 Multi-CDN Strategy

```
Multi-CDN Architecture:

+---------------------------+
|   Traffic Controller      |
|   (DNS-based steering)    |
+---------------------------+
     |         |        |
     v         v        v
+---------+ +--------+ +-------+
| CDN A   | | CDN B  | | CDN C |
|(Primary)| |(Failover|(Low    |
|Cloudflare| |Fastly) | |cost)  |
|         | |        | |AWS CF |
+---------+ +--------+ +-------+

Traffic steering decisions:
  - Health check: if CDN A has high error rate -> switch to CDN B
  - Cost: route low-priority traffic to cheapest CDN
  - Geographic: CDN A for US, CDN B for EU, CDN C for AP
  - Performance: real-user-monitoring (RUM) selects lowest latency CDN

RUM-based steering:
  1. Client loads page, reports CDN latency to analytics
  2. Analytics aggregates by region, ISP, CDN
  3. Traffic controller updates DNS weights every minute
  4. Clients directed to best-performing CDN for their context

Failover flow:
  CDN A health check fails (status > 5% error rate)
  -> Traffic controller updates DNS TTL=0 (or uses anycast switch)
  -> CDN B begins receiving traffic
  -> Alert sent to operations team
  -> CDN A recovers -> gradual traffic shift back (canary: 10% -> 50% -> 100%)

Benefits:
  - Redundancy: CDN outage doesn't take down service
  - Cost: leverage multiple CDN pricing models
  - Coverage: different CDNs may have better coverage in specific regions
  - Negotiation: leverage competition between CDN vendors
```

### 5.15 Real-Time Analytics: Per-POP Metrics, Cache Hit Ratios, Bandwidth

```
Analytics Pipeline:

Edge POP (Tokyo)
  |  Every request generates a log event:
  |  {
  |    "timestamp": 1709250000,
  |    "pop": "nrt-01",
  |    "cache_status": "HIT",
  |    "method": "GET",
  |    "url": "/assets/logo.png",
  |    "response_code": 200,
  |    "bytes_sent": 45230,
  |    "ttfb_ms": 4,
  |    "client_ip_hash": "sha256(ip)",
  |    "country": "JP",
  |    "user_agent_class": "browser"
  |  }
  |
  | Streaming log shipping (Kafka Producer at edge)
  v
+------------------+
|  Kafka Cluster   |  (regional Kafka clusters, replicated globally)
+------------------+
  |
  | Consumers:
  +---> Real-time stream processor (Flink / Spark Streaming)
  |       - Compute 1-minute rollups per POP
  |       - Detect anomalies (traffic spike, error rate spike)
  |       - Write to time-series DB
  |
  +---> Raw log storage (S3 / GCS)
  |       - Long-term retention for billing, debugging
  |
  +---> Alerting consumer
          - PagerDuty alerts on SLO breach

Time-series DB (ClickHouse):
  - Optimized for analytical queries on time-series data
  - Columnar storage: fast aggregations on bandwidth, request counts
  - TTL policies: high-resolution data (1s) kept 7 days, hourly kept 1 year

Key metrics tracked:
  - Requests per second (total, by POP, by status code)
  - Cache hit ratio (by content type, by POP)
  - Bandwidth (ingress/egress per POP)
  - Origin fetch rate
  - TTFB (time to first byte) percentiles
  - Error rate (4xx, 5xx)
  - Purge propagation time
  - Edge function execution time

Dashboard refresh:
  - Real-time: 1-second granularity via WebSocket streaming
  - Operational: 1-minute aggregates
  - Billing: hourly/daily rollups
```

---

## 6. Scaling Strategy

### Horizontal Scaling Within a POP

```
Load Balancer (L4)
     |
     +------+------+------+
     |      |      |      |
  Server1 Server2 Server3 ...ServerN

Servers are stateless (cache is shared via consistent hashing).
Add servers as traffic grows; consistent hashing minimizes cache churn.
```

### Adding New POPs

```
Process for adding a new POP:
  1. Provision physical servers in new data center
  2. Install CDN edge software
  3. Register POP in control plane (config, routing rules)
  4. BGP peer with local ISPs (anycast routing takes effect)
  5. Configure parent POP (L2 regional or Origin Shield)
  6. POP starts receiving traffic (warm-up period: L1 cache fills)
  7. Monitor cache hit ratio, latency, error rate

POP placement strategy:
  - Tier 1: Major metropolitan areas (NYC, London, Tokyo, Singapore, Frankfurt)
  - Tier 2: Secondary cities (Atlanta, Amsterdam, Sydney, Mumbai)
  - Tier 3: ISP-specific (inside major ISP networks = eyeball POPs)
  - Dense presence in high-traffic regions reduces latency to < 10ms
```

### Cache Storage Scaling

```
SSD tiering:
  Hot data:  NVMe SSD  (fast, expensive, ~10 TB/node)
  Warm data: SATA SSD  (medium, larger, ~100 TB/node)
  Cold data: HDD       (slow, cheap, ~1 PB/node)

Cache eviction:
  LRU (Least Recently Used) for each tier
  Objects promoted: HDD -> SSD on access
  Objects demoted: SSD -> HDD when SSD is full
```

---

## 7. Cost Model

### Bandwidth Pricing

```
CDN bandwidth costs (typical):
  - CDN egress to clients: $0.008/GB (bulk pricing, ~80% cheaper than cloud egress)
  - Origin egress to CDN: $0.09/GB (cloud provider pricing, e.g. AWS S3)
  - Between CDN POPs: Near-free (internal CDN network)

Cost calculation for our scale:
  Total egress: 2,000 TB/day = 2,000,000 GB/day
  CDN cost:     2,000,000 GB * $0.008 = $16,000/day = $480,000/month

  Without CDN (origin egress):
  Total egress: 2,000 TB/day at $0.09/GB = $180,000/day = $5,400,000/month

  Savings: $5,400,000 - $480,000 = $4,920,000/month (91% savings)

  Origin fetch egress (5% of traffic):
  100 TB/day * $0.09/GB = $9,000/day = $270,000/month
```

### Request Pricing

```
CDN request pricing (typical):
  HTTP requests:  $0.0075 per 10,000 requests
  HTTPS requests: $0.010  per 10,000 requests

Request cost:
  10B requests/day = 1,000,000 batches of 10,000
  Cost: 1,000,000 * $0.010 = $10,000/day = $300,000/month

Edge compute (Cloudflare Workers pricing):
  First 100K requests/day: Free
  Additional: $0.50 per 1M requests

Total estimated monthly CDN cost:
  Bandwidth:      $480,000
  Requests:       $300,000
  Edge compute:   $50,000
  Overhead:       $50,000
  Total:          ~$880,000/month

vs. Origin serving without CDN: ~$5,400,000/month
Net savings: ~$4,520,000/month (84% savings)
```

---

## 8. Trade-offs

```
+------------------------------------------+-----------------------------+-----------------------------+
| Decision                                 | Option A                    | Option B                    |
+------------------------------------------+-----------------------------+-----------------------------+
| Cache consistency vs availability        | Short TTL (strong consist.) | Long TTL + purge API        |
|                                          | + frequent origin fetches   | + stale risk if purge fails |
+------------------------------------------+-----------------------------+-----------------------------+
| Anycast vs GeoDNS routing               | Anycast (network-layer)     | GeoDNS (DNS-layer)          |
|                                          | + automatic, no DNS TTL     | + more control, simpler     |
|                                          | - requires BGP peering       | - DNS TTL limits failover   |
+------------------------------------------+-----------------------------+-----------------------------+
| Push vs Pull CDN                         | Push: pre-populated          | Pull: on-demand             |
|                                          | + no cold miss latency       | + simpler deployment        |
|                                          | - requires CI/CD integration | - first-request latency     |
+------------------------------------------+-----------------------------+-----------------------------+
| Origin Shield: single vs multi-region    | Single origin shield        | Multi-region shield         |
|                                          | + maximum collapse          | + lower shield-origin RTT   |
|                                          | - single point of failure   | - more complexity           |
+------------------------------------------+-----------------------------+-----------------------------+
| Cache key: include/exclude query params  | Include all params          | Whitelist only known params |
|                                          | + correct per-variant cache | + better hit ratio          |
|                                          | - poor hit ratio (long-tail)| - risk of wrong content     |
+------------------------------------------+-----------------------------+-----------------------------+
| TLS termination: edge vs passthrough     | Edge TLS termination        | SSL passthrough to origin   |
|                                          | + CDN can read/cache HTTP   | + E2E encryption            |
|                                          | + cert management at CDN    | - CDN can't cache           |
+------------------------------------------+-----------------------------+-----------------------------+
| Edge compute: V8 Isolates vs containers  | V8 Isolates (cold: 0ms)     | Containers (cold: 100ms+)   |
|                                          | + no cold start              | + full runtime, any language|
|                                          | - JS/WASM only              | - latency on cold start     |
+------------------------------------------+-----------------------------+-----------------------------+
```

---

## 9. Common Interview Follow-ups

**Q: How do you handle cache stampede (thundering herd)?**

```
Problem: 10,000 clients request same URL at same time, all get cache miss,
         all 10,000 requests hit origin simultaneously.

Solutions:
1. Request coalescing (locking):
   - First request acquires lock for that cache key
   - Subsequent requests wait on lock
   - Origin receives exactly 1 request
   - All waiters receive cached response

2. Probabilistic early revalidation:
   - When cache TTL is within 10% of expiry, randomly revalidate
   - Avoids synchronized expiry

3. Jitter on TTL:
   - Instead of TTL=3600, use TTL = 3600 + random(0, 600)
   - Spreads expiry across time window

4. Origin Shield:
   - All 300 POPs coalesce at Shield, Shield sends single request to origin
```

**Q: How do you implement real-time purge propagation in < 5 seconds?**

```
Architecture:
1. Purge API receives request
2. Write purge event to Kafka (low latency: < 1ms)
3. Each POP has dedicated Kafka consumer
4. Consumer receives event, marks objects stale: < 100ms
5. Total: 1ms + consumer lag + network RTT

Kafka consumer at each POP:
  - Dedicated consumer group per POP
  - Topic partitioned for parallelism
  - At-least-once delivery (idempotent purge operations)

Fallback: polling
  If Kafka consumer is down, POP polls purge API every 30 seconds
  (eventual consistency, but bounded to 30s window)
```

**Q: How do you handle private/authenticated content on CDN?**

```
Options:
1. Signed URLs:
   - Origin generates URL with HMAC signature + expiry
   - CDN validates signature at edge (edge function)
   - URL: /protected/video.mp4?expires=1709250000&sig=abc123
   - CDN caches content under signed-URL cache key
   - Separate cache for each user? No -> cache under unsigned key,
     validate signature separately

2. Edge-side auth:
   - Edge function validates JWT/session token
   - On valid token: serve cached (shared) content
   - On invalid token: return 401

3. Vary on Authorization (bad):
   - CDN stores separate cache entry per Authorization header
   - Cache hit ratio approaches 0% (unique per user)
   - Never use this for high-traffic content
```

**Q: How does CDN interact with service workers?**

```
Client-side caching vs CDN caching:
  Service Worker (client): browser-side cache, offline support
  CDN (network): shared cache, all users benefit

  Request flow with both:
  Browser Request
    -> Service Worker cache (hit: return, miss: continue)
    -> CDN edge cache (hit: return, miss: continue)
    -> Origin

  CDN cache-control must be compatible with service worker strategy.
  Use Vary: Accept-Encoding but not Vary: Cookie for CDN-cached assets.
```

**Q: How do you handle cache key collisions or cache poisoning?**

```
Cache poisoning attack:
  Attacker sends: GET /page HTTP/1.1
                  Host: cdn.example.com
                  X-Forwarded-Host: evil.com

  If CDN includes X-Forwarded-Host in cache key and response:
  Next user's response contains evil.com in content.

Prevention:
1. Strip dangerous headers before caching (X-Forwarded-Host, X-Original-URL)
2. Validate that cache key headers are allowlisted
3. Do not reflect request headers in cached response body
4. Use strict cache key definitions (only URL + whitelisted headers)

Web Cache Deception:
  Attacker tricks user to request: /account?/style.css
  CDN caches it as a static CSS file (based on .css extension)
  Other users receive victim's account data.

Prevention:
1. Check Content-Type of response, not URL extension
2. Only cache responses with cacheable Content-Type (image/*, text/css, etc.)
3. Validate that response Cache-Control allows caching before storing
```

**Q: How do you implement geo-restriction at CDN edge?**

```
Edge function (Cloudflare Workers example):

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

async function handleRequest(request) {
  const country = request.cf.country  // Cloudflare provides geo-IP
  const blockedCountries = ['CN', 'RU', 'KP']  // from KV store

  if (blockedCountries.includes(country)) {
    return new Response('Content not available in your region', {
      status: 451,  // HTTP 451: Unavailable For Legal Reasons
      headers: { 'Content-Type': 'text/plain' }
    })
  }

  return fetch(request)  // forward to cache/origin
}
```

**Q: How do you measure and optimize Time to First Byte (TTFB) at CDN?**

```
TTFB components:
  1. DNS resolution:      5-50ms (GeoDNS lookup)
  2. TCP connect:         1-20ms (nearby POP)
  3. TLS handshake:       5-20ms (TLS 1.3 1-RTT)
  4. HTTP request:        1-5ms
  5. Cache lookup:        < 1ms (SSD)
  6. Response transmission: dependent on object size

Optimization:
  - Preconnect: hint browser to preconnect to CDN domain
    <link rel="preconnect" href="https://cdn.example.com">
  - HTTP/2 server push: CDN pushes critical resources
  - TLS 0-RTT: eliminate TLS handshake for returning clients
  - Keep-alive: reuse TCP connections for multiple requests
  - HTTP/3: eliminate TCP handshake entirely for UDP

Target TTFB breakdown:
  DNS:        20ms  (cached after first request)
  TCP+TLS:    15ms  (with session resumption: 0ms)
  Request:     2ms
  Cache lookup: 1ms
  Total:      ~38ms (well under 50ms SLA for cache hits)
```

**Q: Explain how CDN handles WebSockets and Server-Sent Events.**

```
Standard CDN caching doesn't apply to WebSockets (stateful, bidirectional).

WebSocket at CDN:
  - CDN acts as a transparent TCP proxy
  - Upgrades from HTTP to WebSocket (101 Switching Protocols)
  - Maintains long-lived TCP connection to origin
  - CDN adds value: TLS termination, DDoS protection, load balancing
  - No caching occurs

Server-Sent Events (SSE):
  - Unidirectional streaming from server to client
  - Content-Type: text/event-stream
  - CDN forwards stream but cannot cache (streaming response)
  - Some CDNs support Edge SSE: events generated at edge from KV/Pub-Sub
    (e.g. Cloudflare Durable Objects)

Recommendation:
  - For real-time data: use SSE or WebSocket through CDN as proxy
  - For pub/sub at edge scale: Cloudflare Durable Objects / Fastly Fanout
  - Cache what can be cached (static assets), stream what must be streamed
```

---

## 10. Summary Architecture Diagram

```html preview title="Summary Architecture Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Summary Architecture Diagram</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Summary Architecture Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 804" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-2-2-title 25-content-delivery-network-2-2-desc">
        <title id="25-content-delivery-network-2-2-title">Summary Architecture Diagram</title>
        <desc id="25-content-delivery-network-2-2-desc">Architecture diagram for 10. Summary Architecture Diagram illustrating relationships across Browser / Mobile / IoT, GeoDNS / Anycast DNS, L1 Edge PoP WAF/DDoS/Rate Limiter | TLS 1.3 + OCSP Stapling Edge Compute (V8 Isola</desc>
        <defs>
          <pattern id="25-content-delivery-network-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="25-content-delivery-network-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="25-content-delivery-network-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="25-content-delivery-network-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="25-content-delivery-network-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#25-content-delivery-network-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 451,112 V 124 Q 451,132 443,132 H 354 Q 346,132 346,140 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 513,112 V 140 Q 513,148 521,148 H 584 Q 592,148 592,156 V 192" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#25-content-delivery-network-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 555,276 V 288 Q 555,296 547,296 H 368 Q 360,296 360,304 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 629,276 V 304 Q 629,312 621,312 H 618 Q 610,312 610,320 V 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 614,432 V 452 Q 614,460 606,460 H 488 Q 480,460 480,468 V 504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 484,588 V 604 Q 484,608 480,608 H 480 Q 476,608 476,612 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#25-content-delivery-network-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 513,112 V 140 Q 513,148 521,148 H 584 Q 592,148 592,156 V 192"/>
        <rect class="dd-mask" x="370" y="139" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="148" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DNS / IP</text>
        <rect class="dd-mask" x="502" y="129" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="552" y="138" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS (HTTP/3 Q…</text>
        <rect class="dd-mask" x="440" y="303" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="458" y="312" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SYNC</text>
        <rect class="dd-mask" x="618" y="332" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="660" y="341" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">L1 CACHE MISS</text>
        <rect class="dd-mask" x="505" y="441" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="547" y="450" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">L2 CACHE MISS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Browser / Mobile / IoT">
          <rect class="dd-mask" x="384" y="48" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="384" y="48" width="196" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="392" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="408" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="482" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser / Mobile / IoT</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: GeoDNS / Anycast DNS, L1 Edge PoP">
          <rect class="dd-mask" x="256" y="200" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="256" y="200" width="180" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="264" y="206" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="278" y="215" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="346" y="243" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GeoDNS / Anycast DNS</text>
          <rect class="dd-mask" x="476" y="192" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="476" y="192" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="484" y="198" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="502" y="207" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="592" y="231" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L1 Edge PoP</text>
          <text class="dd-txt-muted" x="592" y="249" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WAF/DDoS/Rate Limiter | TLS 1.3 +</text>
          <text class="dd-txt-muted" x="592" y="262" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">OCSP Stapling · Edge Compute (V8 Iso…</text>
          <text class="dd-wm-accent" x="700" y="270" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Control Plane, L2 Regional Cache PoP">
          <rect class="dd-mask" x="248" y="356" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="356" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="256" y="362" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="270" y="371" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Control Plane</text>
          <text class="dd-txt-muted" x="360" y="413" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Config | Purge | Analytics | Cert</text>
          <text class="dd-txt-muted" x="360" y="426" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Mgr</text>
          <rect class="dd-mask" x="512" y="364" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="512" y="364" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="520" y="370" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="538" y="379" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="610" y="401" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L2 Regional Cache PoP</text>
          <text class="dd-txt-muted" x="610" y="419" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">L2 Cache (SATA SSD, ~500 GB)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Origin Shield">
          <rect class="dd-mask" x="372" y="504" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="504" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="510" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="519" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="543" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Shield</text>
          <text class="dd-txt-muted" x="480" y="561" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Request Coalescing + Large Cache</text>
          <text class="dd-txt-muted" x="480" y="574" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(~5 TB)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Origin Server">
          <rect class="dd-mask" x="372" y="652" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="652" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="658" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="667" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="689" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Server</text>
          <text class="dd-txt-muted" x="480" y="707" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Web Server / S3 / Customer Infra</text>
        </g>
        <line class="dd-rule" x1="40" y1="752" x2="920" y2="752" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="768" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="780" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-external" x="150" y="780" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="270" y="780" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="390" y="780" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="410" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="505" y="780" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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
