# 设计内容分发网络 (Cloudflare / CloudFront)

## 1. 需求澄清

### 功能性需求

| #   | 需求            | 描述                                                          |
| --- | --------------- | ------------------------------------------------------------- |
| 1   | 内容分发        | 从靠近用户的边缘节点提供静态资源（图片、JS、CSS、视频）       |
| 2   | 回源拉取        | 缓存未命中时从源站拉取内容；对已知资源主动推送内容            |
| 3   | 缓存管理        | 在边缘节点存储、提供和过期缓存内容                            |
| 4   | 缓存失效        | 支持 TTL 过期、按 URL/标签手动清除以及 stale-while-revalidate |
| 5   | 基于 DNS 的路由 | 通过 GeoDNS 或 anycast 将客户端路由到最近/最快的边缘 POP      |
| 6   | TLS 终结        | 在边缘使用托管证书终结 HTTPS                                  |
| 7   | Edge Compute    | 在边缘节点执行轻量级逻辑（A/B 测试、认证、重写）              |
| 8   | 数据分析        | 提供每个 POP 的指标：缓存命中率、带宽、错误率、延迟           |
| 9   | 多源站支持      | 将不同的 URL 路径路由到不同的源服务器                         |
| 10  | DDoS / WAF      | 在边缘进行速率限制、机器人检测和 Web 应用防火墙               |

### 非功能性需求

| #   | 需求       | 目标                                       |
| --- | ---------- | ------------------------------------------ |
| 1   | 延迟       | 全球范围内第 99 百分位到最近边缘 < 50ms    |
| 2   | 缓存命中率 | 静态内容 > 95%                             |
| 3   | 可用性     | 99.999%（每年停机时间 < 5 分钟）           |
| 4   | 吞吐量     | 全球所有 POP 每秒数百万次请求              |
| 5   | 清除传播   | 清除请求后全球传播 < 5 秒                  |
| 6   | 持久性     | 缓存内容在 TTL 过期或显式清除前保持可用    |
| 7   | 可扩展性   | 每个 POP 容量水平自动扩展                  |
| 8   | 安全性     | TLS 1.3、OCSP stapling、HSTS、证书自动续期 |
| 9   | 一致性     | 跨 POP 缓存失效的最终一致性                |
| 10  | 可观测性   | 实时指标、每请求日志、分布式追踪           |

### 规模估算

```
流量：
  - 全球每天 100 亿次请求
  - 100 亿 / 86,400 秒 = ~115,000 次请求/秒（平均）
  - 峰值：5 倍平均 = ~575,000 次请求/秒

缓存命中率：95%
  - 缓存命中：100 亿 * 0.95 = 95 亿次请求从边缘提供
  - 回源命中：100 亿 * 0.05 = 5 亿次请求转发到源站

带宽：
  - 平均响应大小：200 KB
  - 总数据传输：100 亿 * 200 KB = 2,000 TB/天 = ~2 EB/天（出口）
  - 回源拉取：5 亿 * 200 KB = 100 TB/天（源站出口）
  - CDN 为源站节省：95% 的带宽 = 1,900 TB/天

存储（边缘缓存）：
  - 唯一可缓存对象：~1 亿
  - 平均对象大小：200 KB
  - 总计：1 亿 * 200 KB = 20 TB
  - 分布在 ~300 个 POP：每个 POP ~67 GB 热缓存（L1 SSD）

POP（接入点）：
  - ~300 个全球 POP（类似 Cloudflare）
  - 每个 POP：50-500 台服务器，取决于流量区域

清除传播：
  - 300 个 POP 必须在 < 5 秒内收到清除信号
  - Gossip 或扇出 pub/sub 消息到所有 POP
```

---

## 2. API 设计

### 2.1 内容管理 API

```
# 上传/注册内容（Push CDN 模型）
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

# 获取内容元数据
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

### 2.2 缓存清除/失效 API

```
# 清除单个 URL
DELETE /v1/cdn/cache
Body: {
  "urls": ["https://cdn.example.com/assets/logo.png"]
}
Response: {
  "purge_id": "purge-uuid-1234",
  "estimated_propagation_ms": 3000,
  "affected_pops": 297
}

# 按标签清除
DELETE /v1/cdn/cache/tags
Body: {
  "tags": ["images", "assets"]
}
Response: {
  "purge_id": "purge-uuid-5678",
  "estimated_objects_purged": 450000,
  "estimated_propagation_ms": 4500
}

# 按前缀清除
DELETE /v1/cdn/cache/prefix
Body: {
  "prefix": "https://cdn.example.com/assets/"
}

# 检查清除状态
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

### 2.3 分析 API

```
# 每个 POP 的实时指标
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

# 历史指标（时间序列）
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

# 热门缓存 URL
GET /v1/cdn/analytics/top-urls?limit=100&sort=requests
Response: {
  "urls": [
    { "url": "https://cdn.example.com/assets/main.js", "requests": 8400000, "cache_hit_ratio": 0.99 },
    ...
  ]
}
```

---

## 3. 数据模型

### 3.1 内容元数据

```sql
-- 存储在源站/控制平面数据库中
TABLE content_objects (
  id             UUID          PRIMARY KEY,
  cdn_url        VARCHAR(2048) NOT NULL UNIQUE,
  origin_url     VARCHAR(2048) NOT NULL,
  content_type   VARCHAR(256),
  ttl_seconds    INT           DEFAULT 86400,
  cache_control  VARCHAR(512),
  vary_headers   VARCHAR(512),          -- 例如 "Accept-Encoding, Accept"
  tags           TEXT[],                -- 用于按标签清除
  size_bytes     BIGINT,
  etag           VARCHAR(256),
  last_modified  TIMESTAMP,
  created_at     TIMESTAMP     DEFAULT NOW(),
  updated_at     TIMESTAMP     DEFAULT NOW()
);

-- 每个边缘缓存状态（存储在边缘，最终一致）
TABLE edge_cache_entries (
  cache_key      VARCHAR(4096) PRIMARY KEY,  -- 组合键
  cdn_url        VARCHAR(2048),
  pop_id         VARCHAR(64),
  cached_at      TIMESTAMP,
  expires_at     TIMESTAMP,
  hit_count      BIGINT DEFAULT 0,
  size_bytes     BIGINT,
  etag           VARCHAR(256),
  stale          BOOLEAN DEFAULT FALSE,
  purge_version  BIGINT DEFAULT 0           -- 与全局清除计数器对比
);
```

### 3.2 边缘节点配置

```sql
TABLE edge_pops (
  pop_id         VARCHAR(64)   PRIMARY KEY,  -- 例如 "us-east-1-iad"
  region         VARCHAR(64),                -- 例如 "us-east"
  city           VARCHAR(128),
  country        VARCHAR(64),
  latitude       DECIMAL(9,6),
  longitude      DECIMAL(9,6),
  anycast_prefix VARCHAR(64),               -- BGP anycast IP 块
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

### 3.3 路由规则

```sql
TABLE routing_rules (
  id             UUID          PRIMARY KEY,
  customer_id    UUID,
  priority       INT,
  match_host     VARCHAR(256),
  match_path     VARCHAR(1024),            -- 前缀或正则表达式
  match_method   VARCHAR(64) DEFAULT '*',
  action         ENUM('cache', 'pass_through', 'redirect', 'edge_function'),
  ttl_override   INT,
  origin_id      UUID REFERENCES origins(id),
  edge_function  VARCHAR(256),
  cache_key_rules JSONB,                  -- 哪些 headers/cookies/params 包含在缓存键中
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

## 4. 高层架构

### 4.1 整体 CDN 架构

```html preview title="1 整体 CDN 架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 整体 CDN 架构</title>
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
    <h1>1 整体 CDN 架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 776" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-0-0-title 25-content-delivery-network-0-0-desc">
        <title id="25-content-delivery-network-0-0-title">1 整体 CDN 架构</title>
        <desc id="25-content-delivery-network-0-0-desc">4.1 整体 CDN 架构：Architecture图，展示 End Client (Browser / App), Authoritative DNS (GeoDNS / Anycast), Edge PoP (L1) TLS Termination | HTTP/2 or HTTP/3 (QUIC) WAF / DDoS Filter | Edge Compute (Workers) L1 Cache (SSD, ~67 GB/Po</desc>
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

### 4.2 控制平面架构

```html preview title="2 控制平面架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 控制平面架构</title>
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
    <h1>2 控制平面架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 824" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-1-1-title 25-content-delivery-network-1-1-desc">
        <title id="25-content-delivery-network-1-1-title">2 控制平面架构</title>
        <desc id="25-content-delivery-network-1-1-desc">4.2 控制平面架构：Architecture图，展示 Customer Portal (Dashboard / CLI), CDN Control Plane (REST API Gateway), Config Service (routing rules, cache policies), Config Store (distributed KV) 等关键节点 之间的关系与流转。</desc>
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

## 5. 深入探讨

### 5.1 CDN 基础：为什么需要 CDN、降低延迟、节省带宽

CDN 是一个地理分布的代理服务器网络，将内容缓存到更靠近终端用户的位置。没有 CDN 的情况下，每个请求都从客户端传输到单一的源数据中心，产生：

- **网络延迟**：跨大陆的 TCP 往返时间（例如美国到亚洲 200ms）
- **带宽成本**：所有流量从源数据中心出口
- **源站过载**：每个请求直接命中源服务器

使用 CDN 后：

- 东京的用户命中东京的 POP（< 5ms 网络跳数），而不是弗吉尼亚的源站（150ms+）
- 95%+ 的请求从缓存提供，源站只看到 5% 的流量
- 带宽成本从昂贵的源站出口转移到更便宜的 CDN 批量定价

```
没有 CDN：
  客户端（东京）---[150ms RTT]--->源站（弗吉尼亚）

使用 CDN：
  客户端（东京）---[5ms RTT]---> POP（东京）---[缓存命中]---> 响应
                                              ---[缓存未命中]---> 源站（弗吉尼亚）[仅一次]
```

### 5.2 Push CDN 与 Pull CDN 模型

```
+----------------------------------------------------------------------+
|                   Push CDN 与 Pull CDN                                |
+---------------------------+------------------------------------------+
| 特性                      | Push CDN          | Pull CDN             |
+---------------------------+-------------------+----------------------+
| 内容加载                  | 客户上传          | CDN 在未命中时拉取   |
| 未命中时的初始延迟        | 无（预加载）      | 首次请求较慢         |
| 存储使用                  | 所有已上传内容    | 仅热门内容           |
| 逐出控制                  | 完全控制          | CDN 决定             |
| 最适合                    | 静态、已知内容    | 动态、长尾内容       |
| 示例                      | 软件发布          | 新闻站点、博客       |
| 源站负载                  | 推送后为零        | 缓存未命中时         |
| 复杂度                    | 较高（CI/CD）     | 较低（自动）         |
+---------------------------+-------------------+----------------------+
```

**何时使用 Push CDN：**

- 软件分发（操作系统更新、游戏补丁）——内容提前已知
- 营销活动——确保在发布前预热内容
- 视频内容——你控制编码和上传管道

**何时使用 Pull CDN：**

- 拥有数百万 URL 的网站（新闻、电商）——推送所有内容不现实
- 频繁变化的动态内容
- 长尾内容——只有部分 URL 有流量

**混合方式**（大多数生产 CDN）：默认拉取，对关键/可预测的资源进行推送。

### 5.3 基于 DNS 的路由：GeoDNS、Anycast、基于延迟的路由

#### GeoDNS

```
DNS 解析流程：

客户端（东京）
    |
    | 1. 对 cdn.example.com 进行 DNS 查询
    v
递归解析器（ISP）
    |
    | 2. 查询权威 DNS
    v
权威 DNS (GeoDNS)
    |  - 检测客户端 IP 地理位置：日本
    |  - 查找日本最近的 POP：东京 POP
    |
    | 3. 返回 A 记录：203.0.113.10（东京 POP IP）
    v
客户端向 203.0.113.10 发送 HTTPS 请求
    |
    v
东京边缘 POP
```

GeoDNS 使用 GeoIP 数据库将客户端 IP 范围映射到 POP IP。TTL 通常为 60-300 秒，以允许快速故障转移。

#### Anycast 路由

```
Anycast：多个 POP 通过 BGP 广播相同的 IP 地址。
BGP 路由自动选择拓扑上最近的 POP。

                    [IP: 1.1.1.1]
                         |
          +--------------+--------------+
          |              |              |
    [POP: NY]       [POP: London]  [POP: Tokyo]
    BGP AS 1234     BGP AS 1234    BGP AS 1234
    Announces       Announces      Announces
    1.1.1.1/32      1.1.1.1/32     1.1.1.1/32

欧洲的客户端 -> 互联网路由 -> London POP（最短 BGP 路径）
美国的客户端 -> 互联网路由 -> NY POP
亚洲的客户端 -> 互联网路由 -> Tokyo POP

优势：无需 DNS 层路由，在网络层工作。
使用者：Cloudflare、Google (8.8.8.8)、Fastly
```

#### 基于延迟的路由

DNS 解析器测量到每个 POP 的实际 RTT，并返回该解析器延迟最低的 POP 的 IP。比纯 GeoIP 更准确，但需要主动探测基础设施。

### 5.4 缓存层级：L1 边缘 -> L2 区域 -> Origin Shield -> 源站

```
带缓存层级的请求流程：

客户端请求
     |
     v
+--------------------+
|  L1 边缘缓存       |  （SSD，~67 GB，热数据，本地 <5ms）
|  例如东京 POP      |
+--------------------+
     | 命中：立即返回
     | 未命中：检查父级
     v
+--------------------+
|  L2 区域缓存       |  （SSD/NVMe，~500 GB，温数据，每个区域一个）
|  例如亚太东北      |
+--------------------+
     | 命中：返回 + 填充 L1
     | 未命中：检查 Origin Shield
     v
+--------------------+
|  Origin Shield     |  （大型 SSD/HDD，~5 TB，合并所有 POP）
|  （单一位置）      |
+--------------------+
     | 命中：返回 + 填充 L2 + L1
     | 未命中：从源站拉取
     v
+--------------------+
|  源服务器          |  （客户基础设施）
+--------------------+
     | 返回内容
     | 填充 Shield -> L2 -> L1

各层级缓存命中率（示例）：
  L1 边缘：     总请求的 85%
  L2 区域：     总请求的 7%（L1 未命中后到达）
  Origin Shield：总请求的 3%（L2 未命中后到达）
  源站：        总请求的 5%
```

分层缓存的好处：

- L1 为热门内容提供亚毫秒级缓存查找
- L2 减少同一区域多个 L1 POP 的重复拉取
- Origin Shield 确保全球每个唯一缓存未命中只向源站发送一次请求

### 5.5 缓存键设计

缓存键决定什么算作一个"唯一"的可缓存对象。

```
默认缓存键：
  scheme + host + path + query_string
  例如 https://cdn.example.com/image.jpg?size=large&format=webp

缓存键组件：

+------------------+------------------------------------------+-------------------+
| 组件             | 是否包含在缓存键中？                     | 示例              |
+------------------+------------------------------------------+-------------------+
| URL（路径）      | 始终包含                                 | /assets/logo.png  |
| 查询参数         | 可配置（白名单/黑名单）                  | ?version=3        |
| Cookie           | 通常不包含（会严重分片缓存）             | session_id        |
| Accept-Encoding  | 通过 Vary 头包含                         | gzip, br          |
| Accept           | 用于内容协商时包含                       | image/webp        |
| User-Agent       | 不包含（变体太多，命中率差）             |                   |
| X-Country-Code   | 地理个性化内容时包含                     | US                |
| Authorization    | 公共 CDN 不包含；仅私有内容             |                   |
+------------------+------------------------------------------+-------------------+

Vary 头：
  源站响应包含：Vary: Accept-Encoding, Accept
  CDN 为这些头的每个组合存储单独的缓存条目。

缓存键规范化：
  - 按字母顺序排序查询参数（a=1&b=2 == b=2&a=1）
  - scheme 和 host 转为小写
  - 从缓存键中移除追踪参数（utm_source, fbclid），但不从 URL 中移除

POP 内的一致性哈希：
  POP 内的多台缓存服务器对缓存键使用一致性哈希
  来分配对象，避免未命中时的惊群效应。

  +--------+  +--------+  +--------+  +--------+
  | Cache0 |  | Cache1 |  | Cache2 |  | Cache3 |
  | hash   |  | hash   |  | hash   |  | hash   |
  | 0-90   |  | 91-180 |  | 181-270|  | 271-360|
  +--------+  +--------+  +--------+  +--------+

  hash("/assets/logo.png") = 142 -> Cache1 处理此对象
```

### 5.6 缓存失效策略

```
+----------------------+------------------+--------------------+-------------------+
| 策略                 | 传播时间         | 使用场景           | 复杂度            |
+----------------------+------------------+--------------------+-------------------+
| TTL 过期             | 自动             | 通用               | 低                |
| URL 清除             | < 5 秒           | 立即更新           | 中                |
| 基于标签的清除       | < 5 秒           | 批量失效           | 中                |
| 前缀清除             | < 5 秒           | 目录清除           | 中                |
| stale-while-revalidate| 立即提供        | 高流量资源         | 低                |
| stale-if-error       | 立即提供         | 错误恢复           | 低                |
| 版本化 URL           | 永远不需要       | 不可变资源         | 低（部署时）      |
+----------------------+------------------+--------------------+-------------------+
```

**TTL 过期：**

```
Cache-Control: public, max-age=86400
# 86400 秒后，CDN 在下次请求时重新从源站拉取
```

**stale-while-revalidate：**

```
Cache-Control: max-age=60, stale-while-revalidate=600
# 在最多 660 秒内提供过期内容
# 当内容在 60-660 秒之间时，在后台重新验证
# 重新验证不产生延迟惩罚

时间线：
  t=0    -> 缓存新鲜，从缓存提供
  t=60   -> 缓存过期，立即提供过期内容，触发后台拉取
  t=660  -> 缓存已过期，必须等待源站拉取
```

**基于标签的清除（最强大）：**

```
1. 内容在响应时通过 CDN-Cache-Tag 头打标签：
   CDN-Cache-Tag: product-123, category-shoes, homepage

2. 当 product-123 更新时，按标签清除：
   DELETE /v1/cdn/cache/tags  { "tags": ["product-123"] }

3. CDN 在所有 POP 中清除标记为 "product-123" 的所有对象
   - 可能影响：产品页面、相关轮播、分类页面等。
```

**清除传播机制：**

```
清除服务
     |
     | 将清除事件发布到消息代理
     v
+-------------+
|  Kafka Topic |   (purge-events)
+-------------+
     |
     | 扇出到所有 POP 消费者
     +----+----+----+----+----+
     v    v    v    v    v    v
  POP1 POP2 POP3 POP4 POP5 ...（300 个 POP）
  每个 POP 有一个消费者：
    1. 接收清除事件
    2. 将缓存对象标记为过期/已删除
    3. 向清除服务确认
```

### 5.7 Origin Shield：降低源站负载

```
没有 Origin Shield：
  300 个 POP 同时缓存未命中 -> 300 个请求到源站
  （流量高峰或清除后的惊群效应）

有 Origin Shield：
  300 个 POP 未命中 -> 全部 300 个路由到单个 Origin Shield POP
  Origin Shield 将 300 个并发请求合并为 1 个源站拉取
  （请求合并/请求折叠）

  +------+  +------+  +------+
  | POP1 |  | POP2 |  | POP3 |  （全部 L1 和 L2 未命中）
  +------+  +------+  +------+
      \          |        /
       \         |       /
        v        v      v
     +------------------------+
     |    Origin Shield       |
     |  （请求合并）          |
     |  3 个请求 -> 1 次拉取  |
     +------------------------+
              |
              | 单次拉取
              v
     +------------------+
     |   源服务器       |
     +------------------+

Origin Shield 放置：
  - 选择地理上靠近源站的 POP，以降低 Shield 到源站的延迟
  - 通常与源站在同一云区域（例如 AWS us-east-1 源站使用 us-east-1）

请求合并算法：
  1. 第一个 URL 请求到达 Shield -> 转发到源站，注册为"进行中"
  2. 同一 URL 的后续请求到达 -> 等待进行中的响应
  3. 源站响应 -> Shield 缓存它，返回给所有等待的请求
  4. 后续请求 -> 从 Shield 缓存提供
```

### 5.8 边缘 TLS 终结

```
边缘 TLS 握手：

客户端（东京）
    |
    | ClientHello (TLS 1.3)
    v
东京边缘 POP
    | - 拥有 cdn.example.com 的 TLS 证书
    | - 存储在边缘内存中（证书无需磁盘 I/O）
    |
    | ServerHello + Certificate + Finished (TLS 1.3 1-RTT)
    v
客户端（加密会话已建立）
    |
    | HTTP/2 GET /assets/logo.png
    v
东京边缘 POP（从缓存提供或拉取源站）
    |
    | 注意：源站连接使用独立 TLS 或内部网络
    | 边缘到 Origin Shield：使用 mTLS 进行身份验证
    v
加密响应返回给客户端

CDN 边缘的 TLS 功能：
  - TLS 1.3：将握手减少到 1-RTT（相比 TLS 1.2 的 2-RTT）
  - 0-RTT（TLS 1.3 early data）：回访用户 0-RTT 恢复
    * 权衡：重放攻击风险，通常仅用于 GET 请求
  - OCSP Stapling：边缘在握手中包含 OCSP 响应
    * 客户端无需单独向 CA 发起 OCSP 请求（节省 RTT）
  - 会话恢复：TLS 会话票据存储在边缘
  - 证书管理：
    * 通过 ACME 协议自动化（Let's Encrypt 或 DigiCert）
    * 客户子域名使用通配符证书
    * 证书通过控制平面分发到所有 POP
    * 到期前 30 天自动续期
  - SNI（服务器名称指示）：允许每个 IP 多个证书
```

### 5.9 HTTP/2 和 HTTP/3 (QUIC)

```
HTTP/1.1 的问题：
  - 队头阻塞：请求在慢速请求后面排队
  - 无多路复用：需要多个 TCP 连接
  - 每个请求开销高（冗长的头部）

HTTP/2 的解决方案：
  - 多路复用：单个 TCP 连接上的多个流
  - 头部压缩 (HPACK)
  - 服务器推送（在浏览器请求之前推送资源）
  问题：传输层的 TCP 队头阻塞仍然存在

HTTP/3 (QUIC) 的解决方案：
  - 基于 UDP 而非 TCP
  - 每流流量控制：丢包只阻塞受影响的流
  - 回访用户 0-RTT 建立连接
  - 连接迁移：客户端 IP 变化不会断开连接
    （对于在 WiFi <-> 蜂窝网络间切换的移动客户端很重要）

CDN 边缘的 HTTP/3：
+---------------------------+    QUIC/UDP    +------------------+
|    客户端（浏览器）       | <-----------> | 边缘 POP         |
|  支持 HTTP/3？ 是/否     |               | 终结 QUIC        |
|  HTTP/3 通过 Alt-Svc：    |               | 内部使用         |
|  h3="cdn.example.com:443" |               | HTTP/2 到源站    |
+---------------------------+               +------------------+

连接迁移示例（移动端）：
  客户端使用 4G 连接到 POP（连接 ID：abc123）
  客户端切换到 WiFi（IP 变化）
  HTTP/3：连接通过连接 ID abc123 保持
  HTTP/2：连接断开，需要新的 TCP 握手（200ms 惩罚）

0-RTT 连接：
  首次访问：1-RTT QUIC 握手（类似 TLS 1.3）
  回访：0-RTT 恢复，第一个数据包携带应用数据
  权衡：重放漏洞，限制为幂等请求
```

### 5.10 Edge Compute：Workers、Lambda@Edge、WebAssembly

```
传统 CDN：
  请求 -> 缓存检查 -> 缓存命中/未命中 -> 响应
  （边缘无自定义逻辑）

Edge Compute：
  请求 -> 边缘函数 -> 缓存检查 -> 响应
  （任意代码在边缘运行，< 2ms 开销）

Edge Compute 架构：

+------------------------------------------+
|           边缘 POP                        |
|                                          |
|  +----------+     +-----------------+   |
|  | 入站     |---->| 边缘函数        |   |
|  | 请求     |     | (Isolate / WASM)|   |
|  +----------+     +-----------------+   |
|                           |             |
|                   +-------+-------+     |
|                   |       |       |     |
|               提供    缓存    转发     |
|               自定义  查找    到源站   |
|               响应                     |
+------------------------------------------+

Cloudflare Workers：V8 Isolates（不是虚拟机，不是容器）
  - 冷启动：< 0ms（Isolates 共享 V8 堆，无进程 fork）
  - 内存：每个 Isolate 128 MB
  - CPU：每个请求 50ms CPU 时间
  - 语言：JavaScript、TypeScript、WASM

Lambda@Edge：CloudFront POP 上的 Node.js / Python Lambda 函数
  - 冷启动：100-300ms（Lambda 容器启动）
  - 触发器：viewer-request、origin-request、origin-response、viewer-response

边缘 WebAssembly：
  - 在 WASM 沙箱中运行编译的 Rust/C++/Go 代码
  - 计算密集型操作接近原生性能

常见 Edge Compute 用例：
  1. A/B 测试：   将 10% 流量路由到 B 变体，无需源站逻辑
  2. 边缘认证：   在命中源站前验证 JWT/会话
  3. URL 重写：   在边缘重写 /old-path -> /new-path
  4. 地域封锁：   阻止来自特定国家的请求
  5. 机器人检测： 质询可疑模式
  6. 图片调整：   通过 WASM 在边缘调整/优化图片大小
  7. API 聚合：   在边缘组合多个源站响应

边缘 KV 存储（Cloudflare KV、CloudFront Functions + DynamoDB）：
  - 全球复制的键值存储
  - 边缘函数用于读取配置、功能标志、速率限制
  - 最终一致性（写入在 ~60 秒内传播）
```

### 5.11 视频分发：HLS/DASH、自适应码率、分块传输

```
视频分发架构：

+-------------+    上传     +------------+    转码       +------------+
|  内容       | -----------> | 接入       | ------------> | 编码       |
|  创作者     |              | 服务       |               | 集群       |
+-------------+              +------------+               +------------+
                                                                |
                                          将分片存储到 S3/源站
                                                                |
                                                                v
+------------------------------------------------------------------+
|                          CDN                                      |
|                                                                  |
|  源站 (S3)：                                                     |
|    /video/abc/manifest.m3u8        （HLS 主播放列表）            |
|    /video/abc/720p/seg001.ts       （2 秒分片）                  |
|    /video/abc/720p/seg002.ts                                     |
|    /video/abc/1080p/seg001.ts                                    |
|    /video/abc/1080p/seg002.ts                                    |
|                                                                  |
|  边缘缓存：                                                     |
|    manifest.m3u8：TTL 5 秒（频繁更新）                           |
|    seg*.ts 文件：TTL 365 天（创建后不可变）                      |
+------------------------------------------------------------------+
                    |
              客户端（浏览器/应用）
              自适应码率播放器（HLS.js / Shaka Player）

自适应码率 (ABR) 算法：
  播放器持续监控网络带宽
  网络良好（10 Mbps）-> 请求 1080p 分片
  网络降级（2 Mbps）-> 切换到 720p 分片
  网络差（500 Kbps）-> 切换到 360p 分片

  播放器决策：estimated_bandwidth * 0.8 < chosen_bitrate

HLS 与 DASH：
  HLS：Apple 标准，.m3u8 播放列表，.ts 分片
  DASH：MPEG 标准，.mpd 清单，.mp4 分片 (CMAF)
  CDN 边缘支持两者，带格式协商

视频缓存策略：
  - 分片（不可变）：Cache-Control: public, max-age=31536000, immutable
  - 清单（直播）：Cache-Control: public, max-age=2, stale-while-revalidate=60
  - 对于直播流：使用短 TTL + stale-while-revalidate

大文件分块传输：
  CDN 使用 Range 请求和分块编码：
  1. 客户端请求 /video/seg001.ts，带 Range: bytes=0-1048575
  2. CDN 检查是否有缓存的分片
  3. 未命中时，CDN 使用 Range 请求从源站拉取
  4. CDN 可以在完整分片缓存前就开始向客户端流式传输
     （字节范围缓存 + 流式传输）
```

### 5.12 CDN 边缘的 DDoS 防护

```
DDoS 防护层次：

第 3/4 层（网络层）：
  - Anycast 吸收容量型攻击（每个 POP 吸收流量）
  - BGP 黑洞路由应对极端攻击（在 ISP 层空路由）
  - 按 IP 在数据包层进行速率限制（iptables/XDP/eBPF）

第 7 层（应用层）：
  - WAF（Web 应用防火墙）：OWASP 规则、自定义规则
  - 按 IP、ASN、国家、User Agent 进行速率限制
  - 质询页面（验证码、JS 质询）应对可疑流量
  - 机器人指纹识别：TLS 指纹、浏览器指纹

+----------------------------+
|  入站请求                  |
+----------------------------+
          |
          v
+----------------------------+
|  IP 信誉检查               |  阻止已知恶意 IP
+----------------------------+
          |
          v
+----------------------------+
|  速率限制器                |  每个 IP 滑动窗口 10,000 次请求/分钟
+----------------------------+
          |
          v
+----------------------------+
|  WAF 规则                  |  SQL 注入、XSS、RCE 模式
+----------------------------+
          |
          v
+----------------------------+
|  机器人检测                |  JS 质询、验证码、TLS 指纹
+----------------------------+
          |
          v
+----------------------------+
|  边缘缓存/源站            |  只有合法流量到达这里
+----------------------------+

Anycast DDoS 吸收：
  攻击产生 10 Tbps 流量
  流量通过 anycast 分布到 300 个 POP
  每个 POP 处理 10 Tbps / 300 = ~33 Gbps（在容量范围内）
  容量型攻击被吸收；没有单个 POP 被压垮

速率限制算法：
  - 令牌桶：允许突发，适合 API 速率限制
  - 滑动窗口：平滑的速率执行
  - 固定窗口：简单、成本低，但允许边界处突发
```

### 5.13 缓存命中率优化

```
目标：静态内容缓存命中率 > 95%

降低缓存命中率的因素：
  1. 查询字符串泛滥：/img.jpg?ts=1234567890（每个请求唯一）
  2. Cookie 键缓存：每个用户会话 = 唯一缓存条目
  3. 低 TTL：TTL 太短导致频繁回源
  4. 低热度：长尾内容频繁未命中
  5. 缓存逐出：LRU 逐出在内容再次被请求前移除内容

优化技术：

1. 查询参数规范化和剥离：
   - 识别追踪参数：utm_*、fbclid、gclid
   - 从缓存键中剥离（但转发到源站用于分析）
   - 按字母顺序排序剩余参数：b=2&a=1 -> a=1&b=2

2. 缓存预热（预填充）：
   - 在部署新内容前，CDN 主动拉取
   - 使用 sitemap.xml 发现需要预热的 URL
   - 对发布活动或营销活动特别重要

3. 预取：
   - 分析访问模式：如果请求了 /page/1，预取 /page/2
   - 边缘函数可以在缓存命中时触发异步预取

4. 长尾内容策略：
   - 长尾：80% 的 URL 获得 < 1% 的流量
   - 策略：不要尝试缓存所有长尾内容，聚焦前 20%
   - 使用更大的 L2/Shield 缓存以更少的回源处理长尾

5. 缓存键调优：
   - 将 Vary 头字段减少到最少必要
   - 在缓存键中使用 Accept-Encoding 但进行规范化（gzip 与 br -> 两个条目）

6. 监控和告警：
   - 缓存命中率低于 90% 时告警（可能是查询字符串攻击）
   - 按内容类型监控（图片应接近 99%，HTML 接近 80%）

按内容类型的预期命中率：
  静态图片（带哈希的不可变）：99%+
  CSS/JS（版本化）：          99%+
  HTML 页面：                 70-85%
  API 响应：                  20-60%
  个性化内容：                0%（不缓存）
```

### 5.14 多 CDN 策略

```
多 CDN 架构：

+---------------------------+
|   流量控制器              |
|   （基于 DNS 的调度）     |
+---------------------------+
     |         |        |
     v         v        v
+---------+ +--------+ +-------+
| CDN A   | | CDN B  | | CDN C |
|（主要） | |（备用  | |（低   |
|Cloudflare| |Fastly）| |成本） |
|         | |        | |AWS CF |
+---------+ +--------+ +-------+

流量调度决策：
  - 健康检查：如果 CDN A 错误率高 -> 切换到 CDN B
  - 成本：将低优先级流量路由到最便宜的 CDN
  - 地理：CDN A 用于美国，CDN B 用于欧洲，CDN C 用于亚太
  - 性能：真实用户监控 (RUM) 选择延迟最低的 CDN

基于 RUM 的调度：
  1. 客户端加载页面，向分析系统报告 CDN 延迟
  2. 分析系统按区域、ISP、CDN 聚合
  3. 流量控制器每分钟更新 DNS 权重
  4. 客户端被引导到其上下文中性能最佳的 CDN

故障转移流程：
  CDN A 健康检查失败（状态 > 5% 错误率）
  -> 流量控制器更新 DNS TTL=0（或使用 anycast 切换）
  -> CDN B 开始接收流量
  -> 向运维团队发送告警
  -> CDN A 恢复 -> 逐步切回流量（金丝雀：10% -> 50% -> 100%）

好处：
  - 冗余：CDN 中断不会导致服务下线
  - 成本：利用多个 CDN 定价模型
  - 覆盖：不同 CDN 可能在特定区域有更好的覆盖
  - 谈判：利用 CDN 供应商之间的竞争
```

### 5.15 实时分析：每 POP 指标、缓存命中率、带宽

```
分析管道：

边缘 POP（东京）
  |  每个请求生成一条日志事件：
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
  | 流式日志传输（边缘的 Kafka Producer）
  v
+------------------+
|  Kafka 集群      |  （区域 Kafka 集群，全球复制）
+------------------+
  |
  | 消费者：
  +---> 实时流处理器（Flink / Spark Streaming）
  |       - 计算每个 POP 的 1 分钟汇总
  |       - 检测异常（流量尖峰、错误率尖峰）
  |       - 写入时序数据库
  |
  +---> 原始日志存储（S3 / GCS）
  |       - 长期保留用于计费、调试
  |
  +---> 告警消费者
          - SLO 违规时发送 PagerDuty 告警

时序数据库 (ClickHouse)：
  - 针对时序数据分析查询优化
  - 列式存储：带宽、请求计数的快速聚合
  - TTL 策略：高分辨率数据（1 秒）保留 7 天，每小时数据保留 1 年

跟踪的关键指标：
  - 每秒请求数（总计、按 POP、按状态码）
  - 缓存命中率（按内容类型、按 POP）
  - 带宽（每个 POP 的入/出口）
  - 回源拉取率
  - TTFB（首字节时间）百分位
  - 错误率（4xx、5xx）
  - 清除传播时间
  - 边缘函数执行时间

仪表盘刷新：
  - 实时：1 秒粒度通过 WebSocket 流式传输
  - 运维：1 分钟聚合
  - 计费：每小时/每天汇总
```

---

## 6. 扩展策略

### POP 内的水平扩展

```
负载均衡器 (L4)
     |
     +------+------+------+
     |      |      |      |
  Server1 Server2 Server3 ...ServerN

服务器是无状态的（缓存通过一致性哈希共享）。
随着流量增长添加服务器；一致性哈希最小化缓存波动。
```

### 添加新 POP

```
添加新 POP 的流程：
  1. 在新数据中心配置物理服务器
  2. 安装 CDN 边缘软件
  3. 在控制平面注册 POP（配置、路由规则）
  4. 与本地 ISP 进行 BGP 对等（anycast 路由生效）
  5. 配置父 POP（L2 区域或 Origin Shield）
  6. POP 开始接收流量（预热期：L1 缓存填充）
  7. 监控缓存命中率、延迟、错误率

POP 放置策略：
  - 一级：主要大都市区（纽约、伦敦、东京、新加坡、法兰克福）
  - 二级：次要城市（亚特兰大、阿姆斯特丹、悉尼、孟买）
  - 三级：特定 ISP（在主要 ISP 网络内 = 用户端 POP）
  - 在高流量区域密集部署可将延迟降至 < 10ms
```

### 缓存存储扩展

```
SSD 分层：
  热数据：NVMe SSD（快速、昂贵，每节点 ~10 TB）
  温数据：SATA SSD（中等、更大，每节点 ~100 TB）
  冷数据：HDD（慢、便宜，每节点 ~1 PB）

缓存逐出：
  每个层级使用 LRU（最近最少使用）
  对象提升：HDD -> SSD（访问时）
  对象降级：SSD -> HDD（SSD 满时）
```

---

## 7. 成本模型

### 带宽定价

```
CDN 带宽成本（典型）：
  - CDN 到客户端的出口：$0.008/GB（批量定价，比云出口便宜约 80%）
  - 源站到 CDN 的出口：$0.09/GB（云提供商定价，例如 AWS S3）
  - CDN POP 之间：几乎免费（CDN 内部网络）

我们规模的成本计算：
  总出口：2,000 TB/天 = 2,000,000 GB/天
  CDN 成本：2,000,000 GB * $0.008 = $16,000/天 = $480,000/月

  不使用 CDN（源站出口）：
  总出口：2,000 TB/天，按 $0.09/GB = $180,000/天 = $5,400,000/月

  节省：$5,400,000 - $480,000 = $4,920,000/月（91% 节省）

  回源拉取出口（5% 的流量）：
  100 TB/天 * $0.09/GB = $9,000/天 = $270,000/月
```

### 请求定价

```
CDN 请求定价（典型）：
  HTTP 请求：$0.0075 / 10,000 次请求
  HTTPS 请求：$0.010 / 10,000 次请求

请求成本：
  每天 100 亿次请求 = 1,000,000 个 10,000 次批次
  成本：1,000,000 * $0.010 = $10,000/天 = $300,000/月

Edge Compute（Cloudflare Workers 定价）：
  每天前 100K 次请求：免费
  额外：$0.50 / 100 万次请求

预估每月 CDN 总成本：
  带宽：      $480,000
  请求：      $300,000
  Edge Compute：$50,000
  其他开销：  $50,000
  总计：      ~$880,000/月

与不使用 CDN 的源站服务相比：~$5,400,000/月
净节省：~$4,520,000/月（84% 节省）
```

---

## 8. 权衡分析

```
+------------------------------------------+-----------------------------+-----------------------------+
| 决策                                     | 选项 A                      | 选项 B                      |
+------------------------------------------+-----------------------------+-----------------------------+
| 缓存一致性 vs 可用性                    | 短 TTL（强一致性）          | 长 TTL + 清除 API           |
|                                          | + 频繁回源                  | + 清除失败时的过期风险      |
+------------------------------------------+-----------------------------+-----------------------------+
| Anycast vs GeoDNS 路由                   | Anycast（网络层）           | GeoDNS（DNS 层）            |
|                                          | + 自动，无 DNS TTL          | + 更多控制，更简单          |
|                                          | - 需要 BGP 对等             | - DNS TTL 限制故障转移      |
+------------------------------------------+-----------------------------+-----------------------------+
| Push vs Pull CDN                         | Push：预填充                | Pull：按需                  |
|                                          | + 无冷启动延迟              | + 更简单的部署              |
|                                          | - 需要 CI/CD 集成           | - 首次请求延迟              |
+------------------------------------------+-----------------------------+-----------------------------+
| Origin Shield：单区域 vs 多区域          | 单个 Origin Shield          | 多区域 Shield               |
|                                          | + 最大合并效果              | + 更低的 Shield 到源站 RTT  |
|                                          | - 单点故障                  | - 更高复杂度                |
+------------------------------------------+-----------------------------+-----------------------------+
| 缓存键：包含/排除查询参数               | 包含所有参数                | 仅白名单已知参数            |
|                                          | + 每个变体正确缓存          | + 更好的命中率              |
|                                          | - 命中率差（长尾）          | - 内容错误的风险            |
+------------------------------------------+-----------------------------+-----------------------------+
| TLS 终结：边缘 vs 透传                  | 边缘 TLS 终结              | SSL 透传到源站              |
|                                          | + CDN 可读取/缓存 HTTP     | + 端到端加密                |
|                                          | + 证书在 CDN 管理          | - CDN 无法缓存              |
+------------------------------------------+-----------------------------+-----------------------------+
| Edge Compute：V8 Isolates vs 容器       | V8 Isolates（冷启动：0ms） | 容器（冷启动：100ms+）      |
|                                          | + 无冷启动                  | + 完整运行时，任意语言      |
|                                          | - 仅 JS/WASM               | - 冷启动延迟                |
+------------------------------------------+-----------------------------+-----------------------------+
```

---

## 9. 常见面试追问

**问：如何处理缓存踩踏（惊群效应）？**

```
问题：10,000 个客户端同时请求同一 URL，全部缓存未命中，
     10,000 个请求同时命中源站。

解决方案：
1. 请求合并（加锁）：
   - 第一个请求获取该缓存键的锁
   - 后续请求等待锁
   - 源站只收到 1 个请求
   - 所有等待者收到缓存的响应

2. 概率性提前重验证：
   - 当缓存 TTL 在过期前 10% 范围内时，随机重新验证
   - 避免同步过期

3. TTL 抖动：
   - 不使用 TTL=3600，而是使用 TTL = 3600 + random(0, 600)
   - 将过期分散到时间窗口内

4. Origin Shield：
   - 所有 300 个 POP 在 Shield 合并，Shield 向源站发送单个请求
```

**问：如何实现 < 5 秒的实时清除传播？**

```
架构：
1. 清除 API 接收请求
2. 将清除事件写入 Kafka（低延迟：< 1ms）
3. 每个 POP 有专用的 Kafka 消费者
4. 消费者接收事件，标记对象为过期：< 100ms
5. 总计：1ms + 消费者延迟 + 网络 RTT

每个 POP 的 Kafka 消费者：
  - 每个 POP 专用消费者组
  - Topic 分区以实现并行
  - 至少一次交付（幂等清除操作）

备用方案：轮询
  如果 Kafka 消费者宕机，POP 每 30 秒轮询清除 API
  （最终一致性，但限制在 30 秒窗口内）
```

**问：如何处理 CDN 上的私有/认证内容？**

```
选项：
1. 签名 URL：
   - 源站生成带 HMAC 签名 + 过期时间的 URL
   - CDN 在边缘验证签名（边缘函数）
   - URL：/protected/video.mp4?expires=1709250000&sig=abc123
   - CDN 在签名 URL 缓存键下缓存内容
   - 每个用户单独缓存？不 -> 在未签名键下缓存，
     单独验证签名

2. 边缘认证：
   - 边缘函数验证 JWT/会话令牌
   - 令牌有效：提供缓存的（共享）内容
   - 令牌无效：返回 401

3. 基于 Authorization 的 Vary（不推荐）：
   - CDN 为每个 Authorization 头存储单独的缓存条目
   - 缓存命中率接近 0%（每个用户唯一）
   - 永远不要用于高流量内容
```

**问：CDN 如何与 Service Worker 交互？**

```
客户端缓存 vs CDN 缓存：
  Service Worker（客户端）：浏览器端缓存，离线支持
  CDN（网络）：共享缓存，所有用户受益

  两者同时存在时的请求流程：
  浏览器请求
    -> Service Worker 缓存（命中：返回，未命中：继续）
    -> CDN 边缘缓存（命中：返回，未命中：继续）
    -> 源站

  CDN 的 cache-control 必须与 Service Worker 策略兼容。
  对 CDN 缓存的资源使用 Vary: Accept-Encoding，但不使用 Vary: Cookie。
```

**问：如何处理缓存键冲突或缓存投毒？**

```
缓存投毒攻击：
  攻击者发送：GET /page HTTP/1.1
                  Host: cdn.example.com
                  X-Forwarded-Host: evil.com

  如果 CDN 将 X-Forwarded-Host 包含在缓存键和响应中：
  下一个用户的响应将包含 evil.com 的内容。

预防措施：
1. 在缓存前剥离危险头（X-Forwarded-Host、X-Original-URL）
2. 验证缓存键头在白名单中
3. 不要在缓存的响应体中反射请求头
4. 使用严格的缓存键定义（仅 URL + 白名单头）

Web 缓存欺骗：
  攻击者诱骗用户请求：/account?/style.css
  CDN 将其作为静态 CSS 文件缓存（基于 .css 扩展名）
  其他用户收到受害者的账户数据。

预防措施：
1. 检查响应的 Content-Type，而非 URL 扩展名
2. 只缓存具有可缓存 Content-Type 的响应（image/*、text/css 等）
3. 在存储前验证响应的 Cache-Control 允许缓存
```

**问：如何在 CDN 边缘实现地理限制？**

```
边缘函数（Cloudflare Workers 示例）：

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

async function handleRequest(request) {
  const country = request.cf.country  // Cloudflare 提供 GeoIP
  const blockedCountries = ['CN', 'RU', 'KP']  // 从 KV 存储获取

  if (blockedCountries.includes(country)) {
    return new Response('Content not available in your region', {
      status: 451,  // HTTP 451: Unavailable For Legal Reasons
      headers: { 'Content-Type': 'text/plain' }
    })
  }

  return fetch(request)  // 转发到缓存/源站
}
```

**问：如何在 CDN 中测量和优化首字节时间 (TTFB)？**

```
TTFB 组成：
  1. DNS 解析：         5-50ms（GeoDNS 查找）
  2. TCP 连接：         1-20ms（附近 POP）
  3. TLS 握手：         5-20ms（TLS 1.3 1-RTT）
  4. HTTP 请求：        1-5ms
  5. 缓存查找：        < 1ms（SSD）
  6. 响应传输：         取决于对象大小

优化：
  - Preconnect：提示浏览器预连接到 CDN 域名
    <link rel="preconnect" href="https://cdn.example.com">
  - HTTP/2 服务器推送：CDN 推送关键资源
  - TLS 0-RTT：为回访客户端消除 TLS 握手
  - Keep-alive：为多个请求复用 TCP 连接
  - HTTP/3：完全消除 TCP 握手，使用 UDP

目标 TTFB 分解：
  DNS：        20ms（首次请求后缓存）
  TCP+TLS：    15ms（会话恢复时：0ms）
  请求：       2ms
  缓存查找：   1ms
  总计：       ~38ms（远低于缓存命中的 50ms SLA）
```

**问：解释 CDN 如何处理 WebSocket 和 Server-Sent Events。**

```
标准 CDN 缓存不适用于 WebSocket（有状态、双向）。

CDN 中的 WebSocket：
  - CDN 充当透明 TCP 代理
  - 从 HTTP 升级到 WebSocket（101 Switching Protocols）
  - 维护到源站的长连接 TCP 连接
  - CDN 增加的价值：TLS 终结、DDoS 防护、负载均衡
  - 不进行缓存

Server-Sent Events (SSE)：
  - 从服务器到客户端的单向流式传输
  - Content-Type: text/event-stream
  - CDN 转发流但无法缓存（流式响应）
  - 部分 CDN 支持边缘 SSE：通过 KV/Pub-Sub 在边缘生成事件
    （例如 Cloudflare Durable Objects）

建议：
  - 实时数据：通过 CDN 作为代理使用 SSE 或 WebSocket
  - 边缘规模的 pub/sub：Cloudflare Durable Objects / Fastly Fanout
  - 缓存可缓存的（静态资源），流式传输必须流式传输的
```

---

## 10. 总结架构图

```html preview title="总结架构图"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>总结架构图</title>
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
    <h1>总结架构图</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 804" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="25-content-delivery-network-2-2-title 25-content-delivery-network-2-2-desc">
        <title id="25-content-delivery-network-2-2-title">总结架构图</title>
        <desc id="25-content-delivery-network-2-2-desc">10. 总结架构图：Architecture图，展示 Browser / Mobile / IoT, GeoDNS / Anycast DNS, L1 Edge PoP WAF/DDoS/Rate Limiter | TLS 1.3 + OCSP Stapling Edge Compute (V8 Isolates) | L1 Cache (NVMe SSD, ~67 GB), Control Plane Config | Purge </desc>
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
