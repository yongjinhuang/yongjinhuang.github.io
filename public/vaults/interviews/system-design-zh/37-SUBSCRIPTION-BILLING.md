# 设计订阅与计费系统（Stripe Billing / Chargebee / Recurly）

订阅与计费系统管理周期性收入的完整生命周期：套餐创建、订阅管理、用量计量、账单生成、支付收取、失败支付的 dunning 处理以及收入确认。它必须保证财务准确性、PCI 合规性，并优雅地处理复杂的计费场景，如 proration、周期内变更套餐以及混合定价模型。

---

## 目录

1. [需求澄清](#1-需求澄清)
2. [API 设计](#2-api-设计)
3. [数据模型](#3-数据模型)
4. [高层架构](#4-高层架构)
5. [深入探讨：订阅生命周期](#5-深入探讨订阅生命周期)
6. [深入探讨：计费模型](#6-深入探讨计费模型)
7. [深入探讨：Proration](#7-深入探讨proration)
8. [深入探讨：账单生成](#8-深入探讨账单生成)
9. [深入探讨：支付处理](#9-深入探讨支付处理)
10. [深入探讨：Dunning 与重试](#10-深入探讨dunning-与重试)
11. [深入探讨：基于用量的计费](#11-深入探讨基于用量的计费)
12. [深入探讨：收入确认](#12-深入探讨收入确认)
13. [扩展策略](#13-扩展策略)
14. [部署架构](#14-部署架构)
15. [常见面试追问](#15-常见面试追问)
16. [总结](#16-总结)

---

## 1. 需求澄清

### 功能性需求

| #   | 需求           | 描述                                                                                           |
| --- | -------------- | ---------------------------------------------------------------------------------------------- |
| 1   | 套餐管理       | 创建、更新、归档定价套餐，支持多种计费周期（月付、季付、年付）和多种货币                       |
| 2   | 订阅生命周期   | 创建、升级、降级、暂停、恢复、取消订阅，支持可配置的试用期                                     |
| 3   | 基于用量的计费 | 实时摄取使用事件，按计量维度聚合，并根据消耗量计费                                             |
| 4   | 账单生成       | 在计费周期边界自动生成账单，包含行项目、税费、折扣和抵扣                                       |
| 5   | 支付处理       | 通过支付网关集成对客户支付方式（银行卡、ACH、电子钱包）进行收费，支持 idempotent 重试          |
| 6   | Proration      | 计算周期内套餐变更（升级、降级、数量变更）的按比例收费和抵扣                                   |
| 7   | Dunning 与重试 | 自动重试失败支付，支持可配置的调度计划、宽限期和升级策略（邮件、降级、取消）                   |
| 8   | 优惠券与折扣   | 在订阅、账单或行项目级别应用百分比或固定金额折扣，支持兑换限制                                 |
| 9   | Webhook 与事件 | 向商户端点发送生命周期事件（subscription.created、invoice.paid、payment.failed），保证可靠投递 |
| 10  | 多币种         | 以多种货币为套餐定价，在开具账单时进行货币转换，以商户的结算货币进行支付                       |
| 11  | 税费计算       | 集成税务引擎（Avalara、TaxJar）对每个行项目进行基于司法管辖区的税费计算                        |
| 12  | 客户自助门户   | 自助服务界面，供客户管理订阅、查看账单、更新支付方式                                           |

### 非功能性需求

| #   | 需求             | 目标                                                                     |
| --- | ---------------- | ------------------------------------------------------------------------ |
| 1   | 账单准确性       | 100% — 对计费错误零容忍                                                  |
| 2   | 支付 idempotency | 精确一次收费；在任何故障模式下不重复扣款                                 |
| 3   | 可用性           | 支付处理路径 99.99%（每年停机 < 52 分钟）                                |
| 4   | PCI DSS 合规     | Level 1；卡号数据永远不在我们的系统中存储或传输（通过网关 tokenization） |
| 5   | 可审计性         | 对订阅、账单和支付的每次状态变更保留不可变的审计日志                     |
| 6   | 一致性           | 计费变更操作强一致性；分析查询可接受最终一致性                           |
| 7   | Webhook 投递     | 至少一次投递并带重试；p99 投递延迟 < 30 秒                               |
| 8   | 使用事件摄取     | 峰值 100K 事件/秒时确认延迟 < 500ms                                      |
| 9   | 账单生成延迟     | 一个计费周期的所有账单在 1 小时窗口内生成完毕                            |
| 10  | 数据保留         | 财务记录保留 7 年（SOX、税务合规）                                       |

### 容量估算

```
租户（商户）：              10,000 活跃商户
订阅总量：                 50,000,000（5000万，所有商户合计）
活跃订阅：                 30,000,000（3000万 — 60% 活跃）
月度计费周期：              25,000,000（大部分为月付）
年度计费周期：               5,000,000

每月生成账单：              25,000,000（2500万）
每日账单（均匀分布）：        ~833,000
每小时账单（计费窗口）：      25M / 1 小时 = ~6,944/秒 峰值（批量计费运行）

每月支付次数：              25,000,000
每月支付重试：               5,000,000（~20% 首次尝试失败）
每月总支付尝试：            30,000,000

使用事件：
  平均：     50,000 事件/秒
  峰值：    100,000 事件/秒（计费周期末尾的数据冲刷）
  每日：     50K * 86,400 = ~43亿 事件/天
  事件大小：  ~200 字节

存储：
  订阅记录：                ~1 KB    -> 50M * 1 KB = 50 GB
  账单记录 + 行项目：        ~5 KB    -> 25M/月 * 5 KB = 125 GB/月
  支付记录：                ~1 KB    -> 30M/月 * 1 KB = 30 GB/月
  使用事件：                ~200 B   -> 43亿/天 * 200 B = 860 GB/天
  使用聚合：                ~100 B   -> 50M 订阅 * 100 B = 5 GB/天
  审计日志：                ~500 B   -> ~2亿 条目/月 * 500 B = 100 GB/月

  年度存储（不含使用事件）：
    (125 + 30 + 100) GB/月 * 12 = ~3 TB/年
  使用事件（原始数据，90天热存储）：
    860 GB/天 * 90 = ~77 TB 热存储
  使用事件（冷存储，7年）：
    860 GB/天 * 365 * 7 = ~2.2 PB（5:1 压缩后约 400 TB）

网络：
  使用事件摄取：100K/秒 * 200 B = 20 MB/秒 入站
  支付网关调用：平均 ~12 TPS，峰值 ~350 TPS（批量计费）
```

---

## 2. API 设计

### 套餐 API

```
POST   /v1/plans                                创建新的定价套餐
GET    /v1/plans                                列出所有套餐（支持过滤）
GET    /v1/plans/{planId}                       获取套餐详情
PATCH  /v1/plans/{planId}                       更新套餐元数据（不影响活跃订阅的定价）
POST   /v1/plans/{planId}/archive               归档套餐（不再接受新订阅）
```

**POST /v1/plans 请求：**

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

**POST /v1/plans 响应（201 Created）：**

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

### 订阅 API

```
POST   /v1/subscriptions                        创建新订阅
GET    /v1/subscriptions/{subId}                获取订阅详情
PATCH  /v1/subscriptions/{subId}                更新订阅（变更套餐、数量）
POST   /v1/subscriptions/{subId}/cancel         取消订阅
POST   /v1/subscriptions/{subId}/pause          暂停订阅
POST   /v1/subscriptions/{subId}/resume         恢复已暂停的订阅
GET    /v1/subscriptions?customerId={id}&status= 列出客户订阅
```

**POST /v1/subscriptions 请求：**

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

**POST /v1/subscriptions 响应（201 Created）：**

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

**PATCH /v1/subscriptions/{subId} 请求（周期内升级）：**

```json
{
  "idempotencyKey": "idem_upgrade_abc123",
  "planId": "plan_enterprise_monthly",
  "quantity": 10,
  "prorationBehavior": "create_prorations",
  "billingCycleAnchor": "unchanged"
}
```

### 账单 API

```
GET    /v1/invoices                              列出账单（支持过滤）
GET    /v1/invoices/{invoiceId}                  获取账单详情
POST   /v1/invoices/{invoiceId}/pay              尝试支付未付账单
POST   /v1/invoices/{invoiceId}/void             作废未支付账单
POST   /v1/invoices/{invoiceId}/finalize         确认草稿账单
GET    /v1/invoices/{invoiceId}/pdf              下载账单 PDF
GET    /v1/invoices/upcoming?subscriptionId={id} 预览即将生成的账单
```

**GET /v1/invoices/{invoiceId} 响应：**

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

### 使用事件 API

```
POST   /v1/usage_events                         上报单条使用事件
POST   /v1/usage_events/batch                   批量上报使用事件
GET    /v1/usage_events/summary?subscriptionId={id}&meterId={id}&periodStart=&periodEnd=
                                                 获取某时段的聚合用量
```

**POST /v1/usage_events/batch 请求：**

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

**POST /v1/usage_events/batch 响应（202 Accepted）：**

```json
{
  "accepted": 2,
  "rejected": 0,
  "errors": []
}
```

### Webhook API

```
POST   /v1/webhook_endpoints                    注册 webhook 端点
GET    /v1/webhook_endpoints                    列出 webhook 端点
DELETE /v1/webhook_endpoints/{endpointId}       删除 webhook 端点
GET    /v1/events                               列出事件（轮询回退方案）
GET    /v1/events/{eventId}                     获取事件详情
```

---

## 3. 数据模型

### 套餐表

```sql
CREATE TABLE plans (
    plan_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL,                -- 拥有此套餐的商户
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

### 套餐价格表

```sql
CREATE TABLE plan_prices (
    price_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id             UUID NOT NULL REFERENCES plans(plan_id),
    price_type          VARCHAR(20) NOT NULL,
                        -- 'flat', 'per_seat', 'metered', 'tiered_flat'
    amount              BIGINT,                       -- 最小货币单位（分）
    currency            CHAR(3) NOT NULL,
    meter_id            VARCHAR(100),                 -- 用于计量价格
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

### 价格层级表

```sql
CREATE TABLE price_tiers (
    tier_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    price_id            UUID NOT NULL REFERENCES plan_prices(price_id),
    up_to               BIGINT,                       -- NULL 表示无上限
    unit_amount          BIGINT NOT NULL,              -- 每单位价格（分）
    flat_amount         BIGINT NOT NULL DEFAULT 0,    -- 该层级的固定费用
    sort_order          SMALLINT NOT NULL,

    CONSTRAINT valid_unit_amount CHECK (unit_amount >= 0)
);

CREATE INDEX idx_price_tiers_price ON price_tiers(price_id, sort_order);
```

### 订阅表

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
    payment_method_id       VARCHAR(255),             -- tokenized 引用
    current_period_start    TIMESTAMPTZ NOT NULL,
    current_period_end      TIMESTAMPTZ NOT NULL,
    trial_start             TIMESTAMPTZ,
    trial_end               TIMESTAMPTZ,
    canceled_at             TIMESTAMPTZ,
    cancel_at_period_end    BOOLEAN NOT NULL DEFAULT FALSE,
    pause_start             TIMESTAMPTZ,
    pause_resume_at         TIMESTAMPTZ,
    billing_cycle_anchor    TIMESTAMPTZ NOT NULL,     -- 月内账单锚定日
    coupon_id               UUID,
    idempotency_key         VARCHAR(255) UNIQUE,
    metadata                JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version                 BIGINT NOT NULL DEFAULT 0,  -- 乐观锁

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

### 账单表

```sql
CREATE TABLE invoices (
    invoice_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL,
    customer_id             UUID NOT NULL,
    subscription_id         UUID REFERENCES subscriptions(subscription_id),
    invoice_number          VARCHAR(50) NOT NULL,     -- 人类可读的顺序编号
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

### 账单行项目表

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
    unit_amount             BIGINT NOT NULL DEFAULT 0,  -- 分
    amount                  BIGINT NOT NULL,            -- quantity * unit_amount（或覆盖值）
    currency                CHAR(3) NOT NULL,
    period_start            TIMESTAMPTZ,
    period_end              TIMESTAMPTZ,
    meter_id                VARCHAR(100),               -- 用于计量行项目
    proration_details       JSONB,                      -- 用于 proration 行项目
    metadata                JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_line_type CHECK (
        type IN ('subscription','metered','proration','discount',
                 'tax','one_time','credit')
    )
);

CREATE INDEX idx_line_items_invoice ON invoice_line_items(invoice_id);
```

### 支付表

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
    gateway_payment_id      VARCHAR(255),             -- 外部网关引用
    gateway_response        JSONB,                    -- 原始网关响应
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

### 使用事件表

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

-- 按月分区，便于高效查询和归档
CREATE TABLE usage_events_2024_07 PARTITION OF usage_events
    FOR VALUES FROM ('2024-07-01') TO ('2024-08-01');
CREATE TABLE usage_events_2024_08 PARTITION OF usage_events
    FOR VALUES FROM ('2024-08-01') TO ('2024-09-01');

CREATE INDEX idx_usage_sub_meter_time ON usage_events(subscription_id, meter_id, timestamp);
```

### 使用聚合表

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

### 订阅事件（审计日志）表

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

-- 不可变：不允许 UPDATE 或 DELETE（通过数据库触发器强制执行）
CREATE INDEX idx_sub_events_sub ON subscription_events(subscription_id, created_at DESC);
CREATE INDEX idx_sub_events_type ON subscription_events(event_type, created_at DESC);
```

### 实体关系概览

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
    <h1>高层架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1308 1372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-0-0-title 37-subscription-billing-0-0-desc">
        <title id="37-subscription-billing-0-0-title">高层架构</title>
        <desc id="37-subscription-billing-0-0-desc">4. 高层架构：Architecture图，展示 Load Balancer / CDN, API Gateway (Auth, Rate Limit, Routing), Plan Service CRUD plans, prices, tiers, Subscription Service Lifecycle management 等关键节点 之间的关系与流转。</desc>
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

### 组件职责

| 组件                    | 职责                                           |
| ----------------------- | ---------------------------------------------- |
| API Gateway             | 认证、限流、请求路由、TLS 终结                 |
| Plan Service            | 定价套餐、价格和层级的 CRUD；套餐版本控制      |
| Subscription Service    | 生命周期管理：创建、升级、降级、暂停、取消     |
| Billing Engine          | Proration 计算、计量用量定价、折扣应用         |
| Invoice Generator       | 根据订阅状态、用量聚合和抵扣组装账单           |
| Payment Gateway Adapter | 外部支付网关的抽象层；tokenization、收费、退款 |
| Dunning Engine          | 编排失败支付的重试调度和升级策略               |
| Usage Metering Service  | 摄取使用事件，去重，按计费周期聚合             |
| Webhook Service         | 向商户端点可靠投递事件，支持重试和签名         |
| Kafka                   | 解耦服务；提供至少一次投递保证                 |
| PostgreSQL              | 所有事务数据的真实来源                         |
| Redis                   | 缓存、分布式锁、idempotency key 存储、限流     |
| ClickHouse              | 列式存储，用于高吞吐量使用事件和分析查询       |
| S3                      | 账单 PDF、已归档使用事件和审计日志的冷存储     |

---

## 5. 深入探讨：订阅生命周期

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
    <h1>状态机</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1124" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-1-1-title 37-subscription-billing-1-1-desc">
        <title id="37-subscription-billing-1-1-title">状态机</title>
        <desc id="37-subscription-billing-1-1-desc">状态机：State Machine图，展示 [start], TRIALING, [start], ACTIVE 等关键节点 之间的关系与流转。</desc>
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

### 状态转换规则

| 从         | 到         | 触发条件                     | 操作                                                |
| ---------- | ---------- | ---------------------------- | --------------------------------------------------- |
| （无）     | trialing   | 创建订阅时包含试用期         | 设置 trial_start、trial_end；不收费                 |
| （无）     | active     | 创建订阅时无试用期           | 立即收费；生成首张账单                              |
| （无）     | incomplete | 首次支付失败                 | 标记为 incomplete；开始 dunning                     |
| trialing   | active     | 试用结束 + 支付成功          | 生成账单；向客户收费                                |
| trialing   | incomplete | 试用结束 + 支付失败          | 账单保持 open 状态；开始 dunning                    |
| trialing   | canceled   | 客户在试用期内取消           | 不收费；立即取消                                    |
| active     | past_due   | 续费支付失败                 | 账单保持 open 状态；开始 dunning                    |
| active     | paused     | 客户请求暂停                 | 停止计费；可选设置恢复日期                          |
| active     | canceled   | 客户取消（立即生效）         | 生成包含 proration 抵扣的最终账单                   |
| active     | canceled   | 客户取消（周期结束时生效）   | 设置 cancel_at_period_end；在 period_end 前保持活跃 |
| past_due   | active     | 重试支付成功                 | 账单标记为已支付；订阅恢复                          |
| past_due   | canceled   | 宽限期到期或达到最大重试次数 | 标记为已取消；发送 webhook                          |
| paused     | active     | 客户恢复或自动恢复日期到达   | 从恢复日期重新开始计费                              |
| canceled   | expired    | 当前周期结束                 | 终态；无需进一步操作                                |
| incomplete | active     | 在窗口期内支付成功           | 账单已支付；订阅激活                                |
| incomplete | expired    | 支付窗口过期（48小时）       | 终态                                                |

### 生命周期处理（伪代码）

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

## 6. 深入探讨：计费模型

### 模型概览

| 模型           | 描述                         | 示例                             | 计算方式                                  |
| -------------- | ---------------------------- | -------------------------------- | ----------------------------------------- |
| 固定费率       | 每个计费周期固定价格         | $49/月                           | `total = flat_price`                      |
| 按席位         | 按单位（用户、许可证）计价   | $12/用户/月                      | `total = price_per_seat * quantity`       |
| 基于用量       | 按实际使用量付费             | $0.05/API 调用                   | `total = sum(tier_price * units_in_tier)` |
| 阶梯式（累进） | 不同层级不同价格，费用累加   | 前 10K 免费，后 90K 按 $0.05     | `total = sum(units_in_tier * tier_rate)`  |
| 阶梯式（总量） | 根据总量所在层级确定单一价格 | 0-10K：$0.10，10K-100K：$0.07    | `total = total_units * tier_rate`         |
| 混合           | 固定费 + 按席位 + 计量的组合 | $49 基础费 + $12/用户 + 计量 API | `total = flat + seats + metered`          |

### 累进阶梯定价计算

```
套餐：API 调用定价
  层级 1：0 - 10,000         @ $0.00/调用（免费层级）
  层级 2：10,001 - 100,000   @ $0.05/调用
  层级 3：100,001+           @ $0.03/调用

客户本月使用量：150,000 次 API 调用

计算方式（累进 — 每个层级独立计费）：
  层级 1：min(150000, 10000) = 10,000 次 * $0.00 = $0.00
  层级 2：min(150000 - 10000, 90000) = 90,000 次 * $0.05 = $4,500.00
  层级 3：150000 - 100000 = 50,000 次 * $0.03 = $1,500.00

  总计 = $0.00 + $4,500.00 + $1,500.00 = $6,000.00
```

### 总量阶梯定价计算

```
套餐：API 调用定价（总量模式）
  层级 1：0 - 10,000         @ $0.10/调用
  层级 2：10,001 - 100,000   @ $0.07/调用
  层级 3：100,001+           @ $0.04/调用

客户本月使用量：150,000 次 API 调用

计算方式（总量 — 根据总量确定单一费率）：
  总单位数：150,000 落在层级 3
  总计 = 150,000 * $0.04 = $6,000.00
```

### 混合定价计算

```
套餐：企业版
  组成部分 1（固定费）：      $499/月 基础费
  组成部分 2（按席位）：      $29/用户/月
  组成部分 3（计量）：        API 调用（上述累进阶梯）

客户：25 个用户，150,000 次 API 调用

  固定费：                 $499.00
  按席位：25 * $29 =        $725.00
  计量（累进）：           $6,000.00
  ─────────────────────────────
  小计：                  $7,224.00
  优惠券（八折）：        -$1,444.80
  ─────────────────────────────
  税前：                  $5,779.20
  税费（9%）：              $520.13
  ─────────────────────────────
  总计：                  $6,299.33
```

### 定价引擎（伪代码）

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

## 7. 深入探讨：Proration

### 何时触发 Proration

当订阅在周期内发生变更时会触发 proration：

1. **升级**：客户切换到更贵的套餐
2. **降级**：客户切换到更便宜的套餐
3. **数量变更**：增加或减少席位
4. **周期内取消**：未使用时间的抵扣

### Proration 公式

```
周期内剩余天数：
  days_remaining = (current_period_end - change_date) / total_period_days

旧套餐未使用部分的抵扣：
  credit = old_plan_price * (days_remaining / total_period_days)

新套餐剩余天数的收费：
  charge = new_plan_price * (days_remaining / total_period_days)

净 proration：
  proration_amount = charge - credit
  （正数 = 客户需补缴，负数 = 客户获得抵扣）
```

### Proration 示例：周期内升级

```
场景：
  旧套餐：Basic（$49/月）
  新套餐：Pro（$99/月）
  计费周期：7月1日 - 7月31日（31天）
  变更日期：7月16日

计算：
  旧套餐已使用天数：  15天（7月1日-15日）
  剩余天数：          16天（7月16日-31日）
  周期总天数：        31天

  Basic 未使用部分的抵扣：
    $49.00 * (16 / 31) = $25.29 抵扣

  Pro 剩余时间的收费：
    $99.00 * (16 / 31) = $51.10 收费

  净 proration：
    $51.10 - $25.29 = $25.81 立即欠款

账单行项目：
  1. "Basic 未使用时间（7月16日-31日）"         -$25.29
  2. "Pro 剩余时间（7月16日-31日）"              +$51.10
  ─────────────────────────────────────────────
  净收费：                                       $25.81

下次完整账单（8月1日）：
  "Pro Monthly"                                  $99.00
```

### Proration 示例：增加席位

```
场景：
  套餐：Pro，$12/席位/月
  当前席位：10
  新席位：15（增加5个）
  计费周期：7月1日 - 7月31日（31天）
  变更日期：7月21日

计算：
  剩余天数：10天（7月21日-31日）
  新增席位：5

  5个新席位的按比例收费：
    $12.00 * 5 席位 * (10 / 31) = $19.35

账单行项目：
  1. "Pro 新增 5 个席位（7月21日-31日）"          +$19.35

下次完整账单（8月1日）：
  "Pro Monthly（15 席位 @ $12）"                 $180.00
```

### Proration 行为

| 行为                | 描述                                 | 使用场景           |
| ------------------- | ------------------------------------ | ------------------ |
| `create_prorations` | 在下一张账单上生成 proration 行项目  | 默认值；最常用     |
| `always_invoice`    | 立即生成并收取 proration 账单        | 用于重大升级       |
| `none`              | 不做 proration；新价格从下个周期开始 | 更简单；仅用于降级 |

### Proration 计算（伪代码）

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

## 8. 深入探讨：账单生成

### 账单生成流水线

```html preview title="账单生成流水线"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>账单生成流水线</title>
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
    <h1>账单生成流水线</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1980 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-2-2-title 37-subscription-billing-2-2-desc">
        <title id="37-subscription-billing-2-2-title">账单生成流水线</title>
        <desc id="37-subscription-billing-2-2-desc">账单生成流水线：Architecture图，展示 Step 1: Identify billable subs, Step 2: Calculate line items, Step 3: Apply discounts &amp; credits, Step 4: Calculate tax 等关键节点 之间的关系与流转。</desc>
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

### 账单逐步生成过程

```python
def generate_invoice(subscription_id: str) -> Invoice:
    sub = db.subscriptions.get(subscription_id)
    plan = db.plans.get(sub.plan_id)
    prices = db.plan_prices.list(plan_id=plan.plan_id)

    # 步骤 1：创建草稿账单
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

    # 步骤 2：计算行项目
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

    # 添加待处理的 proration 行项目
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

    # 步骤 3：应用折扣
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

    # 应用客户信用余额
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

    # 步骤 4：计算税费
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

    # 步骤 5：确认账单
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

    # 步骤 6：异步生成 PDF
    kafka.publish("invoice.pdf_generation", {
        "invoice_id": invoice.invoice_id
    })

    return invoice
```

### 批量账单生成（定时任务）

```python
def billing_cycle_job():
    """
    每小时运行一次。查找 current_period_end 在下一小时窗口内的订阅
    并生成账单。
    """
    now = datetime.utcnow()
    window_end = now + timedelta(hours=1)

    subscriptions = db.subscriptions.find(
        status__in=["active", "trialing"],
        current_period_end__gte=now,
        current_period_end__lt=window_end
    )

    # 按租户分区以便并行处理
    by_tenant = group_by(subscriptions, key=lambda s: s.tenant_id)

    for tenant_id, tenant_subs in by_tenant.items():
        for sub in tenant_subs:
            kafka.publish("billing.generate_invoice", {
                "subscription_id": sub.subscription_id,
                "idempotency_key": f"inv_{sub.subscription_id}_{sub.current_period_end.isoformat()}"
            })
```

---

## 9. 深入探讨：支付处理

### 支付流程

```html preview title="支付流程"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>支付流程</title>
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
    <h1>支付流程</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 904" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-3-3-title 37-subscription-billing-3-3-desc">
        <title id="37-subscription-billing-3-3-title">支付流程</title>
        <desc id="37-subscription-billing-3-3-desc">支付流程：Architecture图，展示 Invoice finalized, Check idempotency key (duplicate -&gt; return cached result), Create payment record (status: pending), Call Payment Gateway (Stripe, Adyen) 等关键节点 之间的关系与流转。</desc>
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

### Idempotent 支付处理

```python
def process_payment(invoice_id: str, idempotency_key: str) -> Payment:
    # 检查 idempotency — 防止重复扣款
    existing = redis.get(f"idem:pay:{idempotency_key}")
    if existing:
        return db.payments.get(existing)

    # 也检查数据库（Redis 可能已驱逐）
    existing_db = db.payments.find_by_idempotency_key(idempotency_key)
    if existing_db:
        redis.setex(f"idem:pay:{idempotency_key}", 86400, existing_db.payment_id)
        return existing_db

    invoice = db.invoices.get(invoice_id)
    if invoice.status != "open":
        raise InvalidStateError(f"Invoice {invoice_id} is {invoice.status}, expected open")

    sub = db.subscriptions.get(invoice.subscription_id)
    payment_method = resolve_payment_method(sub)

    # 在调用网关之前创建支付记录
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

    # 立即存储 idempotency 映射
    redis.setex(f"idem:pay:{idempotency_key}", 86400, payment.payment_id)

    try:
        # 调用外部支付网关，使用网关级别的 idempotency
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
        # 状态未知 — 查询网关进行对账
        kafka.publish("payment.reconciliation", {
            "payment_id": payment.payment_id,
            "gateway_idempotency_key": f"gw_{idempotency_key}"
        })
        return db.payments.get(payment.payment_id)
```

### PCI 合规架构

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

核心原则：原始卡号永远不经过我们的服务器。
  - 通过网关的 JavaScript SDK 在客户端进行 tokenization
  - 我们的系统只处理 token（tok_xxx、pm_xxx）
  - 将 PCI 范围从 SAQ-D 降低到 SAQ-A
  - 支付方式 token 作为不透明字符串存储
```

---

## 10. 深入探讨：Dunning 与重试

### Dunning 概述

Dunning 是恢复失败支付的过程。一个设计良好的 dunning 系统可以减少非自愿流失（因支付失败而非主动意愿离开的客户）。

### 重试调度

```
支付失败时间线：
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

### 智能重试策略

```python
RETRY_SCHEDULE = [
    {"delay_hours": 24,  "attempt": 1},
    {"delay_hours": 72,  "attempt": 2},
    {"delay_hours": 120, "attempt": 3},
    {"delay_hours": 168, "attempt": 4},
    {"delay_hours": 336, "attempt": 5},  # day 14
]

# 智能重试时间：在支付更可能成功的时间段重试
OPTIMAL_RETRY_HOURS = [10, 14, 17]  # 当地时间上午10点、下午2点、下午5点

DECLINE_CODE_STRATEGY = {
    # 硬拒绝 — 不重试
    "stolen_card":         {"retry": False, "action": "cancel_immediately"},
    "fraudulent":          {"retry": False, "action": "cancel_immediately"},
    "card_not_supported":  {"retry": False, "action": "request_new_method"},

    # 软拒绝 — 退避重试
    "insufficient_funds":  {"retry": True,  "action": "retry_with_backoff"},
    "processing_error":    {"retry": True,  "action": "retry_soon"},
    "expired_card":        {"retry": False, "action": "request_new_method"},
    "generic_decline":     {"retry": True,  "action": "retry_with_backoff"},

    # 发卡行临时故障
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
        # 已达最大重试次数
        cancel_subscription(sub, reason="max_dunning_retries_exhausted")
        mark_invoice_uncollectible(invoice)
        return

    # 检查宽限期
    first_failure = db.payments.find_first_failure(invoice_id=invoice.invoice_id)
    grace_period_end = first_failure.created_at + timedelta(days=14)
    if datetime.utcnow() > grace_period_end:
        cancel_subscription(sub, reason="grace_period_expired")
        mark_invoice_uncollectible(invoice)
        return

    # 调度下次重试
    schedule = RETRY_SCHEDULE[attempt_count]
    next_retry_at = last_payment.created_at + timedelta(hours=schedule["delay_hours"])

    # 根据客户时区调整到最优重试时间
    customer_tz = get_customer_timezone(sub.customer_id)
    next_retry_at = adjust_to_optimal_hour(next_retry_at, customer_tz)

    kafka.publish("dunning.schedule", {
        "subscription_id": sub.subscription_id,
        "invoice_id": invoice.invoice_id,
        "attempt_number": attempt_count + 1,
        "retry_at": next_retry_at.isoformat(),
        "idempotency_key": f"retry_{invoice.invoice_id}_{attempt_count + 1}"
    })

    # 发送相应的通知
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

### Dunning 指标

| 指标           | 目标   | 描述                                 |
| -------------- | ------ | ------------------------------------ |
| 恢复率         | > 70%  | 最初失败的支付最终成功恢复的百分比   |
| 平均恢复时间   | < 5 天 | 从首次失败到支付成功的平均天数       |
| 非自愿流失率   | < 2%   | 每月因支付失败而流失的活跃订阅百分比 |
| 智能重试成功率 | > 40%  | 智能定时重试成功的百分比             |

---

## 11. 深入探讨：基于用量的计费

### 事件摄取架构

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

### Idempotent 事件处理

```python
class UsageEventProcessor:
    def __init__(self):
        self.bloom_filter = ScalableBloomFilter(
            initial_capacity=10_000_000,
            error_rate=0.001
        )

    def process_event(self, event: dict) -> bool:
        idem_key = f"{event['tenant_id']}:{event['idempotency_key']}"

        # 快速路径：Bloom filter 检查（概率性，无漏报）
        if idem_key in self.bloom_filter:
            # 可能是重复 — 对照数据库验证
            if db.usage_events.exists(
                tenant_id=event["tenant_id"],
                idempotency_key=event["idempotency_key"]
            ):
                return False  # 确认重复，跳过

        # 非重复 — 处理
        db.usage_events.insert(
            tenant_id=event["tenant_id"],
            subscription_id=event["subscription_id"],
            meter_id=event["meter_id"],
            quantity=event["quantity"],
            timestamp=event["timestamp"],
            idempotency_key=event["idempotency_key"],
            properties=event.get("properties")
        )

        # 更新运行聚合（原子递增）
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

        # 添加到 bloom filter
        self.bloom_filter.add(idem_key)

        return True
```

### 聚合策略

```
原始事件 → 小时级预聚合 → 周期聚合 → 账单行项目

示例：
  订阅：sub_7a8b9c0d
  计量器：api_calls
  计费周期：7月1日 - 7月31日

  小时聚合（存储在 ClickHouse 中）：
    2024-07-01 00:00  →  1,250 次调用
    2024-07-01 01:00  →    890 次调用
    2024-07-01 02:00  →    340 次调用
    ...
    2024-07-31 23:00  →  1,100 次调用

  周期聚合（存储在 PostgreSQL 中）：
    周期：2024-07-01 至 2024-07-31
    total_quantity：2,450,000 次调用

  账单生成时：
    获取周期聚合 → 应用阶梯定价 → 生成行项目
```

### 实时用量仪表板查询

```sql
-- 某订阅当前周期的用量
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

-- 小时级明细（从 ClickHouse 查询，适用于高基数查询）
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

## 12. 深入探讨：收入确认

### ASC 606 五步模型

订阅业务的收入确认遵循 ASC 606（国际上对应 IFRS 15）：

```
步骤 1：识别合同
  → 商户与客户之间的订阅协议

步骤 2：识别履约义务
  → 每个计费周期是一个独立的履约义务
  → 基于用量的部分在消费时确认

步骤 3：确定交易价格
  → 账单总额（包含折扣，不含税费）

步骤 4：将价格分配到履约义务
  → 月度订阅：全额分配到当月
  → 年度订阅：按比例分配到 12 个月
  → 设置费：分摊到预期合同期限内

步骤 5：在履约义务满足时确认收入
  → 随时间推移：在服务期间按比例确认
  → 基于用量：在消费发生时确认
```

### 收入确认会计分录

```
场景：年度套餐 $1,200/年，1月1日预付

1月1日（收到款项）：
  借方：现金                     $1,200
  贷方：递延收入                 $1,200

1月31日（交付一个月的服务）：
  借方：递延收入                   $100
  贷方：已确认收入                 $100

2月28日：
  借方：递延收入                   $100
  贷方：已确认收入                 $100

...（每月重复直到12月）

3月31日资产负债表：
  递延收入：$1,200 - (3 * $100) = $900
  已确认收入（第一季度）：$300
```

### 收入确认数据模型

```sql
CREATE TABLE revenue_schedule (
    schedule_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL,
    invoice_id          UUID NOT NULL REFERENCES invoices(invoice_id),
    line_item_id        UUID NOT NULL REFERENCES invoice_line_items(line_item_id),
    recognition_date    DATE NOT NULL,
    amount              BIGINT NOT NULL,           -- 待确认金额（分）
    recognized          BOOLEAN NOT NULL DEFAULT FALSE,
    recognized_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_rev_schedule UNIQUE (line_item_id, recognition_date)
);

CREATE INDEX idx_rev_schedule_date ON revenue_schedule(recognition_date)
    WHERE recognized = FALSE;
CREATE INDEX idx_rev_schedule_tenant ON revenue_schedule(tenant_id, recognition_date);
```

### 收入调度生成

```python
def generate_revenue_schedule(invoice: Invoice, line_items: list):
    schedules = []

    for item in line_items:
        if item.type in ("tax", "discount", "credit"):
            continue  # 税费和折扣不属于收入

        if item.period_start and item.period_end:
            # 将收入分摊到服务期间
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

                # 调整最后一段以避免舍入误差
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

## 13. 扩展策略

### 数据库分片

```
分片策略：按 tenant_id（商户）分片

理由：
  - 订阅的所有查询都包含 tenant_id
  - 账单、支付、使用事件都关联到租户
  - 避免跨分片 JOIN（所有商户数据共置）
  - 支持租户隔离以满足合规要求

分片布局：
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
                                      ...（4 个物理分片对应 64 个虚拟槽位）

虚拟分片：64 个虚拟分片初始映射到 4 个物理分片。
  通过拆分虚拟分片范围扩展到 8 个物理分片。

大租户：为拥有 > 100万订阅的租户分配专用分片。
  防止嘈杂邻居问题。
```

### 大规模事件处理

```
使用事件吞吐量：峰值 100K 事件/秒

架构：
  Kafka 集群：3 个 broker，副本因子 3
  usage.events topic：128 个分区（按 subscription_id hash 分区）
  消费者组：32 个 worker（每台物理主机 4 个，共 8 台主机）

  每个 worker 处理约 3,125 事件/秒
  每事件处理时间：约 1ms（验证 + 去重 + 聚合）

扩展手段：
  1. 增加分区 + 消费者（线性水平扩展）
  2. 批量聚合写入（每 100 个事件一次数据库写入）
  3. 消费者本地聚合（每 5 秒刷新一次）
  4. ClickHouse 用于原始事件存储（列式，压缩）

背压处理：
  - 通过 Kafka 消费者组指标监控消费延迟
  - 如果延迟 > 100万事件：自动扩展消费者组
  - 如果延迟 > 1000万事件：告警 + 限流摄取 API（429）
```

### 只读副本与缓存

```
写入路径（强一致性）：
  API → PostgreSQL 主节点（按分片）
  用途：订阅变更、账单确认、支付记录

读取路径（最终一致性）：
  API → Redis 缓存 → PostgreSQL 只读副本
  用途：订阅详情、账单历史、用量仪表板

缓存策略：
  订阅详情：         缓存 60 秒（变更时失效）
  套餐详情：         缓存 5 分钟（很少变更）
  账单（已确认）：    永久缓存（支付后不可变）
  用量聚合：         缓存 30 秒（频繁更新）
  客户信用余额：     不缓存（始终从主节点读取）

只读副本配置：
  每分片 2 个同步副本（零 RPO）
  流复制延迟：通常 < 100ms
  故障切换：通过 Patroni 自动提升
```

### 热点缓解

```
问题：大租户拥有 500万订阅，全部在每月1号续费
  → 500万张账单 + 500万次支付尝试在一个计费窗口内

解决方案：
  1. 计费周期抖动：将计费锚点分散到整个月
     - 新订阅锚点 = 注册日（而非每月1号）
     - 现有订阅：通过 proration 逐步迁移

  2. 限速计费队列：
     - 将所有账单任务发布到 Kafka
     - 按租户以受控速率消费（如 1K 账单/秒）
     - 防止数据库写入尖峰

  3. 大租户专用分片：
     - 为 > 100万订阅的租户分配独立数据库
     - 计算和存储独立扩展

  4. 预计算：
     - 在计费日期前 24 小时计算账单金额
     - 存储为"草稿账单" — 在计费时确认并收费
     - 将计费窗口计算负载降低 80%
```

---

## 14. 部署架构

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
    <h1>部署架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 996 824" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-4-4-title 37-subscription-billing-4-4-desc">
        <title id="37-subscription-billing-4-4-title">部署架构</title>
        <desc id="37-subscription-billing-4-4-desc">14. 部署架构：Architecture图，展示 Ingress Controller (NGINX / AWS ALB), API Gateway Pod (Kong / custom, 3-10 replicas, HPA), Core Services: Plan Svc (2) | Sub Svc (5) | Inv Gen (3) | Pay Svc (3) | Use Mtr Svc (4) | Webhook Svc (</desc>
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

### 部署策略

| 组件        | 策略                            | 原因                                  |
| ----------- | ------------------------------- | ------------------------------------- |
| API 服务    | 滚动更新（maxUnavailable：25%） | API 消费者零停机                      |
| 计费 Worker | 蓝绿部署                        | 确保同一时间只有一个计费处理器活跃    |
| 用量聚合    | 滚动更新                        | Kafka 消费者组再平衡处理过渡          |
| CronJobs    | 通过 Redis 锁进行 Leader 选举   | 防止跨副本重复执行定时任务            |
| 数据库迁移  | 先扩展后收缩                    | 先添加新列/表；回填数据；然后移除旧的 |

---

## 15. 常见面试追问

**问：当支付调用超时时，如何防止重复扣款？**

答：三层 idempotency 保护。首先，API 层使用客户端提供的 idempotency key 进行去重，存储在 Redis（24小时 TTL）和 PostgreSQL（永久保存）中。如果收到重复请求，返回缓存的结果。其次，在调用外部网关之前，我们在数据库中创建状态为 "processing" 的支付记录 — 这样即使系统崩溃，我们也知道曾尝试过收费。第三，支付网关本身接收我们的 idempotency key，并在其端保证至多一次处理。如果我们收到超时，对账 worker 会使用 idempotency key 查询网关以确定收费是否成功，并相应更新我们的记录。

**问：如何处理从月付到年付的周期内套餐变更？**

答：我们将其视为带 proration 的套餐变更。首先，我们为客户当前月度周期未使用的部分发放抵扣。然后立即收取全年费用。计费周期锚点重置为变更日期，下次续费设定为一年后。例如，如果月付 $49 套餐的客户在 30 天周期的第 16 天升级为年付 $468（相当于月付 $39），他们将获得 $49 \* (14/30) = $22.87 的月度未使用时间抵扣，并被收取 $468 的年费。净收费：$468 - $22.87 = $445.13。Proration 行项目记录在账单上，提供完整的审计轨迹。

**问：如何确保使用事件不丢失且不重复计数？**

答：使用事件通过持久化管道流转。摄取 API 验证后立即发布到 Kafka（通过副本机制提供持久性）。消费者以 idempotent 方式处理事件：每个事件携带客户端提供的 idempotency key。Bloom filter 提供快速的概率性重复检查（无漏报），数据库的 (tenant_id, idempotency_key) 唯一性约束提供最终保证。消费者仅在原始事件插入和聚合递增都在单个数据库事务中提交后，才确认 Kafka offset。如果消费者在确认前崩溃，Kafka 重新投递事件，idempotency 检查防止重复计数。

**问：如何处理客户在单个计费周期内先升级、再降级、又升级的场景？**

答：每次套餐变更都会生成 proration 行项目，作为"待处理 proration"累积在订阅上。在开具账单时，所有待处理的 proration 被收集并作为单独的行项目添加。例如：7月1日客户使用 Basic（$49/月），7月10日升级到 Pro（$99），7月20日降级回 Basic，然后7月25日再次升级到 Pro。每次变更都会为旧套餐的未使用时间创建抵扣，并为新套餐的剩余时间创建收费。最终账单有六个 proration 行项目（三个抵扣、三个收费）加上续费金额。这种方法完全可审计，因为每次变更都可以单独追踪。

**问：如果计费系统在计费周期窗口期间宕机会怎样？**

答：计费系统被设计为可崩溃恢复。计费周期扫描器是一个定时任务，识别到期续费的订阅并将 idempotent 任务发布到 Kafka。如果扫描器崩溃，它只需在下一个间隔再次运行并重新发现任何未处理的订阅（current_period_end 已过但没有对应账单的订阅）。由于账单生成使用从 subscription_id 和 period_end 派生的 idempotency key，重复的 Kafka 消息至多产生一张账单。Kafka topic 保留消息 7 天，提供了远超任何实际停机时间的缓冲。恢复后，系统以受控速率处理积压，避免压垮支付网关。

**问：如何处理多币种定价和结算？**

答：套餐以特定货币定价（一个套餐可以有 USD、EUR、GBP 的价格变体）。当客户订阅时，账单以套餐的货币生成。如果商户的结算货币与账单货币不同，货币转换发生在结算时（而非计费时），使用支付日的汇率。我们永久存储原始账单货币和金额 — 转换是一个独立的财务事件。对于希望以客户当地货币定价的商户，我们支持每个套餐的多个价格点（例如 $49 USD、EUR 45、GBP 39），每个都明确设定以避免汇率风险。

**问：如何实现免费增值模式并在用量阈值时自动升级？**

答：免费增值层级被建模为带有免费层级计量价格的常规套餐（例如 0-1000 次 API 调用 @ $0.00）。当用量超过免费层级时，超额部分按计量费率在下一张账单上计费。对于自动套餐升级，配置用量阈值触发器：用量聚合 worker 在每次递增后检查运行总量与阈值的对比。当超过阈值时，发布事件到 Kafka。订阅升级 worker 消费此事件，发起向付费层级的套餐变更（带 proration），并发送 webhook 通知商户。客户通过邮件收到通知，其中包含管理订阅的链接。商户可以配置升级是自动的还是需要客户确认。

**问：如何测试计费逻辑以确保正确性？**

答：计费逻辑需要多层次的全面测试。单元测试覆盖每种定价模型（固定费率、按席位、累进阶梯、总量阶梯、混合）及边界情况（零用量、恰好在层级边界、最大值、舍入）。基于属性的测试验证 proration 抵扣加收费无论时间如何总是等于正确的总额。集成测试对测试数据库运行完整的账单生成流水线，使用已知的固定数据并验证每个行项目金额。我们维护一个包含 200 多个真实场景的"计费场景测试套件"（周期内升级、多币种、优惠券叠加 proration、不完整月份、闰年）。计费引擎的每次代码变更都必须通过此测试套件。在生产环境中，对账任务每天运行，将生成的账单总额与独立计算的预期金额进行比较，并在出现差异时发出告警。

**问：如何处理跨司法管辖区的税费计算？**

答：税费计算委托给专业的税务引擎（如 Avalara 或 TaxJar），在账单确认期间通过同步 API 调用完成。我们传递客户的账单地址、行项目金额和产品税务代码。税务引擎根据司法管辖区（美国的州、县、市；欧盟的 VAT）返回每个行项目的适用税率和金额。税额作为单独的行项目存储在账单上以确保透明度。为提高性能，我们按司法管辖区缓存税率，TTL 为 24 小时（税率变化不频繁）。对于欧盟客户，我们通过 VAT ID 验证检测 B2B 交易来处理反向收取 VAT。税费永远不是订阅价格的一部分 — 它始终在开具账单时计算和应用。

---

## 16. 总结

### 关键架构决策

| 决策             | 选择的方案                                  | 替代方案           | 原因                                                                             |
| ---------------- | ------------------------------------------- | ------------------ | -------------------------------------------------------------------------------- |
| 订阅状态管理     | 带乐观锁的状态机                            | 简单状态字段       | 状态机强制执行有效转换；乐观锁防止竞态条件                                       |
| 账单生成         | 批量定时任务 + Kafka worker                 | 订阅续费时实时生成 | 解耦；在受控窗口内处理数百万张账单；通过 idempotent 任务实现崩溃恢复             |
| 使用事件存储     | Kafka + ClickHouse（热）+ S3 Parquet（冷）  | 仅 PostgreSQL      | 100K 事件/秒超出 RDBMS 写入能力；列式存储最适合聚合查询                          |
| 使用去重         | Bloom filter + 数据库唯一约束               | 仅数据库唯一约束   | Bloom filter 在 100K 事件/秒时吸收 99.9% 的重复检查，无需数据库往返              |
| Proration        | 按秒计算 + 累积待处理项                     | 按天计算           | 按秒计算避免天边界的边界情况；待处理项支持多次周期内变更                         |
| 支付 idempotency | Redis（快速）+ PostgreSQL（持久）+ 网关级别 | 仅 Redis           | 在 Redis 故障时仍可存续；网关级 idempotency 即使在我们的系统重放时也防止重复扣款 |
| Dunning 重试时机 | 智能重试（客户时区 + 拒绝码分析）           | 固定间隔           | 在客户可能有资金的时间重试，恢复率提高 15-30%                                    |
| 多租户数据隔离   | 按 tenant_id 逻辑分片，大租户专用分片       | 单一数据库         | 共置所有租户数据；避免跨分片 JOIN；大租户获得嘈杂邻居隔离                        |
| 收入确认         | 预计算调度表                                | 从账单按需计算     | 调度表实现高效的月度结账；支持 ASC 606 审计要求                                  |
| 税费计算         | 外部税务引擎（Avalara）+ 缓存               | 内置税率表         | 税法在 10,000+ 个司法管辖区中不断变化；外部引擎由专业人员维护                    |

### 权衡分析

```
一致性 vs. 可用性：
  - 计费变更操作：强一致性（CAP 中的 CP）
    → 计费错误比短暂不可用更严重
  - 用量仪表板：最终一致性（CAP 中的 AP）
    → 可接受显示过时的用量；不需要实时

复杂性 vs. 正确性：
  - Proration 引擎：高复杂性，但财务准确性不可妥协
  - 收入确认：为合规要求增加的复杂性
  - 权衡：投资于正确性；计费错误会侵蚀信任

延迟 vs. 吞吐量：
  - 支付处理：优化延迟（端到端 < 2 秒）
  - 账单生成：优化吞吐量（每小时批量处理数百万张）
  - 使用摄取：优化吞吐量（100K 事件/秒，异步）

自建 vs. 购买：
  - 支付网关：购买（Stripe、Adyen）— 仅 PCI 合规就足以证明
  - 税务引擎：购买（Avalara）— 税法专业知识不是我们的核心竞争力
  - 计费引擎：自建 — 核心差异化能力；对定价模型的完全控制
  - 使用计量：自建 — 自定义聚合逻辑与计费紧密耦合
```

---

_涵盖：订阅状态机、计费模型（固定费率/按席位/计量/阶梯/混合）、proration 计算、账单流水线、idempotent 支付处理、PCI 合规、dunning 与智能重试、大规模基于用量的计费、收入确认（ASC 606）、基于租户的分片、事件驱动架构。_
