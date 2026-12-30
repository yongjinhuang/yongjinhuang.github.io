# Design a Multi-Tenant SaaS Platform

A multi-tenant SaaS platform serves multiple customer organizations (tenants) from a shared infrastructure while guaranteeing data isolation, performance isolation, and per-tenant customization. Systems like Salesforce, Slack, and Notion must handle thousands to millions of tenants with varying usage patterns, compliance requirements, and configuration needs -- all on shared compute, storage, and networking resources.

---

## Table of Contents

1. [Requirements Clarification](#1-requirements-clarification)
2. [API Design](#2-api-design)
3. [Data Model](#3-data-model)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Deep Dive: Tenant Isolation Strategies](#5-deep-dive-tenant-isolation-strategies)
6. [Deep Dive: Row-Level Security](#6-deep-dive-row-level-security)
7. [Deep Dive: Request Routing](#7-deep-dive-request-routing)
8. [Deep Dive: Resource Quotas & Rate Limiting](#8-deep-dive-resource-quotas--rate-limiting)
9. [Deep Dive: Configuration & Customization](#9-deep-dive-configuration--customization)
10. [Deep Dive: Data Migration & Tenant Lifecycle](#10-deep-dive-data-migration--tenant-lifecycle)
11. [Deep Dive: Billing Integration](#11-deep-dive-billing-integration)
12. [Scaling Strategy](#12-scaling-strategy)
13. [Deployment Architecture](#13-deployment-architecture)
14. [Common Interview Follow-ups](#14-common-interview-follow-ups)
15. [Summary](#15-summary)

---

## 1. Requirements Clarification

### Functional Requirements

| #    | Requirement          | Details                                                              |
| ---- | -------------------- | -------------------------------------------------------------------- |
| FR1  | Tenant onboarding    | Self-service signup, workspace provisioning within seconds           |
| FR2  | User management      | Invite users, roles (owner/admin/member/guest), SSO integration      |
| FR3  | Data isolation       | Tenant A cannot see or access Tenant B's data under any circumstance |
| FR4  | Custom configuration | Per-tenant branding, feature flags, workflow customization           |
| FR5  | Usage tracking       | Track API calls, storage, seats per tenant for billing               |
| FR6  | Multi-workspace      | A user can belong to multiple tenant workspaces                      |
| FR7  | Admin console        | Platform-level admin for tenant management, health monitoring        |
| FR8  | API access           | Per-tenant API keys with scoped permissions                          |
| FR9  | Data export          | Tenants can export all their data (GDPR portability)                 |
| FR10 | Audit logging        | Track all data access and modifications per tenant                   |

### Non-Functional Requirements

| #     | Requirement            | Target                                           |
| ----- | ---------------------- | ------------------------------------------------ |
| NFR1  | Data isolation         | Zero data leakage between tenants                |
| NFR2  | Performance isolation  | One tenant's load spike must not degrade others  |
| NFR3  | Availability           | 99.99% uptime (< 52 min downtime/year)           |
| NFR4  | Latency                | p99 API response < 200ms                         |
| NFR5  | Scalability            | Support 100K+ tenants, 10M+ users                |
| NFR6  | Compliance             | SOC 2, GDPR, HIPAA (for enterprise tier)         |
| NFR7  | Data residency         | Store data in tenant-specified region            |
| NFR8  | Elasticity             | Handle 10x traffic spikes per tenant             |
| NFR9  | Tenant deletion        | Full data purge within 30 days (GDPR)            |
| NFR10 | Backward compatibility | API versioning without breaking existing tenants |

### Capacity Estimation

```
Tenants                  : 100,000
Users per tenant (avg)   : 100 (range: 1 - 500,000)
Total users              : 10,000,000
API requests/day         : 5 billion (avg 500 req/user/day)
Peak QPS                 : ~115,000 (2x avg during business hours)
Storage per tenant (avg) : 5 GB (range: 10 MB - 50 TB)
Total storage            : ~500 TB
Events per day           : 2 billion (usage tracking, audit)
```

---

## 2. API Design

### Tenant Identification

Every API request must carry tenant context. Three common approaches:

```
# Option A: Subdomain (recommended for web apps)
GET https://acme.app.example.com/api/v1/projects

# Option B: Header (recommended for API-first)
GET https://api.example.com/v1/projects
X-Tenant-ID: tenant_abc123

# Option C: JWT claim (extracted from auth token)
GET https://api.example.com/v1/projects
Authorization: Bearer eyJ...  # contains tenant_id claim
```

### Core Endpoints

```
# Tenant Management (Platform Admin)
POST   /platform/v1/tenants                  # Create tenant
GET    /platform/v1/tenants/:id              # Get tenant details
PATCH  /platform/v1/tenants/:id              # Update tenant config
DELETE /platform/v1/tenants/:id              # Schedule tenant deletion
GET    /platform/v1/tenants/:id/usage        # Get usage metrics

# User Management (Tenant Scoped)
POST   /api/v1/users/invite                  # Invite user
GET    /api/v1/users                          # List users in tenant
PATCH  /api/v1/users/:id/role                # Change role
DELETE /api/v1/users/:id                      # Remove user

# Application Resources (Tenant Scoped)
POST   /api/v1/projects                      # Create project
GET    /api/v1/projects                      # List projects
GET    /api/v1/projects/:id                  # Get project
PUT    /api/v1/projects/:id                  # Update project
DELETE /api/v1/projects/:id                  # Delete project

# Configuration
GET    /api/v1/settings                      # Get tenant settings
PATCH  /api/v1/settings                      # Update settings
GET    /api/v1/features                      # Get enabled features

# Data Export (GDPR)
POST   /api/v1/exports                       # Request data export
GET    /api/v1/exports/:id                   # Check export status
GET    /api/v1/exports/:id/download          # Download export
```

---

## 3. Data Model

### Strategy A: Shared Database, Shared Schema (Row-Level Isolation)

All tenants share the same tables. Every row has a `tenant_id` column.

```sql
-- Core tenant table
CREATE TABLE tenants (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(255) NOT NULL,
    slug            VARCHAR(63) UNIQUE NOT NULL,       -- subdomain
    plan            VARCHAR(50) NOT NULL DEFAULT 'free',
    status          VARCHAR(20) NOT NULL DEFAULT 'active',
    settings        JSONB NOT NULL DEFAULT '{}',
    data_region     VARCHAR(20) NOT NULL DEFAULT 'us-east-1',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Users belong to tenants via memberships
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

-- Application data with tenant_id on every table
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

-- Usage tracking
CREATE TABLE usage_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL,
    event_type      VARCHAR(50) NOT NULL,
    quantity        BIGINT NOT NULL DEFAULT 1,
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now()
) PARTITION BY RANGE (recorded_at);

-- Audit log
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

### Strategy B: Shared Database, Separate Schema

Each tenant gets its own PostgreSQL schema within the same database.

```sql
-- Create schema per tenant
CREATE SCHEMA tenant_acme;

-- Tables live in tenant-specific schema
CREATE TABLE tenant_acme.projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    created_by      UUID NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- No tenant_id column needed -- schema provides isolation

-- Switch schema per transaction (safe with PgBouncer transaction pooling)
BEGIN;
SET LOCAL search_path TO tenant_acme, public;
SELECT * FROM projects;  -- queries tenant_acme.projects
COMMIT;
```

### Strategy C: Separate Database Per Tenant

Each tenant gets a dedicated database instance.

```
tenant_acme_db  -->  PostgreSQL Instance 1 (us-east-1)
tenant_globex_db --> PostgreSQL Instance 2 (eu-west-1)
tenant_initech_db -> PostgreSQL Instance 3 (us-east-1)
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
      <svg viewBox="0 0 960 1340" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-multi-tenant-saas-0-0-title 38-multi-tenant-saas-0-0-desc">
        <title id="38-multi-tenant-saas-0-0-title">High-Level Architecture</title>
        <desc id="38-multi-tenant-saas-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across CLIENTS [Web App] | [Mobile App] | [API Clients] | [Admin Console], API GATEWAY / LOAD BALANCER TLS termination, Tenant ID (subdomain/</desc>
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

## 5. Deep Dive: Tenant Isolation Strategies

### Comparison Matrix

| Dimension                | Shared Schema (Row-Level) | Separate Schema                 | Separate Database          |
| ------------------------ | ------------------------- | ------------------------------- | -------------------------- |
| **Data isolation**       | Logical (WHERE clause)    | Logical (schema boundary)       | Physical                   |
| **Onboarding speed**     | Instant (insert row)      | Seconds (CREATE SCHEMA)         | Minutes (provision DB)     |
| **Max tenants**          | 1M+                       | ~10,000 (schema limit)          | ~1,000 (operational limit) |
| **Cross-tenant queries** | Easy (platform admin)     | Moderate (query across schemas) | Hard (federated queries)   |
| **Migration complexity** | Low (shared migrations)   | Medium (per-schema migration)   | High (per-DB migration)    |
| **Noisy neighbor risk**  | High (shared indexes)     | Medium (shared buffer pool)     | Low (dedicated resources)  |
| **Compliance (HIPAA)**   | Harder to certify         | Moderate                        | Easiest to certify         |
| **Cost per tenant**      | Lowest                    | Low-Medium                      | Highest                    |
| **Backup/restore**       | All-or-nothing            | Per-schema possible             | Per-tenant trivial         |
| **Data residency**       | Hard (same DB)            | Hard (same DB)                  | Easy (DB per region)       |

### Decision Matrix

```
                    Free/Starter     Professional      Enterprise
                    (< 100 users)    (100-10K users)   (> 10K users)
                    ┌───────────┐    ┌──────────────┐  ┌────────────┐
Isolation           │ Shared    │    │ Shared Schema│  │ Dedicated  │
Strategy            │ Schema    │    │ + RLS        │  │ Database   │
                    │ (Row-Level│    │              │  │            │
                    │  Security)│    │              │  │            │
                    └───────────┘    └──────────────┘  └────────────┘

Tenants Expected    100,000          5,000              200
Revenue/Tenant      $0-50/mo         $200-2000/mo       $10K-100K/mo
SLA                 99.9%            99.95%             99.99%
Data Residency      No               Optional           Required
```

### Hybrid Approach (Recommended)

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

## 6. Deep Dive: Row-Level Security

### PostgreSQL RLS Policies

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

### Middleware Pattern (Tenant Context Propagation)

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

        # Set transaction-scoped PostgreSQL variable for RLS (SET LOCAL resets on COMMIT/ROLLBACK,
        # preventing cross-tenant context leaks under PgBouncer transaction pooling)
        async with db.connection() as conn:
            async with conn.transaction():
                await conn.execute(
                    "SET LOCAL app.current_tenant_id = %s", [str(tenant_id)]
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

### Query Builder (Defense in Depth)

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

## 7. Deep Dive: Request Routing

### Tenant Identification Flow

```html preview title="Tenant Identification Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tenant Identification Flow</title>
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
    <h1>Tenant Identification Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 932" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-multi-tenant-saas-1-1-title 38-multi-tenant-saas-1-1-desc">
        <title id="38-multi-tenant-saas-1-1-title">Tenant Identification Flow</title>
        <desc id="38-multi-tenant-saas-1-1-desc">Architecture diagram for Tenant Identification Flow illustrating relationships across Request arrives, Extract tenant identifier - Subdomain (acme.app.com) - JWT claim (tenant_id) - Header (X-Tenant-ID), Lookup tenant me</desc>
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

### Connection Pool Management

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

    @asynccontextmanager
    async def tenant_transaction(self, tenant: Tenant):
        """Acquire a connection + transaction with transaction-local tenant scope (PgBouncer-safe)."""
        if tenant.isolation == 'dedicated':
            pool = self.dedicated_pools.get(tenant.id)
            if not pool:
                pool = await create_pool(
                    dsn=tenant.database_url,
                    min_size=5,
                    max_size=self.max_dedicated_connections
                )
                self.dedicated_pools[tenant.id] = pool
            async with pool.acquire() as conn:
                async with conn.transaction():
                    yield conn
            return

        # Shared pool (PgBouncer transaction mode): MUST use SET LOCAL inside BEGIN...COMMIT
        region = tenant.data_region
        pool = self.shared_pools.get(region)
        async with pool.acquire() as conn:
            async with conn.transaction():
                if tenant.isolation == 'schema':
                    await conn.execute(
                        f"SET LOCAL search_path TO tenant_{tenant.id}, public"
                    )
                else:
                    await conn.execute(
                        "SET LOCAL app.current_tenant_id = %s", [str(tenant.id)]
                    )
                yield conn
```

---

## 8. Deep Dive: Resource Quotas & Rate Limiting

### Per-Tenant Limits

| Resource        | Free     | Professional | Enterprise  |
| --------------- | -------- | ------------ | ----------- |
| API calls/month | 10,000   | 1,000,000    | Unlimited   |
| Storage         | 1 GB     | 100 GB       | Custom      |
| Users           | 5        | 500          | Unlimited   |
| Projects        | 3        | Unlimited    | Unlimited   |
| Webhooks        | 1        | 10           | 100         |
| API rate limit  | 10 req/s | 100 req/s    | 1,000 req/s |
| Export size     | 100 MB   | 10 GB        | Unlimited   |
| Retention       | 90 days  | 1 year       | Custom      |

### Rate Limiting Implementation

```python
class TenantRateLimiter:
    """1-second sliding window counter rate limiter per tenant."""

    def __init__(self, redis: Redis):
        self.redis = redis

    async def check_rate_limit(
        self, tenant_id: str, plan_limits: dict
    ) -> tuple[bool, dict]:
        now = time.time()
        sec = int(now)
        elapsed_ratio = now - sec
        curr_key = f"rate:{tenant_id}:{sec}"
        prev_key = f"rate:{tenant_id}:{sec - 1}"
        limit = plan_limits['api_rate_per_second']

        prev_raw, curr_raw = await self.redis.mget(prev_key, curr_key)
        prev_count = int(prev_raw or 0)
        curr_count = int(curr_raw or 0)
        estimated = prev_count * (1.0 - elapsed_ratio) + curr_count

        allowed = estimated < limit
        if allowed:
            pipe = self.redis.pipeline()
            pipe.incr(curr_key)
            pipe.expire(curr_key, 3)  # 3s TTL covers current + next second
            curr_count, _ = await pipe.execute()
            estimated += 1

        remaining = max(0, int(limit - estimated))
        headers = {
            'X-RateLimit-Limit': str(limit),
            'X-RateLimit-Remaining': str(remaining),
            'X-RateLimit-Reset': str(sec + 1),
        }

        if not allowed:
            headers['Retry-After'] = '1'

        return allowed, headers
```

### Noisy Neighbor Prevention

```
+-------------------------------------------------------+
|              FAIR SCHEDULING ARCHITECTURE              |
+-------------------------------------------------------+
|                                                        |
|  Request Queue (per tenant)                            |
|  ┌──────────┐ ┌──────────┐ ┌──────────┐              |
|  │ Tenant A │ │ Tenant B │ │ Tenant C │  ...          |
|  │ ████░░░░ │ │ ██░░░░░░ │ │ ██████░░ │              |
|  └────┬─────┘ └────┬─────┘ └────┬─────┘              |
|       │             │             │                    |
|       v             v             v                    |
|  +------------------------------------------+         |
|  │     Weighted Fair Queue (WFQ)            │         |
|  │     Free=1x  Pro=5x  Enterprise=20x     │         |
|  +------------------------------------------+         |
|       │                                               |
|       v                                               |
|  +------------------------------------------+         |
|  │     Worker Pool (auto-scaling)           │         |
|  │     Concurrency limit per tenant         │         |
|  +------------------------------------------+         |
|                                                        |
|  Circuit Breaker: If Tenant X consumes > 30% of       |
|  shared resources for > 60s, throttle to plan limit   |
+-------------------------------------------------------+
```

---

## 9. Deep Dive: Configuration & Customization

### Per-Tenant Feature Flags

```sql
CREATE TABLE tenant_features (
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    feature_key     VARCHAR(100) NOT NULL,
    enabled         BOOLEAN NOT NULL DEFAULT false,
    config          JSONB DEFAULT '{}',
    PRIMARY KEY (tenant_id, feature_key)
);

-- Plan-based defaults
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

### Custom Branding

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

### Custom Fields (Extensible Data Model)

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

## 10. Deep Dive: Data Migration & Tenant Lifecycle

### Tenant Provisioning Flow

```
Signup Request
       |
       v
+------+---------+
| Create tenant  |  --> PostgreSQL: INSERT INTO tenants
| record         |
+------+---------+
       |
       v
+------+---------+
| Provision      |  --> Free: nothing (shared schema + RLS)
| data layer     |  --> Pro: CREATE SCHEMA tenant_xxx
|                |  --> Enterprise: provision dedicated DB
+------+---------+
       |
       v
+------+---------+
| Seed default   |  --> Default settings, roles, templates
| configuration  |
+------+---------+
       |
       v
+------+---------+
| Create admin   |  --> First user gets 'owner' role
| user           |
+------+---------+
       |
       v
+------+---------+
| Send welcome   |  --> Email with getting-started guide
| notification   |
+------+---------+
       |
       v
  Tenant Ready (< 5 seconds for free/pro, < 2 min for enterprise)
```

### Tenant Deletion (GDPR Compliance)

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

### Data Import/Export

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

## 11. Deep Dive: Billing Integration

### Usage Metering Pipeline

```
App Services
    |
    | (emit events)
    v
+----------+     +----------+     +---------------+
|  Kafka   | --> | Flink /  | --> | usage_daily   |
| (events) |     | Consumer |     | (aggregated)  |
+----------+     +----------+     +---------------+
                                         |
                                         v
                                  +---------------+
                                  | Billing       |
                                  | Service       |
                                  | (monthly      |
                                  |  invoice)     |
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

### Overage Handling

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

## 12. Scaling Strategy

### Database Scaling

| Tier             | Strategy                   | Details                                                  |
| ---------------- | -------------------------- | -------------------------------------------------------- |
| **Free**         | Shared tables, shared pool | RLS, 500 connections shared across all free tenants      |
| **Professional** | Shared DB, separate schema | Dedicated schema, shared connection pool per region      |
| **Enterprise**   | Dedicated DB per tenant    | Full isolation, dedicated connection pool, custom region |

### Connection Pooling (PgBouncer)

```
100K free tenants ─────┐
                        │    PgBouncer (transaction mode)
5K pro tenants ─────────┼──> max 500 connections ──> PostgreSQL Primary
                        │                            PostgreSQL Replica x3
200 enterprise tenants ─┘    (per region)
```

### Caching Strategy

```
Layer 1: Application Cache (in-process, 100ms TTL)
  └─ Tenant config, feature flags, plan limits

Layer 2: Redis (distributed, 5 min TTL)
  ├─ Tenant metadata: tenant:{id} -> {plan, status, config}
  ├─ User sessions: session:{token} -> {user_id, tenant_id, role}
  ├─ Rate counters: rate:{tenant_id}:{second} -> count
  └─ Feature flags: feature:{tenant_id}:{key} -> enabled

Layer 3: Read Replicas (per region)
  └─ Application data reads, search queries, analytics

Layer 4: CDN (static assets)
  └─ Tenant logos, custom CSS, file attachments
```

### Hot Tenant Handling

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

## 13. Deployment Architecture

```html preview title="Deployment Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deployment Architecture</title>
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
    <h1>Deployment Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1084 636" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-multi-tenant-saas-2-2-title 38-multi-tenant-saas-2-2-desc">
        <title id="38-multi-tenant-saas-2-2-title">Deployment Architecture</title>
        <desc id="38-multi-tenant-saas-2-2-desc">Architecture diagram for 13. Deployment Architecture illustrating relationships across Kubernetes Cluster: API GW (Nginx) | App Pods (x20) | Auth Pods (x5) | Config Pods (x3) Worker Pods (x10) | Billing Pods (x3) | Expor</desc>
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

## 14. Common Interview Follow-ups

**Q: How do you prevent data leakage between tenants?**

Defense in depth with 4 layers:

1. **API Gateway**: Extract and validate tenant context on every request
2. **Middleware**: Set transaction-local PostgreSQL variable (`SET LOCAL app.current_tenant_id` inside `BEGIN...COMMIT`, safe with PgBouncer transaction pooling)
3. **Row-Level Security**: Database enforces tenant_id filter automatically
4. **Query Builder**: Application code always includes `WHERE tenant_id = ?` as a safety net
   Additionally, run automated penetration tests that attempt cross-tenant data access.

---

**Q: How do you handle a "noisy neighbor" tenant consuming excessive resources?**

1. **Detection**: Monitor per-tenant CPU, DB queries, cache usage via tagged metrics
2. **Short-term**: Apply per-tenant rate limiting and connection limits
3. **Medium-term**: Move the tenant to a dedicated shard or schema
4. **Long-term**: Offer upgrade to dedicated infrastructure (enterprise plan)
5. **Prevention**: Weighted fair queuing ensures no single tenant gets more than their share

---

**Q: How do you run database migrations across 100K tenants?**

For shared schema (row-level): Standard migrations apply to all tenants at once.
For separate schemas: Use a migration orchestrator that iterates through schemas:

```python
for schema in get_all_tenant_schemas():
    await run_migration(schema, migration_file)
    # Rate limit: 10 schemas/second to avoid overloading DB
```

For dedicated databases: Rolling deployment with canary -- migrate 1% of DBs, validate, then proceed.

---

**Q: How do you support data residency requirements?**

1. Route tenants to region-specific database clusters based on `data_region` field
2. Store files in region-specific S3 buckets
3. Ensure Kafka topics and Elasticsearch indices are region-scoped
4. Platform metadata (tenant directory) is replicated globally, but tenant data stays in-region
5. Use GeoDNS or a global load balancer to route API requests to the nearest regional cluster

---

**Q: How do you handle tenant-specific customizations without forking the codebase?**

1. **Feature flags**: Enable/disable capabilities per tenant without code changes
2. **Configuration**: Store tenant preferences in JSONB (`settings` column)
3. **Custom fields**: EAV or JSONB pattern for user-defined fields on entities
4. **Webhooks**: Allow tenants to react to events with their own systems
5. **Plugin system**: Define extension points where tenants can inject custom logic (e.g., custom validation rules stored as JSON-based DSL)
   Never fork the codebase -- all tenants run the same version.

---

**Q: How do you implement SSO for enterprise tenants?**

1. Each enterprise tenant configures their Identity Provider (IdP) -- Okta, Azure AD, etc.
2. Store SAML/OIDC metadata per tenant in `tenant_sso_configs` table
3. Login flow: user enters email -> detect tenant from email domain -> redirect to tenant's IdP -> validate SAML assertion -> create/update local user -> issue session
4. Support both SP-initiated and IdP-initiated SSO flows
5. Allow fallback to password-based auth for break-glass scenarios

---

**Q: What happens when a tenant's subscription expires?**

1. **Grace period** (7 days): Full access, payment retry via dunning
2. **Restricted mode** (30 days): Read-only access, no new data creation
3. **Suspended** (60 days): All access blocked, data preserved
4. **Scheduled deletion** (90 days): Notify tenant, then purge all data
   At each stage, send escalating notifications. Allow instant reactivation upon payment.

---

**Q: How do you scale search (Elasticsearch) for multi-tenant?**

Two strategies:

1. **Index-per-tenant** (enterprise): Full isolation, easy to delete, but limited to ~1000 tenants
2. **Shared index with routing** (free/pro): Use `_routing=tenant_id` for query isolation and shard locality. Apply a `term` filter on `tenant_id` in every query. Set `index.routing.allocation.total_shards_per_node` to prevent hot spots.

Use index templates with tenant-specific settings (analyzers, field limits) for enterprise tenants.

---

## 15. Summary

### Key Architecture Decisions

| Decision                    | Choice                             | Alternative                 | Reasoning                                                    |
| --------------------------- | ---------------------------------- | --------------------------- | ------------------------------------------------------------ |
| Isolation strategy          | Hybrid (3-tier)                    | Single strategy             | Balances cost for small tenants and isolation for large ones |
| Tenant identification       | JWT claim + subdomain              | API key only                | Supports both web apps and API clients                       |
| Data isolation (free)       | Row-Level Security (RLS)           | Application-level filtering | Database-enforced, prevents developer mistakes               |
| Data isolation (enterprise) | Dedicated database                 | Shared with encryption      | Strongest isolation, easiest compliance certification        |
| Metadata cache              | Redis with 5-min TTL               | In-process cache only       | Shared across pods, consistent, fast invalidation            |
| Connection pooling          | PgBouncer (transaction mode)       | Application-level pooling   | Handles 100K+ tenants with limited DB connections            |
| Usage metering              | Kafka + Flink aggregation          | Synchronous counting        | Decoupled, handles burst traffic, exactly-once processing    |
| Custom fields               | JSONB on entity + EAV table        | Dynamic DDL per tenant      | No DDL at runtime, flexible querying, schema-safe            |
| Feature flags               | Per-tenant override > plan default | Global flags only           | Allows gradual rollout and tenant-specific enablement        |
| Search                      | Shared Elasticsearch with routing  | Index-per-tenant            | Scales to 100K tenants without index explosion               |
| Billing                     | Event-sourced usage metering       | Synchronous quota check     | Accurate, auditable, no lost events                          |
| Multi-region                | Region-per-tenant routing          | Single region               | GDPR data residency compliance                               |

### Trade-offs

| Trade-off                            | Option A                       | Option B                          | Our Choice                                       |
| ------------------------------------ | ------------------------------ | --------------------------------- | ------------------------------------------------ |
| Isolation vs. cost                   | Dedicated DB (safe, expensive) | Shared tables (cheap, riskier)    | Hybrid: tier-based                               |
| Onboarding speed vs. isolation       | Instant (shared)               | Minutes (provisioned)             | Fast for free, provisioned for enterprise        |
| Customization vs. complexity         | Everything configurable        | Opinionated defaults              | Config for common needs, webhooks for edge cases |
| Consistency vs. performance          | Strong consistency per write   | Eventual consistency + cache      | Strong writes, cached reads with 5-min TTL       |
| Migration simplicity vs. flexibility | Single schema (one migration)  | Per-tenant schemas (N migrations) | Shared for most, per-schema only when needed     |
