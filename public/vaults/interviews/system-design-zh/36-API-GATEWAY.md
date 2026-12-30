# 设计 API Gateway 与 Service Mesh（Kong / Envoy / Istio）

---

## 1. 需求澄清

### 功能需求

| #   | 需求                            | 描述                                                                                                      |
| --- | ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 1   | Request Routing                 | 根据路径、主机名、请求头或查询参数将传入请求路由到正确的上游服务                                          |
| 2   | Authentication & Authorization  | 在网关层转发请求前验证 API Key、JWT token 和 OAuth2/OIDC token                                            |
| 3   | Rate Limiting                   | 使用滑动窗口计数器实施按客户端、按端点和全局的速率限制                                                    |
| 4   | Load Balancing                  | 使用可配置的算法将流量分发到多个服务实例                                                                  |
| 5   | Request/Response Transformation | 添加、删除或重写请求头；在 REST 和 gRPC 之间转换；重塑请求载荷                                            |
| 6   | Circuit Breaker                 | 检测上游服务故障，打开熔断器，快速失败以防止级联故障                                                      |
| 7   | Retry & Timeout                 | 应用带有指数退避的重试预算和按请求的截止时间传播                                                          |
| 8   | TLS Termination                 | 终止入站 TLS；可选择对上游重新加密（service mesh 中的 mTLS）                                              |
| 9   | Service Discovery               | 通过 DNS 或服务注册中心（Consul、etcd）动态解析上游地址                                                   |
| 10  | Observability                   | 输出分布式追踪、指标（延迟、错误率、饱和度）和结构化访问日志                                              |
| 11  | API Versioning                  | 支持 URL 路径版本化（`/v1/`、`/v2/`）和基于请求头的版本化（`Accept: application/vnd.api+json;version=2`） |
| 12  | Plugin / Middleware 架构        | 可组合的过滤器链，使团队无需修改服务即可添加横切关注点                                                    |
| 13  | Canary & Traffic Splitting      | 逐步将一定比例的流量切换到新的服务版本                                                                    |
| 14  | Service Mesh Sidecar            | 向每个 Pod 注入 Envoy sidecar proxy；从中央 control plane（Istio）管理 data plane                         |
| 15  | 服务间 mTLS                     | 为每个工作负载签发短期 X.509 证书；对所有东西向流量强制执行 mutual TLS                                    |

### 非功能需求

| #   | 需求                 | 目标                                           |
| --- | -------------------- | ---------------------------------------------- |
| 1   | 附加延迟（网关开销） | < 5ms p99                                      |
| 2   | 吞吐量               | 持续 1,000,000+ req/sec                        |
| 3   | 可用性               | 99.999%（每年 < 5.26 分钟停机）                |
| 4   | 水平可扩展性         | 线性扩展，无单点瓶颈                           |
| 5   | 配置传播             | 从 control plane 到所有 data plane 节点 < 1 秒 |
| 6   | 证书轮换             | 自动轮换；零停机；轮换周期 < 24 小时           |
| 7   | 可观测性覆盖率       | 100% 的请求被追踪和度量                        |
| 8   | 安全性               | 零信任：每个服务间调用都经过认证和授权         |
| 9   | 故障隔离             | 单个服务故障不得级联到其他服务                 |
| 10  | 多区域               | 至少 3 个地理区域的主主架构                    |

### 规模估算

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

## 2. API 设计

### 网关管理 API

```
GET    /admin/v1/services                  列出所有已注册的上游服务
POST   /admin/v1/services                  注册新的上游服务
PUT    /admin/v1/services/{serviceId}      更新服务配置
DELETE /admin/v1/services/{serviceId}      注销服务

GET    /admin/v1/routes                    列出所有路由
POST   /admin/v1/routes                    创建新路由（路径/主机名/请求头匹配规则）
PUT    /admin/v1/routes/{routeId}          更新路由
DELETE /admin/v1/routes/{routeId}          删除路由

GET    /admin/v1/plugins                   列出所有活跃插件
POST   /admin/v1/plugins                   将插件附加到服务或路由
DELETE /admin/v1/plugins/{pluginId}        分离插件

GET    /admin/v1/consumers                 列出 API 消费者
POST   /admin/v1/consumers                 创建消费者（客户端身份）
POST   /admin/v1/consumers/{id}/key-auth   为消费者签发 API Key
POST   /admin/v1/consumers/{id}/jwt        为消费者添加 JWT 凭证

GET    /admin/v1/upstreams/{name}/health   所有目标的健康检查状态
POST   /admin/v1/upstreams/{name}/targets  向上游添加目标（host:port）
DELETE /admin/v1/upstreams/{name}/targets/{targetId}  移除目标
```

**POST /admin/v1/routes 请求体：**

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

**POST /admin/v1/services 请求体：**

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

### 健康检查与可观测性端点

```
GET  /status                  网关节点健康状态（存活探针）
GET  /ready                   网关节点就绪状态（就绪探针）
GET  /metrics                 Prometheus 指标端点
GET  /debug/pprof             Go pprof 性能分析端点（仅管理员）
```

**GET /metrics（Prometheus 文本格式摘录）：**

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

## 3. 数据模型

### 路由配置模式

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
    -- Exactly one scope must be set
    CONSTRAINT plugin_scope CHECK (
        (service_id IS NOT NULL)::INT +
        (route_id IS NOT NULL)::INT +
        (consumer_id IS NOT NULL)::INT >= 0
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

### Rate Limit 计数器模式（Redis）

```
# 滑动窗口计数器键
Key pattern:  rl:{consumer_id}:{route_id}:{window_start_unix}
Type:         String (integer)
TTL:          window_size * 2

# Token bucket 键
Key pattern:  tb:{consumer_id}:{endpoint_hash}
Type:         Hash  { tokens: 950, last_refill: 1709500800 }

# Circuit breaker 状态键
Key pattern:  cb:{service_id}:{instance}
Type:         Hash  { state: "open", failures: 5, opened_at: 1709500800, half_open_at: 1709500860 }
TTL:          cooldown_period (e.g., 60 seconds)

# 配置重载的分布式锁
Key pattern:  lock:config:{node_id}
Type:         String
TTL:          5 seconds
```

### xDS 配置快照（Control Plane -- 存储在 etcd 中）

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
    <h1>高层架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1292 1360" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-0-0-title 36-api-gateway-0-0-desc">
        <title id="36-api-gateway-0-0-title">高层架构</title>
        <desc id="36-api-gateway-0-0-desc">4. 高层架构：Architecture图，展示 Client Apps (Web/Mobile/CLI), Partner APIs (3rd Party OAuth), Internal Tools (Admin Portal), Global Load Balancer / Anycast DNS (AWS Route 53 / Cloudflare / GeoDNS) 等关键节点 之间的关系与流转。</desc>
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

### 请求经过网关的流程

```html preview title="请求经过网关的流程"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>请求经过网关的流程</title>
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
    <h1>请求经过网关的流程</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-1-1-title 36-api-gateway-1-1-desc">
        <title id="36-api-gateway-1-1-title">请求经过网关的流程</title>
        <desc id="36-api-gateway-1-1-desc">请求经过网关的流程：Sequence图，展示 Client, Gateway Node, Upstream Service 之间的关系与流转。</desc>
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

## 5. 深入解析：API Gateway 基础

API Gateway 是所有外部流量的唯一入口点。它统一执行横切关注点，无需每个服务独立实现。

### 网关处理的横切关注点

```
无网关：                         有网关：

Client --> Service A  [AuthN]       Client --> Gateway [AuthN, RateLimit,
Client --> Service B  [AuthN]                          Transform, Trace]
Client --> Service C  [AuthN]                 --> Service A
                                              --> Service B
每个服务需实现：                               --> Service C
  - 认证
  - 限流                         服务只需实现：
  - 日志                           - 业务逻辑
  - 追踪
  - SSL
  = 代码重复、配置漂移、
    不一致
```

### Gateway 与 Service Mesh：互补角色

```
+-----------------------------------------------------+
|                   职责矩阵                           |
+------------------------+------------+---------------+
| 关注点                 | API Gateway| Service Mesh  |
+------------------------+------------+---------------+
| 南北向流量             |     YES    |      no       |
| （外部 → 内部）        |            |               |
+------------------------+------------+---------------+
| 东西向流量             |     no     |      YES      |
| （服务 → 服务）        |            |               |
+------------------------+------------+---------------+
| AuthN（外部）          |     YES    |      no       |
| mTLS（内部）           |     no     |      YES      |
+------------------------+------------+---------------+
| Rate limiting（客户端）|     YES    |    partial    |
+------------------------+------------+---------------+
| Load balancing（外部） |     YES    |      YES      |
+------------------------+------------+---------------+
| Circuit breaker        |     YES    |      YES      |
+------------------------+------------+---------------+
| Request routing        |     YES    |      YES      |
+------------------------+------------+---------------+
| Canary deployments     |     YES    |      YES      |
+------------------------+------------+---------------+
| Observability          |     YES    |      YES      |
+------------------------+------------+---------------+
| 开发者门户             |     YES    |      no       |
+------------------------+------------+---------------+
```

---

## 6. 深入解析：Request Routing

### 路由匹配算法

网关使用**基于 trie 的路由器**实现 O(k) 路径匹配（k = 路径段数）。路由按特异性排序，最具体的匹配优先。

```
Routing Trie 示例：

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

优先级（从高到低）：
  1. 精确路径 + 精确方法 + 请求头匹配
  2. 精确路径 + 精确方法
  3. 精确路径（任意方法）
  4. 前缀路径 + 精确方法
  5. 前缀路径（任意方法）
  6. 正则路径（最慢，最后评估）
```

### 基于路径的路由

```yaml
# 将所有 /v1/orders/* 路由到 orders service
routes:
  - name: orders-v1
    paths: ['/v1/orders', '/v1/orders/.*']
    service: orders-service-v1
    strip_path: false
    methods: [GET, POST, PUT, DELETE]

  # 转发前重写路径
  - name: legacy-compat
    paths: ['/api/(.*)']
    service: modern-service
    path_handling: v1
    # /api/users/123 -> /users/123 (strip prefix)
```

### 基于请求头的路由

```yaml
routes:
  # 基于自定义请求头路由（功能标志、A/B 测试）
  - name: orders-v2-beta
    paths: ['/v1/orders']
    headers:
      X-Beta-User: ['true']
      X-Version: ['2']
    service: orders-service-v2
    priority: 100 # 更高优先级胜出

  # 基于主机名的路由（多租户）
  - name: tenant-a
    hosts: ['tenant-a.api.example.com']
    service: tenant-a-service

  # 基于消费者的路由
  - name: partner-route
    paths: ['/v1/data']
    headers:
      X-Consumer-Groups: ['partners']
    service: partner-data-service
```

### Canary 部署（流量分割）

```
流量分割策略：

1. 加权（基于百分比）：
   +--------+          +------------------+     80%   +-----------+
   | Client +--------->+ Gateway          +---------->+ v1 Service|
   +--------+          |                  |           +-----------+
                       | weight: v1=80%   |     20%   +-----------+
                       |         v2=20%   +---------->+ v2 Service|
                       +------------------+           +-----------+

2. 基于请求头（显式选择）：
   带有 X-Canary: true 的请求  -->  v2 (100%)
   不带该请求头的请求  -->  v1 (100%)

3. 基于 Cookie（粘性会话）：
   设置了 Cookie canary=v2  -->  始终 v2
   没有 Cookie              -->  v1（可能随机为 5% 的流量设置 cookie）

4. 渐进式发布（自动化）：
   Day 0:  1% -> v2
   Day 1:  5% -> v2  (if error rate < 0.1%)
   Day 2: 20% -> v2
   Day 3: 50% -> v2
   Day 5:100% -> v2  (decommission v1)

Kong 配置：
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

## 7. 深入解析：网关层认证

### 认证策略

```
+---------------------------------------------------------------------+
|                   认证决策树                                         |
+---------------------------------------------------------------------+
|                                                                     |
|  传入请求                                                            |
|        |                                                            |
|        v                                                            |
|  有 Authorization 请求头？                                           |
|  +--- NO ---> 有 API Key 请求头/参数？ ---> YES --> [API Key Auth]  |
|  |                    |                                             |
|  |                    NO --> 返回 401 Unauthorized                  |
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

### API Key 认证

```
请求流程：
  Client                Gateway                Redis/DB
    |                      |                      |
    |-- GET /v1/orders      |                      |
    |   X-Api-Key: abc123 ->|                      |
    |                      |-- HGET api_keys:abc123|
    |                      |<- {consumer_id, ttl} -|
    |                      |                      |
    |                      | 验证：               |
    |                      |  - Key 是否存在？     |
    |                      |  - 是否未被撤销？     |
    |                      |  - 是否未过期？       |
    |                      |                      |
    |                      | 设置上下文：          |
    |                      |  X-Consumer-ID       |
    |                      |  X-Consumer-Username |
    |                      |  X-Credential-ID     |
    |                      |                      |
    |                      |--- 转发请求 -------->|
    |                      |  （附带消费者上下文）  |

API Key 存储：
  - Key 以 PBKDF2 哈希存储在数据库中（绝不存明文）
  - 前 8 个字符（前缀）以明文存储用于 UI 展示
  - 完整 Key 经哈希后存储用于查询
  - Redis 缓存：5 分钟 TTL，避免每次请求都查数据库
```

### JWT 验证

```
JWT 验证流水线：

1. 从 Authorization: Bearer <token> 中提取 token
2. Base64 解码头部：{ "alg": "RS256", "kid": "key-2024-01" }
3. 通过 kid 从 JWKS 端点查找公钥（已缓存）
4. 使用公钥验证签名
5. 验证标准声明：
   - exp：未过期
   - nbf：未早于
   - iss：匹配允许的发行者
   - aud：匹配当前网关/服务
6. 提取自定义声明：
   - sub：消费者标识
   - roles: ["admin", "user"]
   - tenant: "acme-corp"
7. 注入上游请求头：
   X-JWT-Sub: user_12345
   X-JWT-Roles: admin,user
   X-JWT-Tenant: acme-corp

JWKS 缓存策略：
  - 缓存 JWKS 1 小时（后台刷新）
  - 密钥轮换：保留 2 个活跃密钥（当前 + 上一个）
  - 新密钥在旧密钥过期前 24 小时出现在 JWKS 中
  - JWT 中的 kid 决定使用哪个密钥

JWT 与 API Key 的权衡：
  JWT：
    + 自包含（无需查数据库获取声明）
    + 无状态验证
    + 携带授权信息（角色、租户）
    - 过期前无法撤销（需要短 TTL + refresh token）
    - 载荷更大
  API Key：
    + 签发和即时撤销简单
    + 适用于服务间调用
    - 每次请求需要查数据库/缓存
    - 无内嵌声明（需额外查询）
```

### OAuth2 Token Introspection

```
流程（活跃 token 验证）：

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
   |                | 缓存结果          |                  |
   |                | min(TTL, 30s)     |                  |
   |                |                   |                  |
   |                |--- 转发 + 上下文请求头 -------------->|
   |<-------------------------------------------response---|

缓存键：hash(token)  TTL：min(token_exp - now, 30s)
```

---

## 8. 深入解析：Rate Limiting

### 基于 Redis 的滑动窗口算法

```
滑动窗口计数器算法：

窗口大小：60 秒
限制：每个消费者每分钟 1000 个请求

在时间 T = 100.5s，来自消费者 C 的请求：

当前窗口：[60, 120)  → key = "rl:C:60"
上一窗口：[0, 60)    → key = "rl:C:0"

当前窗口计数：  current_count  = GET rl:C:60  = 600
上一窗口计数：  previous_count = GET rl:C:0   = 800

当前窗口已过时间：100.5 - 60 = 40.5s
上一窗口权重：(60 - 40.5) / 60 = 0.325

估算计数 = previous_count * 0.325 + current_count
          = 800 * 0.325 + 600
          = 260 + 600
          = 860

860 < 1000 → 允许

Redis Lua 脚本（原子操作）：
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

### Rate Limit 层级与响应

```
Rate Limit 响应头：
  X-RateLimit-Limit: 1000          -- 配置的限制
  X-RateLimit-Remaining: 140       -- 当前窗口剩余
  X-RateLimit-Reset: 1709500860    -- 窗口重置的 Unix 时间戳
  Retry-After: 42                  -- 重试前等待秒数（仅在 429 时）

状态码：
  200 OK          -- 在限制内
  429 Too Many Requests -- 硬限制超出，完全拒绝
  503 Service Unavailable -- 全局过载（负载卸载）

多维度 Rate Limiting：
  层级 1（最细粒度）：按消费者 + 按端点
    "消费者 X 每分钟可调用 GET /v1/orders 100 次"
  层级 2：            按消费者 + 按服务
    "消费者 X 每分钟可调用 orders-service 共 500 次"
  层级 3（最粗粒度）：按消费者（全局）
    "消费者 X 跨所有服务每分钟可发出 2000 个请求"
  层级 4：            按 IP（DDoS 防护）
    "IP 1.2.3.4 每分钟可发出 5000 个请求"

所有层级均评估；首次违规触发 429。

Rate Limit 策略矩阵：
+------------------+----------+----------+-----------+
| 消费者层级       | /min     | /hr      | /day      |
+------------------+----------+----------+-----------+
| Free             |     100  |   1,000  |   10,000  |
| Developer        |   1,000  |  20,000  |  100,000  |
| Business         |  10,000  | 200,000  | 1,000,000 |
| Enterprise       | Unlimited| Unlimited| Custom    |
+------------------+----------+----------+-----------+
```

---

## 9. 深入解析：Request/Response Transformation

### 请求头操作

```yaml
# 请求转换插件配置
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
          - 'Authorization' # 转发前剥离凭证
          - 'X-Internal-Debug' # 移除外部请求的调试头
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
          - 'Server' # 隐藏上游服务器身份
          - 'X-Powered-By'
          - 'Via'
```

### 协议转换：REST 到 gRPC

```
REST → gRPC 转换层：

Client (REST)          Gateway              gRPC Service
  |                       |                      |
  |-- POST /v1/users       |                      |
  |   Content-Type:        |                      |
  |   application/json  -->|                      |
  |   { "name": "Alice",   |                      |
  |     "email": "a@b.c" } |                      |
  |                        |                      |
  |                    转码：                      |
  |                    1. 解析 JSON body           |
  |                    2. 映射到 proto message     |
  |                       CreateUserRequest {     |
  |                         name = "Alice"        |
  |                         email = "a@b.c"       |
  |                       }                       |
  |                    3. 序列化为 protobuf        |
  |                    4. 设置 gRPC metadata：     |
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
  |                    反向转码：                   |
  |                    1. 反序列化 proto           |
  |                    2. 编组为 JSON             |
  |                    3. 设置 Content-Type：      |
  |                       application/json        |
  |                    4. 映射 gRPC 状态到 HTTP    |
  |                       OK(0) → 200             |
  |                       NOT_FOUND(5) → 404      |
  |                       INVALID_ARG(3) → 400    |
  |<-- 201 Created --------|                      |
  |   { "userId": "u123" } |                      |

gRPC Status → HTTP Status 映射：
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

## 10. 深入解析：Circuit Breaker

### 状态机

```html preview title="状态机"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>状态机</title>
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
    <h1>状态机</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-2-2-title 36-api-gateway-2-2-desc">
        <title id="36-api-gateway-2-2-title">状态机</title>
        <desc id="36-api-gateway-2-2-desc">状态机：State Machine图，展示 [start], CLOSED, OPEN, HALF_OPEN 之间的关系与流转。</desc>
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

## 11. 深入解析：Load Balancing 算法

### 算法比较

```
Round Robin（默认）：
  Requests: 1  2  3  4  5  6
  Target A: 1     3     5
  Target B:    2     4     6

  优点：简单、均匀分布（如果所有目标相同）
  缺点：忽略目标容量/延迟

Weighted Round Robin：
  Weights: A=3, B=1
  Requests: 1  2  3  4  5  6  7  8
  Target A: 1  2  3     5  6  7
  Target B:          4           8

  使用场景：A 的资源是 B 的 3 倍

Least Connections：
  当前连接数：A=42, B=18, C=31
  新请求 → 发往 B（连接最少）

  优点：考虑实际服务器负载
  缺点：需要连接计数状态；开销略大

Least Response Time（Envoy：LEAST_REQUEST 配合 p2c）：
  随机选择 2 个目标，发送到活跃请求更少的那个
  使用 Power of Two Choices（p2c）实现 O(1) 选择

  优点：近似 least connections 但无需全局状态
  缺点：近似而非精确

Consistent Hashing（用于有状态服务）：
  哈希键：客户端 IP、用户 ID、会话 cookie
  映射到虚拟环上的位置
  拥有该环位置的目标处理请求

  +------+------+------+------+------+------+
  | A    |  B   |  C   |  A   |  B   |  C   |
  +------+------+------+------+------+------+
  0     60     120    180    240    300    360

  hash(client_ip) mod 360 → 找到目标

  添加/移除目标时：仅约 1/N 的键需要重映射

  使用场景：会话亲和性、缓存预热、分片

IP Hash（更简单的粘性会话）：
  hash(client_ip) mod N → 目标索引
  问题：故障转移时不会重新平衡
  更好的选择：consistent hashing

Random with Two Choices（p2c）：
  选择 2 个随机目标 → 转发到负载更低的那个
  在 O(log log N) 时间内接近最优分布
```

### 健康检查与负载均衡器的集成

```
主动健康检查：
  网关每 10 秒探测 /healthz
  连续 2 次成功 → 标记为 HEALTHY → 加入池
  连续 3 次失败 → 标记为 UNHEALTHY → 从池中移除

被动（circuit breaker）健康检查：
  监控实际流量错误
  HTTP 5xx 比率 > 50%（10 秒内）→ 标记为 UNHEALTHY

健康检查优先级：
  1. 被动（即时，基于真实流量）
  2. 主动（周期性，用于恢复检测）

负载均衡器 + 健康检查集成：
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
  正常服务     被动 CB       正常服务
               打开了它
```

---

## 12. 深入解析：Retry 与 Timeout 策略

### Retry Budget

```
朴素重试的问题：
  10 个服务，每个重试 3 次
  单个慢调用触发：
    10 个服务 * 3 次重试 = 最多 30 个上游调用
  → 重试风暴放大了已过载服务的负担

Retry Budget 解决方案：
  每个服务有一个重试预算：最多 10% 的请求可以是重试

  budget_remaining = budget_size - retry_count_in_window
  if budget_remaining <= 0:
    快速失败，不重试

  预算随时间补充（token bucket）
  防止级联重试风暴

Retry 配置：
retries:
  num_retries: 3
  retry_on:
    - connect-failure
    - retriable-4xx    # 429 Too Many Requests
    - 5xx              # 上游返回的任何 5xx
    - gateway-error    # 502, 503, 504
    - reset            # TCP reset
  per_try_timeout: 5s
  retry_back_off:
    base_interval: 100ms
    max_interval:  2s
    # 实际延迟：min(base * 2^attempt + jitter, max)
    # Attempt 0: 100ms + rand(0,100ms) ~= 150ms
    # Attempt 1: 200ms + rand(0,200ms) ~= 300ms
    # Attempt 2: 400ms + rand(0,400ms) ~= 600ms
  retry_budget:
    budget_percent: 10   # 最多 10% 的请求可以是重试
    min_retry_concurrency: 3

不应重试的情况：
  - POST, PUT, PATCH（非幂等，除非服务保证幂等性）
  - 401, 403（认证失败 — 重试无济于事）
  - 400（请求错误 — 重试无济于事）
  - 请求体已部分发送
```

### Deadline 传播

```
Deadline 传播（防止部分成功）：

客户端设置截止时间：总请求时间 500ms

+--------+  deadline: 500ms   +----------+  remaining: 480ms  +---------+
| Client +-------------------->| Gateway  +------------------->| Service |
|        |                     |          |                    |    A    |
|        |                     | elapsed: |                    |         |
|        |                     | ~20ms    |  remaining: 400ms  +---------+
|        |                     |          +------------------->| Service |
|        |                     |          |                    |    B    |
|        |                     |          |                    +---------+
|        |<-- 504 Gateway      |          |
|        |    Timeout ---------|          | 截止时间到达
+--------+                     +----------+

传播使用的请求头：
  grpc-timeout: 480m       (gRPC 原生)
  X-Envoy-Expected-RQ-Timeout-Ms: 480   (Envoy)
  X-Request-Deadline: 2024-03-01T00:00:00.480Z (自定义)

Service B 必须：
  1. 从请求头读取剩余截止时间
  2. 相应地设置自己的内部超时
  3. 如果超过截止时间则取消进行中的工作
  4. 返回 DEADLINE_EXCEEDED (gRPC) 或 504 (HTTP)

  这防止了"孤儿"工作：后端为客户端已放弃的请求
  做昂贵的计算。
```

---

## 13. 深入解析：Service Discovery

### 基于 DNS 的发现

```
基于 DNS 的 Service Discovery：

Kubernetes CoreDNS：
  服务名称：orders-service
  DNS 记录：  orders-service.default.svc.cluster.local
  解析为：    ClusterIP（虚拟 IP → kube-proxy → 实际 Pod）

  Headless service（直接 Pod IP）：
  DNS 记录：orders-service.default.svc.cluster.local
  返回：    所有 Pod IP 的 A 记录
            10.0.1.5, 10.0.1.6, 10.0.1.7

  客户端负载均衡：
    网关解析 DNS → 获取多个 IP → 应用 LB 算法
    DNS TTL：5 秒（快速故障转移）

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
|         Pod1   Pod2   Pod3   (新 Pod 自动添加)
+------------+
```

### 基于注册中心的发现（Consul / etcd）

```
Consul Service Discovery：

注册（服务启动时）：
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

发现（由网关执行）：
  GET http://consul:8500/v1/health/service/orders?passing=true
  Response: [
    { "Service": { "Address": "10.0.1.5", "Port": 8080 }, "Checks": [...PASSING...] },
    { "Service": { "Address": "10.0.1.7", "Port": 8080 }, "Checks": [...PASSING...] }
    # 10.0.1.6 因健康检查失败而被省略
  ]

阻塞查询（长轮询变更通知）：
  GET /v1/health/service/orders?passing=true&index=12345&wait=30s
  当 index 变化时立即返回（新实例、健康状态变化）
  网关在毫秒内更新其池

网关 Consul 集成：
+-------------+    register    +----------+    poll changes   +------------+
| Service Pod +-------------->+  Consul  +<------------------+ Gateway    |
| (startup)   |               | Registry |                   | (watches)  |
+------+------+               +-----+----+                   +------+-----+
       |                            |                                |
       | deregister                 |  notify                        |
       | (shutdown)                 |  (index bump)                  |
       +--------------------------->+-------------------------------->|
                                                              更新 LB 池
```

---

## 14. 深入解析：Service Mesh（Envoy Sidecar）

### Data Plane 与 Control Plane

```html preview title="Data Plane 与 Control Plane"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Data Plane 与 Control Plane</title>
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
    <h1>Data Plane 与 Control Plane</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1180 932" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-api-gateway-3-3-title 36-api-gateway-3-3-desc">
        <title id="36-api-gateway-3-3-title">Data Plane 与 Control Plane</title>
        <desc id="36-api-gateway-3-3-desc">Data Plane 与 Control Plane：Architecture图，展示 Pilot (xDS) Pushes LDS, RDS, CDS, EDS, Citadel (certs) Issues SPIFFE SVID certs, Galley (config) Validates &amp; ingests K8s config, App Container (:8080) 等关键节点 之间的关系与流转。</desc>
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
xDS (x Discovery Service) 协议：

LDS - Listener Discovery Service：
  定义 Envoy 监听哪些端口
  每个 listener 有一个过滤器链（HTTP、TCP、TLS）

RDS - Route Discovery Service：
  虚拟主机到集群的路由规则
  Canary 权重、请求头匹配

CDS - Cluster Discovery Service：
  上游集群定义
  LB 策略、circuit breaker 阈值

EDS - Endpoint Discovery Service：
  每个集群成员的实际 IP:port
  区域感知的负载均衡提示

SDS - Secret Discovery Service：
  TLS 证书和私钥
  动态推送到 sidecar（轮换无需重启）

xDS 推送流程：
  1. 运维人员创建 VirtualService（Istio CRD）
  2. Galley 验证并存储到 etcd
  3. Pilot 监视 etcd，检测变更
  4. Pilot 转换为 xDS protobuf
  5. Pilot 将增量推送到所有受影响的 sidecar 流
  6. Sidecar 应用新配置（原子交换，零停机）

  从 CRD 应用到 sidecar 生效的总时间：< 1 秒
```

---

## 15. 深入解析：mTLS 与零信任

### 证书生命周期

```
SPIFFE / SPIRE 架构：

SPIFFE Identity：
  格式：spiffe://<trust-domain>/<workload-path>
  示例：spiffe://example.com/ns/default/sa/orders-service

证书签发：
  +----------+                +----------+              +--------+
  | SPIRE    |                | SPIRE    |              | Envoy  |
  | Server   |                | Agent    |              | Sidecar|
  |(Control  |                |(Node-    |              |(Pod)   |
  | plane)   |                | level)   |              |        |
  +----+-----+                +----+-----+              +---+----+
       |                           |                        |
       |  <-- 证实 agent           |                        |
       |      (TPM / k8s token)    |                        |
       |                           |                        |
       |  --> Agent SVID           |                        |
       |      （短期有效）          |<-- 证实 workload      |
       |                           |    (k8s pod SA token)  |
       |                           |                        |
       |  <----- 签发 workload SVID (SPIFFE cert) -------->|
       |                                                     |
       |  每 1 小时自动轮换                                   |
       |  （到期前 30 分钟静默续期）                           |

服务间 mTLS 握手：
  Service A（客户端）             Service B（服务端）
       |                               |
       |-- ClientHello (TLS 1.3) ----->|
       |<-- ServerHello                |
       |<-- Certificate (SVID B) ------|
       |<-- CertificateRequest --------|  ← 双向：服务端要求客户端证书
       |-- Certificate (SVID A) ------>|
       |-- CertificateVerify --------->|
       |<-- Finished (session keys) ---|
       |-- Finished ------------------->|
       |                               |
       | 验证：                        | 验证：
       | - B 的证书由                  | - A 的证书由
       |   受信任的 CA 签发？          |   受信任的 CA 签发？
       | - B 的 SPIFFE ID             | - A 的 SPIFFE ID 在
       |   匹配预期服务？              |   授权列表中？
                                       |   (AuthorizationPolicy)

零信任授权（Istio AuthorizationPolicy）：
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
    # 其他来源 → 拒绝（默认拒绝）
```

---

## 16. 深入解析：Observability（追踪、指标、日志）

### 分布式追踪

```
W3C Trace Context 传播：

Client          Gateway            Service A         Service B
  |                |                    |                  |
  |-- Request ----->|                   |                  |
  |                | 生成：              |                  |
  |                | traceparent:       |                  |
  |                | 00-4bf92f3577-     |                  |
  |                | b7ad6b7169203331-01|                  |
  |                |                   |                  |
  |                |-- 转发 + 请求头 --->                  |
  |                |                   |-- 调用 Service B  |
  |                |                   |  （传播请求头）     |
  |                |                   |                  |
  |                |                   |<-- Response ------|
  |                |<-- Response -------|                  |
  |<-- Response ----|                  |                  |

Trace：每个请求一个（端到端）
Span：每个服务跳转一个

traceparent 请求头格式：
  00-{trace-id-16bytes}-{parent-span-id-8bytes}-{flags}
  00-4bf92f3577b3b43b-b7ad6b7169203331-01
      ^trace ID 128-bit ^span ID 64-bit  ^sampled

采样策略：
  头部采样（在网关层）：1% 的流量
  尾部采样（收集器）：100% 的出错或高延迟请求

  优先级：错误 > 高延迟（>1s）> 随机采样

Jaeger / Zipkin 集成：
  +----------+    spans    +-------------------+    store   +----------+
  | Envoy    +------------>| OpenTelemetry     +----------->| Jaeger   |
  | Sidecar  |             | Collector         |            | Backend  |
  | (发出    |             | （批处理、采样、   |            |          |
  |  spans)  |             |  路由到存储）      |            +----+-----+
  +----------+             +-------------------+                 |
                                                           +-----------+
                                                           | Jaeger UI |
                                                           | （查询、  |
                                                           |  追踪     |
                                                           |  浏览器） |
                                                           +-----------+
```

### 指标（RED 方法）

```
每个服务的 RED 方法：
  R - Rate：每秒请求数
  E - Errors：错误率（4xx、5xx）
  D - Duration：延迟分布（p50、p95、p99）

关键 Prometheus 指标：
  # Rate
  envoy_cluster_upstream_rq_total
  envoy_cluster_upstream_rq_completed

  # Errors
  envoy_cluster_upstream_rq_5xx
  envoy_cluster_upstream_rq_4xx
  envoy_cluster_upstream_rq_retry
  envoy_cluster_upstream_rq_retry_overflow  ← circuit breaker 拒绝

  # Duration
  envoy_cluster_upstream_rq_time_bucket  ← histogram

  # Saturation
  envoy_cluster_upstream_cx_active         ← 活跃连接数
  envoy_cluster_upstream_rq_pending_active ← 排队请求数
  envoy_cluster_upstream_cx_overflow       ← 连接池耗尽

告警规则：
  - 错误率 > 1% 持续 5 分钟 → PagerDuty P2
  - 错误率 > 5% 持续 2 分钟 → PagerDuty P1
  - p99 延迟 > 1 秒          → PagerDuty P2
  - 任何服务的 Circuit breaker OPEN → PagerDuty P1
  - Rate limit 拒绝 > 1000/min → Slack 警告
```

### 结构化访问日志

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

## 17. 深入解析：API Versioning

### URL 路径版本化（推荐）

```
URL 路径版本化：
  /v1/orders      → orders-service-v1
  /v2/orders      → orders-service-v2（新契约）

  优点：
    + 明确，在日志和书签中可见
    + 在网关层通过精确路径匹配容易路由
    + 容易废弃：网关为 /v0/ 返回 410 Gone
    + 缓存友好（不同 URL = 不同缓存键）

  缺点：
    - URL "污染"
    - 客户端需要更新 URL

  废弃策略：
    版本发布：2024 年 1 月 1 日
    版本废弃：2024 年 7 月 1 日（6 个月通知）
    添加响应头：Deprecation: true, Sunset: Sat, 01 Jan 2025 00:00:00 GMT
    版本下线：2025 年 1 月 1 日 → 网关返回 410 Gone

网关废弃配置：
  - name: v1-sunset
    paths: ["/v1/.*"]
    response_transformer:
      add_headers:
        Deprecation: "true"
        Sunset: "Sat, 01 Jan 2025 00:00:00 GMT"
        Link: '</v2/orders>; rel="successor-version"'
```

### 基于请求头的版本化

```
基于请求头的版本化：
  GET /orders
  Accept: application/vnd.example.orders+json; version=2

  优点：
    + URL 整洁
    + 语义正确（版本化内容类型）

  缺点：
    - 浏览器地址栏中不可见
    - 测试更困难（需要设置请求头）
    - 缓存需要 Vary: Accept 请求头

网关基于 Accept 请求头路由：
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

## 18. 深入解析：Plugin/Middleware 架构

### Filter Chain（Kong / Envoy）

```
Envoy HTTP Filter Chain：

入站请求：
  +--------------------------------------------------------------------+
  | [1] JWT Auth Filter          解析 + 验证 JWT，提取声明            |
  +--------------------------------------------------------------------+
  | [2] RBAC Filter              根据策略检查声明                      |
  +--------------------------------------------------------------------+
  | [3] Rate Limit Filter        检查 Redis 计数器，更新               |
  +--------------------------------------------------------------------+
  | [4] Header Manipulation      添加 X-Consumer-ID，剥离 auth 请求头 |
  +--------------------------------------------------------------------+
  | [5] gRPC-JSON Transcoder     如果上游使用 gRPC 则 REST → gRPC     |
  +--------------------------------------------------------------------+
  | [6] Router Filter            路由到上游集群（最后执行）            |
  +--------------------------------------------------------------------+
                 |
           上游服务

出站响应（反序执行）：
  +--------------------------------------------------------------------+
  | [6] Router                  返回上游的响应                         |
  +--------------------------------------------------------------------+
  | [5] gRPC-JSON Transcoder    gRPC → REST 响应体                    |
  +--------------------------------------------------------------------+
  | [4] Header Manipulation     移除内部请求头                         |
  +--------------------------------------------------------------------+
  | [3] Rate Limit              添加 X-RateLimit-Remaining 请求头      |
  +--------------------------------------------------------------------+
  | [2] RBAC                    响应时无操作                           |
  +--------------------------------------------------------------------+
  | [1] JWT Auth                响应时无操作                           |
  +--------------------------------------------------------------------+
                 |
           客户端响应

Kong Plugin 阶段（Lua/Go 插件）：
  - init_worker  ：每个 nginx worker 启动时执行一次
  - certificate  ：在 TLS 握手期间
  - rewrite      ：路由前（路径重写）
  - access       ：路由后（认证、限流）
  - header_filter：收到上游响应后
  - body_filter  ：流式传输响应体
  - log          ：响应发送后异步执行（非阻塞）

Plugin 生命周期（每个请求）：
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

### 自定义 Plugin 开发（Kong Go Plugin）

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

## 19. 深入解析：Kong vs Envoy vs Nginx vs AWS API Gateway vs Istio 对比

### 功能对比矩阵

```
+-----------------------------+--------+--------+--------+--------+--------+
| 功能                        |  Kong  | Envoy  | Nginx  | AWS GW | Istio  |
+-----------------------------+--------+--------+--------+--------+--------+
| 主要角色                    |Gateway |  Proxy |  Web/  |Gateway | Mesh   |
|                             |        | /Mesh  | Proxy  |        |        |
+-----------------------------+--------+--------+--------+--------+--------+
| 配置方式                    |  DB /  |  xDS   | Config |Console/| CRDs   |
|                             |  API   |  API   |  File  |  TF    |        |
+-----------------------------+--------+--------+--------+--------+--------+
| 插件/扩展                   | Lua/Go |  Wasm  |  Lua   |Lambda/ |  Wasm  |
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
| 分布式追踪                  |  YES   |  YES   |partial |  YES   |  YES   |
+-----------------------------+--------+--------+--------+--------+--------+
| 开发者门户                  |  YES   |  NO    |  NO    |  YES   |  NO    |
+-----------------------------+--------+--------+--------+--------+--------+
| 东西向（service mesh）      | limited|  YES   |  NO    |  NO    |  YES   |
+-----------------------------+--------+--------+--------+--------+--------+
| 性能（RPS/节点）            | ~100K  | ~200K  | ~300K  |managed | ~200K  |
+-----------------------------+--------+--------+--------+--------+--------+
| 附加延迟（p99）             | ~2ms   | ~1ms   | ~0.5ms |~5-10ms | ~2ms   |
+-----------------------------+--------+--------+--------+--------+--------+
| 运维复杂度                  | Medium | High   |  Low   |  Low   |  High  |
+-----------------------------+--------+--------+--------+--------+--------+
| 成本模式                    | OSS/   |  OSS   |  OSS/  |  Pay/  | OSS/   |
|                             | Ent.   |        | Plus   |  req   | Ent.   |
+-----------------------------+--------+--------+--------+--------+--------+
| 最适合                      |API 管理|高性能  | 简单   |Serverl-|完整    |
|                             |+ 开发者| 代理   |代理    |ess/AWS |mesh    |
+-----------------------------+--------+--------+--------+--------+--------+
```

### 选型指南

```
选择 Kong 的场景：
  - 需要完整的 API 管理平台（开发者门户、分析）
  - 非技术团队需要通过 UI 管理路由和插件
  - 丰富的插件生态系统（100+ 插件）开箱即用
  - 混合部署（本地 + 云端）

选择 Envoy 的场景：
  - 需要最大性能和可扩展性（Wasm filters）
  - 构建自定义 control plane
  - 作为 service mesh 的 data plane（Istio 使用 Envoy）
  - 需要深度 gRPC/HTTP2 支持

选择 Nginx 的场景：
  - 简单的反向代理 / 静态文件服务
  - 最高原始吞吐量
  - 最少基础设施（无需 control plane）
  - 遗留系统集成（模块、熟悉的配置）

选择 AWS API Gateway 的场景：
  - 全 AWS 技术栈（Lambda、Cognito、WAF 集成）
  - 不想承担运维开销（完全托管）
  - 低到中等流量（按请求收费）
  - 快速原型开发

选择 Istio 的场景：
  - 需要 Kubernetes 原生 service mesh
  - 完整的东西向流量控制（mTLS、RBAC、重试）
  - 多集群 / 多云网格
  - 高级流量管理（canary、用于混沌测试的故障注入）
  - 零信任安全模型为强制要求

常见组合：
  Kong（南北向）+ Istio（东西向）
  = 两全其美：丰富的 API 管理 + service mesh
```

---

## 20. 扩展策略

### 网关节点水平扩展

```
扩展架构：

无状态网关节点：
  - 所有路由/插件配置来自共享数据库（PostgreSQL）或缓存
  - Rate limit 状态在共享 Redis 集群中
  - 无需会话亲和性（每个节点完全相同）

  扩容：添加节点，更新负载均衡器目标组
  缩容：排空连接（让进行中的请求完成），从 LB 中移除

自动扩缩策略（Kubernetes HPA）：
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

  扩容触发条件：CPU > 60% 持续 2 分钟
  缩容触发条件：CPU < 30% 持续 10 分钟（保守策略）

多区域主主架构：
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

配置复制：
  US-East 的主数据库 → 异步复制到 EU-West 和 AP-South
  读延迟：从本地副本读取
  写延迟：写入发往主库（跨区域 ~100ms）
  配置变更不频繁（跨区域写延迟可接受）
  Rate limit 计数器：区域 Redis（无需跨区域同步）
    → 后果：全局突发限制最多可超出 N 个区域 * 限制值
    → 在性能与严格全局限制之间可接受的权衡
```

### 用于 Rate Limiting 的 Redis 集群

```
Redis 集群拓扑（6 个分片，3 主 + 3 从）：

  Shard 1 (Primary)  <-->  Shard 1 (Replica)
  hash slots: 0-5460

  Shard 2 (Primary)  <-->  Shard 2 (Replica)
  hash slots: 5461-10922

  Shard 3 (Primary)  <-->  Shard 3 (Replica)
  hash slots: 10923-16383

键的哈希分布：
  rl:{consumer_id}:{route_id}:{window}
  Hash tag {consumer_id} → 同一消费者的键落入同一槽位

  消费者 X 的所有 rate limit 键 → 同一分片
  （避免跨分片 Lua 脚本问题）

吞吐量：
  每个 Redis 主节点：~500K ops/sec
  3 个主节点：~1.5M ops/sec
  每个请求 2 次操作（读 + 递增）：可处理 750K RPS
  添加分片以进一步扩展
```

### Control Plane 高可用

```
Control Plane（Kubernetes）：

etcd 集群：            3 个节点（法定人数 = 2）
Istiod (Pilot)：       3 个副本（主主模式，写操作通过 leader 选举）
Kong Manager：         3 个副本（主主模式，数据库支持）
SPIRE Server：         3 个副本（主备模式用于证书签名）

故障场景：
  1 个 etcd 节点失败   → 集群继续运行（2/3 法定人数）
  1 个 Istiod 失败     → sidecar 继续使用最后已知的良好配置
                         新推送由剩余 2 个副本处理
  所有 control plane 宕机 → data plane（sidecar）使用
                           缓存配置无限期继续运行（高弹性！）
  Redis 节点失败       → Redis Cluster 约 10 秒自动故障转移
                         rate limiting 短暂不可用 → 失败开放
```

---

## 21. 权衡取舍

| 决策               | 选项 A                | 选项 B           | 建议                                                                                            |
| ------------------ | --------------------- | ---------------- | ----------------------------------------------------------------------------------------------- |
| Auth token 验证    | 每次请求查数据库      | JWT 自验证       | JWT 短 TTL（15 分钟）+ refresh token；使用 JWT 进行无状态验证，仅对高价值操作使用 introspection |
| Rate limit 粒度    | 按消费者全局          | 按消费者按端点   | 按端点（更精确）但更多 Redis 键；使用层级限制（两者兼用）                                       |
| Rate limit 拒绝时  | 失败开放（允许）      | 失败关闭（拒绝） | Redis 故障时失败开放；防止因基础设施故障导致整个 API 宕机                                       |
| 配置存储           | PostgreSQL（ACID）    | etcd（分布式）   | Kong 使用 PostgreSQL（完整关系模型）；Istio/Envoy xDS 使用 etcd（专为此设计）                   |
| Canary 路由        | 基于请求头            | 基于权重         | 渐进式发布用基于权重；内部测试/QA 用基于请求头                                                  |
| 全面 mTLS          | Strict 模式           | Permissive 模式  | 先使用 permissive（仅记录日志），逐服务迁移到 strict；突然切换 strict 会影响未感知的服务        |
| Plugin 执行        | 内联（同步）          | 异步（事件驱动） | 认证/限流用同步（必须阻塞），日志/分析用异步（非阻塞）                                          |
| 跨区域 rate limits | 严格全局              | 区域独立桶       | 区域独立桶（更低延迟）；最坏情况下接受最多 3 倍突发（多区域同时）                               |
| Sidecar vs. SDK    | Sidecar proxy（mesh） | 客户端库         | Sidecar 用于语言无关的策略执行；SDK 用于亚毫秒级要求的性能关键路径                              |
| 网关扩展           | 垂直（更大节点）      | 水平（更多节点） | 始终水平扩展；网关是无状态的，天然适合水平扩展                                                  |

---

## 22. 常见面试追问

**问：如何在 API Gateway 层防御 DDoS 攻击？**

多层防御：(1) 在到达网关之前，在边缘进行全局限流（Cloudflare/AWS Shield）-- 阻止容量型攻击。(2) 网关层按 IP 限流（例如每个 IP 5K req/min）。(3) 按消费者限流。(4) 按 IP 限制连接数（TCP 层）。(5) 请求大小限制。(6) WAF 规则防御常见攻击模式（SQLi、XSS）。(7) 对可疑 IP 发起 CAPTCHA 挑战。关键是纵深防御 -- 不依赖任何单一层。

---

**问：网关如何处理 Redis 故障（rate limiting 存储不可用）？**

失败开放策略：当 Redis 不可达时，rate limit 插件对所有请求返回 `allow`。这是正确的默认行为 -- 允许可能超量的流量，好过因限流存储故障导致整个 API 宕机。记录 Redis 故障日志，通知值班人员，服务优雅降级（故障期间无限流）。或者可以回退到进程内计数器（跨节点精度降低），维持短暂窗口。

---

**问：如何在 JWT 过期前进行撤销？**

方案：(1) 短 TTL（5-15 分钟）+ refresh token -- 撤销是最终一致的（最多等待 TTL）。(2) 在 Redis 中维护 token 撤销列表（JWT jti 声明黑名单）；网关每次请求都检查。(3) 对高价值操作（支付、管理员）使用 OAuth introspection。实践中：大部分流量使用短期 JWT + Redis 黑名单用于已知被泄露 token 的即时撤销。黑名单只需存储 token 直到其自然过期 -- 集合是有界的。

---

**问：如何在 service mesh 中实现零停机证书轮换？**

SPIRE/Citadel 在到期前 30 分钟签发新证书。在重叠窗口期间，新旧证书同时有效（双重信任）。每个 sidecar 通过 SDS（Secret Discovery Service）推送接收新证书 -- 无需重启。信任包同时包含新旧 CA，直到所有工作负载完成轮换。轮换对应用代码透明。网关类似地处理 JWKS 密钥轮换：新的 `kid` 在旧密钥过期前 24 小时出现在 JWKS 中。

---

**问：如果已经有 API Gateway 了，为什么还需要 service mesh？**

网关处理南北向流量（外部客户端 → 内部服务）。网格处理东西向流量（服务 A → 服务 B）。没有网格，服务之间通过明文 HTTP 调用，没有认证、没有重试策略、没有 circuit breaker、没有可观测性。网格将这些统一应用到东西向调用，无需修改应用代码。网关和网格是互补的；大多数生产 Kubernetes 系统同时运行两者。

---

**问：如何安全地实现 canary 部署？**

步骤 1：将 v2 部署在 v1 旁边（相同 Kubernetes namespace，不同 label）。步骤 2：配置网关权重：99% → v1，1% → v2。步骤 3：在 Grafana 中监控 v2 的错误率和 p99 延迟。步骤 4：如果指标健康持续 30 分钟，提升到 5%，然后 20%，然后 50%，最后 100%。步骤 5：关键指标阈值：如果 v2 错误率 > 0.5% 或 p99 延迟 > v1 的 2 倍，自动回滚（将权重切回 0%）。使用 Argo Rollouts 或 Flagger 自动化步骤 3-5。步骤间隔时间：至少 15-30 分钟以积累统计显著性。

---

**问：网关如何在 1M RPS 下实现 < 5ms 的附加延迟？**

关键技术：(1) 事件驱动、非阻塞 I/O（NGINX/Envoy 使用 epoll -- 无需每连接一个线程）。(2) 上游连接池 -- 复用 HTTP/2 连接，避免 TCP 握手开销。(3) JWT 验证在进程内（加密操作约 0.1ms）；缓存的 token 无需网络调用。(4) Rate limit Redis 调用使用 pipeline（1 次往返约 0.5ms 本地网络）。(5) 路由匹配使用 trie（O(k)，k = 路径深度）。(6) TLS session resumption（session tickets）避免完整握手。(7) Plugin chain 是同步 Lua/Go 代码，无 I/O。结果：1.5ms p50，3-4ms p99。

---

**问：网关如何处理 WebSocket 连接？**

WebSocket 以 HTTP/1.1 upgrade 请求开始。网关代理 upgrade，然后变为双向字节流的透明 TCP 隧道。挑战：(1) upgrade 后无法按请求限流（在初始 upgrade 时限流）。(2) 需要会话亲和性 -- 在连接生命周期内路由到同一上游（使用基于连接 ID 或 cookie 的 consistent hashing）。(3) 健康检查不得断开活跃的 WebSocket 连接。(4) 超时策略不同：无请求超时，但有空闲超时（例如 5 分钟无帧数据）。Kong 和 Envoy 都透明支持 WebSocket 代理。

---

**问：如果 control plane（Istiod）宕机会发生什么？**

Data plane（Envoy sidecar）使用最后已知的良好配置继续运行。所有现有流量流继续正常。新的配置变更不会生效（无法部署新的 VirtualService，无法更新 AuthorizationPolicy）。如果 SPIRE/Citadel 也宕机，证书续期可能失败，但现有证书在剩余有效期内（通常数小时）仍然有效。这是 Istio 架构的关键弹性特性：在稳态运行时，data plane 独立于 control plane。

---

**问：如何在不破坏客户端的情况下对网关自身的 Admin API 进行版本化？**

Admin API 本身遵循相同的版本化原则：URL 路径版本化（`/admin/v1/`、`/admin/v2/`）。破坏性变更需要新版本。新版本发布后，旧版本至少维护 6 个月。实践中，Kong 使用声明式配置格式（deck YAML），其版本独立于 Admin API，客户端（CI/CD 流水线）应用声明式状态而非直接调用 Admin API -- 减少了对 API 版本的耦合。
