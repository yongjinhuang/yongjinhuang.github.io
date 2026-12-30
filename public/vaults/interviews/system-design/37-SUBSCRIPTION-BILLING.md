# Design a Subscription & Billing System (Stripe Billing / Chargebee / Recurly)

A subscription and billing system manages the full lifecycle of recurring revenue: plan creation, subscription management, usage metering, invoice generation, payment collection, dunning for failed payments, and revenue recognition. It must guarantee financial accuracy, PCI compliance, and graceful handling of complex billing scenarios like proration, mid-cycle plan changes, and hybrid pricing models.

---

## Table of Contents

1. [Requirements Clarification](#1-requirements-clarification)
2. [API Design](#2-api-design)
3. [Data Model](#3-data-model)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Deep Dive: Subscription Lifecycle](#5-deep-dive-subscription-lifecycle)
6. [Deep Dive: Billing Models](#6-deep-dive-billing-models)
7. [Deep Dive: Proration](#7-deep-dive-proration)
8. [Deep Dive: Invoice Generation](#8-deep-dive-invoice-generation)
9. [Deep Dive: Payment Processing](#9-deep-dive-payment-processing)
10. [Deep Dive: Dunning & Retry](#10-deep-dive-dunning--retry)
11. [Deep Dive: Usage-Based Billing](#11-deep-dive-usage-based-billing)
12. [Deep Dive: Revenue Recognition](#12-deep-dive-revenue-recognition)
13. [Scaling Strategy](#13-scaling-strategy)
14. [Deployment Architecture](#14-deployment-architecture)
15. [Common Interview Follow-ups](#15-common-interview-follow-ups)
16. [Summary](#16-summary)

---

## 1. Requirements Clarification

### Functional Requirements

| #   | Requirement            | Description                                                                                                               |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1   | Plan Management        | Create, update, archive pricing plans with multiple billing intervals (monthly, quarterly, annual) and currencies         |
| 2   | Subscription Lifecycle | Create, upgrade, downgrade, pause, resume, cancel subscriptions with configurable trial periods                           |
| 3   | Usage-Based Billing    | Ingest usage events in real time, aggregate by metered dimensions, and bill based on consumption                          |
| 4   | Invoice Generation     | Automatically generate invoices at billing cycle boundaries with line items, taxes, discounts, and credits                |
| 5   | Payment Processing     | Charge customer payment methods (cards, ACH, wallets) via payment gateway integration with idempotent retries             |
| 6   | Proration              | Calculate prorated charges and credits for mid-cycle plan changes (upgrades, downgrades, quantity changes)                |
| 7   | Dunning & Retry        | Automatically retry failed payments with configurable schedules, grace periods, and escalation (email, downgrade, cancel) |
| 8   | Coupons & Discounts    | Apply percentage or fixed-amount discounts at the subscription, invoice, or line-item level with redemption limits        |
| 9   | Webhooks & Events      | Emit lifecycle events (subscription.created, invoice.paid, payment.failed) to merchant endpoints with guaranteed delivery |
| 10  | Multi-Currency         | Price plans in multiple currencies, convert at invoice time, settle to merchant in their payout currency                  |
| 11  | Tax Calculation        | Integrate with tax engines (Avalara, TaxJar) for jurisdiction-aware tax computation on each line item                     |
| 12  | Customer Portal        | Self-service UI for customers to manage subscriptions, view invoices, update payment methods                              |

### Non-Functional Requirements

| #   | Requirement                | Target                                                                                   |
| --- | -------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | Invoice accuracy           | 100% — zero tolerance for billing errors                                                 |
| 2   | Payment idempotency        | Exactly-once charging; no double-billing under any failure mode                          |
| 3   | Availability               | 99.99% for payment processing path (< 52 min downtime/year)                              |
| 4   | PCI DSS Compliance         | Level 1; card data never stored or transmitted in our systems (tokenization via gateway) |
| 5   | Auditability               | Immutable audit log for every state change on subscriptions, invoices, and payments      |
| 6   | Consistency                | Strong consistency for billing mutations; eventual consistency acceptable for analytics  |
| 7   | Webhook delivery           | At-least-once with retry; < 30 second p99 delivery latency                               |
| 8   | Usage event ingestion      | < 500ms acknowledgment at 100K events/sec peak                                           |
| 9   | Invoice generation latency | All invoices for a billing cycle generated within 1 hour window                          |
| 10  | Data retention             | 7-year retention for financial records (SOX, tax compliance)                             |

### Capacity Estimation

```
Tenants (Merchants):           10,000 active merchants
Subscriptions:                 50,000,000 (50M total across all merchants)
Active subscriptions:          30,000,000 (30M — 60% active)
Monthly billing cycles:        25,000,000 (most are monthly)
Annual billing cycles:          5,000,000

Invoices generated/month:      25,000,000 (25M)
Invoices/day (uniform):        ~833,000
Invoices/hour (billing window): 25M / 1 hour = ~6,944/sec peak (batch billing runs)

Payments/month:                25,000,000
Payment retries/month:          5,000,000 (~20% fail on first attempt)
Total payment attempts/month:  30,000,000

Usage events:
  Average:     50,000 events/sec
  Peak:       100,000 events/sec (end of billing cycle flush)
  Daily:       50K * 86,400 = ~4.3B events/day
  Event size:  ~200 bytes

Storage:
  Subscription record:          ~1 KB    -> 50M * 1 KB = 50 GB
  Invoice record + line items:  ~5 KB    -> 25M/month * 5 KB = 125 GB/month
  Payment record:               ~1 KB    -> 30M/month * 1 KB = 30 GB/month
  Usage events:                 ~200 B   -> 4.3B/day * 200 B = 860 GB/day
  Usage aggregates:             ~100 B   -> 50M subs * 100 B = 5 GB/day
  Audit log:                    ~500 B   -> ~200M entries/month * 500 B = 100 GB/month

  Annual storage (excluding usage events):
    (125 + 30 + 100) GB/month * 12 = ~3 TB/year
  Usage events (raw, 90-day hot):
    860 GB/day * 90 = ~77 TB hot storage
  Usage events (cold, 7-year):
    860 GB/day * 365 * 7 = ~2.2 PB (compressed ~400 TB at 5:1)

Network:
  Usage event ingestion: 100K/sec * 200 B = 20 MB/sec inbound
  Payment gateway calls: ~12 TPS average, ~350 TPS peak (batch billing)
```

---

## 2. API Design

### Plans API

```
POST   /v1/plans                                Create a new pricing plan
GET    /v1/plans                                List all plans (with filters)
GET    /v1/plans/{planId}                       Get plan details
PATCH  /v1/plans/{planId}                       Update plan metadata (not pricing for active subs)
POST   /v1/plans/{planId}/archive               Archive plan (no new subscriptions)
```

**POST /v1/plans Request:**

```json
{
  "name": "Pro Monthly",
  "code": "pro_monthly",
  "description": "Professional plan billed monthly",
  "currency": "USD",
  "billingInterval": "month",
  "billingIntervalCount": 1,
  "trialPeriodDays": 14,
  "prices": [
    {
      "type": "flat",
      "amount": 4900,
      "currency": "USD"
    },
    {
      "type": "per_seat",
      "amount": 1200,
      "currency": "USD",
      "unitLabel": "user"
    },
    {
      "type": "metered",
      "meterId": "api_calls",
      "tiers": [
        { "upTo": 10000, "unitAmount": 0 },
        { "upTo": 100000, "unitAmount": 5 },
        { "upTo": null, "unitAmount": 3 }
      ],
      "tierMode": "graduated"
    }
  ],
  "metadata": {
    "features": ["advanced_analytics", "priority_support"]
  }
}
```

**POST /v1/plans Response (201 Created):**

```json
{
  "planId": "plan_a1b2c3d4",
  "name": "Pro Monthly",
  "code": "pro_monthly",
  "status": "active",
  "currency": "USD",
  "billingInterval": "month",
  "billingIntervalCount": 1,
  "trialPeriodDays": 14,
  "prices": ["..."],
  "createdAt": "2024-06-01T00:00:00Z",
  "updatedAt": "2024-06-01T00:00:00Z"
}
```

### Subscriptions API

```
POST   /v1/subscriptions                        Create a new subscription
GET    /v1/subscriptions/{subId}                Get subscription details
PATCH  /v1/subscriptions/{subId}                Update subscription (change plan, quantity)
POST   /v1/subscriptions/{subId}/cancel         Cancel subscription
POST   /v1/subscriptions/{subId}/pause          Pause subscription
POST   /v1/subscriptions/{subId}/resume         Resume paused subscription
GET    /v1/subscriptions?customerId={id}&status= List customer subscriptions
```

**POST /v1/subscriptions Request:**

```json
{
  "idempotencyKey": "idem_sub_550e8400",
  "customerId": "cus_x9y8z7",
  "planId": "plan_a1b2c3d4",
  "quantity": 5,
  "paymentMethodId": "pm_card_visa_4242",
  "trialEnd": "2024-06-15T00:00:00Z",
  "couponCode": "LAUNCH20",
  "metadata": {
    "referralSource": "partner_abc"
  }
}
```

**POST /v1/subscriptions Response (201 Created):**

```json
{
  "subscriptionId": "sub_7a8b9c0d",
  "customerId": "cus_x9y8z7",
  "planId": "plan_a1b2c3d4",
  "status": "trialing",
  "quantity": 5,
  "currentPeriodStart": "2024-06-01T00:00:00Z",
  "currentPeriodEnd": "2024-06-15T00:00:00Z",
  "trialStart": "2024-06-01T00:00:00Z",
  "trialEnd": "2024-06-15T00:00:00Z",
  "cancelAtPeriodEnd": false,
  "coupon": {
    "code": "LAUNCH20",
    "percentOff": 20,
    "duration": "repeating",
    "durationMonths": 3
  },
  "createdAt": "2024-06-01T00:00:00Z"
}
```

**PATCH /v1/subscriptions/{subId} Request (Mid-Cycle Upgrade):**

```json
{
  "idempotencyKey": "idem_upgrade_abc123",
  "planId": "plan_enterprise_monthly",
  "quantity": 10,
  "prorationBehavior": "create_prorations",
  "billingCycleAnchor": "unchanged"
}
```

### Invoices API

```
GET    /v1/invoices                              List invoices (with filters)
GET    /v1/invoices/{invoiceId}                  Get invoice details
POST   /v1/invoices/{invoiceId}/pay              Attempt to pay an open invoice
POST   /v1/invoices/{invoiceId}/void             Void an unpaid invoice
POST   /v1/invoices/{invoiceId}/finalize         Finalize a draft invoice
GET    /v1/invoices/{invoiceId}/pdf              Download invoice PDF
GET    /v1/invoices/upcoming?subscriptionId={id} Preview upcoming invoice
```

**GET /v1/invoices/{invoiceId} Response:**

```json
{
  "invoiceId": "inv_e5f6g7h8",
  "customerId": "cus_x9y8z7",
  "subscriptionId": "sub_7a8b9c0d",
  "status": "paid",
  "currency": "USD",
  "periodStart": "2024-07-01T00:00:00Z",
  "periodEnd": "2024-08-01T00:00:00Z",
  "lineItems": [
    {
      "description": "Pro Monthly (5 seats)",
      "type": "subscription",
      "quantity": 5,
      "unitAmount": 1200,
      "amount": 6000,
      "periodStart": "2024-07-01T00:00:00Z",
      "periodEnd": "2024-08-01T00:00:00Z"
    },
    {
      "description": "Platform fee (flat)",
      "type": "subscription",
      "quantity": 1,
      "unitAmount": 4900,
      "amount": 4900
    },
    {
      "description": "API calls: 75,000 (10K free + 65K @ $0.05)",
      "type": "metered",
      "quantity": 65000,
      "unitAmount": 5,
      "amount": 3250
    },
    {
      "description": "Coupon LAUNCH20 (-20%)",
      "type": "discount",
      "amount": -2830
    }
  ],
  "subtotal": 14150,
  "discount": -2830,
  "preTaxTotal": 11320,
  "tax": 1019,
  "taxRate": "9.0%",
  "total": 12339,
  "amountPaid": 12339,
  "amountDue": 0,
  "paidAt": "2024-07-01T00:05:23Z",
  "paymentId": "pay_m1n2o3p4",
  "createdAt": "2024-07-01T00:00:01Z"
}
```

### Usage Events API

```
POST   /v1/usage_events                         Report a single usage event
POST   /v1/usage_events/batch                   Report a batch of usage events
GET    /v1/usage_events/summary?subscriptionId={id}&meterId={id}&periodStart=&periodEnd=
                                                 Get aggregated usage for a period
```

**POST /v1/usage_events/batch Request:**

```json
{
  "events": [
    {
      "idempotencyKey": "evt_2024070112000001",
      "subscriptionId": "sub_7a8b9c0d",
      "meterId": "api_calls",
      "quantity": 150,
      "timestamp": "2024-07-01T12:00:00Z",
      "properties": {
        "endpoint": "/v1/search",
        "statusCode": 200
      }
    },
    {
      "idempotencyKey": "evt_2024070112000002",
      "subscriptionId": "sub_7a8b9c0d",
      "meterId": "api_calls",
      "quantity": 75,
      "timestamp": "2024-07-01T12:01:00Z",
      "properties": {
        "endpoint": "/v1/embed",
        "statusCode": 200
      }
    }
  ]
}
```

**POST /v1/usage_events/batch Response (202 Accepted):**

```json
{
  "accepted": 2,
  "rejected": 0,
  "errors": []
}
```

### Webhooks API

```
POST   /v1/webhook_endpoints                    Register a webhook endpoint
GET    /v1/webhook_endpoints                    List webhook endpoints
DELETE /v1/webhook_endpoints/{endpointId}       Delete a webhook endpoint
GET    /v1/events                               List events (for polling fallback)
GET    /v1/events/{eventId}                     Get event details
```

---

## 3. Data Model

### Plans Table

```sql
CREATE TABLE plans (
    plan_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL,                -- merchant who owns this plan
    name                VARCHAR(255) NOT NULL,
    code                VARCHAR(100) NOT NULL,
    description         TEXT,
    status              VARCHAR(20) NOT NULL DEFAULT 'active',
                        -- 'active', 'archived', 'draft'
    currency            CHAR(3) NOT NULL,             -- ISO 4217
    billing_interval    VARCHAR(20) NOT NULL,         -- 'day','week','month','year'
    billing_interval_count SMALLINT NOT NULL DEFAULT 1,
    trial_period_days   SMALLINT NOT NULL DEFAULT 0,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_plan_code_tenant UNIQUE (tenant_id, code),
    CONSTRAINT valid_interval CHECK (
        billing_interval IN ('day', 'week', 'month', 'year')
    ),
    CONSTRAINT valid_status CHECK (
        status IN ('active', 'archived', 'draft')
    )
);

CREATE INDEX idx_plans_tenant ON plans(tenant_id, status);
```

### Plan Prices Table

```sql
CREATE TABLE plan_prices (
    price_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id             UUID NOT NULL REFERENCES plans(plan_id),
    price_type          VARCHAR(20) NOT NULL,
                        -- 'flat', 'per_seat', 'metered', 'tiered_flat'
    amount              BIGINT,                       -- in smallest currency unit (cents)
    currency            CHAR(3) NOT NULL,
    meter_id            VARCHAR(100),                 -- for metered prices
    tier_mode           VARCHAR(20),                  -- 'graduated', 'volume'
    unit_label          VARCHAR(50),                  -- 'user', 'API call', 'GB'
    transform_quantity  JSONB,                        -- { "divide_by": 1000, "round": "up" }
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_price_type CHECK (
        price_type IN ('flat', 'per_seat', 'metered', 'tiered_flat')
    )
);

CREATE INDEX idx_plan_prices_plan ON plan_prices(plan_id);
```

### Price Tiers Table

```sql
CREATE TABLE price_tiers (
    tier_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    price_id            UUID NOT NULL REFERENCES plan_prices(price_id),
    up_to               BIGINT,                       -- NULL means unlimited
    unit_amount          BIGINT NOT NULL,              -- price per unit in cents
    flat_amount         BIGINT NOT NULL DEFAULT 0,    -- flat fee for this tier
    sort_order          SMALLINT NOT NULL,

    CONSTRAINT valid_unit_amount CHECK (unit_amount >= 0)
);

CREATE INDEX idx_price_tiers_price ON price_tiers(price_id, sort_order);
```

### Subscriptions Table

```sql
CREATE TABLE subscriptions (
    subscription_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL,
    customer_id             UUID NOT NULL,
    plan_id                 UUID NOT NULL REFERENCES plans(plan_id),
    status                  VARCHAR(20) NOT NULL DEFAULT 'trialing',
                            -- 'trialing','active','past_due','paused',
                            -- 'canceled','expired','incomplete'
    quantity                INTEGER NOT NULL DEFAULT 1,
    payment_method_id       VARCHAR(255),             -- tokenized reference
    current_period_start    TIMESTAMPTZ NOT NULL,
    current_period_end      TIMESTAMPTZ NOT NULL,
    trial_start             TIMESTAMPTZ,
    trial_end               TIMESTAMPTZ,
    canceled_at             TIMESTAMPTZ,
    cancel_at_period_end    BOOLEAN NOT NULL DEFAULT FALSE,
    pause_start             TIMESTAMPTZ,
    pause_resume_at         TIMESTAMPTZ,
    billing_cycle_anchor    TIMESTAMPTZ NOT NULL,     -- day-of-month anchor
    coupon_id               UUID,
    idempotency_key         VARCHAR(255) UNIQUE,
    metadata                JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version                 BIGINT NOT NULL DEFAULT 0,  -- optimistic locking

    CONSTRAINT valid_status CHECK (
        status IN ('trialing','active','past_due','paused',
                   'canceled','expired','incomplete')
    ),
    CONSTRAINT valid_quantity CHECK (quantity > 0)
);

CREATE INDEX idx_subs_tenant_customer ON subscriptions(tenant_id, customer_id);
CREATE INDEX idx_subs_status ON subscriptions(status);
CREATE INDEX idx_subs_period_end ON subscriptions(current_period_end)
    WHERE status IN ('trialing', 'active', 'past_due');
CREATE INDEX idx_subs_idempotency ON subscriptions(idempotency_key);
```

### Invoices Table

```sql
CREATE TABLE invoices (
    invoice_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL,
    customer_id             UUID NOT NULL,
    subscription_id         UUID REFERENCES subscriptions(subscription_id),
    invoice_number          VARCHAR(50) NOT NULL,     -- human-readable sequential
    status                  VARCHAR(20) NOT NULL DEFAULT 'draft',
                            -- 'draft','open','paid','void','uncollectible'
    currency                CHAR(3) NOT NULL,
    period_start            TIMESTAMPTZ,
    period_end              TIMESTAMPTZ,
    subtotal                BIGINT NOT NULL DEFAULT 0,
    discount_total          BIGINT NOT NULL DEFAULT 0,
    tax_total               BIGINT NOT NULL DEFAULT 0,
    total                   BIGINT NOT NULL DEFAULT 0,
    amount_paid             BIGINT NOT NULL DEFAULT 0,
    amount_due              BIGINT NOT NULL DEFAULT 0,
    credit_applied          BIGINT NOT NULL DEFAULT 0,
    due_date                TIMESTAMPTZ NOT NULL,
    paid_at                 TIMESTAMPTZ,
    voided_at               TIMESTAMPTZ,
    finalized_at            TIMESTAMPTZ,
    idempotency_key         VARCHAR(255) UNIQUE,
    metadata                JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_invoice_status CHECK (
        status IN ('draft','open','paid','void','uncollectible')
    ),
    CONSTRAINT amount_consistency CHECK (
        total = subtotal + discount_total + tax_total
        AND amount_due = total - amount_paid - credit_applied
    )
);

CREATE INDEX idx_invoices_tenant_customer ON invoices(tenant_id, customer_id);
CREATE INDEX idx_invoices_subscription ON invoices(subscription_id);
CREATE INDEX idx_invoices_status ON invoices(status) WHERE status IN ('open', 'draft');
CREATE INDEX idx_invoices_due_date ON invoices(due_date) WHERE status = 'open';
```

### Invoice Line Items Table

```sql
CREATE TABLE invoice_line_items (
    line_item_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id              UUID NOT NULL REFERENCES invoices(invoice_id),
    subscription_id         UUID REFERENCES subscriptions(subscription_id),
    description             TEXT NOT NULL,
    type                    VARCHAR(30) NOT NULL,
                            -- 'subscription','metered','proration','discount',
                            -- 'tax','one_time','credit'
    quantity                BIGINT NOT NULL DEFAULT 1,
    unit_amount             BIGINT NOT NULL DEFAULT 0,  -- cents
    amount                  BIGINT NOT NULL,            -- quantity * unit_amount (or override)
    currency                CHAR(3) NOT NULL,
    period_start            TIMESTAMPTZ,
    period_end              TIMESTAMPTZ,
    meter_id                VARCHAR(100),               -- for metered line items
    proration_details       JSONB,                      -- for proration line items
    metadata                JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_line_type CHECK (
        type IN ('subscription','metered','proration','discount',
                 'tax','one_time','credit')
    )
);

CREATE INDEX idx_line_items_invoice ON invoice_line_items(invoice_id);
```

### Payments Table

```sql
CREATE TABLE payments (
    payment_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL,
    customer_id             UUID NOT NULL,
    invoice_id              UUID REFERENCES invoices(invoice_id),
    status                  VARCHAR(20) NOT NULL DEFAULT 'pending',
                            -- 'pending','processing','succeeded','failed','refunded'
    amount                  BIGINT NOT NULL,
    currency                CHAR(3) NOT NULL,
    payment_method_type     VARCHAR(30),              -- 'card','ach','wallet'
    payment_method_id       VARCHAR(255),             -- tokenized
    gateway_payment_id      VARCHAR(255),             -- external gateway reference
    gateway_response        JSONB,                    -- raw gateway response
    failure_code            VARCHAR(50),
    failure_message         TEXT,
    refunded_amount         BIGINT NOT NULL DEFAULT 0,
    attempt_number          SMALLINT NOT NULL DEFAULT 1,
    idempotency_key         VARCHAR(255) NOT NULL UNIQUE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_payment_status CHECK (
        status IN ('pending','processing','succeeded','failed','refunded')
    ),
    CONSTRAINT valid_amount CHECK (amount > 0)
);

CREATE INDEX idx_payments_invoice ON payments(invoice_id);
CREATE INDEX idx_payments_tenant_customer ON payments(tenant_id, customer_id);
CREATE INDEX idx_payments_gateway ON payments(gateway_payment_id);
CREATE INDEX idx_payments_idempotency ON payments(idempotency_key);
```

### Usage Events Table

```sql
CREATE TABLE usage_events (
    event_id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL,
    subscription_id         UUID NOT NULL,
    meter_id                VARCHAR(100) NOT NULL,
    quantity                BIGINT NOT NULL,
    timestamp               TIMESTAMPTZ NOT NULL,
    idempotency_key         VARCHAR(255) NOT NULL,
    properties              JSONB,
    ingested_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_usage_event_idempotency UNIQUE (tenant_id, idempotency_key),
    CONSTRAINT valid_quantity CHECK (quantity > 0)
) PARTITION BY RANGE (timestamp);

-- Monthly partitions for efficient querying and archival
CREATE TABLE usage_events_2024_07 PARTITION OF usage_events
    FOR VALUES FROM ('2024-07-01') TO ('2024-08-01');
CREATE TABLE usage_events_2024_08 PARTITION OF usage_events
    FOR VALUES FROM ('2024-08-01') TO ('2024-09-01');

CREATE INDEX idx_usage_sub_meter_time ON usage_events(subscription_id, meter_id, timestamp);
```

### Usage Aggregates Table

```sql
CREATE TABLE usage_aggregates (
    aggregate_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL,
    subscription_id         UUID NOT NULL,
    meter_id                VARCHAR(100) NOT NULL,
    period_start            TIMESTAMPTZ NOT NULL,
    period_end              TIMESTAMPTZ NOT NULL,
    total_quantity          BIGINT NOT NULL DEFAULT 0,
    last_event_at           TIMESTAMPTZ,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_usage_agg UNIQUE (subscription_id, meter_id, period_start)
);

CREATE INDEX idx_usage_agg_lookup ON usage_aggregates(subscription_id, meter_id, period_start);
```

### Subscription Events (Audit Log) Table

```sql
CREATE TABLE subscription_events (
    event_id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL,
    subscription_id         UUID NOT NULL,
    event_type              VARCHAR(50) NOT NULL,
                            -- 'subscription.created','subscription.activated',
                            -- 'subscription.upgraded','subscription.canceled',
                            -- 'invoice.created','invoice.paid','payment.failed'
    previous_state          JSONB,
    new_state               JSONB,
    actor                   VARCHAR(100),             -- 'system','api','customer_portal'
    metadata                JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Immutable: no UPDATE or DELETE allowed (enforced by DB trigger)
CREATE INDEX idx_sub_events_sub ON subscription_events(subscription_id, created_at DESC);
CREATE INDEX idx_sub_events_type ON subscription_events(event_type, created_at DESC);
```

### Entity Relationship Overview

```
plans  1---*  plan_prices  1---*  price_tiers
  |
  | 1
  |
  * many
subscriptions  1---*  invoices  1---*  invoice_line_items
  |                      |
  |                      | 1
  |                      |
  |                      * many
  |                   payments
  |
  * many
usage_events
  |
  * aggregated into
usage_aggregates

subscriptions  1---*  subscription_events (audit log)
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
      max-width: 1308px;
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
    svg { display: block; width: 100%; min-width: 1308px; }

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
      <svg viewBox="0 0 1308 1372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-0-0-title 37-subscription-billing-0-0-desc">
        <title id="37-subscription-billing-0-0-title">High-Level Architecture</title>
        <desc id="37-subscription-billing-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Load Balancer / CDN, API Gateway (Auth, Rate Limit, Routing), Plan Service CRUD plans, prices, tiers, Subscription Service Lifecycle m</desc>
        <defs>
          <pattern id="37-subscription-billing-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-subscription-billing-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-subscription-billing-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-subscription-billing-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-subscription-billing-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-subscription-billing-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 600,112 V 129 Q 600,132 597,132 H 597 Q 594,132 594,135 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 547,244 V 256 Q 547,264 539,264 H 160 Q 152,264 152,272 V 380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 577,244 V 272 Q 577,280 569,280 H 378 Q 370,280 370,288 V 380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 606,244 V 288 Q 606,296 598,296 H 596 Q 588,296 588,304 V 380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 635,244 V 304 Q 635,312 643,312 H 800 Q 808,312 808,320 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 665,244 V 320 Q 665,328 673,328 H 802 a 6,6 0 0,1 12,0 H 1030 Q 1038,328 1038,336 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 342,448 V 468 Q 342,476 350,476 H 443 Q 451,476 451,484 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 543,448 V 484 Q 543,492 535,492 H 513 Q 505,492 505,500 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 584,448 V 500 Q 584,508 592,508 H 698 Q 706,508 706,516 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 455,700 V 712 Q 455,720 463,720 H 561 Q 569,720 569,728 V 796" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 710,700 V 728 Q 710,736 702,736 H 639 Q 631,736 631,744 V 796" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 156,448 V 516 Q 156,524 164,524 H 445 a 6,6 0 0,1 12,0 H 499 a 6,6 0 0,1 12,0 H 700 a 6,6 0 0,1 12,0 H 1148 Q 1156,524 1156,532 V 876 Q 1156,884 1148,884 H 553 Q 545,884 545,892 V 1024" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-subscription-billing-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 398,448 V 532 Q 398,540 406,540 H 445 a 6,6 0 0,1 12,0 H 499 a 6,6 0 0,1 12,0 H 700 a 6,6 0 0,1 12,0 H 1164 Q 1172,540 1172,548 V 892 Q 1172,900 1164,900 H 580 Q 572,900 572,908 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 625,448 V 548 Q 625,556 633,556 H 700 a 6,6 0 0,1 12,0 H 1150 a 6,6 0 0,1 12,0 H 1180 Q 1188,556 1188,564 V 908 Q 1188,916 1180,916 H 608 Q 600,916 600,924 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 812,456 V 564 Q 812,572 820,572 H 1150 a 6,6 0 0,1 12,0 H 1166 a 6,6 0 0,1 12,0 H 1196 Q 1204,572 1204,580 V 924 Q 1204,932 1196,932 H 636 Q 628,932 628,940 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1042,456 V 580 Q 1042,588 1050,588 H 1150 a 6,6 0 0,1 12,0 H 1166 a 6,6 0 0,1 12,0 H 1182 a 6,6 0 0,1 12,0 H 1212 Q 1220,588 1220,596 V 940 Q 1220,948 1212,948 H 663 Q 655,948 655,956 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 509,700 V 744 Q 509,752 517,752 H 563 a 6,6 0 0,1 12,0 H 625 a 6,6 0 0,1 12,0 H 1150 a 6,6 0 0,1 12,0 H 1166 a 6,6 0 0,1 12,0 H 1182 a 6,6 0 0,1 12,0 H 1198 a 6,6 0 0,1 12,0 H 1228 Q 1236,752 1236,760 V 956 Q 1236,964 1228,964 H 690 Q 682,964 682,972 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 610,864 V 972 Q 610,980 602,980 H 578 a 6,6 0 0,0 -12,0 H 551 a 6,6 0 0,0 -12,0 H 526 Q 518,980 518,988 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 534,1108 V 1120 Q 534,1128 526,1128 H 270 Q 262,1128 262,1136 V 1220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 578,1108 V 1136 Q 578,1144 570,1144 H 510 Q 502,1144 502,1152 V 1220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 622,1108 V 1152 Q 622,1160 630,1160 H 720 Q 728,1160 728,1168 V 1220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 666,1108 V 1168 Q 666,1176 674,1176 H 722 a 6,6 0 0,1 12,0 H 944 Q 952,1176 952,1184 V 1220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 156,448 V 516 Q 156,524 164,524 H 445 a 6,6 0 0,1 12,0 H 499 a 6,6 0 0,1 12,0 H 700 a 6,6 0 0,1 12,0 H 1148 Q 1156,524 1156,532 V 876 Q 1156,884 1148,884 H 553 Q 545,884 545,892 V 1024"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Load Balancer / CDN">
          <rect class="dd-mask" x="512" y="48" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="512" y="48" width="176" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="520" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="538" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="600" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer / CDN</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway">
          <rect class="dd-mask" x="504" y="176" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="504" y="176" width="188" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="512" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="528" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="598" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="598" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auth, Rate Limit, Routing)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Plan Service, Subscription Service, Invoice Generator">
          <rect class="dd-mask" x="64" y="380" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="380" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="386" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="395" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="152" y="417" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Plan Service</text>
          <text class="dd-txt-muted" x="152" y="435" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CRUD plans, prices, tiers</text>
          <rect class="dd-mask" x="280" y="380" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="380" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="386" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="302" y="395" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="370" y="417" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Subscription Service</text>
          <text class="dd-txt-muted" x="370" y="435" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Lifecycle management</text>
          <rect class="dd-mask" x="500" y="380" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="380" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="386" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="395" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="588" y="417" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Invoice Generator</text>
          <text class="dd-txt-muted" x="588" y="435" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Line items, tax, discount</text>
          <rect class="dd-mask" x="716" y="372" width="184" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="716" y="372" width="184" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="724" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="738" y="387" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="808" y="411" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Webhook Service</text>
          <text class="dd-txt-muted" x="808" y="429" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Deliver events to merchant</text>
          <text class="dd-txt-muted" x="808" y="442" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">endpoints</text>
          <rect class="dd-mask" x="940" y="372" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="372" width="196" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1038" y="411" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Usage Metering Service</text>
          <text class="dd-txt-muted" x="1038" y="429" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ingest events, aggregate,</text>
          <text class="dd-txt-muted" x="1038" y="442" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">deduplicate</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Billing Engine, Payment Gateway Adapter">
          <rect class="dd-mask" x="392" y="632" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="632" width="172" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="638" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="647" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="669" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Billing Engine</text>
          <text class="dd-txt-muted" x="478" y="687" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Proration, metering calc</text>
          <rect class="dd-mask" x="604" y="632" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="604" y="632" width="204" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="612" y="638" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="628" y="647" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="706" y="669" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Gateway Adapter</text>
          <text class="dd-txt-muted" x="706" y="687" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stripe, Adyen, Braintree</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Dunning Engine">
          <rect class="dd-mask" x="500" y="796" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="796" width="200" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="802" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="811" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="600" y="833" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dunning Engine</text>
          <text class="dd-txt-muted" x="600" y="851" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Retry schedule, grace periods</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Message Bus (Kafka)">
          <rect class="dd-mask" x="484" y="1024" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="484" y="1024" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="492" y="1030" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="510" y="1039" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="600" y="1063" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Bus (Kafka)</text>
          <text class="dd-txt-muted" x="600" y="1081" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topics: subscription.events,</text>
          <text class="dd-txt-muted" x="600" y="1094" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">invoice.events, payment.events, usag…</text>
          <text class="dd-wm-accent" x="708" y="1102" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: PostgreSQL (Primary), Redis, ClickHouse">
          <rect class="dd-mask" x="156" y="1220" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="156" y="1220" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="164" y="1226" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="178" y="1235" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="262" y="1257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL (Primary)</text>
          <text class="dd-txt-muted" x="262" y="1275" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Plans, Subs, Invoices, Payments</text>
          <rect class="dd-mask" x="408" y="1220" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="408" y="1220" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="416" y="1226" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="434" y="1235" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="502" y="1257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="502" y="1275" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cache, Locks, Idempotency)</text>
          <rect class="dd-mask" x="636" y="1220" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="636" y="1220" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="644" y="1226" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="660" y="1235" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="728" y="1257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ClickHouse</text>
          <text class="dd-txt-muted" x="728" y="1275" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Usage Events, Aggregates)</text>
          <rect class="dd-mask" x="860" y="1220" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="860" y="1220" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="868" y="1226" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="886" y="1235" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="952" y="1257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Store (S3)</text>
          <text class="dd-txt-muted" x="952" y="1275" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Invoice PDFs, Cold Archive</text>
        </g>
        <line class="dd-rule" x1="40" y1="1320" x2="1268" y2="1320" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1336" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-external" x="40" y="1348" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-security" x="160" y="1348" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="180" y="1356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="290" y="1348" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="310" y="1356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="405" y="1348" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="1356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="525" y="1348" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="545" y="1356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Component Responsibilities

| Component               | Responsibility                                                            |
| ----------------------- | ------------------------------------------------------------------------- |
| API Gateway             | Authentication, rate limiting, request routing, TLS termination           |
| Plan Service            | CRUD for pricing plans, prices, and tiers; plan versioning                |
| Subscription Service    | Lifecycle management: create, upgrade, downgrade, pause, cancel           |
| Billing Engine          | Proration calculation, metered usage pricing, discount application        |
| Invoice Generator       | Assembles invoices from subscription state, usage aggregates, and credits |
| Payment Gateway Adapter | Abstraction over external payment gateways; tokenization, charge, refund  |
| Dunning Engine          | Orchestrates retry schedules for failed payments, escalation policies     |
| Usage Metering Service  | Ingests usage events, deduplicates, aggregates per billing period         |
| Webhook Service         | Reliable event delivery to merchant endpoints with retry and signing      |
| Kafka                   | Decouples services; provides at-least-once delivery guarantees            |
| PostgreSQL              | Source of truth for all transactional data                                |
| Redis                   | Caching, distributed locks, idempotency key store, rate limiting          |
| ClickHouse              | Columnar store for high-volume usage events and analytics queries         |
| S3                      | Invoice PDFs, cold storage for archived usage events and audit logs       |

---

## 5. Deep Dive: Subscription Lifecycle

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1124" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-1-1-title 37-subscription-billing-1-1-desc">
        <title id="37-subscription-billing-1-1-title">State Machine</title>
        <desc id="37-subscription-billing-1-1-desc">State Machine diagram for State Machine illustrating relationships across [start], TRIALING, [start], ACTIVE and 5 related components.</desc>
        <defs>
          <pattern id="37-subscription-billing-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-subscription-billing-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-subscription-billing-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-subscription-billing-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-subscription-billing-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-subscription-billing-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 432,64 V 76 Q 432,84 440,84 H 452 Q 460,84 460,92 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 488,64 V 92 Q 488,100 496,100 H 644 Q 652,100 652,108 V 364 Q 652,372 644,372 H 495 Q 487,372 487,380 V 496" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-subscription-billing-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 483,208 V 220 Q 483,228 491,228 H 660 Q 668,228 668,236 V 380 Q 668,388 660,388 H 519 Q 511,388 511,396 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 437,208 V 236 Q 437,244 445,244 H 448 Q 456,244 456,252 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 433,352 V 396 Q 433,404 441,404 H 456 Q 464,404 464,412 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 479,352 V 412 Q 479,420 487,420 H 505 a 6,6 0 0,1 12,0 H 676 Q 684,420 684,428 V 764 Q 684,772 676,772 H 468 Q 460,772 460,780 V 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 425,560 V 572 Q 425,580 417,580 H 395 Q 387,580 387,588 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 341,688 V 604 Q 341,596 333,596 H 276 Q 268,596 268,588 V 444 Q 268,436 276,436 H 409 Q 417,436 417,444 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 364,752 V 780 Q 364,788 372,788 H 417 Q 425,788 425,796 V 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 460,560 V 604 Q 460,612 468,612 H 571 Q 579,612 579,620 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 533,688 V 636 Q 533,628 525,628 H 393 a 6,6 0 0,0 -12,0 H 347 a 6,6 0 0,0 -12,0 H 260 Q 252,628 252,620 V 460 Q 252,452 260,452 H 262 a 6,6 0 0,1 12,0 H 411 a 6,6 0 0,1 12,0 H 433 Q 441,452 441,460 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 495,560 V 636 Q 495,644 503,644 H 527 a 6,6 0 0,1 12,0 H 573 a 6,6 0 0,1 12,0 H 692 Q 700,644 700,652 V 796 Q 700,804 692,804 H 503 Q 495,804 495,812 V 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,912 V 924 Q 468,932 460,932 H 460 Q 452,932 452,940 V 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,64 V 92 Q 488,100 496,100 H 644 Q 652,100 652,108 V 364 Q 652,372 644,372 H 495 Q 487,372 487,380 V 496"/>
        <rect class="dd-mask" x="468" y="108" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="518" y="117" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATE (WITH TR…</text>
        <rect class="dd-mask" x="660" y="230" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="710" y="239" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATE (NO TRIA…</text>
        <rect class="dd-mask" x="526" y="235" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="576" y="244" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRIAL ENDS + PA…</text>
        <rect class="dd-mask" x="464" y="260" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="269" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRIAL ENDS + PA…</text>
        <rect class="dd-mask" x="472" y="444" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="522" y="453" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENT SUCCEEDS</text>
        <rect class="dd-mask" x="692" y="590" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="742" y="599" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GRACE PERIOD EX…</text>
        <rect class="dd-mask" x="395" y="628" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="437" y="637" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENT FAILS</text>
        <rect class="dd-mask" x="276" y="510" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="326" y="519" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENT SUCCEEDS</text>
        <rect class="dd-mask" x="344" y="769" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="394" y="778" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GRACE PERIOD EX…</text>
        <rect class="dd-mask" x="500" y="593" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="520" y="602" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAUSE</text>
        <rect class="dd-mask" x="368" y="609" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="392" y="618" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESUME</text>
        <rect class="dd-mask" x="548" y="625" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="598" y="634" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL (IMMEDIA…</text>
        <rect class="dd-mask" x="460" y="948" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="510" y="957" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PERIOD END REAC…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="432" cy="56" r="6" fill="#2d3142"/>
          <circle class="dd-filled-dia" cx="488" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: TRIALING">
          <rect class="dd-mask" x="384" y="144" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="144" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="410" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="460" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TRIALING</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: INCOMPLETE">
          <rect class="dd-mask" x="384" y="288" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="288" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="410" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="460" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INCOMPLETE</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: ACTIVE">
          <rect class="dd-mask" x="384" y="496" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="496" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="502" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="410" y="511" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="460" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ACTIVE</text>
          <text class="dd-wm-accent" x="528" y="554" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: PAST_DUE, PAUSED">
          <rect class="dd-mask" x="288" y="688" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="688" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="296" y="694" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="364" y="731" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PAST_DUE</text>
          <rect class="dd-mask" x="480" y="688" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="688" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="488" y="694" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="556" y="731" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PAUSED</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: CANCELED">
          <rect class="dd-mask" x="384" y="848" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="848" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="854" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="410" y="863" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="460" y="891" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CANCELED</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: EXPIRED">
          <rect class="dd-mask" x="384" y="976" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="976" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="982" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="410" y="991" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="460" y="1019" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EXPIRED</text>
        </g>
        <line class="dd-rule" x1="40" y1="1072" x2="920" y2="1072" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1088" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1100" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1100" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### State Transition Rules

| From       | To         | Trigger                              | Action                                            |
| ---------- | ---------- | ------------------------------------ | ------------------------------------------------- |
| (none)     | trialing   | Subscription created with trial      | Set trial_start, trial_end; no charge             |
| (none)     | active     | Subscription created without trial   | Charge immediately; generate first invoice        |
| (none)     | incomplete | First payment fails                  | Mark incomplete; dunning begins                   |
| trialing   | active     | Trial ends + payment succeeds        | Generate invoice; charge customer                 |
| trialing   | incomplete | Trial ends + payment fails           | Invoice open; dunning begins                      |
| trialing   | canceled   | Customer cancels during trial        | No charge; immediate cancellation                 |
| active     | past_due   | Renewal payment fails                | Invoice remains open; dunning begins              |
| active     | paused     | Customer requests pause              | Stop billing; optionally set resume date          |
| active     | canceled   | Customer cancels (immediate)         | Generate final invoice with proration credits     |
| active     | canceled   | Customer cancels (at period end)     | Set cancel_at_period_end; active until period_end |
| past_due   | active     | Retry payment succeeds               | Invoice marked paid; subscription restored        |
| past_due   | canceled   | Grace period expires or max retries  | Mark canceled; emit webhook                       |
| paused     | active     | Customer resumes or auto-resume date | Restart billing from resume date                  |
| canceled   | expired    | Current period end reached           | Terminal state; no further action                 |
| incomplete | active     | Payment succeeds within window       | Invoice paid; subscription activated              |
| incomplete | expired    | Payment window expires (48h)         | Terminal state                                    |

### Lifecycle Processing (Pseudocode)

```python
def process_subscription_lifecycle(subscription_id: str):
    sub = db.subscriptions.get(subscription_id)
    now = datetime.utcnow()

    if sub.status == "trialing" and now >= sub.trial_end:
        invoice = invoice_generator.create_invoice(sub)
        payment_result = payment_service.charge(invoice)

        if payment_result.success:
            return transition(sub, "active",
                current_period_start=sub.trial_end,
                current_period_end=calculate_next_period(sub))
        else:
            return transition(sub, "incomplete",
                failure_reason=payment_result.error)

    if sub.status == "active" and now >= sub.current_period_end:
        invoice = invoice_generator.create_renewal_invoice(sub)
        payment_result = payment_service.charge(invoice)

        if payment_result.success:
            return transition(sub, "active",
                current_period_start=sub.current_period_end,
                current_period_end=calculate_next_period(sub))
        else:
            return transition(sub, "past_due")

    if sub.status == "active" and sub.cancel_at_period_end and now >= sub.current_period_end:
        return transition(sub, "canceled",
            canceled_at=now)

    if sub.status == "past_due":
        dunning_engine.evaluate(sub)

    if sub.status == "canceled" and now >= sub.current_period_end:
        return transition(sub, "expired")


def transition(sub, new_status, **kwargs):
    previous_state = snapshot(sub)
    updated_sub = {**sub, "status": new_status, **kwargs,
                   "updated_at": datetime.utcnow(),
                   "version": sub.version + 1}

    rows_affected = db.subscriptions.update(
        subscription_id=sub.subscription_id,
        version=sub.version,  # optimistic lock
        new_values=updated_sub
    )
    if rows_affected == 0:
        raise ConcurrentModificationError("Retry required")

    db.subscription_events.insert(
        subscription_id=sub.subscription_id,
        event_type=f"subscription.{new_status}",
        previous_state=previous_state,
        new_state=snapshot(updated_sub)
    )

    kafka.publish("subscription.events", {
        "type": f"subscription.{new_status}",
        "subscription": updated_sub
    })

    return updated_sub
```

---

## 6. Deep Dive: Billing Models

### Model Overview

| Model              | Description                                  | Example                           | Calculation                               |
| ------------------ | -------------------------------------------- | --------------------------------- | ----------------------------------------- |
| Flat-rate          | Fixed price per billing period               | $49/month                         | `total = flat_price`                      |
| Per-seat           | Price per unit (users, licenses)             | $12/user/month                    | `total = price_per_seat * quantity`       |
| Usage-based        | Pay for what you use                         | $0.05/API call                    | `total = sum(tier_price * units_in_tier)` |
| Tiered (Graduated) | Different price per tier, charges accumulate | First 10K free, next 90K at $0.05 | `total = sum(units_in_tier * tier_rate)`  |
| Tiered (Volume)    | Single price based on total volume tier      | 0-10K: $0.10, 10K-100K: $0.07     | `total = total_units * tier_rate`         |
| Hybrid             | Combination of flat + per-seat + metered     | $49 base + $12/user + metered API | `total = flat + seats + metered`          |

### Graduated Tiered Pricing Calculation

```
Plan: API calls pricing
  Tier 1:  0 - 10,000     @ $0.00/call  (free tier)
  Tier 2:  10,001 - 100,000  @ $0.05/call
  Tier 3:  100,001+        @ $0.03/call

Customer used: 150,000 API calls this month

Calculation (Graduated — each tier charged independently):
  Tier 1: min(150000, 10000) = 10,000 calls * $0.00 = $0.00
  Tier 2: min(150000 - 10000, 90000) = 90,000 calls * $0.05 = $4,500.00
  Tier 3: 150000 - 100000 = 50,000 calls * $0.03 = $1,500.00

  Total = $0.00 + $4,500.00 + $1,500.00 = $6,000.00
```

### Volume Tiered Pricing Calculation

```
Plan: API calls pricing (Volume)
  Tier 1:  0 - 10,000        @ $0.10/call
  Tier 2:  10,001 - 100,000  @ $0.07/call
  Tier 3:  100,001+          @ $0.04/call

Customer used: 150,000 API calls this month

Calculation (Volume — single rate based on total volume):
  Total units: 150,000 falls in Tier 3
  Total = 150,000 * $0.04 = $6,000.00
```

### Hybrid Pricing Calculation

```
Plan: Enterprise Plan
  Component 1 (flat):     $499/month base fee
  Component 2 (per-seat): $29/user/month
  Component 3 (metered):  API calls (graduated tiers above)

Customer: 25 users, 150,000 API calls

  Flat fee:              $499.00
  Per-seat: 25 * $29 =   $725.00
  Metered (graduated):  $6,000.00
  ─────────────────────────────
  Subtotal:             $7,224.00
  Coupon (20% off):    -$1,444.80
  ─────────────────────────────
  Pre-tax:              $5,779.20
  Tax (9%):               $520.13
  ─────────────────────────────
  Total:                $6,299.33
```

### Pricing Engine (Pseudocode)

```python
def calculate_price(plan_prices: list, usage: dict, quantity: int) -> int:
    """Returns total amount in cents."""
    total_cents = 0

    for price in plan_prices:
        if price.price_type == "flat":
            total_cents += price.amount

        elif price.price_type == "per_seat":
            total_cents += price.amount * quantity

        elif price.price_type == "metered":
            meter_usage = usage.get(price.meter_id, 0)
            if price.transform_quantity:
                meter_usage = apply_transform(meter_usage, price.transform_quantity)
            total_cents += calculate_tiered_price(
                meter_usage, price.tiers, price.tier_mode
            )

    return total_cents


def calculate_tiered_price(units: int, tiers: list, mode: str) -> int:
    """Calculate tiered pricing based on mode."""
    if mode == "graduated":
        return calculate_graduated(units, tiers)
    elif mode == "volume":
        return calculate_volume(units, tiers)
    raise ValueError(f"Unknown tier mode: {mode}")


def calculate_graduated(units: int, tiers: list) -> int:
    total = 0
    remaining = units
    previous_upper = 0

    for tier in sorted(tiers, key=lambda t: t.sort_order):
        tier_upper = tier.up_to if tier.up_to else float('inf')
        tier_size = tier_upper - previous_upper
        units_in_tier = min(remaining, tier_size)

        total += units_in_tier * tier.unit_amount + tier.flat_amount
        remaining -= units_in_tier
        previous_upper = tier_upper

        if remaining <= 0:
            break

    return total


def calculate_volume(units: int, tiers: list) -> int:
    applicable_tier = None
    previous_upper = 0

    for tier in sorted(tiers, key=lambda t: t.sort_order):
        tier_upper = tier.up_to if tier.up_to else float('inf')
        if units <= tier_upper:
            applicable_tier = tier
            break
        previous_upper = tier_upper

    return units * applicable_tier.unit_amount + applicable_tier.flat_amount
```

---

## 7. Deep Dive: Proration

### When Proration Occurs

Proration is triggered whenever a subscription changes mid-cycle:

1. **Upgrade**: Customer moves to a more expensive plan
2. **Downgrade**: Customer moves to a less expensive plan
3. **Quantity change**: Adding or removing seats
4. **Mid-cycle cancellation**: Credit for unused time

### Proration Formula

```
Days remaining in period:
  days_remaining = (current_period_end - change_date) / total_period_days

Credit for unused old plan:
  credit = old_plan_price * (days_remaining / total_period_days)

Charge for new plan (remaining days):
  charge = new_plan_price * (days_remaining / total_period_days)

Net proration:
  proration_amount = charge - credit
  (positive = customer owes more, negative = customer gets credit)
```

### Proration Example: Mid-Cycle Upgrade

```
Scenario:
  Old plan: Basic ($49/month)
  New plan: Pro ($99/month)
  Billing cycle: July 1 - July 31 (31 days)
  Change date: July 16

Calculations:
  Days used on old plan:     15 days (July 1-15)
  Days remaining:            16 days (July 16-31)
  Total days in period:      31 days

  Credit for unused Basic:
    $49.00 * (16 / 31) = $25.29 credit

  Charge for Pro (remaining):
    $99.00 * (16 / 31) = $51.10 charge

  Net proration:
    $51.10 - $25.29 = $25.81 owed immediately

Invoice line items:
  1. "Unused time on Basic (Jul 16-31)"         -$25.29
  2. "Remaining time on Pro (Jul 16-31)"         +$51.10
  ─────────────────────────────────────────────
  Net charge:                                     $25.81

Next full invoice (Aug 1):
  "Pro Monthly"                                  $99.00
```

### Proration Example: Seat Addition

```
Scenario:
  Plan: Pro at $12/seat/month
  Current seats: 10
  New seats: 15 (adding 5)
  Billing cycle: July 1 - July 31 (31 days)
  Change date: July 21

Calculations:
  Days remaining: 10 days (July 21-31)
  Additional seats: 5

  Prorated charge for 5 new seats:
    $12.00 * 5 seats * (10 / 31) = $19.35

Invoice line item:
  1. "5 additional seats on Pro (Jul 21-31)"     +$19.35

Next full invoice (Aug 1):
  "Pro Monthly (15 seats @ $12)"                $180.00
```

### Proration Behaviors

| Behavior            | Description                                         | Use Case                     |
| ------------------- | --------------------------------------------------- | ---------------------------- |
| `create_prorations` | Generate proration line items on next invoice       | Default; most common         |
| `always_invoice`    | Generate and immediately charge a proration invoice | For significant upgrades     |
| `none`              | No proration; new price starts next cycle           | Simpler; for downgrades only |

### Proration Calculation (Pseudocode)

```python
def calculate_proration(
    old_plan_price: int,
    new_plan_price: int,
    old_quantity: int,
    new_quantity: int,
    period_start: datetime,
    period_end: datetime,
    change_date: datetime
) -> list:
    total_seconds = (period_end - period_start).total_seconds()
    remaining_seconds = (period_end - change_date).total_seconds()
    proration_ratio = remaining_seconds / total_seconds

    line_items = []

    # Credit for unused time on old plan
    old_total = old_plan_price * old_quantity
    credit_amount = round(old_total * proration_ratio)
    if credit_amount > 0:
        line_items.append({
            "description": f"Unused time on old plan ({change_date.date()} - {period_end.date()})",
            "type": "proration",
            "amount": -credit_amount,
            "proration_details": {
                "plan_price": old_plan_price,
                "quantity": old_quantity,
                "ratio": proration_ratio,
                "direction": "credit"
            }
        })

    # Charge for remaining time on new plan
    new_total = new_plan_price * new_quantity
    charge_amount = round(new_total * proration_ratio)
    if charge_amount > 0:
        line_items.append({
            "description": f"Remaining time on new plan ({change_date.date()} - {period_end.date()})",
            "type": "proration",
            "amount": charge_amount,
            "proration_details": {
                "plan_price": new_plan_price,
                "quantity": new_quantity,
                "ratio": proration_ratio,
                "direction": "charge"
            }
        })

    return line_items
```

---

## 8. Deep Dive: Invoice Generation

### Invoice Pipeline

```html preview title="Invoice Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice Pipeline</title>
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
      max-width: 1980px;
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
    svg { display: block; width: 100%; min-width: 1980px; }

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
    <h1>Invoice Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1980 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-2-2-title 37-subscription-billing-2-2-desc">
        <title id="37-subscription-billing-2-2-title">Invoice Pipeline</title>
        <desc id="37-subscription-billing-2-2-desc">Architecture diagram for Invoice Pipeline illustrating relationships across Step 1: Identify billable subs, Step 2: Calculate line items, Step 3: Apply discounts &amp; credits, Step 4: Calculate tax and 4 related components.</desc>
        <defs>
          <pattern id="37-subscription-billing-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-subscription-billing-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-subscription-billing-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-subscription-billing-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-subscription-billing-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-subscription-billing-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,146 H 220 V 150 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-subscription-billing-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 452,142 H 466 Q 472,142 472,148 V 148 Q 472,154 478,154 H 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 696,138 H 708 Q 716,138 716,146 V 150 Q 716,158 724,158 H 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 948,134 H 962 Q 968,134 968,140 V 140 Q 968,146 974,146 H 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 1192,146 H 1284" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 1436,146 H 1528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 1680,146 H 1772" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,146 H 220 V 150 H 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Step 1: Identify">
          <rect class="dd-mask" x="48" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="112" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 1: Identify</text>
          <text class="dd-txt-muted" x="124" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">billable subs</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Step 2: Calculate">
          <rect class="dd-mask" x="292" y="112" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="112" width="160" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="372" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 2: Calculate</text>
          <text class="dd-txt-muted" x="372" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">line items</text>
          <text class="dd-wm-accent" x="444" y="174" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Step 3: Apply">
          <rect class="dd-mask" x="544" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="112" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="568" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="620" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 3: Apply</text>
          <text class="dd-txt-muted" x="620" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">discounts &amp; credits</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Step 4: Calculate">
          <rect class="dd-mask" x="788" y="112" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="788" y="112" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="796" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="810" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="868" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 4: Calculate</text>
          <text class="dd-txt-muted" x="868" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">tax</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Step 5: Generate">
          <rect class="dd-mask" x="1040" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1040" y="112" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1048" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1062" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1116" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 5: Generate</text>
          <text class="dd-txt-muted" x="1116" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PDF</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Step 6: Finalize">
          <rect class="dd-mask" x="1284" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1284" y="112" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1292" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1306" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1360" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 6: Finalize</text>
          <text class="dd-txt-muted" x="1360" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">invoice</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Step 7: Attempt">
          <rect class="dd-mask" x="1528" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1528" y="112" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1536" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1550" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1604" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 7: Attempt</text>
          <text class="dd-txt-muted" x="1604" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">payment</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Step 8: Emit">
          <rect class="dd-mask" x="1772" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="1772" y="112" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="1780" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1794" y="127" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="1848" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 8: Emit</text>
          <text class="dd-txt-muted" x="1848" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">webhook event</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1940" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="275" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### Step-by-Step Invoice Generation

```python
def generate_invoice(subscription_id: str) -> Invoice:
    sub = db.subscriptions.get(subscription_id)
    plan = db.plans.get(sub.plan_id)
    prices = db.plan_prices.list(plan_id=plan.plan_id)

    # Step 1: Create draft invoice
    invoice = db.invoices.create(
        tenant_id=sub.tenant_id,
        customer_id=sub.customer_id,
        subscription_id=sub.subscription_id,
        invoice_number=generate_invoice_number(sub.tenant_id),
        status="draft",
        currency=plan.currency,
        period_start=sub.current_period_start,
        period_end=sub.current_period_end,
        due_date=sub.current_period_end
    )

    line_items = []

    # Step 2: Calculate line items
    for price in prices:
        if price.price_type == "flat":
            line_items.append(create_line_item(
                invoice_id=invoice.invoice_id,
                description=f"{plan.name} — base fee",
                type="subscription",
                quantity=1,
                unit_amount=price.amount,
                amount=price.amount
            ))

        elif price.price_type == "per_seat":
            amount = price.amount * sub.quantity
            line_items.append(create_line_item(
                invoice_id=invoice.invoice_id,
                description=f"{plan.name} ({sub.quantity} {price.unit_label}s @ ${price.amount / 100:.2f})",
                type="subscription",
                quantity=sub.quantity,
                unit_amount=price.amount,
                amount=amount
            ))

        elif price.price_type == "metered":
            usage_agg = db.usage_aggregates.get(
                subscription_id=sub.subscription_id,
                meter_id=price.meter_id,
                period_start=sub.current_period_start
            )
            metered_amount = calculate_tiered_price(
                usage_agg.total_quantity,
                db.price_tiers.list(price_id=price.price_id),
                price.tier_mode
            )
            line_items.append(create_line_item(
                invoice_id=invoice.invoice_id,
                description=f"{price.unit_label}: {usage_agg.total_quantity:,} units",
                type="metered",
                quantity=usage_agg.total_quantity,
                unit_amount=0,  # varies by tier
                amount=metered_amount,
                meter_id=price.meter_id
            ))

    # Add any pending proration line items
    pending_prorations = db.pending_prorations.list(
        subscription_id=sub.subscription_id, applied=False
    )
    for proration in pending_prorations:
        line_items.append(create_line_item(
            invoice_id=invoice.invoice_id,
            description=proration.description,
            type="proration",
            amount=proration.amount,
            proration_details=proration.details
        ))
        db.pending_prorations.mark_applied(proration.id)

    # Step 3: Apply discounts
    subtotal = sum(li.amount for li in line_items)
    discount_amount = 0

    if sub.coupon_id:
        coupon = db.coupons.get(sub.coupon_id)
        if coupon.is_valid():
            if coupon.type == "percent_off":
                discount_amount = -round(subtotal * coupon.percent_off / 100)
            elif coupon.type == "amount_off":
                discount_amount = -min(coupon.amount_off, subtotal)

            line_items.append(create_line_item(
                invoice_id=invoice.invoice_id,
                description=f"Coupon {coupon.code} ({coupon.display()})",
                type="discount",
                amount=discount_amount
            ))

    # Apply customer credit balance
    customer_credit = db.customer_credits.get_balance(sub.customer_id, plan.currency)
    credit_to_apply = 0
    pre_credit_total = subtotal + discount_amount
    if customer_credit > 0 and pre_credit_total > 0:
        credit_to_apply = min(customer_credit, pre_credit_total)
        db.customer_credits.deduct(sub.customer_id, plan.currency, credit_to_apply)
        line_items.append(create_line_item(
            invoice_id=invoice.invoice_id,
            description="Credit balance applied",
            type="credit",
            amount=-credit_to_apply
        ))

    # Step 4: Calculate tax
    taxable_amount = subtotal + discount_amount
    tax_result = tax_engine.calculate(
        customer_id=sub.customer_id,
        amount=taxable_amount,
        currency=plan.currency
    )
    if tax_result.tax_amount > 0:
        line_items.append(create_line_item(
            invoice_id=invoice.invoice_id,
            description=f"Tax ({tax_result.rate}%)",
            type="tax",
            amount=tax_result.tax_amount
        ))

    # Step 5: Finalize invoice
    total = subtotal + discount_amount + tax_result.tax_amount
    amount_due = total - credit_to_apply

    db.invoices.update(invoice.invoice_id,
        subtotal=subtotal,
        discount_total=discount_amount,
        tax_total=tax_result.tax_amount,
        total=total,
        credit_applied=credit_to_apply,
        amount_paid=0,
        amount_due=max(0, amount_due),
        status="open",
        finalized_at=datetime.utcnow()
    )

    # Step 6: Generate PDF asynchronously
    kafka.publish("invoice.pdf_generation", {
        "invoice_id": invoice.invoice_id
    })

    return invoice
```

### Batch Invoice Generation (Cron Job)

```python
def billing_cycle_job():
    """
    Runs every hour. Finds subscriptions whose current_period_end
    falls within the next hour window and generates invoices.
    """
    now = datetime.utcnow()
    window_end = now + timedelta(hours=1)

    subscriptions = db.subscriptions.find(
        status__in=["active", "trialing"],
        current_period_end__gte=now,
        current_period_end__lt=window_end
    )

    # Partition by tenant for parallel processing
    by_tenant = group_by(subscriptions, key=lambda s: s.tenant_id)

    for tenant_id, tenant_subs in by_tenant.items():
        for sub in tenant_subs:
            kafka.publish("billing.generate_invoice", {
                "subscription_id": sub.subscription_id,
                "idempotency_key": f"inv_{sub.subscription_id}_{sub.current_period_end.isoformat()}"
            })
```

---

## 9. Deep Dive: Payment Processing

### Payment Flow

```html preview title="Payment Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment Flow</title>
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
    <h1>Payment Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 904" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-3-3-title 37-subscription-billing-3-3-desc">
        <title id="37-subscription-billing-3-3-title">Payment Flow</title>
        <desc id="37-subscription-billing-3-3-desc">Architecture diagram for Payment Flow illustrating relationships across Invoice finalized, Check idempotency key (duplicate -&gt; return cached result), Create payment record (status: pending), Call Payment Gateway (Stripe,</desc>
        <defs>
          <pattern id="37-subscription-billing-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-subscription-billing-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-subscription-billing-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-subscription-billing-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-subscription-billing-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-subscription-billing-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 476,244 V 261 Q 476,264 473,264 H 473 Q 470,264 470,267 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 488,376 V 396 H 492 V 440" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-subscription-billing-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 454,508 V 520 Q 454,528 446,528 H 362 Q 354,528 354,536 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 510,508 V 536 Q 510,544 518,544 H 600 Q 608,544 608,552 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 358,672 V 684 Q 358,692 366,692 H 376 Q 384,692 384,700 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 612,672 V 700 Q 612,708 604,708 H 584 Q 576,708 576,716 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-3-3-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,376 V 396 H 492 V 440"/>
        <rect class="dd-mask" x="378" y="535" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="544" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUCCESS</text>
        <rect class="dd-mask" x="533" y="525" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="559" y="534" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAILURE</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Invoice finalized">
          <rect class="dd-mask" x="400" y="48" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="48" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Invoice finalized</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Check idempotency key">
          <rect class="dd-mask" x="364" y="176" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="176" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="191" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check idempotency key</text>
          <text class="dd-txt-muted" x="480" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(duplicate -&gt; return cached result)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Create payment record">
          <rect class="dd-mask" x="384" y="308" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="308" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="314" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="323" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="345" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create payment record</text>
          <text class="dd-txt-muted" x="478" y="363" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(status: pending)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Call Payment Gateway">
          <rect class="dd-mask" x="392" y="440" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="440" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="446" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="455" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="482" y="477" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Call Payment Gateway</text>
          <text class="dd-txt-muted" x="482" y="495" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Stripe, Adyen)</text>
          <text class="dd-wm-accent" x="564" y="502" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Mark payment succeeded, Mark payment failed">
          <rect class="dd-mask" x="248" y="588" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="588" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="256" y="594" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="270" y="603" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="354" y="627" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mark payment succeeded</text>
          <text class="dd-txt-muted" x="354" y="645" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Mark invoice paid · Advance sub</text>
          <text class="dd-txt-muted" x="354" y="658" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">period</text>
          <rect class="dd-mask" x="500" y="588" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="588" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="594" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="603" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="608" y="627" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mark payment failed</text>
          <text class="dd-txt-muted" x="608" y="645" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Enqueue dunning retry · Mark sub</text>
          <text class="dd-txt-muted" x="608" y="658" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">past_due</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Emit webhook, Emit webhook">
          <rect class="dd-mask" x="308" y="752" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="308" y="752" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="316" y="758" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="330" y="767" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="384" y="789" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Emit webhook</text>
          <text class="dd-txt-muted" x="384" y="807" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">invoice.paid</text>
          <rect class="dd-mask" x="500" y="752" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="500" y="752" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="508" y="758" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="522" y="767" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="576" y="789" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Emit webhook</text>
          <text class="dd-txt-muted" x="576" y="807" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">payment.failed</text>
        </g>
        <line class="dd-rule" x1="40" y1="852" x2="920" y2="852" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="868" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="880" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="888" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="880" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="888" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="880" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="888" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="385" y="880" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="888" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### Idempotent Payment Processing

```python
def process_payment(invoice_id: str, idempotency_key: str) -> Payment:
    # Check idempotency — prevent double charges
    existing = redis.get(f"idem:pay:{idempotency_key}")
    if existing:
        return db.payments.get(existing)

    # Also check DB (Redis may have evicted)
    existing_db = db.payments.find_by_idempotency_key(idempotency_key)
    if existing_db:
        redis.setex(f"idem:pay:{idempotency_key}", 86400, existing_db.payment_id)
        return existing_db

    invoice = db.invoices.get(invoice_id)
    if invoice.status != "open":
        raise InvalidStateError(f"Invoice {invoice_id} is {invoice.status}, expected open")

    sub = db.subscriptions.get(invoice.subscription_id)
    payment_method = resolve_payment_method(sub)

    # Create payment record before calling gateway
    payment = db.payments.create(
        tenant_id=invoice.tenant_id,
        customer_id=invoice.customer_id,
        invoice_id=invoice.invoice_id,
        status="processing",
        amount=invoice.amount_due,
        currency=invoice.currency,
        payment_method_type=payment_method.type,
        payment_method_id=payment_method.id,
        idempotency_key=idempotency_key
    )

    # Store idempotency mapping immediately
    redis.setex(f"idem:pay:{idempotency_key}", 86400, payment.payment_id)

    try:
        # Call external payment gateway with gateway-level idempotency
        gateway_result = payment_gateway.charge(
            amount=invoice.amount_due,
            currency=invoice.currency,
            payment_method_token=payment_method.token,
            idempotency_key=f"gw_{idempotency_key}",
            metadata={
                "invoice_id": str(invoice.invoice_id),
                "tenant_id": str(invoice.tenant_id)
            }
        )

        if gateway_result.status == "succeeded":
            db.payments.update(payment.payment_id,
                status="succeeded",
                gateway_payment_id=gateway_result.id,
                gateway_response=gateway_result.raw
            )
            db.invoices.update(invoice.invoice_id,
                status="paid",
                amount_paid=invoice.amount_due,
                amount_due=0,
                paid_at=datetime.utcnow()
            )

            kafka.publish("payment.events", {
                "type": "payment.succeeded",
                "payment_id": payment.payment_id,
                "invoice_id": invoice.invoice_id
            })

            return db.payments.get(payment.payment_id)

        else:
            db.payments.update(payment.payment_id,
                status="failed",
                gateway_payment_id=gateway_result.id,
                failure_code=gateway_result.decline_code,
                failure_message=gateway_result.message,
                gateway_response=gateway_result.raw
            )

            kafka.publish("payment.events", {
                "type": "payment.failed",
                "payment_id": payment.payment_id,
                "invoice_id": invoice.invoice_id,
                "failure_code": gateway_result.decline_code
            })

            return db.payments.get(payment.payment_id)

    except GatewayTimeoutError:
        # Unknown state — query gateway to reconcile
        kafka.publish("payment.reconciliation", {
            "payment_id": payment.payment_id,
            "gateway_idempotency_key": f"gw_{idempotency_key}"
        })
        return db.payments.get(payment.payment_id)
```

### PCI Compliance Architecture

```
Customer Browser                Our System              Payment Gateway
      │                             │                        │
      │  Card number: 4242...       │                        │
      │─────────────────────────────┼───────────────────────►│
      │  (Direct to gateway via     │                        │
      │   client-side SDK /         │                        │
      │   Stripe.js / iframe)       │                        │
      │                             │                        │
      │◄──── Token: tok_abc123 ─────┼────────────────────────│
      │                             │                        │
      │  Send token to our API      │                        │
      │────────────────────────────►│                        │
      │                             │                        │
      │                             │  Charge with token     │
      │                             │───────────────────────►│
      │                             │                        │
      │                             │◄── Charge result ──────│
      │                             │                        │

Key principle: Raw card numbers NEVER touch our servers.
  - Client-side tokenization via gateway's JavaScript SDK
  - Our system only handles tokens (tok_xxx, pm_xxx)
  - Reduces PCI scope from SAQ-D to SAQ-A
  - Payment method tokens stored as opaque strings
```

---

## 10. Deep Dive: Dunning & Retry

### Dunning Overview

Dunning is the process of recovering failed payments. A well-designed dunning system reduces involuntary churn (customers who leave because of payment failures, not because they want to).

### Retry Schedule

```
Payment Failure Timeline:
─────────────────────────────────────────────────────────────►
Day 0      Day 1     Day 3      Day 5      Day 7     Day 14
  │          │         │          │          │          │
  ▼          ▼         ▼          ▼          ▼          ▼
Fail     Retry 1   Retry 2    Retry 3    Retry 4   Final
         +Email    +Email     +In-app    +Email     Retry
         notice    warning    banner     urgent     +Cancel
                                                    warning

  ├──────── Grace Period (14 days) ────────────────────┤
                                                        │
                                                        ▼
                                                   Cancel sub
                                                   (involuntary
                                                    churn)
```

### Smart Retry Strategy

```python
RETRY_SCHEDULE = [
    {"delay_hours": 24,  "attempt": 1},
    {"delay_hours": 72,  "attempt": 2},
    {"delay_hours": 120, "attempt": 3},
    {"delay_hours": 168, "attempt": 4},
    {"delay_hours": 336, "attempt": 5},  # day 14
]

# Smart retry timing: retry at times when payments are more likely to succeed
OPTIMAL_RETRY_HOURS = [10, 14, 17]  # 10am, 2pm, 5pm local time

DECLINE_CODE_STRATEGY = {
    # Hard declines — do not retry
    "stolen_card":         {"retry": False, "action": "cancel_immediately"},
    "fraudulent":          {"retry": False, "action": "cancel_immediately"},
    "card_not_supported":  {"retry": False, "action": "request_new_method"},

    # Soft declines — retry with backoff
    "insufficient_funds":  {"retry": True,  "action": "retry_with_backoff"},
    "processing_error":    {"retry": True,  "action": "retry_soon"},
    "expired_card":        {"retry": False, "action": "request_new_method"},
    "generic_decline":     {"retry": True,  "action": "retry_with_backoff"},

    # Issuer temporary failures
    "issuer_not_available":{"retry": True,  "action": "retry_soon"},
    "try_again_later":     {"retry": True,  "action": "retry_soon"},
}


def evaluate_dunning(subscription_id: str):
    sub = db.subscriptions.get(subscription_id)
    invoice = db.invoices.find_open(subscription_id=sub.subscription_id)
    if not invoice:
        return

    last_payment = db.payments.find_latest(invoice_id=invoice.invoice_id)
    decline_strategy = DECLINE_CODE_STRATEGY.get(
        last_payment.failure_code, {"retry": True, "action": "retry_with_backoff"}
    )

    if not decline_strategy["retry"]:
        handle_hard_decline(sub, invoice, decline_strategy["action"])
        return

    attempt_count = db.payments.count(invoice_id=invoice.invoice_id)
    if attempt_count >= len(RETRY_SCHEDULE):
        # Max retries exhausted
        cancel_subscription(sub, reason="max_dunning_retries_exhausted")
        mark_invoice_uncollectible(invoice)
        return

    # Check grace period
    first_failure = db.payments.find_first_failure(invoice_id=invoice.invoice_id)
    grace_period_end = first_failure.created_at + timedelta(days=14)
    if datetime.utcnow() > grace_period_end:
        cancel_subscription(sub, reason="grace_period_expired")
        mark_invoice_uncollectible(invoice)
        return

    # Schedule next retry
    schedule = RETRY_SCHEDULE[attempt_count]
    next_retry_at = last_payment.created_at + timedelta(hours=schedule["delay_hours"])

    # Adjust to optimal retry hour in customer's timezone
    customer_tz = get_customer_timezone(sub.customer_id)
    next_retry_at = adjust_to_optimal_hour(next_retry_at, customer_tz)

    kafka.publish("dunning.schedule", {
        "subscription_id": sub.subscription_id,
        "invoice_id": invoice.invoice_id,
        "attempt_number": attempt_count + 1,
        "retry_at": next_retry_at.isoformat(),
        "idempotency_key": f"retry_{invoice.invoice_id}_{attempt_count + 1}"
    })

    # Send appropriate notification
    send_dunning_notification(sub, invoice, attempt_count)


def send_dunning_notification(sub, invoice, attempt_count):
    notifications = {
        0: {"channel": "email", "template": "payment_failed_notice"},
        1: {"channel": "email", "template": "payment_retry_warning"},
        2: {"channel": "email+in_app", "template": "update_payment_method"},
        3: {"channel": "email", "template": "urgent_payment_required"},
        4: {"channel": "email", "template": "final_cancellation_warning"},
    }
    config = notifications.get(attempt_count, notifications[4])
    notification_service.send(
        customer_id=sub.customer_id,
        channel=config["channel"],
        template=config["template"],
        data={
            "invoice_amount": invoice.amount_due,
            "update_payment_url": generate_payment_update_url(sub),
            "grace_period_end": calculate_grace_end(invoice)
        }
    )
```

### Dunning Metrics

| Metric                   | Target   | Description                                                          |
| ------------------------ | -------- | -------------------------------------------------------------------- |
| Recovery rate            | > 70%    | Percentage of initially failed payments eventually recovered         |
| Avg recovery time        | < 5 days | Average days from first failure to successful payment                |
| Involuntary churn rate   | < 2%     | Percentage of active subscriptions lost to payment failure per month |
| Smart retry success rate | > 40%    | Percentage of smart-timed retries that succeed                       |

---

## 11. Deep Dive: Usage-Based Billing

### Event Ingestion Architecture

```
                          ┌─────────────────────┐
   Client SDKs ──────────►│   Ingestion API      │
   (HTTP POST)            │   (Stateless)        │
                          │                      │
                          │  - Validate schema   │
                          │  - Check idempotency │
                          │  - Return 202        │
                          └──────────┬───────────┘
                                     │
                              ┌──────▼──────┐
                              │    Kafka     │
                              │ usage.events │
                              │ (partitioned │
                              │  by sub_id)  │
                              └──────┬───────┘
                                     │
                    ┌────────────────┤────────────────┐
                    │                │                 │
           ┌────────▼───────┐ ┌─────▼──────┐  ┌──────▼──────┐
           │ Deduplication  │ │ Aggregation │  │  Cold Store  │
           │ Worker         │ │ Worker      │  │  Writer      │
           │                │ │             │  │              │
           │ Bloom filter + │ │ Increment   │  │ Batch write  │
           │ idempotency    │ │ usage_agg   │  │ to ClickHouse│
           │ table check    │ │ per sub +   │  │ / S3 Parquet │
           │                │ │ meter +     │  │              │
           │                │ │ period      │  │              │
           └────────────────┘ └─────────────┘  └─────────────┘
```

### Idempotent Event Processing

```python
class UsageEventProcessor:
    def __init__(self):
        self.bloom_filter = ScalableBloomFilter(
            initial_capacity=10_000_000,
            error_rate=0.001
        )

    def process_event(self, event: dict) -> bool:
        idem_key = f"{event['tenant_id']}:{event['idempotency_key']}"

        # Fast path: Bloom filter check (probabilistic, no false negatives)
        if idem_key in self.bloom_filter:
            # Possible duplicate — verify against DB
            if db.usage_events.exists(
                tenant_id=event["tenant_id"],
                idempotency_key=event["idempotency_key"]
            ):
                return False  # confirmed duplicate, skip

        # Not a duplicate — process
        db.usage_events.insert(
            tenant_id=event["tenant_id"],
            subscription_id=event["subscription_id"],
            meter_id=event["meter_id"],
            quantity=event["quantity"],
            timestamp=event["timestamp"],
            idempotency_key=event["idempotency_key"],
            properties=event.get("properties")
        )

        # Update running aggregate (atomic increment)
        period_start = get_billing_period_start(
            event["subscription_id"], event["timestamp"]
        )
        db.usage_aggregates.upsert(
            subscription_id=event["subscription_id"],
            meter_id=event["meter_id"],
            period_start=period_start,
            increment_quantity=event["quantity"],
            last_event_at=event["timestamp"]
        )

        # Add to bloom filter
        self.bloom_filter.add(idem_key)

        return True
```

### Aggregation Strategy

```
Raw Events → Hourly Pre-aggregates → Period Aggregates → Invoice Line Item

Example:
  Subscription: sub_7a8b9c0d
  Meter: api_calls
  Billing period: July 1 - July 31

  Hourly aggregates (stored in ClickHouse):
    2024-07-01 00:00  →  1,250 calls
    2024-07-01 01:00  →    890 calls
    2024-07-01 02:00  →    340 calls
    ...
    2024-07-31 23:00  →  1,100 calls

  Period aggregate (stored in PostgreSQL):
    period: 2024-07-01 to 2024-07-31
    total_quantity: 2,450,000 calls

  At invoice time:
    Fetch period aggregate → Apply tiered pricing → Generate line item
```

### Real-Time Usage Dashboard Query

```sql
-- Current period usage for a subscription
SELECT
    m.meter_id,
    m.display_name,
    ua.total_quantity,
    ua.period_start,
    ua.period_end,
    ua.updated_at AS last_updated
FROM usage_aggregates ua
JOIN meters m ON m.meter_id = ua.meter_id
WHERE ua.subscription_id = $1
  AND ua.period_start = $2
ORDER BY m.display_name;

-- Hourly breakdown (from ClickHouse for high-cardinality queries)
SELECT
    toStartOfHour(timestamp) AS hour,
    meter_id,
    sum(quantity) AS total
FROM usage_events
WHERE subscription_id = $1
  AND timestamp >= $2
  AND timestamp < $3
GROUP BY hour, meter_id
ORDER BY hour;
```

---

## 12. Deep Dive: Revenue Recognition

### ASC 606 Five-Step Model

Revenue recognition for subscription businesses follows ASC 606 (IFRS 15 internationally):

```
Step 1: Identify the contract
  → Subscription agreement between merchant and customer

Step 2: Identify performance obligations
  → Each billing period is a separate performance obligation
  → Usage-based components recognized as consumed

Step 3: Determine transaction price
  → Invoice total (including discounts, excluding tax)

Step 4: Allocate price to performance obligations
  → Monthly subscriptions: full amount allocated to the month
  → Annual subscriptions: allocated proportionally across 12 months
  → Setup fees: spread over expected contract duration

Step 5: Recognize revenue when obligation is satisfied
  → Over time: ratably across the service period
  → Usage-based: as consumption occurs
```

### Revenue Recognition Entries

```
Scenario: Annual plan at $1,200/year, paid upfront on Jan 1

January 1 (Payment received):
  Debit:  Cash                     $1,200
  Credit: Deferred Revenue         $1,200

January 31 (One month of service delivered):
  Debit:  Deferred Revenue           $100
  Credit: Recognized Revenue         $100

February 28:
  Debit:  Deferred Revenue           $100
  Credit: Recognized Revenue         $100

... (repeated monthly through December)

Balance sheet at March 31:
  Deferred Revenue: $1,200 - (3 * $100) = $900
  Recognized Revenue (Q1): $300
```

### Revenue Recognition Data Model

```sql
CREATE TABLE revenue_schedule (
    schedule_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL,
    invoice_id          UUID NOT NULL REFERENCES invoices(invoice_id),
    line_item_id        UUID NOT NULL REFERENCES invoice_line_items(line_item_id),
    recognition_date    DATE NOT NULL,
    amount              BIGINT NOT NULL,           -- cents to recognize
    recognized          BOOLEAN NOT NULL DEFAULT FALSE,
    recognized_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_rev_schedule UNIQUE (line_item_id, recognition_date)
);

CREATE INDEX idx_rev_schedule_date ON revenue_schedule(recognition_date)
    WHERE recognized = FALSE;
CREATE INDEX idx_rev_schedule_tenant ON revenue_schedule(tenant_id, recognition_date);
```

### Revenue Schedule Generation

```python
def generate_revenue_schedule(invoice: Invoice, line_items: list):
    schedules = []

    for item in line_items:
        if item.type in ("tax", "discount", "credit"):
            continue  # Tax and discounts are not revenue

        if item.period_start and item.period_end:
            # Spread revenue across the service period
            total_days = (item.period_end - item.period_start).days
            daily_amount = item.amount / total_days

            current_date = item.period_start.date()
            end_date = item.period_end.date()
            remaining = item.amount

            while current_date < end_date:
                month_end = min(
                    end_date,
                    (current_date.replace(day=1) + timedelta(days=32)).replace(day=1)
                )
                days_in_chunk = (month_end - current_date).days
                chunk_amount = round(daily_amount * days_in_chunk)

                # Adjust last chunk to avoid rounding drift
                if month_end == end_date:
                    chunk_amount = remaining

                schedules.append({
                    "invoice_id": invoice.invoice_id,
                    "line_item_id": item.line_item_id,
                    "recognition_date": current_date,
                    "amount": chunk_amount
                })

                remaining -= chunk_amount
                current_date = month_end

    db.revenue_schedule.bulk_insert(schedules)
```

---

## 13. Scaling Strategy

### Database Sharding

```
Sharding Strategy: Shard by tenant_id (merchant)

Rationale:
  - All queries for a subscription include tenant_id
  - Invoices, payments, usage events all tied to a tenant
  - Avoids cross-shard joins (all merchant data co-located)
  - Supports tenant isolation for compliance

Shard Layout:
  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
  │  Shard 0     │  │  Shard 1     │  │  Shard 2     │
  │              │  │              │  │              │
  │ tenant_id    │  │ tenant_id    │  │ tenant_id    │
  │ hash % 64   │  │ hash % 64   │  │ hash % 64   │
  │ = 0..15     │  │ = 16..31    │  │ = 32..47    │
  │              │  │              │  │              │
  │ ~2,500      │  │ ~2,500      │  │ ~2,500      │
  │ tenants     │  │ tenants     │  │ tenants     │
  └──────────────┘  └──────────────┘  └──────────────┘
                                      ... (4 shards for 64 virtual slots)

Virtual sharding: 64 virtual shards mapped to 4 physical shards initially.
  Scale to 8 physical shards by splitting virtual shard ranges.

Large tenants: Dedicated shard for tenants with > 1M subscriptions.
  Prevents noisy neighbor problems.
```

### Event Processing at Scale

```
Usage Event Throughput: 100K events/sec peak

Architecture:
  Kafka cluster: 3 brokers, replication factor 3
  usage.events topic: 128 partitions (partitioned by subscription_id hash)
  Consumer group: 32 workers (4 per physical host, 8 hosts)

  Each worker processes ~3,125 events/sec
  Processing time per event: ~1ms (validate + deduplicate + aggregate)

Scaling levers:
  1. Add partitions + consumers (linear horizontal scale)
  2. Batch aggregation writes (100 events per DB write)
  3. Local aggregation in consumer (flush every 5 seconds)
  4. ClickHouse for raw event storage (columnar, compressed)

Backpressure:
  - Consumer lag monitored via Kafka consumer group metrics
  - If lag > 1M events: auto-scale consumer group
  - If lag > 10M events: alert + throttle ingestion API (429)
```

### Read Replicas and Caching

```
Write Path (strong consistency):
  API → PostgreSQL Primary (per shard)
  Used for: subscription mutations, invoice finalization, payment recording

Read Path (eventual consistency):
  API → Redis Cache → PostgreSQL Read Replica
  Used for: subscription details, invoice history, usage dashboards

Cache Strategy:
  Subscription details:     Cache for 60 seconds (invalidate on change)
  Plan details:             Cache for 5 minutes (rarely change)
  Invoice (finalized):      Cache indefinitely (immutable once paid)
  Usage aggregates:         Cache for 30 seconds (frequently updated)
  Customer credit balance:  No cache (always read from primary)

Read Replica Configuration:
  2 synchronous replicas per shard (zero RPO)
  Streaming replication lag: < 100ms typical
  Failover: automatic promotion via Patroni
```

### Hot Spot Mitigation

```
Problem: Large tenant with 5M subscriptions, all renewing on the 1st of month
  → 5M invoices + 5M payment attempts in one billing window

Solutions:
  1. Billing cycle jitter: Spread billing anchors across the month
     - New subscriptions get anchor = signup_day (not 1st)
     - Existing: migrate gradually with proration

  2. Rate-limited billing queue:
     - Produce all invoice jobs to Kafka
     - Consume at controlled rate per tenant (e.g., 1K invoices/sec)
     - Prevents database write spikes

  3. Dedicated shard for large tenants:
     - Isolated DB for tenants > 1M subscriptions
     - Independent scaling of compute and storage

  4. Pre-computation:
     - Calculate invoice amounts 24 hours before billing date
     - Store as "draft invoices" — finalize and charge at billing time
     - Reduces billing window computation load by 80%
```

---

## 14. Deployment Architecture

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
    svg { display: block; width: 100%; min-width: 996px; }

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
      <svg viewBox="0 0 996 824" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-4-4-title 37-subscription-billing-4-4-desc">
        <title id="37-subscription-billing-4-4-title">Deployment Architecture</title>
        <desc id="37-subscription-billing-4-4-desc">Architecture diagram for 14. Deployment Architecture illustrating relationships across Ingress Controller (NGINX / AWS ALB), API Gateway Pod (Kong / custom, 3-10 replicas, HPA), Core Services: Plan Svc (2) | Sub Svc (5) </desc>
        <defs>
          <pattern id="37-subscription-billing-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-subscription-billing-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-subscription-billing-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-subscription-billing-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-subscription-billing-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-subscription-billing-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 488,152 V 196 H 492 V 280" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-subscription-billing-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 484,348 V 378 Q 484,384 490,384 H 490 Q 496,384 496,390 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 480,536 V 564 Q 480,572 472,572 H 459 Q 451,572 451,580 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 772,160 V 204 Q 772,212 780,212 H 900 Q 908,212 908,220 V 580 Q 908,588 900,588 H 533 Q 525,588 525,596 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-4-4-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,152 V 196 H 492 V 280"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Ingress Controller (NGINX / AWS ALB), CronJobs:, External Dependencies:">
          <rect class="dd-mask" x="372" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="84" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="396" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="488" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ingress Controller (NGINX /</text>
          <text class="dd-txt-ink" x="488" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AWS ALB)</text>
          <rect class="dd-mask" x="656" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="680" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="772" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CronJobs:</text>
          <text class="dd-txt-muted" x="772" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">billing-cycle-scanner (15m) |</text>
          <text class="dd-txt-muted" x="772" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dunning-evaluator (1h) | usage-recon…</text>
          <rect class="dd-mask" x="88" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="76" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="204" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">External Dependencies:</text>
          <text class="dd-txt-muted" x="204" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL (Primary + 2</text>
          <text class="dd-txt-muted" x="204" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Replicas/shard) | Redis (3-node) | K…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway Pod (Kong / custom, 3-10 replicas, HPA)">
          <rect class="dd-mask" x="372" y="280" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="280" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="286" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="295" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="488" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway Pod (Kong /</text>
          <text class="dd-txt-ink" x="488" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">custom, 3-10 replicas, HPA)</text>
          <text class="dd-wm-accent" x="596" y="342" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Core Services:">
          <rect class="dd-mask" x="372" y="452" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="372" y="452" width="232" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="380" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="394" y="467" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="488" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Core Services:</text>
          <text class="dd-txt-muted" x="488" y="509" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Plan Svc (2) | Sub Svc (5) | Inv Gen</text>
          <text class="dd-txt-muted" x="488" y="522" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(3) | Pay Svc (3) | Use Mtr Svc (4)…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Background Workers:">
          <rect class="dd-mask" x="372" y="656" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="372" y="656" width="232" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="380" y="662" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="396" y="671" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="488" y="695" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Background Workers:</text>
          <text class="dd-txt-muted" x="488" y="713" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Billing Cycle (3) | Dunning Retry (2)</text>
          <text class="dd-txt-muted" x="488" y="726" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Usage Agg (8) | Webhook Delivery…</text>
        </g>
        <line class="dd-rule" x1="40" y1="772" x2="956" y2="772" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="788" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="800" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="808" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="800" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="808" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="800" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="808" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="385" y="800" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="808" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### Deployment Strategies

| Component           | Strategy                             | Reason                                                  |
| ------------------- | ------------------------------------ | ------------------------------------------------------- |
| API Services        | Rolling update (maxUnavailable: 25%) | Zero-downtime for API consumers                         |
| Billing Workers     | Blue-green                           | Ensure exactly one billing processor active at a time   |
| Usage Aggregation   | Rolling update                       | Kafka consumer group rebalancing handles transitions    |
| CronJobs            | Leader election via Redis lock       | Prevent duplicate cron execution across replicas        |
| Database migrations | Expand-then-contract                 | Add new columns/tables first; backfill; then remove old |

---

## 15. Common Interview Follow-ups

**Q: How do you prevent double-billing when a payment call times out?**

A: Three-layer idempotency protection. First, the API layer deduplicates using the client-provided idempotency key stored in Redis (with 24-hour TTL) and PostgreSQL (permanent). If a duplicate request arrives, we return the cached result. Second, we create the payment record in our database with status "processing" before calling the external gateway — so even if we crash, we know a charge was attempted. Third, the payment gateway itself receives our idempotency key and guarantees at-most-once processing on their side. If we get a timeout, a reconciliation worker queries the gateway using the idempotency key to determine whether the charge succeeded or not, and updates our records accordingly.

**Q: How do you handle a mid-cycle plan change from monthly to annual billing?**

A: We treat it as a plan change with proration. First, we credit the customer for the unused portion of the current monthly cycle. Then we charge the full annual price immediately. The billing cycle anchor resets to the change date, and the next renewal is set to one year from now. For example, if a customer on a $49/month plan upgrades to $468/year ($39/month equivalent) on day 16 of a 30-day cycle, they get a credit of $49 \* (14/30) = $22.87 for the unused monthly time, and are charged $468 for the year. Net charge: $468 - $22.87 = $445.13. The proration line items are recorded on the invoice for full audit trail.

**Q: How do you ensure usage events are not lost and not double-counted?**

A: Usage events flow through a durable pipeline. The ingestion API validates and immediately publishes to Kafka (which provides durability via replication). Consumers process events with idempotency: each event carries a client-provided idempotency key. A Bloom filter provides a fast probabilistic check for duplicates (no false negatives), and a database uniqueness constraint on (tenant_id, idempotency_key) provides the definitive guarantee. The consumer acknowledges the Kafka offset only after both the raw event insert and the aggregate increment have been committed in a single database transaction. If the consumer crashes before acknowledgment, Kafka redelivers the event, and the idempotency check prevents double-counting.

**Q: How do you handle billing for a customer who upgrades, downgrades, and upgrades again within a single billing period?**

A: Each plan change generates proration line items that are accumulated as "pending prorations" on the subscription. At invoice time, all pending prorations are collected and added as individual line items. For example: on July 1 the customer starts on Basic ($49/month), upgrades to Pro ($99) on July 10, downgrades to Basic on July 20, then upgrades back to Pro on July 25. Each change creates a credit for unused time on the old plan and a charge for remaining time on the new plan. The final invoice has six proration line items (three credits, three charges) plus the renewal charge. This approach is fully auditable because every change is individually traceable.

**Q: What happens if your billing system goes down during the billing cycle window?**

A: The billing system is designed for crash recovery. The billing cycle scanner is a cron job that identifies subscriptions due for renewal and publishes idempotent jobs to Kafka. If the scanner crashes, it simply runs again at the next interval and re-discovers any unprocessed subscriptions (subscriptions whose current_period_end has passed but have no corresponding invoice). Since invoice generation uses an idempotency key derived from subscription_id and period_end, duplicate Kafka messages produce at most one invoice. The Kafka topic retains messages for 7 days, providing a buffer far exceeding any realistic outage. After recovery, the system processes the backlog at a controlled rate to avoid overwhelming the payment gateways.

**Q: How do you handle multi-currency pricing and settlement?**

A: Plans are priced in specific currencies (a plan can have price variants for USD, EUR, GBP). When a customer subscribes, the invoice is generated in the plan's currency. If the merchant's payout currency differs from the invoice currency, currency conversion happens at settlement time (not billing time) using the exchange rate on the payout date. We store the original invoice currency and amount permanently — the conversion is a separate financial event. For merchants who want to price in the customer's local currency, we support multiple price points per plan (e.g., $49 USD, EUR 45, GBP 39), each set explicitly to avoid exchange rate risk.

**Q: How would you implement a freemium model with automatic upgrade on usage threshold?**

A: The freemium tier is modeled as a regular plan with a metered price that has a free tier (e.g., 0-1000 API calls at $0.00). When usage exceeds the free tier, the overage is billed at the metered rate on the next invoice. For automatic plan upgrade, a usage threshold trigger is configured: the usage aggregation worker checks the running total against the threshold after each increment. When the threshold is crossed, it publishes an event to Kafka. A subscription upgrade worker consumes this event, initiates a plan change to the paid tier (with proration), and emits a webhook notifying the merchant. The customer is notified via email with a link to manage their subscription. The merchant can configure whether the upgrade is automatic or requires customer confirmation.

**Q: How do you test billing logic to ensure correctness?**

A: Billing logic requires exhaustive testing at multiple levels. Unit tests cover every pricing model (flat, per-seat, graduated tiered, volume tiered, hybrid) with edge cases (zero usage, exactly-at-tier-boundary, maximum values, rounding). Property-based tests verify that proration credits plus charges always equal the correct total regardless of timing. Integration tests run the full invoice generation pipeline against a test database with known fixture data and verify every line item amount. We maintain a "billing scenario suite" of 200+ real-world scenarios (mid-cycle upgrades, multi-currency, coupons stacked with prorations, partial months, leap years). Every code change to the billing engine must pass this suite. In production, a reconciliation job runs daily comparing generated invoice totals against independently computed expected amounts and alerts on any discrepancy.

**Q: How do you handle tax calculation across jurisdictions?**

A: Tax calculation is delegated to a specialized tax engine (such as Avalara or TaxJar) via a synchronous API call during invoice finalization. We pass the customer's billing address, the line item amounts, and product tax codes. The tax engine returns the applicable tax rate and amount for each line item based on the jurisdiction (state, county, city for US; VAT for EU). Tax amounts are stored as separate line items on the invoice for transparency. For performance, we cache tax rates by jurisdiction with a 24-hour TTL (tax rates change infrequently). For EU customers, we handle reverse-charge VAT by detecting B2B transactions via VAT ID validation. Tax is never part of the subscription price itself — it is always computed and applied at invoice time.

---

## 16. Summary

### Key Architecture Decisions

| Decision                      | Chosen Approach                                                   | Alternative                       | Reason                                                                                                |
| ----------------------------- | ----------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Subscription state management | State machine with optimistic locking                             | Simple status field               | State machine enforces valid transitions; optimistic lock prevents race conditions                    |
| Invoice generation            | Batch cron + Kafka workers                                        | Real-time on subscription renewal | Decoupled; handles millions of invoices in a controlled window; crash recovery via idempotent jobs    |
| Usage event storage           | Kafka + ClickHouse (hot) + S3 Parquet (cold)                      | PostgreSQL only                   | 100K events/sec exceeds RDBMS write capacity; columnar store optimal for aggregation queries          |
| Usage deduplication           | Bloom filter + DB unique constraint                               | DB unique constraint only         | Bloom filter absorbs 99.9% of duplicate checks without DB round-trip at 100K events/sec               |
| Proration                     | Per-second calculation with accumulated pending items             | Per-day calculation               | Per-second avoids edge cases at day boundaries; pending items allow multiple mid-cycle changes        |
| Payment idempotency           | Redis (fast) + PostgreSQL (durable) + gateway-level               | Redis only                        | Survives Redis failures; gateway-level idempotency prevents double charges even if our system replays |
| Dunning retry timing          | Smart retry (customer timezone + decline code analysis)           | Fixed interval                    | 15-30% higher recovery rate by retrying when customer is likely to have funds                         |
| Multi-tenant data isolation   | Logical sharding by tenant_id, dedicated shards for large tenants | Single database                   | Co-locates all tenant data; avoids cross-shard joins; large tenants get noisy-neighbor isolation      |
| Revenue recognition           | Pre-computed schedule table                                       | Computed on-demand from invoices  | Schedule table enables efficient monthly close; supports ASC 606 audit requirements                   |
| Tax calculation               | External tax engine (Avalara) with caching                        | Built-in tax tables               | Tax law changes constantly across 10,000+ jurisdictions; external engine maintained by specialists    |

### Trade-Off Analysis

```
Consistency vs. Availability:
  - Billing mutations: Strong consistency (CP in CAP)
    → Incorrect billing is worse than brief unavailability
  - Usage dashboards: Eventual consistency (AP in CAP)
    → Stale usage display acceptable; real-time not required

Complexity vs. Correctness:
  - Proration engine: High complexity, but financial accuracy is non-negotiable
  - Revenue recognition: Added complexity for regulatory compliance
  - Trade-off: invest in correctness; billing errors erode trust

Latency vs. Throughput:
  - Payment processing: Optimized for latency (< 2 sec end-to-end)
  - Invoice generation: Optimized for throughput (batch millions per hour)
  - Usage ingestion: Optimized for throughput (100K events/sec, async)

Build vs. Buy:
  - Payment gateway: Buy (Stripe, Adyen) — PCI compliance alone justifies
  - Tax engine: Buy (Avalara) — tax law expertise not our core competency
  - Billing engine: Build — core differentiator; full control over pricing models
  - Usage metering: Build — custom aggregation logic tightly coupled to billing
```

---

_Covers: subscription state machine, billing models (flat/per-seat/metered/tiered/hybrid), proration calculation, invoice pipeline, idempotent payment processing, PCI compliance, dunning & smart retry, usage-based billing at scale, revenue recognition (ASC 606), tenant-based sharding, event-driven architecture._
