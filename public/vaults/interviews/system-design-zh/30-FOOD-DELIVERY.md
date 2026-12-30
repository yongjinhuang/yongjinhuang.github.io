# 设计外卖配送系统 (DoorDash / Uber Eats / Deliveroo)

---

## 1. 需求澄清

### 功能需求

| 类别              | 需求                                                                                           |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| **顾客**          | 按位置/菜系浏览餐厅、查看菜单、下单、实时订单追踪、支付、订单历史、对餐厅和骑手评分            |
| **餐厅**          | 接收和管理订单、更新菜品和可用状态、设置营业时间、管理备餐时间、标记订单已备好可取             |
| **骑手**          | 上线/下线、接收配送请求、接受/拒绝、导航至餐厅和顾客、标记订单已取货和已送达、查看收入         |
| **订单管理**      | 完整订单生命周期：已下单 → 已接单 → 备餐中 → 已备好 → 已取货 → 配送中 → 已送达，支持取消和退款 |
| **Dispatch**      | 将可用骑手匹配到订单，考虑距离、负载均衡、订单 batching 以提高效率                             |
| **ETA**           | 实时 ETA（备餐时间 + 骑手行驶时间），每次状态转换时更新                                        |
| **支付**          | 顾客支付扣款、平台暂扣、餐厅结算、骑手结算（扣除佣金）                                         |
| **促销**          | 优惠码、免运费门槛、买一送一 (BOGO)、首单优惠                                                  |
| **Surge Pricing** | 基于每个地理区域供需失衡的动态配送费                                                           |

### 非功能需求

| 需求               | 目标                                        |
| ------------------ | ------------------------------------------- |
| 下单延迟           | < 500ms (p99)                               |
| ETA 准确度         | 90% 的情况下与实际送达时间相差不超过 5 分钟 |
| 骑手位置新鲜度     | < 3 秒延迟                                  |
| 可用性             | 99.99%（每年停机 < 53 分钟）                |
| 订单持久性         | 零丢单（at-least-once，幂等处理）           |
| 订单追踪更新延迟   | 端到端 < 2 秒到达顾客                       |
| 骑手 dispatch 延迟 | < 30 秒分配骑手                             |
| 一致性             | 订单状态转换强一致性；分析数据最终一致性    |

### 规模估算

```
每日订单量：              10,000,000 单/天
活跃餐厅数：              200,000 家餐厅
活跃骑手数：              500,000 名骑手（峰值在线）
并发用户数：              1,000,000（峰值）
峰值订单量：              50,000 单/小时 ~ 14 单/秒
订单接受峰值：            ~1,000 次订单状态转换/秒
骑手位置更新：            500,000 名骑手 * 1 次更新/4 秒 = 125,000 次更新/秒
```

### 粗略计算

**订单写入吞吐量：**

```
10M 单/天 / 86,400 秒 = ~116 单/秒（基线）
峰值系数：4x = ~464 单/秒
每个订单：~5 次状态转换 = 峰值 ~2,320 次写入/秒
```

**骑手位置更新：**

```
500K 活跃骑手 * 每 3-4 秒 1 次更新 = ~140K 次写入/秒
每条位置记录：lat(8) + lng(8) + timestamp(8) + driverId(16) = ~40 字节
存储速率：140K * 40 字节 = ~5.6 MB/秒
1 小时数据量：~20 GB（保存在缓存中，不全部持久化）
```

**存储估算：**

```
订单记录：            ~2 KB（含商品）
10M 单/天：           10M * 2KB = 20 GB/天
1 年：                ~7 TB（热存储 90 天 = 1.8 TB）
菜单数据：            200K 餐厅 * 50 项 * 500 字节 = ~5 GB
骑手位置：            仅存储最新位置：500K * 100 字节 = 50 MB
```

**带宽：**

```
订单追踪 WebSocket：  1M 连接 * 200 字节/更新 * 0.3 次更新/秒 = ~60 MB/秒
地图瓦片请求：        1M 用户 * 10 KB/分钟 = ~167 MB/秒（经 CDN）
```

---

## 2. API 设计

### 顾客端 API

```
GET    /v1/restaurants?lat=&lng=&radius=&cuisine=&page=&limit=
       Response: { restaurants: [{ id, name, rating, deliveryEtaMin, deliveryFee, isOpen }] }

GET    /v1/restaurants/{restaurantId}
       Response: { id, name, address, hours, categories, estimatedPrepTime }

GET    /v1/restaurants/{restaurantId}/menu
       Response: { categories: [{ name, items: [{ id, name, price, description, available }] }] }

POST   /v1/orders
       Body: { restaurantId, items: [{ itemId, quantity, customizations }], deliveryAddress, paymentMethodId, promoCode? }
       Response: { orderId, status, estimatedDelivery, totalAmount, breakdown }

GET    /v1/orders/{orderId}
       Response: { orderId, status, items, driver?, eta, trackingToken }

GET    /v1/orders/{orderId}/tracking
       Response: { driverLocation: { lat, lng }, status, eta, lastUpdated }
       (also available via WebSocket: wss://api/v1/orders/{orderId}/track?token=)

POST   /v1/orders/{orderId}/cancel
       Body: { reason }
       Response: { success, refundAmount, refundEta }

POST   /v1/orders/{orderId}/rate
       Body: { restaurantRating, driverRating, comment }
```

### 骑手 API

```
POST   /v1/drivers/location
       Body: { lat, lng, heading, speed }
       Response: { received: true }

PUT    /v1/drivers/status
       Body: { status: "online" | "offline" | "busy" }

GET    /v1/drivers/deliveries/current
       Response: { delivery?, nextPickup?, batched: [] }

POST   /v1/drivers/deliveries/{deliveryId}/accept
POST   /v1/drivers/deliveries/{deliveryId}/reject
       Body: { reason }

POST   /v1/drivers/deliveries/{deliveryId}/picked-up
       Body: { timestamp, proofPhoto? }

POST   /v1/drivers/deliveries/{deliveryId}/delivered
       Body: { timestamp, proofPhoto, signatureUrl? }

GET    /v1/drivers/earnings?period=week
       Response: { totalEarnings, deliveries, tips, bonuses, breakdown: [] }
```

### 餐厅 API

```
GET    /v1/restaurant/orders?status=&limit=
       Response: { orders: [{ orderId, items, placedAt, estimatedPickup }] }

POST   /v1/restaurant/orders/{orderId}/accept
       Body: { estimatedPrepMinutes }

POST   /v1/restaurant/orders/{orderId}/ready
       Body: { timestamp }

POST   /v1/restaurant/orders/{orderId}/reject
       Body: { reason }

PUT    /v1/restaurant/menu/items/{itemId}
       Body: { available, price, description }

PUT    /v1/restaurant/status
       Body: { isOpen, acceptingOrders, maxConcurrentOrders }

GET    /v1/restaurant/analytics?period=day
       Response: { ordersCompleted, revenue, avgPrepTime, cancelRate }
```

### 促销 API

```
POST   /v1/promotions/validate
       Body: { promoCode, restaurantId, cartValue, userId }
       Response: { valid, discountType, discountValue, minOrderValue, message }

GET    /v1/promotions/available?lat=&lng=&restaurantId=
       Response: { promotions: [{ code, description, discountType, validUntil }] }
```

---

## 3. 数据模型

### 订单表 (PostgreSQL)

```sql
CREATE TABLE orders (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id     UUID        NOT NULL REFERENCES users(id),
    restaurant_id   UUID        NOT NULL REFERENCES restaurants(id),
    driver_id       UUID        REFERENCES drivers(id),
    status          VARCHAR(30) NOT NULL DEFAULT 'placed',
    -- placed, accepted, preparing, ready, picked_up, en_route, delivered, cancelled
    delivery_address JSONB      NOT NULL,  -- { street, city, lat, lng, unit }
    subtotal        BIGINT      NOT NULL,  -- in cents
    delivery_fee    BIGINT      NOT NULL,
    tax             BIGINT      NOT NULL,
    tip             BIGINT      NOT NULL DEFAULT 0,
    discount        BIGINT      NOT NULL DEFAULT 0,
    total           BIGINT      NOT NULL,
    promo_code      VARCHAR(50),
    payment_intent_id VARCHAR(100),
    placed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    accepted_at     TIMESTAMPTZ,
    ready_at        TIMESTAMPTZ,
    picked_up_at    TIMESTAMPTZ,
    delivered_at    TIMESTAMPTZ,
    cancelled_at    TIMESTAMPTZ,
    cancel_reason   TEXT,
    estimated_prep_minutes INT,
    estimated_delivery_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_restaurant_id ON orders(restaurant_id);
CREATE INDEX idx_orders_driver_id ON orders(driver_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_placed_at ON orders(placed_at);
```

### 订单商品表

```sql
CREATE TABLE order_items (
    id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID    NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id    UUID    NOT NULL REFERENCES menu_items(id),
    name            VARCHAR(200) NOT NULL,  -- 下单时的快照
    price           BIGINT  NOT NULL,       -- 快照，单位为分
    quantity        INT     NOT NULL CHECK (quantity > 0),
    customizations  JSONB,                  -- [{ option, choice, priceDelta }]
    subtotal        BIGINT  NOT NULL
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
```

### 餐厅表

```sql
CREATE TABLE restaurants (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    address         JSONB       NOT NULL,
    location        GEOGRAPHY(POINT, 4326) NOT NULL,  -- PostGIS
    cuisine_types   TEXT[]      NOT NULL DEFAULT '{}',
    rating          NUMERIC(3,2),
    review_count    INT         NOT NULL DEFAULT 0,
    is_active       BOOLEAN     NOT NULL DEFAULT true,
    is_open         BOOLEAN     NOT NULL DEFAULT false,
    accepting_orders BOOLEAN    NOT NULL DEFAULT false,
    max_concurrent_orders INT   NOT NULL DEFAULT 20,
    avg_prep_minutes INT        NOT NULL DEFAULT 20,
    commission_rate NUMERIC(5,4) NOT NULL DEFAULT 0.30,  -- 30%
    operating_hours JSONB,
    -- { mon: [{open:"09:00", close:"22:00"}], tue: [...], ... }
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_restaurants_location ON restaurants USING GIST(location);
CREATE INDEX idx_restaurants_cuisine ON restaurants USING GIN(cuisine_types);
CREATE INDEX idx_restaurants_is_open ON restaurants(is_open, is_active);
```

### 菜品表

```sql
CREATE TABLE menu_items (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID        NOT NULL REFERENCES restaurants(id),
    category_id     UUID        REFERENCES menu_categories(id),
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    price           BIGINT      NOT NULL,  -- 单位为分
    image_url       TEXT,
    is_available    BOOLEAN     NOT NULL DEFAULT true,
    dietary_tags    TEXT[]      DEFAULT '{}',  -- vegan, gluten-free 等
    customization_groups JSONB, -- 选项组及选项
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menu_items_restaurant_id ON menu_items(restaurant_id);
CREATE INDEX idx_menu_items_available ON menu_items(restaurant_id, is_available);
```

### 骑手表

```sql
CREATE TABLE drivers (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID        NOT NULL UNIQUE REFERENCES users(id),
    vehicle_type    VARCHAR(30) NOT NULL,  -- bike, car, scooter
    license_plate   VARCHAR(20),
    status          VARCHAR(20) NOT NULL DEFAULT 'offline',
    -- offline, online, assigned, picking_up, delivering
    rating          NUMERIC(3,2) NOT NULL DEFAULT 5.0,
    rating_count    INT          NOT NULL DEFAULT 0,
    acceptance_rate NUMERIC(5,4),
    completion_rate NUMERIC(5,4),
    total_deliveries INT         NOT NULL DEFAULT 0,
    is_verified     BOOLEAN      NOT NULL DEFAULT false,
    background_check_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
```

### 骑手位置表（Redis 热数据，定期刷入）

```sql
-- 仅用于审计/回放；实时数据保存在 Redis 中
CREATE TABLE driver_location_history (
    driver_id   UUID        NOT NULL,
    lat         DOUBLE PRECISION NOT NULL,
    lng         DOUBLE PRECISION NOT NULL,
    heading     SMALLINT,
    speed       NUMERIC(6,2),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (recorded_at);
-- 按天分区，保留 30 天

CREATE INDEX idx_dlh_driver_time ON driver_location_history(driver_id, recorded_at DESC);
```

### 配送表

```sql
CREATE TABLE deliveries (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID        NOT NULL UNIQUE REFERENCES orders(id),
    driver_id       UUID        REFERENCES drivers(id),
    batch_id        UUID        REFERENCES delivery_batches(id),
    status          VARCHAR(30) NOT NULL DEFAULT 'pending',
    -- pending, assigned, en_route_pickup, at_restaurant, picked_up, en_route_dropoff, delivered
    restaurant_location JSONB   NOT NULL,
    dropoff_location JSONB      NOT NULL,
    distance_km     NUMERIC(8,3),
    assigned_at     TIMESTAMPTZ,
    picked_up_at    TIMESTAMPTZ,
    delivered_at    TIMESTAMPTZ,
    driver_payout   BIGINT,     -- 单位为分
    proof_url       TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 支付表

```sql
CREATE TABLE payments (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID        NOT NULL REFERENCES orders(id),
    customer_id     UUID        NOT NULL REFERENCES users(id),
    amount          BIGINT      NOT NULL,  -- 单位为分
    currency        CHAR(3)     NOT NULL DEFAULT 'USD',
    status          VARCHAR(30) NOT NULL DEFAULT 'pending',
    -- pending, authorized, captured, refunded, failed
    payment_method  VARCHAR(30) NOT NULL,  -- card, wallet 等
    processor_id    VARCHAR(100),          -- Stripe payment intent ID
    captured_at     TIMESTAMPTZ,
    refunded_at     TIMESTAMPTZ,
    refund_amount   BIGINT      DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payouts (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_type  VARCHAR(20) NOT NULL,  -- restaurant, driver
    recipient_id    UUID        NOT NULL,
    order_id        UUID        NOT NULL REFERENCES orders(id),
    amount          BIGINT      NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',
    -- pending, processing, paid, failed
    payout_method   VARCHAR(30),
    processor_ref   VARCHAR(100),
    scheduled_for   TIMESTAMPTZ,
    paid_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 评分表

```sql
CREATE TABLE ratings (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID        NOT NULL REFERENCES orders(id),
    rater_id        UUID        NOT NULL REFERENCES users(id),
    rater_type      VARCHAR(20) NOT NULL,  -- customer, driver
    target_id       UUID        NOT NULL,
    target_type     VARCHAR(20) NOT NULL,  -- restaurant, driver, customer
    rating          SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment         TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (order_id, rater_type, target_type)
);
```

### 促销表

```sql
CREATE TABLE promotions (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(50) UNIQUE,
    type            VARCHAR(30) NOT NULL,  -- percent_off, flat_off, free_delivery, bogo
    discount_value  BIGINT,     -- 分或基点
    min_order_value BIGINT      NOT NULL DEFAULT 0,
    max_discount    BIGINT,
    restaurant_id   UUID        REFERENCES restaurants(id),  -- NULL = 全平台
    is_first_order  BOOLEAN     NOT NULL DEFAULT false,
    max_uses        INT,
    used_count      INT         NOT NULL DEFAULT 0,
    valid_from      TIMESTAMPTZ NOT NULL,
    valid_until     TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
      max-width: 1472px;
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
    svg { display: block; width: 100%; min-width: 1472px; }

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
      <svg viewBox="0 0 1472 1452" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-0-0-title 30-food-delivery-0-0-desc">
        <title id="30-food-delivery-0-0-title">高层架构</title>
        <desc id="30-food-delivery-0-0-desc">4. 高层架构：Architecture图，展示 Customer App (iOS/Android/Web), Driver App (iOS/Android), Restaurant KDS (Tablet/POS), API Gateway / Load Balancer (Rate Limiting, Auth, SSL Termination, Routing) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="30-food-delivery-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="30-food-delivery-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="30-food-delivery-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="30-food-delivery-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="30-food-delivery-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#30-food-delivery-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="832" y="48" width="548" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="844" y="52" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="908" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">MSG BUS &amp; DATA STORES</text>
        <path class="dd-line-accent" d="M 168,152 V 188 Q 168,196 176,196 H 665 Q 673,196 673,204 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#30-food-delivery-0-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 406,148 V 204 Q 406,212 414,212 H 667 a 6,6 0 0,1 12,0 H 720 Q 728,212 728,220 V 296" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 680,148 V 220 Q 680,228 688,228 H 722 a 6,6 0 0,1 12,0 H 775 Q 783,228 783,236 V 296" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 677,380 V 408 Q 677,416 669,416 H 496 Q 488,416 488,424 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 732,380 V 425 Q 732,432 725,432 H 725 Q 718,432 718,439 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 787,380 V 440 Q 787,448 795,448 H 948 Q 956,448 956,456 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 722,580 V 608 Q 722,616 714,616 H 632 Q 624,616 624,624 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 492,580 V 624 Q 492,632 500,632 H 618 a 6,6 0 0,1 12,0 H 1392 Q 1400,632 1400,640 V 808 Q 1400,816 1392,816 H 635 Q 627,816 627,824 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 620,780 V 824 Q 620,832 612,832 H 589 Q 581,832 581,840 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 585,980 V 1012 Q 585,1020 593,1020 H 626 Q 634,1020 634,1028 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 631,980 V 1028 Q 631,1036 639,1036 H 844 Q 852,1036 852,1044 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 821,1168 V 1196 Q 821,1204 813,1204 H 512 Q 504,1204 504,1212 V 1304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 856,1168 V 1212 Q 856,1220 848,1220 H 746 Q 738,1220 738,1228 V 1304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 891,1168 V 1228 Q 891,1236 899,1236 H 944 Q 952,1236 952,1244 V 1304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 960,580 V 640 Q 960,648 952,648 H 848 Q 840,648 840,656 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 844,780 V 841 Q 844,848 837,848 H 837 Q 830,848 830,855 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 168,152 V 188 Q 168,196 176,196 H 665 Q 673,196 673,204 V 296"/>
        <rect class="dd-mask" x="384" y="177" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="420" y="186" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS + WSS</text>
        <rect class="dd-mask" x="531" y="193" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="567" y="202" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS + WSS</text>
        <rect class="dd-mask" x="696" y="209" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="732" y="218" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS + WSS</text>
        <rect class="dd-mask" x="589" y="868" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="639" y="877" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PULLS DRIVER LO…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Customer App (iOS/Android/Web), Driver App (iOS/Android), Restaurant KD">
          <rect class="dd-mask" x="88" y="84" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="88" y="84" width="160" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="96" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="112" y="99" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="168" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer App</text>
          <text class="dd-txt-ink" x="168" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(iOS/Android/Web)</text>
          <rect class="dd-mask" x="300" y="84" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="84" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="324" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="406" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver App (iOS/Android)</text>
          <rect class="dd-mask" x="564" y="84" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="564" y="84" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="572" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="586" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="680" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restaurant KDS (Tablet/POS)</text>
          <rect class="dd-mask" x="848" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="848" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="856" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="874" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="964" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka</text>
          <text class="dd-txt-muted" x="964" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">order.events | driver.location |</text>
          <text class="dd-txt-muted" x="964" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">payment.events | notification.events</text>
          <rect class="dd-mask" x="1132" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1132" y="84" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1140" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1158" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1248" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL (Orders,</text>
          <text class="dd-txt-ink" x="1248" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payments, Ratings) | Redis…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway / Load Balancer">
          <rect class="dd-mask" x="612" y="296" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="612" y="296" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="620" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="636" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="728" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway / Load Balancer</text>
          <text class="dd-txt-muted" x="728" y="353" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Rate Limiting, Auth, SSL</text>
          <text class="dd-txt-muted" x="728" y="366" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Termination, Routing)</text>
          <text class="dd-wm-accent" x="836" y="374" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Order Service, Driver Location Service, Restaurant Service">
          <rect class="dd-mask" x="412" y="516" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="516" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="434" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <rect class="dd-mask" x="616" y="516" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="516" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="718" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver Location Service</text>
          <rect class="dd-mask" x="872" y="516" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="872" y="516" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="880" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="894" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="956" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restaurant Service</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Redis Geo (H3 Grid), Menu Service">
          <rect class="dd-mask" x="536" y="716" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="536" y="716" width="176" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="544" y="722" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="562" y="731" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="624" y="759" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Geo (H3 Grid)</text>
          <rect class="dd-mask" x="764" y="716" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="764" y="716" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="772" y="722" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="786" y="731" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="840" y="759" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Menu Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Dispatch Service, Search / Browse Service (Elasticsearch)">
          <rect class="dd-mask" x="524" y="916" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="524" y="916" width="152" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="532" y="922" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="546" y="931" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="600" y="959" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dispatch Service</text>
          <rect class="dd-mask" x="728" y="916" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="728" y="916" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="736" y="922" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="750" y="931" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="830" y="954" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search / Browse Service</text>
          <text class="dd-txt-ink" x="830" y="969" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Elasticsearch)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: ETA Service (ML model), Payment Service">
          <rect class="dd-mask" x="528" y="1104" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="1104" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="1110" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="550" y="1119" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="626" y="1147" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ETA Service (ML model)</text>
          <rect class="dd-mask" x="776" y="1104" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="776" y="1104" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="784" y="1110" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="798" y="1119" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="852" y="1147" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Stripe / Processor, Notification Service, Promotions Engine">
          <rect class="dd-mask" x="420" y="1304" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="420" y="1304" width="168" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="428" y="1310" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="442" y="1319" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="504" y="1347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stripe / Processor</text>
          <rect class="dd-mask" x="640" y="1304" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="640" y="1304" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="648" y="1310" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="662" y="1319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="730" y="1347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
          <rect class="dd-mask" x="872" y="1304" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="872" y="1304" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="880" y="1310" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="894" y="1319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="952" y="1347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Promotions Engine</text>
        </g>
        <line class="dd-rule" x1="40" y1="1400" x2="1432" y2="1400" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1416" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1428" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1436" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1428" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1436" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1428" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1436" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1428" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1436" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="495" y="1428" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="1436" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

## 5. 深入探讨：三方 Marketplace

外卖配送平台必须平衡三个具有不同利益诉求的参与方：

```
+----------------------+       +---------------------+       +--------------------+
|     顾客             |       |     平台            |       |    餐厅            |
|                      |       |                     |       |                    |
| 诉求：               |       | 平衡：              |       | 诉求：             |
| - 快速配送           +<----->| - 供给（骑手）      +<----->| - 稳定订单量       |
| - 准确 ETA           |       | - 需求（订单）      |       | - 可控的订单流量   |
| - 低配送费           |       | - 餐厅容量          |       | - 合理佣金         |
| - 热腾腾的食物       |       | - 质量指标          |       | - 准确的取餐时间   |
+----------------------+       +---------------------+       +--------------------+
                                        ^
                                        |
                               +--------+--------+
                               |     骑手        |
                               |                 |
                               | 诉求：          |
                               | - 更多订单      |
                               | - 更少等待      |
                               | - 合理报酬      |
                               | - 灵活时间      |
                               +-----------------+
```

**关键矛盾点与解决方案：**

| 矛盾                           | 解决方案                                                        |
| ------------------------------ | --------------------------------------------------------------- |
| 顾客想要快速 ETA；餐厅出餐慢   | 显示包含备餐时间的真实 ETA；优先展示出餐快的餐厅                |
| 骑手在餐厅等待过久             | 安排骑手在餐厅接近出餐完成时到达，而非下单后立即 dispatch       |
| 餐厅在高峰期不堪重负           | 订单限流：通过 `max_concurrent_orders` 控制订单量，溢出订单排队 |
| 顾客期望低费用；骑手需要高收入 | 高需求区域 surge pricing，平台出资补贴骑手激励                  |
| 骑手拒单过多                   | 追踪接单率；减少向低接单率骑手 dispatch 或给予处罚              |

---

## 6. 深入探讨：订单生命周期状态机

```html preview title="深入探讨：订单生命周期状态机"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>深入探讨：订单生命周期状态机</title>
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
    <h1>深入探讨：订单生命周期状态机</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1092" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-1-1-title 30-food-delivery-1-1-desc">
        <title id="30-food-delivery-1-1-title">深入探讨：订单生命周期状态机</title>
        <desc id="30-food-delivery-1-1-desc">6. 深入探讨：订单生命周期状态机：State Machine图，展示 [start], PLACED, ACCEPTED, CANCELLED 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="30-food-delivery-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="30-food-delivery-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="30-food-delivery-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="30-food-delivery-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="30-food-delivery-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#30-food-delivery-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 472,64 V 128" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#30-food-delivery-1-1-arrow-accent)"/>
        <path class="dd-line-link" d="M 449,192 V 204 Q 449,212 457,212 H 468 Q 476,212 476,220 V 272" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#30-food-delivery-1-1-arrow-link)"/>
        <path class="dd-line-muted" d="M 495,192 V 220 Q 495,228 503,228 H 656 Q 664,228 664,236 V 348 Q 664,356 656,356 H 407 Q 399,356 399,364 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-link" d="M 499,336 V 364 Q 499,372 507,372 H 560 Q 568,372 568,380 V 432" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#30-food-delivery-1-1-arrow-link)"/>
        <path class="dd-line-link" d="M 453,336 V 380 Q 453,388 445,388 H 405 a 6,6 0 0,0 -12,0 H 361 Q 353,388 353,396 V 432" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#30-food-delivery-1-1-arrow-link)"/>
        <path class="dd-line-link" d="M 572,496 V 508 Q 572,516 564,516 H 476 Q 468,516 468,524 V 560" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#30-food-delivery-1-1-arrow-link)"/>
        <path class="dd-line-muted" d="M 480,624 V 636 Q 480,644 472,644 H 472 Q 464,644 464,652 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 484,752 V 764 Q 484,772 476,772 H 468 Q 460,772 460,780 V 816" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 472,880 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 472,64 V 128"/>
        <rect class="dd-mask" x="480" y="90" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="530" y="99" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CUSTOMER PLACES…</text>
        <rect class="dd-mask" x="484" y="236" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="534" y="245" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTAURANT ACCE…</text>
        <rect class="dd-mask" x="482" y="363" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="532" y="372" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCELLED BEFOR…</text>
        <rect class="dd-mask" x="484" y="379" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="534" y="388" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTAURANT STAR…</text>
        <rect class="dd-mask" x="353" y="369" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="403" y="378" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CANCELLED BY RE…</text>
        <rect class="dd-mask" x="470" y="523" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="520" y="532" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTAURANT MARK…</text>
        <rect class="dd-mask" x="472" y="660" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="520" y="669" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DRIVER ARRIVES…</text>
        <rect class="dd-mask" x="468" y="788" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="518" y="797" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DRIVER DRIVES T…</text>
        <rect class="dd-mask" x="480" y="906" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="915" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DRIVER MARKS DE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="472" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: PLACED">
          <rect class="dd-mask" x="396" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="128" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="422" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PLACED</text>
          <text class="dd-wm-accent" x="540" y="186" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ACCEPTED">
          <rect class="dd-mask" x="396" y="272" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="272" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="278" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="287" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="315" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ACCEPTED</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: CANCELLED, PREPARING">
          <rect class="dd-mask" x="300" y="432" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="432" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="326" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="376" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CANCELLED</text>
          <rect class="dd-mask" x="492" y="432" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="432" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="568" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PREPARING</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: READY">
          <rect class="dd-mask" x="396" y="560" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="560" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="566" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="575" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">READY</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: PICKED_UP">
          <rect class="dd-mask" x="396" y="688" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="688" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="694" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="731" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PICKED_UP</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: EN_ROUTE">
          <rect class="dd-mask" x="396" y="816" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="816" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="822" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="831" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="859" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EN_ROUTE</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: DELIVERED">
          <rect class="dd-mask" x="396" y="944" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="944" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="950" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="959" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="987" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DELIVERED</text>
        </g>
        <line class="dd-rule" x1="40" y1="1040" x2="920" y2="1040" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1056" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1068" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1076" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="1068" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="1076" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

**状态转换规则：**

```
每次转换必须：
1. 原子性地持久化到 PostgreSQL（单行更新并检查预期状态）
2. 发布到 Kafka `order.events` topic
3. 消费方：Notification Service、ETA Service、骑手 App、KDS

幂等性：每次转换通过以下方式保护：
  UPDATE orders SET status = $new, updated_at = NOW()
  WHERE id = $id AND status = $expected
  RETURNING id;
  -- 0 行受影响 = 并发更新已完成，丢弃当前操作
```

---

## 7. 深入探讨：餐厅管理

### 菜单同步

```
餐厅 POS / 管理后台
        |
        | PUT /v1/restaurant/menu/items/{id}
        v
+-------------------+
| Menu Service      |
+-------------------+
        |
        +---> 更新 PostgreSQL（数据源）
        |
        +---> 失效 Redis 缓存键：menu:{restaurantId}
        |
        +---> 更新 Elasticsearch 索引（用于搜索）
        |
        +---> 发布到 Kafka：menu.updated
              （触发 CDN 边缘缓存清除，如菜单已被 CDN 缓存）
```

**菜品可用性切换（高频操作）：**

- 存储在 Redis 中并设置 TTL：`menu:avail:{restaurantId}:{itemId}` = 0/1
- 下单创建时检查覆盖值；每 60 秒异步同步到 PostgreSQL

### 营业时间和订单限流

```python
# 伪代码：订单接受控制
def can_accept_order(restaurant_id):
    restaurant = get_restaurant(restaurant_id)

    # 检查营业时间
    if not is_within_hours(restaurant.operating_hours, now()):
        return False, "Restaurant is closed"

    # 检查订单限流（Redis 计数器）
    active_orders = redis.get(f"active_orders:{restaurant_id}") or 0
    if active_orders >= restaurant.max_concurrent_orders:
        return False, "Restaurant at capacity"

    return True, None
```

**备餐时间预估：**

- 基础备餐时间由餐厅设置（可按菜品类别配置）
- ML 模型根据以下因素调整：
  - 时段（午餐/晚餐高峰）
  - 餐厅当前活跃订单数
  - 该餐厅的历史偏差
  - 天气（步行流量减少 = 备餐更快）
- 直接影响骑手 dispatch 时机

---

## 8. 深入探讨：骑手 Dispatch 和匹配

### Dispatch 算法

```
+---------------------+          +------------------------+
|  Order Service      |          |  Driver Location Store |
|  (新订单下达)       |          |  Redis GEO ZADD        |
+----------+----------+          +----------+-------------+
           |                                |
           | 发布 order.created             | GEORADIUS 查询
           v                                v
+----------+------------------------------+----------+
|                  Dispatch Service                  |
+----------------------------------------------------+
           |
           | 1. 在半径范围内查找可用骑手（H3 cells）
           | 2. 对候选人评分：
           |    score = alpha * proximity + beta * acceptance_rate
           |             + gamma * (1 - current_load)
           | 3. 向排名前 N 的候选人发送 dispatch 请求
           | 4. 先接受者得（顺序或并行）
           | 5. 如果 30 秒内无人接受，扩大搜索半径
           v
+----------+----------+
|  骑手 App           |
|  (接受/拒绝)        |
+---------------------+
```

**骑手选择评分：**

```
Score = w1 * (1 / distance_km)
      + w2 * acceptance_rate
      + w3 * completion_rate
      + w4 * vehicle_suitability（自行车适合小单，汽车适合大单）

权重（可调）：
  w1 = 0.5   # 距离最重要
  w2 = 0.2
  w3 = 0.2
  w4 = 0.1
```

**接单率管理：**

- 接单率 < 70% 的骑手收到更少的 dispatch 请求
- 接单率以最近 100 次 dispatch 的指数移动平均值追踪
- 接单率极低 → 临时暂停

### 订单 Batching（多点配送）

```
场景：同一餐厅的两个订单，送达地点相距 0.5 km 以内

订单 A：餐厅 X -> 顾客在 123 Main St
订单 B：餐厅 X -> 顾客在 125 Oak Ave（距 123 Main 0.4 km）

Batching 决策：
  - 同一餐厅取餐 = 无额外取餐行程
  - 送达绕行 < 2 km 且增加 < 10 分钟 = 符合 batching 条件
  - 骑手获得额外 batching 奖励
  - 两位顾客显示"合并配送"及更新后的 ETA

路线：骑手 -> 餐厅 X（取 A+B）-> 123 Main St -> 125 Oak Ave
```

---

## 9. 深入探讨：ETA 预测

### ETA 模型输入

```
+---------------------------+
|      ETA Service          |
|  (ML 模型 + 规则)         |
+---------------------------+
| 输入：                     |
|  - 餐厅备餐时间            |  <-- 餐厅的 estimated_prep_minutes
|  - 当前备餐工作量          |  <-- 餐厅的 active_orders 数量
|  - 骑手到餐厅的距离        |  <-- 来自 Redis GEO
|  - 餐厅到顾客的距离        |  <-- 路径规划 API（道路距离，非直线距离）
|  - 历史交通数据            |  <-- 时段 + 星期几模式
|  - 实时交通数据            |  <-- Google Maps / HERE Traffic API
|  - 骑手历史速度            |  <-- 该骑手过去配送的平均速度
|  - 天气状况                |  <-- 天气 API（下雨使配送减慢约 15%）
|  - 订单复杂度              |  <-- 商品数量（复杂订单 = 更多备餐时间）
+---------------------------+
         |
         v
+---------------------------+
| ETA = max(prep_eta,       |
|   driver_to_restaurant)   |
|   + customer_delivery_eta |
|   + buffer_factor         |
+---------------------------+
```

**ETA 更新触发条件：**

1. 餐厅接单（根据实际开始备餐修正）
2. 订单标记已备好（骑手在途 ETA 成为主要指标）
3. 骑手在途期间每 60 秒更新（实时交通重新路由）
4. 骑手显著偏离预期路线
5. 预期路线上检测到交通事件

**ETA 准确度目标：p90 在 5 分钟以内**

- 按餐厅和区域监控
- 持续自报备餐时间不准确的餐厅将被标记审查

---

## 10. 深入探讨：地理空间索引

### H3 六边形网格（Uber 的方案）

```
世界被划分为多种分辨率的六边形单元格：

Resolution 7：~5.16 km 平均边长（城市区域）
Resolution 9：~0.17 km 平均边长（社区区域，用于 surge pricing）
Resolution 11：~25 m 平均边长（骑手级精度，用于 dispatch）

骑手位置 -> H3 Cell ID

相比 geohash 的优势：
  - 等面积单元格（geohash 矩形在极地附近面积差异大）
  - 边界处无形状失真
  - 层级化：resolution 7 包含 49 个 resolution 9 单元格
  - 快速邻居查找以扩展搜索范围
```

**Redis 地理空间存储：**

```
Key: drivers:geo
Type: Redis Sorted Set（内部通过 geohash score 实现 ZADD）

命令：
  GEOADD drivers:geo -122.4194 37.7749 "driver:abc123"
  GEORADIUS drivers:geo -122.41 37.77 3 km ASC COUNT 20

每个骑手的附加状态：
  HSET driver:abc123 status online orderId "" lastSeen 1709301234
  EXPIRE driver:abc123 30  -- 30 秒内无心跳则过期
```

**位置更新管道：**

```
骑手 App（每 3-4 秒）
    |
    | POST /v1/drivers/location
    v
+------------------+
| Location Service |
+------------------+
    |
    +---> GEOADD 到 Redis（主存储）
    |
    +---> 发布到 Kafka：driver.location（按 driver_id 分区）
    |
    +---> 消费方：
          - Dispatch Service（直接从 Redis 读取以获得低延迟）
          - Order Tracking Service（扇出到活跃顾客的 WebSocket）
          - Driver Location History（异步批量写入 ClickHouse）
          - Fraud Detection（GPS spoofing 检测）
```

---

## 11. 深入探讨：Surge Pricing 和配送费

### 动态费用计算

```
+----------------------------+
|   Surge Pricing Engine     |
+----------------------------+
| 每个 H3 区域 (r=9) 的输入：|
|  - demand：订单/分钟       |
|  - supply：在线骑手数      |
|  - fulfillment_rate：%     |
|    5 分钟内完成的订单占比   |
+----------------------------+
         |
         v
demand_supply_ratio = demand / max(supply, 1)

surge_multiplier：
  ratio < 1.0  -> 1.0x（正常）
  ratio 1.0-1.5 -> 1.1x
  ratio 1.5-2.0 -> 1.3x
  ratio 2.0-3.0 -> 1.5x
  ratio > 3.0  -> 2.0x（封顶）

delivery_fee = base_fee * surge_multiplier + distance_component

base_fee：$1.99 - $2.99（取决于城市）
distance_component：超过 2km 阈值后 $0.30/km

每 60 秒按区域重新计算。
存储在 Redis 中：surge:zone:{h3CellId} -> multiplier（TTL 90s）
```

**Surge 期间的骑手激励：**

- 加价收入：平台在高 surge 区域每单额外补贴 $1-3
- 在骑手收入地图上以热力图叠加显示
- 激励区域每 5 分钟重新计算

---

## 12. 深入探讨：实时订单追踪

### 架构

```
骑手 App                     Order Tracking Service         顾客 App
    |                                |                            |
    | POST /drivers/location         |                            |
    |------------------------------> |                            |
    |                                | 1. 更新 Redis GEO          |
    |                                | 2. 检查该骑手的             |
    |                                |    活跃订单                |
    |                                | 3. 将位置扇出到            |
    |                                |    订单的 tracking topic   |
    |                                |                            |
    |                                | Kafka: order.tracking      |
    |                                | 按 orderId 分区            |
    |                                |                            |
    |                                | Tracking WebSocket Server  |
    |                                | （按 orderId 粘性路由）    |
    |                                |<---------------------------|
    |                                | wss://.../orders/{id}/track|
    |                                |                            |
    |                                | 推送位置更新               |
    |                                |--------------------------->|
    |                                | { lat, lng, eta, status }  |
```

**WebSocket 连接管理：**

- 顾客在订单详情页连接
- 每个 WebSocket 服务器处理约 50K 并发连接
- 粘性会话：orderId 通过一致性哈希映射到特定服务器
- 每 30 秒心跳；骑手下线则断开连接
- 降级方案：SSE（Server-Sent Events）用于不支持 WS 的浏览器
- 移动端：长轮询降级用于受限网络

**地图渲染：**

- 骑手位置在更新间通过线性插值平滑（避免跳动）
- 餐厅和顾客标记预加载；仅骑手位置实时传输
- 地图瓦片通过 CDN 提供（非实时流式传输）

---

## 13. 深入探讨：厨房显示系统 (KDS)

```
+------------------+         +------------------+         +------------------+
|  Order Service   |         |  餐厅 App        |         | 骑手 App         |
|                  |         |  (KDS 平板)      |         |                  |
+--------+---------+         +--------+---------+         +--------+---------+
         |                            |                            |
         | order.created              |                            |
         | (Kafka 事件)               |                            |
         v                            v                            |
+--------+----------------------------+                            |
|     KDS WebSocket / SSE Stream      |                            |
+--------+----------------------------+                            |
         |                                                         |
         | 新订单出现在厨房屏幕上                                    |
         | 餐厅点击"接单"并设置备餐时间                              |
         |                                                         |
         | order.accepted 事件                                     |
         +-------> Dispatch Service 计算骑手到达时间                |
         |         （骑手应在约 prep_time 分钟后到达）               |
         |                                                         |
         | 厨师准备食物...                                          |
         |                                                         |
         | 餐厅点击"已备好"                                         |
         |                                                         |
         | order.ready 事件 -------> 通知骑手：                     |
         |                            "餐品已备好可取！"            |
         |                                                         |
         | order.picked_up 事件 <--- 骑手点击"已取餐"               |
         |                                                         |
         | KDS 将订单从活跃队列中移除                                |
```

**KDS 功能：**

- 订单按预计取餐时间排序（最早的排在前面）
- 颜色编码：绿色 = 时间充裕，黄色 = 即将取餐，红色 = 骑手已在等待
- 每个订单实时显示备餐倒计时
- 自动接单模式：餐厅可启用固定备餐时间的自动接受
- 队列深度预警：接近 `max_concurrent_orders` 时发出警告

---

## 14. 深入探讨：支付流程

```
                    顾客支付流程
+----------------------------------------------------------------+
|                                                                |
|  1. 下单                                                       |
|     顾客提交订单                                                |
|     -> Payment Service 创建 PaymentIntent (Stripe)             |
|     -> 在银行卡上授权（冻结）全额金额                            |
|     -> 订单创建，状态：authorized                               |
|                                                                |
|  2. 订单送达                                                    |
|     骑手标记已送达                                              |
|     -> Payment Service 扣款 PaymentIntent                      |
|     -> 金额：小计 + 配送费 + 税 + 小费                          |
|     -> 向顾客收费                                               |
|                                                                |
|  3. 餐厅结算                                                    |
|     定时任务运行（T+1 个工作日或每周）：                          |
|     结算金额 = 小计 - 平台佣金 (30%)                            |
|     -> 通过 Stripe Connect 转账至餐厅银行账户                    |
|                                                                |
|  4. 骑手结算                                                    |
|     每日或按需：                                                |
|     骑手报酬 = 配送费分成 + 每公里费率 + 小费                    |
|     -> 通过 Stripe Connect 转账至骑手银行账户                    |
|                                                                |
+----------------------------------------------------------------+

     支付状态图

  [pending] -> [authorized] -> [captured] -> [paid_out]
       |                           |
       v                           v
   [failed]                   [refunded]

  退款场景：
  - 餐厅拒单：全额退款
  - 取餐前取消订单：全额退款
  - 配送问题：部分或全额退款（客服决定）
  - 送错商品：商品信用额度或退款
```

**幂等性：**

- 所有支付操作使用幂等键：`payment:{orderId}:{action}`
- 防止重试时重复收费

---

## 15. 深入探讨：评分和评价系统

### 双向评分流程

```
配送完成后：
+------------------------+
|  顾客评分：             |
|  - 餐厅 (1-5)          |
|  - 骑手 (1-5)          |
|  - 可选评论            |
+------------------------+
         |
         v
+------------------------+         +------------------------+
|  餐厅评分              |         |  骑手评分              |
|  汇总                  |         |  汇总                  |
|  (移动平均，最少 10 条) |         |  (移动平均，最少 5 条) |
+------------------------+         +------------------------+

配送完成后：
+------------------------+
|  骑手评分：             |
|  - 顾客 (1-5)          |
|  - 小费质量（隐含）     |
+------------------------+
         |
         v
+------------------------+
|  顾客评分              |
|  (影响未来              |
|   骑手接单意愿)         |
+------------------------+
```

**评分影响规则：**

- 餐厅评分 < 3.5 持续 30 天：审核团队收到通知，可能下架
- 骑手评分 < 4.0 持续 50 单：需要额外培训
- 骑手评分 < 3.5：账户停用审查
- 顾客评分 < 3.0：在骑手 dispatch 队列中优先级降低

**评价审核：**

- 文字评价通过内容审核（脏话过滤、仇恨言论检测）
- 图片评价（食物照片）存储在 S3，通过 CDN 提供
- 餐厅可回复评价（公开回复，需审核）

---

## 16. 深入探讨：欺诈检测

### 欺诈类型及应对措施

```
+--------------------+----------------------------+---------------------------+
| 欺诈类型           | 检测信号                    | 应对措施                  |
+--------------------+----------------------------+---------------------------+
| 虚假订单           | - 新账号 + 高金额           | 人工审核关卡              |
| (拒付欺诈)         | - 检测到 VPN/代理           | 设备指纹识别              |
|                    | - 地址不匹配               | 频次检查                  |
+--------------------+----------------------------+---------------------------+
| 优惠券滥用         | - 同设备，新账号            | 设备 ID 关联              |
|                    | - 同地址，新邮箱            | 手机验证                  |
|                    | - 优惠券使用频率异常        | 每设备限用一次优惠         |
+--------------------+----------------------------+---------------------------+
| GPS spoofing       | - 位置跳跃 > 200 mph       | 基于物理规律的校验         |
| (骑手欺诈)         | - 骑手"已送达"但            | 蓝牙/NFC 确认             |
|                    |   顾客未收到               | 加速度计交叉检查          |
|                    | - 位置在家中而非           | 行为模式分析              |
|                    |   送达地址                 |                           |
+--------------------+----------------------------+---------------------------+
| 餐厅欺诈           | - 过多取消                  | 取消率监控                |
|                    | - 送错商品                 | 退款模式分析              |
|                    | - 备餐时间虚报             | 实际 vs 自报时间对比      |
+--------------------+----------------------------+---------------------------+
```

**GPS Spoofing 检测：**

```python
def detect_gps_spoofing(driver_id, new_location, new_timestamp):
    last = get_last_location(driver_id)
    if not last:
        return False

    distance_km = haversine(last.location, new_location)
    time_elapsed_hours = (new_timestamp - last.timestamp).seconds / 3600
    speed_kmh = distance_km / max(time_elapsed_hours, 0.001)

    if speed_kmh > 200:  # 道路车辆不可能达到的速度
        flag_for_review(driver_id, "IMPOSSIBLE_SPEED", speed_kmh)
        return True

    return False
```

**优惠券滥用检测：**

- Redis HyperLogLog 追踪每个设备 ID 的不同手机号数量
- 规则：同设备 → 同手机号 → 最多 1 次"首单"优惠
- ML 模型对优惠券兑换进行异常评分（基于已标注的滥用案例训练）

---

## 17. 深入探讨：高峰时段处理

### 基于队列的订单接入

```
正常流量：
顾客 -> API -> Order Service -> PostgreSQL（直接写入）

高峰流量（>80% 容量）：
顾客 -> API -> Order Queue (Kafka/SQS) -> Order Workers -> PostgreSQL

+------------------+
| Order Intake API |
| (始终快速)       |  <- 返回"订单已收到，处理中..."
+--------+---------+
         |
         | 入队到 Kafka：orders.incoming
         v
+------------------+
| Order Worker Pool|
| (自动扩缩)       |
+--------+---------+
         |
         | 出队并处理
         v
+------------------+
| PostgreSQL       |
| (写入容量        |
|  已扩展)         |
+------------------+
```

**餐厅容量管理：**

```
当餐厅达到 max_concurrent_orders 时：

1. Order Service 检测到容量已满
2. 该餐厅的新订单进入"等待"队列
3. 向顾客显示："餐厅繁忙，您的订单已排队。"
4. 当餐厅的某个订单送达后，释放容量位
5. 下一个排队订单发送到餐厅
6. 通知顾客实际接单情况

Redis key：restaurant:capacity:{restaurantId}
  -> 当前计数（接单时 INCR，送达/取消时 DECR）
  -> 最大值来自餐厅设置

Queue key：restaurant:order_queue:{restaurantId}
  -> LPUSH orderId
  -> 有空位时 RPOP
```

**高峰期骑手激励：**

- Surge 区域在骑手地图上以热力叠加显示
- 区域特定奖励："下午 5-8 点市中心每单额外 $2"
- 保底收入："在此区域至少赚 $25/小时"
- 激励资金来源于顾客增加的配送费

---

## 18. 深入探讨：促销引擎

### 优惠码验证流程

```
+------------------+          +---------------------+
| 顾客提交         |          | Promotions Service  |
| 优惠码           +--------> |                     |
+------------------+          | 1. 查找优惠码       |
                              |    (Redis 缓存)     |
                              | 2. 验证规则：       |
                              |    - 是否过期       |
                              |    - 是否满足最低   |
                              |      消费           |
                              |    - 使用次数限制   |
                              |    - 是否首单？     |
                              |    - 指定餐厅？     |
                              | 3. 检查用户         |
                              |    资格             |
                              |    (之前用过？)     |
                              | 4. 返回折扣         |
                              |    计算结果         |
                              +---------------------+
```

**促销类型：**

| 类型            | 示例         | 逻辑                                        |
| --------------- | ------------ | ------------------------------------------- |
| `percent_off`   | 八折         | `discount = cart_subtotal * 0.20`           |
| `flat_off`      | 满 $20 减 $5 | `if subtotal >= min: discount = flat_value` |
| `free_delivery` | 免配送费     | `discount = delivery_fee`                   |
| `bogo`          | 买一送一     | `discount = cheapest_item_price`            |
| `first_order`   | 首单五折     | `check user.total_orders == 0`              |

**原子性使用次数递增：**

```lua
-- Redis Lua 脚本实现原子性促销使用
local current = redis.call('HINCRBY', KEYS[1], 'used_count', 1)
local max = tonumber(redis.call('HGET', KEYS[1], 'max_uses'))
if max and current > max then
    redis.call('HINCRBY', KEYS[1], 'used_count', -1)
    return 0  -- 优惠已用尽
end
return 1  -- 成功
```

---

## 19. 扩展策略

### 数据库扩展

```
PostgreSQL 扩展：
+---------------------------------------------+
| Primary（写入）                              |
|   - 订单、支付、评分                          |
+--------+------------------------------------+
         |
         | 流复制
         v
+--------+--------+  +--------+--------+
| Read Replica 1  |  | Read Replica 2  |
| (订单查询)      |  | (分析)          |
+-----------------+  +-----------------+

订单表分片策略：
  - 按 customer_id 分片（哈希分区）
  - 16 个逻辑分片，4 台物理服务器（每台 4 个分片）
  - 应用层路由表进行分片路由
  - 跨分片查询（如餐厅分析）通过 ClickHouse

餐厅 + 菜单数据：
  - 读多写少；在 Redis 中积极缓存（TTL 5 分钟）
  - CDN 缓存公开菜单页面（TTL 1 分钟，更新时失效）
```

### 骑手位置扩展

```
500K 骑手更新/秒的挑战：
  - 将骑手 ID 分到 64 个 Redis 分片
  - 每个分片处理约 2K 名骑手
  - 位置写入：GEOADD（O(log N)）
  - 地理查询：GEORADIUS 限定在基于区域的 1-3 个分片

极端规模的替代方案：
  - 专用时序数据库（Apache Druid、InfluxDB）用于位置历史
  - 内存网格（自建或 Redis Cluster）用于实时位置
```

### 服务扩展

```
Order Service：
  - 无状态；水平扩展
  - 正常 10 个 pod，高峰自动扩展到 50 个
  - 基于 CPU 的 HPA（Kubernetes）

Dispatch Service：
  - 仅对进行中的 dispatch 追踪有状态（Redis）
  - 水平扩展；按地理区域分区
  - 每个实例处理分配的 H3 区域集

WebSocket（Tracking）Service：
  - 通过 orderId 一致性哈希实现粘性会话
  - 每个 pod：最多 50K 连接
  - 1M 并发用户 -> 最少 20 个 pod
  - 连接元数据（orderId -> pod）存储在 Redis 中
```

### 缓存策略

| 数据                        | 缓存      | TTL     | 失效方式         |
| --------------------------- | --------- | ------- | ---------------- |
| 按区域的餐厅列表            | Redis     | 60 秒   | 餐厅状态变更时   |
| 餐厅菜单                    | Redis     | 5 分钟  | 菜品更新时       |
| 骑手位置                    | Redis GEO | 10 秒   | 持续 GEOADD      |
| 每个区域的 surge multiplier | Redis     | 90 秒   | 每 60 秒重新计算 |
| 优惠码详情                  | Redis     | 5 分钟  | 优惠更新时       |
| 用户会话                    | Redis     | 24 小时 | 登出时           |
| ETA 预测                    | Redis     | 30 秒   | 状态变更时       |

---

## 20. 权衡取舍

| 决策                              | 选择                            | 权衡                                             |
| --------------------------------- | ------------------------------- | ------------------------------------------------ |
| **一致性 vs. 可用性**（订单状态） | 强一致性（PostgreSQL + 乐观锁） | 延迟略高；零状态转换丢失                         |
| **骑手位置存储**                  | Redis GEO（非 PostgreSQL）      | 失去 ACID 保证；获得 10 倍吞吐量                 |
| **ETA 计算**                      | 混合方案（规则 + ML）vs. 纯 ML  | 规则可解释且快速；ML 更准确但不透明              |
| **Dispatch：顺序 vs. 并行**       | 并行向前 3 名骑手发送           | 更可靠的接单率；先到先得避免等待                 |
| **高峰订单队列**                  | 异步队列 vs. 直接写入           | 确认略有延迟；防止数据库过载                     |
| **支付扣款时机**                  | 送达时扣款（非下单时）          | 保护顾客；增加拒付风险窗口                       |
| **配送 batching**                 | 基于路线效率的可选 batching     | 提高骑手经济效益；增加顾客配送时间               |
| **地理空间系统**                  | H3（Uber）vs. Geohash           | H3 等面积更适合 surge 区域；geohash 实现更简单   |
| **WebSocket vs. 轮询**            | 用 WebSocket 做追踪             | 更低延迟，更高基础设施成本；轮询在低规模时更简单 |
| **餐厅结算时机**                  | T+1 或每周批量结算              | 每周减少交易成本；每日改善餐厅现金流             |

---

## 21. 常见面试追问

**问：如果餐厅在订单过程中突然关闭（火灾、紧急情况），如何处理？**

答：餐厅 App 触发 `PUT /restaurant/status { isOpen: false, acceptingOrders: false }`。处于 `placed` 或 `accepted` 状态的活跃订单自动取消并全额退款。处于 `preparing` 或 `ready` 状态的订单触发顾客通知和客服升级 — 平台可能提供全额退款加信用额度补偿。Kafka 事件 `restaurant.emergency_close` 触发下游通知流程。

**问：如果骑手在配送途中失联（手机没电、GPS 丢失），怎么办？**

答：通过心跳超时检测 — 如果活跃配送中超过 60 秒没有位置更新，则通知运营团队。3 分钟无响应后，系统尝试重新 dispatch 新骑手到餐厅（如果食物尚未取走）或将配送标记为异常交由客服处理。骑手账户被标记审查。

**问：如何防止两个顾客同时被分配同一个骑手？**

答：Dispatch Service 使用原子 Redis 操作 `SET driver:{driverId}:assigned orderId NX EX 60`（不存在时设置）。只有一次分配能成功。失败的分配触发排名列表中的下一个候选人。锁在 60 秒后过期，如果没有确认到达（如骑手拒绝请求），则释放骑手。

**问：如何确保餐厅将商品标记为不可用时，正在进行的订单中的商品不受影响？**

答：下单时检查商品可用性，并将价格/名称的快照存储在 `order_items` 中。下单后，存储的快照是权威数据 — 即使餐厅将商品标记为不可用，进行中的订单不受影响。不可用状态仅阻止新订单包含该商品。

**问：如何处理大规模被滥用的促销活动（闪电滥用）？**

答：按用户 ID + 设备指纹限流。Redis 中的 Lua 脚本原子计数器防止竞态条件。ML 模型评分对高风险兑换进行人工审核。设备指纹将新账号与已知滥用者设备关联。频次规则：每用户每小时最多 3 次优惠码验证。

**问：当交通突然恶化时，ETA 如何更新？**

答：ETA Service 订阅第三方 API（Google Maps Directions API 或 HERE Traffic）的实时交通事件。当路线发生重大变化（行驶时间增加 >10%）时，重新计算 ETA 并发布 `order.eta_updated` 事件到 Kafka。Tracking WebSocket Service 在 2 秒内将新 ETA 推送到顾客 App。ETA 历史记录用于 ML 模型再训练。

**问：如何扩展到当前负载的 10 倍？**

答：水平扩展 Order Service 和 Dispatch Service 的 pod。Redis 集群骑手位置分片从 16 扩展到 64 个节点。PostgreSQL 订单表从 4 台物理服务器分片到 16 台。ETA 计算迁移到支持 GPU 的专用集群进行 ML 推理。增加区域部署（读操作多区域主主，写操作主备）。部署更靠近顾客的 CDN 节点以减少 API Gateway 延迟。

**问：在浏览页面（下单前），如何计算餐厅的 ETA？**

答：在浏览/发现阶段，ETA 使用以下方式近似计算：

1. 餐厅的 `avg_prep_minutes`
2. 顾客到餐厅的直线距离（乘以道路系数 road_factor = 1.3）
3. 基于区域骑手供给量估算的骑手取餐延迟
4. 该近似 ETA 按区域（非按用户）缓存在 Redis 中（TTL 2 分钟）
5. 其精度不如下单后使用实际分配骑手计算的 ETA

**问：如何处理部分订单退款（缺少一件商品）？**

答：顾客通过 App 报告 → 客服或自动化流程检查索赔合理性（可选图片证据）。退款金额 = 缺失商品价格 + 对应比例的税。通过 Stripe 退款 API 在 24 小时内处理。餐厅的表现指标更新：`missing_item_rate`。高比率触发质量审查。除非怀疑配送篡改（GPS 显示与配送不一致的走走停停），否则不对骑手处罚。

**问：分布式组件之间的一致性保证是什么？**

答：订单状态机使用强一致性（PostgreSQL + 乐观锁）。骑手位置是最终一致的 — Redis 可能延迟最多 3 秒。支付使用 Stripe 的外部强一致性。菜单可用性是最终一致的 — Redis 覆盖在 PostgreSQL 同步前可能延迟最多 60 秒。系统对读操作（浏览、菜单）优先保证可用性和分区容错性，对写操作（下单、支付、状态转换）优先保证一致性。

---

## 22. 系统架构 — 详细组件视图

```html preview title="系统架构 — 详细组件视图"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>系统架构 — 详细组件视图</title>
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
      max-width: 1224px;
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
    svg { display: block; width: 100%; min-width: 1224px; }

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
    <h1>系统架构 — 详细组件视图</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1224 716" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-2-2-title 30-food-delivery-2-2-desc">
        <title id="30-food-delivery-2-2-title">系统架构 — 详细组件视图</title>
        <desc id="30-food-delivery-2-2-desc">22. 系统架构 — 详细组件视图：Architecture图，展示 CUSTOMER JOURNEY Browse -&gt; Add to Cart -&gt; Checkout -&gt; Track -&gt; Receive -&gt; Rate, Browse &amp; Search Service Elasticsearch, Geo query, Redis cache, Order Service CRUD, State machine, Capacit</desc>
        <defs>
          <pattern id="30-food-delivery-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="30-food-delivery-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="30-food-delivery-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="30-food-delivery-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="30-food-delivery-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#30-food-delivery-2-2-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="476" y="56" width="548" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="488" y="60" width="116" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="69" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SUPPORTING SERVICES</text>
        <path class="dd-line-accent" d="M 264,160 V 188 Q 264,196 256,196 H 202 Q 194,196 194,204 V 312" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#30-food-delivery-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 307,160 V 204 Q 307,212 315,212 H 460 Q 468,212 468,220 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 349,160 V 220 Q 349,228 357,228 H 462 a 6,6 0 0,1 12,0 H 744 Q 752,228 752,236 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 392,160 V 236 Q 392,244 400,244 H 462 a 6,6 0 0,1 12,0 H 746 a 6,6 0 0,1 12,0 H 1020 Q 1028,244 1028,252 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 198,396 V 424 Q 198,432 206,432 H 218 Q 226,432 226,440 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,396 V 444 Q 472,448 476,448 H 476 Q 480,448 480,452 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 756,396 V 456 Q 756,464 748,464 H 744 Q 736,464 736,472 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 1032,396 V 472 Q 1032,480 1024,480 H 1018 Q 1010,480 1010,488 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 264,160 V 188 Q 264,196 256,196 H 202 Q 194,196 194,204 V 312"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: CUSTOMER JOURNEY, ETA Service (ML + Traffic API) | Payment Service (Str">
          <rect class="dd-mask" x="216" y="76" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="216" y="76" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="224" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="240" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="328" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CUSTOMER JOURNEY</text>
          <text class="dd-txt-muted" x="328" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Browse -&gt; Add to Cart -&gt; Checkout</text>
          <text class="dd-txt-muted" x="328" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">-&gt; Track -&gt; Receive -&gt; Rate</text>
          <text class="dd-wm-accent" x="432" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="492" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="492" y="84" width="232" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="500" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="514" y="99" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="608" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ETA Service (ML + Traffic</text>
          <text class="dd-txt-ink" x="608" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API) | Payment Service (Str…</text>
          <rect class="dd-mask" x="776" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="776" y="84" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="784" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="800" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="892" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fraud Detection Service |</text>
          <text class="dd-txt-ink" x="892" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restaurant KDS Gateway | An…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Browse &amp; Search Service, Order Service, Dispatch Service">
          <rect class="dd-mask" x="88" y="312" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="312" width="212" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="318" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="327" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="194" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browse &amp; Search Service</text>
          <text class="dd-txt-muted" x="194" y="369" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Elasticsearch, Geo query, Redis</text>
          <text class="dd-txt-muted" x="194" y="382" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">cache</text>
          <rect class="dd-mask" x="352" y="312" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="352" y="312" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="360" y="318" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="378" y="327" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="468" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <text class="dd-txt-muted" x="468" y="369" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CRUD, State machine, Capacity gate,</text>
          <text class="dd-txt-muted" x="468" y="382" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Kafka</text>
          <rect class="dd-mask" x="636" y="312" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="636" y="312" width="232" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="644" y="318" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="658" y="327" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="752" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dispatch Service</text>
          <text class="dd-txt-muted" x="752" y="369" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Driver match, Batch orders, H3 geo,</text>
          <text class="dd-txt-muted" x="752" y="382" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Surge</text>
          <rect class="dd-mask" x="920" y="312" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="920" y="312" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="928" y="318" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="942" y="327" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1028" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tracking Service</text>
          <text class="dd-txt-muted" x="1028" y="369" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WebSocket hub, Location fan-out,</text>
          <text class="dd-txt-muted" x="1028" y="382" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SSE</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: CDN, PostgreSQL, Redis Cluster">
          <rect class="dd-mask" x="112" y="548" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="112" y="548" width="228" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="120" y="554" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="138" y="563" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="226" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN</text>
          <text class="dd-txt-muted" x="226" y="605" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Menu pages, Map tiles, Restaurant</text>
          <text class="dd-txt-muted" x="226" y="618" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">images)</text>
          <rect class="dd-mask" x="392" y="548" width="176" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="392" y="548" width="176" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="400" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="414" y="563" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="480" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="480" y="605" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Orders, Users, Payments,</text>
          <text class="dd-txt-muted" x="480" y="618" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Restaurants)</text>
          <rect class="dd-mask" x="620" y="548" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="620" y="548" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="628" y="554" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="646" y="563" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="736" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cluster</text>
          <text class="dd-txt-muted" x="736" y="605" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Driver GEO, Sessions, Menu, Surge,</text>
          <text class="dd-txt-muted" x="736" y="618" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Promo)</text>
          <rect class="dd-mask" x="904" y="548" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="904" y="548" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="912" y="554" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="930" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="1010" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka</text>
          <text class="dd-txt-muted" x="1010" y="605" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(order.events, driver.location,</text>
          <text class="dd-txt-muted" x="1010" y="618" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">notifications, payment.events)</text>
        </g>
        <line class="dd-rule" x1="40" y1="664" x2="1184" y2="664" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="680" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="692" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="700" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="160" y="692" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="700" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-store" x="280" y="692" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="700" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="390" y="692" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="410" y="700" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

## 23. 监控与可观测性

### 关键指标

**业务指标（实时仪表盘）：**

- 每分钟订单量，区域分布
- 订单履约率（成功送达百分比）
- 平均配送时间 vs. ETA
- 骑手利用率（骑手忙碌时间百分比）
- 餐厅接单率
- 顾客满意度评分（CSAT，来自评分）

**基础设施指标：**

- 下单 p50/p95/p99 延迟
- 骑手位置更新延迟（新鲜度）
- Dispatch 延迟（从下单到分配骑手的时间）
- WebSocket 连接数和断连率
- Kafka 每个 topic/partition 的消费者延迟
- Redis 内存利用率和淘汰率

**告警规则：**

```
- 订单履约率 < 95% 持续 5 分钟 -> PagerDuty 告警
- 骑手分配 p99 > 60 秒 -> 自动扩展 Dispatch Service
- Kafka 消费者延迟 > 10K 消息 -> 扩展消费者组
- Redis 淘汰率 > 0 -> 扩展 Redis 集群
- 支付失败率 > 1% -> 通知支付团队
- 任何订单在某状态停留 > 30 分钟 -> 进入客服升级队列
```

### 分布式追踪

- 每个订单请求打上 `traceId`，跨所有服务传播
- 使用 Jaeger 或 Datadog APM 进行跨服务追踪可视化
- 追踪采样：错误 100%，成功请求 5%
- 支持根因分析："为什么这个特定订单很慢？"
