# Design a Food Delivery System (DoorDash / Uber Eats / Deliveroo)

---

## 1. Requirements Clarification

### Functional Requirements

| Category             | Requirements                                                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Customer**         | Browse restaurants by location/cuisine, view menus, place orders, real-time order tracking, payment, order history, rate restaurant and driver        |
| **Restaurant**       | Receive and manage incoming orders, update menu items and availability, set operating hours, manage prep time, mark orders ready for pickup           |
| **Driver**           | Go online/offline, receive delivery requests, accept/reject, navigation to restaurant and customer, mark order picked up and delivered, view earnings |
| **Order Management** | Full order lifecycle: Placed → Accepted → Preparing → Ready → Picked Up → En Route → Delivered, support cancellations and refunds                     |
| **Dispatch**         | Match available driver to order, consider proximity, load balancing, order batching for efficiency                                                    |
| **ETA**              | Real-time ETA for food prep + driver travel, updates on every state transition                                                                        |
| **Payments**         | Customer payment capture, platform hold, restaurant payout, driver payout with commission deduction                                                   |
| **Promotions**       | Promo codes, free delivery thresholds, BOGO, first-order discounts                                                                                    |
| **Surge Pricing**    | Dynamic delivery fee based on demand/supply imbalance per geographic zone                                                                             |

### Non-Functional Requirements

| Requirement                   | Target                                                                 |
| ----------------------------- | ---------------------------------------------------------------------- |
| Order placement latency       | < 500ms (p99)                                                          |
| ETA accuracy                  | Within 5 minutes of actual delivery time, 90% of the time              |
| Driver location freshness     | < 3 seconds stale                                                      |
| Availability                  | 99.99% (< 53 minutes downtime/year)                                    |
| Order durability              | Zero lost orders (at-least-once, idempotent processing)                |
| Order tracking update latency | < 2 seconds end-to-end to customer                                     |
| Driver dispatch latency       | < 30 seconds to assign a driver                                        |
| Consistency                   | Strong consistency for order state transitions; eventual for analytics |

### Scale Estimates

```
Daily orders:              10,000,000 orders/day
Active restaurants:        200,000 restaurants
Active drivers:            500,000 drivers online at peak
Concurrent users:          1,000,000 at peak
Peak orders (4x avg):      ~1,670,000 orders/hour (~464 orders/sec)
Order state transitions:   ~2,320 transitions/sec at peak
Driver location updates:   500,000 drivers * 1 update/4 sec = 125,000 updates/sec
```

### Back-of-Envelope Calculations

**Order Write Throughput:**

```
10M orders/day / 86,400 sec = ~116 orders/sec baseline
Peak factor: 4x = ~464 orders/sec
Each order: ~5 state transitions = ~2,320 writes/sec at peak
```

**Driver Location Updates:**

```
500K active drivers * 1 update every 3-4 seconds = ~140K writes/sec
Each location record: lat(8) + lng(8) + timestamp(8) + driverId(16) = ~40 bytes
Storage rate: 140K * 40 bytes = ~5.6 MB/sec
1 hour of data: ~20 GB (kept in cache, not all persisted)
```

**Storage Estimates:**

```
Order record:         ~2 KB (with items)
10M orders/day:       10M * 2KB = 20 GB/day
1 year:               ~7 TB (hot storage 90 days = 1.8 TB)
Menu data:            200K restaurants * 50 items * 500 bytes = ~5 GB
Driver location:      Only last-known stored: 500K * 100 bytes = 50 MB
```

**Bandwidth:**

```
Order tracking WebSocket:  1M connections * 200 bytes/update * 0.3 update/sec = ~60 MB/sec
Map tile requests:         1M users * 10 KB/min = ~167 MB/sec (via CDN)
```

---

## 2. API Design

### Customer-Facing API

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

### Driver API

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

### Restaurant API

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

### Promotions API

```
POST   /v1/promotions/validate
       Body: { promoCode, restaurantId, cartValue, userId }
       Response: { valid, discountType, discountValue, minOrderValue, message }

GET    /v1/promotions/available?lat=&lng=&restaurantId=
       Response: { promotions: [{ code, description, discountType, validUntil }] }
```

---

## 3. Data Model

### Orders Table (PostgreSQL)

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

### Order Items Table

```sql
CREATE TABLE order_items (
    id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID    NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id    UUID    NOT NULL REFERENCES menu_items(id),
    name            VARCHAR(200) NOT NULL,  -- snapshot at time of order
    price           BIGINT  NOT NULL,       -- snapshot in cents
    quantity        INT     NOT NULL CHECK (quantity > 0),
    customizations  JSONB,                  -- [{ option, choice, priceDelta }]
    subtotal        BIGINT  NOT NULL
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
```

### Restaurants Table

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

### Menu Items Table

```sql
CREATE TABLE menu_items (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID        NOT NULL REFERENCES restaurants(id),
    category_id     UUID        REFERENCES menu_categories(id),
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    price           BIGINT      NOT NULL,  -- in cents
    image_url       TEXT,
    is_available    BOOLEAN     NOT NULL DEFAULT true,
    dietary_tags    TEXT[]      DEFAULT '{}',  -- vegan, gluten-free, etc.
    customization_groups JSONB, -- option groups with choices
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menu_items_restaurant_id ON menu_items(restaurant_id);
CREATE INDEX idx_menu_items_available ON menu_items(restaurant_id, is_available);
```

### Drivers Table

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

### Driver Locations Table (Hot in Redis, periodically flushed)

```sql
-- Only used for audit/replay; real-time data lives in Redis
CREATE TABLE driver_location_history (
    driver_id   UUID        NOT NULL,
    lat         DOUBLE PRECISION NOT NULL,
    lng         DOUBLE PRECISION NOT NULL,
    heading     SMALLINT,
    speed       NUMERIC(6,2),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (recorded_at);
-- Partitioned by day, retained 30 days

CREATE INDEX idx_dlh_driver_time ON driver_location_history(driver_id, recorded_at DESC);
```

### Deliveries Table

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
    driver_payout   BIGINT,     -- in cents
    proof_url       TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Payments Table

```sql
CREATE TABLE payments (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID        NOT NULL REFERENCES orders(id),
    customer_id     UUID        NOT NULL REFERENCES users(id),
    amount          BIGINT      NOT NULL,  -- in cents
    currency        CHAR(3)     NOT NULL DEFAULT 'USD',
    status          VARCHAR(30) NOT NULL DEFAULT 'pending',
    -- pending, authorized, captured, refunded, failed
    payment_method  VARCHAR(30) NOT NULL,  -- card, wallet, etc.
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

### Ratings Table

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

### Promotions Table

```sql
CREATE TABLE promotions (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(50) UNIQUE,
    type            VARCHAR(30) NOT NULL,  -- percent_off, flat_off, free_delivery, bogo
    discount_value  BIGINT,     -- cents or basis points
    min_order_value BIGINT      NOT NULL DEFAULT 0,
    max_discount    BIGINT,
    restaurant_id   UUID        REFERENCES restaurants(id),  -- NULL = platform-wide
    is_first_order  BOOLEAN     NOT NULL DEFAULT false,
    max_uses        INT,
    used_count      INT         NOT NULL DEFAULT 0,
    valid_from      TIMESTAMPTZ NOT NULL,
    valid_until     TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1472 1452" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-0-0-title 30-food-delivery-0-0-desc">
        <title id="30-food-delivery-0-0-title">High-Level Architecture</title>
        <desc id="30-food-delivery-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Customer App (iOS/Android/Web), Driver App (iOS/Android), Restaurant KDS (Tablet/POS), API Gateway / Load Balancer (Rate Limiting, Aut</desc>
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

## 5. Deep Dive: Three-Sided Marketplace

The food delivery platform must balance three distinct parties with conflicting incentives:

```
+----------------------+       +---------------------+       +--------------------+
|     CUSTOMER         |       |     PLATFORM        |       |    RESTAURANT      |
|                      |       |                     |       |                    |
| Wants:               |       | Balances:           |       | Wants:             |
| - Fast delivery      +<----->| - Supply (drivers)  +<----->| - Steady orders    |
| - Accurate ETA       |       | - Demand (orders)   |       | - Manageable flow  |
| - Low delivery fee   |       | - Restaurant cap    |       | - Fair commission  |
| - Hot fresh food     |       | - Quality metrics   |       | - Accurate pickup  |
+----------------------+       +---------------------+       +--------------------+
                                        ^
                                        |
                               +--------+--------+
                               |     DRIVER      |
                               |                 |
                               | Wants:          |
                               | - More orders   |
                               | - Less wait     |
                               | - Fair pay      |
                               | - Flexible hrs  |
                               +-----------------+
```

**Key Tension Points and Resolutions:**

| Tension                                         | Resolution                                                                               |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Customer wants fast ETA; restaurant is slow     | Show realistic ETA with prep time factored in; surface restaurants with fast prep        |
| Driver waits at restaurant too long             | Dispatch driver to arrive near restaurant-ready time, not immediately after order placed |
| Restaurant overwhelmed at peak                  | Order throttling: gate orders via `max_concurrent_orders`, queue overflow orders         |
| Customer expects low fee; driver needs high pay | Surge pricing in high-demand zones, driver incentives funded by platform                 |
| Driver rejects too many orders                  | Track acceptance rate; reduce dispatches or penalize low-acceptance drivers              |

---

## 6. Deep Dive: Order Lifecycle State Machine

```html preview title="Deep Dive: Order Lifecycle State Machine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deep Dive: Order Lifecycle State Machine</title>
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
    <h1>Deep Dive: Order Lifecycle State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1092" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-1-1-title 30-food-delivery-1-1-desc">
        <title id="30-food-delivery-1-1-title">Deep Dive: Order Lifecycle State Machine</title>
        <desc id="30-food-delivery-1-1-desc">State Machine diagram for 6. Deep Dive: Order Lifecycle State Machine illustrating relationships across [start], PLACED, ACCEPTED, CANCELLED and 5 related components.</desc>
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

**State Transition Rules:**

```
Each transition must be:
1. Persisted atomically to PostgreSQL (single row update with expected status check)
2. Published to Kafka `order.events` topic
3. Consumed by: Notification Service, ETA Service, Driver App, KDS

Idempotency: Each transition guarded by:
  UPDATE orders SET status = $new, updated_at = NOW()
  WHERE id = $id AND status = $expected
  RETURNING id;
  -- 0 rows affected = concurrent update won, discard
```

---

## 7. Deep Dive: Restaurant Management

### Menu Synchronization

```
Restaurant POS / Admin Portal
        |
        | PUT /v1/restaurant/menu/items/{id}
        v
+-------------------+
| Menu Service      |
+-------------------+
        |
        +---> Update PostgreSQL (source of truth)
        |
        +---> Invalidate Redis cache key: menu:{restaurantId}
        |
        +---> Update Elasticsearch index (for search)
        |
        +---> Publish to Kafka: menu.updated
              (triggers CDN edge cache purge if menu is CDN-cached)
```

**Item Availability Toggle (High Frequency):**

- Stored in Redis with TTL: `menu:avail:{restaurantId}:{itemId}` = 0/1
- Override checked at order creation; async synced to PostgreSQL every 60 seconds

### Operating Hours & Order Throttling

```python
# Pseudocode: Order acceptance gate
def can_accept_order(restaurant_id):
    restaurant = get_restaurant(restaurant_id)

    # Check operating hours
    if not is_within_hours(restaurant.operating_hours, now()):
        return False, "Restaurant is closed"

    # Check order throttling (Redis counter)
    active_orders = int(redis.get(f"active_orders:{restaurant_id}") or 0)
    if active_orders >= restaurant.max_concurrent_orders:
        return False, "Restaurant at capacity"

    return True, None
```

**Prep Time Estimation:**

- Base prep time set by restaurant (configurable per item category)
- ML model adjusts based on:
  - Time of day (lunch/dinner rush)
  - Current active order count at restaurant
  - Historical variance for this restaurant
  - Weather (slower foot traffic = faster prep)
- Feeds directly into driver dispatch timing

---

## 8. Deep Dive: Driver Dispatch and Matching

### Dispatch Algorithm

```
+---------------------+          +------------------------+
|  Order Service      |          |  Driver Location Store |
|  (new order placed) |          |  Redis GEO ZADD        |
+----------+----------+          +----------+-------------+
           |                                |
           | Publish order.created          | GEORADIUS query
           v                                v
+----------+------------------------------+----------+
|                  Dispatch Service                  |
+----------------------------------------------------+
           |
           | 1. Find available drivers within radius (H3 cells)
           | 2. Score candidates:
           |    score = alpha * proximity + beta * acceptance_rate
           |             + gamma * (1 - current_load)
           | 3. Send dispatch request to top N candidates
           | 4. First to accept wins (sequential or parallel)
           | 5. If no acceptance in 30s, expand search radius
           v
+----------+----------+
|  Driver App         |
|  (accepts/rejects)  |
+---------------------+
```

**Driver Selection Scoring:**

```
Score = w1 * (1 / distance_km)
      + w2 * acceptance_rate
      + w3 * completion_rate
      + w4 * vehicle_suitability (bike for small orders, car for large)

Weights (tunable):
  w1 = 0.5   # proximity most important
  w2 = 0.2
  w3 = 0.2
  w4 = 0.1
```

**Acceptance Rate Management:**

- Drivers with acceptance rate < 70% receive fewer dispatch requests
- Rate tracked as exponential moving average over last 100 dispatches
- Very low acceptance rate → temporary suspension

### Order Batching (Multi-Drop)

```
Scenario: Two orders from same restaurant, dropped within 0.5 km of each other

Order A: Restaurant X -> Customer at 123 Main St
Order B: Restaurant X -> Customer at 125 Oak Ave (0.4 km from 123 Main)

Batching Decision:
  - Same restaurant pickup = zero extra travel to pickup
  - Drop-off detour < 2 km AND adds < 10 min = eligible to batch
  - Driver earns extra per-batch bonus
  - Both customers shown "batched delivery" with updated ETA

Route: Driver -> Restaurant X (pick up A+B) -> 123 Main St -> 125 Oak Ave
```

---

## 9. Deep Dive: ETA Prediction

### ETA Model Inputs

```
+---------------------------+
|      ETA Service          |
|  (ML Model + Rules)       |
+---------------------------+
| Inputs:                   |
|  - Restaurant prep time   |  <-- estimated_prep_minutes from restaurant
|  - Current prep workload  |  <-- active_orders count at restaurant
|  - Driver distance to     |  <-- from Redis GEO
|    restaurant             |
|  - Customer distance from |  <-- routing API (road distance, not crow-flies)
|    restaurant             |
|  - Historical traffic     |  <-- time-of-day + day-of-week patterns
|  - Real-time traffic      |  <-- Google Maps / HERE Traffic API
|  - Driver speed history   |  <-- avg speed from past deliveries by this driver
|  - Weather conditions     |  <-- weather API (rain slows delivery ~15%)
|  - Order complexity       |  <-- number of items (complex orders = more prep)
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

**ETA Update Triggers:**

1. Order accepted by restaurant (revise based on actual prep start)
2. Order marked ready (driver en route ETA becomes primary)
3. Every 60 seconds while driver en route (real-time traffic rerouting)
4. Driver deviates significantly from expected route
5. Traffic event detected on expected route

**ETA Accuracy Target: p90 within 5 minutes**

- Monitored per restaurant and per zone
- Restaurants with consistently inaccurate prep time self-reporting flagged for review

---

## 10. Deep Dive: Geospatial Indexing

### H3 Hexagonal Grid (Uber's approach)

```
World divided into hexagonal cells at multiple resolutions:

Resolution 7:  ~5.16 km avg edge length  (city zones)
Resolution 9:  ~0.17 km avg edge length  (neighborhood zones, used for surge pricing)
Resolution 11: ~25 m avg edge length     (driver-level precision, used for dispatch)

Driver Location -> H3 Cell ID

Benefits over geohash:
  - Equal-area cells (geohash rectangles vary in area near poles)
  - No shape distortion at boundaries
  - Hierarchical: resolution 7 contains 49 resolution 9 cells
  - Fast neighbor lookup for search expansion
```

**Redis Geospatial Storage:**

```
Key: drivers:geo
Type: Redis Sorted Set (ZADD with geohash score internally)

Commands:
  GEOADD drivers:geo -122.4194 37.7749 "driver:abc123"
  GEORADIUS drivers:geo -122.41 37.77 3 km ASC COUNT 20

Additional per-driver state:
  HSET driver:abc123 status online orderId "" lastSeen 1709301234
  EXPIRE driver:abc123 30  -- expire if no heartbeat in 30 seconds
```

**Location Update Pipeline:**

```
Driver App (every 3-4 sec)
    |
    | POST /v1/drivers/location
    v
+------------------+
| Location Service |
+------------------+
    |
    +---> GEOADD to Redis (primary)
    |
    +---> Publish to Kafka: driver.location (partitioned by driver_id)
    |
    +---> Consumers:
          - Dispatch Service (reads from Redis directly for low latency)
          - Order Tracking Service (fan-out to active customer WebSockets)
          - Driver Location History (async batch write to ClickHouse)
          - Fraud Detection (GPS spoofing check)
```

---

## 11. Deep Dive: Surge Pricing and Delivery Fee

### Dynamic Fee Calculation

```
+----------------------------+
|   Surge Pricing Engine     |
+----------------------------+
| Inputs per H3 zone (r=9):  |
|  - demand: orders/min      |
|  - supply: online drivers  |
|  - fulfillment_rate: %     |
|    orders fulfilled <5 min |
+----------------------------+
         |
         v
demand_supply_ratio = demand / max(supply, 1)

surge_multiplier:
  ratio < 1.0  -> 1.0x  (normal)
  ratio 1.0-1.5 -> 1.1x
  ratio 1.5-2.0 -> 1.3x
  ratio 2.0-3.0 -> 1.5x
  ratio > 3.0  -> 2.0x  (capped)

delivery_fee = base_fee * surge_multiplier + distance_component

base_fee: $1.99 - $2.99 depending on city
distance_component: $0.30/km over 2km threshold

Recalculated every 60 seconds per zone.
Stored in Redis: surge:zone:{h3CellId} -> multiplier (TTL 90s)
```

**Driver Incentives During Surge:**

- Boost pay: platform adds $1-3 per delivery in high-surge zones
- Shown to drivers on earnings map heat overlay
- Incentive zones recalculated every 5 minutes

---

## 12. Deep Dive: Real-Time Order Tracking

### Architecture

```
Driver App                   Order Tracking Service         Customer App
    |                                |                            |
    | POST /drivers/location         |                            |
    |------------------------------> |                            |
    |                                | 1. Update Redis GEO        |
    |                                | 2. Check active orders     |
    |                                |    for this driver         |
    |                                | 3. Fan-out location to     |
    |                                |    order's tracking topic  |
    |                                |                            |
    |                                | Kafka: order.tracking      |
    |                                | partition by orderId       |
    |                                |                            |
    |                                | Tracking WebSocket Server  |
    |                                | (sticky routing by orderId)|
    |                                |<---------------------------|
    |                                | wss://.../orders/{id}/track|
    |                                |                            |
    |                                | Push location update       |
    |                                |--------------------------->|
    |                                | { lat, lng, eta, status }  |
```

**WebSocket Connection Management:**

- Customer connects on order detail page
- Each WebSocket server handles ~50K concurrent connections
- Sticky sessions: orderId hashed to specific server via consistent hashing
- Heartbeat every 30 seconds; connection dropped if driver goes offline
- Fallback: SSE (Server-Sent Events) for browsers without WS support
- Mobile: long-polling fallback for restrictive networks

**Map Rendering:**

- Driver location smoothed with linear interpolation between updates (no jerky movement)
- Restaurant and customer pins pre-loaded; only driver position streams
- Map tiles served from CDN (not real-time streamed)

---

## 13. Deep Dive: Kitchen Display System (KDS)

```
+------------------+         +------------------+         +------------------+
|  Order Service   |         |  Restaurant App  |         | Driver App       |
|                  |         |  (KDS Tablet)    |         |                  |
+--------+---------+         +--------+---------+         +--------+---------+
         |                            |                            |
         | order.created              |                            |
         | (Kafka event)              |                            |
         v                            v                            |
+--------+----------------------------+                            |
|     KDS WebSocket / SSE Stream      |                            |
+--------+----------------------------+                            |
         |                                                         |
         | New order appears on kitchen screen                     |
         | Restaurant taps "Accept" + sets prep time               |
         |                                                         |
         | order.accepted event                                    |
         +-------> Dispatch service calculates driver arrival time |
         |         (driver should arrive ~prep_time minutes later) |
         |                                                         |
         | Chef prepares food...                                   |
         |                                                         |
         | Restaurant taps "Ready"                                 |
         |                                                         |
         | order.ready event -------> Driver notified:            |
         |                            "Food ready for pickup!"     |
         |                                                         |
         | order.picked_up event <--- Driver taps "Picked Up"      |
         |                                                         |
         | KDS removes order from active queue                     |
```

**KDS Features:**

- Orders sorted by estimated pickup time (earliest first)
- Color coding: green = ample time, yellow = pickup soon, red = driver waiting
- Prep timer shown in real-time per order
- Auto-accept mode: restaurant can enable auto-acceptance with fixed prep time
- Queue depth warning: alert when approaching `max_concurrent_orders`

---

## 14. Deep Dive: Payment Flow

```
                    CUSTOMER PAYMENT FLOW
+----------------------------------------------------------------+
|                                                                |
|  1. ORDER PLACEMENT                                            |
|     Customer submits order                                     |
|     -> Payment Service creates PaymentIntent (Stripe)          |
|     -> Authorize (hold) full amount on card                    |
|     -> Order created with status: authorized                   |
|                                                                |
|  2. ORDER DELIVERY                                             |
|     Driver marks delivered                                     |
|     -> Payment Service captures PaymentIntent                  |
|     -> Amount: subtotal + delivery_fee + tax + tip             |
|     -> Customer charged                                        |
|                                                                |
|  3. RESTAURANT PAYOUT                                          |
|     Scheduled job runs (T+1 business day or weekly):           |
|     payout = subtotal - platform_commission (30%)              |
|     -> Transfer to restaurant's bank via Stripe Connect        |
|                                                                |
|  4. DRIVER PAYOUT                                             |
|     Daily or on-demand:                                        |
|     driver_pay = delivery_fee_portion + per_km_rate + tip      |
|     -> Transfer to driver's bank via Stripe Connect            |
|                                                                |
+----------------------------------------------------------------+

     PAYMENT STATE DIAGRAM

  [pending] -> [authorized] -> [captured] -> [paid_out]
       |                           |
       v                           v
   [failed]                   [refunded]

  Refund cases:
  - Restaurant rejects order: full refund
  - Order cancelled pre-pickup: full refund
  - Delivery issue: partial or full refund (CS decision)
  - Wrong item delivered: item credit or refund
```

**Idempotency:**

- All payment operations use idempotency keys: `payment:{orderId}:{action}`
- Prevents duplicate charges on retries

---

## 15. Deep Dive: Rating and Review System

### Two-Way Rating Flow

```
After delivery:
+------------------------+
|  Customer rates:       |
|  - Restaurant (1-5)    |
|  - Driver (1-5)        |
|  - Optional comment    |
+------------------------+
         |
         v
+------------------------+         +------------------------+
|  Restaurant Rating     |         |  Driver Rating         |
|  Aggregation           |         |  Aggregation           |
|  (moving avg, min 10)  |         |  (moving avg, min 5)   |
+------------------------+         +------------------------+

After delivery:
+------------------------+
|  Driver rates:         |
|  - Customer (1-5)      |
|  - Tip quality (impl.) |
+------------------------+
         |
         v
+------------------------+
|  Customer Rating       |
|  (affects future       |
|   driver willingness   |
|   to accept orders)    |
+------------------------+
```

**Rating Impact Rules:**

- Restaurant rating < 3.5 for 30 days: review team notified, potential delisting
- Driver rating < 4.0 for 50 deliveries: additional training required
- Driver rating < 3.5: account deactivation review
- Customer rating < 3.0: low-priority in driver dispatch queue

**Review Moderation:**

- Text reviews pass through content moderation (profanity filter, hate speech detector)
- Photo reviews (food photos) stored in S3, served via CDN
- Restaurants can respond to reviews (public response, moderated)

---

## 16. Deep Dive: Fraud Detection

### Fraud Vectors and Mitigations

```
+--------------------+----------------------------+---------------------------+
| Fraud Type         | Detection Signal           | Mitigation                |
+--------------------+----------------------------+---------------------------+
| Fake orders        | - New account + high value | Manual review gate        |
| (chargeback fraud) | - VPN/proxy detected       | Device fingerprinting     |
|                    | - Address mismatch         | Velocity check            |
+--------------------+----------------------------+---------------------------+
| Promo abuse        | - Same device, new account | Device ID linking         |
|                    | - Same address, new email  | Phone verification        |
|                    | - Promo usage velocity     | One promo per device      |
+--------------------+----------------------------+---------------------------+
| GPS spoofing       | - Location jumps > 200 mph | Physics-based validation  |
| (driver fraud)     | - Driver "delivers" but    | Bluetooth/NFC confirmation|
|                    |   customer never received  | Accelerometer cross-check |
|                    | - Location at home not     | Pattern analysis          |
|                    |   delivery address         |                           |
+--------------------+----------------------------+---------------------------+
| Restaurant fraud   | - Excessive cancellations  | Cancel rate monitoring    |
|                    | - Wrong items sent         | Refund pattern analysis   |
|                    | - Prep time inflation      | Actual vs reported timing |
+--------------------+----------------------------+---------------------------+
```

**GPS Spoofing Detection:**

```python
def detect_gps_spoofing(driver_id, new_location, new_timestamp):
    last = get_last_location(driver_id)
    if not last:
        return False

    distance_km = haversine(last.location, new_location)
    time_elapsed_hours = (new_timestamp - last.timestamp).total_seconds() / 3600
    speed_kmh = distance_km / max(time_elapsed_hours, 0.001)

    if speed_kmh > 200:  # Impossible by road vehicle
        flag_for_review(driver_id, "IMPOSSIBLE_SPEED", speed_kmh)
        return True

    return False
```

**Promo Abuse Detection:**

- Redis HyperLogLog tracks distinct phone numbers per device ID
- Rule: same device → same phone → max 1 "first order" promo
- ML model scores promo redemption for anomaly (trained on labeled abuse cases)

---

## 17. Deep Dive: Peak Hour Handling

### Queue-Based Order Ingestion

```
Normal Traffic:
Customer -> API -> Order Service -> PostgreSQL (direct write)

Peak Traffic (>80% capacity):
Customer -> API -> Order Queue (Kafka/SQS) -> Order Workers -> PostgreSQL

+------------------+
| Order Intake API |
| (always fast)    |  <- Returns "Order received, processing..."
+--------+---------+
         |
         | Enqueue to Kafka: orders.incoming
         v
+------------------+
| Order Worker Pool|
| (auto-scaling)   |
+--------+---------+
         |
         | Dequeue and process
         v
+------------------+
| PostgreSQL       |
| (write capacity  |
|  scaled up)      |
+------------------+
```

**Restaurant Capacity Management:**

```
When a restaurant hits max_concurrent_orders:

1. Order Service detects capacity = full
2. New orders for this restaurant enter a "pending" queue
3. Show customer: "Restaurant is busy. Your order is queued."
4. When a restaurant order is delivered, capacity slot freed
5. Next queued order dispatched to restaurant
6. Customer notified of actual acceptance

Redis key: restaurant:capacity:{restaurantId}
  -> Current count (INCR on accept, DECR on delivered/cancelled)
  -> Max from restaurant settings

Queue key: restaurant:order_queue:{restaurantId}
  -> LPUSH orderId
  -> RPOP when slot available
```

**Driver Incentives During Peak:**

- Surge zone shown on driver map as heat overlay
- Zone-specific bonuses: "$2 extra per delivery in Downtown 5-8pm"
- Guaranteed minimum earnings: "Earn at least $25/hr in this zone"
- Incentives funded by increased delivery fees from customers

---

## 18. Deep Dive: Promotions Engine

### Promo Validation Flow

```
+------------------+          +---------------------+
| Customer submits |          | Promotions Service  |
| promo code       +--------> |                     |
+------------------+          | 1. Lookup code      |
                              |    (Redis cache)    |
                              | 2. Validate rules:  |
                              |    - Not expired    |
                              |    - Min order met  |
                              |    - Usage limit    |
                              |    - First order?   |
                              |    - Restaurant?    |
                              | 3. Check user       |
                              |    eligibility      |
                              |    (used before?)   |
                              | 4. Return discount  |
                              |    calculation      |
                              +---------------------+
```

**Promo Types:**

| Type            | Example             | Logic                                       |
| --------------- | ------------------- | ------------------------------------------- |
| `percent_off`   | 20% off             | `discount = cart_subtotal * 0.20`           |
| `flat_off`      | $5 off $20+         | `if subtotal >= min: discount = flat_value` |
| `free_delivery` | Free delivery       | `discount = delivery_fee`                   |
| `bogo`          | Buy 1 get 1 free    | `discount = cheapest_item_price`            |
| `first_order`   | 50% off first order | `check user.total_orders == 0`              |

**Atomic Usage Increment:**

```lua
-- Redis Lua script for atomic promo use
local current = redis.call('HINCRBY', KEYS[1], 'used_count', 1)
local max = tonumber(redis.call('HGET', KEYS[1], 'max_uses'))
if max and current > max then
    redis.call('HINCRBY', KEYS[1], 'used_count', -1)
    return 0  -- promo exhausted
end
return 1  -- success
```

---

## 19. Scaling Strategy

### Database Scaling

```
PostgreSQL Scaling:
+---------------------------------------------+
| Primary (writes)                             |
|   - Orders, payments, ratings                |
+--------+------------------------------------+
         |
         | Streaming replication
         v
+--------+--------+  +--------+--------+
| Read Replica 1  |  | Read Replica 2  |
| (order queries) |  | (analytics)     |
+-----------------+  +-----------------+

Sharding strategy for orders table:
  - Shard by customer_id (hash partitioning)
  - 16 logical shards, 4 physical servers (4 shards each)
  - Shard routing via application-level lookup table
  - Cross-shard queries (e.g. restaurant analytics) via ClickHouse

Restaurant + menu data:
  - Read-heavy; aggressive caching in Redis (TTL 5 min)
  - CDN cache for public menu pages (TTL 1 min, invalidated on update)
```

### Driver Location Scaling

```
125K-140K driver location updates/sec challenge (500K online drivers @ 1 update/4s):
  - Partition driver IDs / H3 regions across 64 Redis shards
  - Each shard tracks ~7,800 drivers (~2,200 GEOADD ops/sec)
  - Location writes: GEOADD (O(log N))
  - Geo query: GEORADIUS scoped to 1-3 shards based on area

Alternative for extreme scale:
  - Dedicated time-series DB (Apache Druid, InfluxDB) for location history
  - In-memory grid (custom or Redis Cluster) for real-time positions
```

### Service Scaling

```
Order Service:
  - Stateless; scale horizontally
  - 10 pods normally, auto-scale to 50 at peak
  - CPU-based HPA (Kubernetes)

Dispatch Service:
  - Stateful only for in-flight dispatch tracking (Redis)
  - Scale horizontally; partition by geo region
  - Each instance handles assigned set of H3 zones

WebSocket (Tracking) Service:
  - Sticky sessions via consistent hashing on orderId
  - Each pod: 50K connections max
  - 1M concurrent users -> 20 pods minimum
  - Connection metadata (orderId -> pod) stored in Redis
```

### Caching Strategy

| Data                      | Cache     | TTL    | Invalidation                |
| ------------------------- | --------- | ------ | --------------------------- |
| Restaurant list by area   | Redis     | 60 sec | On restaurant status change |
| Menu for restaurant       | Redis     | 5 min  | On menu item update         |
| Driver locations          | Redis GEO | 10 sec | Continuous GEOADD           |
| Surge multiplier per zone | Redis     | 90 sec | Recalculated every 60s      |
| Promo code details        | Redis     | 5 min  | On promo update             |
| User session              | Redis     | 24 hrs | On logout                   |
| ETA prediction            | Redis     | 30 sec | On state change             |

---

## 20. Trade-offs

| Decision                                         | Choice                                               | Trade-off                                                             |
| ------------------------------------------------ | ---------------------------------------------------- | --------------------------------------------------------------------- |
| **Consistency vs. Availability** for order state | Strong consistency (PostgreSQL + optimistic locking) | Slightly higher latency; zero lost state transitions                  |
| **Driver location storage**                      | Redis GEO (not PostgreSQL)                           | Lose ACID guarantees; gain 10x throughput                             |
| **ETA calculation**                              | Hybrid (rules + ML) vs. pure ML                      | Rules are explainable and fast; ML more accurate but opaque           |
| **Dispatch: sequential vs. parallel**            | Parallel offer to top 3 drivers                      | More reliable acceptance; first-mover advantage avoids wait           |
| **Order queue at peak**                          | Async queue vs. direct write                         | Slightly delayed confirmation; prevents database overload             |
| **Payment capture timing**                       | On delivery (not on placement)                       | Protects customer; increases chargeback risk window                   |
| **Batching deliveries**                          | Opt-in batching based on route efficiency            | Improves driver economics; increases customer delivery time           |
| **Geospatial system**                            | H3 (Uber) vs. Geohash                                | H3 equal-area better for surge zones; geohash simpler to implement    |
| **WebSocket vs. polling**                        | WebSocket for tracking                               | Lower latency, higher infra cost; polling simpler for low-scale       |
| **Restaurant payout timing**                     | T+1 or weekly batch                                  | Weekly reduces transaction costs; daily improves restaurant cash flow |

---

## 21. Common Interview Follow-ups

**Q: How do you handle a restaurant that suddenly closes mid-order (fire, emergency)?**

A: The restaurant app triggers `PUT /restaurant/status { isOpen: false, acceptingOrders: false }`. Active orders in `placed` or `accepted` state are automatically cancelled with full refunds. Orders in `preparing` or `ready` state trigger a customer notification and CS escalation — the platform may offer a full refund plus a credit. Kafka event `restaurant.emergency_close` triggers downstream notification flows.

**Q: What happens if a driver disappears mid-delivery (phone dies, GPS lost)?**

A: We detect via heartbeat timeout — if no location update for > 60 seconds on an active delivery, we alert operations. After 3 minutes with no response, the system attempts re-dispatch of a new driver to the restaurant (if food not yet picked up) or marks the delivery as an exception for CS resolution. Driver account flagged for review.

**Q: How do you prevent two customers from getting the same driver assigned simultaneously?**

A: The dispatch service uses an atomic Redis `SET driver:{driverId}:assigned orderId NX EX 60` (set if not exists). Only one assignment succeeds. Failed assignments trigger the next candidate in the ranked list. The lock expires in 60 seconds, releasing the driver if no confirmation arrives (e.g., driver rejected the request).

**Q: How do you ensure order items aren't sold when a restaurant marks them unavailable mid-order?**

A: At order placement time, item availability is checked and a snapshot of price/name is stored in `order_items`. After order placement, the stored snapshot is canonical — even if the restaurant marks the item unavailable, the in-progress order is not affected. The unavailability only gates new orders from including that item.

**Q: How do you handle promotions that are being abused at massive scale (flash abuse)?**

A: Rate limiting per user ID + per device fingerprint. Lua script atomic counter in Redis prevents race conditions. ML model score gates high-risk redemptions for manual review. Device fingerprinting ties new accounts to existing abuser devices. Velocity rules: max 3 promo code validations per user per hour.

**Q: How does the ETA update when traffic suddenly worsens?**

A: The ETA Service subscribes to real-time traffic events from a third-party API (Google Maps Directions API or HERE Traffic). On significant route change (travel time increase >10%), it recomputes ETA and publishes an `order.eta_updated` event to Kafka. The tracking WebSocket service pushes the new ETA to the customer app within 2 seconds. ETA history is logged for ML model retraining.

**Q: How would you scale to 10x the current load?**

A: Horizontally scale Order Service and Dispatch Service pods. Shard Redis cluster for driver locations from 16 to 64 nodes. Shard PostgreSQL orders table from 4 to 16 physical servers. Move ETA computation to a dedicated cluster with GPU support for ML inference. Add regional deployments (multi-region active-active for reads, active-passive for writes). Deploy CDN pop closer to customers to reduce API gateway latency.

**Q: How do you compute restaurant ETAs for the browse page (before an order is placed)?**

A: For the browse/discovery phase, ETAs are approximated using:

1. Restaurant's `avg_prep_minutes`
2. Crow-flies distance from customer to restaurant (adjusted by road_factor = 1.3)
3. Estimated driver pickup delay based on zone driver supply
4. This approximate ETA is cached per zone (not per user) in Redis (TTL 2 minutes)
5. It is not the same precision as the post-order ETA computed with an actual assigned driver

**Q: How do you handle refunds for a partial order (one item missing)?**

A: Customer reports via app → CS or automated flow checks claim plausibility (photo evidence optional). Refund amount = missing item price + proportional tax. Issued via Stripe refund API within 24 hours. Restaurant's performance metrics updated: `missing_item_rate`. High rates trigger quality review. Driver not penalized unless delivery tampering is suspected (GPS shows stop-and-go inconsistent with delivery).

**Q: What are the consistency guarantees across the distributed components?**

A: Order state machine uses strong consistency (PostgreSQL with optimistic locking). Driver location is eventually consistent — Redis may lag up to 3 seconds. Payment uses external strong consistency from Stripe. Menu availability is eventually consistent — Redis overrides lag up to 60 seconds before PostgreSQL sync. The system prioritizes availability and partition tolerance for reads (browse, menu) and consistency for writes (order placement, payment, state transitions).

---

## 22. System Architecture — Detailed Component View

```html preview title="System Architecture — Detailed Component View"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>System Architecture — Detailed Component View</title>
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
    <h1>System Architecture — Detailed Component View</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1224 716" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-2-2-title 30-food-delivery-2-2-desc">
        <title id="30-food-delivery-2-2-title">System Architecture — Detailed Component View</title>
        <desc id="30-food-delivery-2-2-desc">Architecture diagram for 22. System Architecture — Detailed Component View illustrating relationships across CUSTOMER JOURNEY Browse -&gt; Add to Cart -&gt; Checkout -&gt; Track -&gt; Receive -&gt; Rate, Browse &amp; Search Service Elastic</desc>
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

## 23. Monitoring and Observability

### Key Metrics

**Business Metrics (real-time dashboards):**

- Orders per minute, region breakdown
- Order fulfillment rate (% successfully delivered)
- Average delivery time vs. ETA
- Driver utilization rate (% time drivers are busy)
- Restaurant acceptance rate
- Customer satisfaction score (CSAT from ratings)

**Infrastructure Metrics:**

- Order placement p50/p95/p99 latency
- Driver location update lag (freshness)
- Dispatch latency (time from order placed to driver assigned)
- WebSocket connection count and drop rate
- Kafka consumer lag per topic/partition
- Redis memory utilization and eviction rate

**Alerting Rules:**

```
- Order fulfillment rate < 95% for 5 minutes -> PagerDuty alert
- Driver assignment p99 > 60 seconds -> Auto-scale dispatch service
- Kafka consumer lag > 10K messages -> Scale consumer group
- Redis eviction rate > 0 -> Scale Redis cluster
- Payment failure rate > 1% -> Alert payment team
- Any order stuck in state > 30 minutes -> CS escalation queue
```

### Distributed Tracing

- Every order request tagged with `traceId` propagated across all services
- Jaeger or Datadog APM for cross-service trace visualization
- Trace sampling: 100% for errors, 5% for successful requests
- Enables root cause analysis: "Why was this specific order slow?"
