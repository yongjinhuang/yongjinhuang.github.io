# 设计多租户 SaaS 平台

多租户 SaaS 平台从共享基础设施为多个客户组织（租户）提供服务，同时保证数据隔离、性能隔离和每租户定制化。像 Salesforce、Slack 和 Notion 这样的系统必须处理数千到数百万个租户，这些租户具有不同的使用模式、合规要求和配置需求——所有这些都运行在共享的计算、存储和网络资源上。

---

## 目录

1. [需求澄清](#1-需求澄清)
2. [API 设计](#2-api-设计)
3. [数据模型](#3-数据模型)
4. [高层架构](#4-高层架构)
5. [深入探讨：租户隔离策略](#5-深入探讨租户隔离策略)
6. [深入探讨：行级安全](#6-深入探讨行级安全)
7. [深入探讨：请求路由](#7-深入探讨请求路由)
8. [深入探讨：资源配额与限流](#8-深入探讨资源配额与限流)
9. [深入探讨：配置与定制化](#9-深入探讨配置与定制化)
10. [深入探讨：数据迁移与租户生命周期](#10-深入探讨数据迁移与租户生命周期)
11. [深入探讨：计费集成](#11-深入探讨计费集成)
12. [扩展策略](#12-扩展策略)
13. [部署架构](#13-部署架构)
14. [常见面试追问](#14-常见面试追问)
15. [总结](#15-总结)

---

## 1. 需求澄清

### 功能需求

| #    | 需求       | 详情                                                |
| ---- | ---------- | --------------------------------------------------- |
| FR1  | 租户入驻   | 自助注册，工作空间在数秒内完成配置                  |
| FR2  | 用户管理   | 邀请用户、角色（所有者/管理员/成员/访客）、SSO 集成 |
| FR3  | 数据隔离   | 租户 A 在任何情况下都不能看到或访问租户 B 的数据    |
| FR4  | 自定义配置 | 每租户品牌、功能开关、工作流定制                    |
| FR5  | 使用量跟踪 | 跟踪每租户的 API 调用、存储、席位用于计费           |
| FR6  | 多工作空间 | 一个用户可以属于多个租户工作空间                    |
| FR7  | 管理控制台 | 平台级管理，用于租户管理和健康监控                  |
| FR8  | API 访问   | 每租户 API 密钥，具有范围化权限                     |
| FR9  | 数据导出   | 租户可以导出所有数据（GDPR 数据可移植性）           |
| FR10 | 审计日志   | 跟踪每租户所有数据访问和修改                        |

### 非功能需求

| #     | 需求       | 目标                                     |
| ----- | ---------- | ---------------------------------------- |
| NFR1  | 数据隔离   | 租户之间零数据泄露                       |
| NFR2  | 性能隔离   | 一个租户的负载峰值不能降低其他租户的性能 |
| NFR3  | 可用性     | 99.99% 正常运行时间（< 52 分钟停机/年）  |
| NFR4  | 延迟       | p99 API 响应 < 200ms                     |
| NFR5  | 可扩展性   | 支持 100K+ 租户，10M+ 用户               |
| NFR6  | 合规性     | SOC 2、GDPR、HIPAA（企业版）             |
| NFR7  | 数据驻留   | 将数据存储在租户指定的区域               |
| NFR8  | 弹性       | 处理每租户 10 倍流量峰值                 |
| NFR9  | 租户删除   | 30 天内完成全部数据清除（GDPR）          |
| NFR10 | 向后兼容性 | API 版本管理，不影响现有租户             |

### 容量估算

```
租户数量                 : 100,000
每租户用户数（平均）      : 100（范围：1 - 500,000）
总用户数                 : 10,000,000
每日 API 请求数           : 50 亿（平均每用户每天 500 次请求）
峰值 QPS                 : ~115,000（工作时间为平均值的 2 倍）
每租户存储（平均）        : 5 GB（范围：10 MB - 50 TB）
总存储                   : ~500 TB
每日事件数               : 20 亿（使用量跟踪、审计）
```

---

## 2. API 设计

### 租户标识

每个 API 请求必须携带租户上下文。三种常见方式：

```
# 方式 A：子域名（推荐用于 Web 应用）
GET https://acme.app.example.com/api/v1/projects

# 方式 B：请求头（推荐用于 API 优先架构）
GET https://api.example.com/v1/projects
X-Tenant-ID: tenant_abc123

# 方式 C：JWT 声明（从认证令牌中提取）
GET https://api.example.com/v1/projects
Authorization: Bearer eyJ...  # 包含 tenant_id 声明
```

### 核心端点

```
# 租户管理（平台管理员）
POST   /platform/v1/tenants                  # 创建租户
GET    /platform/v1/tenants/:id              # 获取租户详情
PATCH  /platform/v1/tenants/:id              # 更新租户配置
DELETE /platform/v1/tenants/:id              # 安排租户删除
GET    /platform/v1/tenants/:id/usage        # 获取使用量指标

# 用户管理（租户范围内）
POST   /api/v1/users/invite                  # 邀请用户
GET    /api/v1/users                          # 列出租户内用户
PATCH  /api/v1/users/:id/role                # 修改角色
DELETE /api/v1/users/:id                      # 移除用户

# 应用资源（租户范围内）
POST   /api/v1/projects                      # 创建项目
GET    /api/v1/projects                      # 列出项目
GET    /api/v1/projects/:id                  # 获取项目
PUT    /api/v1/projects/:id                  # 更新项目
DELETE /api/v1/projects/:id                  # 删除项目

# 配置
GET    /api/v1/settings                      # 获取租户设置
PATCH  /api/v1/settings                      # 更新设置
GET    /api/v1/features                      # 获取已启用功能

# 数据导出（GDPR）
POST   /api/v1/exports                       # 请求数据导出
GET    /api/v1/exports/:id                   # 检查导出状态
GET    /api/v1/exports/:id/download          # 下载导出
```

---

## 3. 数据模型

### 策略 A：共享数据库，共享模式（行级隔离）

所有租户共享相同的表。每行都有一个 `tenant_id` 列。

```sql
-- 核心租户表
CREATE TABLE tenants (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(255) NOT NULL,
    slug            VARCHAR(63) UNIQUE NOT NULL,       -- 子域名
    plan            VARCHAR(50) NOT NULL DEFAULT 'free',
    status          VARCHAR(20) NOT NULL DEFAULT 'active',
    settings        JSONB NOT NULL DEFAULT '{}',
    data_region     VARCHAR(20) NOT NULL DEFAULT 'us-east-1',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 用户通过成员关系属于租户
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    name            VARCHAR(255) NOT NULL,
    avatar_url      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    user_id         UUID NOT NULL REFERENCES users(id),
    role            VARCHAR(20) NOT NULL DEFAULT 'member',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(tenant_id, user_id)
);

-- 每张表都带有 tenant_id 的应用数据
CREATE TABLE projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    created_by      UUID NOT NULL REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_tenant ON projects(tenant_id);

-- 使用量跟踪
CREATE TABLE usage_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL,
    event_type      VARCHAR(50) NOT NULL,
    quantity        BIGINT NOT NULL DEFAULT 1,
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now()
) PARTITION BY RANGE (recorded_at);

-- 审计日志
CREATE TABLE audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       UUID NOT NULL,
    user_id         UUID,
    action          VARCHAR(50) NOT NULL,
    resource_type   VARCHAR(50) NOT NULL,
    resource_id     UUID,
    details         JSONB,
    ip_address      INET,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
) PARTITION BY RANGE (created_at);
```

### 策略 B：共享数据库，独立 Schema

每个租户在同一数据库中获得自己的 PostgreSQL schema。

```sql
-- 为每个租户创建 schema
CREATE SCHEMA tenant_acme;

-- 表存在于租户特定的 schema 中
CREATE TABLE tenant_acme.projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    created_by      UUID NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 不需要 tenant_id 列——schema 提供隔离

-- 每个请求切换 schema
SET search_path TO tenant_acme, public;
SELECT * FROM projects;  -- 查询 tenant_acme.projects
```

### 策略 C：每租户独立数据库

每个租户获得专用的数据库实例。

```
tenant_acme_db  -->  PostgreSQL Instance 1 (us-east-1)
tenant_globex_db --> PostgreSQL Instance 2 (eu-west-1)
tenant_initech_db -> PostgreSQL Instance 3 (us-east-1)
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
    <h1>高层架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1340" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-multi-tenant-saas-0-0-title 38-multi-tenant-saas-0-0-desc">
        <title id="38-multi-tenant-saas-0-0-title">高层架构</title>
        <desc id="38-multi-tenant-saas-0-0-desc">4. 高层架构：Architecture图，展示 CLIENTS [Web App] | [Mobile App] | [API Clients] | [Admin Console], API GATEWAY / LOAD BALANCER TLS termination, Tenant ID (subdomain/header/JWT), Per-tenant rate limit, TENANT CONTEXT MIDDLEWARE</desc>
        <defs>
          <pattern id="38-multi-tenant-saas-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="38-multi-tenant-saas-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="38-multi-tenant-saas-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="38-multi-tenant-saas-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="38-multi-tenant-saas-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#38-multi-tenant-saas-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 482,132 V 149 Q 482,152 479,152 H 479 Q 476,152 476,155 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,280 V 292 Q 488,300 480,300 H 480 Q 472,300 472,308 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 437,428 V 440 Q 437,448 429,448 H 240 Q 232,448 232,456 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 492,428 V 456 Q 492,464 484,464 H 476 Q 468,464 468,472 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 547,428 V 472 Q 547,480 555,480 H 720 Q 728,480 728,488 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 236,608 V 620 Q 236,628 244,628 H 422 Q 430,628 430,636 V 704" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-multi-tenant-saas-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 480,608 V 644 H 485 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 732,608 V 652 Q 732,660 724,660 H 548 Q 540,660 540,668 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 425,788 V 800 Q 425,808 417,808 H 250 Q 242,808 242,816 V 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,788 V 816 Q 480,824 488,824 H 490 Q 498,824 498,832 V 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 535,788 V 832 Q 535,840 543,840 H 730 Q 738,840 738,848 V 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 246,948 V 964 Q 246,972 254,972 H 472 Q 480,972 480,980 V 1016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 436,1080 V 1092 Q 436,1100 428,1100 H 172 Q 164,1100 164,1108 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 465,1080 V 1108 Q 465,1116 457,1116 H 376 Q 368,1116 368,1124 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 495,1080 V 1124 Q 495,1132 503,1132 H 572 Q 580,1132 580,1140 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 524,1080 V 1140 Q 524,1148 532,1148 H 574 a 6,6 0 0,1 12,0 H 780 Q 788,1148 788,1156 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 236,608 V 620 Q 236,628 244,628 H 422 Q 430,628 430,636 V 704"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: CLIENTS">
          <rect class="dd-mask" x="376" y="48" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="48" width="212" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="384" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="400" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="482" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CLIENTS</text>
          <text class="dd-txt-muted" x="482" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Web App] | [Mobile App] | [API</text>
          <text class="dd-txt-muted" x="482" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Clients] | [Admin Console]</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API GATEWAY / LOAD BALANCER">
          <rect class="dd-mask" x="364" y="196" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="364" y="196" width="232" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="372" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="211" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API GATEWAY / LOAD BALANCER</text>
          <text class="dd-txt-muted" x="480" y="253" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TLS termination, Tenant ID</text>
          <text class="dd-txt-muted" x="480" y="266" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(subdomain/header/JWT), Per-tenant r…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: TENANT CONTEXT MIDDLEWARE">
          <rect class="dd-mask" x="364" y="344" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="344" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="350" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="386" y="359" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="480" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TENANT CONTEXT MIDDLEWARE</text>
          <text class="dd-txt-muted" x="480" y="401" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Extract tenant_id, Validate status</text>
          <text class="dd-txt-muted" x="480" y="414" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(active/suspended), Set DB connectio…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: AUTH SERVICE, APP SERVICES, CONFIG SERVICE">
          <rect class="dd-mask" x="132" y="524" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="132" y="524" width="200" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="140" y="530" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="156" y="539" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="232" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AUTH SERVICE</text>
          <text class="dd-txt-muted" x="232" y="581" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">JWT issuance, SSO/SAML, RBAC,</text>
          <text class="dd-txt-muted" x="232" y="594" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Session mgmt</text>
          <rect class="dd-mask" x="372" y="524" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="524" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="530" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="539" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">APP SERVICES</text>
          <text class="dd-txt-muted" x="480" y="581" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Business logic, CRUD ops, Domain</text>
          <text class="dd-txt-muted" x="480" y="594" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">logic, Webhooks</text>
          <rect class="dd-mask" x="628" y="524" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="524" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="636" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="650" y="539" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="728" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CONFIG SERVICE</text>
          <text class="dd-txt-muted" x="728" y="581" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Feature flags, Branding, Plan</text>
          <text class="dd-txt-muted" x="728" y="594" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">limits, Custom fields</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: DATA ACCESS LAYER">
          <rect class="dd-mask" x="364" y="704" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="704" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="710" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="719" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="743" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DATA ACCESS LAYER</text>
          <text class="dd-txt-muted" x="480" y="761" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tenant-aware query builder</text>
          <text class="dd-txt-muted" x="480" y="774" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(auto-inject tenant_id), Connection…</text>
          <text class="dd-wm-accent" x="588" y="782" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: PostgreSQL (tenant data), Redis (cache, sessions), Elasticsearch (searc">
          <rect class="dd-mask" x="136" y="884" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="136" y="884" width="212" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="144" y="890" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="158" y="899" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="242" y="927" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL (tenant data)</text>
          <rect class="dd-mask" x="388" y="884" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="884" width="204" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="396" y="890" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="414" y="899" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="490" y="927" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis (cache, sessions)</text>
          <rect class="dd-mask" x="632" y="884" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="632" y="884" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="640" y="890" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="658" y="899" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="730" y="922" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Elasticsearch (search,</text>
          <text class="dd-txt-ink" x="730" y="937" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">logs)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: EVENT BUS (Kafka)">
          <rect class="dd-mask" x="400" y="1016" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1016" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="1022" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="1031" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="1059" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EVENT BUS (Kafka)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Usage Metering, Audit Log Processor, Webhook Dispatcher">
          <rect class="dd-mask" x="88" y="1192" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="1192" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="1198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="1207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="1235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Usage Metering</text>
          <rect class="dd-mask" x="280" y="1192" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="280" y="1192" width="176" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="288" y="1198" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="306" y="1207" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="368" y="1235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Audit Log Processor</text>
          <rect class="dd-mask" x="496" y="1192" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="496" y="1192" width="168" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="504" y="1198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="518" y="1207" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="580" y="1235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Webhook Dispatcher</text>
          <rect class="dd-mask" x="704" y="1192" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="704" y="1192" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="712" y="1198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="726" y="1207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="788" y="1235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Analytics Pipeline</text>
        </g>
        <line class="dd-rule" x1="40" y1="1288" x2="920" y2="1288" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1304" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1316" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="1316" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="1324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="280" y="1316" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="390" y="1316" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="410" y="1324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="505" y="1316" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1324" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## 5. 深入探讨：租户隔离策略

### 对比矩阵

| 维度                | 共享 Schema（行级）    | 独立 Schema             | 独立数据库               |
| ------------------- | ---------------------- | ----------------------- | ------------------------ |
| **数据隔离**        | 逻辑隔离（WHERE 子句） | 逻辑隔离（schema 边界） | 物理隔离                 |
| **入驻速度**        | 即时（插入行）         | 秒级（CREATE SCHEMA）   | 分钟级（配置数据库）     |
| **最大租户数**      | 1M+                    | ~10,000（schema 限制）  | ~1,000（运维限制）       |
| **跨租户查询**      | 简单（平台管理员）     | 中等（跨 schema 查询）  | 困难（联邦查询）         |
| **迁移复杂度**      | 低（共享迁移）         | 中（每 schema 迁移）    | 高（每数据库迁移）       |
| **嘈杂邻居风险**    | 高（共享索引）         | 中（共享缓冲池）        | 低（专用资源）           |
| **合规性（HIPAA）** | 较难认证               | 中等                    | 最容易认证               |
| **每租户成本**      | 最低                   | 低-中                   | 最高                     |
| **备份/恢复**       | 全部或无               | 可按 schema             | 按租户轻松实现           |
| **数据驻留**        | 困难（同一数据库）     | 困难（同一数据库）      | 简单（每区域一个数据库） |

### 决策矩阵

```
                    免费/入门版       专业版            企业版
                    (< 100 用户)     (100-10K 用户)    (> 10K 用户)
                    ┌───────────┐    ┌──────────────┐  ┌────────────┐
隔离                │ 共享      │    │ 共享 Schema  │  │ 专用       │
策略                │ Schema    │    │ + RLS        │  │ 数据库     │
                    │ (行级     │    │              │  │            │
                    │  安全)    │    │              │  │            │
                    └───────────┘    └──────────────┘  └────────────┘

预期租户数           100,000          5,000              200
每租户收入           $0-50/月         $200-2000/月       $10K-100K/月
SLA                 99.9%            99.95%             99.99%
数据驻留             无               可选               必需
```

### 混合方案（推荐）

```python
def get_tenant_data_source(tenant: Tenant) -> DataSource:
    """Route tenant to appropriate data source based on plan."""
    if tenant.plan == 'enterprise' and tenant.dedicated_db:
        # Dedicated database for enterprise tenants
        return DedicatedDatabase(
            host=tenant.dedicated_db.host,
            database=tenant.dedicated_db.name
        )
    elif tenant.plan in ('professional', 'enterprise'):
        # Separate schema within shared database
        return SharedDatabase(
            pool=get_regional_pool(tenant.data_region),
            schema=f'tenant_{tenant.id}'
        )
    else:
        # Shared schema with row-level security
        return SharedDatabase(
            pool=get_regional_pool(tenant.data_region),
            schema='public',
            tenant_filter=tenant.id
        )
```

---

## 6. 深入探讨：行级安全

### PostgreSQL RLS 策略

```sql
-- Enable RLS on all tenant-scoped tables
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Policy: tenants can only see their own data
CREATE POLICY tenant_isolation ON projects
    USING (tenant_id = current_setting('app.current_tenant_id')::UUID);

-- Policy: allow inserts only for the current tenant
CREATE POLICY tenant_insert ON projects
    FOR INSERT
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id')::UUID);

-- Platform admin bypass (for admin console)
CREATE POLICY admin_bypass ON projects
    USING (current_setting('app.is_platform_admin', true)::BOOLEAN = true);
```

### 中间件模式（租户上下文传播）

```python
class TenantMiddleware:
    """Set tenant context on every request."""

    async def __call__(self, request, call_next):
        tenant_id = self._extract_tenant_id(request)

        if not tenant_id:
            return Response(status=401, body='Tenant not identified')

        tenant = await self.tenant_cache.get(tenant_id)
        if not tenant or tenant.status != 'active':
            return Response(status=403, body='Tenant inactive')

        # Set tenant context for the request lifecycle
        request.state.tenant = tenant

        # Set PostgreSQL session variable for RLS
        async with db.connection() as conn:
            await conn.execute(
                "SET app.current_tenant_id = %s", [str(tenant_id)]
            )
            request.state.db = conn
            response = await call_next(request)

        return response

    def _extract_tenant_id(self, request) -> str | None:
        # Priority: JWT claim > Header > Subdomain
        if token := request.headers.get('Authorization'):
            claims = decode_jwt(token)
            return claims.get('tenant_id')

        if tenant_id := request.headers.get('X-Tenant-ID'):
            return tenant_id

        host = request.headers.get('Host', '')
        subdomain = host.split('.')[0]
        return self.slug_to_id_cache.get(subdomain)
```

### 查询构建器（纵深防御）

```python
class TenantAwareRepository:
    """Even with RLS, always include tenant_id in queries."""

    def __init__(self, db, tenant_id: str):
        self.db = db
        self.tenant_id = tenant_id

    async def find_all(self, filters: dict = None) -> list:
        query = "SELECT * FROM projects WHERE tenant_id = $1"
        params = [self.tenant_id]

        if filters:
            for key, value in filters.items():
                query += f" AND {key} = ${len(params) + 1}"
                params.append(value)

        return await self.db.fetch(query, *params)

    async def create(self, data: dict) -> dict:
        # Always set tenant_id, never trust client input
        data['tenant_id'] = self.tenant_id
        # ... insert logic
```

---

## 7. 深入探讨：请求路由

### 租户标识流程

```html preview title="租户标识流程"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>租户标识流程</title>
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
    <h1>租户标识流程</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 932" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-multi-tenant-saas-1-1-title 38-multi-tenant-saas-1-1-desc">
        <title id="38-multi-tenant-saas-1-1-title">租户标识流程</title>
        <desc id="38-multi-tenant-saas-1-1-desc">租户标识流程：Architecture图，展示 Request arrives, Extract tenant identifier - Subdomain (acme.app.com) - JWT claim (tenant_id) - Header (X-Tenant-ID), Lookup tenant metadata (Redis cache TTL 5m -&gt; Fallback PostgreSQL), Validate -</desc>
        <defs>
          <pattern id="38-multi-tenant-saas-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="38-multi-tenant-saas-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="38-multi-tenant-saas-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="38-multi-tenant-saas-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="38-multi-tenant-saas-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#38-multi-tenant-saas-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 476,260 V 273 Q 476,280 483,280 H 483 Q 490,280 490,287 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 472,408 V 428 H 468 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 487,556 V 573 Q 487,576 490,576 H 491 Q 494,576 494,579 V 620" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-multi-tenant-saas-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 440,684 V 696 Q 440,704 432,704 H 268 Q 260,704 260,712 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 482,684 V 712 Q 482,720 490,720 H 494 Q 502,720 502,728 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 524,684 V 728 Q 524,736 532,736 H 714 Q 722,736 722,744 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-multi-tenant-saas-1-1-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 487,556 V 573 Q 487,576 490,576 H 491 Q 494,576 494,579 V 620"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Request arrives">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="430" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Request arrives</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Extract tenant identifier">
          <rect class="dd-mask" x="364" y="176" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="364" y="176" width="232" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="372" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="480" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Extract tenant identifier</text>
          <text class="dd-txt-muted" x="480" y="233" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Subdomain (acme.app.com) · - JWT</text>
          <text class="dd-txt-muted" x="480" y="246" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">claim (tenant_id) · - Header (X-Tena…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Lookup tenant metadata">
          <rect class="dd-mask" x="376" y="324" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="324" width="212" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="330" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="402" y="339" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="482" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lookup tenant metadata</text>
          <text class="dd-txt-muted" x="482" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis cache TTL 5m -&gt; Fallback</text>
          <text class="dd-txt-muted" x="482" y="394" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Validate">
          <rect class="dd-mask" x="364" y="472" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="472" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="478" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="487" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="511" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Validate</text>
          <text class="dd-txt-muted" x="480" y="529" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Status = active · - Plan limits · -</text>
          <text class="dd-txt-muted" x="480" y="542" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Region match</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Route to data source">
          <rect class="dd-mask" x="392" y="620" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="620" width="180" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="626" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="635" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="482" y="663" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Route to data source</text>
          <text class="dd-wm-accent" x="564" y="678" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Shared pool (free/starter), Schema-specific pool (professional), Dedica">
          <rect class="dd-mask" x="148" y="780" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="148" y="780" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="156" y="786" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="170" y="795" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="260" y="823" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared pool (free/starter)</text>
          <rect class="dd-mask" x="412" y="780" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="780" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="786" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="434" y="795" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="502" y="818" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Schema-specific pool</text>
          <text class="dd-txt-ink" x="502" y="833" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(professional)</text>
          <rect class="dd-mask" x="632" y="780" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="632" y="780" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="640" y="786" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="654" y="795" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="722" y="818" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dedicated connection</text>
          <text class="dd-txt-ink" x="722" y="833" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(enterprise)</text>
        </g>
        <line class="dd-rule" x1="40" y1="880" x2="920" y2="880" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="896" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="908" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="908" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="280" y="908" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="390" y="908" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="410" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="505" y="908" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 连接池管理

```python
class TenantConnectionManager:
    """Manage database connections per isolation strategy."""

    def __init__(self):
        # Shared pools per region
        self.shared_pools: dict[str, Pool] = {}
        # Dedicated pools per enterprise tenant
        self.dedicated_pools: dict[str, Pool] = {}
        # Pool limits
        self.max_shared_connections = 500
        self.max_dedicated_connections = 50

    async def get_connection(self, tenant: Tenant):
        if tenant.isolation == 'dedicated':
            pool = self.dedicated_pools.get(tenant.id)
            if not pool:
                pool = await create_pool(
                    dsn=tenant.database_url,
                    min_size=5,
                    max_size=self.max_dedicated_connections
                )
                self.dedicated_pools[tenant.id] = pool
            conn = await pool.acquire()
            return conn

        # Shared pool with schema routing
        region = tenant.data_region
        pool = self.shared_pools.get(region)
        conn = await pool.acquire()

        if tenant.isolation == 'schema':
            await conn.execute(
                f"SET search_path TO tenant_{tenant.id}, public"
            )
        else:
            await conn.execute(
                "SET app.current_tenant_id = %s", [str(tenant.id)]
            )

        return conn
```

---

## 8. 深入探讨：资源配额与限流

### 每租户限制

| 资源         | 免费版     | 专业版      | 企业版        |
| ------------ | ---------- | ----------- | ------------- |
| API 调用/月  | 10,000     | 1,000,000   | 无限          |
| 存储         | 1 GB       | 100 GB      | 自定义        |
| 用户数       | 5          | 500         | 无限          |
| 项目数       | 3          | 无限        | 无限          |
| Webhooks     | 1          | 10          | 100           |
| API 速率限制 | 10 请求/秒 | 100 请求/秒 | 1,000 请求/秒 |
| 导出大小     | 100 MB     | 10 GB       | 无限          |
| 数据保留     | 90 天      | 1 年        | 自定义        |

### 限流实现

```python
class TenantRateLimiter:
    """Sliding window rate limiter per tenant."""

    def __init__(self, redis: Redis):
        self.redis = redis

    async def check_rate_limit(
        self, tenant_id: str, plan_limits: dict
    ) -> tuple[bool, dict]:
        key = f"rate:{tenant_id}:{current_minute()}"
        limit = plan_limits['api_rate_per_second']

        pipe = self.redis.pipeline()
        pipe.incr(key)
        pipe.expire(key, 120)  # 2 min TTL
        count, _ = await pipe.execute()

        remaining = max(0, limit - count)
        allowed = count <= limit

        headers = {
            'X-RateLimit-Limit': str(limit),
            'X-RateLimit-Remaining': str(remaining),
            'X-RateLimit-Reset': str(next_minute_epoch()),
        }

        if not allowed:
            headers['Retry-After'] = str(seconds_until_reset())

        return allowed, headers
```

### 嘈杂邻居预防

```
+-------------------------------------------------------+
|              公平调度架构                               |
+-------------------------------------------------------+
|                                                        |
|  请求队列（每租户）                                     |
|  ┌──────────┐ ┌──────────┐ ┌──────────┐              |
|  │ 租户 A   │ │ 租户 B   │ │ 租户 C   │  ...          |
|  │ ████░░░░ │ │ ██░░░░░░ │ │ ██████░░ │              |
|  └────┬─────┘ └────┬─────┘ └────┬─────┘              |
|       │             │             │                    |
|       v             v             v                    |
|  +------------------------------------------+         |
|  │     加权公平队列 (WFQ)                    │         |
|  │     免费=1x  专业=5x  企业=20x            │         |
|  +------------------------------------------+         |
|       │                                               |
|       v                                               |
|  +------------------------------------------+         |
|  │     工作线程池（自动扩展）                  │         |
|  │     每租户并发限制                         │         |
|  +------------------------------------------+         |
|                                                        |
|  熔断器：如果租户 X 消耗 > 30% 共享资源                 |
|  超过 60 秒，则限流至套餐限制                           |
+-------------------------------------------------------+
```

---

## 9. 深入探讨：配置与定制化

### 每租户功能开关

```sql
CREATE TABLE tenant_features (
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    feature_key     VARCHAR(100) NOT NULL,
    enabled         BOOLEAN NOT NULL DEFAULT false,
    config          JSONB DEFAULT '{}',
    PRIMARY KEY (tenant_id, feature_key)
);

-- 基于套餐的默认值
CREATE TABLE plan_features (
    plan            VARCHAR(50) NOT NULL,
    feature_key     VARCHAR(100) NOT NULL,
    enabled         BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (plan, feature_key)
);
```

```python
class FeatureService:
    """Resolve features: tenant override > plan default > global default."""

    async def is_enabled(self, tenant: Tenant, feature: str) -> bool:
        # Check tenant-specific override
        override = await self.cache.get(
            f"feature:{tenant.id}:{feature}"
        )
        if override is not None:
            return override

        # Check plan defaults
        plan_default = await self.cache.get(
            f"plan_feature:{tenant.plan}:{feature}"
        )
        if plan_default is not None:
            return plan_default

        # Global default
        return False
```

### 自定义品牌

```sql
CREATE TABLE tenant_branding (
    tenant_id       UUID PRIMARY KEY REFERENCES tenants(id),
    logo_url        TEXT,
    favicon_url     TEXT,
    primary_color   VARCHAR(7),     -- #hex
    accent_color    VARCHAR(7),
    custom_domain   VARCHAR(255),
    email_from_name VARCHAR(100),
    email_from_addr VARCHAR(255),
    custom_css      TEXT,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 自定义字段（可扩展数据模型）

```sql
CREATE TABLE custom_field_definitions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    entity_type     VARCHAR(50) NOT NULL,    -- 'project', 'task', etc.
    field_name      VARCHAR(100) NOT NULL,
    field_type      VARCHAR(20) NOT NULL,    -- 'text', 'number', 'date', 'select'
    options         JSONB,                    -- for select: ["High","Medium","Low"]
    required        BOOLEAN DEFAULT false,
    position        INTEGER DEFAULT 0,
    UNIQUE(tenant_id, entity_type, field_name)
);

-- Store custom field values in JSONB on the entity
-- projects.custom_fields JSONB: {"priority": "High", "budget": 50000}

-- Or use a separate EAV table for complex querying
CREATE TABLE custom_field_values (
    entity_type     VARCHAR(50) NOT NULL,
    entity_id       UUID NOT NULL,
    tenant_id       UUID NOT NULL,
    field_id        UUID NOT NULL REFERENCES custom_field_definitions(id),
    value_text      TEXT,
    value_number    DOUBLE PRECISION,
    value_date      DATE,
    PRIMARY KEY (entity_id, field_id)
);

CREATE INDEX idx_cfv_tenant_field ON custom_field_values(tenant_id, field_id);
```

---

## 10. 深入探讨：数据迁移与租户生命周期

### 租户配置流程

```
注册请求
       |
       v
+------+---------+
| 创建租户      |  --> PostgreSQL: INSERT INTO tenants
| 记录          |
+------+---------+
       |
       v
+------+---------+
| 配置          |  --> 免费版：无需操作（共享 schema + RLS）
| 数据层        |  --> 专业版：CREATE SCHEMA tenant_xxx
|               |  --> 企业版：配置专用数据库
+------+---------+
       |
       v
+------+---------+
| 初始化默认    |  --> 默认设置、角色、模板
| 配置          |
+------+---------+
       |
       v
+------+---------+
| 创建管理员    |  --> 第一个用户获得"所有者"角色
| 用户          |
+------+---------+
       |
       v
+------+---------+
| 发送欢迎      |  --> 包含入门指南的邮件
| 通知          |
+------+---------+
       |
       v
  租户就绪（免费/专业版 < 5 秒，企业版 < 2 分钟）
```

### 租户删除（GDPR 合规）

```python
async def delete_tenant(tenant_id: str):
    """GDPR Article 17: Right to erasure."""

    tenant = await get_tenant(tenant_id)

    # Phase 1: Soft delete (immediate)
    await db.execute("""
        UPDATE tenants SET status = 'pending_deletion',
        deletion_scheduled_at = now() + INTERVAL '30 days'
        WHERE id = $1
    """, tenant_id)

    # Block all API access immediately
    await redis.set(f"tenant:blocked:{tenant_id}", "1")
    await invalidate_all_sessions(tenant_id)

    # Phase 2: Hard delete (after 30-day grace period)
    # Runs via scheduled job
    async def hard_delete():
        if tenant.isolation == 'dedicated':
            await drop_database(tenant.database_name)
        elif tenant.isolation == 'schema':
            await db.execute(f"DROP SCHEMA tenant_{tenant_id} CASCADE")
        else:
            # Shared schema: delete all rows
            for table in TENANT_TABLES:
                await db.execute(
                    f"DELETE FROM {table} WHERE tenant_id = $1",
                    tenant_id
                )

        # Delete from object storage
        await s3.delete_prefix(f"tenants/{tenant_id}/")

        # Delete from search index
        await elasticsearch.delete_by_query(
            index="*", body={"query": {"term": {"tenant_id": tenant_id}}}
        )

        # Delete from cache
        await redis.delete_pattern(f"*:{tenant_id}:*")

        # Final: remove tenant record
        await db.execute("DELETE FROM tenants WHERE id = $1", tenant_id)

        # Audit: log deletion completion
        await audit_log.record(
            action='tenant_deleted',
            tenant_id=tenant_id,
            details={'deletion_type': 'gdpr_erasure'}
        )
```

### 数据导入/导出

```python
class TenantDataExporter:
    """Export all tenant data as a portable archive."""

    async def export(self, tenant_id: str) -> str:
        export_id = str(uuid4())

        # Export structured data as JSON
        for table in TENANT_TABLES:
            rows = await db.fetch(
                f"SELECT * FROM {table} WHERE tenant_id = $1",
                tenant_id
            )
            await s3.put(
                f"exports/{export_id}/{table}.json",
                json.dumps(rows, default=str)
            )

        # Export files/attachments
        files = await s3.list_objects(f"tenants/{tenant_id}/")
        for file in files:
            await s3.copy(
                file.key,
                f"exports/{export_id}/files/{file.name}"
            )

        # Create downloadable archive
        archive_url = await create_signed_url(
            f"exports/{export_id}/", expires_in=86400
        )

        return archive_url
```

---

## 11. 深入探讨：计费集成

### 使用量计量管道

```
应用服务
    |
    | （发送事件）
    v
+----------+     +----------+     +---------------+
|  Kafka   | --> | Flink /  | --> | usage_daily   |
| （事件）  |     | Consumer |     | （已聚合）     |
+----------+     +----------+     +---------------+
                                         |
                                         v
                                  +---------------+
                                  | 计费          |
                                  | 服务          |
                                  | （月度        |
                                  |  账单）       |
                                  +---------------+
```

```sql
-- Daily aggregated usage
CREATE TABLE usage_daily (
    tenant_id       UUID NOT NULL,
    date            DATE NOT NULL,
    metric          VARCHAR(50) NOT NULL,  -- 'api_calls', 'storage_bytes', 'seats'
    value           BIGINT NOT NULL,
    PRIMARY KEY (tenant_id, date, metric)
);

-- Plan enforcement check
CREATE OR REPLACE FUNCTION check_plan_limit(
    p_tenant_id UUID,
    p_metric VARCHAR,
    p_increment BIGINT
) RETURNS BOOLEAN AS $$
DECLARE
    current_usage BIGINT;
    plan_limit BIGINT;
BEGIN
    SELECT value INTO current_usage
    FROM usage_daily
    WHERE tenant_id = p_tenant_id
      AND date = CURRENT_DATE
      AND metric = p_metric;

    SELECT limits->>p_metric INTO plan_limit
    FROM tenants t JOIN plans p ON t.plan = p.name
    WHERE t.id = p_tenant_id;

    RETURN COALESCE(current_usage, 0) + p_increment <= plan_limit;
END;
$$ LANGUAGE plpgsql;
```

### 超额处理

```python
class UsageEnforcer:
    """Enforce plan limits with soft and hard caps."""

    async def check_and_enforce(
        self, tenant: Tenant, metric: str, increment: int = 1
    ) -> EnforcementResult:
        usage = await self.get_current_usage(tenant.id, metric)
        limit = tenant.plan_limits[metric]

        ratio = (usage + increment) / limit

        if ratio <= 1.0:
            return EnforcementResult(allowed=True)
        elif ratio <= 1.1:  # 10% soft overage
            await self.notify_approaching_limit(tenant, metric, usage, limit)
            return EnforcementResult(allowed=True, warning=True)
        elif tenant.plan_allows_overage:
            # Bill overage at the end of the cycle
            await self.record_overage(tenant.id, metric, increment)
            return EnforcementResult(allowed=True, overage=True)
        else:
            # Hard limit reached
            return EnforcementResult(
                allowed=False,
                error=f'Plan limit exceeded: {metric} ({usage}/{limit})'
            )
```

---

## 12. 扩展策略

### 数据库扩展

| 层级       | 策略                    | 详情                             |
| ---------- | ----------------------- | -------------------------------- |
| **免费版** | 共享表，共享池          | RLS，所有免费租户共享 500 个连接 |
| **专业版** | 共享数据库，独立 schema | 专用 schema，每区域共享连接池    |
| **企业版** | 每租户专用数据库        | 完全隔离，专用连接池，自定义区域 |

### 连接池（PgBouncer）

```
100K 免费租户 ─────┐
                    │    PgBouncer（事务模式）
5K 专业租户 ────────┼──> 最大 500 连接 ──> PostgreSQL 主库
                    │                      PostgreSQL 副本 x3
200 企业租户 ───────┘    （每区域）
```

### 缓存策略

```
第 1 层：应用缓存（进程内，100ms TTL）
  └─ 租户配置、功能开关、套餐限制

第 2 层：Redis（分布式，5 分钟 TTL）
  ├─ 租户元数据：tenant:{id} -> {plan, status, config}
  ├─ 用户会话：session:{token} -> {user_id, tenant_id, role}
  ├─ 速率计数器：rate:{tenant_id}:{minute} -> count
  └─ 功能开关：feature:{tenant_id}:{key} -> enabled

第 3 层：读副本（每区域）
  └─ 应用数据读取、搜索查询、分析

第 4 层：CDN（静态资源）
  └─ 租户 Logo、自定义 CSS、文件附件
```

### 热点租户处理

```python
class HotTenantDetector:
    """Detect and mitigate tenants causing disproportionate load."""

    async def monitor(self):
        while True:
            # Check per-tenant resource consumption
            for tenant_id, metrics in await self.get_tenant_metrics():
                cpu_share = metrics.cpu_percent
                db_share = metrics.db_query_percent
                cache_hit_rate = metrics.cache_hit_rate

                if cpu_share > 20 or db_share > 15:
                    await self.escalate(tenant_id, metrics)

    async def escalate(self, tenant_id: str, metrics):
        tenant = await self.get_tenant(tenant_id)

        if tenant.plan == 'free':
            # Throttle aggressively
            await self.apply_throttle(tenant_id, rate=5)
        elif tenant.plan == 'professional':
            # Suggest upgrade, mild throttle
            await self.notify_upgrade(tenant_id)
            await self.apply_throttle(tenant_id, rate=50)
        else:
            # Enterprise: scale dedicated resources
            await self.auto_scale_tenant(tenant_id)
```

---

## 13. 部署架构

```html preview title="部署架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>部署架构</title>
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
      max-width: 1084px;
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
    svg { display: block; width: 100%; min-width: 1084px; }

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
    <h1>部署架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1084 636" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-multi-tenant-saas-2-2-title 38-multi-tenant-saas-2-2-desc">
        <title id="38-multi-tenant-saas-2-2-title">部署架构</title>
        <desc id="38-multi-tenant-saas-2-2-desc">13. 部署架构：Architecture图，展示 Kubernetes Cluster: API GW (Nginx) | App Pods (x20) | Auth Pods (x5) | Config Pods (x3) Worker Pods (x10) | Billing Pods (x3) | Export Pods (x3), Data Layer: PostgreSQL (Primary + 3 Replicas) | </desc>
        <defs>
          <pattern id="38-multi-tenant-saas-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="38-multi-tenant-saas-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="38-multi-tenant-saas-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="38-multi-tenant-saas-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="38-multi-tenant-saas-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#38-multi-tenant-saas-2-2-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="408" y="252" width="264" height="316" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="420" y="256" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="486" y="265" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: US-EAST-1 (PR…</text>
        <rect class="dd-zone" x="72" y="48" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: EU-WEST-1 (DA…</text>
        <rect class="dd-zone" x="356" y="64" width="656" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="368" y="68" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="434" y="77" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">ENTERPRISE TENANTS (D…</text>
        <path class="dd-line-accent" d="M 542,364 V 397 Q 542,400 539,400 H 539 Q 536,400 536,403 V 468" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-multi-tenant-saas-2-2-arrow-accent)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 542,364 V 397 Q 542,400 539,400 H 539 Q 536,400 536,403 V 468"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Same topology for EU tenants (GDPR data residency), Tenant A, Tenant B">
          <rect class="dd-mask" x="88" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="76" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="204" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Same topology for EU tenants</text>
          <text class="dd-txt-ink" x="204" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(GDPR data residency)</text>
          <text class="dd-txt-muted" x="204" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cross-region replication for</text>
          <text class="dd-txt-muted" x="204" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">platform-level data only</text>
          <rect class="dd-mask" x="372" y="92" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="92" width="172" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="107" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="458" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tenant A</text>
          <text class="dd-txt-muted" x="458" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dedicated DB (us-east-1)</text>
          <rect class="dd-mask" x="596" y="92" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="596" y="92" width="172" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="604" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="618" y="107" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="682" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tenant B</text>
          <text class="dd-txt-muted" x="682" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dedicated DB (eu-west-1)</text>
          <rect class="dd-mask" x="820" y="92" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="820" y="92" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="828" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="842" y="107" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="908" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tenant C</text>
          <text class="dd-txt-muted" x="908" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dedicated DB (ap-south-1)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Kubernetes Cluster:">
          <rect class="dd-mask" x="428" y="280" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="428" y="280" width="228" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="436" y="286" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="452" y="295" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="542" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kubernetes Cluster:</text>
          <text class="dd-txt-muted" x="542" y="337" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">API GW (Nginx) | App Pods (x20) |</text>
          <text class="dd-txt-muted" x="542" y="350" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Auth Pods (x5) | Config Pods (x3)…</text>
          <text class="dd-wm-accent" x="648" y="358" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Data Layer:">
          <rect class="dd-mask" x="424" y="468" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="424" y="468" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="432" y="474" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="450" y="483" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="540" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Layer:</text>
          <text class="dd-txt-muted" x="540" y="525" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL (Primary + 3 Replicas) |</text>
          <text class="dd-txt-muted" x="540" y="538" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis (6 nodes) | Elasticsearch (3 n…</text>
        </g>
        <line class="dd-rule" x1="40" y1="584" x2="1044" y2="584" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="600" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="612" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="620" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="612" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="620" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## 14. 常见面试追问

**问：如何防止租户之间的数据泄露？**

通过 4 层纵深防御：

1. **API 网关**：在每个请求上提取并验证租户上下文
2. **中间件**：设置 PostgreSQL 会话变量（`app.current_tenant_id`）
3. **行级安全（RLS）**：数据库自动强制执行 tenant_id 过滤
4. **查询构建器**：应用代码始终包含 `WHERE tenant_id = ?` 作为安全网
   此外，运行自动化渗透测试，尝试跨租户数据访问。

---

**问：如何处理消耗过多资源的"嘈杂邻居"租户？**

1. **检测**：通过带标签的指标监控每租户的 CPU、数据库查询、缓存使用
2. **短期**：应用每租户的限流和连接限制
3. **中期**：将租户迁移到专用分片或 schema
4. **长期**：提供升级到专用基础设施（企业版套餐）
5. **预防**：加权公平队列确保没有单个租户获得超出其份额的资源

---

**问：如何在 100K 租户间运行数据库迁移？**

对于共享 schema（行级）：标准迁移一次性应用于所有租户。
对于独立 schema：使用迁移编排器遍历各 schema：

```python
for schema in get_all_tenant_schemas():
    await run_migration(schema, migration_file)
    # Rate limit: 10 schemas/second to avoid overloading DB
```

对于专用数据库：使用金丝雀发布的滚动部署——先迁移 1% 的数据库，验证，然后继续。

---

**问：如何支持数据驻留要求？**

1. 根据 `data_region` 字段将租户路由到特定区域的数据库集群
2. 将文件存储在特定区域的 S3 存储桶中
3. 确保 Kafka 主题和 Elasticsearch 索引是区域范围的
4. 平台元数据（租户目录）全球复制，但租户数据保留在区域内
5. 使用 GeoDNS 或全局负载均衡器将 API 请求路由到最近的区域集群

---

**问：如何在不分叉代码库的情况下处理租户特定定制？**

1. **功能开关**：无需代码更改即可按租户启用/禁用功能
2. **配置**：将租户偏好存储在 JSONB 中（`settings` 列）
3. **自定义字段**：EAV 或 JSONB 模式用于实体上的用户自定义字段
4. **Webhooks**：允许租户用自己的系统响应事件
5. **插件系统**：定义扩展点，租户可以注入自定义逻辑（例如，以基于 JSON 的 DSL 存储的自定义验证规则）
   永远不要分叉代码库——所有租户运行相同版本。

---

**问：如何为企业租户实现 SSO？**

1. 每个企业租户配置其身份提供商（IdP）——Okta、Azure AD 等
2. 在 `tenant_sso_configs` 表中存储每租户的 SAML/OIDC 元数据
3. 登录流程：用户输入邮箱 -> 从邮箱域名检测租户 -> 重定向到租户的 IdP -> 验证 SAML 断言 -> 创建/更新本地用户 -> 签发会话
4. 支持 SP 发起和 IdP 发起的 SSO 流程
5. 允许降级到基于密码的认证作为紧急备用方案

---

**问：当租户订阅过期时会发生什么？**

1. **宽限期**（7 天）：完全访问，通过催款重试付款
2. **受限模式**（30 天）：只读访问，不能创建新数据
3. **已暂停**（60 天）：所有访问被阻止，数据保留
4. **计划删除**（90 天）：通知租户，然后清除所有数据
   在每个阶段发送逐步升级的通知。付款后允许立即重新激活。

---

**问：如何为多租户扩展搜索（Elasticsearch）？**

两种策略：

1. **每租户独立索引**（企业版）：完全隔离，易于删除，但限制在约 1000 个租户
2. **使用路由的共享索引**（免费/专业版）：使用 `_routing=tenant_id` 实现查询隔离和分片本地性。在每个查询中对 `tenant_id` 应用 `term` 过滤。设置 `index.routing.allocation.total_shards_per_node` 以防止热点。

对企业租户使用带有租户特定设置（分析器、字段限制）的索引模板。

---

## 15. 总结

### 关键架构决策

| 决策               | 选择                       | 替代方案       | 理由                                |
| ------------------ | -------------------------- | -------------- | ----------------------------------- |
| 隔离策略           | 混合（3 层）               | 单一策略       | 平衡小租户的成本和大租户的隔离      |
| 租户标识           | JWT 声明 + 子域名          | 仅 API 密钥    | 同时支持 Web 应用和 API 客户端      |
| 数据隔离（免费版） | 行级安全（RLS）            | 应用级过滤     | 数据库强制执行，防止开发者失误      |
| 数据隔离（企业版） | 专用数据库                 | 带加密的共享   | 最强隔离，最易合规认证              |
| 元数据缓存         | Redis，5 分钟 TTL          | 仅进程内缓存   | 跨 Pod 共享，一致性好，快速失效     |
| 连接池             | PgBouncer（事务模式）      | 应用级连接池   | 以有限的数据库连接处理 100K+ 租户   |
| 使用量计量         | Kafka + Flink 聚合         | 同步计数       | 解耦，处理突发流量，精确一次处理    |
| 自定义字段         | 实体上的 JSONB + EAV 表    | 每租户动态 DDL | 运行时无 DDL，灵活查询，schema 安全 |
| 功能开关           | 每租户覆盖 > 套餐默认      | 仅全局开关     | 允许渐进式发布和租户特定启用        |
| 搜索               | 带路由的共享 Elasticsearch | 每租户独立索引 | 扩展到 100K 租户而不会索引爆炸      |
| 计费               | 事件溯源的使用量计量       | 同步配额检查   | 准确、可审计、无事件丢失            |
| 多区域             | 每租户区域路由             | 单区域         | GDPR 数据驻留合规                   |

### 权衡取舍

| 权衡                  | 方案 A                   | 方案 B                    | 我们的选择                            |
| --------------------- | ------------------------ | ------------------------- | ------------------------------------- |
| 隔离 vs. 成本         | 专用数据库（安全，昂贵） | 共享表（便宜，风险更高）  | 混合：基于层级                        |
| 入驻速度 vs. 隔离     | 即时（共享）             | 分钟级（配置）            | 免费版快速，企业版配置                |
| 定制化 vs. 复杂度     | 一切可配置               | 固定默认值                | 常见需求用配置，边缘场景用 Webhooks   |
| 一致性 vs. 性能       | 每次写入强一致性         | 最终一致性 + 缓存         | 写入强一致性，读取缓存 5 分钟 TTL     |
| 迁移简单性 vs. 灵活性 | 单 schema（一次迁移）    | 每租户 schema（N 次迁移） | 大多数共享，仅在需要时使用独立 schema |
