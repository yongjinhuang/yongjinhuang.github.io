# Design an API Gateway & Service Mesh (Kong / Envoy / Istio)

---

## 1. Requirements Clarification

### Functional Requirements

| #   | Requirement                      | Description                                                                                                             |
| --- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1   | Request Routing                  | Route incoming requests to the correct upstream service based on path, host, headers, or query parameters               |
| 2   | Authentication & Authorization   | Validate API keys, JWT tokens, and OAuth2/OIDC tokens at the gateway before forwarding requests                         |
| 3   | Rate Limiting                    | Enforce per-client, per-endpoint, and global rate limits using sliding window counters                                  |
| 4   | Load Balancing                   | Distribute traffic across service instances using configurable algorithms                                               |
| 5   | Request/Response Transformation  | Add, remove, or rewrite headers; translate between REST and gRPC; reshape payloads                                      |
| 6   | Circuit Breaker                  | Detect upstream failures, open the circuit, and fail fast to prevent cascade failures                                   |
| 7   | Retry & Timeout                  | Apply retry budgets with exponential backoff and per-request deadline propagation                                       |
| 8   | TLS Termination                  | Terminate inbound TLS; optionally re-encrypt to upstream (mTLS in service mesh)                                         |
| 9   | Service Discovery                | Dynamically resolve upstream addresses via DNS or a service registry (Consul, etcd)                                     |
| 10  | Observability                    | Emit distributed traces, metrics (latency, error rate, saturation), and structured access logs                          |
| 11  | API Versioning                   | Support URL-path versioning (`/v1/`, `/v2/`) and header-based versioning (`Accept: application/vnd.api+json;version=2`) |
| 12  | Plugin / Middleware Architecture | Composable filter chain so teams can add cross-cutting concerns without modifying services                              |
| 13  | Canary & Traffic Splitting       | Progressively shift a percentage of traffic to a new service version                                                    |
| 14  | Service Mesh Sidecar             | Inject Envoy sidecar proxies into every pod; manage the data plane from a central control plane (Istio)                 |
| 15  | mTLS Between Services            | Issue short-lived X.509 certificates to every workload; enforce mutual TLS for all east-west traffic                    |

### Non-Functional Requirements

| #   | Requirement                      | Target                                                                 |
| --- | -------------------------------- | ---------------------------------------------------------------------- |
| 1   | Added latency (gateway overhead) | < 5ms p99                                                              |
| 2   | Throughput                       | 1,000,000+ req/sec sustained                                           |
| 3   | Availability                     | 99.999% (< 5.26 min downtime/year)                                     |
| 4   | Horizontal scalability           | Linear scale-out with no single bottleneck                             |
| 5   | Configuration propagation        | < 1 second from control plane to all data plane nodes                  |
| 6   | Certificate rotation             | Automatic rotation; zero-downtime; rotation < 24 hours                 |
| 7   | Observability coverage           | 100% of requests traced and metered                                    |
| 8   | Security                         | Zero-trust: every service-to-service call authenticated and authorized |
| 9   | Fault isolation                  | One service failure must not cascade to others                         |
| 10  | Multi-region                     | Active-active across at least 3 geographic regions                     |

### Scale Estimation

```
Traffic:
  Peak requests/sec:      1,000,000 (1M RPS)
  Average request size:   2 KB (headers + small JSON body)
  Average response size:  5 KB
  Inbound bandwidth:      1M * 2 KB  = 2 GB/s
  Outbound bandwidth:     1M * 5 KB  = 5 GB/s
  Total bandwidth:        ~7 GB/s at gateway layer

Services & Endpoints:
  Microservices:          500
  Endpoints (routes):     10,000
  Service instances:      500 services * ~20 replicas = 10,000 pods
  Sidecars (mesh):        10,000 Envoy sidecar proxies

Gateway Nodes:
  Each gateway node handles ~100K RPS (NGINX/Kong benchmarks)
  Nodes needed:           1M / 100K = 10 nodes (minimum)
  With 3x headroom:       30 nodes across 3 regions (10 per region)
  CPU per node:           32 vCPUs (non-blocking event loop)
  RAM per node:           64 GB (connection table + route cache)

Rate Limit Store (Redis):
  Counters per client/endpoint pair:   10,000 endpoints * 100K clients = 1B counters
  Each counter:                        ~50 bytes
  Hot counters (active in 1-min window): ~10M active
  Redis memory:           10M * 50 bytes = 500 MB — fits in single Redis cluster node
  Redis ops/sec:          2 ops per request (read+increment) = 2M ops/sec
  Redis cluster shards:   6 shards * 500K ops each

Config / xDS (Control Plane):
  Route table:            10,000 routes * 1 KB = 10 MB
  xDS push to 10K sidecars: 10 MB * 10,000 = 100 GB (full state, rare)
  Incremental xDS delta:  ~1 KB per change * 10,000 = 10 MB (routine)
  Push latency target:    < 1 second

Certificates (mTLS):
  Workloads:              10,000
  Certificate size:       2 KB each
  Rotation every 24h:     10,000 certs/day = ~7 certs/sec (easily handled by Vault/SPIRE)

Access Log Storage:
  Log entry:              ~1 KB
  1M RPS * 1 KB = 1 GB/sec raw logs
  With sampling (1:100):  10 MB/sec
  Daily at 1:100 sample:  10 MB * 86,400 = ~864 GB/day
  Full logs (short TTL 7 days, sampled after): ~864 GB * 7 = ~6 TB
```

---

## 2. API Design

### Gateway Management API

```
GET    /admin/v1/services                  List all registered upstream services
POST   /admin/v1/services                  Register a new upstream service
PUT    /admin/v1/services/{serviceId}      Update service configuration
DELETE /admin/v1/services/{serviceId}      Deregister a service

GET    /admin/v1/routes                    List all routes
POST   /admin/v1/routes                    Create a new route (path/host/header matching rules)
PUT    /admin/v1/routes/{routeId}          Update a route
DELETE /admin/v1/routes/{routeId}          Delete a route

GET    /admin/v1/plugins                   List all active plugins
POST   /admin/v1/plugins                   Attach a plugin to a service or route
DELETE /admin/v1/plugins/{pluginId}        Detach a plugin

GET    /admin/v1/consumers                 List API consumers
POST   /admin/v1/consumers                 Create a consumer (client identity)
POST   /admin/v1/consumers/{id}/key-auth   Issue an API key for a consumer
POST   /admin/v1/consumers/{id}/jwt        Add a JWT credential for a consumer

GET    /admin/v1/upstreams/{name}/health   Health check status for all targets
POST   /admin/v1/upstreams/{name}/targets  Add a target (host:port) to an upstream
DELETE /admin/v1/upstreams/{name}/targets/{targetId}  Remove a target
```

**POST /admin/v1/routes Request:**

```json
{
  "name": "orders-v2-route",
  "service": { "id": "svc_orders" },
  "protocols": ["https"],
  "methods": ["GET", "POST", "PUT"],
  "paths": ["/v2/orders", "/v2/orders/.*"],
  "headers": {
    "X-Feature-Flag": ["orders-v2"]
  },
  "strip_path": false,
  "preserve_host": true,
  "plugins": [
    {
      "name": "rate-limiting",
      "config": { "minute": 1000, "policy": "redis" }
    },
    { "name": "jwt", "config": { "secret_is_base64": false } }
  ]
}
```

**POST /admin/v1/services Request:**

```json
{
  "name": "orders-service",
  "protocol": "http",
  "host": "orders.internal.svc.cluster.local",
  "port": 8080,
  "path": "/",
  "connect_timeout": 5000,
  "read_timeout": 30000,
  "write_timeout": 30000,
  "retries": 3,
  "health_checks": {
    "active": {
      "http_path": "/healthz",
      "interval": 10,
      "healthy": { "successes": 2 },
      "unhealthy": { "http_failures": 3, "interval": 5 }
    }
  }
}
```

### Health & Observability Endpoints

```
GET  /status                  Gateway node health (liveness probe)
GET  /ready                   Gateway node readiness (readiness probe)
GET  /metrics                 Prometheus metrics endpoint
GET  /debug/pprof             Go pprof profiling endpoint (admin only)
```

**GET /metrics (Prometheus text format excerpt):**

```
# HELP gateway_requests_total Total number of requests proxied
# TYPE gateway_requests_total counter
gateway_requests_total{service="orders",route="orders-v2-route",status="200"} 1482903

# HELP gateway_request_duration_seconds Request latency histogram
# TYPE gateway_request_duration_seconds histogram
gateway_request_duration_seconds_bucket{service="orders",le="0.005"} 1200000
gateway_request_duration_seconds_bucket{service="orders",le="0.01"} 1400000
gateway_request_duration_seconds_bucket{service="orders",le="0.025"} 1480000
gateway_request_duration_seconds_bucket{service="orders",le="+Inf"} 1482903

# HELP gateway_upstream_health Upstream target health (1=healthy, 0=unhealthy)
# TYPE gateway_upstream_health gauge
gateway_upstream_health{service="orders",target="10.0.1.5:8080"} 1
gateway_upstream_health{service="orders",target="10.0.1.6:8080"} 0
```

---

## 3. Data Model

### Route Configuration Schema

```sql
CREATE TABLE services (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(256) UNIQUE NOT NULL,
    protocol    VARCHAR(16) NOT NULL DEFAULT 'http',
    host        VARCHAR(512) NOT NULL,
    port        INTEGER NOT NULL,
    path        VARCHAR(1024) DEFAULT '/',
    connect_timeout_ms  INTEGER DEFAULT 5000,
    read_timeout_ms     INTEGER DEFAULT 30000,
    write_timeout_ms    INTEGER DEFAULT 30000,
    retries     INTEGER DEFAULT 3,
    tags        TEXT[],
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE routes (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(256) UNIQUE NOT NULL,
    service_id  UUID REFERENCES services(id) ON DELETE CASCADE,
    protocols   TEXT[] DEFAULT ARRAY['https'],
    methods     TEXT[],
    hosts       TEXT[],
    paths       TEXT[],
    headers     JSONB,           -- { "header-name": ["value1"] }
    strip_path  BOOLEAN DEFAULT FALSE,
    preserve_host BOOLEAN DEFAULT FALSE,
    priority    INTEGER DEFAULT 0,
    tags        TEXT[],
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE consumers (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username    VARCHAR(256) UNIQUE NOT NULL,
    custom_id   VARCHAR(256),
    tags        TEXT[],
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE api_keys (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consumer_id UUID REFERENCES consumers(id) ON DELETE CASCADE,
    key         VARCHAR(256) UNIQUE NOT NULL,
    key_prefix  VARCHAR(16),     -- first 8 chars, shown in UI
    ttl         INTEGER,         -- NULL = never expires
    created_at  TIMESTAMPTZ DEFAULT now(),
    last_used   TIMESTAMPTZ,
    enabled     BOOLEAN DEFAULT TRUE
);

CREATE TABLE jwt_credentials (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consumer_id UUID REFERENCES consumers(id) ON DELETE CASCADE,
    algorithm   VARCHAR(16) DEFAULT 'RS256',
    key         TEXT NOT NULL,   -- kid / issuer
    secret      TEXT,            -- HMAC secret or RSA public key PEM
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE plugins (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(128) NOT NULL,
    service_id  UUID REFERENCES services(id) ON DELETE CASCADE,
    route_id    UUID REFERENCES routes(id) ON DELETE CASCADE,
    consumer_id UUID REFERENCES consumers(id) ON DELETE CASCADE,
    config      JSONB NOT NULL DEFAULT '{}',
    enabled     BOOLEAN DEFAULT TRUE,
    protocols   TEXT[] DEFAULT ARRAY['http','https'],
    created_at  TIMESTAMPTZ DEFAULT now(),
    -- At most one scope may be set (0 = global plugin, 1 = scoped to service, route, or consumer)
    CONSTRAINT plugin_scope CHECK (
        (service_id IS NOT NULL)::INT +
        (route_id IS NOT NULL)::INT +
        (consumer_id IS NOT NULL)::INT <= 1
    )
);

CREATE TABLE upstreams (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(256) UNIQUE NOT NULL,  -- used as DNS name
    algorithm   VARCHAR(32) DEFAULT 'round-robin',
    hash_on     VARCHAR(32),     -- 'header', 'cookie', 'ip', 'consumer'
    hash_on_header VARCHAR(256),
    slots       INTEGER DEFAULT 1000,
    healthchecks JSONB,
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE targets (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    upstream_id UUID REFERENCES upstreams(id) ON DELETE CASCADE,
    target      VARCHAR(512) NOT NULL,  -- host:port
    weight      INTEGER DEFAULT 100,
    created_at  TIMESTAMPTZ DEFAULT now(),
    UNIQUE(upstream_id, target)
);
```

### Rate Limit Counter Schema (Redis)

```
# Sliding window counter keys
Key pattern:  rl:{consumer_id}:{route_id}:{window_start_unix}
Type:         String (integer)
TTL:          window_size * 2

# Token bucket keys
Key pattern:  tb:{consumer_id}:{endpoint_hash}
Type:         Hash  { tokens: 950, last_refill: 1709500800 }

# Circuit breaker state keys
Key pattern:  cb:{service_id}:{instance}
Type:         Hash  { state: "open", failures: 5, opened_at: 1709500800, half_open_at: 1709500860 }
TTL:          cooldown_period (e.g., 60 seconds)

# Distributed lock for config reload
Key pattern:  lock:config:{node_id}
Type:         String
TTL:          5 seconds
```

### xDS Configuration Snapshot (Control Plane — stored in etcd)

```json
{
  "version": "2024-03-01T00:00:00Z-abc123",
  "listener_discovery_service": {
    "listeners": [
      {
        "name": "ingress_https",
        "address": "0.0.0.0:443",
        "filter_chains": [
          {
            "tls": { "cert": "...", "key": "..." },
            "filters": [
              { "name": "envoy.filters.network.http_connection_manager" }
            ]
          }
        ]
      }
    ]
  },
  "route_discovery_service": {
    "virtual_hosts": [
      {
        "name": "orders",
        "domains": ["api.example.com"],
        "routes": [
          {
            "match": { "prefix": "/v2/orders" },
            "route": { "cluster": "orders-v2", "timeout": "30s" }
          }
        ]
      }
    ]
  },
  "cluster_discovery_service": {
    "clusters": [
      {
        "name": "orders-v2",
        "lb_policy": "LEAST_REQUEST",
        "load_assignment": {
          "endpoints": [
            { "address": "10.0.1.5", "port": 8080, "health": "HEALTHY" },
            { "address": "10.0.1.6", "port": 8080, "health": "HEALTHY" }
          ]
        },
        "circuit_breakers": {
          "max_connections": 1024,
          "max_pending_requests": 1024,
          "max_requests": 1024,
          "max_retries": 3
        }
      }
    ]
  }
}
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
      max-width: 1292px;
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
    svg { display: block; width: 100%; min-width: 1292px; }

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1292 1360" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-0-0-title 36-api-gateway-0-0-desc">
        <title id="36-api-gateway-0-0-title">High-Level Architecture</title>
        <desc id="36-api-gateway-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Client Apps (Web/Mobile/CLI), Partner APIs (3rd Party OAuth), Internal Tools (Admin Portal), Global Load Balancer / Anycast DNS (AWS R</desc>
        <defs>
          <pattern id="36-api-gateway-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-api-gateway-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-api-gateway-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-api-gateway-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-api-gateway-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-api-gateway-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="684" y="48" width="536" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="696" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="762" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CONTROL PLANE (SEPARA…</text>
        <path class="dd-line-link" d="M 164,152 V 188 Q 164,196 172,196 H 592 Q 600,196 600,204 V 296" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 368,152 V 204 Q 368,212 376,212 H 594 a 6,6 0 0,1 12,0 H 638 Q 646,212 646,220 V 296" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 572,152 V 220 Q 572,228 580,228 H 594 a 6,6 0 0,1 12,0 H 640 a 6,6 0 0,1 12,0 H 684 Q 692,228 692,236 V 296" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 604,396 V 424 Q 604,432 596,432 H 394 Q 386,432 386,440 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 650,396 V 444 Q 650,448 646,448 H 646 Q 642,448 642,452 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 696,396 V 456 Q 696,464 704,464 H 894 Q 902,464 902,472 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 390,600 V 628 Q 390,636 398,636 H 586 Q 594,636 594,644 V 736" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-api-gateway-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 634,600 V 652 H 638 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 906,600 V 660 Q 906,668 898,668 H 690 Q 682,668 682,676 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 583,820 V 848 Q 583,856 575,856 H 348 Q 340,856 340,864 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 618,820 V 864 Q 618,872 610,872 H 552 Q 544,872 544,880 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 654,820 V 880 Q 654,888 662,888 H 740 Q 748,888 748,896 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 689,820 V 896 Q 689,904 697,904 H 742 a 6,6 0 0,1 12,0 H 944 Q 952,904 952,912 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 344,1040 V 1068 Q 344,1076 352,1076 H 570 Q 578,1076 578,1084 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 548,1040 V 1084 Q 548,1092 556,1092 H 572 a 6,6 0 0,1 12,0 H 614 Q 622,1092 622,1100 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 752,1040 V 1100 Q 752,1108 744,1108 H 674 Q 666,1108 666,1116 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 956,1040 V 1116 Q 956,1124 948,1124 H 718 Q 710,1124 710,1132 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 390,600 V 628 Q 390,636 398,636 H 586 Q 594,636 594,644 V 736"/>
        <rect class="dd-mask" x="332" y="177" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="382" y="186" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <rect class="dd-mask" x="457" y="193" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="507" y="202" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <rect class="dd-mask" x="582" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="632" y="218" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS / WEBSOCK…</text>
        <rect class="dd-mask" x="442" y="617" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="492" y="626" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PLUGIN CHAIN: […</text>
        <rect class="dd-mask" x="646" y="688" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="696" y="697" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PLUGIN CHAIN: […</text>
        <rect class="dd-mask" x="744" y="649" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="794" y="658" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PLUGIN CHAIN: […</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client Apps, Partner APIs, Internal Tools">
          <rect class="dd-mask" x="88" y="84" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="88" y="84" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="96" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="112" y="99" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="164" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Apps</text>
          <text class="dd-txt-muted" x="164" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Web/Mobile/CLI)</text>
          <rect class="dd-mask" x="292" y="84" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="292" y="84" width="152" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="300" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="99" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="368" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partner APIs</text>
          <text class="dd-txt-muted" x="368" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(3rd Party OAuth)</text>
          <rect class="dd-mask" x="496" y="84" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="84" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Internal Tools</text>
          <text class="dd-txt-muted" x="572" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Admin Portal)</text>
          <rect class="dd-mask" x="700" y="76" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="700" y="76" width="228" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="708" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="722" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="814" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Istio Control Plane</text>
          <text class="dd-txt-muted" x="814" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pilot (xDS) | Citadel (mTLS certs) |</text>
          <text class="dd-txt-muted" x="814" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Galley (Config Validate)</text>
          <rect class="dd-mask" x="980" y="76" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="980" y="76" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="988" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1002" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="1092" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kong Control Plane</text>
          <text class="dd-txt-muted" x="1092" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Manager (Admin API) | Portal (Dev</text>
          <text class="dd-txt-muted" x="1092" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Portal) | Analytics (Vitals)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Global Load Balancer / Anycast DNS">
          <rect class="dd-mask" x="548" y="296" width="196" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="548" y="296" width="196" height="100" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="556" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="570" y="311" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="646" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Load Balancer /</text>
          <text class="dd-txt-ink" x="646" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Anycast DNS</text>
          <text class="dd-txt-muted" x="646" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(AWS Route 53 / Cloudflare /</text>
          <text class="dd-txt-muted" x="646" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">GeoDNS)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Gateway Region US-E, API Gateway Region EU-W, API Gateway Region AP">
          <rect class="dd-mask" x="284" y="532" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="532" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="292" y="538" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="308" y="547" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="386" y="569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway Region US-E</text>
          <text class="dd-txt-muted" x="386" y="587" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Kong/Nginx, 10 nodes)</text>
          <rect class="dd-mask" x="540" y="532" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="532" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="538" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="564" y="547" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="642" y="569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway Region EU-W</text>
          <text class="dd-txt-muted" x="642" y="587" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Kong/Nginx, 10 nodes)</text>
          <rect class="dd-mask" x="796" y="532" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="796" y="532" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="804" y="538" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="820" y="547" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="902" y="569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway Region AP-SE</text>
          <text class="dd-txt-muted" x="902" y="587" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Kong/Nginx, 10 nodes)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Internal Service Mesh (Istio)">
          <rect class="dd-mask" x="552" y="736" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="552" y="736" width="188" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="560" y="742" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="576" y="751" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="646" y="774" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Internal Service Mesh</text>
          <text class="dd-txt-ink" x="646" y="789" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Istio)</text>
          <text class="dd-txt-muted" x="646" y="807" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Data Plane: Envoy Sidecars</text>
          <text class="dd-wm-accent" x="732" y="814" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Orders Service, Payments Service, Users Service">
          <rect class="dd-mask" x="264" y="972" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="972" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="272" y="978" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="288" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="340" y="1009" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Orders Service</text>
          <text class="dd-txt-muted" x="340" y="1027" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Envoy + App :80]</text>
          <rect class="dd-mask" x="468" y="972" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="468" y="972" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="476" y="978" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="492" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="544" y="1009" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payments Service</text>
          <text class="dd-txt-muted" x="544" y="1027" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Envoy + App :80]</text>
          <rect class="dd-mask" x="672" y="972" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="672" y="972" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="680" y="978" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="696" y="987" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="748" y="1009" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Users Service</text>
          <text class="dd-txt-muted" x="748" y="1027" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Envoy + App :80]</text>
          <rect class="dd-mask" x="876" y="972" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="876" y="972" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="884" y="978" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="900" y="987" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="952" y="1009" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Catalog Service</text>
          <text class="dd-txt-muted" x="952" y="1027" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Envoy + App :80]</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Shared Infrastructure">
          <rect class="dd-mask" x="528" y="1192" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="528" y="1192" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="536" y="1198" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="554" y="1207" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="644" y="1231" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Infrastructure</text>
          <text class="dd-txt-muted" x="644" y="1249" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis Cluster | PostgreSQL (Config) |</text>
          <text class="dd-txt-muted" x="644" y="1262" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Kafka (Events) | SPIRE (Certs)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1308" x2="1252" y2="1308" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1324" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1336" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1344" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="1336" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="1344" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="280" y="1336" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1344" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="395" y="1336" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1344" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="515" y="1336" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1344" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Request Flow Through Gateway

```html preview title="Request Flow Through Gateway"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Request Flow Through Gateway</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Request Flow Through Gateway</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-1-1-title 36-api-gateway-1-1-desc">
        <title id="36-api-gateway-1-1-title">Request Flow Through Gateway</title>
        <desc id="36-api-gateway-1-1-desc">Sequence diagram for Request Flow Through Gateway illustrating relationships across Client, Gateway Node, Upstream Service.</desc>
        <defs>
          <pattern id="36-api-gateway-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-api-gateway-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-api-gateway-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-api-gateway-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-api-gateway-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-api-gateway-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="258" y1="92" x2="258" y2="328" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="454" y1="92" x2="454" y2="328" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="652" y1="92" x2="652" y2="328" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to Gateway Node">
          <line class="dd-line-link" x1="258" y1="136" x2="454" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#36-api-gateway-1-1-arrow-link)"/>
          <rect class="dd-mask" x="314" y="117" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="356" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS REQUEST</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Gateway Node to Upstream Service">
          <line class="dd-line-muted" x1="454" y1="184" x2="652" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-1-1-arrow)"/>
          <rect class="dd-mask" x="511" y="165" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="553" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP/2 + MTLS</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Upstream Service to Gateway Node">
          <line class="dd-line-muted" x1="652" y1="232" x2="454" y2="232" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#36-api-gateway-1-1-arrow)"/>
          <rect class="dd-mask" x="525" y="213" width="56" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="553" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESPONSE</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Gateway Node to Client">
          <line class="dd-line-accent" x1="454" y1="280" x2="258" y2="280" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-api-gateway-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="298" y="261" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="356" y="270" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS RESP (~1.5MS…</text>
        </g>
        <rect class="dd-mask" x="188" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="188" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="196" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="214" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="258" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <rect class="dd-mask" x="384" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="384" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="392" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="408" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="454" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gateway Node</text>
        <rect class="dd-mask" x="580" y="32" width="144" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="32" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="588" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="606" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="652" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Upstream Service</text>
        <line class="dd-rule" x1="40" y1="352" x2="920" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="368" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="384" x2="68" y2="384" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#36-api-gateway-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="387" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="384" x2="212" y2="384" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#36-api-gateway-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="387" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="384" x2="352" y2="384" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-api-gateway-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="387" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

---

## 5. Deep Dive: API Gateway Fundamentals

The API Gateway is the single entry point for all external traffic. It enforces cross-cutting concerns uniformly without requiring every service to implement them independently.

### Cross-Cutting Concerns Handled at Gateway

```
Without Gateway:                    With Gateway:

Client --> Service A  [AuthN]       Client --> Gateway [AuthN, RateLimit,
Client --> Service B  [AuthN]                          Transform, Trace]
Client --> Service C  [AuthN]                 --> Service A
                                              --> Service B
Each service implements:                      --> Service C
  - Authentication
  - Rate limiting               Services implement only:
  - Logging                       - Business logic
  - Tracing
  - SSL
  = Code duplication, drift,
    inconsistency
```

### Gateway vs. Service Mesh: Complementary Roles

```
+-----------------------------------------------------+
|                 Responsibility Matrix               |
+------------------------+------------+---------------+
| Concern                | API Gateway| Service Mesh  |
+------------------------+------------+---------------+
| North-South traffic    |     YES    |      no       |
| (external → internal)  |            |               |
+------------------------+------------+---------------+
| East-West traffic      |     no     |      YES      |
| (service → service)    |            |               |
+------------------------+------------+---------------+
| AuthN (external)       |     YES    |      no       |
| mTLS (internal)        |     no     |      YES      |
+------------------------+------------+---------------+
| Rate limiting (client) |     YES    |    partial    |
+------------------------+------------+---------------+
| Load balancing (ext)   |     YES    |      YES      |
+------------------------+------------+---------------+
| Circuit breaker        |     YES    |      YES      |
+------------------------+------------+---------------+
| Request routing        |     YES    |      YES      |
+------------------------+------------+---------------+
| Canary deployments     |     YES    |      YES      |
+------------------------+------------+---------------+
| Observability          |     YES    |      YES      |
+------------------------+------------+---------------+
| Developer portal       |     YES    |      no       |
+------------------------+------------+---------------+
```

---

## 6. Deep Dive: Request Routing

### Route Matching Algorithm

The gateway uses a **trie-based router** for O(k) path matching (k = path segments). Routes are ordered by specificity, and the most specific match wins.

```
Routing Trie Example:

/
├── v1/
│   ├── users/
│   │   ├── :id          -> users-service (GET, PUT, DELETE)
│   │   └── :id/orders   -> orders-service (GET, POST)
│   ├── orders/
│   │   ├── (exact)      -> orders-service (GET, POST)
│   │   └── :id          -> orders-service (GET, PUT, DELETE)
│   └── products/
│       └── :id          -> catalog-service
└── v2/
    └── orders/          -> orders-v2-service (canary: 20%)
        └── :id          -> orders-v2-service

Priority (highest first):
  1. Exact path + exact method + header match
  2. Exact path + exact method
  3. Exact path (any method)
  4. Prefix path + exact method
  5. Prefix path (any method)
  6. Regex path (slowest, evaluated last)
```

### Path-Based Routing

```yaml
# Route all /v1/orders/* to orders service
routes:
  - name: orders-v1
    paths: ['/v1/orders', '/v1/orders/.*']
    service: orders-service-v1
    strip_path: false
    methods: [GET, POST, PUT, DELETE]

  # Rewrite path before forwarding
  - name: legacy-compat
    paths: ['/api/(.*)']
    service: modern-service
    path_handling: v1
    # /api/users/123 -> /users/123 (strip prefix)
```

### Header-Based Routing

```yaml
routes:
  # Route based on custom header (feature flags, A/B test)
  - name: orders-v2-beta
    paths: ['/v1/orders']
    headers:
      X-Beta-User: ['true']
      X-Version: ['2']
    service: orders-service-v2
    priority: 100 # Higher priority wins

  # Hostname-based routing (multi-tenant)
  - name: tenant-a
    hosts: ['tenant-a.api.example.com']
    service: tenant-a-service

  # Consumer-specific routing
  - name: partner-route
    paths: ['/v1/data']
    headers:
      X-Consumer-Groups: ['partners']
    service: partner-data-service
```

### Canary Deployments (Traffic Splitting)

```
Traffic Splitting Strategies:

1. Weighted (percentage-based):
   +--------+          +------------------+     80%   +-----------+
   | Client +--------->+ Gateway          +---------->+ v1 Service|
   +--------+          |                  |           +-----------+
                       | weight: v1=80%   |     20%   +-----------+
                       |         v2=20%   +---------->+ v2 Service|
                       +------------------+           +-----------+

2. Header-based (explicit opt-in):
   Request with X-Canary: true  -->  v2 (100%)
   Request without header  -->  v1 (100%)

3. Cookie-based (sticky sessions):
   Cookie canary=v2 set  -->  always v2
   No cookie             -->  v1 (may set cookie randomly for 5% of traffic)

4. Progressive rollout (automated):
   Day 0:  1% -> v2
   Day 1:  5% -> v2  (if error rate < 0.1%)
   Day 2: 20% -> v2
   Day 3: 50% -> v2
   Day 5:100% -> v2  (decommission v1)

Kong configuration:
plugins:
  - name: traffic-split
    config:
      upstreams:
        - weight: 80
          upstream: orders-v1
        - weight: 20
          upstream: orders-v2
```

---

## 7. Deep Dive: Authentication at the Gateway

### Authentication Strategies

```
+---------------------------------------------------------------------+
|                   Authentication Decision Tree                      |
+---------------------------------------------------------------------+
|                                                                     |
|  Incoming Request                                                   |
|        |                                                            |
|        v                                                            |
|  Has Authorization header?                                          |
|  +--- NO ---> Has API Key header/param? ---> YES --> [API Key Auth] |
|  |                    |                                             |
|  |                    NO --> Return 401 Unauthorized                |
|  |                                                                  |
|  YES                                                                |
|   |                                                                 |
|   +-- Bearer token? --> [JWT Validation]                           |
|   |                                                                 |
|   +-- Basic auth?   --> [API Key or User Auth]                     |
|   |                                                                 |
|   +-- OAuth2 token? --> [OAuth2 Introspection]                     |
|                                                                     |
+---------------------------------------------------------------------+
```

### API Key Authentication

```
Request Flow:
  Client                Gateway                Redis/DB
    |                      |                      |
    |-- GET /v1/orders      |                      |
    |   X-Api-Key: abc123 ->|                      |
    |                      |-- HGET api_keys:abc123|
    |                      |<- {consumer_id, ttl} -|
    |                      |                      |
    |                      | Validate:            |
    |                      |  - Key exists?       |
    |                      |  - Not revoked?      |
    |                      |  - Not expired?      |
    |                      |                      |
    |                      | Set context:         |
    |                      |  X-Consumer-ID       |
    |                      |  X-Consumer-Username |
    |                      |  X-Credential-ID     |
    |                      |                      |
    |                      |--- Forward request -->|
    |                      |   (with consumer ctx) |

API Key Storage:
  - Keys stored as PBKDF2 hash in DB (never plaintext)
  - First 8 chars (prefix) stored plaintext for UI display
  - Full key hashed and stored for lookup
  - Redis cache: 5-minute TTL to avoid DB on every request
```

### JWT Validation

```
JWT Validation Pipeline:

1. Extract token from Authorization: Bearer <token>
2. Base64-decode header: { "alg": "RS256", "kid": "key-2024-01" }
3. Lookup public key by kid from JWKS endpoint (cached)
4. Verify signature using public key
5. Validate standard claims:
   - exp: not expired
   - nbf: not before
   - iss: matches allowed issuers
   - aud: matches this gateway/service
6. Extract custom claims:
   - sub: consumer identifier
   - roles: ["admin", "user"]
   - tenant: "acme-corp"
7. Inject into upstream headers:
   X-JWT-Sub: user_12345
   X-JWT-Roles: admin,user
   X-JWT-Tenant: acme-corp

JWKS Caching Strategy:
  - Cache JWKS for 1 hour (refresh in background)
  - Rotate keys: keep 2 active (current + previous)
  - New key appears in JWKS 24h before old key expires
  - kid in JWT determines which key to use

JWT vs. API Key Trade-offs:
  JWT:
    + Self-contained (no DB lookup for claims)
    + Stateless validation
    + Carries authorization info (roles, tenant)
    - Cannot revoke before expiry (need short TTL + refresh token)
    - Larger payload
  API Key:
    + Simple to issue and revoke instantly
    + Works for server-to-server
    - Requires DB/cache lookup per request
    - No embedded claims (must lookup separately)
```

### OAuth2 Token Introspection

```
Flow (active token validation):

Client App       Gateway           Auth Server         Upstream
   |                |                   |                  |
   |-- API request  |                   |                  |
   |  Bearer: xyz ->|                   |                  |
   |                |-- POST /introspect |                  |
   |                |  token=xyz ------->|                  |
   |                |<- { active: true, |                  |
   |                |    sub: u123,     |                  |
   |                |    scope: "read", |                  |
   |                |    exp: 1709504400}                   |
   |                |                   |                  |
   |                | Cache result for  |                  |
   |                | min(TTL, 30s)     |                  |
   |                |                   |                  |
   |                |--- Forward + ctx headers ------------>|
   |<-------------------------------------------response---|

Cache key: hash(token)  TTL: min(token_exp - now, 30s)
```

---

## 8. Deep Dive: Rate Limiting

### Sliding Window Algorithm with Redis

```
Sliding Window Counter Algorithm:

Window size: 60 seconds
Limit: 1000 requests per consumer per minute

At time T = 100.5s, incoming request from consumer C:

Current window: [60, 120)  → key = "rl:C:60"
Previous window: [0, 60)   → key = "rl:C:0"

Current window count:   current_count  = GET rl:C:60  = 600
Previous window count:  previous_count = GET rl:C:0   = 800

Elapsed in current window: 100.5 - 60 = 40.5s
Previous window weight: (60 - 40.5) / 60 = 0.325

Estimated count = previous_count * 0.325 + current_count
                = 800 * 0.325 + 600
                = 260 + 600
                = 860

860 < 1000 → ALLOW

Redis Lua script (atomic):
  local key = KEYS[1]              -- rl:{consumer}:{window_start}
  local limit = tonumber(ARGV[1])
  local window = tonumber(ARGV[2])
  local now = tonumber(ARGV[3])
  local prev_key = KEYS[2]         -- previous window key

  local cur = tonumber(redis.call('GET', key) or 0)
  local prev = tonumber(redis.call('GET', prev_key) or 0)
  local elapsed = now % window
  local estimated = math.floor(prev * (window - elapsed) / window) + cur

  if estimated >= limit then
    return { 0, estimated, limit }  -- REJECT
  end

  redis.call('INCR', key)
  redis.call('EXPIRE', key, window * 2)
  return { 1, estimated + 1, limit }  -- ALLOW
```

### Rate Limit Tiers and Responses

```
Rate Limit Headers:
  X-RateLimit-Limit: 1000          -- configured limit
  X-RateLimit-Remaining: 140       -- remaining in current window
  X-RateLimit-Reset: 1709500860    -- unix epoch when window resets
  Retry-After: 42                  -- seconds until retry (only on 429)

Status Codes:
  200 OK          -- within limit
  429 Too Many Requests -- hard limit exceeded, full rejection
  503 Service Unavailable -- global overload (shed load)

Multi-Dimensional Rate Limiting:
  Tier 1 (most granular):  per consumer + per endpoint
    "consumer X can call GET /v1/orders 100/min"
  Tier 2:                  per consumer + per service
    "consumer X can call orders-service 500/min total"
  Tier 3 (least granular): per consumer (global)
    "consumer X can make 2000 req/min across all services"
  Tier 4:                  per IP (DDoS protection)
    "IP 1.2.3.4 can make 5000 req/min"

All tiers evaluated; first breach triggers 429.

Rate Limit Policy Matrix:
+------------------+----------+----------+-----------+
| Consumer Tier    | /min     | /hr      | /day      |
+------------------+----------+----------+-----------+
| Free             |     100  |   1,000  |   10,000  |
| Developer        |   1,000  |  20,000  |  100,000  |
| Business         |  10,000  | 200,000  | 1,000,000 |
| Enterprise       | Unlimited| Unlimited| Custom    |
+------------------+----------+----------+-----------+
```

---

## 9. Deep Dive: Request/Response Transformation

### Header Manipulation

```yaml
# Plugin configuration for request transformation
plugins:
  - name: request-transformer
    config:
      add:
        headers:
          - 'X-Consumer-ID: $(consumer.id)'
          - 'X-Forwarded-For: $(client.ip)'
          - 'X-Request-ID: $(uuid())'
          - 'X-Trace-ID: $(trace.id)'
        querystring: []
        body: []
      remove:
        headers:
          - 'Authorization' # Strip credentials before forwarding
          - 'X-Internal-Debug' # Remove debug headers from external requests
      replace:
        headers:
          - 'Host: internal.orders.svc'
      rename:
        headers:
          - 'X-Legacy-Auth: X-Service-Token'

  - name: response-transformer
    config:
      add:
        headers:
          - 'X-Kong-Upstream-Latency: $(upstream_response_time)'
          - 'X-Kong-Proxy-Latency: $(proxy_latency)'
      remove:
        headers:
          - 'Server' # Hide upstream server identity
          - 'X-Powered-By'
          - 'Via'
```

### Protocol Translation: REST to gRPC

```
REST → gRPC Translation Layer:

Client (REST)          Gateway              gRPC Service
  |                       |                      |
  |-- POST /v1/users       |                      |
  |   Content-Type:        |                      |
  |   application/json  -->|                      |
  |   { "name": "Alice",   |                      |
  |     "email": "a@b.c" } |                      |
  |                        |                      |
  |                    Transcode:                  |
  |                    1. Parse JSON body         |
  |                    2. Map to proto message     |
  |                       CreateUserRequest {     |
  |                         name = "Alice"        |
  |                         email = "a@b.c"       |
  |                       }                       |
  |                    3. Serialize to protobuf   |
  |                    4. Set gRPC metadata:      |
  |                       :method POST            |
  |                       content-type:           |
  |                         application/grpc      |
  |                        |                      |
  |                        |-- gRPC CreateUser -->|
  |                        |   (HTTP/2 + proto)   |
  |                        |                      |
  |                        |<-- CreateUserResp ----|
  |                        |   { user_id: "u123" } |
  |                        |                      |
  |                    Transcode back:            |
  |                    1. Deserialize proto       |
  |                    2. Marshal to JSON         |
  |                    3. Set Content-Type:       |
  |                       application/json        |
  |                    4. Map gRPC status to HTTP |
  |                       OK(0) → 200             |
  |                       NOT_FOUND(5) → 404      |
  |                       INVALID_ARG(3) → 400    |
  |<-- 201 Created --------|                      |
  |   { "userId": "u123" } |                      |

gRPC Status → HTTP Status Mapping:
  OK              → 200
  CANCELLED       → 499
  INVALID_ARGUMENT→ 400
  NOT_FOUND       → 404
  ALREADY_EXISTS  → 409
  PERMISSION_DENIED→403
  UNAUTHENTICATED → 401
  RESOURCE_EXHAUSTED→429
  INTERNAL        → 500
  UNAVAILABLE     → 503
  DEADLINE_EXCEEDED→504
```

---

## 10. Deep Dive: Circuit Breaker

### State Machine

```html preview title="State Machine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>State Machine</title>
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
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-2-2-title 36-api-gateway-2-2-desc">
        <title id="36-api-gateway-2-2-title">State Machine</title>
        <desc id="36-api-gateway-2-2-desc">State Machine diagram for State Machine illustrating relationships across [start], CLOSED, OPEN, HALF_OPEN.</desc>
        <defs>
          <pattern id="36-api-gateway-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-api-gateway-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-api-gateway-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-api-gateway-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-api-gateway-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-api-gateway-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 496,64 V 76 Q 496,84 504,84 H 515 Q 523,84 523,92 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 500,208 V 220 Q 500,228 508,228 H 519 Q 527,228 527,236 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 504,352 V 364 Q 504,372 512,372 H 523 Q 531,372 531,380 V 448" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-api-gateway-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 461,448 V 396 Q 461,388 453,388 H 412 Q 404,388 404,380 V 108 Q 404,100 412,100 H 469 Q 477,100 477,108 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 496,448 V 412 Q 496,404 488,404 H 467 a 6,6 0 0,0 -12,0 H 396 Q 388,404 388,396 V 252 Q 388,244 396,244 H 398 a 6,6 0 0,1 12,0 H 473 Q 481,244 481,252 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-2-2-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 504,352 V 364 Q 504,372 512,372 H 523 Q 531,372 531,380 V 448"/>
        <rect class="dd-mask" x="535" y="252" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="585" y="261" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAILURE_THRESHO…</text>
        <rect class="dd-mask" x="539" y="404" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="589" y="413" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESET_TIMEOUT E…</text>
        <rect class="dd-mask" x="412" y="238" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="462" y="247" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PROBE REQS SUCC…</text>
        <rect class="dd-mask" x="284" y="318" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="332" y="327" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PROBE REQ FAILS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="496" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CLOSED">
          <rect class="dd-mask" x="424" y="144" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="144" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CLOSED</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: OPEN">
          <rect class="dd-mask" x="424" y="288" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="288" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OPEN</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: HALF_OPEN">
          <rect class="dd-mask" x="424" y="448" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="424" y="448" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="432" y="454" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="450" y="463" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HALF_OPEN</text>
          <text class="dd-wm-accent" x="568" y="506" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="544" x2="920" y2="544" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="560" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="572" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="572" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## 11. Deep Dive: Load Balancing Algorithms

### Comparison of Algorithms

```
Round Robin (default):
  Requests: 1  2  3  4  5  6
  Target A: 1     3     5
  Target B:    2     4     6

  Pro: Simple, even distribution (if all targets are equal)
  Con: Ignores target capacity/latency

Weighted Round Robin:
  Weights: A=3, B=1
  Requests: 1  2  3  4  5  6  7  8
  Target A: 1  2  3     5  6  7
  Target B:          4           8

  Use case: A has 3x the resources of B

Least Connections:
  Current connections: A=42, B=18, C=31
  New request → goes to B (fewest connections)

  Pro: Respects actual server load
  Con: Requires connection count state; slightly more overhead

Least Response Time (Envoy: LEAST_REQUEST with p2c):
  Pick 2 random targets, send to the one with fewer active requests
  Uses Power of Two Choices (p2c) for O(1) selection

  Pro: Approximates least connections without global state
  Con: Approximate, not exact

Consistent Hashing (for stateful services):
  Hash key: client IP, user ID, session cookie
  Maps to a position on a virtual ring
  Target owning that ring position handles the request

  +------+------+------+------+------+------+
  | A    |  B   |  C   |  A   |  B   |  C   |
  +------+------+------+------+------+------+
  0     60     120    180    240    300    360

  hash(client_ip) mod 360 → find target

  On target add/remove: only ~1/N keys remap

  Use case: session affinity, cache warming, sharding

IP Hash (simpler sticky session):
  hash(client_ip) mod N → target index
  Problem: doesn't rebalance on failover
  Better: consistent hashing

Random with Two Choices (p2c):
  Select 2 random targets → forward to less loaded one
  Approaches optimal distribution in O(log log N) time
```

### Health Check Integration with Load Balancer

```
Active Health Check:
  Gateway probes /healthz every 10s
  2 consecutive successes → mark HEALTHY → add to pool
  3 consecutive failures  → mark UNHEALTHY → remove from pool

Passive (circuit breaker) Health Check:
  Monitor actual traffic errors
  HTTP 5xx rate > 50% over 10s → mark UNHEALTHY

Health Check Priority:
  1. Passive (immediate, based on real traffic)
  2. Active (periodic, for recovery detection)

Load Balancer + Health Check integration:
+-------------+    healthy targets    +---------------+
| Health      +--------------------->+ Load Balancer |
| Checker     |                      | Pool          |
+------+------+                      +-------+-------+
       |                                     |
       | active probes                       | select target
       v                                     v
  +----+----+  +----+----+  +----+----+  +--+------+
  | A:8080  |  | B:8080  |  | C:8080  |  | Request |
  | HEALTHY |  |UNHEALTHY|  | HEALTHY |  |         |
  +----+----+  +----+----+  +----+----+  +---------+
       |            |            |
  serving OK   passive CB    serving OK
               opened it
```

---

## 12. Deep Dive: Retry and Timeout Policies

### Retry Budget

```
Naive Retry Problem:
  10 services, each retries 3x
  A single slow call triggers:
    10 services * 3 retries = up to 30 upstream calls
  → Retry storm amplifies load on already-overloaded service

Retry Budget Solution:
  Each service has a retry budget: max 10% of requests can be retries

  budget_remaining = budget_size - retry_count_in_window
  if budget_remaining <= 0:
    FAIL FAST, do not retry

  Budget replenishes over time (token bucket)
  Prevents cascading retry storms

Retry Configuration:
retries:
  num_retries: 3
  retry_on:
    - connect-failure
    - retriable-4xx    # 429 Too Many Requests
    - 5xx              # Any 5xx from upstream
    - gateway-error    # 502, 503, 504
    - reset            # TCP reset
  per_try_timeout: 5s
  retry_back_off:
    base_interval: 100ms
    max_interval:  2s
    # Actual delay: min(base * 2^attempt + jitter, max)
    # Attempt 0: 100ms + rand(0,100ms) ~= 150ms
    # Attempt 1: 200ms + rand(0,200ms) ~= 300ms
    # Attempt 2: 400ms + rand(0,400ms) ~= 600ms
  retry_budget:
    budget_percent: 10   # Max 10% of requests can be retries
    min_retry_concurrency: 3

Do NOT retry on:
  - POST, PUT, PATCH (non-idempotent, unless service guarantees idempotency)
  - 401, 403 (auth failures — retrying won't help)
  - 400 (bad request — retrying won't help)
  - Request body already partially sent
```

### Deadline Propagation

```
Deadline Propagation (Prevents partial success):

Client sets deadline: 500ms total request time

+--------+  deadline: 500ms   +----------+  remaining: 480ms  +---------+
| Client +-------------------->| Gateway  +------------------->| Service |
|        |                     |          |                    |    A    |
|        |                     | elapsed: |                    |         |
|        |                     | ~20ms    |  remaining: 400ms  +---------+
|        |                     |          +------------------->| Service |
|        |                     |          |                    |    B    |
|        |                     |          |                    +---------+
|        |<-- 504 Gateway      |          |
|        |    Timeout ---------|          | deadline reached
+--------+                     +----------+

Headers for propagation:
  grpc-timeout: 480m       (gRPC native)
  X-Envoy-Expected-RQ-Timeout-Ms: 480   (Envoy)
  X-Request-Deadline: 2024-03-01T00:00:00.480Z (custom)

Service B MUST:
  1. Read remaining deadline from header
  2. Set its own internal timeout accordingly
  3. Cancel in-flight work if deadline exceeded
  4. Return DEADLINE_EXCEEDED (gRPC) or 504 (HTTP)

  This prevents "orphaned" work: a backend doing expensive computation
  for a request the client already gave up on.
```

---

## 13. Deep Dive: Service Discovery

### DNS-Based Discovery

```
DNS-Based Service Discovery:

Kubernetes CoreDNS:
  Service name: orders-service
  DNS record:   orders-service.default.svc.cluster.local
  Resolves to:  ClusterIP (virtual IP → kube-proxy → actual pods)

  Headless service (direct pod IPs):
  DNS record: orders-service.default.svc.cluster.local
  Returns:    A records for all pod IPs
              10.0.1.5, 10.0.1.6, 10.0.1.7

  Client-side load balancing:
    Gateway resolves DNS → gets multiple IPs → applies LB algorithm
    DNS TTL: 5 seconds (fast failover)

+------------+       DNS query         +-----------+
| Gateway    +----------------------->| CoreDNS   |
| Node       |                        | (Kube DNS)|
|            |<-- [10.0.1.5,          +-----------+
|            |     10.0.1.6,
|            |     10.0.1.7]
|            |
|            | Round-robin / LB
|            +------+------+------+
|            |      |      |      |
|         Pod1   Pod2   Pod3   (new pod added automatically)
+------------+
```

### Registry-Based Discovery (Consul / etcd)

```
Consul Service Discovery:

Registration (at service startup):
  POST http://consul:8500/v1/agent/service/register
  {
    "ID": "orders-10.0.1.5-8080",
    "Name": "orders",
    "Address": "10.0.1.5",
    "Port": 8080,
    "Tags": ["v2", "canary"],
    "Check": {
      "HTTP": "http://10.0.1.5:8080/healthz",
      "Interval": "10s",
      "DeregisterCriticalServiceAfter": "30s"
    }
  }

Discovery (by gateway):
  GET http://consul:8500/v1/health/service/orders?passing=true
  Response: [
    { "Service": { "Address": "10.0.1.5", "Port": 8080 }, "Checks": [...PASSING...] },
    { "Service": { "Address": "10.0.1.7", "Port": 8080 }, "Checks": [...PASSING...] }
    # 10.0.1.6 omitted because health check is failing
  ]

Blocking queries (long-poll for change notification):
  GET /v1/health/service/orders?passing=true&index=12345&wait=30s
  Returns immediately when index changes (new instance, health change)
  Gateway updates its pool within milliseconds

Gateway Consul Integration:
+-------------+    register    +----------+    poll changes   +------------+
| Service Pod +-------------->+  Consul  +<------------------+ Gateway    |
| (startup)   |               | Registry |                   | (watches)  |
+------+------+               +-----+----+                   +------+-----+
       |                            |                                |
       | deregister                 |  notify                        |
       | (shutdown)                 |  (index bump)                  |
       +--------------------------->+-------------------------------->|
                                                              Update LB pool
```

---

## 14. Deep Dive: Service Mesh (Envoy Sidecar)

### Data Plane vs. Control Plane

```html preview title="Data Plane vs. Control Plane"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Data Plane vs. Control Plane</title>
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
      max-width: 1180px;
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
    svg { display: block; width: 100%; min-width: 1180px; }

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
    <h1>Data Plane vs. Control Plane</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1180 932" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-3-3-title 36-api-gateway-3-3-desc">
        <title id="36-api-gateway-3-3-title">Data Plane vs. Control Plane</title>
        <desc id="36-api-gateway-3-3-desc">Architecture diagram for Data Plane vs. Control Plane illustrating relationships across Pilot (xDS) Pushes LDS, RDS, CDS, EDS, Citadel (certs) Issues SPIFFE SVID certs, Galley (config) Validates &amp; ingests K8s config, App</desc>
        <defs>
          <pattern id="36-api-gateway-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-api-gateway-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-api-gateway-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-api-gateway-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-api-gateway-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-api-gateway-3-3-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="688" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="126" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CONTROL PLANE</text>
        <path class="dd-line-accent" d="M 890,140 V 172 Q 890,180 898,180 H 996 Q 1004,180 1004,188 V 404 Q 1004,412 996,412 H 489 Q 481,412 481,420 V 528" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-api-gateway-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 530,376 V 420 Q 530,428 538,428 H 1012 Q 1020,428 1020,436 V 640 Q 1020,648 1012,648 H 522 Q 514,648 514,656 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 540,612 V 656 Q 540,664 532,664 H 520 a 6,6 0 0,0 -12,0 H 478 Q 470,664 470,672 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-3-3-arrow)"/>
        <path class="dd-line-link" d="M 149,144 V 188 Q 149,196 157,196 H 998 a 6,6 0 0,1 12,0 H 1028 Q 1036,196 1036,204 V 436 Q 1036,444 1028,444 H 1026 a 6,6 0 0,0 -12,0 H 544 Q 536,444 536,452 V 528" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#36-api-gateway-3-3-arrow-link)"/>
        <path class="dd-line-link" d="M 203,144 V 204 Q 203,212 211,212 H 998 a 6,6 0 0,1 12,0 H 1044 Q 1052,212 1052,220 V 672 Q 1052,680 1044,680 H 566 Q 558,680 558,688 V 764" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#36-api-gateway-3-3-arrow-link)"/>
        <path class="dd-line-muted" d="M 375,144 V 220 Q 375,228 383,228 H 998 a 6,6 0 0,1 12,0 H 1030 a 6,6 0 0,1 12,0 H 1060 Q 1068,228 1068,236 V 452 Q 1068,460 1060,460 H 1058 a 6,6 0 0,0 -12,0 H 1026 a 6,6 0 0,0 -12,0 H 599 Q 591,460 591,468 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 429,144 V 236 Q 429,244 437,244 H 998 a 6,6 0 0,1 12,0 H 1030 a 6,6 0 0,1 12,0 H 1046 a 6,6 0 0,1 12,0 H 1076 Q 1084,244 1084,252 V 688 Q 1084,696 1076,696 H 610 Q 602,696 602,704 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-api-gateway-3-3-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 890,140 V 172 Q 890,180 898,180 H 996 Q 1004,180 1004,188 V 404 Q 1004,412 996,412 H 489 Q 481,412 481,420 V 528"/>
        <rect class="dd-mask" x="714" y="393" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="742" y="402" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOOPBACK</text>
        <rect class="dd-mask" x="739" y="629" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="767" y="638" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOOPBACK</text>
        <rect class="dd-mask" x="478" y="708" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="520" y="717" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MTLS (SPIFFE)</text>
        <rect class="dd-mask" x="550" y="177" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="592" y="186" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">XDS OVER GRPC</text>
        <rect class="dd-mask" x="586" y="193" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="628" y="202" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">XDS OVER GRPC</text>
        <rect class="dd-mask" x="672" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="722" y="218" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SDS CERT DELIVE…</text>
        <rect class="dd-mask" x="706" y="225" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="756" y="234" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SDS CERT DELIVE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Pilot (xDS), Citadel (certs), Galley (config)">
          <rect class="dd-mask" x="88" y="76" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="76" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="176" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pilot (xDS)</text>
          <text class="dd-txt-muted" x="176" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pushes LDS, RDS, CDS, EDS</text>
          <rect class="dd-mask" x="316" y="76" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="76" width="172" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="338" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="402" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Citadel (certs)</text>
          <text class="dd-txt-muted" x="402" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Issues SPIFFE SVID certs</text>
          <rect class="dd-mask" x="540" y="76" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="76" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="642" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Galley (config)</text>
          <text class="dd-txt-muted" x="642" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Validates &amp; ingests K8s config</text>
          <rect class="dd-mask" x="796" y="76" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="796" y="76" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="804" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="820" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="890" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">App Container (:8080)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: App Container (:8080)">
          <rect class="dd-mask" x="440" y="312" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="440" y="312" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="448" y="318" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="464" y="327" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="534" y="355" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">App Container (:8080)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Envoy Sidecar">
          <rect class="dd-mask" x="420" y="528" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="420" y="528" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="428" y="534" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="444" y="543" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="536" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Envoy Sidecar</text>
          <text class="dd-txt-muted" x="536" y="585" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">:15001 (out) | :15006 (in) | :15090</text>
          <text class="dd-txt-muted" x="536" y="598" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(metrics)</text>
          <text class="dd-wm-accent" x="644" y="606" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Envoy Sidecar">
          <rect class="dd-mask" x="420" y="764" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="420" y="764" width="232" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="428" y="770" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="444" y="779" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="536" y="803" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Envoy Sidecar</text>
          <text class="dd-txt-muted" x="536" y="821" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">:15001 (out) | :15006 (in) | :15090</text>
          <text class="dd-txt-muted" x="536" y="834" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(metrics)</text>
        </g>
        <line class="dd-rule" x1="40" y1="880" x2="1140" y2="880" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="896" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="908" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="908" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="275" y="908" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="295" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

### Envoy xDS API

```
xDS (x Discovery Service) Protocol:

LDS - Listener Discovery Service:
  Defines what ports Envoy listens on
  Each listener has a filter chain (HTTP, TCP, TLS)

RDS - Route Discovery Service:
  Virtual host to cluster routing rules
  Canary weights, header matching

CDS - Cluster Discovery Service:
  Upstream cluster definitions
  LB policy, circuit breaker thresholds

EDS - Endpoint Discovery Service:
  Actual IP:port for each cluster member
  Zone-aware load balancing hints

SDS - Secret Discovery Service:
  TLS certificates and private keys
  Pushed to sidecars dynamically (no restarts for rotation)

xDS Push Flow:
  1. Operator creates VirtualService (Istio CRD)
  2. Galley validates and stores in etcd
  3. Pilot watches etcd, detects change
  4. Pilot translates to xDS protobuf
  5. Pilot pushes delta to all affected sidecar streams
  6. Sidecar applies new config (atomic swap, zero downtime)

  Total time from CRD apply to sidecar effect: < 1 second
```

---

## 15. Deep Dive: mTLS and Zero-Trust

### Certificate Lifecycle

```
SPIFFE / SPIRE Architecture:

SPIFFE Identity:
  Format: spiffe://<trust-domain>/<workload-path>
  Example: spiffe://example.com/ns/default/sa/orders-service

Certificate Issuance:
  +----------+                +----------+              +--------+
  | SPIRE    |                | SPIRE    |              | Envoy  |
  | Server   |                | Agent    |              | Sidecar|
  |(Control  |                |(Node-    |              |(Pod)   |
  | plane)   |                | level)   |              |        |
  +----+-----+                +----+-----+              +---+----+
       |                           |                        |
       |  <-- Attest agent         |                        |
       |      (TPM / k8s token)    |                        |
       |                           |                        |
       |  --> Agent SVID           |                        |
       |      (short-lived)        |<-- Attest workload     |
       |                           |    (k8s pod SA token)  |
       |                           |                        |
       |  <----- Issue workload SVID (SPIFFE cert) -------->|
       |                                                     |
       |  Auto-rotation every 1 hour                        |
       |  (30 min before expiry, renew silently)            |

mTLS Handshake between services:
  Service A (client)              Service B (server)
       |                               |
       |-- ClientHello (TLS 1.3) ----->|
       |<-- ServerHello                |
       |<-- Certificate (SVID B) ------|
       |<-- CertificateRequest --------|  ← mutual: server demands client cert
       |-- Certificate (SVID A) ------>|
       |-- CertificateVerify --------->|
       |<-- Finished (session keys) ---|
       |-- Finished ------------------->|
       |                               |
       | Verify:                       | Verify:
       | - B's cert signed by          | - A's cert signed by
       |   trusted CA?                 |   trusted CA?
       | - B's SPIFFE ID               | - A's SPIFFE ID in
       |   matches expected service?   |   authorized list?
                                       |   (AuthorizationPolicy)

Zero-Trust Authorization (Istio AuthorizationPolicy):
  apiVersion: security.istio.io/v1beta1
  kind: AuthorizationPolicy
  metadata:
    name: orders-authz
  spec:
    selector:
      matchLabels:
        app: orders
    rules:
    - from:
      - source:
          principals:
          - "cluster.local/ns/default/sa/api-gateway"
          - "cluster.local/ns/default/sa/checkout-service"
      to:
      - operation:
          methods: ["GET", "POST"]
          paths: ["/v1/orders", "/v1/orders/*"]
    # Any other source → DENIED (default deny)
```

---

## 16. Deep Dive: Observability (Tracing, Metrics, Logs)

### Distributed Tracing

```
W3C Trace Context Propagation:

Client          Gateway            Service A         Service B
  |                |                    |                  |
  |-- Request ----->|                   |                  |
  |                | Generate:          |                  |
  |                | traceparent:       |                  |
  |                | 00-4bf92f3577-     |                  |
  |                | b7ad6b7169203331-01|                  |
  |                |                   |                  |
  |                |-- Forward + header->                  |
  |                |                   |-- Call Service B  |
  |                |                   |  (propagate header)|
  |                |                   |                  |
  |                |                   |<-- Response ------|
  |                |<-- Response -------|                  |
  |<-- Response ----|                  |                  |

Trace: One per request (end-to-end)
Span:  One per service hop

traceparent header format:
  00-{trace-id-16bytes}-{parent-span-id-8bytes}-{flags}
  00-4bf92f3577b3b43b-b7ad6b7169203331-01
      ^trace ID 128-bit ^span ID 64-bit  ^sampled

Sampling Strategy:
  Head-based sampling (at gateway): 1% of traffic
  Tail-based sampling (collector): 100% of requests with errors or high latency

  Priority: error > high latency (>1s) > random sample

Jaeger / Zipkin Integration:
  +----------+    spans    +-------------------+    store   +----------+
  | Envoy    +------------>| OpenTelemetry     +----------->| Jaeger   |
  | Sidecar  |             | Collector         |            | Backend  |
  | (emits   |             | (batches, samples,|            |          |
  |  spans)  |             |  routes to stores)|            +----+-----+
  +----------+             +-------------------+                 |
                                                           +-----------+
                                                           | Jaeger UI |
                                                           | (query,   |
                                                           |  trace    |
                                                           |  explorer)|
                                                           +-----------+
```

### Metrics (RED Method)

```
RED Method per Service:
  R - Rate:   Requests per second
  E - Errors: Error rate (4xx, 5xx)
  D - Duration: Latency distribution (p50, p95, p99)

Key Prometheus Metrics:
  # Rate
  envoy_cluster_upstream_rq_total
  envoy_cluster_upstream_rq_completed

  # Errors
  envoy_cluster_upstream_rq_5xx
  envoy_cluster_upstream_rq_4xx
  envoy_cluster_upstream_rq_retry
  envoy_cluster_upstream_rq_retry_overflow  ← circuit breaker rejections

  # Duration
  envoy_cluster_upstream_rq_time_bucket  ← histogram

  # Saturation
  envoy_cluster_upstream_cx_active         ← active connections
  envoy_cluster_upstream_rq_pending_active ← queued requests
  envoy_cluster_upstream_cx_overflow       ← connection pool exhausted

Alerting Rules:
  - Error rate > 1% for 5 minutes → PagerDuty P2
  - Error rate > 5% for 2 minutes → PagerDuty P1
  - p99 latency > 1 second       → PagerDuty P2
  - Circuit breaker OPEN on any service → PagerDuty P1
  - Rate limit rejections > 1000/min → Slack warning
```

### Structured Access Logs

```json
{
  "timestamp": "2024-03-01T12:00:00.123Z",
  "trace_id": "4bf92f3577b3b43b",
  "span_id": "b7ad6b7169203331",
  "request": {
    "method": "POST",
    "path": "/v1/orders",
    "host": "api.example.com",
    "size_bytes": 1024,
    "user_agent": "MyApp/2.1"
  },
  "response": {
    "status_code": 201,
    "size_bytes": 512
  },
  "upstream": {
    "service": "orders-service",
    "cluster": "orders-v2",
    "host": "10.0.1.5:8080",
    "latency_ms": 42
  },
  "gateway": {
    "node": "kong-us-east-1-03",
    "latency_ms": 3,
    "route": "orders-post-route"
  },
  "auth": {
    "consumer_id": "cns_abc123",
    "consumer_username": "partner-app",
    "credential_type": "jwt"
  },
  "rate_limit": {
    "limit": 1000,
    "remaining": 847,
    "window": "minute"
  }
}
```

---

## 17. Deep Dive: API Versioning

### URL Path Versioning (Recommended)

```
URL Path Versioning:
  /v1/orders      → orders-service-v1
  /v2/orders      → orders-service-v2 (new contract)

  Pros:
    + Explicit, visible in logs and bookmarks
    + Easy to route at gateway with exact path match
    + Easy to deprecate: gateway returns 410 Gone for /v0/
    + Cache-friendly (different URLs = different cache keys)

  Cons:
    - URL "pollution"
    - Clients must update URLs

  Deprecation Policy:
    Version announced: Jan 1, 2024
    Version deprecated: Jul 1, 2024 (6 months notice)
    Response header added: Deprecation: true, Sunset: Sat, 01 Jan 2025 00:00:00 GMT
    Version sunset: Jan 1, 2025 → gateway returns 410 Gone

Gateway config for deprecation:
  - name: v1-sunset
    paths: ["/v1/.*"]
    response_transformer:
      add_headers:
        Deprecation: "true"
        Sunset: "Sat, 01 Jan 2025 00:00:00 GMT"
        Link: '</v2/orders>; rel="successor-version"'
```

### Header-Based Versioning

```
Header-Based Versioning:
  GET /orders
  Accept: application/vnd.example.orders+json; version=2

  Pros:
    + Clean URLs
    + Semantically correct (versioning content type)

  Cons:
    - Not visible in browser address bar
    - Harder to test (need to set headers)
    - Caching requires Vary: Accept header

Gateway routing by Accept header:
  routes:
    - name: orders-v2-accept
      paths: ["/orders"]
      headers:
        Accept: ["application/vnd.example.orders+json; version=2"]
      service: orders-v2
      priority: 100

    - name: orders-v1-default
      paths: ["/orders"]
      service: orders-v1
      priority: 0
```

---

## 18. Deep Dive: Plugin/Middleware Architecture

### Filter Chain (Kong / Envoy)

```
Envoy HTTP Filter Chain:

Inbound Request:
  +--------------------------------------------------------------------+
  | [1] JWT Auth Filter          parse + verify JWT, extract claims   |
  +--------------------------------------------------------------------+
  | [2] RBAC Filter              check claims vs. policy              |
  +--------------------------------------------------------------------+
  | [3] Rate Limit Filter        check Redis counter, update          |
  +--------------------------------------------------------------------+
  | [4] Header Manipulation      add X-Consumer-ID, strip auth header |
  +--------------------------------------------------------------------+
  | [5] gRPC-JSON Transcoder     REST → gRPC if upstream uses gRPC    |
  +--------------------------------------------------------------------+
  | [6] Router Filter            route to upstream cluster (LAST)     |
  +--------------------------------------------------------------------+
                 |
           Upstream service

Outbound Response (reverse order):
  +--------------------------------------------------------------------+
  | [6] Router                  return response from upstream         |
  +--------------------------------------------------------------------+
  | [5] gRPC-JSON Transcoder    gRPC → REST response body             |
  +--------------------------------------------------------------------+
  | [4] Header Manipulation     remove internal headers               |
  +--------------------------------------------------------------------+
  | [3] Rate Limit              add X-RateLimit-Remaining headers     |
  +--------------------------------------------------------------------+
  | [2] RBAC                    no-op on response                     |
  +--------------------------------------------------------------------+
  | [1] JWT Auth                no-op on response                     |
  +--------------------------------------------------------------------+
                 |
           Client response

Kong Plugin Phases (Lua/Go plugins):
  - init_worker  : once per nginx worker start
  - certificate  : during TLS handshake
  - rewrite      : before routing (path rewrite)
  - access       : after routing (auth, rate limit)
  - header_filter: after upstream response received
  - body_filter  : stream response body
  - log          : async after response sent (non-blocking)

Plugin Lifecycle (per request):
  +------------+   +------------+   +------------+   +------------+
  | rewrite    +-->| access     +-->| proxy_pass +-->|header_filter|
  | phase      |   | phase      |   | upstream   |   | phase      |
  | (path fix) |   | (auth, RL) |   |            |   | (add hdrs) |
  +------------+   +------------+   +------------+   +----+-------+
                                                           |
                                                     +-----v------+
                                                     | body_filter|
                                                     | (stream)   |
                                                     +-----+------+
                                                           |
                                                     +-----v------+
                                                     |  log phase |
                                                     | (async)    |
                                                     +------------+
```

### Custom Plugin Development (Kong Go Plugin)

```go
// Example: Custom Request ID Plugin
package main

import (
    "github.com/Kong/go-pdk"
    "github.com/google/uuid"
)

type Config struct {
    HeaderName string `json:"header_name"`
}

func New() interface{} {
    return &Config{HeaderName: "X-Request-ID"}
}

func (c *Config) Access(kong *pdk.PDK) {
    // Check if request already has an ID (from client)
    existingID, _ := kong.Request.GetHeader(c.HeaderName)
    if existingID != "" {
        // Validate format, then pass through
        kong.ServiceRequest.SetHeader(c.HeaderName, existingID)
        return
    }
    // Generate new ID and inject into upstream request
    newID := uuid.New().String()
    kong.ServiceRequest.SetHeader(c.HeaderName, newID)
}

func (c *Config) HeaderFilter(kong *pdk.PDK) {
    // Echo the ID back to client in response
    id, _ := kong.ServiceRequest.GetHeader(c.HeaderName)
    kong.Response.SetHeader(c.HeaderName, id)
}
```

---

## 19. Deep Dive: Comparison — Kong vs Envoy vs Nginx vs AWS API Gateway vs Istio

### Feature Comparison Matrix

```
+-----------------------------+--------+--------+--------+--------+--------+
| Feature                     |  Kong  | Envoy  | Nginx  | AWS GW | Istio  |
+-----------------------------+--------+--------+--------+--------+--------+
| Primary role                |Gateway |  Proxy |  Web/  |Gateway | Mesh   |
|                             |        | /Mesh  | Proxy  |        |        |
+-----------------------------+--------+--------+--------+--------+--------+
| Configuration               |  DB /  |  xDS   | Config |Console/| CRDs   |
|                             |  API   |  API   |  File  |  TF    |        |
+-----------------------------+--------+--------+--------+--------+--------+
| Plugin / extension          | Lua/Go |  Wasm  |  Lua   |Lambda/ |  Wasm  |
|                             |plugins |filters |modules | Custom |filters |
+-----------------------------+--------+--------+--------+--------+--------+
| Load balancing              |  YES   |  YES   |  YES   |  YES   |  YES   |
+-----------------------------+--------+--------+--------+--------+--------+
| Circuit breaker             |  YES   |  YES   |  NO    |  YES   |  YES   |
+-----------------------------+--------+--------+--------+--------+--------+
| Rate limiting               |  YES   |  YES   | partial|  YES   | partial|
+-----------------------------+--------+--------+--------+--------+--------+
| Auth (JWT/API Key/OAuth)    |  YES   |partial |partial |  YES   |partial |
+-----------------------------+--------+--------+--------+--------+--------+
| mTLS                        |  YES   |  YES   |  YES   |  NO    |  YES   |
+-----------------------------+--------+--------+--------+--------+--------+
| gRPC / WebSocket            |  YES   |  YES   |  YES   |  YES   |  YES   |
+-----------------------------+--------+--------+--------+--------+--------+
| Service discovery           | Consul | xDS/   |  DNS   |  AWS   |  xDS   |
|                             | / DNS  | Consul |        |  ECS   |        |
+-----------------------------+--------+--------+--------+--------+--------+
| Distributed tracing         |  YES   |  YES   |partial |  YES   |  YES   |
+-----------------------------+--------+--------+--------+--------+--------+
| Developer portal            |  YES   |  NO    |  NO    |  YES   |  NO    |
+-----------------------------+--------+--------+--------+--------+--------+
| East-West (service mesh)    | limited|  YES   |  NO    |  NO    |  YES   |
+-----------------------------+--------+--------+--------+--------+--------+
| Performance (RPS/node)      | ~100K  | ~200K  | ~300K  |managed | ~200K  |
+-----------------------------+--------+--------+--------+--------+--------+
| Latency added (p99)         | ~2ms   | ~1ms   | ~0.5ms |~5-10ms | ~2ms   |
+-----------------------------+--------+--------+--------+--------+--------+
| Operational complexity      | Medium | High   |  Low   |  Low   |  High  |
+-----------------------------+--------+--------+--------+--------+--------+
| Cost model                  | OSS/   |  OSS   |  OSS/  |  Pay/  | OSS/   |
|                             | Ent.   |        | Plus   |  req   | Ent.   |
+-----------------------------+--------+--------+--------+--------+--------+
| Best for                    |API Mgt |High-   | Simple |Serverl-|Full    |
|                             |+ Devs  | perf   |proxy   |ess/AWS |mesh    |
+-----------------------------+--------+--------+--------+--------+--------+
```

### Decision Guide

```
Choose Kong when:
  - You need a full API management platform (developer portal, analytics)
  - Non-technical teams need to manage routes and plugins via UI
  - Rich plugin ecosystem (100+ plugins) out of the box
  - Hybrid deployment (on-prem + cloud)

Choose Envoy when:
  - Maximum performance and extensibility (Wasm filters)
  - Building a custom control plane
  - Used as the data plane of a service mesh (Istio uses Envoy)
  - Deep gRPC/HTTP2 support required

Choose Nginx when:
  - Simple reverse proxy / static file serving
  - Highest raw throughput
  - Minimal infrastructure (no control plane needed)
  - Legacy integration (modules, config familiarity)

Choose AWS API Gateway when:
  - Full AWS stack (Lambda, Cognito, WAF integration)
  - No operational overhead desired (fully managed)
  - Low to medium traffic (cost scales per request)
  - Rapid prototyping

Choose Istio when:
  - Kubernetes-native service mesh required
  - Complete east-west traffic control (mTLS, RBAC, retries)
  - Multi-cluster / multi-cloud mesh
  - Advanced traffic management (canary, fault injection for chaos testing)
  - Zero-trust security model mandatory

Common combination:
  Kong (north-south) + Istio (east-west)
  = Best of both worlds: rich API management + service mesh
```

---

## 20. Scaling Strategy

### Horizontal Scaling of Gateway Nodes

```
Scaling Architecture:

Stateless Gateway Nodes:
  - All route/plugin config served from shared DB (PostgreSQL) or cache
  - Rate limit state in shared Redis cluster
  - No session affinity needed (each node is identical)

  Scale out: add nodes, update load balancer target group
  Scale in:  drain connections (let in-flight complete), remove from LB

Auto-scaling Policy (Kubernetes HPA):
  apiVersion: autoscaling/v2
  kind: HorizontalPodAutoscaler
  spec:
    scaleTargetRef: { name: kong-gateway }
    minReplicas: 10
    maxReplicas: 100
    metrics:
      - type: Resource
        resource:
          name: cpu
          target: { type: Utilization, averageUtilization: 60 }
      - type: Pods
        pods:
          metric: { name: kong_rps_per_pod }
          target: { type: AverageValue, averageValue: "80k" }

  Scale-up trigger:  CPU > 60% for 2 minutes
  Scale-down trigger: CPU < 30% for 10 minutes (conservative)

Multi-Region Active-Active:
  +----------+       +-----------+       +----------+
  | US-East  |       |  EU-West  |       | AP-South |
  | 10 nodes |       |  10 nodes |       | 10 nodes |
  | PostgreSQL       | PostgreSQL        | PostgreSQL
  | (primary)|<----->| (replica) |<----->| (replica)|
  | Redis    |       | Redis     |       | Redis    |
  +----------+       +-----------+       +----------+
        ^                   ^                  ^
        |     Anycast DNS (GeoDNS)             |
        +------------------+-------------------+

Config Replication:
  Primary DB in US-East → async replication to EU-West and AP-South
  Read latency: local reads from replica
  Write latency: writes go to primary (cross-region ~100ms)
  Config changes are infrequent (acceptable cross-region write latency)
  Rate limit counters: regional Redis (no cross-region sync needed)
    → Consequence: burst limit can be exceeded globally by up to N regions * limit
    → Acceptable trade-off for performance vs. strict global limiting
```

### Redis Cluster for Rate Limiting

```
Redis Cluster Topology (6 shards, 3 primaries + 3 replicas):

  Shard 1 (Primary)  <-->  Shard 1 (Replica)
  hash slots: 0-5460

  Shard 2 (Primary)  <-->  Shard 2 (Replica)
  hash slots: 5461-10922

  Shard 3 (Primary)  <-->  Shard 3 (Replica)
  hash slots: 10923-16383

Key distribution by hash:
  rl:{consumer_id}:{route_id}:{window}
  Hash tag {consumer_id} → consistent slot for same consumer

  All rate limit keys for consumer X → same shard
  (avoids cross-shard Lua script issues)

Throughput:
  Each Redis primary: ~500K ops/sec
  3 primaries: ~1.5M ops/sec
  With 2 ops per request (read + increment): handles 750K RPS
  Add shards to scale further
```

### Control Plane High Availability

```
Control Plane (Kubernetes):

etcd cluster:         3 nodes (quorum = 2)
Istiod (Pilot):       3 replicas (active-active with leader election for writes)
Kong Manager:         3 replicas (active-active, DB-backed)
SPIRE Server:         3 replicas (active-passive for cert signing)

Failure scenarios:
  1 etcd node fails    → cluster continues (2/3 quorum)
  1 Istiod dies        → sidecars continue with last-known-good config
                         new pushes handled by remaining 2 replicas
  All control plane down → data plane (sidecars) continue indefinitely
                           with cached config (resilient!)
  Redis node fails     → Redis Cluster auto-failover in ~10 seconds
                         rate limiting briefly unavailable → fail open
```

---

## 21. Trade-offs

| Decision                 | Option A                | Option B                  | Recommendation                                                                                                        |
| ------------------------ | ----------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Auth token validation    | Per-request DB lookup   | JWT self-validation       | JWT with short TTL (15 min) + refresh tokens; use JWT for stateless validation, introspection only for high-value ops |
| Rate limit granularity   | Global per consumer     | Per consumer per endpoint | Per endpoint (more precise) but more Redis keys; use hierarchical limits (both)                                       |
| Rate limit on reject     | Fail open (allow)       | Fail closed (deny)        | Fail open for Redis outage; prevents taking down entire API over infra failure                                        |
| Config storage           | PostgreSQL (ACID)       | etcd (distributed)        | PostgreSQL for Kong (full relational model); etcd for Istio/Envoy xDS (designed for it)                               |
| Canary routing           | Header-based            | Weight-based              | Weight-based for gradual rollouts; header-based for internal testing / QA                                             |
| mTLS everywhere          | Strict mode             | Permissive mode           | Start permissive (log only), migrate service by service to strict; sudden strict breaks unaware services              |
| Plugin execution         | Inline (synchronous)    | Async (event-driven)      | Synchronous for auth/rate limit (must block), async for logging/analytics (non-blocking)                              |
| Cross-region rate limits | Strict global           | Regional buckets          | Regional buckets (better latency); accept up to 3x burst in worst case (multiple regions simultaneously)              |
| Sidecar vs. SDK          | Sidecar proxy (mesh)    | Client library            | Sidecar for language-agnostic policy enforcement; SDK for performance-critical paths where sub-millisecond matters    |
| Gateway scaling          | Vertical (bigger nodes) | Horizontal (more nodes)   | Horizontal always; gateway is stateless and designed for horizontal scale                                             |

---

## 22. Common Interview Follow-ups

**Q: How do you prevent a DDoS attack at the API Gateway?**

Multiple layers: (1) Global rate limiting at edge (Cloudflare/AWS Shield) before reaching gateway — blocks volumetric attacks. (2) Per-IP rate limiting at gateway (e.g., 5K req/min per IP). (3) Per-consumer rate limiting. (4) Connection limiting per IP (TCP level). (5) Request size limits. (6) WAF rules for common attack patterns (SQLi, XSS). (7) CAPTCHA challenge for suspicious IPs. The key is defense in depth — don't rely on any single layer.

---

**Q: How does the gateway handle a Redis failure (rate limiting store is down)?**

Fail-open policy: when Redis is unreachable, the rate limit plugin returns `allow` for all requests. This is the correct default — it's better to allow potentially excess traffic than to take down your entire API because a rate limit store failed. Log the Redis failure, alert on-call, and the service degrades gracefully (no rate limiting during outage window). Alternatively, fall back to an in-process counter (loses accuracy across nodes) for a short window.

---

**Q: How do you handle JWT revocation before expiry?**

Options: (1) Short TTL (5–15 min) + refresh tokens — revoke is eventual (up to TTL). (2) Maintain a token revocation list (JWT jti claim blacklist) in Redis; gateway checks on every request. (3) Use OAuth introspection for high-value operations (payment, admin). In practice: use short JWTs for most traffic + Redis blacklist for immediate revocation of known-compromised tokens. The blacklist only needs to store tokens until their natural expiry — the set is bounded.

---

**Q: How do you do zero-downtime certificate rotation in the service mesh?**

SPIRE/Citadel issues new certificates 30 minutes before expiry. During the overlap window, both old and new certificates are valid (dual-trust). Each sidecar receives the new cert via SDS (Secret Discovery Service) push — no restart needed. The trust bundle includes both the old and new CA until all workloads have rotated. Rotation is invisible to application code. The gateway similarly handles JWKS key rotation: new `kid` appears in JWKS 24h before old key expires.

---

**Q: Why use a service mesh if we already have an API gateway?**

The gateway handles north-south traffic (external clients → internal services). The mesh handles east-west traffic (service A → service B). Without a mesh, services call each other over plain HTTP with no authentication, no retry policies, no circuit breakers, and no observability. The mesh applies all these uniformly to east-west calls without changing application code. The gateway and mesh are complementary; most production Kubernetes systems run both.

---

**Q: How do you implement canary deployments safely?**

Step 1: Deploy v2 alongside v1 (same Kubernetes namespace, different label). Step 2: Configure gateway weight: 99% → v1, 1% → v2. Step 3: Monitor error rate and p99 latency for v2 in Grafana. Step 4: If metrics are healthy after 30 minutes, promote to 5%, then 20%, then 50%, then 100%. Step 5: Key metric thresholds: if v2 error rate > 0.5% or p99 latency > 2× v1, automated rollback (shift weight back to 0%). Use Argo Rollouts or Flagger to automate steps 3–5. Duration between steps: 15–30 minutes minimum to accumulate statistical significance.

---

**Q: How does the gateway achieve < 5ms added latency at 1M RPS?**

Key techniques: (1) Event-driven, non-blocking I/O (NGINX/Envoy use epoll — no thread per connection). (2) Connection pooling to upstreams — reuse HTTP/2 connections, avoid TCP handshake overhead. (3) JWT validation is in-process (crypto operations, ~0.1ms); no network calls for cached tokens. (4) Rate limit Redis call is pipelined (1 round-trip ~0.5ms local network). (5) Route matching uses a trie (O(k) where k = path depth). (6) TLS session resumption (session tickets) avoids full handshake. (7) Plugin chain is synchronous Lua/Go code, no I/O. Result: 1.5ms p50, 3–4ms p99.

---

**Q: How do you handle websocket connections at the API gateway?**

WebSockets start as HTTP/1.1 upgrade requests. The gateway proxies the upgrade, then becomes a transparent TCP tunnel for the bidirectional byte stream. Challenges: (1) No per-request rate limiting after upgrade (rate limit the initial upgrade). (2) Session affinity required — route to the same upstream for the connection lifetime (use consistent hashing on connection ID or cookie). (3) Health checks must not tear down live WebSocket connections. (4) Timeout policies differ: no request timeout, but idle timeout (e.g., 5 minutes of no frames). Kong and Envoy both support WebSocket proxying transparently.

---

**Q: What happens if the control plane (Istiod) goes down?**

The data plane (Envoy sidecars) continues to operate with the last-known-good configuration. All existing traffic flows continue. No new configuration changes take effect (cannot deploy new VirtualServices, cannot update AuthorizationPolicies). Certificate renewal may fail if SPIRE/Citadel is also down, but existing certs remain valid for their remaining lifetime (typically hours). This is the key resilience property of the Istio architecture: data plane is independent of control plane for steady-state operation.

---

**Q: How do you version the gateway's own Admin API without breaking clients?**

The Admin API itself follows the same versioning principles: URL path versioning (`/admin/v1/`, `/admin/v2/`). Breaking changes require a new version. The old version is maintained for at least 6 months after the new version is released. In practice, Kong uses a declarative configuration format (deck YAML) which is versioned separately from the Admin API, and clients (CI/CD pipelines) apply declarative state rather than calling the Admin API directly — reducing coupling to API version.
