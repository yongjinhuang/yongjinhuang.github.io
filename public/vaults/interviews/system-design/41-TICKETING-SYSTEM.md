# Design a Customer Support Ticketing System (Zendesk / Intercom / Freshdesk)

A customer support ticketing system is the backbone of enterprise customer service operations. It ingests requests from multiple channels (email, chat, web forms, APIs), routes them to the right agents, enforces SLA commitments, and provides analytics to optimize support operations. The core challenge lies in building a real-time, multi-tenant system that handles millions of tickets daily while maintaining strict SLA guarantees and enabling seamless collaboration between agents.

## Table of Contents

1. [Requirements Clarification](#requirements-clarification)
2. [API Design](#api-design)
3. [Data Model](#data-model)
4. [High-Level Architecture](#high-level-architecture)
5. [Deep Dive: Ticket Lifecycle](#deep-dive-ticket-lifecycle)
6. [Deep Dive: Routing & Assignment](#deep-dive-routing--assignment)
7. [Deep Dive: SLA Management](#deep-dive-sla-management)
8. [Deep Dive: Multi-Channel Intake](#deep-dive-multi-channel-intake)
9. [Deep Dive: Real-Time Collaboration](#deep-dive-real-time-collaboration)
10. [Deep Dive: Knowledge Base & Self-Service](#deep-dive-knowledge-base--self-service)
11. [Deep Dive: AI/ML Integration](#deep-dive-aiml-integration)
12. [Deep Dive: Reporting & Analytics](#deep-dive-reporting--analytics)
13. [Scaling Strategy](#scaling-strategy)
14. [Deployment Architecture](#deployment-architecture)
15. [Trade-offs](#trade-offs)
16. [Common Interview Follow-ups](#common-interview-follow-ups)
17. [Summary](#summary)

---

## Requirements Clarification

### Clarifying Questions to Ask

- How many support agents will the system serve? (10s for SMB vs. 10,000s for enterprise)
- What channels need to be supported at launch? (email, chat, web form, API, social media, phone)
- Do we need multi-tenant support for a SaaS offering or single-tenant for internal use?
- What are the SLA tiers? (first response time, resolution time, business hours vs. 24/7)
- Do we need real-time collaboration features (collision detection, internal notes)?
- Is a customer-facing portal required?
- What compliance requirements exist? (GDPR, HIPAA, SOC 2, data residency)
- Do we need AI features (auto-classification, suggested responses, chatbot deflection)?

### Functional Requirements

| #   | Requirement            | Description                                                                                        |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------- |
| 1   | Ticket CRUD            | Create, read, update, close tickets with rich metadata (priority, category, tags, custom fields)   |
| 2   | Multi-Channel Intake   | Ingest tickets from email, live chat, web forms, REST API, and social media channels               |
| 3   | Assignment & Routing   | Automatically route tickets to the correct team/agent based on rules, skills, and workload         |
| 4   | SLA Tracking           | Define SLA policies with first response and resolution time targets; track compliance in real time |
| 5   | Agent Workspace        | Unified inbox with filters, views, bulk actions, and keyboard shortcuts for agent productivity     |
| 6   | Internal Collaboration | Internal notes, @mentions, ticket followers, collision detection for concurrent edits              |
| 7   | Customer Portal        | Self-service portal where customers can submit, track, and respond to tickets                      |
| 8   | Knowledge Base         | Article management system with search, categorization, and AI-powered suggestions                  |
| 9   | Macros & Templates     | Pre-built response templates and multi-step automation macros for common scenarios                 |
| 10  | Automation Rules       | Trigger-based rules (on create, on update, time-based) to automate ticket workflows                |
| 11  | Reporting & Analytics  | Agent performance, SLA compliance, CSAT scores, queue health, and custom dashboards                |
| 12  | AI Features            | Auto-classification, sentiment analysis, suggested responses, chatbot handoff                      |
| 13  | Audit Trail            | Complete history of every action on every ticket for compliance and debugging                      |

### Non-Functional Requirements

| #   | Requirement                | Target                                            |
| --- | -------------------------- | ------------------------------------------------- |
| 1   | Real-time update latency   | < 500ms for ticket changes visible to all viewers |
| 2   | Availability               | 99.99% (< 52 minutes downtime/year)               |
| 3   | Search latency             | < 200ms for full-text ticket search               |
| 4   | Ticket creation throughput | 50,000 tickets/minute at peak                     |
| 5   | API response latency       | < 100ms p95 for reads, < 300ms p95 for writes     |
| 6   | Data retention             | 7 years for audit compliance                      |
| 7   | Multi-tenancy              | 100,000+ tenants with strict data isolation       |
| 8   | SLA timer accuracy         | < 1 second drift                                  |
| 9   | Email processing latency   | < 30 seconds from receipt to ticket creation      |
| 10  | Horizontal scalability     | Linear scale-out with no single bottleneck        |

### Scale Estimation

```
Tenants & Users:
  Total tenants (orgs):        100,000
  Agents per tenant (avg):     20 (range: 1 to 50,000)
  Total agents:                2,000,000
  End customers:               500,000,000 (across all tenants)

Ticket Volume:
  Tickets created/day:         10,000,000 (10M)
  Peak tickets/second:         ~500 TPS (avg 115 TPS, 4x peak)
  Comments per ticket (avg):   5
  Comments/day:                50,000,000
  Ticket updates/day:          100,000,000 (status changes, assignments, tags)

Data Size:
  Ticket record:               ~2 KB (metadata + fields)
  Comment record:              ~1 KB (text + metadata)
  Attachment avg size:          500 KB
  Attachments per ticket:       0.5 avg

  Daily ticket storage:        10M * 2 KB = 20 GB/day
  Daily comment storage:       50M * 1 KB = 50 GB/day
  Daily attachment storage:    5M * 500 KB = 2.5 TB/day
  Annual ticket + comment:     ~25 TB/year
  Annual attachments:          ~900 TB/year

Search Index:
  Total searchable tickets:    3 billion (7-year retention)
  Index size (Elasticsearch):  ~30 TB (with replicas)
  Search QPS:                  10,000 queries/sec

Real-Time Events:
  WebSocket connections:        500,000 concurrent agents
  Events per second:            200,000 (ticket updates broadcast)

Email Volume:
  Inbound emails/day:          5,000,000
  Email parsing throughput:    ~60 emails/sec avg, 250/sec peak
  Email size (avg):            50 KB (with headers)
  Daily email ingress:         5M * 50 KB = 250 GB/day
```

---

## API Design

### Ticket Endpoints

```
POST   /api/v1/tickets                          Create a new ticket
GET    /api/v1/tickets                          List tickets (with filters, pagination)
GET    /api/v1/tickets/{ticketId}               Get ticket details
PATCH  /api/v1/tickets/{ticketId}               Update ticket fields
DELETE /api/v1/tickets/{ticketId}               Soft-delete a ticket

POST   /api/v1/tickets/{ticketId}/comments      Add a comment (public or internal)
GET    /api/v1/tickets/{ticketId}/comments      List comments on a ticket
PUT    /api/v1/tickets/{ticketId}/comments/{id} Edit a comment

POST   /api/v1/tickets/{ticketId}/tags          Add tags to a ticket
DELETE /api/v1/tickets/{ticketId}/tags/{tag}    Remove a tag

POST   /api/v1/tickets/{ticketId}/followers     Add a follower
DELETE /api/v1/tickets/{ticketId}/followers/{id} Remove a follower

POST   /api/v1/tickets/{ticketId}/merge         Merge another ticket into this one
POST   /api/v1/tickets/{ticketId}/split         Split a ticket into multiple tickets

GET    /api/v1/tickets/{ticketId}/audit-log     Get full audit trail
GET    /api/v1/tickets/{ticketId}/sla           Get SLA status and deadlines
```

### Agent & Team Endpoints

```
GET    /api/v1/agents                           List agents
GET    /api/v1/agents/{agentId}                 Get agent details
PATCH  /api/v1/agents/{agentId}                 Update agent profile/status
GET    /api/v1/agents/{agentId}/tickets         Get agent's assigned tickets
PUT    /api/v1/agents/{agentId}/availability    Set availability (online/away/offline)

GET    /api/v1/teams                            List teams
POST   /api/v1/teams                            Create a team
GET    /api/v1/teams/{teamId}/members           List team members
POST   /api/v1/teams/{teamId}/members           Add member to team
```

### Queue & Routing Endpoints

```
GET    /api/v1/queues                           List ticket queues (views)
POST   /api/v1/queues                           Create a custom queue
GET    /api/v1/queues/{queueId}/tickets         Get tickets in a queue
POST   /api/v1/queues/{queueId}/next            Pull next ticket from queue (round-robin)

GET    /api/v1/routing-rules                    List routing rules
POST   /api/v1/routing-rules                    Create a routing rule
PUT    /api/v1/routing-rules/{ruleId}           Update a routing rule
PUT    /api/v1/routing-rules/reorder            Reorder rule execution priority
```

### SLA Policy Endpoints

```
GET    /api/v1/sla-policies                     List SLA policies
POST   /api/v1/sla-policies                     Create an SLA policy
PUT    /api/v1/sla-policies/{policyId}          Update an SLA policy
DELETE /api/v1/sla-policies/{policyId}          Delete an SLA policy

GET    /api/v1/sla-policies/{policyId}/breaches List SLA breaches for a policy
GET    /api/v1/sla/dashboard                    Get SLA compliance summary
```

### Knowledge Base Endpoints

```
GET    /api/v1/articles                         List knowledge base articles
POST   /api/v1/articles                         Create an article
PUT    /api/v1/articles/{articleId}             Update an article
DELETE /api/v1/articles/{articleId}             Archive an article
GET    /api/v1/articles/search?q={query}        Search articles

POST   /api/v1/articles/{articleId}/feedback    Submit article helpfulness feedback
GET    /api/v1/articles/suggestions?ticketId={id} Get AI-suggested articles for a ticket
```

### Macro & Automation Endpoints

```
GET    /api/v1/macros                           List macros
POST   /api/v1/macros                           Create a macro
POST   /api/v1/macros/{macroId}/apply           Apply macro to a ticket
PUT    /api/v1/macros/{macroId}                 Update a macro

GET    /api/v1/automations                      List automation rules
POST   /api/v1/automations                      Create an automation rule
PUT    /api/v1/automations/{ruleId}             Update an automation rule
PUT    /api/v1/automations/{ruleId}/toggle      Enable/disable an automation
```

### Example: Create Ticket Request

```json
POST /api/v1/tickets
{
  "subject": "Cannot access my account after password reset",
  "description": "I reset my password 2 hours ago and still cannot login.",
  "channel": "web_form",
  "priority": "high",
  "category": "account_access",
  "requester": {
    "email": "customer@example.com",
    "name": "Jane Doe"
  },
  "custom_fields": {
    "product": "enterprise_plan",
    "browser": "Chrome 120"
  },
  "tags": ["login", "password-reset"],
  "attachments": ["upload://abc123"]
}
```

### Example: Create Ticket Response

```json
{
  "id": "tkt_01HQ3K5M7XNPJ",
  "subject": "Cannot access my account after password reset",
  "status": "new",
  "priority": "high",
  "category": "account_access",
  "channel": "web_form",
  "requester_id": "usr_01HQ3K5M7X",
  "assignee_id": null,
  "team_id": null,
  "sla": {
    "policy_id": "sla_high_priority",
    "first_response_due": "2026-03-03T15:00:00Z",
    "resolution_due": "2026-03-04T09:00:00Z",
    "business_hours": true
  },
  "tags": ["login", "password-reset"],
  "custom_fields": {
    "product": "enterprise_plan",
    "browser": "Chrome 120"
  },
  "created_at": "2026-03-03T14:00:00Z",
  "updated_at": "2026-03-03T14:00:00Z"
}
```

---

## Data Model

### Core Tables

```sql
-- Multi-tenant organization
CREATE TABLE organizations (
    id              BIGINT PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    subdomain       VARCHAR(63) UNIQUE NOT NULL,
    plan            VARCHAR(50) NOT NULL DEFAULT 'free',
    timezone        VARCHAR(50) NOT NULL DEFAULT 'UTC',
    business_hours  JSONB NOT NULL DEFAULT '{}',
    settings        JSONB NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Support agents
CREATE TABLE agents (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    email           VARCHAR(255) NOT NULL,
    name            VARCHAR(255) NOT NULL,
    role            VARCHAR(50) NOT NULL DEFAULT 'agent',  -- admin, agent, light_agent
    status          VARCHAR(20) NOT NULL DEFAULT 'offline', -- online, away, offline
    skills          TEXT[] NOT NULL DEFAULT '{}',
    max_capacity    INT NOT NULL DEFAULT 20,
    current_load    INT NOT NULL DEFAULT 0,
    signature       TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(org_id, email)
);

-- Teams / groups
CREATE TABLE teams (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    assignment_mode VARCHAR(50) NOT NULL DEFAULT 'round_robin',
    -- round_robin, load_balanced, manual, skill_based
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE team_members (
    team_id         BIGINT NOT NULL REFERENCES teams(id),
    agent_id        BIGINT NOT NULL REFERENCES agents(id),
    is_lead         BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (team_id, agent_id)
);

-- Tickets (the core entity)
CREATE TABLE tickets (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    external_id     VARCHAR(255),            -- customer-facing ticket number
    subject         VARCHAR(500) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'new',
    -- new, open, pending, on_hold, solved, closed
    priority        VARCHAR(20) NOT NULL DEFAULT 'normal',
    -- urgent, high, normal, low
    category        VARCHAR(100),
    subcategory     VARCHAR(100),
    channel         VARCHAR(50) NOT NULL,    -- email, chat, web_form, api, phone
    source_ref      VARCHAR(500),            -- original email message-id, chat session id

    requester_id    BIGINT NOT NULL,          -- customer who submitted
    assignee_id     BIGINT REFERENCES agents(id),
    team_id         BIGINT REFERENCES teams(id),

    -- SLA tracking
    sla_policy_id   BIGINT REFERENCES sla_policies(id),
    first_response_at    TIMESTAMPTZ,
    resolved_at          TIMESTAMPTZ,
    first_response_due   TIMESTAMPTZ,
    resolution_due       TIMESTAMPTZ,
    sla_paused_at        TIMESTAMPTZ,        -- set when status = pending
    sla_paused_duration  INTERVAL DEFAULT '0',

    -- AI enrichment
    ai_sentiment    VARCHAR(20),              -- positive, neutral, negative, angry
    ai_confidence   FLOAT,
    ai_category     VARCHAR(100),
    ai_summary      TEXT,

    -- Metadata
    tags            TEXT[] NOT NULL DEFAULT '{}',
    custom_fields   JSONB NOT NULL DEFAULT '{}',
    satisfaction    VARCHAR(20),               -- good, bad (CSAT)

    merged_into_id  BIGINT REFERENCES tickets(id),
    is_deleted      BOOLEAN NOT NULL DEFAULT false,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tickets_org_status ON tickets (org_id, status);
CREATE INDEX idx_tickets_assignee ON tickets (assignee_id, status);
CREATE INDEX idx_tickets_team ON tickets (team_id, status);
CREATE INDEX idx_tickets_sla_due ON tickets (org_id, first_response_due);
CREATE INDEX idx_tickets_created ON tickets (org_id, created_at DESC);

-- Comments / replies on tickets
CREATE TABLE comments (
    id              BIGINT PRIMARY KEY,
    ticket_id       BIGINT NOT NULL REFERENCES tickets(id),
    author_id       BIGINT NOT NULL,          -- agent_id or requester_id
    author_type     VARCHAR(20) NOT NULL,     -- agent, customer, system
    body            TEXT NOT NULL,
    body_html       TEXT,
    is_internal     BOOLEAN NOT NULL DEFAULT false,  -- internal note vs public reply
    channel         VARCHAR(50),              -- channel the reply was sent through

    -- For email threading
    message_id      VARCHAR(500),
    in_reply_to     VARCHAR(500),

    attachments     JSONB NOT NULL DEFAULT '[]',
    mentions        BIGINT[] DEFAULT '{}',    -- @mentioned agent IDs

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comments_ticket ON comments (ticket_id, created_at);

-- SLA policy definitions
CREATE TABLE sla_policies (
    id                      BIGINT PRIMARY KEY,
    org_id                  BIGINT NOT NULL REFERENCES organizations(id),
    name                    VARCHAR(255) NOT NULL,
    description             TEXT,
    priority                INT NOT NULL DEFAULT 0,  -- higher = matched first

    -- Conditions: which tickets this SLA applies to
    conditions              JSONB NOT NULL,
    -- e.g. {"priority": ["urgent","high"], "channel": ["email"]}

    -- Targets (in minutes)
    first_response_urgent   INT,    -- e.g. 30 minutes
    first_response_high     INT,    -- e.g. 60 minutes
    first_response_normal   INT,    -- e.g. 240 minutes
    first_response_low      INT,    -- e.g. 480 minutes

    resolution_urgent       INT,    -- e.g. 240 minutes
    resolution_high         INT,    -- e.g. 480 minutes
    resolution_normal       INT,    -- e.g. 1440 minutes
    resolution_low          INT,    -- e.g. 2880 minutes

    -- Business hours
    use_business_hours      BOOLEAN NOT NULL DEFAULT true,
    business_hours_id       BIGINT,

    is_active               BOOLEAN NOT NULL DEFAULT true,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- SLA breach records
CREATE TABLE sla_breaches (
    id              BIGINT PRIMARY KEY,
    ticket_id       BIGINT NOT NULL REFERENCES tickets(id),
    org_id          BIGINT NOT NULL,
    policy_id       BIGINT NOT NULL REFERENCES sla_policies(id),
    breach_type     VARCHAR(30) NOT NULL,  -- first_response, resolution
    target_minutes  INT NOT NULL,
    actual_minutes  INT NOT NULL,
    breached_at     TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_breaches_org ON sla_breaches (org_id, breached_at DESC);

-- Audit log for every ticket action
CREATE TABLE ticket_audit_logs (
    id              BIGINT PRIMARY KEY,
    ticket_id       BIGINT NOT NULL REFERENCES tickets(id),
    org_id          BIGINT NOT NULL,
    actor_id        BIGINT NOT NULL,
    actor_type      VARCHAR(20) NOT NULL,    -- agent, customer, system, automation
    action          VARCHAR(50) NOT NULL,
    -- created, status_changed, assigned, priority_changed,
    -- comment_added, tag_added, merged, sla_breached, etc.
    changes         JSONB NOT NULL,          -- {"field": "status", "from": "new", "to": "open"}
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_ticket ON ticket_audit_logs (ticket_id, created_at);

-- Tags (denormalized into tickets.tags[] but also stored for management)
CREATE TABLE tags (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    name            VARCHAR(100) NOT NULL,
    color           VARCHAR(7),
    ticket_count    INT NOT NULL DEFAULT 0,
    UNIQUE(org_id, name)
);

-- Custom field definitions per organization
CREATE TABLE custom_field_definitions (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    name            VARCHAR(100) NOT NULL,
    field_key       VARCHAR(100) NOT NULL,
    field_type      VARCHAR(30) NOT NULL,   -- text, number, dropdown, checkbox, date
    options         JSONB,                   -- for dropdown: ["option1", "option2"]
    is_required     BOOLEAN NOT NULL DEFAULT false,
    is_visible_to_customer BOOLEAN NOT NULL DEFAULT false,
    display_order   INT NOT NULL DEFAULT 0,
    UNIQUE(org_id, field_key)
);

-- Macros (saved response templates + actions)
CREATE TABLE macros (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    actions         JSONB NOT NULL,
    -- [
    --   {"type": "set_field", "field": "status", "value": "solved"},
    --   {"type": "set_field", "field": "priority", "value": "low"},
    --   {"type": "add_comment", "body": "Thanks for contacting us...", "is_internal": false}
    -- ]
    scope           VARCHAR(20) NOT NULL DEFAULT 'personal',  -- personal, team, global
    created_by      BIGINT NOT NULL REFERENCES agents(id),
    usage_count     INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Automation rules (trigger-based)
CREATE TABLE automation_rules (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    name            VARCHAR(255) NOT NULL,
    trigger_event   VARCHAR(50) NOT NULL,    -- on_create, on_update, time_based
    conditions      JSONB NOT NULL,
    actions         JSONB NOT NULL,
    execution_order INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    last_run_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Customer / requester records
CREATE TABLE customers (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    email           VARCHAR(255),
    name            VARCHAR(255),
    phone           VARCHAR(50),
    external_id     VARCHAR(255),            -- customer ID from client's system
    metadata        JSONB NOT NULL DEFAULT '{}',
    ticket_count    INT NOT NULL DEFAULT 0,
    last_ticket_at  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(org_id, email)
);

-- Knowledge base articles
CREATE TABLE articles (
    id              BIGINT PRIMARY KEY,
    org_id          BIGINT NOT NULL REFERENCES organizations(id),
    title           VARCHAR(500) NOT NULL,
    body            TEXT NOT NULL,
    body_html       TEXT NOT NULL,
    category_id     BIGINT,
    status          VARCHAR(20) NOT NULL DEFAULT 'draft',  -- draft, published, archived
    locale          VARCHAR(10) NOT NULL DEFAULT 'en',
    author_id       BIGINT NOT NULL REFERENCES agents(id),
    view_count      INT NOT NULL DEFAULT 0,
    helpful_count   INT NOT NULL DEFAULT 0,
    not_helpful_count INT NOT NULL DEFAULT 0,
    embedding       VECTOR(1536),            -- for semantic search
    published_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Entity Relationship Diagram

```html preview title="Entity Relationship Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Entity Relationship Diagram</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Data Model · Interviews</p>
    <h1>Entity Relationship Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 928" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-0-0-title 41-ticketing-system-0-0-desc">
        <title id="41-ticketing-system-0-0-title">Entity Relationship Diagram</title>
        <desc id="41-ticketing-system-0-0-desc">Data Model diagram for Entity Relationship Diagram illustrating relationships across ORGANIZATIONS, AGENTS, TEAMS, SLA_POLICIES and 6 related components.</desc>
        <defs>
          <pattern id="41-ticketing-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 364,108 V 120 Q 364,128 356,128 H 200 Q 192,128 192,136 V 236" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 394,108 V 136 Q 394,144 402,144 H 420 Q 428,144 428,152 V 236" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 424,108 V 152 Q 424,160 432,160 H 648 Q 656,160 656,168 V 236" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 454,108 V 168 Q 454,176 462,176 H 650 a 6,6 0 0,1 12,0 H 764 Q 772,176 772,184 V 308 Q 772,316 764,316 H 428 Q 420,316 420,324 V 424" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,108 V 184 Q 484,192 492,192 H 650 a 6,6 0 0,1 12,0 H 780 Q 788,192 788,200 V 496 Q 788,504 780,504 H 306 Q 298,504 298,512 V 628" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 432,296 V 324 Q 432,332 440,332 H 796 Q 804,332 804,340 V 512 Q 804,520 796,520 H 522 Q 514,520 514,528 V 628" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 162,296 V 340 Q 162,348 170,348 H 414 a 6,6 0 0,1 12,0 H 782 a 6,6 0 0,1 12,0 H 812 Q 820,348 820,356 V 528 Q 820,536 812,536 H 582 Q 574,536 574,544 V 628" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 660,296 V 356 Q 660,364 668,364 H 782 a 6,6 0 0,1 12,0 H 798 a 6,6 0 0,1 12,0 H 828 Q 836,364 836,372 V 544 Q 836,552 828,552 H 580 a 6,6 0 0,0 -12,0 H 520 a 6,6 0 0,0 -12,0 H 342 Q 334,552 334,560 V 628" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 416,484 V 560 Q 416,568 408,568 H 340 a 6,6 0 0,0 -12,0 H 304 a 6,6 0 0,0 -12,0 H 270 Q 262,568 262,576 V 628" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 222,296 V 372 Q 222,380 230,380 H 414 a 6,6 0 0,1 12,0 H 782 a 6,6 0 0,1 12,0 H 798 a 6,6 0 0,1 12,0 H 814 a 6,6 0 0,1 12,0 H 844 Q 852,380 852,388 V 576 Q 852,584 844,584 H 580 a 6,6 0 0,0 -12,0 H 520 a 6,6 0 0,0 -12,0 H 378 Q 370,584 370,592 V 628" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 267,688 V 700 Q 267,708 259,708 H 204 Q 196,708 196,716 V 784" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 312,688 V 716 Q 312,724 320,724 H 428 Q 436,724 436,732 V 784" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 357,688 V 732 Q 357,740 365,740 H 430 a 6,6 0 0,1 12,0 H 644 Q 652,740 652,748 V 784" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <rect class="dd-mask" x="246" y="109" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="278" y="118" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· EMPLOYS</text>
        <rect class="dd-mask" x="436" y="184" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="456" y="193" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HAS</text>
        <rect class="dd-mask" x="508" y="141" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="540" y="150" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· DEFINES</text>
        <rect class="dd-mask" x="568" y="323" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="596" y="332" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· SERVES</text>
        <rect class="dd-mask" x="519" y="511" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="543" y="520" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· OWNS</text>
        <rect class="dd-mask" x="584" y="339" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="618" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· INCLUDES</text>
        <rect class="dd-mask" x="451" y="329" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="491" y="338" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· BELONGS TO</text>
        <rect class="dd-mask" x="553" y="533" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="585" y="542" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· GOVERNS</text>
        <rect class="dd-mask" x="305" y="549" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="339" y="558" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· REQUESTS</text>
        <rect class="dd-mask" x="495" y="361" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="537" y="370" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ASSIGNED TO</text>
        <rect class="dd-mask" x="204" y="740" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="224" y="749" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HAS</text>
        <rect class="dd-mask" x="342" y="705" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="374" y="714" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RECORDS</text>
        <rect class="dd-mask" x="476" y="721" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="504" y="730" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· TRACKS</text>
        <rect class="dd-mask" x="328" y="48" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="48" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="92" x2="520" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="340" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="340" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">ORGANIZATIONS</text>
        <rect class="dd-mask" x="96" y="236" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="96" y="236" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="96" y1="280" x2="288" y2="280" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="108" y="251" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="108" y="270" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">AGENTS</text>
        <rect class="dd-mask" x="328" y="236" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="236" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="280" x2="520" y2="280" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="340" y="251" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="340" y="270" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">TEAMS</text>
        <rect class="dd-mask" x="560" y="236" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="560" y="236" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="560" y1="280" x2="752" y2="280" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="572" y="251" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="572" y="270" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">SLA_POLICIES</text>
        <rect class="dd-mask" x="328" y="424" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="424" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="468" x2="520" y2="468" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="340" y="439" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="340" y="458" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">CUSTOMERS</text>
        <rect class="dd-mask" x="216" y="628" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="216" y="628" width="192" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="216" y1="672" x2="408" y2="672" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="228" y="643" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="228" y="662" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">TICKETS</text>
        <rect class="dd-mask" x="448" y="628" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="448" y="628" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="448" y1="672" x2="640" y2="672" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="460" y="643" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="460" y="662" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">TEAM_MEMBERS</text>
        <rect class="dd-mask" x="96" y="784" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="96" y="784" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="96" y1="828" x2="288" y2="828" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="108" y="799" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="108" y="818" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">COMMENTS</text>
        <rect class="dd-mask" x="328" y="784" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="328" y="784" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="328" y1="828" x2="520" y2="828" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="340" y="799" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="340" y="818" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">AUDIT_LOGS</text>
        <rect class="dd-mask" x="560" y="784" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="560" y="784" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="560" y1="828" x2="752" y2="828" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="572" y="799" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="572" y="818" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">SLA_BREACHES</text>
        <line class="dd-rule" x1="40" y1="876" x2="920" y2="876" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="892" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="902" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="910" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="902" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="910" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## High-Level Architecture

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
      --motion-total: 3920ms;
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
      max-width: 1384px;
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
    svg { display: block; width: 100%; min-width: 1384px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1384 1456" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-1-1-title 41-ticketing-system-1-1-desc">
        <title id="41-ticketing-system-1-1-title">High-Level Architecture</title>
        <desc id="41-ticketing-system-1-1-desc">Architecture diagram for High-Level Architecture illustrating relationships across OMNICHANNEL INTAKE Email | Chat | Web Form | API | Social Media, API GATEWAY / LOAD BALANCER (Rate Limiting, Auth, Tenant ID), TICKET SER</desc>
        <defs>
          <pattern id="41-ticketing-system-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 618,132 V 149 Q 618,152 621,152 H 621 Q 624,152 624,155 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 573,264 V 276 Q 573,284 565,284 H 364 Q 356,284 356,292 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 628,264 V 293 Q 628,300 621,300 H 621 Q 614,300 614,307 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 683,264 V 308 Q 683,316 691,316 H 872 Q 880,316 880,324 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 360,436 V 456 Q 360,464 368,464 H 577 Q 585,464 585,472 V 524" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#41-ticketing-system-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 610,444 V 472 Q 610,480 618,480 H 647 Q 655,480 655,488 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 538,608 V 620 Q 538,628 530,628 H 166 Q 158,628 158,636 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 561,608 V 636 Q 561,644 553,644 H 398 Q 390,644 390,652 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 585,608 V 652 Q 585,660 593,660 H 596 Q 604,660 604,668 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 608,608 V 668 Q 608,676 616,676 H 832 Q 840,676 840,684 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 632,608 V 684 Q 632,692 640,692 H 834 a 6,6 0 0,1 12,0 H 1076 Q 1084,692 1084,700 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 655,608 V 700 Q 655,708 663,708 H 834 a 6,6 0 0,1 12,0 H 1078 a 6,6 0 0,1 12,0 H 1188 Q 1196,708 1196,716 V 864 Q 1196,872 1188,872 H 412 Q 404,872 404,880 V 1028" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 679,608 V 716 Q 679,724 687,724 H 834 a 6,6 0 0,1 12,0 H 1078 a 6,6 0 0,1 12,0 H 1204 Q 1212,724 1212,732 V 880 Q 1212,888 1204,888 H 644 Q 636,888 636,896 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 702,608 V 732 Q 702,740 710,740 H 834 a 6,6 0 0,1 12,0 H 1078 a 6,6 0 0,1 12,0 H 1190 a 6,6 0 0,1 12,0 H 1220 Q 1228,740 1228,748 V 896 Q 1228,904 1220,904 H 854 Q 846,904 846,912 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 162,852 V 912 Q 162,920 170,920 H 398 a 6,6 0 0,1 12,0 H 630 a 6,6 0 0,1 12,0 H 840 a 6,6 0 0,1 12,0 H 1236 Q 1244,920 1244,928 V 1124 Q 1244,1132 1236,1132 H 616 Q 608,1132 608,1140 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 394,852 V 928 Q 394,936 402,936 H 630 a 6,6 0 0,1 12,0 H 840 a 6,6 0 0,1 12,0 H 1252 Q 1260,936 1260,944 V 1140 Q 1260,1148 1252,1148 H 640 Q 632,1148 632,1156 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 600,852 V 944 Q 600,952 608,952 H 630 a 6,6 0 0,1 12,0 H 840 a 6,6 0 0,1 12,0 H 1238 a 6,6 0 0,1 12,0 H 1268 Q 1276,952 1276,960 V 1156 Q 1276,1164 1268,1164 H 665 Q 657,1164 657,1172 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 836,852 V 960 Q 836,968 844,968 H 1238 a 6,6 0 0,1 12,0 H 1254 a 6,6 0 0,1 12,0 H 1284 Q 1292,968 1292,976 V 1172 Q 1292,1180 1284,1180 H 689 Q 681,1180 681,1188 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1088,852 V 976 Q 1088,984 1096,984 H 1238 a 6,6 0 0,1 12,0 H 1254 a 6,6 0 0,1 12,0 H 1270 a 6,6 0 0,1 12,0 H 1300 Q 1308,984 1308,992 V 1188 Q 1308,1196 1300,1196 H 714 Q 706,1196 706,1204 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 408,1112 V 1204 Q 408,1212 416,1212 H 526 Q 534,1212 534,1220 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 621,1104 V 1220 Q 621,1228 613,1228 H 614 a 6,6 0 0,0 -12,0 H 567 Q 559,1228 559,1236 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 850,1104 V 1236 Q 850,1244 842,1244 H 712 a 6,6 0 0,0 -12,0 H 687 a 6,6 0 0,0 -12,0 H 663 a 6,6 0 0,0 -12,0 H 638 a 6,6 0 0,0 -12,0 H 614 a 6,6 0 0,0 -12,0 H 591 Q 583,1244 583,1252 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 360,436 V 456 Q 360,464 368,464 H 577 Q 585,464 585,472 V 524"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: OMNICHANNEL INTAKE">
          <rect class="dd-mask" x="512" y="48" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="48" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="520" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="618" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OMNICHANNEL INTAKE</text>
          <text class="dd-txt-muted" x="618" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Email | Chat | Web Form | API |</text>
          <text class="dd-txt-muted" x="618" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Social Media</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API GATEWAY / LOAD BALANCER">
          <rect class="dd-mask" x="504" y="196" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="504" y="196" width="232" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="512" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="528" y="211" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="620" y="233" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API GATEWAY / LOAD BALANCER</text>
          <text class="dd-txt-muted" x="620" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Rate Limiting, Auth, Tenant ID)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: TICKET SERVICE, COMMENT SERVICE, CUSTOMER SERVICE">
          <rect class="dd-mask" x="248" y="368" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="368" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="256" y="374" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="270" y="383" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="356" y="405" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TICKET SERVICE</text>
          <text class="dd-txt-muted" x="356" y="423" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CRUD, Status mgmt, Field updates</text>
          <rect class="dd-mask" x="504" y="360" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="360" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="366" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="375" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="618" y="399" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">COMMENT SERVICE</text>
          <text class="dd-txt-muted" x="618" y="417" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Add/edit comments, Internal notes,</text>
          <text class="dd-txt-muted" x="618" y="430" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Attachments</text>
          <rect class="dd-mask" x="772" y="368" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="772" y="368" width="216" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="780" y="374" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="798" y="383" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="880" y="405" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CUSTOMER SERVICE</text>
          <text class="dd-txt-muted" x="880" y="423" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Profiles, Contact merge, History</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: EVENT BUS (Kafka)">
          <rect class="dd-mask" x="508" y="524" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="508" y="524" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="516" y="530" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="534" y="539" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="620" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EVENT BUS (Kafka)</text>
          <text class="dd-txt-muted" x="620" y="581" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ticket.created | ticket.updated |</text>
          <text class="dd-txt-muted" x="620" y="594" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">comment.added | sla.breached</text>
          <text class="dd-wm-accent" x="724" y="602" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: ROUTING ENGINE, SLA MONITOR, NOTIFICATION SVC">
          <rect class="dd-mask" x="64" y="784" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="784" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="799" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="158" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ROUTING ENGINE</text>
          <text class="dd-txt-muted" x="158" y="839" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Rules, Skills, Load balance</text>
          <rect class="dd-mask" x="292" y="784" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="784" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="799" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="390" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLA MONITOR</text>
          <text class="dd-txt-muted" x="390" y="839" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Timer, Breach, Pause, Escal.</text>
          <rect class="dd-mask" x="528" y="784" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="528" y="784" width="160" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="536" y="790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="550" y="799" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="608" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NOTIFICATION SVC</text>
          <text class="dd-txt-muted" x="608" y="839" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Email, Push, WS, Slack</text>
          <rect class="dd-mask" x="728" y="784" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="728" y="784" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="736" y="790" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="754" y="799" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="840" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SEARCH INDEXER</text>
          <text class="dd-txt-muted" x="840" y="839" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Elasticsearch, Full-text, Faceted</text>
          <rect class="dd-mask" x="992" y="784" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="992" y="784" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1000" y="790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1014" y="799" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1084" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AUTOMATION ENGINE</text>
          <text class="dd-txt-muted" x="1084" y="839" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Triggers, Time-based rules</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: AI / ML SERVICE, ANALYTICS SERVICE, KNOWLEDGE BASE">
          <rect class="dd-mask" x="304" y="1028" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="304" y="1028" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="312" y="1034" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="326" y="1043" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="404" y="1067" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI / ML SERVICE</text>
          <text class="dd-txt-muted" x="404" y="1085" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Classify, Sentiment, Suggest,</text>
          <text class="dd-txt-muted" x="404" y="1098" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Chatbot</text>
          <rect class="dd-mask" x="544" y="1036" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="1036" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="1042" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="566" y="1051" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="624" y="1073" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ANALYTICS SERVICE</text>
          <text class="dd-txt-muted" x="624" y="1091" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CSAT, Agent perf, SLA</text>
          <rect class="dd-mask" x="744" y="1036" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="744" y="1036" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="752" y="1042" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="766" y="1051" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="842" y="1073" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">KNOWLEDGE BASE</text>
          <text class="dd-txt-muted" x="842" y="1091" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Articles, Search, Deflection</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: DATA LAYER">
          <rect class="dd-mask" x="504" y="1288" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="504" y="1288" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="512" y="1294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="530" y="1303" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="620" y="1327" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DATA LAYER</text>
          <text class="dd-txt-muted" x="620" y="1345" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL (sharded) | Elasticsearch</text>
          <text class="dd-txt-muted" x="620" y="1358" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cluster | Redis Cache | Object Stora…</text>
        </g>
        <line class="dd-rule" x1="40" y1="1404" x2="1344" y2="1404" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1420" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1432" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1440" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1432" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1440" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-input" x="285" y="1432" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1440" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="395" y="1432" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1440" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="515" y="1432" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1440" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

## Deep Dive: Ticket Lifecycle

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
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 820" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-2-2-title 41-ticketing-system-2-2-desc">
        <title id="41-ticketing-system-2-2-title">State Machine</title>
        <desc id="41-ticketing-system-2-2-desc">State Machine diagram for State Machine illustrating relationships across [start], NEW, OPEN, SOLVED and 3 related components.</desc>
        <defs>
          <pattern id="41-ticketing-system-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 496,64 V 84 H 500 V 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 477,192 V 204 Q 477,212 485,212 H 534 Q 542,212 542,220 V 320" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#41-ticketing-system-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 523,192 V 220 Q 523,228 531,228 H 536 a 6,6 0 0,1 12,0 H 780 Q 788,228 788,236 V 396 Q 788,404 780,404 H 351 Q 343,404 343,412 V 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 504,384 V 412 Q 504,420 512,420 H 519 Q 527,420 527,428 V 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 481,544 V 444 Q 481,436 473,436 H 349 a 6,6 0 0,0 -12,0 H 220 Q 212,436 212,428 V 252 Q 212,244 220,244 H 450 Q 458,244 458,252 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 539,384 V 444 Q 539,452 547,452 H 707 Q 715,452 715,460 V 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 669,544 V 476 Q 669,468 661,468 H 533 a 6,6 0 0,0 -12,0 H 487 a 6,6 0 0,0 -12,0 H 349 a 6,6 0 0,0 -12,0 H 204 Q 196,468 196,460 V 268 Q 196,260 204,260 H 206 a 6,6 0 0,1 12,0 H 452 a 6,6 0 0,1 12,0 H 478 Q 486,260 486,268 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 469,384 V 476 Q 469,484 461,484 H 349 a 6,6 0 0,0 -12,0 H 316 Q 308,484 308,492 V 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 273,544 V 508 Q 273,500 265,500 H 188 Q 180,500 180,492 V 284 Q 180,276 188,276 H 190 a 6,6 0 0,1 12,0 H 206 a 6,6 0 0,1 12,0 H 452 a 6,6 0 0,1 12,0 H 480 a 6,6 0 0,1 12,0 H 506 Q 514,276 514,284 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 312,608 V 620 Q 312,628 320,628 H 488 Q 496,628 496,636 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 477,192 V 204 Q 477,212 485,212 H 534 Q 542,212 542,220 V 320"/>
        <rect class="dd-mask" x="550" y="260" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="598" y="269" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AGENT PICKS UP…</text>
        <rect class="dd-mask" x="524" y="411" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="566" y="420" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTO-RESOLVED</text>
        <rect class="dd-mask" x="535" y="476" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="583" y="485" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AGENT REPLIES,…</text>
        <rect class="dd-mask" x="296" y="417" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="346" y="426" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CUSTOMER RESPON…</text>
        <rect class="dd-mask" x="579" y="433" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="627" y="442" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WAITING ON 3RD…</text>
        <rect class="dd-mask" x="382" y="449" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="432" y="458" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3RD PARTY RESPO…</text>
        <rect class="dd-mask" x="338" y="465" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="388" y="474" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AGENT MARKS RES…</text>
        <rect class="dd-mask" x="297" y="257" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="347" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CUSTOMER REPLIE…</text>
        <rect class="dd-mask" x="354" y="635" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="644" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTO-CLOSE AFTE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="496" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: NEW">
          <rect class="dd-mask" x="424" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="128" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NEW</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: OPEN">
          <rect class="dd-mask" x="424" y="320" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="424" y="320" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="432" y="326" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="450" y="335" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OPEN</text>
          <text class="dd-wm-accent" x="568" y="378" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: SOLVED, PENDING, ON_HOLD">
          <rect class="dd-mask" x="232" y="544" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="544" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="240" y="550" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="258" y="559" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="308" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SOLVED</text>
          <rect class="dd-mask" x="424" y="544" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="544" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="550" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="559" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PENDING</text>
          <rect class="dd-mask" x="616" y="544" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="544" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="550" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="642" y="559" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="692" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ON_HOLD</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: CLOSED">
          <rect class="dd-mask" x="424" y="672" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="672" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="678" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="687" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="715" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CLOSED</text>
        </g>
        <line class="dd-rule" x1="40" y1="768" x2="920" y2="768" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="784" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="796" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="804" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="796" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="804" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Transition Rules (Enforced in Code)

```python
VALID_TRANSITIONS = {
    "new":      ["open", "pending", "solved"],
    "open":     ["pending", "on_hold", "solved"],
    "pending":  ["open", "solved"],
    "on_hold":  ["open", "solved"],
    "solved":   ["open", "closed"],
    "closed":   [],   # terminal state -- no transitions out
}

def transition_ticket(ticket, new_status, actor):
    """Transition a ticket to a new status with validation."""
    if new_status not in VALID_TRANSITIONS[ticket.status]:
        raise InvalidTransitionError(
            f"Cannot transition from {ticket.status} to {new_status}"
        )

    old_status = ticket.status

    # Handle SLA timer pause/resume
    if new_status in ("pending", "on_hold") and old_status in ("new", "open"):
        sla_pause(ticket)
    elif new_status == "open" and old_status in ("pending", "on_hold"):
        sla_resume(ticket)
    elif new_status == "solved":
        record_resolution_time(ticket)

    # Create new ticket state (immutable pattern)
    updated_ticket = {
        **ticket,
        "status": new_status,
        "updated_at": now(),
    }

    # Persist and emit event
    save_ticket(updated_ticket)
    emit_event("ticket.status_changed", {
        "ticket_id": ticket.id,
        "from": old_status,
        "to": new_status,
        "actor_id": actor.id,
        "actor_type": actor.type,
        "timestamp": now(),
    })

    return updated_ticket
```

### Auto-Close Logic

```python
# Runs as a scheduled job every 5 minutes
def auto_close_solved_tickets(org_id):
    """Close tickets that have been in 'solved' status past the auto-close window."""
    auto_close_days = get_org_setting(org_id, "auto_close_days", default=7)
    cutoff = now() - timedelta(days=auto_close_days)

    solved_tickets = query(
        "SELECT id FROM tickets WHERE org_id = %s AND status = 'solved' "
        "AND updated_at < %s LIMIT 1000",
        [org_id, cutoff]
    )

    for ticket in solved_tickets:
        transition_ticket(ticket, "closed", actor=SYSTEM_ACTOR)

# Re-open on customer reply
def handle_customer_reply(ticket, comment):
    """Re-open a solved ticket when the customer replies."""
    if ticket.status == "solved":
        transition_ticket(ticket, "open", actor=comment.author)
    elif ticket.status == "closed":
        follow_up = create_follow_up_ticket(ticket, comment)
        return follow_up
    return ticket
```

---

## Deep Dive: Routing & Assignment

### Routing Architecture

```html preview title="Routing Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Routing Architecture</title>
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
    <h1>Routing Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 844" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-3-3-title 41-ticketing-system-3-3-desc">
        <title id="41-ticketing-system-3-3-title">Routing Architecture</title>
        <desc id="41-ticketing-system-3-3-desc">Architecture diagram for Routing Architecture illustrating relationships across New Ticket Created, ROUTING ENGINE, Rule-Based Routing (IF category='billing' THEN team='billing'), Skill-Based Matching (Match ticket skill</desc>
        <defs>
          <pattern id="41-ticketing-system-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 441,240 V 252 Q 441,260 433,260 H 246 Q 238,260 238,268 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 476,240 V 276 H 472 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 511,240 V 284 Q 511,292 519,292 H 704 Q 712,292 712,300 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 242,420 V 432 Q 242,440 250,440 H 443 Q 451,440 451,448 V 516" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#41-ticketing-system-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 468,420 V 448 Q 468,456 476,456 H 480 Q 488,456 488,464 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 716,412 V 464 Q 716,472 708,472 H 533 Q 525,472 525,480 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 455,580 V 592 Q 455,600 447,600 H 240 Q 232,600 232,608 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 492,580 V 613 Q 492,616 495,616 H 495 Q 498,616 498,619 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 529,580 V 624 Q 529,632 537,632 H 726 Q 734,632 734,640 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-3-3-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 242,420 V 432 Q 242,440 250,440 H 443 Q 451,440 451,448 V 516"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: New Ticket Created">
          <rect class="dd-mask" x="396" y="48" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="48" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">New Ticket Created</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ROUTING ENGINE">
          <rect class="dd-mask" x="404" y="176" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="176" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ROUTING ENGINE</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Rule-Based Routing, Skill-Based Matching, AI-Predicted Routing">
          <rect class="dd-mask" x="144" y="336" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="144" y="336" width="188" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="152" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="166" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="238" y="375" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule-Based Routing</text>
          <text class="dd-txt-muted" x="238" y="393" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(IF category=&#x27;billing&#x27; THEN</text>
          <text class="dd-txt-muted" x="238" y="406" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">team=&#x27;billing&#x27;)</text>
          <rect class="dd-mask" x="372" y="336" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="336" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="472" y="375" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Skill-Based Matching</text>
          <text class="dd-txt-muted" x="472" y="393" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Match ticket skills to agent</text>
          <text class="dd-txt-muted" x="472" y="406" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">skills)</text>
          <rect class="dd-mask" x="612" y="344" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="344" width="200" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="620" y="350" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="634" y="359" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="712" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI-Predicted Routing</text>
          <text class="dd-txt-muted" x="712" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ML model predicts best team)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: ASSIGNMENT ENGINE">
          <rect class="dd-mask" x="400" y="516" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="400" y="516" width="160" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="408" y="522" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="424" y="531" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ASSIGNMENT ENGINE</text>
          <text class="dd-wm-accent" x="552" y="574" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Round-Robin, Load-Balanced, Priority Queue">
          <rect class="dd-mask" x="120" y="676" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="120" y="676" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="128" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="142" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="236" y="715" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Round-Robin</text>
          <text class="dd-txt-muted" x="236" y="733" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Circular rotation across available</text>
          <text class="dd-txt-muted" x="236" y="746" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">agents)</text>
          <rect class="dd-mask" x="392" y="676" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="676" width="196" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="490" y="715" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load-Balanced</text>
          <text class="dd-txt-muted" x="490" y="733" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Assign to agent with lowest</text>
          <text class="dd-txt-muted" x="490" y="746" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">current_load)</text>
          <rect class="dd-mask" x="628" y="676" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="676" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="636" y="682" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="654" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="734" y="715" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority Queue</text>
          <text class="dd-txt-muted" x="734" y="733" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Urgent first, then FIFO within</text>
          <text class="dd-txt-muted" x="734" y="746" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">priority)</text>
        </g>
        <line class="dd-rule" x1="40" y1="792" x2="920" y2="792" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="808" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="820" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="828" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="820" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="828" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Routing Rules Evaluation

```python
def evaluate_routing_rules(ticket, org_rules):
    """Evaluate routing rules in priority order. First match wins."""
    sorted_rules = sorted(org_rules, key=lambda r: r.execution_order)

    for rule in sorted_rules:
        if not rule.is_active:
            continue
        if matches_conditions(ticket, rule.conditions):
            return apply_routing_actions(ticket, rule.actions)

    # Fallback: assign to default queue
    return assign_to_default_queue(ticket)

def matches_conditions(ticket, conditions):
    """Check if a ticket matches all rule conditions."""
    for condition in conditions:
        field_value = get_field(ticket, condition["field"])
        operator = condition["operator"]
        target = condition["value"]

        if operator == "equals" and field_value != target:
            return False
        elif operator == "contains" and target not in field_value:
            return False
        elif operator == "in" and field_value not in target:
            return False
        elif operator == "regex" and not re.match(target, field_value):
            return False

    return True  # all conditions satisfied
```

### Round-Robin Assignment with Redis

```python
ROUND_ROBIN_KEY = "rr:{org_id}:{team_id}"

def assign_round_robin(ticket, team_id):
    """Assign a ticket to the next available agent using Redis-backed round-robin."""
    available_agents = get_available_agents(team_id)

    if not available_agents:
        return None  # ticket stays in queue unassigned

    agent_ids = [a.id for a in available_agents]

    # Atomic increment to get next agent index
    idx = redis.incr(ROUND_ROBIN_KEY.format(
        org_id=ticket.org_id, team_id=team_id
    ))

    selected_idx = idx % len(agent_ids)
    selected_agent = available_agents[selected_idx]

    # Check capacity
    if selected_agent.current_load >= selected_agent.max_capacity:
        # Try next agents until one has capacity
        for offset in range(1, len(agent_ids)):
            candidate_idx = (selected_idx + offset) % len(agent_ids)
            candidate = available_agents[candidate_idx]
            if candidate.current_load < candidate.max_capacity:
                return assign_to_agent(ticket, candidate)
        return None  # all agents at capacity

    return assign_to_agent(ticket, selected_agent)

def get_available_agents(team_id):
    """Get agents who are online and not at max capacity."""
    return query(
        "SELECT * FROM agents a "
        "JOIN team_members tm ON tm.agent_id = a.id "
        "WHERE tm.team_id = %s AND a.status = 'online' "
        "AND a.current_load < a.max_capacity "
        "ORDER BY a.current_load ASC",
        [team_id]
    )
```

### Skill-Based Routing

```python
def skill_based_assignment(ticket, team_id):
    """Assign ticket to agent with best skill match."""
    required_skills = infer_required_skills(ticket)
    agents = get_available_agents(team_id)

    scored_agents = []
    for agent in agents:
        # Calculate skill match score
        matched = set(agent.skills) & set(required_skills)
        skill_score = len(matched) / len(required_skills) if required_skills else 0

        # Factor in current load (prefer less busy agents)
        load_score = 1 - (agent.current_load / agent.max_capacity)

        # Composite score: 70% skill match, 30% availability
        composite = (0.7 * skill_score) + (0.3 * load_score)
        scored_agents.append((agent, composite))

    scored_agents.sort(key=lambda x: x[1], reverse=True)

    if scored_agents and scored_agents[0][1] > 0.3:
        return assign_to_agent(ticket, scored_agents[0][0])

    # Fallback to round-robin if no good skill match
    return assign_round_robin(ticket, team_id)

def infer_required_skills(ticket):
    """Derive required skills from ticket metadata and content."""
    skills = []

    if ticket.category:
        skills.append(ticket.category)
    if ticket.channel == "chat":
        skills.append("live_chat")
    if ticket.custom_fields.get("product"):
        skills.append(ticket.custom_fields["product"])
    if ticket.priority == "urgent":
        skills.append("escalation_handling")

    # AI-predicted skills from ticket content
    ai_skills = ml_service.predict_skills(ticket.subject, ticket.description)
    skills.extend(ai_skills)

    return list(set(skills))
```

### Escalation Rules

```
Escalation Matrix:
+----------------------------+------------------+------------------+-------------------+
| Condition                  | Escalation Level | Action           | Notify            |
+----------------------------+------------------+------------------+-------------------+
| SLA 50% elapsed,           | Level 1          | Bump priority    | Assigned agent    |
| no first response          |                  | to "high"        | via push + email  |
+----------------------------+------------------+------------------+-------------------+
| SLA 75% elapsed,           | Level 2          | Reassign to      | Team lead via     |
| no first response          |                  | team lead        | Slack + push      |
+----------------------------+------------------+------------------+-------------------+
| SLA breached (100%),       | Level 3          | Assign to        | Manager via       |
| first response             |                  | manager          | PagerDuty         |
+----------------------------+------------------+------------------+-------------------+
| SLA 50% elapsed,           | Level 1          | Highlight in     | Assigned agent    |
| no resolution              |                  | agent dashboard  |                   |
+----------------------------+------------------+------------------+-------------------+
| SLA breached,              | Level 3          | Escalate to      | VP Support via    |
| resolution (urgent ticket) |                  | senior engineer  | PagerDuty         |
+----------------------------+------------------+------------------+-------------------+
| Customer replied 3+ times, | Frustration      | Auto-bump        | Team lead         |
| no agent response          | escalation       | priority         |                   |
+----------------------------+------------------+------------------+-------------------+
```

---

## Deep Dive: SLA Management

### SLA Policy Matching

```python
def match_sla_policy(ticket, org_policies):
    """Match a ticket to the highest-priority applicable SLA policy."""
    sorted_policies = sorted(org_policies, key=lambda p: p.priority, reverse=True)

    for policy in sorted_policies:
        if not policy.is_active:
            continue
        if sla_conditions_match(ticket, policy.conditions):
            return policy

    return None  # no SLA applies (use org default if exists)

def sla_conditions_match(ticket, conditions):
    """Check if ticket matches SLA policy conditions."""
    # conditions: {"priority": ["urgent", "high"], "channel": ["email"], "tags": ["vip"]}
    for field, values in conditions.items():
        ticket_value = getattr(ticket, field, None)
        if ticket_value is None:
            return False
        # Handle array fields (tags)
        if isinstance(ticket_value, list):
            if not set(values) & set(ticket_value):
                return False
        elif ticket_value not in values:
            return False
    return True
```

### Business Hours Calculation

```python
def calculate_due_time(start_time, target_minutes, business_hours_config):
    """
    Calculate SLA due time respecting business hours.

    business_hours_config example:
    {
        "timezone": "America/New_York",
        "schedule": {
            "monday":    {"start": "09:00", "end": "17:00"},
            "tuesday":   {"start": "09:00", "end": "17:00"},
            "wednesday": {"start": "09:00", "end": "17:00"},
            "thursday":  {"start": "09:00", "end": "17:00"},
            "friday":    {"start": "09:00", "end": "17:00"},
            "saturday":  null,
            "sunday":    null
        },
        "holidays": ["2026-01-01", "2026-12-25"]
    }
    """
    tz = pytz.timezone(business_hours_config["timezone"])
    current = start_time.astimezone(tz)
    remaining_minutes = target_minutes

    while remaining_minutes > 0:
        day_name = current.strftime("%A").lower()
        schedule = business_hours_config["schedule"].get(day_name)
        date_str = current.strftime("%Y-%m-%d")

        # Skip holidays and non-business days
        if schedule is None or date_str in business_hours_config.get("holidays", []):
            current = next_business_day_start(current, business_hours_config)
            continue

        biz_start = parse_time(schedule["start"], current.date(), tz)
        biz_end = parse_time(schedule["end"], current.date(), tz)

        # If before business hours, jump to start
        if current < biz_start:
            current = biz_start

        # If after business hours, jump to next day
        if current >= biz_end:
            current = next_business_day_start(current, business_hours_config)
            continue

        # Calculate available minutes today
        available = (biz_end - current).total_seconds() / 60

        if remaining_minutes <= available:
            return current + timedelta(minutes=remaining_minutes)

        remaining_minutes -= available
        current = next_business_day_start(current, business_hours_config)

    return current
```

### SLA Timer with Pause/Resume

```python
def sla_pause(ticket):
    """Pause SLA timer when ticket enters pending or on_hold status."""
    return {
        **ticket,
        "sla_paused_at": now(),
    }

def sla_resume(ticket):
    """Resume SLA timer when ticket returns to open status."""
    if ticket.sla_paused_at is None:
        return ticket

    paused_duration = now() - ticket.sla_paused_at
    total_paused = ticket.sla_paused_duration + paused_duration

    # Extend due dates by the paused duration
    updated = {
        **ticket,
        "sla_paused_at": None,
        "sla_paused_duration": total_paused,
    }

    if ticket.first_response_due and not ticket.first_response_at:
        updated["first_response_due"] = ticket.first_response_due + paused_duration

    if ticket.resolution_due:
        updated["resolution_due"] = ticket.resolution_due + paused_duration

    return updated
```

### SLA Monitor Service

```python
# Runs continuously, checking SLA deadlines
class SLAMonitor:
    """
    Polls for tickets approaching or past SLA deadlines.
    Runs every 30 seconds to ensure < 1 minute detection latency.
    """

    def check_approaching_breaches(self):
        """Find tickets approaching SLA breach (within escalation thresholds)."""
        thresholds = [
            (0.50, "sla_50_percent"),
            (0.75, "sla_75_percent"),
            (1.00, "sla_breached"),
        ]

        for fraction, event_type in thresholds:
            # First response SLA
            at_risk_tickets = query("""
                SELECT t.* FROM tickets t
                WHERE t.status IN ('new', 'open')
                  AND t.first_response_at IS NULL
                  AND t.first_response_due IS NOT NULL
                  AND t.sla_paused_at IS NULL
                  AND t.first_response_due - (
                      (t.first_response_due - t.created_at) * (1 - %s)
                  ) <= NOW()
                  AND NOT EXISTS (
                      SELECT 1 FROM sla_escalations se
                      WHERE se.ticket_id = t.id AND se.threshold = %s
                  )
                LIMIT 500
            """, [fraction, event_type])

            for ticket in at_risk_tickets:
                self.handle_escalation(ticket, "first_response", fraction, event_type)

    def handle_escalation(self, ticket, sla_type, fraction, event_type):
        """Apply escalation action based on threshold."""
        if fraction >= 1.0:
            # SLA breached -- record breach
            create_sla_breach(ticket, sla_type)
            emit_event("sla.breached", {
                "ticket_id": ticket.id,
                "breach_type": sla_type,
                "org_id": ticket.org_id,
            })

        # Record that we handled this threshold (prevent duplicate alerts)
        record_escalation(ticket.id, event_type)

        # Execute escalation actions from org config
        escalation_config = get_escalation_config(ticket.org_id, fraction)
        for action in escalation_config.actions:
            execute_escalation_action(ticket, action)
```

### SLA Dashboard Data

```
SLA Compliance Dashboard:
+------------------------------------------------------+
|  SLA Compliance - Last 30 Days                       |
+------------------------------------------------------+
|                                                      |
|  First Response SLA                                  |
|  ┌────────────────────────────────────────────────┐  |
|  │ ████████████████████████████████████░░░░ 91.2% │  |
|  └────────────────────────────────────────────────┘  |
|  Target: 95%  |  Breached: 879 / 10,000              |
|                                                      |
|  Resolution SLA                                      |
|  ┌────────────────────────────────────────────────┐  |
|  │ ██████████████████████████████████████░░ 94.5%  │  |
|  └────────────────────────────────────────────────┘  |
|  Target: 90%  |  Breached: 550 / 10,000              |
|                                                      |
|  By Priority:                                        |
|  +----------+--------+-----------+--------+          |
|  | Priority | Target | Achieved  | Status |          |
|  +----------+--------+-----------+--------+          |
|  | Urgent   | 30 min | 28 min    | PASS   |          |
|  | High     | 1 hr   | 52 min    | PASS   |          |
|  | Normal   | 4 hr   | 4.2 hr    | FAIL   |          |
|  | Low      | 8 hr   | 5.1 hr    | PASS   |          |
|  +----------+--------+-----------+--------+          |
+------------------------------------------------------+
```

---

## Deep Dive: Multi-Channel Intake

### Channel Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                    MULTI-CHANNEL INTAKE                          │
│                                                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │  EMAIL   │  │   CHAT   │  │ WEB FORM │  │   API    │       │
│  │          │  │          │  │          │  │          │       │
│  │ SMTP/    │  │ WebSocket│  │ REST     │  │ REST/    │       │
│  │ IMAP     │  │ Session  │  │ POST     │  │ Webhook  │       │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘       │
│       │             │             │             │              │
│       v             v             v             v              │
│  ┌──────────────────────────────────────────────────────┐      │
│  │           CHANNEL NORMALIZER                         │      │
│  │                                                      │      │
│  │  - Extract subject, body, sender, attachments        │      │
│  │  - Detect language                                   │      │
│  │  - Map to unified ticket schema                      │      │
│  │  - Deduplicate (email Message-ID, idempotency keys)  │      │
│  │  - Match to existing ticket (threading)              │      │
│  └──────────────────────┬───────────────────────────────┘      │
│                         │                                       │
│                         v                                       │
│              ┌─────────────────────┐                           │
│              │  TICKET SERVICE     │                           │
│              │  (create or update)  │                           │
│              └─────────────────────┘                           │
└──────────────────────────────────────────────────────────────────┘
```

### Email-to-Ticket Processing

```python
class EmailProcessor:
    """
    Processes inbound emails into tickets.

    Email routing: Each tenant gets a support address like
    support@{subdomain}.ticketsystem.com
    Inbound emails are received via webhook from an email provider
    (SendGrid, Mailgun, AWS SES).
    """

    def process_inbound_email(self, raw_email):
        """Parse raw email and create or update a ticket."""
        parsed = self.parse_email(raw_email)

        # Determine tenant from recipient address
        org = self.resolve_org(parsed.to_address)
        if org is None:
            return  # bounce or ignore

        # Check if this is a reply to an existing ticket
        existing_ticket = self.find_existing_ticket(parsed, org.id)

        if existing_ticket:
            return self.add_reply_to_ticket(existing_ticket, parsed)

        return self.create_ticket_from_email(org, parsed)

    def parse_email(self, raw_email):
        """Extract structured data from raw email."""
        return {
            "message_id": extract_header("Message-ID"),
            "in_reply_to": extract_header("In-Reply-To"),
            "references": extract_header("References"),
            "from_address": extract_header("From"),
            "from_name": extract_name("From"),
            "to_address": extract_header("To"),
            "subject": extract_header("Subject"),
            "body_text": extract_text_body(raw_email),
            "body_html": extract_html_body(raw_email),
            "attachments": extract_attachments(raw_email),
            "received_at": now(),
        }

    def find_existing_ticket(self, parsed, org_id):
        """Thread email into existing ticket via Message-ID references."""
        # Check In-Reply-To header
        if parsed["in_reply_to"]:
            ticket = find_ticket_by_message_id(org_id, parsed["in_reply_to"])
            if ticket:
                return ticket

        # Check References header chain
        if parsed["references"]:
            for ref in reversed(parsed["references"].split()):
                ticket = find_ticket_by_message_id(org_id, ref.strip())
                if ticket:
                    return ticket

        # Fallback: check subject line for ticket ID pattern [#12345]
        ticket_id_match = re.search(r'\[#(\d+)\]', parsed["subject"])
        if ticket_id_match:
            return find_ticket_by_external_id(org_id, ticket_id_match.group(1))

        return None

    def create_ticket_from_email(self, org, parsed):
        """Create a new ticket from an inbound email."""
        customer = find_or_create_customer(org.id, parsed["from_address"], parsed["from_name"])

        attachments = []
        for att in parsed["attachments"]:
            url = upload_to_object_storage(att["filename"], att["content"], att["content_type"])
            attachments.append({
                "filename": att["filename"],
                "url": url,
                "size": len(att["content"]),
                "content_type": att["content_type"],
            })

        ticket = create_ticket({
            "org_id": org.id,
            "subject": strip_re_fwd(parsed["subject"]),
            "channel": "email",
            "source_ref": parsed["message_id"],
            "requester_id": customer.id,
            "priority": "normal",  # may be overridden by automation
        })

        add_comment({
            "ticket_id": ticket.id,
            "author_id": customer.id,
            "author_type": "customer",
            "body": parsed["body_text"],
            "body_html": parsed["body_html"],
            "message_id": parsed["message_id"],
            "attachments": attachments,
            "is_internal": False,
        })

        return ticket
```

### Chat-to-Ticket Conversion

```python
def convert_chat_to_ticket(chat_session):
    """
    Convert a completed chat session into a ticket for follow-up.
    Called when:
    1. Chat agent cannot resolve in real-time
    2. Chat session ends without resolution
    3. Customer requests email follow-up
    """
    transcript = build_chat_transcript(chat_session.messages)

    ticket = create_ticket({
        "org_id": chat_session.org_id,
        "subject": chat_session.topic or f"Chat conversation on {chat_session.started_at}",
        "channel": "chat",
        "source_ref": chat_session.id,
        "requester_id": chat_session.customer_id,
        "assignee_id": chat_session.agent_id,  # keep same agent
        "priority": "normal",
    })

    # Add full transcript as first comment
    add_comment({
        "ticket_id": ticket.id,
        "author_type": "system",
        "body": transcript,
        "is_internal": False,
    })

    # Add internal note with chat metadata
    add_comment({
        "ticket_id": ticket.id,
        "author_type": "system",
        "body": (
            f"Converted from chat session {chat_session.id}.\n"
            f"Duration: {chat_session.duration_minutes} min\n"
            f"Messages exchanged: {len(chat_session.messages)}\n"
            f"Customer sentiment: {chat_session.sentiment}"
        ),
        "is_internal": True,
    })

    return ticket
```

### Channel Unification Rules

```
Channel Unification:
+------------------+---------------------+----------------------------+
| Channel          | Ticket Creation     | Threading                   |
+------------------+---------------------+----------------------------+
| Email            | Auto-create on      | In-Reply-To / References    |
|                  | new inbound email   | headers; [#ID] in subject   |
+------------------+---------------------+----------------------------+
| Chat             | Agent converts, or  | Chat session ID links       |
|                  | auto on timeout     | to ticket source_ref        |
+------------------+---------------------+----------------------------+
| Web Form         | Immediate creation  | Customer email used to      |
|                  | on submit           | link to existing customer   |
+------------------+---------------------+----------------------------+
| API              | POST /api/v1/tickets| Idempotency key prevents    |
|                  | from client system  | duplicates; external_id     |
+------------------+---------------------+----------------------------+
| Social Media     | Webhook from        | Platform thread ID          |
| (Twitter, FB)    | social monitoring   | tracks conversation         |
+------------------+---------------------+----------------------------+

De-duplication Strategy:
  1. Email: Message-ID is globally unique → store in comments.message_id
  2. API: Client sends Idempotency-Key header → store in Redis (TTL 24h)
  3. Web Form: Rate limit per customer email (max 5/minute)
  4. Chat: One ticket per chat session ID
```

---

## Deep Dive: Real-Time Collaboration

### Agent Collision Detection

```
Problem: Two agents open the same ticket simultaneously.
         Both type responses. One overwrites the other's work.

Solution: Real-time presence + optimistic locking

┌──────────────┐                    ┌──────────────┐
│   Agent A    │                    │   Agent B    │
│   (Chrome)   │                    │   (Firefox)  │
└──────┬───────┘                    └──────┬───────┘
       │                                    │
       │  Open ticket #123                  │
       │  ─────────────────>                │
       │                     WebSocket      │
       │  <── presence: "Agent A viewing"   │
       │                                    │
       │                          Open ticket #123
       │                          ─────────────────>
       │                                    │
       │  <── presence: "Agent B viewing"   │
       │  ┌──────────────────────┐          │
       │  │ ⚠ Agent B is also   │          │
       │  │ viewing this ticket  │          │
       │  └──────────────────────┘          │
       │                                    │
       │  Start typing reply                │
       │  ─────────────────>                │
       │                                    │
       │  <── "Agent A is typing..."        │
       │                          ┌─────────────────────┐
       │                          │ ⚠ Agent A is typing │
       │                          │   a reply...        │
       │                          └─────────────────────┘
```

### WebSocket Event System

```python
# WebSocket event types for real-time collaboration
EVENTS = {
    # Ticket updates (broadcast to all viewers)
    "ticket.updated":       "Ticket fields changed",
    "ticket.status_changed": "Status transition",
    "ticket.assigned":       "New assignee",

    # Comment events
    "comment.added":        "New comment on ticket",
    "comment.edited":       "Comment text modified",

    # Presence events (per-ticket)
    "presence.viewing":     "Agent opened this ticket",
    "presence.left":        "Agent closed this ticket",
    "presence.typing":      "Agent is composing a reply",
    "presence.stopped_typing": "Agent stopped typing",

    # SLA events
    "sla.warning":          "SLA approaching breach",
    "sla.breached":         "SLA has been breached",

    # Queue events
    "queue.new_ticket":     "New ticket in agent's queue",
    "queue.ticket_removed": "Ticket removed from queue",
}

class TicketWebSocketManager:
    """Manages real-time events for ticket collaboration."""

    def __init__(self):
        self.redis_pubsub = Redis()

    def subscribe_to_ticket(self, agent_id, ticket_id, ws_connection):
        """Subscribe an agent to real-time updates for a ticket."""
        channel = f"ticket:{ticket_id}"

        # Publish presence event
        self.redis_pubsub.publish(channel, json.dumps({
            "type": "presence.viewing",
            "agent_id": agent_id,
            "agent_name": get_agent_name(agent_id),
            "timestamp": now().isoformat(),
        }))

        # Track active viewers in Redis sorted set (score = timestamp)
        self.redis_pubsub.zadd(
            f"viewers:{ticket_id}",
            {str(agent_id): time.time()}
        )

        # Subscribe connection to channel
        self.redis_pubsub.subscribe(channel, callback=ws_connection.send)

    def broadcast_ticket_update(self, ticket_id, event_type, payload):
        """Broadcast an event to all agents viewing a ticket."""
        channel = f"ticket:{ticket_id}"
        self.redis_pubsub.publish(channel, json.dumps({
            "type": event_type,
            **payload,
            "timestamp": now().isoformat(),
        }))

    def get_active_viewers(self, ticket_id):
        """Get list of agents currently viewing a ticket."""
        cutoff = time.time() - 300  # 5-minute heartbeat timeout
        return self.redis_pubsub.zrangebyscore(
            f"viewers:{ticket_id}", cutoff, "+inf"
        )
```

### Internal Notes and @Mentions

```python
def add_comment_with_mentions(ticket_id, author_id, body, is_internal):
    """Add a comment, extract @mentions, and notify mentioned agents."""
    # Extract @mentions from comment body
    mentions = extract_mentions(body)  # returns list of agent IDs

    comment = add_comment({
        "ticket_id": ticket_id,
        "author_id": author_id,
        "author_type": "agent",
        "body": body,
        "is_internal": is_internal,
        "mentions": mentions,
    })

    # Notify mentioned agents
    for agent_id in mentions:
        send_notification(agent_id, {
            "type": "mention",
            "message": f"You were mentioned in ticket #{ticket_id}",
            "ticket_id": ticket_id,
            "comment_id": comment.id,
            "mentioned_by": author_id,
        })

        # Auto-add as follower
        add_follower(ticket_id, agent_id)

    # Notify all followers of the ticket
    followers = get_followers(ticket_id)
    for follower_id in followers:
        if follower_id != author_id:
            send_notification(follower_id, {
                "type": "new_comment",
                "ticket_id": ticket_id,
                "comment_id": comment.id,
                "is_internal": is_internal,
            })

    return comment

def extract_mentions(body):
    """Extract @mentioned agents from comment text."""
    # Pattern: @[Agent Name](agent:123)
    pattern = r'@\[([^\]]+)\]\(agent:(\d+)\)'
    matches = re.findall(pattern, body)
    return [int(agent_id) for _, agent_id in matches]
```

---

## Deep Dive: Knowledge Base & Self-Service

### Knowledge Base Architecture

```
┌──────────────────────────────────────────────────────────┐
│                 CUSTOMER PORTAL                          │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │ Search Bar   │  │  Article     │  │  Submit       │  │
│  │              │  │  Browser     │  │  Ticket       │  │
│  │ "How do I    │  │              │  │              │  │
│  │  reset my    │  │ Categories:  │  │  (shown only  │  │
│  │  password?"  │  │ - Getting    │  │  if articles  │  │
│  │              │  │   Started    │  │  don't solve  │  │
│  │              │  │ - Billing    │  │  the issue)   │  │
│  │              │  │ - API Docs   │  │              │  │
│  └──────┬───────┘  └──────────────┘  └───────────────┘  │
│         │                                                │
│         v                                                │
│  ┌──────────────────────────────────────────────────┐    │
│  │         AI-POWERED SEARCH & SUGGESTIONS          │    │
│  │                                                  │    │
│  │  1. Keyword search (Elasticsearch)               │    │
│  │  2. Semantic search (vector embeddings)          │    │
│  │  3. Rank by relevance + view count + helpfulness │    │
│  │  4. Track deflection (customer did NOT submit    │    │
│  │     a ticket after viewing article)              │    │
│  └──────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────┘
```

### Article Suggestion for Agents

```python
def suggest_articles_for_ticket(ticket):
    """
    Suggest relevant knowledge base articles for an open ticket.
    Used by agents to quickly find solutions and by the customer portal
    to deflect tickets before submission.
    """
    # Build search query from ticket content
    query_text = f"{ticket.subject} {ticket.description}"

    # Hybrid search: keyword + semantic
    keyword_results = elasticsearch.search(
        index=f"articles_{ticket.org_id}",
        query={
            "bool": {
                "must": [
                    {"multi_match": {
                        "query": query_text,
                        "fields": ["title^3", "body"],
                        "type": "best_fields"
                    }},
                    {"term": {"status": "published"}}
                ]
            }
        },
        size=10
    )

    # Semantic search using embeddings
    query_embedding = embedding_model.encode(query_text)
    vector_results = pgvector.query(
        "SELECT id, title, 1 - (embedding <=> %s) AS similarity "
        "FROM articles WHERE org_id = %s AND status = 'published' "
        "ORDER BY embedding <=> %s LIMIT 10",
        [query_embedding, ticket.org_id, query_embedding]
    )

    # Merge and re-rank results
    combined = merge_results(keyword_results, vector_results)
    reranked = rerank_by_helpfulness(combined)

    return reranked[:5]

def track_deflection(customer_id, article_id, org_id):
    """
    Track when a customer views an article and does NOT submit a ticket.
    Called when customer leaves the help center without creating a ticket.
    """
    record_event("article.deflection", {
        "customer_id": customer_id,
        "article_id": article_id,
        "org_id": org_id,
        "timestamp": now(),
    })

    increment_counter(f"article:{article_id}:deflections")
```

### Deflection Metrics

```
Knowledge Base Effectiveness:
+------------------------------------------------------+
|  Deflection Rate: 34.2% (target: 30%)               |
|  ──────────────────────────────────────              |
|                                                      |
|  Top Deflecting Articles (this month):               |
|  +----+-------------------------------+--------+----+
|  | #  | Article Title                 | Views  | Defl|
|  +----+-------------------------------+--------+----+
|  | 1  | How to reset your password    | 12,400 | 62% |
|  | 2  | Billing FAQ                   |  8,200 | 48% |
|  | 3  | API rate limits explained     |  5,100 | 55% |
|  | 4  | Connecting your email account |  4,800 | 41% |
|  | 5  | Troubleshooting login issues  |  4,200 | 37% |
|  +----+-------------------------------+--------+----+
|                                                      |
|  Articles Needing Improvement (low helpfulness):     |
|  +----+-------------------------------+--------+----+
|  | #  | Article Title                 | Helpful| Defl|
|  +----+-------------------------------+--------+----+
|  | 1  | Setting up SSO                |   22%  | 11% |
|  | 2  | Data export guide             |   31%  | 15% |
|  | 3  | Webhook configuration         |   28%  | 13% |
|  +----+-------------------------------+--------+----+
+------------------------------------------------------+
```

---

## Deep Dive: AI/ML Integration

### AI Pipeline for Ticket Processing

```html preview title="AI Pipeline for Ticket Processing"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Pipeline for Ticket Processing</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>AI Pipeline for Ticket Processing</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 504" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-4-4-title 41-ticketing-system-4-4-desc">
        <title id="41-ticketing-system-4-4-title">AI Pipeline for Ticket Processing</title>
        <desc id="41-ticketing-system-4-4-desc">Architecture diagram for AI Pipeline for Ticket Processing illustrating relationships across New Ticket, AI ENRICHMENT PIPELINE, CLASSIFIER Priority: urgent/high/normal/low Category: billing/technical/account/feature, SE</desc>
        <defs>
          <pattern id="41-ticketing-system-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 129 Q 480,132 483,132 H 483 Q 486,132 486,135 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#41-ticketing-system-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,240 V 252 Q 444,260 436,260 H 256 Q 248,260 248,268 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 490,240 V 268 Q 490,276 498,276 H 508 Q 516,276 516,284 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 536,240 V 284 Q 536,292 544,292 H 740 Q 748,292 748,300 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-4-4-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 129 Q 480,132 483,132 H 483 Q 486,132 486,135 V 176"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: New Ticket">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">New Ticket</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: AI ENRICHMENT PIPELINE">
          <rect class="dd-mask" x="384" y="176" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="176" width="196" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="482" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI ENRICHMENT PIPELINE</text>
          <text class="dd-wm-accent" x="572" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: CLASSIFIER, SENTIMENT ANALYZER, LANGUAGE DETECTOR">
          <rect class="dd-mask" x="132" y="336" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="132" y="336" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="140" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="154" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="248" y="375" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CLASSIFIER</text>
          <text class="dd-txt-muted" x="248" y="393" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Priority: urgent/high/normal/low ·</text>
          <text class="dd-txt-muted" x="248" y="406" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Category: billing/technical/account…</text>
          <rect class="dd-mask" x="404" y="336" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="336" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="342" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="516" y="375" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SENTIMENT ANALYZER</text>
          <text class="dd-txt-muted" x="516" y="393" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">positive/neutral/negative/angry ·</text>
          <text class="dd-txt-muted" x="516" y="406" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Confidence: 0.0 - 1.0</text>
          <rect class="dd-mask" x="668" y="344" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="668" y="344" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="676" y="350" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="690" y="359" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="748" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LANGUAGE DETECTOR</text>
          <text class="dd-txt-muted" x="748" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">en/es/fr/de/ja/zh/...</text>
        </g>
        <line class="dd-rule" x1="40" y1="452" x2="920" y2="452" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="468" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="480" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="480" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Auto-Classification

```python
class TicketClassifier:
    """
    Classifies tickets by priority and category using a fine-tuned model.
    Trained on historical ticket data with agent-assigned labels.
    """

    def classify(self, ticket):
        """Classify a ticket's priority and category."""
        text = f"{ticket.subject}\n\n{ticket.description}"

        # Priority classification
        priority_result = self.priority_model.predict(text)
        # Category classification
        category_result = self.category_model.predict(text)

        return {
            "ai_priority": priority_result.label,
            "ai_priority_confidence": priority_result.confidence,
            "ai_category": category_result.label,
            "ai_category_confidence": category_result.confidence,
        }

    def auto_apply(self, ticket, classification):
        """
        Auto-apply classification only if confidence exceeds threshold.
        Otherwise, suggest to the agent.
        """
        updates = {}

        if classification["ai_priority_confidence"] > 0.85:
            updates["priority"] = classification["ai_priority"]

        if classification["ai_category_confidence"] > 0.80:
            updates["category"] = classification["ai_category"]

        if updates:
            update_ticket(ticket.id, updates)
            log_audit("ai_auto_classified", ticket.id, updates)

        return updates
```

### Suggested Responses with LLM

```python
def generate_suggested_response(ticket, comments):
    """
    Generate a draft response for the agent using an LLM.
    Agent must review and approve before sending.
    """
    # Retrieve context
    similar_tickets = find_similar_resolved_tickets(ticket, limit=3)
    relevant_articles = suggest_articles_for_ticket(ticket)

    # Build prompt
    prompt = f"""You are a customer support agent for {ticket.org_name}.

Customer Ticket:
Subject: {ticket.subject}
Description: {ticket.description}
Priority: {ticket.priority}
Category: {ticket.category}

Conversation History:
{format_comments(comments)}

Similar Resolved Tickets:
{format_similar_tickets(similar_tickets)}

Relevant Knowledge Base Articles:
{format_articles(relevant_articles)}

Draft a helpful, professional response to the customer.
Be empathetic, concise, and provide actionable next steps.
Do not make up information not found in the knowledge base or ticket history.
"""

    response = llm.generate(
        prompt=prompt,
        max_tokens=500,
        temperature=0.3,  # low temperature for consistency
    )

    return {
        "suggested_response": response.text,
        "sources": {
            "similar_tickets": [t.id for t in similar_tickets],
            "articles": [a.id for a in relevant_articles],
        },
        "confidence": response.confidence,
    }
```

### Chatbot Handoff to Agent

```python
def chatbot_handoff_decision(conversation):
    """
    Decide whether the chatbot should hand off to a human agent.

    Handoff triggers:
    1. Customer explicitly asks for a human
    2. Sentiment turns negative (anger/frustration detected)
    3. Chatbot confidence drops below threshold for 2+ turns
    4. Conversation exceeds max turns without resolution
    5. Topic is in "always handoff" list (billing disputes, legal)
    """
    reasons = []

    # Check explicit request
    last_message = conversation.messages[-1].text.lower()
    human_keywords = ["speak to a human", "real person", "agent", "representative"]
    if any(kw in last_message for kw in human_keywords):
        reasons.append("customer_requested_human")

    # Check sentiment
    sentiment = analyze_sentiment(last_message)
    if sentiment.label in ("angry", "frustrated") and sentiment.confidence > 0.7:
        reasons.append("negative_sentiment")

    # Check bot confidence
    low_confidence_turns = sum(
        1 for m in conversation.messages[-3:]
        if m.author_type == "bot" and m.confidence < 0.5
    )
    if low_confidence_turns >= 2:
        reasons.append("low_bot_confidence")

    # Check turn count
    if len(conversation.messages) > 10:
        reasons.append("max_turns_exceeded")

    # Check always-handoff topics
    always_handoff = ["billing_dispute", "account_cancellation", "legal"]
    if conversation.detected_topic in always_handoff:
        reasons.append("mandatory_handoff_topic")

    should_handoff = len(reasons) > 0

    if should_handoff:
        ticket = convert_chat_to_ticket(conversation)
        notify_agent_of_handoff(ticket, reasons)

    return {"handoff": should_handoff, "reasons": reasons}
```

---

## Deep Dive: Reporting & Analytics

### Core Metrics

```
Agent Performance Dashboard:
+----------------------------------------------------------------------+
|                                                                      |
|  Agent: Sarah Chen    |    Period: Last 7 Days    |    Team: Billing  |
|                                                                      |
|  ┌─────────────────────┐  ┌─────────────────────┐                   |
|  │ Tickets Resolved    │  │ First Response Time  │                   |
|  │       142           │  │     23 min (avg)     │                   |
|  │  ▲ 12% vs last week │  │  ▼ 15% vs last week │                   |
|  └─────────────────────┘  └─────────────────────┘                   |
|                                                                      |
|  ┌─────────────────────┐  ┌─────────────────────┐                   |
|  │ CSAT Score          │  │ SLA Compliance       │                   |
|  │     4.6 / 5.0       │  │       97.2%          │                   |
|  │  ████████████████░░  │  │  ████████████████░░  │                   |
|  └─────────────────────┘  └─────────────────────┘                   |
|                                                                      |
|  Resolution Time Distribution:                                       |
|  < 1 hr  ████████████████████  45%                                   |
|  1-4 hr  ████████████         28%                                    |
|  4-8 hr  ██████               15%                                    |
|  8-24 hr ███                   8%                                    |
|  > 24 hr ██                    4%                                    |
|                                                                      |
+----------------------------------------------------------------------+
```

### CSAT Survey System

```python
def send_csat_survey(ticket):
    """
    Send a CSAT survey after ticket resolution.
    Triggered when ticket transitions to 'solved' status.
    """
    # Don't send for internal tickets or merged tickets
    if ticket.merged_into_id or ticket.channel == "internal":
        return

    # Rate limit: max 1 survey per customer per 7 days
    recent_survey = find_recent_survey(ticket.requester_id, days=7)
    if recent_survey:
        return

    survey = create_survey({
        "ticket_id": ticket.id,
        "org_id": ticket.org_id,
        "requester_id": ticket.requester_id,
        "assignee_id": ticket.assignee_id,
        "question": "How would you rate the support you received?",
        "scale": "good_bad",  # simple good/bad or 1-5 scale
        "sent_at": now(),
        "expires_at": now() + timedelta(days=7),
    })

    send_notification(ticket.requester_id, {
        "type": "csat_survey",
        "channel": ticket.channel,
        "survey_id": survey.id,
        "ticket_id": ticket.id,
    })

def record_csat_response(survey_id, rating, comment):
    """Record a CSAT response and update ticket + agent metrics."""
    survey = get_survey(survey_id)

    if survey.expires_at < now():
        raise SurveyExpiredError()

    update_survey(survey_id, {
        "rating": rating,
        "comment": comment,
        "responded_at": now(),
    })

    # Update ticket satisfaction field
    satisfaction = "good" if rating >= 4 else "bad"
    update_ticket(survey.ticket_id, {"satisfaction": satisfaction})

    # Update agent rolling CSAT score
    update_agent_csat(survey.assignee_id, rating)

    # If negative, trigger alert for team lead
    if rating <= 2:
        alert_team_lead(survey.assignee_id, survey.ticket_id, rating, comment)
```

### Queue Health Monitoring

```
Queue Health Dashboard:
+----------------------------------------------------------------------+
|                                                                      |
|  Queue Overview (Real-Time)                                          |
|                                                                      |
|  +------------------+--------+--------+--------+---------+---------+ |
|  | Queue            | Open   | New    | Avg    | SLA At  | Agents  | |
|  |                  | Tickets| (1hr)  | Wait   | Risk    | Online  | |
|  +------------------+--------+--------+--------+---------+---------+ |
|  | Billing          |   45   |   12   | 18 min |    3    |   8/12  | |
|  | Technical        |   89   |   23   | 42 min |   11    |  15/20  | |
|  | Account Access   |   23   |    8   |  8 min |    0    |   5/6   | |
|  | Enterprise       |   12   |    2   |  5 min |    0    |   4/4   | |
|  | General          |   67   |   18   | 35 min |    7    |  10/15  | |
|  +------------------+--------+--------+--------+---------+---------+ |
|  | TOTAL            |  236   |   63   | 28 min |   21    |  42/57  | |
|  +------------------+--------+--------+--------+---------+---------+ |
|                                                                      |
|  Alerts:                                                             |
|  [CRIT] Technical queue: 11 tickets at SLA risk (need 5 more agents) |
|  [WARN] General queue: Avg wait time exceeds 30-min threshold        |
|  [OK]   Enterprise queue: All SLAs on track                          |
|                                                                      |
+----------------------------------------------------------------------+
```

### Analytics Query Patterns

```sql
-- SLA compliance rate by team (last 30 days)
SELECT
    t2.name AS team_name,
    COUNT(*) AS total_tickets,
    COUNT(CASE WHEN tk.first_response_at <= tk.first_response_due
               THEN 1 END) AS first_response_met,
    COUNT(CASE WHEN tk.resolved_at <= tk.resolution_due
               THEN 1 END) AS resolution_met,
    ROUND(
        COUNT(CASE WHEN tk.first_response_at <= tk.first_response_due
                   THEN 1 END)::NUMERIC / COUNT(*) * 100, 1
    ) AS first_response_pct,
    ROUND(
        COUNT(CASE WHEN tk.resolved_at <= tk.resolution_due
                   THEN 1 END)::NUMERIC / COUNT(*) * 100, 1
    ) AS resolution_pct
FROM tickets tk
JOIN teams t2 ON t2.id = tk.team_id
WHERE tk.org_id = :org_id
  AND tk.created_at >= NOW() - INTERVAL '30 days'
  AND tk.status IN ('solved', 'closed')
GROUP BY t2.name
ORDER BY first_response_pct ASC;

-- Agent leaderboard (tickets resolved, CSAT, response time)
SELECT
    a.name AS agent_name,
    COUNT(tk.id) AS tickets_resolved,
    AVG(EXTRACT(EPOCH FROM (tk.first_response_at - tk.created_at)) / 60)
        AS avg_first_response_min,
    AVG(EXTRACT(EPOCH FROM (tk.resolved_at - tk.created_at)) / 60)
        AS avg_resolution_min,
    AVG(s.rating) AS avg_csat,
    COUNT(CASE WHEN tk.first_response_at <= tk.first_response_due
               THEN 1 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100
        AS sla_compliance_pct
FROM agents a
JOIN tickets tk ON tk.assignee_id = a.id
LEFT JOIN surveys s ON s.ticket_id = tk.id AND s.rating IS NOT NULL
WHERE a.org_id = :org_id
  AND tk.resolved_at >= NOW() - INTERVAL '7 days'
GROUP BY a.id, a.name
ORDER BY tickets_resolved DESC;

-- Ticket volume trend (hourly, for capacity planning)
SELECT
    DATE_TRUNC('hour', created_at) AS hour,
    COUNT(*) AS ticket_count,
    COUNT(CASE WHEN priority = 'urgent' THEN 1 END) AS urgent_count,
    COUNT(CASE WHEN channel = 'email' THEN 1 END) AS email_count,
    COUNT(CASE WHEN channel = 'chat' THEN 1 END) AS chat_count
FROM tickets
WHERE org_id = :org_id
  AND created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE_TRUNC('hour', created_at)
ORDER BY hour;
```

---

## Scaling Strategy

### Multi-Tenant Architecture

```
Tenant Isolation Strategy:
+-------------------------------------------------------------------+
|                                                                   |
|  Option 1: Shared Database, Shared Schema (chosen for scale)      |
|  ──────────────────────────────────────────                       |
|  All tenants in same database, org_id column on every table.      |
|  Row-Level Security (RLS) enforced at DB level.                   |
|                                                                   |
|  Pros: Simple ops, efficient resource usage, easy migrations      |
|  Cons: Noisy neighbor risk, single DB failure affects all         |
|                                                                   |
|  Mitigation: Shard by org_id range for large tenants              |
|                                                                   |
|  ┌─────────────────────────────────────────────────────────┐     |
|  │  PostgreSQL Cluster (Citus / Vitess sharding)           │     |
|  │                                                         │     |
|  │  Shard 1: org_id 1-10,000       (small tenants)         │     |
|  │  Shard 2: org_id 10,001-20,000  (small tenants)         │     |
|  │  ...                                                     │     |
|  │  Shard N: org_id 99,001-100,000 (small tenants)         │     |
|  │                                                         │     |
|  │  Dedicated Shard: org_id 500001  (enterprise tenant A)   │     |
|  │  Dedicated Shard: org_id 500002  (enterprise tenant B)   │     |
|  └─────────────────────────────────────────────────────────┘     |
|                                                                   |
|  Option 2: Shared Database, Separate Schema (mid-tier)            |
|  ──────────────────────────────────────────                       |
|  Each tenant gets its own schema. Good isolation, harder ops.     |
|                                                                   |
|  Option 3: Separate Database per Tenant (enterprise only)         |
|  ──────────────────────────────────────────                       |
|  Maximum isolation. Used for compliance-heavy customers.          |
+-------------------------------------------------------------------+

Chosen Approach: Hybrid
  - Small/Medium tenants: Shared schema, sharded by org_id hash
  - Enterprise tenants: Dedicated shard (same infra, isolated data)
  - Regulated tenants: Dedicated database in specific region
```

### Search Indexing Strategy

```
Elasticsearch Cluster Design:
+-------------------------------------------------------------------+
|                                                                   |
|  Index Strategy: Per-tenant index (for large tenants)             |
|                  Shared index with routing (for small tenants)    |
|                                                                   |
|  Small tenant (< 100K tickets):                                   |
|    Index: tickets_shared_shard_01                                 |
|    Routing key: org_id (all docs for one org on same shard)       |
|    Benefits: Efficient queries, simpler management                |
|                                                                   |
|  Large tenant (> 100K tickets):                                   |
|    Index: tickets_org_500001                                      |
|    Dedicated index with custom shard count                        |
|    Benefits: Independent scaling, no noisy-neighbor               |
|                                                                   |
|  Index Mapping:                                                   |
|  {                                                                |
|    "ticket_id":     keyword,                                      |
|    "org_id":        keyword (routing),                            |
|    "subject":       text (analyzed),                              |
|    "description":   text (analyzed),                              |
|    "comments":      nested [{ body: text, author: keyword }],     |
|    "status":        keyword,                                      |
|    "priority":      keyword,                                      |
|    "category":      keyword,                                      |
|    "tags":          keyword[],                                    |
|    "assignee_id":   keyword,                                      |
|    "requester_email": keyword,                                    |
|    "custom_fields": object (dynamic),                             |
|    "created_at":    date,                                         |
|    "updated_at":    date                                          |
|  }                                                                |
|                                                                   |
|  Cluster: 9 nodes (3 master, 6 data)                              |
|  Replication: 1 replica per shard                                 |
|  Refresh interval: 1 second (near-real-time)                      |
|  Retention: Hot (30 days SSD) → Warm (1 year HDD) → Cold (S3)    |
+-------------------------------------------------------------------+
```

### Real-Time Event Streaming

```
Kafka Topic Design:
+-------------------------------------------------------------------+
|                                                                   |
|  Topic: ticket.events                                             |
|    Partitions: 64 (keyed by org_id for ordering per tenant)       |
|    Retention: 7 days                                              |
|    Consumers:                                                     |
|      - search-indexer (Elasticsearch sync)                        |
|      - sla-monitor (SLA deadline checking)                        |
|      - notification-service (email, push, Slack)                  |
|      - analytics-aggregator (real-time dashboards)                |
|      - automation-engine (trigger-based rules)                    |
|      - ai-enrichment (classification, sentiment)                  |
|      - audit-log-writer (compliance log)                          |
|                                                                   |
|  Topic: agent.events                                              |
|    Partitions: 16                                                 |
|    Events: status_changed, capacity_updated, logged_in/out        |
|                                                                   |
|  Topic: email.inbound                                             |
|    Partitions: 32                                                 |
|    Events: raw email received from SMTP relay                     |
|    Consumer: email-processor service                              |
|                                                                   |
|  Event Schema (Avro):                                             |
|  {                                                                |
|    "event_id":    "evt_01HQ...",                                  |
|    "event_type":  "ticket.created",                               |
|    "org_id":      12345,                                          |
|    "entity_id":   "tkt_01HQ...",                                  |
|    "actor":       { "id": 67890, "type": "agent" },              |
|    "payload":     { ... },                                        |
|    "timestamp":   "2026-03-03T14:00:00.000Z",                    |
|    "version":     1                                               |
|  }                                                                |
|                                                                   |
|  Consumer Group Lag Monitoring:                                   |
|    Alert if any consumer group > 10,000 messages behind           |
|    SLA monitor consumer: alert if > 100 messages behind           |
+-------------------------------------------------------------------+
```

### Caching Strategy

```
Cache Layers:
+-------------------------------------------------------------------+
|                                                                   |
|  Layer 1: CDN (Cloudflare)                                        |
|    - Knowledge base articles (public)                             |
|    - Static assets (customer portal)                              |
|    - TTL: 5 minutes                                               |
|                                                                   |
|  Layer 2: Redis (Application Cache)                               |
|    - Agent session data: agent:{id} → {status, capacity, teams}   |
|      TTL: 10 min, refresh on heartbeat                            |
|    - Ticket hot data: ticket:{id}:summary → {status, assignee}    |
|      TTL: 1 min, invalidate on update                             |
|    - Org settings: org:{id}:settings → {sla, routing, etc.}      |
|      TTL: 5 min, invalidate on config change                      |
|    - SLA policy cache: org:{id}:sla_policies → [policies]         |
|      TTL: 5 min                                                   |
|    - Round-robin counters: rr:{org}:{team} → integer              |
|      No TTL (persistent counter)                                  |
|    - WebSocket presence: viewers:{ticket_id} → sorted set         |
|      TTL: auto-expire members after 5 min without heartbeat       |
|                                                                   |
|  Layer 3: Connection Pooling (PgBouncer)                          |
|    - Pool per shard, max 100 connections per pool                 |
|    - Transaction-level pooling                                    |
|                                                                   |
|  Cache Invalidation Strategy:                                     |
|    - Write-through for critical data (ticket status, SLA)         |
|    - Event-driven invalidation via Kafka consumers                |
|    - TTL-based expiry for non-critical data (settings, profiles)  |
+-------------------------------------------------------------------+
```

---

## Deployment Architecture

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Deployment Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 832" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-5-5-title 41-ticketing-system-5-5-desc">
        <title id="41-ticketing-system-5-5-title">Deployment Architecture</title>
        <desc id="41-ticketing-system-5-5-desc">Architecture diagram for Deployment Architecture illustrating relationships across Cloudflare CDN, ALB (Application LB), Kubernetes Cluster (EKS) API Gateway (Kong) -&gt; Microservices (ticket, comment, routing, sla, notif,</desc>
        <defs>
          <pattern id="41-ticketing-system-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-5-5-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 584,140 V 171 Q 584,176 589,176 H 589 Q 594,176 594,181 V 260" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#41-ticketing-system-5-5-arrow-accent)"/>
        <path class="dd-line-muted" d="M 598,324 V 352 Q 598,360 606,360 H 612 Q 620,360 620,368 V 444" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 380,140 V 184 Q 380,192 372,192 H 370 Q 362,192 362,200 V 260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 366,324 V 368 Q 366,376 358,376 H 346 Q 338,376 338,384 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 624,528 V 556 Q 624,564 616,564 H 525 Q 517,564 517,572 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 342,520 V 572 Q 342,580 350,580 H 435 Q 443,580 443,588 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-5-5-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 584,140 V 171 Q 584,176 589,176 H 589 Q 594,176 594,181 V 260"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Cloudflare CDN, Cloudflare CDN">
          <rect class="dd-mask" x="508" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="508" y="76" width="152" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="516" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="534" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="584" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cloudflare CDN</text>
          <rect class="dd-mask" x="304" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="304" y="76" width="152" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="312" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="330" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="380" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cloudflare CDN</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ALB (Application LB), ALB (Application LB)">
          <rect class="dd-mask" x="504" y="260" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="504" y="260" width="180" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="512" y="266" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="528" y="275" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="594" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ALB (Application LB)</text>
          <text class="dd-wm-accent" x="676" y="318" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="272" y="260" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="260" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="280" y="266" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="296" y="275" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="362" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ALB (Application LB)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Kubernetes Cluster (EKS), Kubernetes Cluster (EKS)">
          <rect class="dd-mask" x="504" y="444" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="504" y="444" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="512" y="450" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="530" y="459" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="620" y="483" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kubernetes Cluster (EKS)</text>
          <text class="dd-txt-muted" x="620" y="501" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">API Gateway (Kong) -&gt; Microservices</text>
          <text class="dd-txt-muted" x="620" y="514" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ticket, comment, routing, sla, noti…</text>
          <rect class="dd-mask" x="224" y="452" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="224" y="452" width="228" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="232" y="458" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="250" y="467" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="338" y="489" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kubernetes Cluster (EKS)</text>
          <text class="dd-txt-muted" x="338" y="507" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Same service topology as US-East)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Shared Services &amp; Monitoring:">
          <rect class="dd-mask" x="364" y="648" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="648" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="654" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="663" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="687" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Services &amp;</text>
          <text class="dd-txt-ink" x="480" y="702" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Monitoring:</text>
          <text class="dd-txt-muted" x="480" y="720" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Kafka Cluster (3 brokers,</text>
          <text class="dd-txt-muted" x="480" y="733" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">cross-region) | Object Storage (S3)…</text>
        </g>
        <line class="dd-rule" x1="40" y1="780" x2="920" y2="780" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="796" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-external" x="40" y="808" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="816" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="160" y="808" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="816" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="280" y="808" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="816" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="395" y="808" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="816" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## Trade-offs

### Push vs. Pull for Agent Queue

| Dimension          | Push (auto-assign)                | Pull (agent picks from queue)        |
| ------------------ | --------------------------------- | ------------------------------------ |
| Agent autonomy     | Low - system decides              | High - agent chooses                 |
| Fairness           | Even distribution guaranteed      | Some agents cherry-pick easy tickets |
| Response time      | Faster (immediate assignment)     | Slower (depends on agent initiative) |
| Agent satisfaction | Lower (feeling of being "fed")    | Higher (sense of control)            |
| SLA compliance     | Better (system optimizes for SLA) | Riskier (hard tickets ignored)       |

**Decision: Hybrid -- auto-assign urgent/high priority tickets; let agents pull normal/low from queue**

### Relational DB vs. NoSQL for Tickets

| Dimension                 | PostgreSQL (chosen)                 | MongoDB / DynamoDB                     |
| ------------------------- | ----------------------------------- | -------------------------------------- |
| Schema flexibility        | Moderate (JSONB for custom fields)  | High (schemaless)                      |
| Complex queries           | Excellent (SQL joins, aggregations) | Limited (denormalized reads)           |
| Transactions              | Full ACID                           | Limited / eventual consistency         |
| Multi-tenant partitioning | Row-level security + sharding       | Collection-per-tenant or partition key |
| Reporting                 | Native SQL analytics                | Requires ETL to analytics DB           |
| Operational maturity      | Very high                           | High                                   |

**Decision: PostgreSQL with JSONB for custom fields -- best balance of structure and flexibility for a multi-tenant ticketing system**

### Synchronous vs. Asynchronous Processing

| Dimension   | Synchronous                 | Asynchronous (event-driven)          |
| ----------- | --------------------------- | ------------------------------------ |
| Latency     | Lower for simple operations | Higher (queue processing)            |
| Reliability | Coupled failure modes       | Decoupled, resilient                 |
| Throughput  | Limited by slowest step     | Each service scales independently    |
| Consistency | Strong                      | Eventually consistent                |
| Complexity  | Simple                      | Higher (event ordering, idempotency) |

**Decision: Synchronous for ticket CRUD (users expect immediate feedback); asynchronous for SLA monitoring, search indexing, notifications, AI enrichment**

---

## Common Interview Follow-ups

**Q: How do you handle a noisy tenant that sends 100x more tickets than average?**

Per-tenant rate limiting at the API gateway level. Each tenant has a tier-based rate limit (free: 100 tickets/hour, pro: 10,000/hour, enterprise: custom). Beyond rate limits, use fair-use scheduling in Kafka consumers: partition by org_id and apply weighted fair queuing so one tenant's burst doesn't starve others. For truly extreme cases, large tenants get dedicated shards and dedicated consumer group instances. Monitor per-tenant QPS in real-time and alert on anomalies.

**Q: How would you migrate from a monolith to this microservices architecture?**

Strangler fig pattern. Start with the monolith handling everything. Extract services one at a time, starting with the least coupled (e.g., notification service, then search indexer). Use the event bus (Kafka) as the integration layer. Run both old and new paths in parallel with shadow mode (new service processes events but results are discarded, comparing with monolith output). Cut over one service at a time. The ticket service (core CRUD) is the last to migrate since everything depends on it.

**Q: How do you ensure exactly-once processing for SLA breach detection?**

Use idempotent event processing. Each SLA check produces an escalation record with a composite key: (ticket_id, threshold_level, sla_type). Before creating a breach record, check if one already exists for that key (INSERT ... ON CONFLICT DO NOTHING). The SLA monitor processes events from Kafka with at-least-once delivery, but the deduplication at the database level ensures each breach is recorded exactly once. Consumer offsets are committed only after successful processing.

**Q: How do you handle data residency requirements (GDPR, data sovereignty)?**

Deploy regional clusters (US, EU, APAC). Each organization is assigned a home region at signup based on their location or explicit choice. All ticket data stays within that region's database and search cluster. Kafka topics are per-region (no cross-region replication of PII). Global services (auth, billing) store only non-PII metadata. For customers needing specific country-level residency, offer dedicated database instances in the required country. Implement data export (GDPR Article 20) and right-to-erasure (Article 17) as automated workflows that purge data across all stores: PostgreSQL, Elasticsearch, Redis, S3 attachments, and Kafka tombstone records.

**Q: What happens when the SLA monitor service goes down?**

The SLA monitor is stateless and pulls work from the database, so it can simply restart. However, during downtime, SLA breaches may not be detected immediately. Mitigation: (1) Run at least 2 replicas with leader election for the polling loop; (2) SLA check timestamps are persisted, so on restart the service catches up by scanning all tickets with SLA deadlines between last-check-time and now; (3) SLA due times are stored on the ticket itself (first_response_due, resolution_due), so a simple query finds all currently-breached tickets. Maximum detection delay equals the poll interval (30 seconds) plus restart time.

**Q: How would you implement a ticket merge feature?**

Ticket merge is a soft operation. When ticket B is merged into ticket A: (1) Copy all comments from B to A (preserving timestamps and authorship); (2) Set B.merged_into_id = A.id; (3) Set B.status = 'closed' with a system comment noting the merge; (4) Move all followers from B to A; (5) Update customer's ticket references; (6) Redirect any future emails to B's thread to A instead. The original ticket B is preserved for audit purposes but hidden from default views. This is wrapped in a database transaction to ensure atomicity. Emit a ticket.merged event so search indexes and analytics update accordingly.

**Q: How do you handle ticket volume spikes during an outage (e.g., service goes down and 10,000 customers report it)?**

Multiple strategies: (1) Duplicate detection: use NLP similarity to group incoming tickets about the same issue and link them to a single "incident" ticket; (2) Auto-response: when an incident is declared, automatically respond to new tickets matching the incident pattern with a status update and the knowledge base article; (3) Proactive communication: trigger a status page update and email blast to affected customers, reducing inbound volume; (4) Bulk resolution: when the incident resolves, bulk-update all linked tickets with the resolution and close them. The routing engine temporarily suspends normal assignment for incident-related tickets and routes them to a dedicated incident queue.

**Q: How do you build a real-time dashboard that shows queue metrics for 50,000+ concurrent agents?**

The dashboard does not query the database directly. Instead: (1) A Kafka Streams or Flink job continuously aggregates ticket events into materialized views (tickets per queue, average wait time, SLA at-risk count); (2) These aggregates are stored in Redis as pre-computed counters updated every second; (3) The dashboard WebSocket service subscribes to Redis Pub/Sub for these aggregate updates; (4) Each agent's browser maintains a single WebSocket connection that receives only the queues they care about (filtered server-side); (5) Client-side, updates are applied to a local state that renders the dashboard without full re-fetches. This design handles 50,000 concurrent connections at approximately 1 update per second per connection.

---

## Summary

### Key Architecture Decisions

| Decision           | Choice                          | Rationale                                                                     |
| ------------------ | ------------------------------- | ----------------------------------------------------------------------------- |
| Primary Database   | PostgreSQL (Citus sharding)     | ACID transactions, complex queries, JSONB for custom fields, mature ecosystem |
| Multi-tenancy      | Shared schema with org_id + RLS | Operational simplicity; dedicated shards for enterprise                       |
| Event Streaming    | Apache Kafka                    | Decouples services, enables async processing, reliable event sourcing         |
| Search             | Elasticsearch                   | Full-text search, faceted filtering, near-real-time indexing                  |
| Caching            | Redis Cluster                   | Session data, pub/sub for WebSockets, round-robin counters, hot ticket cache  |
| Real-time          | WebSockets via Redis Pub/Sub    | Agent collaboration, live ticket updates, presence detection                  |
| SLA Monitoring     | Polling-based with catch-up     | Simple, reliable, sub-minute detection; no complex timer scheduling           |
| AI Integration     | Async pipeline via Kafka        | Non-blocking enrichment; human-in-the-loop for responses                      |
| Email Processing   | Webhook-based (SendGrid/SES)    | No SMTP server to manage; reliable delivery with retry                        |
| Attachment Storage | S3 (object storage)             | Cost-effective, durable, CDN-friendly for serving                             |
| Deployment         | Multi-region Kubernetes         | Regional data residency, disaster recovery, low latency                       |
| Routing            | Rule-based + skill-based hybrid | Flexible for diverse org needs; AI-assisted for advanced tenants              |

### Critical Trade-offs Summary

```
+------------------------------------------------------------------+
| Trade-off Spectrum                                               |
+------------------------------------------------------------------+
|                                                                  |
| Consistency ◄──────────────────────────────────► Availability    |
|     ■■■■■■■■■■░░░░░                                             |
|     Strong consistency for ticket writes;                        |
|     eventual consistency for search/analytics                    |
|                                                                  |
| Simplicity ◄───────────────────────────────────► Flexibility     |
|          ■■■■■■■■■■■■■░░░                                       |
|     Microservices add complexity but enable                      |
|     independent scaling and deployment                           |
|                                                                  |
| Latency ◄─────────────────────────────────────► Throughput       |
|       ■■■■■■■■■■░░░░░                                           |
|     Synchronous for user-facing CRUD;                            |
|     async for background processing                              |
|                                                                  |
| Isolation ◄────────────────────────────────────► Efficiency      |
|          ■■■■■■■■■■■░░░░                                        |
|     Shared infrastructure for cost;                              |
|     dedicated resources for enterprise tenants                   |
|                                                                  |
+------------------------------------------------------------------+
```
