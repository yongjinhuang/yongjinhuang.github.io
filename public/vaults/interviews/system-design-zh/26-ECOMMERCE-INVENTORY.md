# 设计电商库存与订单系统（Amazon / Shopify）

---

## 1. 需求澄清

### 功能需求

| #   | 需求            | 描述                                                    |
| --- | --------------- | ------------------------------------------------------- |
| 1   | 商品目录        | 浏览、搜索和查看商品详情，包括 SKU 和变体               |
| 2   | 购物车          | 添加/删除商品，跨会话持久化购物车，登录时合并游客购物车 |
| 3   | 库存管理        | 按 SKU 和仓库跟踪库存水平（可用、预留、已售）           |
| 4   | 结账与订单创建  | 原子性地预留库存、处理支付、确认订单                    |
| 5   | 订单跟踪        | 查看订单状态和历史，接收状态更新通知                    |
| 6   | 退货与退款      | 发起退货，部分/全额退款，退回商品重新入库               |
| 7   | 卖家库存更新    | 卖家可以更新库存水平，触发补货提醒                      |
| 8   | Flash Sale 支持 | 处理突发流量，支持预售预留和基于队列的下单              |
| 9   | 多仓库路由      | 将订单路由到最近的仓库，支持拆分发货                    |
| 10  | 价格快照        | 在订单创建时锁定商品价格                                |

### 非功能需求

| #   | 需求         | 目标                                    |
| --- | ------------ | --------------------------------------- |
| 1   | 订单创建延迟 | < 500ms (p99)                           |
| 2   | 库存准确度   | 99.99%（接近零超卖）                    |
| 3   | 可用性       | 99.99%（每年 < 1 小时停机）             |
| 4   | 峰值吞吐量   | Flash Sale 期间 50,000 订单/分钟        |
| 5   | 持久性       | 零订单丢失（at-least-once 投递）        |
| 6   | 一致性       | 库存扣减强一致性，读取最终一致性        |
| 7   | 幂等性       | 重复提交订单不得创建重复订单            |
| 8   | 可扩展性     | 1 亿商品，每天 100 万订单，5 亿日活用户 |

### 规模估算

```
每日订单：        1,000,000 订单/天
峰值订单：        10,000 订单/秒（flash sale：50,000 订单/分钟 ~ 833/秒持续）
商品数：          100,000,000（1 亿）
每个商品 SKU 数：  ~5 个平均（共 5 亿 SKU）
仓库：            全球 500+
购物车会话：       50,000,000 个活跃购物车

订单大小：        ~2 KB/条订单记录
订单项：          ~500 字节/项
每日写入量：       100 万订单 * 2KB = 2 GB/天（仅订单）
商品目录：        1 亿 * 5KB 平均 = 500 GB
库存记录：        5 亿 SKU * 平均 3 个仓库 * 100 字节 = 150 GB

读写比（目录）：   1000:1（高度读密集型）
读写比（订单）：   10:1
读写比（库存）：   100:1
```

---

## 2. API 设计

### 商品目录 API

```
GET    /v1/products?category=&search=&page=&limit=
GET    /v1/products/{productId}
GET    /v1/products/{productId}/skus
GET    /v1/skus/{skuId}
GET    /v1/skus/{skuId}/availability?warehouseId=

POST   /v1/products                          (seller)
PUT    /v1/products/{productId}              (seller)
PATCH  /v1/skus/{skuId}                     (seller)
```

### 购物车 API

```
GET    /v1/cart                              (current user's cart)
POST   /v1/cart/items
       Body: { skuId, quantity, warehouseId? }

PUT    /v1/cart/items/{itemId}
       Body: { quantity }

DELETE /v1/cart/items/{itemId}
DELETE /v1/cart                              (clear cart)

POST   /v1/cart/merge                        (merge guest cart on login)
       Body: { guestCartToken }
```

### 结账 API

```
POST   /v1/checkout/preview
       Body: { cartId, shippingAddress, couponCode? }
       Response: { items, subtotal, tax, shipping, total, estimatedDelivery }

POST   /v1/checkout/reserve
       Body: { cartId, shippingAddress }
       Response: { reservationId, expiresAt, priceSummary }
       Note: Reserves inventory for TTL=15min

POST   /v1/checkout/confirm
       Body: { reservationId, paymentMethodId }
       Response: { orderId, status, estimatedDelivery }
```

### 订单 API

```
GET    /v1/orders?status=&page=&limit=
GET    /v1/orders/{orderId}
GET    /v1/orders/{orderId}/items
GET    /v1/orders/{orderId}/tracking

POST   /v1/orders/{orderId}/cancel
POST   /v1/orders/{orderId}/return
       Body: { items: [{ orderItemId, quantity, reason }] }

GET    /v1/orders/{orderId}/refunds
```

### 库存 API（内部 / 卖家）

```
GET    /v1/inventory/{skuId}
GET    /v1/inventory/{skuId}/warehouses
PUT    /v1/inventory/{skuId}/warehouses/{warehouseId}
       Body: { quantity }                    (set absolute quantity)

POST   /v1/inventory/{skuId}/warehouses/{warehouseId}/adjust
       Body: { delta, reason }              (relative adjustment)

GET    /v1/inventory/low-stock?threshold=&sellerId=
POST   /v1/inventory/transfer
       Body: { skuId, fromWarehouseId, toWarehouseId, quantity }
```

---

## 3. 数据模型

### 商品表

```sql
CREATE TABLE products (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id     UUID NOT NULL,
    title         VARCHAR(500) NOT NULL,
    description   TEXT,
    category_id   UUID NOT NULL,
    brand         VARCHAR(200),
    status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',  -- ACTIVE, INACTIVE, DELETED
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    INDEX idx_products_seller (seller_id),
    INDEX idx_products_category (category_id),
    INDEX idx_products_status (status)
);
```

### SKU 表（Stock Keeping Unit）

```sql
CREATE TABLE skus (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id    UUID NOT NULL REFERENCES products(id),
    sku_code      VARCHAR(100) NOT NULL UNIQUE,
    attributes    JSONB NOT NULL DEFAULT '{}',  -- { "color": "red", "size": "M" }
    price         DECIMAL(12, 2) NOT NULL,
    weight_grams  INT,
    image_url     VARCHAR(500),
    status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    INDEX idx_skus_product (product_id),
    INDEX idx_skus_code (sku_code)
);
```

### 库存表

```sql
CREATE TABLE inventory (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku_id          UUID NOT NULL REFERENCES skus(id),
    warehouse_id    UUID NOT NULL,
    available_qty   INT NOT NULL DEFAULT 0 CHECK (available_qty >= 0),
    reserved_qty    INT NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
    sold_qty        INT NOT NULL DEFAULT 0 CHECK (sold_qty >= 0),
    reorder_point   INT NOT NULL DEFAULT 10,
    version         BIGINT NOT NULL DEFAULT 0,          -- optimistic lock
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (sku_id, warehouse_id),
    INDEX idx_inventory_sku (sku_id),
    INDEX idx_inventory_warehouse (warehouse_id)
);
-- available_qty + reserved_qty + sold_qty = 实际物理库存总量
-- available_qty：当前可购买
-- reserved_qty：正在结账中的预留（结账进行中）
-- sold_qty：已确认并已发货
```

### 库存预留表

```sql
CREATE TABLE inventory_reservations (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_id UUID NOT NULL,                       -- 按结账分组项目
    sku_id         UUID NOT NULL REFERENCES skus(id),
    warehouse_id   UUID NOT NULL,
    quantity       INT NOT NULL,
    status         VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, CONFIRMED, RELEASED
    expires_at     TIMESTAMPTZ NOT NULL,                -- 自动释放的 TTL
    order_id       UUID,                               -- 确认时设置
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    INDEX idx_reservations_reservation (reservation_id),
    INDEX idx_reservations_expires (expires_at) WHERE status = 'ACTIVE',
    INDEX idx_reservations_order (order_id)
);
```

### 购物车表

```sql
CREATE TABLE carts (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID,                               -- 游客购物车为 NULL
    guest_token    VARCHAR(64),                        -- 用于游客购物车
    status         VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, MERGED, CONVERTED, ABANDONED
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at     TIMESTAMPTZ,
    INDEX idx_carts_user (user_id) WHERE user_id IS NOT NULL,
    INDEX idx_carts_guest (guest_token) WHERE guest_token IS NOT NULL
);

CREATE TABLE cart_items (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id        UUID NOT NULL REFERENCES carts(id),
    sku_id         UUID NOT NULL REFERENCES skus(id),
    quantity       INT NOT NULL CHECK (quantity > 0),
    price_snapshot DECIMAL(12, 2) NOT NULL,            -- 添加时的价格
    added_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (cart_id, sku_id),
    INDEX idx_cart_items_cart (cart_id)
);
```

### 订单表

```sql
CREATE TABLE orders (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL,
    idempotency_key   VARCHAR(128) NOT NULL UNIQUE,    -- 防止重复订单
    status            VARCHAR(30) NOT NULL DEFAULT 'CREATED',
    -- CREATED, PAYMENT_PENDING, PAID, PICKING, PACKED, SHIPPED, DELIVERED, CANCELLED, RETURN_REQUESTED, RETURNED
    subtotal          DECIMAL(12, 2) NOT NULL,
    tax_amount        DECIMAL(12, 2) NOT NULL DEFAULT 0,
    shipping_amount   DECIMAL(12, 2) NOT NULL DEFAULT 0,
    discount_amount   DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total_amount      DECIMAL(12, 2) NOT NULL,
    currency          CHAR(3) NOT NULL DEFAULT 'USD',
    shipping_address  JSONB NOT NULL,
    payment_method_id VARCHAR(200),
    payment_intent_id VARCHAR(200),                   -- 外部支付引用
    reservation_id    UUID,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    paid_at           TIMESTAMPTZ,
    shipped_at        TIMESTAMPTZ,
    delivered_at      TIMESTAMPTZ,
    INDEX idx_orders_user (user_id),
    INDEX idx_orders_status (status),
    INDEX idx_orders_idempotency (idempotency_key)
);
```

### 订单项表

```sql
CREATE TABLE order_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID NOT NULL REFERENCES orders(id),
    sku_id          UUID NOT NULL REFERENCES skus(id),
    warehouse_id    UUID NOT NULL,
    quantity        INT NOT NULL CHECK (quantity > 0),
    unit_price      DECIMAL(12, 2) NOT NULL,           -- 下单时的价格快照
    total_price     DECIMAL(12, 2) NOT NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    -- PENDING, PICKING, PACKED, SHIPPED, DELIVERED, RETURN_REQUESTED, RETURNED
    tracking_number VARCHAR(100),
    INDEX idx_order_items_order (order_id),
    INDEX idx_order_items_sku (sku_id)
);
```

### 订单状态历史表

```sql
CREATE TABLE order_status_history (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id    UUID NOT NULL REFERENCES orders(id),
    status      VARCHAR(30) NOT NULL,
    reason      TEXT,
    actor_id    UUID,                                  -- 用户或系统
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    INDEX idx_order_history_order (order_id)
);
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
      max-width: 1284px;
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
    svg { display: block; width: 100%; min-width: 1284px; }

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
      <svg viewBox="0 0 1284 1124" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-0-0-title 26-ecommerce-inventory-0-0-desc">
        <title id="26-ecommerce-inventory-0-0-title">高层架构</title>
        <desc id="26-ecommerce-inventory-0-0-desc">4. 高层架构：Architecture图，展示 Web / Mobile Clients, Seller Portal, Admin Console, API Gateway (Auth, Rate Limit, Route, TLS) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="26-ecommerce-inventory-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 414,112 V 124 Q 414,132 422,132 H 550 Q 558,132 558,140 V 208" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 620,112 V 141 Q 620,148 613,148 H 613 Q 606,148 606,155 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 812,112 V 156 Q 812,164 804,164 H 662 Q 654,164 654,172 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 546,276 V 288 Q 546,296 538,296 H 212 Q 204,296 204,304 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 578,276 V 304 Q 578,312 570,312 H 404 Q 396,312 396,320 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 610,276 V 320 Q 610,328 602,328 H 596 Q 588,328 588,336 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 642,276 V 336 Q 642,344 650,344 H 776 Q 784,344 784,352 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 674,276 V 352 Q 674,360 682,360 H 778 a 6,6 0 0,1 12,0 H 986 Q 994,360 994,368 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 173,468 V 488 H 176 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 208,468 V 496 Q 208,504 216,504 H 396 Q 404,504 404,512 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 243,468 V 512 Q 243,520 251,520 H 398 a 6,6 0 0,1 12,0 H 620 Q 628,520 628,528 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 373,468 V 528 Q 373,536 381,536 H 398 a 6,6 0 0,1 12,0 H 622 a 6,6 0 0,1 12,0 H 844 Q 852,536 852,544 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 419,468 V 544 Q 419,552 427,552 H 622 a 6,6 0 0,1 12,0 H 846 a 6,6 0 0,1 12,0 H 1050 Q 1058,552 1058,560 V 660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 569,468 V 560 Q 569,568 577,568 H 622 a 6,6 0 0,1 12,0 H 846 a 6,6 0 0,1 12,0 H 1052 a 6,6 0 0,1 12,0 H 1160 Q 1168,568 1168,576 V 740 Q 1168,748 1160,748 H 242 Q 234,748 234,756 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 615,468 V 576 Q 615,584 623,584 H 622 a 6,6 0 0,1 12,0 H 846 a 6,6 0 0,1 12,0 H 1052 a 6,6 0 0,1 12,0 H 1176 Q 1184,584 1184,592 V 756 Q 1184,764 1176,764 H 478 Q 470,764 470,772 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 759,468 V 592 Q 759,600 767,600 H 846 a 6,6 0 0,1 12,0 H 1052 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1192 Q 1200,600 1200,608 V 772 Q 1200,780 1192,780 H 722 Q 714,780 714,788 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 809,468 V 608 Q 809,616 817,616 H 846 a 6,6 0 0,1 12,0 H 1052 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1178 a 6,6 0 0,1 12,0 H 1208 Q 1216,616 1216,624 V 788 Q 1216,796 1208,796 H 972 Q 964,796 964,804 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 474,908 V 920 Q 474,928 482,928 H 594 Q 602,928 602,936 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 414,112 V 124 Q 414,132 422,132 H 550 Q 558,132 558,140 V 208"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web / Mobile Clients, Seller Portal, Admin Console">
          <rect class="dd-mask" x="324" y="48" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="324" y="48" width="180" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="332" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="348" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="414" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web / Mobile Clients</text>
          <rect class="dd-mask" x="544" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="566" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seller Portal</text>
          <rect class="dd-mask" x="736" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="736" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="744" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="758" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="812" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Admin Console</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway">
          <rect class="dd-mask" x="504" y="208" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="504" y="208" width="204" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="512" y="214" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="528" y="223" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="606" y="245" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="606" y="263" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auth, Rate Limit, Route, TLS)</text>
          <text class="dd-wm-accent" x="700" y="270" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Product Service, Cart Service, Order Service">
          <rect class="dd-mask" x="128" y="404" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="128" y="404" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="136" y="410" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="150" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="204" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Product Service</text>
          <rect class="dd-mask" x="320" y="404" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="320" y="404" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="328" y="410" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="342" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="396" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cart Service</text>
          <rect class="dd-mask" x="512" y="404" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="404" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="520" y="410" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="588" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <rect class="dd-mask" x="704" y="404" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="704" y="404" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="712" y="410" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="726" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="784" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inventory Service</text>
          <rect class="dd-mask" x="904" y="404" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="904" y="404" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="912" y="410" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="926" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="994" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Product DB (Postgres + ES), Search Engine (Elasticsearch), CDN / Object">
          <rect class="dd-mask" x="64" y="660" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="64" y="660" width="224" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="72" y="666" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="86" y="675" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="176" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Product DB (Postgres + ES)</text>
          <rect class="dd-mask" x="328" y="660" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="660" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="666" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="675" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="404" y="698" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Engine</text>
          <text class="dd-txt-ink" x="404" y="713" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Elasticsearch)</text>
          <rect class="dd-mask" x="520" y="660" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="520" y="660" width="216" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="528" y="666" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="546" y="675" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="628" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN / Object Storage (S3)</text>
          <rect class="dd-mask" x="776" y="660" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="776" y="660" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="784" y="666" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="802" y="675" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="852" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cart Cache</text>
          <rect class="dd-mask" x="968" y="660" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="968" y="660" width="180" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="976" y="666" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="990" y="675" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1058" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cart DB (PostgreSQL)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Order DB (PostgreSQL), Message Broker (Kafka / SQS), Inventory Cache (R">
          <rect class="dd-mask" x="140" y="840" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="140" y="840" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="148" y="846" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="162" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="234" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order DB (PostgreSQL)</text>
          <rect class="dd-mask" x="368" y="840" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="840" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="846" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="855" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="470" y="878" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Broker (Kafka /</text>
          <text class="dd-txt-ink" x="470" y="893" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SQS)</text>
          <rect class="dd-mask" x="612" y="840" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="612" y="840" width="204" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="620" y="846" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="638" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="714" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inventory Cache (Redis)</text>
          <rect class="dd-mask" x="856" y="840" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="856" y="840" width="216" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="864" y="846" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="878" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="964" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inventory DB (PostgreSQL)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Event Consumers (Saga Steps)">
          <rect class="dd-mask" x="512" y="972" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="972" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="520" y="978" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="536" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="606" y="1010" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Consumers (Saga</text>
          <text class="dd-txt-ink" x="606" y="1025" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Steps)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1072" x2="1244" y2="1072" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1088" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1100" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1100" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1100" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1100" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 内部服务通信

```
+-------------+   REST/gRPC   +--------------+
| Order       +-------------->| Inventory    |
| Service     |               | Service      |
|             |<--------------+              |
+------+------+               +--------------+
       |
       | Publish Events
       v
+------+------+    +----------+    +-----------+
| Kafka Topic |    | Payment  |    | Shipping  |
| order.*     +--->| Service  |    | Service   |
+-------------+    +----------+    +-----------+
                        |                |
                        | Publish Events |
                        v                v
                   +---------+    +-----------+
                   | Kafka   |    | Kafka     |
                   | payment.|    | shipment. |
                   | events  |    | events    |
                   +---------+    +-----------+
```

---

## 5. 深入探讨

### 5.1 库存管理：可用 vs 预留 vs 已售

库存模型为每个 SKU 的每个仓库使用三个计数器：

```
+------------------------------------------+
|         Physical Stock = 100 units        |
|                                          |
|  available_qty  | reserved_qty | sold_qty|
|      75         |      15      |   10    |
|                                          |
|  Can buy now    | In checkout  | Shipped |
|                 | (TTL: 15min) |         |
+------------------------------------------+

Invariant: available_qty + reserved_qty + sold_qty = initial_stock - damaged/lost
```

状态转换：

```
顾客加入购物车：          库存计数无变化
顾客开始结账：           available_qty -= N, reserved_qty += N
预留过期：              available_qty += N, reserved_qty -= N
支付确认：              reserved_qty -= N, sold_qty += N
订单取消（发货前）：      sold_qty -= N, available_qty += N
退货处理：              available_qty += N（重新入库）
```

### 5.2 Stock Reservation 模式（基于 TTL 的持有）

```html preview title="2 Stock Reservation 模式（基于 TTL 的持有）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Stock Reservation 模式（基于 TTL 的持有）</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>2 Stock Reservation 模式（基于 TTL 的持有）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 832" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-1-1-title 26-ecommerce-inventory-1-1-desc">
        <title id="26-ecommerce-inventory-1-1-title">2 Stock Reservation 模式（基于 TTL 的持有）</title>
        <desc id="26-ecommerce-inventory-1-1-desc">5.2 Stock Reservation 模式（基于 TTL 的持有）：Sequence图，展示 Customer, Order Service, Inventory Service, Payment Service 之间的关系与流转。</desc>
        <defs>
          <pattern id="26-ecommerce-inventory-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="158" y1="92" x2="158" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="354" y1="92" x2="354" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="556" y1="92" x2="556" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="758" y1="92" x2="758" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="118" y="116" width="680" height="608" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="118" y="116" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="140" y="127" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Customer to Order Service">
          <line class="dd-line-link" x1="158" y1="168" x2="354" y2="168" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-1-1-arrow-link)"/>
          <rect class="dd-mask" x="194" y="149" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="256" y="158" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /CHECKOUT/RESE…</text>
          <line class="dd-line-muted" x1="354" y1="216" x2="556" y2="216" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="397" y="197" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="206" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESERVEINVENTORY()…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Inventory Service to Order Service">
          <line class="dd-line-muted" x1="556" y1="264" x2="354" y2="264" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="393" y="245" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="254" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESERVATIONID (EXPI…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Order Service to Customer">
          <line class="dd-line-muted" x1="354" y1="312" x2="158" y2="312" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="194" y="293" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="256" y="302" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESERVATIONID, EXPI…</text>
          <line class="dd-line-link" x1="158" y1="360" x2="354" y2="360" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-1-1-arrow-link)"/>
          <rect class="dd-mask" x="194" y="341" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="256" y="350" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /CHECKOUT/CONF…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Order Service to Payment Service">
          <line class="dd-line-muted" x1="354" y1="408" x2="758" y2="408" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="405" y="389" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="398" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONFIRMPAYMENT()</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Payment Service to Order Service">
          <line class="dd-line-muted" x1="758" y1="456" x2="354" y2="456" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="407" y="437" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="446" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENTINTENTID</text>
          <line class="dd-line-muted" x1="354" y1="504" x2="556" y2="504" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="393" y="485" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="494" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONFIRMRESERVATION(…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Inventory Service to Order Service">
          <line class="dd-line-muted" x1="556" y1="552" x2="354" y2="552" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="429" y="533" width="52" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="542" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUCCESS</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Order Service to Customer">
          <line class="dd-line-accent" x1="354" y1="600" x2="158" y2="600" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="208" y="581" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="256" y="590" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ORDERID, STATUS</text>
          <line class="dd-line-muted" x1="556" y1="648" x2="354" y2="648" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="405" y="629" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="638" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TTL EXPIRY EVENT</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Order Service to Inventory Service">
          <line class="dd-line-muted" x1="354" y1="696" x2="556" y2="696" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
          <rect class="dd-mask" x="393" y="677" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="686" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RELEASERESERVATION(…</text>
        </g>
        <rect class="dd-mask" x="88" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="88" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="96" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="114" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="158" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer</text>
        <rect class="dd-mask" x="284" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="284" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="292" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="308" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="354" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
        <rect class="dd-mask" x="480" y="32" width="152" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="32" width="152" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="488" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="502" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="556" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inventory Service</text>
        <rect class="dd-mask" x="688" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="688" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="696" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="710" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="758" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
        <line class="dd-rule" x1="40" y1="780" x2="920" y2="780" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="796" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="812" x2="68" y2="812" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="815" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="812" x2="212" y2="812" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="815" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="812" x2="352" y2="812" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="815" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

通过后台清理任务进行基于 TTL 的释放：

```sql
-- 后台任务每 60 秒运行一次
UPDATE inventory
SET available_qty = available_qty + r.quantity,
    reserved_qty  = reserved_qty  - r.quantity,
    updated_at    = now()
FROM inventory_reservations r
WHERE r.status = 'ACTIVE'
  AND r.expires_at < now()
  AND inventory.sku_id       = r.sku_id
  AND inventory.warehouse_id = r.warehouse_id;

UPDATE inventory_reservations
SET status = 'RELEASED'
WHERE status = 'ACTIVE' AND expires_at < now();
```

### 5.3 超卖防护

#### 方案 A：悲观锁（SELECT FOR UPDATE）

```sql
BEGIN;
  SELECT available_qty
  FROM inventory
  WHERE sku_id = $1 AND warehouse_id = $2
  FOR UPDATE;                          -- 行级锁，阻塞并发写入者

  -- 检查库存是否充足
  IF available_qty >= requested_qty THEN
    UPDATE inventory
    SET available_qty = available_qty - requested_qty,
        reserved_qty  = reserved_qty  + requested_qty
    WHERE sku_id = $1 AND warehouse_id = $2;

    INSERT INTO inventory_reservations (...) VALUES (...);
  END IF;
COMMIT;

优点：保证正确性，无需重试
缺点：高负载下锁竞争严重，热门 SKU 可扩展性差
```

#### 方案 B：乐观锁（Version 列）

```sql
-- 读取当前状态及版本号
SELECT available_qty, version
FROM inventory
WHERE sku_id = $1 AND warehouse_id = $2;
-- 获取：available_qty=50, version=42

-- 仅在版本号未变时尝试原子更新
UPDATE inventory
SET available_qty = available_qty - $requested_qty,
    reserved_qty  = reserved_qty  + $requested_qty,
    version       = version + 1
WHERE sku_id       = $1
  AND warehouse_id = $2
  AND version      = 42          -- 乐观检查
  AND available_qty >= $requested_qty;

-- 如果影响 0 行：检测到并发修改 -> 重试
-- 如果影响 1 行：成功

优点：不持有锁，低竞争时吞吐量更高
缺点：需要重试逻辑，高竞争下可能出现饥饿
```

#### 方案 C：Redis 原子计数器（用于热门 SKU / Flash Sale）

```lua
-- Lua 脚本在 Redis 上原子执行
local current = redis.call('GET', KEYS[1])
if current == false then
    return -1  -- key not found
end
current = tonumber(current)
local requested = tonumber(ARGV[1])
if current < requested then
    return -2  -- insufficient stock
end
redis.call('DECRBY', KEYS[1], requested)
return current - requested  -- new available count
```

```
策略选择：
+------------------+------------------+------------------+
| 场景             | 策略             | 原因             |
+------------------+------------------+------------------+
| 普通商品         | Optimistic Lock  | 低竞争           |
| 热门商品         | Redis + 异步 DB  | 高吞吐量         |
| Flash Sale SKU   | Pre-deduction    | 极端流量         |
| 低库存商品       | Pessimistic Lock | 准确性至关重要   |
+------------------+------------------+------------------+
```

### 5.4 分布式事务：Two-Phase Commit 的局限性

2PC 要求所有参与者都可用且愿意提交：

```
Coordinator         DB (Orders)       Inventory Service    Payment Service
    |                   |                    |                    |
    |--- PREPARE ------>|--- PREPARE ------->|--- PREPARE ------->|
    |<-- VOTE_YES ------|<-- VOTE_YES -------|<-- VOTE_YES --------|
    |                   |                    |                    |
    |--- COMMIT ------->|--- COMMIT -------->|--- COMMIT -------->|
    |<-- ACK -----------|<-- ACK ------------|<-- ACK ------------|

问题：
1. Coordinator 在 PREPARE 后故障 = 参与者无限期锁定
2. PREPARE 后网络分区 = 不确定状态
3. 服务间紧耦合 = 降低可用性
4. 延迟：每个操作至少需要 2 次往返
5. 违反微服务边界（需要共享事务管理器）

结论：在分布式微服务中通常避免使用 2PC。
改用 Saga pattern。
```

### 5.5 Saga Pattern：编排 vs 协调

#### 编排模式（事件驱动）

```
Order Service                Inventory Service       Payment Service      Shipping Service
     |                              |                      |                    |
     |-- OrderCreated event ------->|                      |                    |
     |                              |-- InventoryReserved ->|                   |
     |                              |   event              |                    |
     |                              |                      |-- PaymentCharged ->|
     |                              |                      |   event            |
     |                              |                      |                    |-- ShipmentCreated
     |<-----------------------------------------------------|                  |   event
     | OrderFulfilled                                        |                  |

失败时的补偿事务：
     |-- OrderCreated event ------->|                      |                    |
     |                              |-- InventoryFailed --->|                   |
     |                              |   event (no stock)   |                    |
     |<-- OrderFailed event --------|                      |                    |
     | (auto-cancelled)             |                      |                    |

优点：松耦合，无单点故障
缺点：难以跟踪整体 saga 状态，调试复杂
```

#### 协调模式（集中式协调器）

```html preview title="协调模式（集中式协调器）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>协调模式（集中式协调器）</title>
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
    <h1>协调模式（集中式协调器）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 616" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-2-2-title 26-ecommerce-inventory-2-2-desc">
        <title id="26-ecommerce-inventory-2-2-title">协调模式（集中式协调器）</title>
        <desc id="26-ecommerce-inventory-2-2-desc">协调模式（集中式协调器）：Architecture图，展示 Order Saga Orchestrator, Inventory Service, Payment Service, Shipping Service 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="26-ecommerce-inventory-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 556,164 V 176 Q 556,184 564,184 H 780 Q 788,184 788,192 V 384 Q 788,392 780,392 H 541 Q 533,392 533,400 V 468" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 459,468 V 416 Q 459,408 451,408 H 220 Q 212,408 212,400 V 32 Q 212,24 220,24 H 446 Q 454,24 454,32 V 100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 440,164 V 192 Q 440,200 432,200 H 339 Q 331,200 331,208 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 285,308 V 224 Q 285,216 277,216 H 204 Q 196,216 196,208 V 48 Q 196,40 204,40 H 206 a 6,6 0 0,1 12,0 H 448 a 6,6 0 0,1 12,0 H 494 Q 502,40 502,48 V 100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 479,164 V 224 Q 479,232 487,232 H 521 Q 529,232 529,240 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 483,308 V 256 Q 483,248 475,248 H 337 a 6,6 0 0,0 -12,0 H 291 a 6,6 0 0,0 -12,0 H 218 a 6,6 0 0,0 -12,0 H 188 Q 180,248 180,240 V 64 Q 180,56 188,56 H 190 a 6,6 0 0,1 12,0 H 206 a 6,6 0 0,1 12,0 H 448 a 6,6 0 0,1 12,0 H 496 a 6,6 0 0,1 12,0 H 542 Q 550,56 550,64 V 100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 517,164 V 256 Q 517,264 525,264 H 523 a 6,6 0 0,1 12,0 H 684 Q 692,264 692,272 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 308,372 V 416 Q 308,424 316,424 H 453 a 6,6 0 0,1 12,0 H 488 Q 496,424 496,432 V 468" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 556,164 V 176 Q 556,184 564,184 H 780 Q 788,184 788,192 V 384 Q 788,392 780,392 H 541 Q 533,392 533,400 V 468"/>
        <rect class="dd-mask" x="610" y="399" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="660" y="408" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STEP 1: RESERVE…</text>
        <rect class="dd-mask" x="220" y="210" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="270" y="219" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INVENTORYRESERV…</text>
        <rect class="dd-mask" x="338" y="181" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="386" y="190" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STEP 2: CHARGE…</text>
        <rect class="dd-mask" x="303" y="21" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="349" y="30" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENTCHARGED</text>
        <rect class="dd-mask" x="537" y="264" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="585" y="273" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STEP 3: CREATE…</text>
        <rect class="dd-mask" x="317" y="37" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="365" y="46" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SHIPMENTCREATED</text>
        <rect class="dd-mask" x="556" y="245" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="604" y="254" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STEP 4: UPDATE…</text>
        <rect class="dd-mask" x="352" y="405" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="402" y="414" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ON PAYMENTFAILE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Order Saga Orchestrator">
          <rect class="dd-mask" x="396" y="100" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="100" width="204" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="106" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="115" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="498" y="143" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Saga Orchestrator</text>
          <text class="dd-wm-accent" x="592" y="158" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Payment Service, Shipping Service, Order DB">
          <rect class="dd-mask" x="232" y="308" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="308" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="240" y="314" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="254" y="323" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="308" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
          <rect class="dd-mask" x="424" y="308" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="308" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="314" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="446" y="323" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="500" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shipping Service</text>
          <rect class="dd-mask" x="616" y="308" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="616" y="308" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="624" y="314" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="638" y="323" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="692" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order DB</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Inventory Service">
          <rect class="dd-mask" x="416" y="468" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="468" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="424" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="496" y="511" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inventory Service</text>
        </g>
        <line class="dd-rule" x1="40" y1="564" x2="920" y2="564" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="580" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="592" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="600" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="592" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="600" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="592" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="600" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

Saga 状态持久化：

```sql
CREATE TABLE order_sagas (
    id           UUID PRIMARY KEY,
    order_id     UUID NOT NULL UNIQUE,
    state        VARCHAR(50) NOT NULL,
    -- STARTED, INVENTORY_RESERVED, PAYMENT_CHARGED,
    -- SHIPMENT_CREATED, COMPLETED, COMPENSATING, FAILED
    context      JSONB NOT NULL DEFAULT '{}',
    step_results JSONB NOT NULL DEFAULT '{}',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 5.6 订单状态机

```html preview title="6 订单状态机"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>6 订单状态机</title>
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
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>6 订单状态机</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1428" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-3-3-title 26-ecommerce-inventory-3-3-desc">
        <title id="26-ecommerce-inventory-3-3-title">6 订单状态机</title>
        <desc id="26-ecommerce-inventory-3-3-desc">5.6 订单状态机：State Machine图，展示 [start], CREATED, CANCELLED, PAYMENT_PENDING 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="26-ecommerce-inventory-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 452,64 V 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 475,192 V 204 Q 475,212 483,212 H 636 Q 644,212 644,220 V 780 Q 644,788 636,788 H 350 Q 342,788 342,796 V 896" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 429,192 V 220 Q 429,228 437,228 H 448 Q 456,228 456,236 V 272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 433,336 V 348 Q 433,356 425,356 H 364 Q 356,356 356,364 V 416" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 479,336 V 364 Q 479,372 487,372 H 540 Q 548,372 548,380 V 416" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 379,480 V 492 Q 379,500 387,500 H 652 Q 660,500 660,508 V 796 Q 660,804 652,804 H 378 Q 370,804 370,812 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 333,480 V 508 Q 333,516 341,516 H 440 Q 448,516 448,524 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 471,624 V 636 Q 471,644 479,644 H 638 a 6,6 0 0,1 12,0 H 668 Q 676,644 676,652 V 812 Q 676,820 668,820 H 406 Q 398,820 398,828 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 425,624 V 652 Q 425,660 433,660 H 452 Q 460,660 460,668 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 437,768 V 828 Q 437,836 429,836 H 404 a 6,6 0 0,0 -12,0 H 376 a 6,6 0 0,0 -12,0 H 348 a 6,6 0 0,0 -12,0 H 322 Q 314,836 314,844 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 483,768 V 844 Q 483,852 491,852 H 544 Q 552,852 552,860 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 544,960 V 972 Q 544,980 536,980 H 452 Q 444,980 444,988 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 464,1088 V 1100 Q 464,1108 456,1108 H 448 Q 440,1108 440,1116 V 1152" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 452,1216 V 1280" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-3-3-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 475,192 V 204 Q 475,212 483,212 H 636 Q 644,212 644,220 V 780 Q 644,788 636,788 H 350 Q 342,788 342,796 V 896"/>
        <rect class="dd-mask" x="652" y="494" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="676" y="503" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL</text>
        <rect class="dd-mask" x="464" y="244" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="504" y="253" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENT INIT</text>
        <rect class="dd-mask" x="360" y="363" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="394" y="372" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENT OK</text>
        <rect class="dd-mask" x="474" y="353" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="362" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENT FAIL</text>
        <rect class="dd-mask" x="668" y="646" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="692" y="655" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL</text>
        <rect class="dd-mask" x="342" y="497" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="390" y="506" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WAREHOUSE PICKS</text>
        <rect class="dd-mask" x="513" y="801" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="537" y="810" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL</text>
        <rect class="dd-mask" x="468" y="676" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="508" y="685" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ITEMS PACKED</text>
        <rect class="dd-mask" x="352" y="817" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="376" y="826" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCEL</text>
        <rect class="dd-mask" x="423" y="804" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="449" y="813" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SHIPPED</text>
        <rect class="dd-mask" x="462" y="987" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="494" y="996" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DELIVERED</text>
        <rect class="dd-mask" x="448" y="1124" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="498" y="1133" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETURN REQ WITH…</text>
        <rect class="dd-mask" x="460" y="1242" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="510" y="1251" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETURN RECEIVED…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: CREATED">
          <circle class="dd-filled-dia" cx="452" cy="56" r="6" fill="#2d3142"/>
          <rect class="dd-mask" x="376" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="128" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CREATED</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: PAYMENT_PENDING">
          <rect class="dd-mask" x="376" y="272" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="272" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="278" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="287" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="315" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PAYMENT_PENDING</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: PAID, PAYMENT_FAILED">
          <rect class="dd-mask" x="280" y="416" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="416" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="422" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="431" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="356" y="459" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PAID</text>
          <rect class="dd-mask" x="472" y="416" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="416" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="422" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="498" y="431" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="548" y="459" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PAYMENT_FAILED</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: PICKING">
          <rect class="dd-mask" x="376" y="560" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="560" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="566" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="575" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PICKING</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: CANCELLED, PACKED, SHIPPED">
          <rect class="dd-mask" x="280" y="896" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="280" y="896" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="288" y="902" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="306" y="911" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="356" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CANCELLED</text>
          <text class="dd-wm-accent" x="424" y="954" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="376" y="704" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="704" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="710" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="719" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PACKED</text>
          <rect class="dd-mask" x="472" y="896" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="896" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="902" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="498" y="911" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="548" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SHIPPED</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: DELIVERED">
          <rect class="dd-mask" x="376" y="1024" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1024" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="1030" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="1039" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="1067" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DELIVERED</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: RETURN_REQUESTED">
          <rect class="dd-mask" x="376" y="1152" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="1152" width="152" height="64" rx="8" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="384" y="1158" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="402" y="1167" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="1195" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RETURN_REQUESTED</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: RETURNED">
          <rect class="dd-mask" x="376" y="1280" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1280" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="1286" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="1295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="452" y="1323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RETURNED</text>
        </g>
        <line class="dd-rule" x1="40" y1="1376" x2="920" y2="1376" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1392" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1404" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1404" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="275" y="1404" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

状态转换规则：

```
CREATED          -> PAYMENT_PENDING  （用户发起支付）
CREATED          -> CANCELLED        （用户在 15 分钟内取消）
PAYMENT_PENDING  -> PAID             （支付 webhook 成功）
PAYMENT_PENDING  -> PAYMENT_FAILED   （支付 webhook 失败）
PAYMENT_FAILED   -> CANCELLED        （24 小时后自动取消或用户操作）
PAID             -> PICKING          （仓库系统开始拣货）
PAID             -> CANCELLED        （拣货开始前取消）
PICKING          -> PACKED           （所有商品已拣选）
PICKING          -> CANCELLED        （拣货时缺货）
PACKED           -> SHIPPED          （承运商已取件）
SHIPPED          -> DELIVERED        （确认送达）
DELIVERED        -> RETURN_REQUESTED （在退货窗口期内：30 天）
RETURN_REQUESTED -> RETURNED         （商品已收到 + 退款已发放）
```

### 5.7 购物车设计

#### 持久化购物车架构

```
+----------+       +----------------+       +------------------+
| Client   +------>| Cart Service   +------>| Redis Cart Store |
|          |       |                |       | cart:{userId}    |
+----------+       +-------+--------+       | TTL: 30 days     |
                           |               +------------------+
                           |
                           v
                   +---------------+
                   | Cart DB       |
                   | (PostgreSQL)  |
                   | (persistence) |
                   +---------------+
```

Redis 购物车结构：

```
Key:   cart:{userId}
Type:  Hash
Fields:
  item:{skuId}:qty       -> 2
  item:{skuId}:price     -> 29.99
  item:{skuId}:addedAt   -> 1709251200
  meta:updatedAt         -> 1709251200
  meta:currency          -> USD
```

#### 购物车合并（游客到已登录用户）

```
Guest User                    Logged-In User
     |                              |
[Browses, adds items]               |
[cart in cookie/localStorage]       |
     |                              |
     |         [Logs in]            |
     +------ POST /cart/merge ----->|
             { guestCartToken }     |
                                    |
                    Cart Service 逻辑：
                    1. 通过 token 加载游客购物车
                    2. 加载用户的现有购物车
                    3. 合并策略（按商品）：
                       - 仅在游客车中的商品 -> 添加到用户购物车
                       - 两者都有的商品 -> 取 MAX(qty) 或用户数量
                       - 仅在用户车中的商品 -> 保持不变
                    4. 将价格快照更新为当前价格
                    5. 删除游客购物车
                    6. 返回合并后的购物车
```

#### 遗弃购物车恢复

```
+-------------+   TTL alert   +--------------+   email    +----------+
| Redis Cart  +-------------->| Notification +----------->| Customer |
| (24h idle   |               | Service      |            |          |
|  trigger)   |               +--------------+            +----------+
+-------------+

恢复流程：
1. 后台任务：扫描 updatedAt > 24 小时前且 status=ACTIVE 的购物车
2. 检查购物车是否仍有商品（> 0 件）
3. 入队通知任务
4. 发送"您的购物车中有未完成的商品"邮件，附带购物车链接
5. 如果 48 小时后仍被遗弃，提供折扣优惠券
6. 30 天不活跃后将购物车标记为 ABANDONED
```

### 5.8 Flash Sale / 高并发库存

#### Flash Sale 架构

```html preview title="Flash Sale 架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Flash Sale 架构</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Flash Sale 架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 972" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-4-4-title 26-ecommerce-inventory-4-4-desc">
        <title id="26-ecommerce-inventory-4-4-title">Flash Sale 架构</title>
        <desc id="26-ecommerce-inventory-4-4-desc">Flash Sale 架构：Architecture图，展示 Millions of Users, CDN (product page cache), Rate Limiter (token bucket / sliding window, max 50K req/s), Eligible? 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="26-ecommerce-inventory-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 121 Q 480,124 483,124 H 483 Q 486,124 486,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 490,224 V 237 Q 490,244 483,244 H 483 Q 476,244 476,251 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-4-4-arrow)"/>
        <path class="dd-line-accent" d="M 472,344 V 364 H 468 V 408" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,472 V 484 Q 457,492 449,492 H 358 Q 350,492 350,500 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 503,472 V 500 Q 503,508 511,508 H 588 Q 596,508 596,516 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 600,628 V 640 Q 600,648 592,648 H 491 Q 483,648 483,656 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 480,764 V 784 H 478 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-4-4-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 472,344 V 364 H 468 V 408"/>
        <rect class="dd-mask" x="392" y="499" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="508" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="534" y="489" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="498" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="492" y="655" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="664" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DEQUEUE AT CONT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Millions of Users">
          <rect class="dd-mask" x="400" y="48" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="400" y="48" width="160" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Millions of Users</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN (product page cache)">
          <rect class="dd-mask" x="376" y="168" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="168" width="212" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="200" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN (product page cache)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Rate Limiter (token bucket / sliding window, max 50K…">
          <rect class="dd-mask" x="368" y="288" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="288" width="224" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="313" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rate Limiter (token bucket</text>
          <text class="dd-txt-ink" x="480" y="328" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ sliding window, max 50K…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Eligible?">
          <rect class="dd-mask" x="404" y="408" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="408" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="414" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="423" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="451" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Eligible?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 429 Too Many Requests, Virtual Queue (Kafka / SQS FIFO)">
          <rect class="dd-mask" x="256" y="560" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="256" y="560" width="188" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="350" y="592" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">429 Too Many Requests</text>
          <rect class="dd-mask" x="484" y="552" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="552" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="596" y="579" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Virtual Queue (Kafka / SQS</text>
          <text class="dd-txt-ink" x="596" y="594" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FIFO)</text>
          <text class="dd-txt-muted" x="596" y="612" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Position token: &#x27;You are #N&#x27;</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Flash Sale Worker Pool">
          <rect class="dd-mask" x="380" y="692" width="200" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="380" y="692" width="200" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="718" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flash Sale Worker Pool</text>
          <text class="dd-txt-muted" x="480" y="736" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Deduct Redis qty · - Create</text>
          <text class="dd-txt-muted" x="480" y="749" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">reservation or stop at 0</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Order Service">
          <rect class="dd-mask" x="376" y="828" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="828" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="854" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <text class="dd-txt-muted" x="478" y="872" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(finalize order after payment)</text>
        </g>
        <line class="dd-rule" x1="40" y1="920" x2="920" y2="920" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="936" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="948" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="150" y="948" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="260" y="948" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="380" y="948" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

#### Pre-Deduction 策略

在开售前：

```
1. 卖家确认：flash sale 有 10,000 件可用
2. 加载到 Redis：SET inventory:flash:{skuId} 10000
3. 开售时：原子执行 DECRBY（Lua 脚本保证原子性）
4. 定期将 Redis 计数同步回 PostgreSQL
5. 当 Redis 达到 0 时：通过 pub/sub 广播"已售罄"
```

#### Token Bucket 限流

```
+------------------+
| Token Bucket     |
| Capacity: 500    |
| Refill: 500/sec  |
|                  |
| [|||||||||||   ] |
| Current: 300     |
+------------------+

每个请求消耗 1 个 token。
如果桶为空：请求被拒绝并返回 429。

Redis 实现：
  EVAL lua_token_bucket_script 1 bucket_key max_tokens refill_rate now
```

#### Redis 计数器用于热门商品

```python
# Atomic Lua script
RESERVE_INVENTORY_SCRIPT = """
local key = KEYS[1]
local qty = tonumber(ARGV[1])
local current = tonumber(redis.call('GET', key) or '0')
if current < qty then
    return {0, current}  -- failed, return current stock
end
local new_val = redis.call('DECRBY', key, qty)
return {1, new_val}  -- success, return remaining stock
"""

# Async sync to DB
async def sync_inventory_to_db(sku_id: str):
    redis_qty = await redis.get(f"inventory:available:{sku_id}")
    await db.execute(
        "UPDATE inventory SET available_qty = $1 WHERE sku_id = $2",
        int(redis_qty), sku_id
    )
```

### 5.9 多仓库库存路由

```
Customer Order
    |
    v
+---+-------------------+
| Warehouse Routing Svc |
+-----------+-----------+
            |
    +-------+-------+
    |               |
    v               v
 Algorithm      Constraints
 Selection      Checking
    |               |
    v               v
+-------+     +----------+
|Nearest|     |Has stock?|
|warehouse    |Split ok? |
|first  |     |Cost limit|
+-------+     +----------+
    |
    v
+---+----------------------+
|   Routing Decision       |
|                          |
| Case 1: Single warehouse |
|   All items at WH-A      |
|   -> Route all to WH-A   |
|                          |
| Case 2: Split shipment   |
|   Items X,Y at WH-A      |
|   Item Z only at WH-B    |
|   -> 2 shipments created |
|   (only if user allowed) |
|                          |
| Case 3: Backorder        |
|   Item out of stock all  |
|   -> Notify user, offer  |
|      backorder or cancel |
+---+----------------------+
```

仓库选择算法：

```python
def select_warehouse(sku_id: str, qty: int, customer_location: GeoPoint) -> str:
    warehouses = get_warehouses_with_stock(sku_id, min_qty=qty)

    # 为每个仓库打分
    scored = []
    for wh in warehouses:
        distance_km = haversine(customer_location, wh.location)
        shipping_cost = estimate_shipping_cost(distance_km)
        stock_buffer = wh.available_qty - qty  # 优先选择库存余量更多的仓库

        score = (
            -0.6 * normalize(shipping_cost) +   # 更低成本优先
            -0.3 * normalize(distance_km) +      # 更近距离优先
            +0.1 * normalize(stock_buffer)       # 更多余量优先
        )
        scored.append((score, wh.id))

    return max(scored, key=lambda x: x[0])[1]
```

### 5.10 幂等订单创建

```
Client                    Order Service             DB
  |                            |                    |
  |-- POST /checkout/confirm   |                    |
  |   Headers:                 |                    |
  |   Idempotency-Key: UUID-1  |                    |
  |   Body: { reservationId,   |                    |
  |           paymentMethodId }|                    |
  |                            |                    |
  |                            |-- INSERT order     |
  |                            |   ON CONFLICT      |
  |                            |   (idempotency_key)|
  |                            |   DO NOTHING       |
  |                            |   RETURNING id --> |
  |                            |                    |
  |<-- 200 { orderId }---------|                    |

网络重试时（相同 Idempotency-Key）：
  |-- POST /checkout/confirm   |                    |
  |   Idempotency-Key: UUID-1  |                    |
  |                            |-- SELECT order     |
  |                            |   WHERE            |
  |                            |   idempotency_key  |
  |                            |   = UUID-1  ------>|
  |                            |<-- existing order--|
  |<-- 200 { orderId } --------|   (same response)  |

关键：存储 idempotency_key -> response 映射
     在 Redis 中设置 24 小时 TTL 以实现快速查找
```

### 5.11 价格一致性：订单时快照

```
问题：顾客加入购物车后商品价格发生变化。
     顾客期望以看到的价格支付。

解决方案：价格快照策略

时间线：
  T=0: 顾客查看商品价格 $29.99
  T=1: 顾客添加到购物车
       -> cart_items.price_snapshot = 29.99（锁定）
  T=2: 卖家将价格改为 $34.99
  T=3: 顾客开始结账
       -> 显示 cart_items.price_snapshot 中的价格 = 29.99
       -> 显示警告："自您添加此商品以来，价格可能已发生变化"
  T=4: 顾客确认订单
       -> order_items.unit_price = 29.99（来自快照）
       -> 收费总额 = 29.99

规则：
  1. 始终在添加到购物车时快照价格
  2. 在结账预览时重新验证价格（如有变化则警告）
  3. 按结账确认时显示的价格收费
  4. 不得收取高于显示价格的金额；可以收取更低价格（促销价）
```

### 5.12 税费和运费计算流水线

```
POST /v1/checkout/preview
     |
     v
+----+-----------------------------+
| 输入验证                          |
| - 有效的购物车商品                 |
| - 有效的收货地址                   |
| - 商品仍然可用                     |
+----+-----------------------------+
     |
     v
+----+-----------------------------+
| 仓库选择                          |
| - 确定履约位置                     |
| - 检查库存可用性                   |
| - 如需要则拆分发货                 |
+----+-----------------------------+
     |
     v
+----+-----------------------------+
| 运费计算                          |
| - 承运商 API（UPS/FedEx/USPS）    |
| - 重量 + 尺寸 + 距离              |
| - 多种选项：标准、快递、隔夜送达    |
+----+-----------------------------+
     |
     v
+----+-----------------------------+
| 税费计算                          |
| - 管辖区域检测                     |
|   （国家、州、县、城市）            |
| - 商品税务类别                     |
| - 集成：TaxJar / Avalara         |
| - 缓存结果 1 小时                  |
+----+-----------------------------+
     |
     v
+----+-----------------------------+
| 折扣 / 优惠券应用                  |
| - 验证优惠券代码                   |
| - 应用百分比或固定金额折扣          |
| - 检查最低订单金额                 |
| - 检查使用次数限制                 |
+----+-----------------------------+
     |
     v
+----+-----------------------------+
| 最终价格组装                       |
| subtotal = sum(qty * unit_price)  |
| discount = coupon_discount        |
| shipping = selected_rate          |
| tax = calculated_tax              |
| total = subtotal - discount       |
|         + shipping + tax          |
+----------------------------------+
```

### 5.13 退货与退款

```html preview title="13 退货与退款"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>13 退货与退款</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>13 退货与退款</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 556" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-5-5-title 26-ecommerce-inventory-5-5-desc">
        <title id="26-ecommerce-inventory-5-5-title">13 退货与退款</title>
        <desc id="26-ecommerce-inventory-5-5-desc">5.13 退货与退款：Sequence图，展示 Customer, Order Service, Inventory Service, Payment Service 之间的关系与流转。</desc>
        <defs>
          <pattern id="26-ecommerce-inventory-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-5-5-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="158" y1="92" x2="158" y2="480" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="354" y1="92" x2="354" y2="480" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="556" y1="92" x2="556" y2="480" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="758" y1="92" x2="758" y2="480" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Customer to Order Service">
          <line class="dd-line-link" x1="158" y1="136" x2="354" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-5-5-arrow-link)"/>
          <rect class="dd-mask" x="194" y="117" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="256" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /ORDERS/{ID}/R…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Order Service to Order Service">
          <path class="dd-line-muted" d="M 354 184 H 390 V 208 H 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-5-5-arrow)"/>
          <rect class="dd-mask" x="398" y="190" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="460" y="199" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VALIDATE RETURN WIN…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Order Service to Customer">
          <line class="dd-line-muted" x1="354" y1="240" x2="158" y2="240" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-5-5-arrow)"/>
          <rect class="dd-mask" x="198" y="221" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="256" y="230" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETURNID + PREPAID…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Order Service to Inventory Service">
          <line class="dd-line-muted" x1="354" y1="288" x2="556" y2="288" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-5-5-arrow)"/>
          <rect class="dd-mask" x="393" y="269" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTOCKINVENTORY (I…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Order Service to Payment Service">
          <line class="dd-line-muted" x1="354" y1="336" x2="758" y2="336" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-5-5-arrow)"/>
          <rect class="dd-mask" x="413" y="317" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="326" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PROCESSREFUND</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Payment Service to Order Service">
          <line class="dd-line-muted" x1="758" y1="384" x2="354" y2="384" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-5-5-arrow)"/>
          <rect class="dd-mask" x="405" y="365" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="374" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REFUNDID, AMOUNT</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Order Service to Customer">
          <line class="dd-line-accent" x1="354" y1="432" x2="158" y2="432" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-5-5-arrow-accent)"/>
          <rect class="dd-mask" x="194" y="413" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="256" y="422" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REFUND CONFIRMED (3…</text>
        </g>
        <rect class="dd-mask" x="88" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="88" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="96" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="114" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="158" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer</text>
        <rect class="dd-mask" x="284" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="284" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="292" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="308" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="354" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
        <rect class="dd-mask" x="480" y="32" width="152" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="32" width="152" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="488" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="502" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="556" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inventory Service</text>
        <rect class="dd-mask" x="688" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="688" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="696" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="710" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="758" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
        <line class="dd-rule" x1="40" y1="504" x2="920" y2="504" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="520" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="536" x2="68" y2="536" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-5-5-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="539" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="536" x2="212" y2="536" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#26-ecommerce-inventory-5-5-arrow)"/>
        <text class="dd-txt-muted" x="220" y="539" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="536" x2="352" y2="536" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-5-5-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="539" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

库存重新入库决策：

```
+---------------------------+
| 商品退回                   |
+---------------------------+
         |
         v
+--------+--------+
| 检查商品         |
+--------+--------+
         |
  +------+------+
  |             |
  v             v
良好           损坏/
状态           缺陷
  |             |
  v             v
重新入库      核销
available_  （不添加
qty += N    回库存）
             |
             v
         向卖家或
         保险公司
         提出索赔
```

### 5.14 读取可扩展性：商品目录的 CQRS

```
写入路径（需要强一致性）：
+----------+    +---------------+    +------------------+
| Seller   +--->| Product API   +--->| PostgreSQL       |
| Portal   |    | (write model) |    | (source of truth)|
+----------+    +------+--------+    +------------------+
                       |
                       | CDC (Change Data Capture)
                       | via Debezium / Kafka Connect
                       v
                +------+--------+
                | Kafka Topic   |
                | product.events|
                +------+--------+
                       |
          +------------+---------------+
          |            |               |
          v            v               v
   +------+--+  +------+---+  +-------+--+
   |Elastic-  |  | Redis    |  | CDN      |
   |search    |  | Cache    |  | Edge     |
   |(search   |  |(hot prods|  | Cache    |
   | index)   |  | details) |  |(category |
   +----------+  +----------+  | pages)   |
                               +----------+
读取路径（可接受最终一致性）：
+----------+    +---------------+
| Customer +--->| Product API   +---> 从 Elasticsearch / Redis / CDN 读取
|          |    | (read model)  |     （最多延迟 30 秒）
+----------+    +---------------+
```

---

## 6. 扩展策略

### 数据库分片

```
订单数据库按 user_id 分片：
  Shard 0: user_id hash % 4 == 0
  Shard 1: user_id hash % 4 == 1
  Shard 2: user_id hash % 4 == 2
  Shard 3: user_id hash % 4 == 3

  优势：用户可以从单个分片查询所有订单
  权衡：跨用户订单分析需要 scatter-gather

库存数据库按 seller_id 分片：
  优势：卖家的全部库存在同一分片上
  权衡：热门卖家造成分片热点（添加只读副本）

商品数据库按 category_id 分片：
  优势：分类浏览只命中一个分片
  权衡：商品搜索仍需 scatter-gather（使用 Elasticsearch）
```

### 缓存层

```
+------------------+------------------+------------------+
| 层               | 技术             | TTL / 策略       |
+------------------+------------------+------------------+
| CDN Edge Cache   | CloudFront/Fastly| 5 分钟（目录）   |
| Product Cache    | Redis Cluster    | 1 小时（热门）   |
| Inventory Cache  | Redis Cluster    | 5 秒（准确性）   |
| Cart Cache       | Redis Cluster    | 30 天（会话）    |
| Session Cache    | Redis Cluster    | 24 小时          |
| Tax/Shipping     | Redis            | 1 小时           |
| Search Results   | Elasticsearch    | 30 秒            |
+------------------+------------------+------------------+

缓存失效：
- 商品更新 -> 失效 product:{id} + 搜索索引更新
- 库存变化 -> 立即更新 inventory:{skuId}:{warehouseId}
- 价格变化 -> 失效 product:{id}，通知活跃购物车
```

### 只读副本

```
Primary DB（写入）
    |
    +---> Replica 1（订单查询、分析）
    |
    +---> Replica 2（商品目录读取）
    |
    +---> Replica 3（报表 / BI）

复制延迟目标：< 100ms
使用连接池：PgBouncer
```

### 微服务扩展

```
服务              扩展策略                    实例数（正常/峰值）
---------------------------------------------------------------------
Product Service  水平扩展（无状态）            5 / 50
Cart Service     水平扩展（无状态）            3 / 20
Order Service    水平扩展（幂等）              5 / 30
Inventory Svc    水平扩展 + 分片数据库         5 / 20
Payment Svc      水平扩展（幂等）              3 / 10
Notification Svc 水平扩展 + 基于队列           3 / 15
Search Service   Elasticsearch 集群          3 节点 / 10 节点
```

---

## 7. 峰值流量处理

### Black Friday / Cyber Monday 准备

```
活动前（提前 1 周）：
1. 容量规划：10 倍正常流量
2. 预热缓存，加载热门商品数据
3. 预生成静态商品页面，推送到 CDN
4. 负载测试到预计峰值的 150%
5. 对所有外部服务启用断路器
6. 增加数据库连接池限制
7. 预扩展 Kubernetes pods（避免峰值期间冷启动）

活动期间：
+---------+    +-----------+    +------------+    +----------+
| Millions|    | CDN       |    | Rate       |    | Service  |
| of      +--->| (90% hit  +--->| Limiter    +--->| Mesh     |
| Users   |    | rate)     |    | (10% pass) |    | (k8s)    |
+---------+    +-----------+    +------------+    +----------+

流量分布：
  90% 由 CDN 服务（商品页面、图片）
  8% 由应用缓存服务（Redis）
  2% 命中数据库

用于降级的功能开关：
  - 禁用商品推荐（减少数据库负载）
  - 显示缓存的库存数量（非实时）
  - 所有订单排队（异步处理）
  - 禁用非关键 API（愿望清单、评价）
```

### Flash Sale 流程（目标 10K 订单/秒）

```
     Start of Flash Sale
          |
          v
+---------+----------+
| Pre-loaded Redis   |
| inventory counter  |
| SET flash:sku:123  |
| 10000              |
+---------+----------+
          |
    +-----------+ rate limit  +--------+
    | API GW    +------------>| Queue  |  <- Kafka FIFO
    | 50K/sec   |             | (FIFO) |
    | max       |             +---+----+
    +-----------+                 |
                                  | consume at 10K/sec
                                  v
                         +--------+--------+
                         | Flash Sale      |
                         | Workers (N pod) |
                         |                 |
                         | 1. DECRBY Redis |
                         | 2. If success:  |
                         |    create order |
                         | 3. If 0:        |
                         |    sold out     |
                         +--------+--------+
                                  |
                         +--------v--------+
                         | Async Order     |
                         | Processing      |
                         | (Saga)          |
                         +-----------------+
```

基于队列的排单确保先到先服务的公平性，并将流量峰值与数据库写入解耦。

---

## 8. 权衡分析

| 决策            | 选择方案                            | 替代方案           | 权衡                                                |
| --------------- | ----------------------------------- | ------------------ | --------------------------------------------------- |
| 库存一致性      | 强一致性（optimistic lock + Redis） | 最终一致性         | 防止超卖但增加重试复杂度                            |
| 事务模式        | Saga（orchestration）               | 2PC / 单数据库事务 | 容错但最终一致性，补偿逻辑复杂                      |
| 购物车存储      | Redis + PostgreSQL                  | 仅数据库           | 读取更快，存在 Redis 数据丢失风险（通过持久化缓解） |
| 库存读取        | Redis 缓存（5 秒延迟）              | 始终从数据库读取   | 更快但可能显示过期库存；可接受的用户体验权衡        |
| 订单分片        | 按 user_id                          | 按订单日期         | 用户查询高效；日期范围查询需要 scatter-gather       |
| Flash Sale 库存 | Redis pre-deduction                 | 数据库加队列       | 更高吞吐量但 Redis-DB 同步复杂                      |
| 商品读取        | CQRS + Elasticsearch                | 单数据库           | 读取近线性扩展但写入最终一致                        |
| 重复订单        | 数据库中的 idempotency key          | 请求去重缓存       | 持久保证但增加数据库约束                            |
| 结账价格        | 加入购物车时快照                    | 实时价格           | 可预测的用户体验；卖家失去动态定价控制              |

---

## 9. 常见面试追问

### 问：当热门商品补货时，如何处理"惊群效应"？

```
当库存从 0 -> N（补货）时：
  问题：数千名关注者同时收到通知，涌入系统

解决方案：
  1. 分批通知：在 10 分钟内分批发送邮件
  2. 虚拟队列：前 N 个"到货提醒"用户获得购买令牌
  3. 限流：该 SKU 最多 100 用户/秒可以开始结账
  4. 随机抖动：为每个用户的通知延迟 random(0, 300) 秒
```

### 问：如何处理支付服务宕机？

```
Order Service              Payment Service
     |                           |
     |--- charge request ------->|
     |                    [DOWN] |
     |<-- timeout (5 sec) -------|
     |
     | 指数退避重试：
     |   - 第 1 次：5 秒
     |   - 第 2 次：10 秒
     |   - 第 3 次：20 秒
     |
     | 如果所有重试都失败：
     |   - 订单保持 PAYMENT_PENDING 状态
     |   - 后台任务在 24 小时内持续重试
     |   - 通知客户重新尝试支付
     |   - 在重试窗口内维持库存预留
     |
     | 50% 失败率后断路器打开：
     |   - 快速失败：拒绝新的支付请求
     |   - 向客户显示维护信息
     |   - 告警值班工程师
```

### 问：如何确保订单事件的 exactly-once 投递？

```
生产者（Order Service）：
  - 使用 Kafka 事务：producer.initTransactions()
  - 在同一事务中写入 Kafka + 标记本地数据库为 "event_sent"

消费者（Inventory Service）：
  - 在自己的数据库中跟踪已消费的 Kafka offset
  - 使用幂等处理：检查事件是否已处理
  - 仅在处理完成后才提交 offset

At-least-once + 幂等消费者 = 有效的 exactly-once 语义
```

### 问：如果 Saga orchestrator 在 saga 执行过程中崩溃怎么办？

```
恢复：
  1. 每个步骤前将 Saga 状态持久化到数据库
  2. Orchestrator 重启时：加载所有未完成的 saga
  3. 从最后已知的成功步骤恢复每个 saga
  4. 每个 saga 步骤都是幂等的（可以安全地重新执行）

+-------------------+
| Saga Recovery Job |
| (runs on startup) |
+-------------------+
         |
         | SELECT * FROM order_sagas
         |   WHERE state NOT IN ('COMPLETED', 'FAILED')
         |     AND updated_at < now() - interval '5 min'
         v
+--------+---------+
| Resume saga from |
| last state       |
+------------------+
```

### 问：如何在商品页面上实现实时库存更新？

```
选项：
  1. 短轮询（每 30 秒）：简单但服务器负载高
  2. Server-Sent Events (SSE)：服务器推送更新，单向，比 WebSocket 简单
  3. WebSocket：双向，对库存更新来说过于复杂
  4. 长轮询：客户端保持连接打开，服务器在变化时响应

推荐：SSE 用于实时库存
  客户端：
    const es = new EventSource('/v1/products/123/inventory/stream')
    es.onmessage = (e) => updateStockDisplay(JSON.parse(e.data))

  服务端：
    Redis pub/sub 频道：inventory:updates:{skuId}
    SSE 处理器订阅并转发到客户端
    当库存变化 > 5% 或跨越阈值时推送更新
```

### 问：如何处理活跃结账会话期间的价格变化？

```
T=0: 顾客看到 $29.99，开始结账，创建预留
T=5: 卖家将价格改为 $34.99
T=8: 顾客确认订单

策略选项：
  A) 遵守原始价格（对顾客友好）
     - 按 $29.99 收费（结账开始时的价格）
     - 预留包含锁定价格

  B) 使用当前价格（对卖家友好）
     - 最终确认前警告顾客价格已变化
     - 要求顾客重新确认

  C) 使用两者中的较低价格（市场中立）
     - 最佳用户体验：顾客始终获得有利价格

方案 A 的实现：
  - inventory_reservations.price_locked = 29.99
  - 订单创建使用 reservation.price_locked
  - 不受后续价格变化影响
```

### 问：如何扩展搜索功能？

```
+------------------+    +-----------------+    +------------------+
| Write: Product   +--->| Kafka CDC       +--->| Elasticsearch    |
| Service (Pg)     |    | (Debezium)      |    | Index            |
+------------------+    +-----------------+    +------------------+
                                                       |
                                               +-------v--------+
                                               | Read: Search   |
                                               | Service        |
                                               | - Full text    |
                                               | - Faceted      |
                                               | - Typo tolerant|
                                               | - Personalized |
                                               +----------------+

Elasticsearch 索引设置：
  - 分片：5 个主分片（每 2000 万商品一个）
  - 副本：2 个（读取可命中任意副本）
  - 分析器：商品名称自定义分词器
  - 同义词："cell phone" = "mobile phone" = "smartphone"

个性化层（在 ES 之上）：
  - 用户购买历史 -> 提升偏好品牌/类别
  - A/B 测试排序算法
  - 在 Redis 中缓存热门查询结果（TTL：5 分钟）
```

### 问：如何处理多币种库存？

```
库存数量与币种无关（单位，不是金额）。
价格按币种存储在单独的表中：

CREATE TABLE sku_prices (
    sku_id     UUID NOT NULL,
    currency   CHAR(3) NOT NULL,
    amount     DECIMAL(12, 4) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (sku_id, currency)
);

汇率缓存在 Redis 中，每 15 分钟从外汇 API 更新。
显示价格 = sku_prices[currency] 或 base_price * exchange_rate。
订单记录存储币种和该币种的金额。
退款以原始收费的相同币种发放。
```

### 问：设计订单更新通知系统

```
+-------------------+    +-------------------+    +-------------------+
| Order Service     +--->| Notification      +--->| Channel Router    |
| publishes events  |    | Service           |    |                   |
+-------------------+    +-------------------+    +--+--+--+----------+
                                                     |  |  |
                                              +------+  |  +------+
                                              |         |         |
                                              v         v         v
                                          +------+ +-------+ +-------+
                                          | Email| |  SMS  | | Push  |
                                          | (SES)| |(Twilio)| | Notif|
                                          +------+ +-------+ +-------+

用户偏好存储在 notification_preferences 表中。
通知去重：跟踪 event_id，不重复发送。
失败投递使用指数退避重试。
模板系统：按语言/地区本地化模板。
```

---

## 总结：关键设计决策

```
+-------------------------------+------------------------------------------+
| 挑战                          | 解决方案                                  |
+-------------------------------+------------------------------------------+
| 超卖防护                      | Redis 原子递减 + optimistic lock          |
| 结账原子性                    | Saga pattern 及补偿机制                   |
| Flash Sale 吞吐量            | Pre-deduction + 虚拟队列                  |
| 购物车持久性                  | Redis（快速）+ PostgreSQL（持久）         |
| 重复订单                      | 数据库中的 idempotency key 约束           |
| 价格一致性                    | 加入购物车时快照                          |
| 库存读取                      | Redis 缓存，5 秒 TTL                     |
| 商品搜索                      | Elasticsearch 配合 PostgreSQL CDC         |
| 多仓库路由                    | 评分算法：距离 + 成本                     |
| 订单状态管理                  | 显式状态机 + 历史记录表                   |
| 遗弃购物车恢复                | 后台任务 + 邮件通知                       |
| 退货/退款流程                 | Saga 带库存重新入库步骤                   |
| 峰值流量                      | CDN + 限流 + 队列 + 预扩展               |
+-------------------------------+------------------------------------------+
```
