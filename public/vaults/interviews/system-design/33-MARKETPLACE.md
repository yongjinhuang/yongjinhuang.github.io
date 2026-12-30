# Design a Marketplace Platform (Airbnb / Etsy / eBay)

---

## 1. Requirements Clarification

### Functional Requirements

| #   | Requirement            | Description                                                                                       |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------- |
| 1   | Listing Management     | Sellers create, update, and deactivate listings with photos, descriptions, pricing, and inventory |
| 2   | Search and Discovery   | Buyers search and browse listings by keyword, category, location, price range, and filters        |
| 3   | Buyer-Seller Messaging | Direct communication between buyer and seller before/after purchase                               |
| 4   | Transaction Flow       | Buyer pays → funds held in escrow → seller ships → buyer confirms → funds released                |
| 5   | Reviews and Ratings    | Bilateral post-transaction reviews; buyer rates seller and seller rates buyer                     |
| 6   | Trust and Safety       | Identity verification, fraud detection, and content moderation                                    |
| 7   | Dispute Resolution     | Buyer/seller protection policies, mediation workflow, chargebacks                                 |
| 8   | Commission and Fees    | Platform take rate deducted at transaction settlement                                             |
| 9   | Seller Analytics       | Dashboard with views, clicks, conversion rate, and revenue metrics                                |
| 10  | Notifications          | Order updates, messages, review requests, payout confirmations                                    |
| 11  | Multi-Currency         | Support cross-border transactions with currency conversion                                        |
| 12  | Cold Start             | Bootstrap supply and demand in new categories or geographies                                      |

### Non-Functional Requirements

| #   | Requirement              | Target                                                           |
| --- | ------------------------ | ---------------------------------------------------------------- |
| 1   | Search latency           | < 200ms (p95)                                                    |
| 2   | Transaction processing   | < 1 second end-to-end                                            |
| 3   | Availability             | 99.99% (< 53 minutes downtime/year)                              |
| 4   | Double-charge rate       | Zero (idempotent payments)                                       |
| 5   | Listing write latency    | < 500ms for create/update                                        |
| 6   | Message delivery latency | < 2 seconds                                                      |
| 7   | Fraud detection latency  | < 500ms (inline, pre-auth)                                       |
| 8   | Consistency              | Strong for transactions; eventual for analytics and search index |
| 9   | Durability               | Zero lost orders (at-least-once processing with idempotency)     |
| 10  | Data retention           | 7 years for financial records; 90 days for message logs          |

### Scale Estimates

```
Listings:                  50,000,000 active listings
Buyers:                    20,000,000 registered buyers
Sellers:                   2,000,000 registered sellers
Daily transactions:        1,000,000 transactions/day
Peak transactions:         ~50 transactions/sec (10x baseline during sales)
Search queries:            50,000,000 queries/day = ~580 QPS average; 3,000 QPS peak
Messages:                  5,000,000 messages/day
Reviews:                   500,000 new reviews/day
```

### Back-of-Envelope Calculations

**Transaction Write Throughput:**

```
1M transactions/day / 86,400 sec = ~12 transactions/sec baseline
Peak factor: 5x = ~60 transactions/sec
Each transaction: ~8 state transitions (CREATED → PAID → ESCROWED → SHIPPED → DELIVERED → RELEASED)
Total writes: ~480 state writes/sec at peak
```

**Storage Estimates:**

```
Listing record:            ~5 KB (text fields, metadata)
Listing photos:            ~10 photos * 500 KB (compressed) = 5 MB per listing
50M listings text:         50M * 5 KB = 250 GB (relational DB)
50M listings photos:       50M * 5 MB = 250 TB (object storage, CDN-served)
Transaction record:        ~2 KB
1M tx/day * 2 KB:          ~2 GB/day; 730 GB/year
Message record:            ~500 bytes
5M msgs/day * 500 B:       ~2.5 GB/day
Review record:             ~1 KB
500K reviews/day * 1 KB:   ~500 MB/day
```

**Search Index:**

```
50M listings * 5 KB text = 250 GB raw
Inverted index (3x amplification) = ~750 GB in Elasticsearch
Index updates: 200K listing changes/day = ~2 writes/sec
```

**Bandwidth:**

```
Search response (50 results * 500 bytes): 25 KB/response
580 QPS * 25 KB = ~14.5 MB/sec outbound from search service
Image serving via CDN: 1M sessions/day * 50 image views * 50 KB = ~2.5 TB/day served by CDN
```

---

## 2. API Design

### Listing API

```
POST   /v1/listings
       Body: { title, description, price, currency, categoryId, condition, quantity,
               location: { country, city, postalCode }, attributes: { key: value },
               shippingOptions: [{ carrier, method, price, estimatedDays }] }
       Response: { listingId, status: "draft", qualityScore, createdAt }

PATCH  /v1/listings/{listingId}
       Body: { price?, title?, description?, quantity?, status? }
       Response: { listingId, updatedAt, qualityScore }

GET    /v1/listings/{listingId}
       Response: { id, title, description, price, currency, seller: { id, displayName,
                   rating, reviewCount }, images: [url], attributes, shippingOptions,
                   views, watchlistCount, status, createdAt }

DELETE /v1/listings/{listingId}
       Response: 204 No Content

POST   /v1/listings/{listingId}/images
       Body: multipart/form-data with image files
       Response: { images: [{ id, url, order }] }
```

### Search API

```
GET    /v1/search?q=&category=&minPrice=&maxPrice=&condition=&location=&radius=
              &sortBy=relevance|price_asc|price_desc|newest&page=&limit=
       Response: {
         total: 124500,
         page: 1,
         limit: 48,
         results: [{
           listingId, title, price, currency, thumbnailUrl, condition,
           sellerRating, location, shippingOptions, isPromoted
         }],
         facets: {
           categories: [{ id, name, count }],
           priceRanges: [{ min, max, count }],
           conditions: [{ value, count }]
         }
       }

GET    /v1/recommendations?userId=&context=homepage|listing|cart&limit=
       Response: { recommendations: [{ listingId, title, price, thumbnailUrl, reason }] }
```

### Transaction API

```
POST   /v1/orders
       Body: { listingId, quantity, shippingOptionId, buyerAddressId, paymentMethodId,
               promoCode?, idempotencyKey }
       Response: { orderId, status: "PENDING_PAYMENT", totalAmount, breakdown: {
                    itemPrice, shippingFee, tax, platformFee, total }, paymentIntentId }

GET    /v1/orders/{orderId}
       Response: { orderId, status, listing, buyer, seller, amounts, timeline: [
                   { status, timestamp, actor }], trackingNumber?, estimatedDelivery? }

POST   /v1/orders/{orderId}/confirm-receipt
       Body: { satisfied: true, notes? }
       Response: { orderId, status: "COMPLETED", payoutScheduled: true }

POST   /v1/orders/{orderId}/dispute
       Body: { reason: "ITEM_NOT_RECEIVED|NOT_AS_DESCRIBED|OTHER", description,
               evidenceUrls: [] }
       Response: { disputeId, status: "OPEN", resolutionDeadline }
```

### Review API

```
POST   /v1/reviews
       Body: { orderId, targetType: "BUYER|SELLER", rating: 1-5, comment,
               aspects: { communication: 1-5, accuracy: 1-5, shipping: 1-5 } }
       Response: { reviewId, status: "PENDING_PUBLICATION", publishAt }

GET    /v1/users/{userId}/reviews?role=seller|buyer&page=&limit=
       Response: { averageRating, totalCount, reviews: [{ id, rating, comment,
                   reviewer: { id, displayName }, createdAt, aspects }] }
```

### Messaging API

```
POST   /v1/conversations
       Body: { listingId, recipientId, message }
       Response: { conversationId, messageId, createdAt }

POST   /v1/conversations/{conversationId}/messages
       Body: { content, attachments?: [{ type, url }] }
       Response: { messageId, createdAt, redactedContent }

GET    /v1/conversations?page=&limit=
       Response: { conversations: [{ id, listing, participant, lastMessage,
                   unreadCount, updatedAt }] }

GET    /v1/conversations/{conversationId}/messages?page=&limit=
       Response: { messages: [{ id, senderId, content, attachments, sentAt, readAt }] }
```

### Seller Analytics API

```
GET    /v1/seller/analytics/summary?period=7d|30d|90d
       Response: { views: 12400, clicks: 3200, orders: 145, revenue: 8750.00,
                   conversionRate: 0.045, avgOrderValue: 60.34,
                   topListings: [{ listingId, title, revenue, orders }] }

GET    /v1/seller/analytics/listings/{listingId}?period=
       Response: { views, watchlists, orders, revenue, viewsByDay: [...],
                   searchImpressions, searchClickRate }
```

---

## 3. Data Model

### Core Tables

```sql
-- Sellers and buyers share the users table
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  display_name  VARCHAR(100) NOT NULL,
  avatar_url    TEXT,
  role          VARCHAR(20) NOT NULL DEFAULT 'BUYER', -- BUYER, SELLER, BOTH, ADMIN
  status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, BANNED
  kyc_status    VARCHAR(20) NOT NULL DEFAULT 'UNVERIFIED', -- UNVERIFIED, PENDING, VERIFIED
  kyc_level     SMALLINT NOT NULL DEFAULT 0, -- 0=none, 1=email, 2=phone, 3=id_doc
  country_code  CHAR(2),
  timezone      VARCHAR(50),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE seller_profiles (
  user_id           UUID PRIMARY KEY REFERENCES users(id),
  shop_name         VARCHAR(150) UNIQUE NOT NULL,
  shop_description  TEXT,
  policies          JSONB,             -- return policy, shipping policy
  avg_rating        NUMERIC(3,2),
  review_count      INT DEFAULT 0,
  total_sales       INT DEFAULT 0,
  gmv               NUMERIC(14,2) DEFAULT 0,
  response_rate     NUMERIC(5,2),      -- % of messages replied within 24h
  ship_on_time_rate NUMERIC(5,2),
  tier              VARCHAR(20) DEFAULT 'STANDARD', -- STANDARD, TOP_RATED, POWER
  payout_account_id UUID,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
  id          INT PRIMARY KEY,
  parent_id   INT REFERENCES categories(id),
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(100) UNIQUE NOT NULL,
  path        TEXT NOT NULL,           -- e.g. /electronics/phones/smartphones
  depth       SMALLINT NOT NULL,
  is_leaf     BOOLEAN NOT NULL DEFAULT FALSE,
  attributes  JSONB                    -- allowed attributes for this category
);

CREATE TABLE listings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id       UUID NOT NULL REFERENCES users(id),
  category_id     INT NOT NULL REFERENCES categories(id),
  title           VARCHAR(200) NOT NULL,
  description     TEXT,
  condition       VARCHAR(20) NOT NULL, -- NEW, LIKE_NEW, GOOD, FAIR, POOR
  price           NUMERIC(12,2) NOT NULL,
  currency        CHAR(3) NOT NULL DEFAULT 'USD',
  quantity        INT NOT NULL DEFAULT 1,
  quantity_sold   INT NOT NULL DEFAULT 0,
  status          VARCHAR(20) NOT NULL DEFAULT 'DRAFT', -- DRAFT, ACTIVE, PAUSED, SOLD, DELETED
  quality_score   NUMERIC(5,2),        -- 0-100, computed by listing quality service
  is_promoted     BOOLEAN DEFAULT FALSE,
  location_country CHAR(2),
  location_city    VARCHAR(100),
  location_postal  VARCHAR(20),
  attributes      JSONB,               -- category-specific attributes
  view_count      INT DEFAULT 0,
  watchlist_count INT DEFAULT 0,
  search_rank     NUMERIC(10,4),       -- precomputed for sorting
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at    TIMESTAMPTZ
);

CREATE INDEX idx_listings_seller ON listings(seller_id);
CREATE INDEX idx_listings_category ON listings(category_id);
CREATE INDEX idx_listings_status ON listings(status);
CREATE INDEX idx_listings_price ON listings(price);
CREATE INDEX idx_listings_created ON listings(created_at DESC);

CREATE TABLE listing_images (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id  UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  cdn_url     TEXT,
  display_order SMALLINT NOT NULL DEFAULT 0,
  width       INT,
  height      INT,
  size_bytes  INT,
  is_primary  BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE shipping_options (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  carrier         VARCHAR(50),
  method          VARCHAR(50) NOT NULL, -- STANDARD, EXPEDITED, OVERNIGHT, FREE
  price           NUMERIC(8,2) NOT NULL,
  estimated_days_min SMALLINT,
  estimated_days_max SMALLINT,
  ships_from_country CHAR(2),
  ships_to_countries TEXT[]            -- NULL means worldwide
);

-- Orders / Transactions
CREATE TABLE orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id          UUID NOT NULL REFERENCES users(id),
  seller_id         UUID NOT NULL REFERENCES users(id),
  listing_id        UUID NOT NULL REFERENCES listings(id),
  quantity          INT NOT NULL DEFAULT 1,
  item_price        NUMERIC(12,2) NOT NULL,
  shipping_fee      NUMERIC(8,2) NOT NULL DEFAULT 0,
  tax_amount        NUMERIC(8,2) NOT NULL DEFAULT 0,
  platform_fee      NUMERIC(8,2) NOT NULL,
  total_amount      NUMERIC(12,2) NOT NULL,
  seller_payout     NUMERIC(12,2) NOT NULL,
  currency          CHAR(3) NOT NULL,
  exchange_rate     NUMERIC(10,6) DEFAULT 1.0,
  status            VARCHAR(30) NOT NULL DEFAULT 'CREATED',
  -- CREATED, PENDING_PAYMENT, PAID, ESCROWED, SHIPPED,
  -- DELIVERED, COMPLETED, DISPUTED, REFUNDED, CANCELLED
  shipping_option_id UUID REFERENCES shipping_options(id),
  buyer_address_id   UUID,
  tracking_number    VARCHAR(100),
  carrier            VARCHAR(50),
  shipped_at         TIMESTAMPTZ,
  delivered_at       TIMESTAMPTZ,
  receipt_confirmed_at TIMESTAMPTZ,
  auto_release_at    TIMESTAMPTZ,      -- auto-release escrow after N days
  payment_intent_id  TEXT UNIQUE,      -- Stripe / payment gateway reference
  idempotency_key    TEXT UNIQUE,
  notes              TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_buyer ON orders(buyer_id);
CREATE INDEX idx_orders_seller ON orders(seller_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_listing ON orders(listing_id);

CREATE TABLE order_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES orders(id),
  status      VARCHAR(30) NOT NULL,
  actor_id    UUID,
  actor_type  VARCHAR(20), -- BUYER, SELLER, SYSTEM, SUPPORT
  metadata    JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Escrow / Payouts
CREATE TABLE escrow_accounts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID UNIQUE NOT NULL REFERENCES orders(id),
  amount          NUMERIC(12,2) NOT NULL,
  currency        CHAR(3) NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'HOLDING',
  -- HOLDING, RELEASED, REFUNDED, PARTIALLY_REFUNDED
  held_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  release_at      TIMESTAMPTZ,
  released_amount NUMERIC(12,2),
  provider_ref    TEXT             -- payment provider escrow reference
);

CREATE TABLE payouts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id         UUID NOT NULL REFERENCES users(id),
  amount            NUMERIC(12,2) NOT NULL,
  currency          CHAR(3) NOT NULL,
  status            VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  -- PENDING, PROCESSING, COMPLETED, FAILED
  source_order_ids  UUID[],
  payout_account_id UUID,
  provider_ref      TEXT,
  scheduled_at      TIMESTAMPTZ,
  processed_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Reviews
CREATE TABLE reviews (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      UUID NOT NULL REFERENCES orders(id),
  reviewer_id   UUID NOT NULL REFERENCES users(id),
  reviewee_id   UUID NOT NULL REFERENCES users(id),
  reviewee_type VARCHAR(10) NOT NULL, -- SELLER, BUYER
  rating        SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment       TEXT,
  aspects       JSONB,               -- { communication, accuracy, shipping }
  status        VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  -- PENDING, PUBLISHED, HIDDEN, FLAGGED
  fraud_score   NUMERIC(5,2),
  published_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_id, reviewer_id)
);

CREATE INDEX idx_reviews_reviewee ON reviews(reviewee_id, status);

-- Disputes
CREATE TABLE disputes (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id            UUID NOT NULL REFERENCES orders(id),
  claimant_id         UUID NOT NULL REFERENCES users(id),
  respondent_id       UUID NOT NULL REFERENCES users(id),
  reason              VARCHAR(50) NOT NULL,
  description         TEXT NOT NULL,
  evidence_urls       TEXT[],
  status              VARCHAR(30) NOT NULL DEFAULT 'OPEN',
  -- OPEN, AWAITING_SELLER_RESPONSE, UNDER_REVIEW, RESOLVED_BUYER,
  -- RESOLVED_SELLER, ESCALATED, CLOSED
  resolution          VARCHAR(30),
  resolution_notes    TEXT,
  assigned_agent_id   UUID,
  response_deadline   TIMESTAMPTZ NOT NULL,
  resolved_at         TIMESTAMPTZ,
  refund_amount       NUMERIC(12,2),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Messaging
CREATE TABLE conversations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      UUID REFERENCES listings(id),
  order_id        UUID REFERENCES orders(id),
  participant_ids UUID[] NOT NULL,
  last_message_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE messages (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id   UUID NOT NULL REFERENCES conversations(id),
  sender_id         UUID NOT NULL REFERENCES users(id),
  content           TEXT NOT NULL,
  redacted_content  TEXT,             -- PII-redacted version for audit logs
  attachments       JSONB,
  is_redacted       BOOLEAN DEFAULT FALSE,
  sent_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at           TIMESTAMPTZ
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
      max-width: 1104px;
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
    svg { display: block; width: 100%; min-width: 1104px; }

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
      <svg viewBox="0 0 1104 1228" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-marketplace-0-0-title 33-marketplace-0-0-desc">
        <title id="33-marketplace-0-0-title">High-Level Architecture</title>
        <desc id="33-marketplace-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Web (Next.js), iOS / Android, Seller Dashboard, CDN / API Gateway TLS termination, DDoS, rate limiting, JWT auth and 15 related compon</desc>
        <defs>
          <pattern id="33-marketplace-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-marketplace-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-marketplace-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-marketplace-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-marketplace-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-marketplace-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 360,112 V 124 Q 360,132 368,132 H 498 Q 506,132 506,140 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 556,112 V 145 Q 556,148 553,148 H 553 Q 550,148 550,151 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 744,112 V 156 Q 744,164 736,164 H 602 Q 594,164 594,172 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 546,292 V 312 H 542 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 489,420 V 432 Q 489,440 481,440 H 148 Q 140,440 140,448 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 521,420 V 448 Q 521,456 513,456 H 340 Q 332,456 332,464 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 553,420 V 464 Q 553,472 545,472 H 544 Q 536,472 536,480 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 585,420 V 480 Q 585,488 593,488 H 740 Q 748,488 748,496 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 617,420 V 496 Q 617,504 625,504 H 742 a 6,6 0 0,1 12,0 H 944 Q 952,504 952,512 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 144,612 V 624 Q 144,632 152,632 H 489 Q 497,632 497,640 V 708" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-marketplace-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 336,612 V 640 Q 336,648 344,648 H 491 a 6,6 0 0,1 12,0 H 544 Q 552,648 552,656 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 532,612 V 656 Q 532,664 540,664 H 546 a 6,6 0 0,1 12,0 H 599 Q 607,664 607,672 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 479,792 V 804 Q 479,812 471,812 H 164 Q 156,812 156,820 V 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 160,984 V 996 Q 160,1004 168,1004 H 342 Q 350,1004 350,1012 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,792 V 820 Q 515,828 507,828 H 352 Q 344,828 344,836 V 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 356,984 V 1012 Q 356,1020 364,1020 H 552 Q 560,1020 560,1028 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 552,792 V 836 Q 552,844 544,844 H 536 Q 528,844 528,852 V 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 540,984 V 1028 Q 540,1036 548,1036 H 554 a 6,6 0 0,1 12,0 H 756 Q 764,1036 764,1044 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 589,792 V 852 Q 589,860 597,860 H 724 Q 732,860 732,868 V 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 625,792 V 868 Q 625,876 633,876 H 726 a 6,6 0 0,1 12,0 H 928 Q 936,876 936,884 V 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 144,612 V 624 Q 144,632 152,632 H 489 Q 497,632 497,640 V 708"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web (Next.js), iOS / Android, Seller Dashboard">
          <rect class="dd-mask" x="284" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="292" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web (Next.js)</text>
          <rect class="dd-mask" x="476" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="476" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="484" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="498" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="552" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">iOS / Android</text>
          <rect class="dd-mask" x="668" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="668" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="676" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="690" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="744" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seller Dashboard</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN / API Gateway">
          <rect class="dd-mask" x="456" y="208" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="456" y="208" width="188" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="464" y="214" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="482" y="223" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="550" y="247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN / API Gateway</text>
          <text class="dd-txt-muted" x="550" y="265" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TLS termination, DDoS, rate</text>
          <text class="dd-txt-muted" x="550" y="278" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">limiting, JWT auth</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Load Balancer (Layer 7)">
          <rect class="dd-mask" x="448" y="356" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="356" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="456" y="362" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="470" y="371" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="550" y="399" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer (Layer 7)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Listing Service, Search Service, Transaction Service">
          <rect class="dd-mask" x="64" y="548" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="548" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="140" y="591" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Listing Service</text>
          <rect class="dd-mask" x="256" y="548" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="548" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="332" y="591" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Service</text>
          <rect class="dd-mask" x="448" y="548" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="548" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="456" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="470" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="536" y="591" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transaction Service</text>
          <rect class="dd-mask" x="664" y="548" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="664" y="548" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="672" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="686" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="744" y="591" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Messaging Service</text>
          <rect class="dd-mask" x="864" y="548" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="864" y="548" width="176" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="872" y="554" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="888" y="563" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="952" y="591" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User / Auth Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Message Bus (Kafka)">
          <rect class="dd-mask" x="436" y="708" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="436" y="708" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="444" y="714" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="462" y="723" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="552" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Bus (Kafka)</text>
          <text class="dd-txt-muted" x="552" y="765" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topics: listing-events, order-events,</text>
          <text class="dd-txt-muted" x="552" y="778" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">review-events, payment-events, fraud…</text>
          <text class="dd-wm-accent" x="660" y="786" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Listing Worker, Search Indexer, Payment Service">
          <rect class="dd-mask" x="80" y="920" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="80" y="920" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="88" y="926" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="104" y="935" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="156" y="963" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Listing Worker</text>
          <rect class="dd-mask" x="272" y="920" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="272" y="920" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="280" y="926" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="298" y="935" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="348" y="963" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Indexer</text>
          <rect class="dd-mask" x="464" y="920" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="920" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="472" y="926" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="486" y="935" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="540" y="963" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
          <rect class="dd-mask" x="656" y="920" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="920" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="926" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="935" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="732" y="963" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fraud Service</text>
          <rect class="dd-mask" x="848" y="920" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="848" y="920" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="856" y="926" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="870" y="935" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="936" y="963" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Analytics Processor</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Listing DB (Postgres), Elasticsearch, Stripe / Payment GW">
          <rect class="dd-mask" x="256" y="1080" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="256" y="1080" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="264" y="1086" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="278" y="1095" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="350" y="1123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Listing DB (Postgres)</text>
          <rect class="dd-mask" x="484" y="1080" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="1080" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="1086" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="1095" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="560" y="1123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Elasticsearch</text>
          <rect class="dd-mask" x="676" y="1080" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="676" y="1080" width="176" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="684" y="1086" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="698" y="1095" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="764" y="1123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stripe / Payment GW</text>
        </g>
        <line class="dd-rule" x1="40" y1="1176" x2="1064" y2="1176" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1192" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1204" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1204" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="285" y="1204" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="405" y="1204" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="515" y="1204" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### Service Interaction for a Purchase Flow

```html preview title="Service Interaction for a Purchase Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Service Interaction for a Purchase Flow</title>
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
    <h1>Service Interaction for a Purchase Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 740" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-marketplace-1-1-title 33-marketplace-1-1-desc">
        <title id="33-marketplace-1-1-title">Service Interaction for a Purchase Flow</title>
        <desc id="33-marketplace-1-1-desc">Sequence diagram for Service Interaction for a Purchase Flow illustrating relationships across Buyer, API Gateway, Transaction Svc, Payment Svc and 1 related components.</desc>
        <defs>
          <pattern id="33-marketplace-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-marketplace-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-marketplace-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-marketplace-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-marketplace-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-marketplace-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="92" x2="110" y2="664" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="290" y1="92" x2="290" y2="664" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="470" y1="92" x2="470" y2="664" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="650" y1="92" x2="650" y2="664" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="830" y1="92" x2="830" y2="664" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Buyer to API Gateway">
          <line class="dd-line-link" x1="110" y1="136" x2="290" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#33-marketplace-1-1-arrow-link)"/>
          <rect class="dd-mask" x="160" y="117" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /ORDERS</text>
          <line class="dd-line-muted" x1="290" y1="184" x2="470" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="330" y="165" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VALIDATE REQUEST</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Transaction Svc to Payment Svc">
          <line class="dd-line-muted" x1="470" y1="232" x2="650" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="524" y="213" width="72" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHECK FRAUD</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Payment Svc to Transaction Svc">
          <line class="dd-line-muted" x1="650" y1="280" x2="470" y2="280" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="532" y="261" width="56" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FRAUD OK</text>
          <line class="dd-line-muted" x1="470" y1="328" x2="650" y2="328" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="498" y="309" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="318" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATE ORDER &amp; CHAR…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Payment Svc to Transaction Svc">
          <line class="dd-line-muted" x1="650" y1="376" x2="470" y2="376" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="514" y="357" width="92" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="366" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHARGE SUCCESS</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Transaction Svc to Escrow Svc">
          <line class="dd-line-muted" x1="470" y1="424" x2="830" y2="424" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="524" y="405" width="72" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="414" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ESCROW HOLD</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Escrow Svc to Transaction Svc">
          <line class="dd-line-muted" x1="830" y1="472" x2="470" y2="472" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="542" y="453" width="36" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="462" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HELD</text>
          <line class="dd-line-muted" x1="470" y1="520" x2="290" y2="520" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="344" y="501" width="72" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="510" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 ORDERID</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: API Gateway to Buyer">
          <line class="dd-line-accent" x1="290" y1="568" x2="110" y2="568" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-marketplace-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="154" y="549" width="92" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="200" y="558" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ORDER RESPONSE</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Transaction Svc to Escrow Svc">
          <line class="dd-line-muted" x1="470" y1="616" x2="830" y2="616" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-1-1-arrow)"/>
          <rect class="dd-mask" x="498" y="597" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="606" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH ORDER-EVENT…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyer</text>
        <rect class="dd-mask" x="220" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="220" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="228" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="244" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="290" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        <rect class="dd-mask" x="400" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="400" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="408" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="424" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="470" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transaction Svc</text>
        <rect class="dd-mask" x="580" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="588" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="602" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="650" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Svc</text>
        <rect class="dd-mask" x="760" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="760" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="768" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="782" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="830" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Escrow Svc</text>
        <line class="dd-rule" x1="40" y1="688" x2="920" y2="688" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="704" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="720" x2="68" y2="720" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#33-marketplace-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="723" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="720" x2="212" y2="720" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="723" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="720" x2="352" y2="720" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-marketplace-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="723" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

## 5. Deep Dive: Two-Sided Marketplace Fundamentals

### Chicken-and-Egg Problem

The defining challenge of a marketplace: buyers come for supply, sellers come for demand. Neither side has reason to join without the other.

```
+-------------------------------------------+
|         Marketplace Network Effects       |
|                                           |
|  More Sellers --> Better Selection       |
|      |                   |               |
|      v                   v               |
|  More Buyers --> More Sales for Sellers  |
|                                           |
|  Liquidity Threshold: The point at which |
|  the marketplace becomes self-sustaining |
+-------------------------------------------+
```

**Bootstrapping strategies:**

```
Strategy 1: Supply First (Airbnb model)
  - Subsidize early sellers with free listings, waived fees
  - Guarantee minimum earnings for first N transactions
  - Build supply concentrated in high-demand areas/categories

Strategy 2: Demand First (eBay model)
  - Aggregate buyers via SEO, paid acquisition
  - Show "out of stock" listings to measure demand signals
  - Launch with existing supply from another channel

Strategy 3: Single-Player Utility
  - Provide value to one side without the other
  - Etsy: let sellers use it as a portfolio/storefront
  - Offer free analytics tools to sellers before marketplace launch

Strategy 4: Geographic/Vertical Concentration
  - Launch in one city or one niche category
  - Achieve liquidity locally before expanding
  - Portland handmade crafts before national expansion
```

### Liquidity Metrics

```
Liquidity Score = (Successful Transactions) / (Search Sessions with Intent)

Target metrics:
  - Search-to-Transaction Rate:  > 5%
  - Listing Response Rate:       > 80% within 24h
  - Time-to-First-Sale (seller): < 30 days
  - Buyer Return Rate (30d):     > 40%
```

### Network Effect Types

| Type         | Description                                     | Example                  |
| ------------ | ----------------------------------------------- | ------------------------ |
| Same-side    | More buyers attract more buyers (social proof)  | Trending listings        |
| Cross-side   | More sellers attract more buyers and vice versa | Core marketplace effect  |
| Data network | More transactions improve recommendations       | Personalized search      |
| Geographic   | Density in a region improves liquidity locally  | Hyperlocal search radius |

---

## 6. Deep Dive: Listing Management

### Listing Quality Score

A listing quality score (0-100) determines search ranking and seller tier. It is recomputed asynchronously on every update.

```
Quality Score Components:
+-----------------------------------------------+
|  Factor                   | Weight | Max Points|
|---------------------------|--------|-----------|
|  Title completeness       |  15%   |    15     |
|  Description length/rich  |  15%   |    15     |
|  Photo count (min 3)      |  20%   |    20     |
|  Photo resolution quality |  10%   |    10     |
|  Price competitiveness    |  10%   |    10     |
|  Category attributes fill |  10%   |    10     |
|  Shipping options count   |  10%   |    10     |
|  Seller rating            |  10%   |    10     |
+-----------------------------------------------+
```

**Listing lifecycle state machine:**

```html preview title="Listing Quality Score"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Listing Quality Score</title>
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
    <h1>Listing Quality Score</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 708" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-marketplace-2-2-title 33-marketplace-2-2-desc">
        <title id="33-marketplace-2-2-title">Listing Quality Score</title>
        <desc id="33-marketplace-2-2-desc">State Machine diagram for Listing Quality Score illustrating relationships across [start], DRAFT, ACTIVE, PAUSED and 2 related components.</desc>
        <defs>
          <pattern id="33-marketplace-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-marketplace-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-marketplace-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-marketplace-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-marketplace-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-marketplace-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 488,64 V 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 492,192 V 204 Q 492,212 500,212 H 503 Q 511,212 511,220 V 272" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-marketplace-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 469,336 V 348 Q 469,356 461,356 H 423 Q 415,356 415,364 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-link" d="M 369,432 V 380 Q 369,372 361,372 H 304 Q 296,372 296,364 V 236 Q 296,228 304,228 H 457 Q 465,228 465,236 V 272" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow-link)"/>
        <path class="dd-line-muted" d="M 515,336 V 380 Q 515,388 523,388 H 576 Q 584,388 584,396 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 588,496 V 508 Q 588,516 580,516 H 492 Q 484,516 484,524 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 492,192 V 204 Q 492,212 500,212 H 503 Q 511,212 511,220 V 272"/>
        <rect class="dd-mask" x="496" y="90" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="99" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SELLER CREATES</text>
        <rect class="dd-mask" x="519" y="236" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="551" y="245" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH()</text>
        <rect class="dd-mask" x="423" y="388" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="469" y="397" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OUT_OF_STOCK()</text>
        <rect class="dd-mask" x="348" y="209" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="380" y="218" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTOCK()</text>
        <rect class="dd-mask" x="500" y="369" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="378" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SOLD OUT / MANU…</text>
        <rect class="dd-mask" x="488" y="523" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="536" y="532" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ADMIN_REMOVE()…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="488" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: DRAFT">
          <rect class="dd-mask" x="412" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="128" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DRAFT</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ACTIVE">
          <rect class="dd-mask" x="412" y="272" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="412" y="272" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="420" y="278" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="438" y="287" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="315" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ACTIVE</text>
          <text class="dd-wm-accent" x="556" y="330" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: PAUSED, SOLD">
          <rect class="dd-mask" x="316" y="432" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="432" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="342" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="392" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PAUSED</text>
          <rect class="dd-mask" x="508" y="432" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="432" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="584" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SOLD</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: DELETED">
          <rect class="dd-mask" x="412" y="560" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="560" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="566" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="575" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DELETED</text>
        </g>
        <line class="dd-rule" x1="40" y1="656" x2="920" y2="656" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="672" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="684" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="692" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="684" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="692" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Listing creation pipeline:**

```
Seller submits listing
        |
        v
  Input Validation (zod schema: title len, price range, category exists)
        |
        v
  Image Processing Service
    - Virus scan on upload
    - Resize to multiple resolutions (thumbnail 150px, medium 600px, full 1200px)
    - CDN upload (S3 + CloudFront)
    - NSFW image classifier (async)
        |
        v
  Content Moderation (async, NLP)
    - Prohibited items check (weapons, counterfeits)
    - Spam/keyword-stuffing detection
    - PII detection in description (phone numbers, emails)
        |
        v
  Quality Score Computation (async worker)
        |
        v
  Search Index Update (async, Elasticsearch)
        |
        v
  Listing ACTIVE in DB
```

---

## 7. Deep Dive: Search and Discovery

### Search Architecture

```html preview title="Search Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Search Architecture</title>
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
    <h1>Search Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 932" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-marketplace-3-3-title 33-marketplace-3-3-desc">
        <title id="33-marketplace-3-3-title">Search Architecture</title>
        <desc id="33-marketplace-3-3-desc">Architecture diagram for Search Architecture illustrating relationships across Search Query, Query Parser Tokenization, Spell correction, Synonym expansion, Intent classification, Keyword Search (BM25 in Elasticsearch), </desc>
        <defs>
          <pattern id="33-marketplace-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-marketplace-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-marketplace-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-marketplace-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-marketplace-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-marketplace-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-marketplace-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 443,260 V 272 Q 443,280 435,280 H 384 Q 376,280 376,288 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 517,260 V 288 Q 517,296 525,296 H 576 Q 584,296 584,304 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 380,408 V 420 Q 380,428 388,428 H 439 Q 447,428 447,436 V 488" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 588,408 V 436 Q 588,444 580,444 H 529 Q 521,444 521,452 V 488" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 476,572 V 586 Q 476,592 482,592 H 482 Q 488,592 488,598 V 636" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 472,720 V 732 Q 472,740 480,740 H 484 Q 492,740 492,748 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 132 H 484 V 176"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Search Query">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Query</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Query Parser">
          <rect class="dd-mask" x="364" y="176" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="176" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Parser</text>
          <text class="dd-txt-muted" x="480" y="233" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tokenization, Spell correction,</text>
          <text class="dd-txt-muted" x="480" y="246" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Synonym expansion, Intent classifica…</text>
          <text class="dd-wm-accent" x="588" y="254" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Keyword Search, Semantic Search">
          <rect class="dd-mask" x="292" y="340" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="340" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="346" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="376" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Keyword Search</text>
          <text class="dd-txt-muted" x="376" y="395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(BM25 in Elasticsearch)</text>
          <rect class="dd-mask" x="500" y="340" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="340" width="168" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="526" y="355" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="584" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Semantic Search</text>
          <text class="dd-txt-muted" x="584" y="395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Embedding vectors ANN)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Ranking / Scoring">
          <rect class="dd-mask" x="364" y="488" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="488" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="494" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="503" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ranking / Scoring</text>
          <text class="dd-txt-muted" x="480" y="545" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">base_score = (BM25 + semantic)</text>
          <text class="dd-txt-muted" x="480" y="558" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">quality_boost seller_rep recency per…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Post-Filter / Faceting">
          <rect class="dd-mask" x="368" y="636" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="636" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="642" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="651" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="675" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Post-Filter / Faceting</text>
          <text class="dd-txt-muted" x="480" y="693" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Price range, Category, Condition,</text>
          <text class="dd-txt-muted" x="480" y="706" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Shipping, Location/radius</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Results">
          <rect class="dd-mask" x="404" y="784" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="784" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="799" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="827" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Results</text>
        </g>
        <line class="dd-rule" x1="40" y1="880" x2="920" y2="880" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="896" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="908" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="908" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="908" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="916" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Ranking Algorithm

```
final_score(listing) =
    alpha * text_relevance(query, listing)
  + beta  * quality_score(listing) / 100
  + gamma * seller_score(listing.seller)
  + delta * recency_decay(listing.published_at)
  + epsilon * personalization_boost(user, listing)
  + is_promoted(listing) * promotion_multiplier

Where:
  alpha   = 0.35  (text relevance dominates)
  beta    = 0.20  (listing quality)
  gamma   = 0.15  (seller reputation)
  delta   = 0.10  (freshness)
  epsilon = 0.20  (personalization)
  promotion_multiplier = 1.5 (paid promotions, capped at position 3)

recency_decay(t) = e^(-lambda * days_since_published)
  lambda = 0.05 for most categories
  lambda = 0.20 for fast-moving categories (e.g., electronics)
```

### Location-Based Search

```
For physical goods with location-aware shipping:
  1. User geo-IP detection or browser location API
  2. Listings tagged with ships_from_country
  3. Boost listings that ship domestically (lower estimated_days)
  4. For local pickup: Geohash index on listing.location
     - Geohash precision 6 = ~1.2km * 0.6km cells
     - Query: listings WHERE geohash LIKE 'prefix%'

For services/local items (Craigslist model):
  1. Elasticsearch geo_distance filter
  2. Radius search: default 50km, adjustable
  3. Sort by distance when relevance is similar
```

### Search Index Update Pipeline

```
Listing Event (Kafka)
        |
        v
  Indexer Consumer (reads listing_events topic)
        |
  +-----+-------+
  |             |
  v             v
 Full         Delta
 Index        Update
 (new         (price, qty,
 listing)     status change)
  |             |
  +-----+-------+
        |
        v
  Elasticsearch bulk API
  (batch 100 docs, flush every 200ms)
        |
        v
  Index available for search
  (eventual consistency ~500ms lag)
```

---

## 8. Deep Dive: Trust and Safety

### Identity Verification (KYC) Tiers

```
+----------------------------------------------------+
| KYC Level 0: Email only                            |
|   Limits: max $500/month transactions              |
|   Can: browse, message, buy low-value items        |
+----------------------------------------------------+
| KYC Level 1: Email + Phone verified                |
|   Limits: max $5,000/month                        |
|   Can: sell, post listings                         |
+----------------------------------------------------+
| KYC Level 2: Government ID (OCR + selfie match)    |
|   Limits: max $50,000/month                       |
|   Required for: payouts > $1,000/month             |
+----------------------------------------------------+
| KYC Level 3: Business verification (for merchants) |
|   Limits: unlimited                                |
|   Provides: enhanced dispute protection            |
+----------------------------------------------------+
```

**KYC flow:**

```
User submits ID document + selfie
        |
        v
  Document OCR extraction (AWS Rekognition / Stripe Identity)
        |
        v
  Liveness detection (anti-spoofing)
        |
        v
  Face match: selfie vs. document photo (similarity > 0.95)
        |
        v
  Sanctions screening (OFAC, PEP lists)
        |
        v
  Manual review queue (if confidence < threshold)
        |
        v
  KYC status updated; user notified
```

### Fraud Detection Pipeline

```
Transaction Request
        |
        v
+-------+-----------------------------------+
|     Real-Time Fraud Signals (<100ms)     |
|  - Device fingerprint (new device flag)  |
|  - IP reputation (VPN, Tor, proxy)       |
|  - Velocity: N orders in M minutes       |
|  - Billing/shipping address mismatch     |
|  - Card BIN country vs IP country        |
|  - User account age                      |
+-------+-----------------------------------+
        |
        v
+-------+-----------------------------------+
|     ML Fraud Score (XGBoost model)       |
|  - Feature vector: 50+ signals           |
|  - Trained on historical fraud labels    |
|  - Output: fraud probability 0.0-1.0     |
+-------+-----------------------------------+
        |
   +----+----+-----+
   |         |     |
   v         v     v
score<0.1  0.1-  0.8+
  ALLOW    0.8   BLOCK
           STEP-UP
           (3DS /
           OTP)
```

**Seller fraud patterns:**

| Pattern             | Detection Signal                                  | Action                        |
| ------------------- | ------------------------------------------------- | ----------------------------- |
| Shill bidding       | Buyer-seller network graph cycles                 | Suspend accounts              |
| Counterfeit goods   | Image similarity to known brands                  | Remove listing + notify brand |
| Fee avoidance       | Off-platform payment requests in messages         | Message filter + warning      |
| Account takeover    | Login from new geo + new device                   | Force 2FA reauthentication    |
| Review manipulation | Review cluster analysis (same device, IP, timing) | Remove reviews + penalize     |

---

## 9. Deep Dive: Review and Rating System

### Bilateral Review Flow

Both buyer and seller can leave a review. To prevent retaliatory reviews, reviews are revealed only after both parties have submitted, or after the window expires.

```
Order Completed
        |
        v
  Review invitation sent to both buyer and seller (async, email + push)
        |
        v
  +-----+-----+
  |           |
  v           v
Buyer       Seller
writes      writes
review      review
  |           |
  +-----+-----+
        |
  Window expires (14 days) OR both submitted
        |
        v
  Both reviews published simultaneously
  (neither party saw the other's review while writing)
```

### Review Storage and Aggregation

```
Review submitted
        |
        v
  Fraud classifier (ML model)
    - Similarity score vs. reviewer's past reviews
    - Review velocity check (same user, many reviews in short window)
    - IP/device fingerprint overlap with reviewee
    - Text sentiment analysis (detects paid review patterns)
        |
   fraud_score > threshold?
   YES -> status = FLAGGED, human review queue
   NO  -> status = PENDING_PUBLICATION
        |
        v
  Publication at T=0 (simultaneous reveal)
        |
        v
  Rating Aggregation Job (runs every 5 minutes)
    UPDATE seller_profiles
    SET avg_rating = (
      SELECT AVG(rating) FROM reviews
      WHERE reviewee_id = seller_id
        AND reviewee_type = 'SELLER'
        AND status = 'PUBLISHED'
        AND created_at > NOW() - INTERVAL '12 months'
    ),
    review_count = COUNT(...)
```

### Fake Review Detection

```
Signals used in fraud_score:
  1. Reviewer account age < 7 days
  2. Reviewer has 0 prior purchases on platform
  3. Reviewer and reviewee share device fingerprint
  4. Review text identical or near-identical to another review
  5. Burst of 5-star reviews within 24h of listing going live
  6. Reviewer IP in same subnet as seller
  7. NLP: generic positive language without specifics ("great product!")

Ensemble model:
  - Rule-based flags (fast, deterministic)
  - Text embedding similarity (TF-IDF + cosine sim)
  - Graph-based: reviewer-reviewee connections (Neo4j)
  - Anomaly detection on rating distribution shifts
```

---

## 10. Deep Dive: Transaction Flow (Escrow)

### Full Transaction State Machine

```
CREATED
   |
   | Payment initiated (Stripe PaymentIntent created)
   v
PENDING_PAYMENT
   |
   | Payment confirmed (webhook from Stripe)
   v
PAID
   |
   | Funds moved to platform escrow account
   v
ESCROWED -----> DISPUTED (buyer opens dispute)
   |                 |
   | Seller ships    | Mediator resolves
   v                 |
SHIPPED            RESOLVED_BUYER or RESOLVED_SELLER
   |
   | Carrier confirms delivery (webhook)
   v
DELIVERED
   |
   | Buyer confirms receipt (or auto-release after 3 days)
   v
COMPLETED
   |
   | Payout job runs (daily batch or instant)
   v
FUNDS_RELEASED --> Seller payout
```

### Escrow Implementation

```
Platform does NOT hold money in a literal escrow bank account for each order.
Instead, it uses a virtual ledger backed by a pooled merchant account.

Ledger Entries for a $100 order (10% platform fee):
  T+0 (payment):
    DR  buyer_payment_account   $100
    CR  platform_pooled_escrow  $100

  T+shipping_confirmation:
    (no movement, just status update)

  T+delivery_confirmed:
    DR  platform_pooled_escrow  $100
    CR  platform_revenue           $10  (commission)
    CR  seller_pending_payout      $90

  T+payout_batch:
    DR  seller_pending_payout   $90
    CR  seller_bank_account     $90  (ACH / bank transfer)
```

### Idempotency in Payments

```
Every payment mutation carries a client idempotency_key (UUID).
If the same key is submitted twice, the second call returns the
cached first response without re-charging.

DB enforcement:
  orders.idempotency_key  TEXT UNIQUE

Application enforcement:
  Redis SET NX idempotency:{key} {orderId} EX 86400
  If exists: return cached order
  Else: proceed with charge and SET the key
```

---

## 11. Deep Dive: Commission and Fees

### Take Rate Model

```
+------------------------------------------------------+
| Tiered Commission Structure                         |
|                                                      |
| Revenue Tier (last 12 months) | Platform Take Rate  |
|-------------------------------|---------------------|
| $0 - $1,000                   | 12%                 |
| $1,001 - $10,000              | 10%                 |
| $10,001 - $50,000             | 8%                  |
| $50,001+                      | 6%                  |
|                                                      |
| Plus per-transaction fee: $0.30 + 2.9% (payment     |
| processing, passed through from Stripe)              |
+------------------------------------------------------+
```

### Fee Calculation

```
Order total breakdown for a $85 item + $10 shipping:

  Item price:          $85.00
  Shipping fee:        $10.00
  ---------------------
  Subtotal:            $95.00
  Tax (8.5%):           $8.08
  ---------------------
  Buyer pays:         $103.08

  Platform commission: $85.00 * 10% = $8.50
  Payment processing:  $103.08 * 2.9% + $0.30 = $3.29
  ---------------------
  Total fees:          $11.79
  Seller receives:     $95.00 - $8.50 - $3.29 = $83.21
  Platform net:        $8.50 (after payment processing cost)
```

### Fee Calculation Service

```
calculateFees(order):
  sellerTier   = getTierForSeller(order.seller_id)
  takeRate     = TIER_RATES[sellerTier]
  platformFee  = order.item_price * takeRate
  processingFee = (order.total_amount * STRIPE_RATE) + STRIPE_FIXED
  sellerPayout = order.item_price + order.shipping_fee - platformFee - processingFee
  return { platformFee, processingFee, sellerPayout }
```

---

## 12. Deep Dive: Dispute Resolution

### Dispute Workflow

```
Buyer opens dispute (within 30 days of purchase)
        |
        v
  Dispute record created; seller notified
        |
        v
  Seller response window: 3 business days
        |
  +-----+-----+
  |           |
Seller      No response
responds    (default: buyer wins)
  |
  v
Support agent reviews evidence
  (photos, messages, tracking data)
        |
        v
  Agent decision: RESOLVE_FOR_BUYER or RESOLVE_FOR_SELLER
        |
   +----+----+
   |         |
   v         v
Refund    Release
to buyer  to seller
   |
   v
  Escrow service executes refund
  Platform absorbs loss if seller has no funds
```

### Buyer Protection Policy Engine

```
Auto-resolve conditions (no human needed):
  1. Order status = DELIVERED + tracking confirms delivery
     + buyer claims "item not received"
     -> Reject claim automatically (seller wins)

  2. Order status = SHIPPED but carrier shows "lost"
     -> Auto-refund buyer + charge back seller

  3. Seller no response within 3 days
     -> Auto-resolve in buyer's favor

Escalation triggers:
  - Dispute value > $500
  - Buyer/seller both submit contradicting photos
  - Repeat claimant (>2 disputes in 90 days)
  - Seller dispute rate > 5% of orders
```

---

## 13. Deep Dive: Messaging System

### Architecture

```
+------------------+      WebSocket       +------------------+
|   Buyer Client   |<------------------->|  Messaging       |
+------------------+                     |  Service         |
                                         |  (Node.js)       |
+------------------+      WebSocket       +--------+---------+
|  Seller Client   |<------------------->|        |          |
+------------------+                     |  Redis Pub/Sub   |
                                         |  (fan-out per    |
                                         |   conversation)  |
                                         +--------+---------+
                                                  |
                                          +-------v-------+
                                          | Messages DB   |
                                          | (PostgreSQL)  |
                                          +---------------+
                                                  |
                                          +-------v-------+
                                          | PII Redaction |
                                          | Service       |
                                          +---------------+
```

### PII Redaction

Messages are scanned before storage to prevent buyers and sellers from exchanging contact info and completing transactions off-platform (fee avoidance).

```
Redaction patterns (regex + NLP):
  - Phone numbers: \+?[0-9]{7,15}  -> [PHONE REDACTED]
  - Email addresses: standard email regex -> [EMAIL REDACTED]
  - Social handles: @username patterns (context-aware)
  - Venmo/PayPal/Zelle references -> [PAYMENT INFO REDACTED]
  - URLs to competitor platforms

Implementation:
  1. Message submitted by client
  2. Scan against redaction rules (< 5ms, synchronous)
  3. Original stored in messages.content (encrypted at rest)
  4. Redacted version stored in messages.redacted_content
  5. Client receives redacted version
  6. Support agents can view original (audit log required)
```

---

## 14. Deep Dive: Seller Analytics

### Analytics Architecture

```
Event Sources:
  - Listing viewed         (page impression)
  - Listing clicked        (from search)
  - Add to watchlist
  - Message sent to seller
  - Order placed
  - Order completed
  - Review left

Event flow:
  Client SDK
      |
      v
  Kafka (analytics-events topic)
      |
      v
  Flink streaming processor
  - Sessionization (30-min window)
  - Funnel computation
  - Real-time aggregation
      |
      +---> ClickHouse (OLAP, raw events + pre-aggregated)
      +---> Redis (real-time counters: views/hour)
      |
      v
  Seller Dashboard API
  (reads from ClickHouse for historical, Redis for real-time)
```

### Key Metrics Computation

```sql
-- Conversion funnel for seller
SELECT
  listing_id,
  COUNT(CASE WHEN event_type = 'VIEWED'         THEN 1 END) AS views,
  COUNT(CASE WHEN event_type = 'CLICKED'        THEN 1 END) AS clicks,
  COUNT(CASE WHEN event_type = 'WATCHLISTED'    THEN 1 END) AS watchlists,
  COUNT(CASE WHEN event_type = 'ORDER_PLACED'   THEN 1 END) AS orders,
  ROUND(COUNT(CASE WHEN event_type = 'ORDER_PLACED' THEN 1 END)::numeric
      / NULLIF(COUNT(CASE WHEN event_type = 'VIEWED' THEN 1 END), 0) * 100, 2)
    AS conversion_rate_pct
FROM listing_events
WHERE seller_id = $1
  AND event_time >= NOW() - INTERVAL '30 days'
GROUP BY listing_id
ORDER BY views DESC;
```

---

## 15. Deep Dive: Multi-Currency and Cross-Border

### Architecture

```
Currency flows:
  Buyer pays in USD
  Seller receives in EUR

  Exchange rate source: European Central Bank daily rates
                        (updated at 00:00 UTC)
  Platform uses mid-market rate + 0.5% FX spread

  Orders table stores:
    currency     = 'USD'    (buyer's currency)
    exchange_rate = 1.08200  (at time of payment)
    item_price   = 100.00   (in USD)
    seller_payout = 82.90    (net USD amount)

  Payout service:
    - Converts seller_payout to seller's preferred currency
    - Uses Stripe multi-currency payouts or Wise for international ACH
    - Locks exchange rate at order creation (rate risk held by platform)
```

### Cross-Border Compliance

```
Requirements per transaction:
  1. Export controls: check HS code of item category against
     destination country export restrictions (ECCN list)
  2. Import duty estimation: provide buyer estimated duty at checkout
     using Avalara / TaxJar API
  3. VAT/GST: collect and remit for EU (OSS scheme), UK (VAT MOSS)
  4. Sanctions screening: check buyer + seller against OFAC, EU, UN lists

Implementation:
  TaxService.calculateDuties(listingId, buyerCountry, sellerCountry)
    -> { estimatedDuty, vatAmount, requiresCustomsDeclaration }
  Displayed as informational at checkout; buyer assumes duty responsibility
```

---

## 16. Deep Dive: Cold Start Problem

### Supply Bootstrapping

```
Phase 1: Seed Supply (Month 0-3)
  - Scrape/import listings from partner platforms (with consent)
  - Invite existing sellers from adjacent platforms (eBay exporters)
  - Zero seller fees for first 90 days
  - White-glove onboarding for top-50 sellers in target category
  - Guaranteed minimum: platform buys back unsold inventory

Phase 2: Organic Growth (Month 3-12)
  - SEO: each listing page is a Google-indexable URL
    /listings/{id}/{slug} -> drives organic discovery
  - Referral program: existing sellers earn 5% of referred seller GMV
  - Category expansion: prioritize categories with highest search volume
    but lowest competition on existing platforms

Phase 3: Network Effects (Month 12+)
  - Seller analytics drives reinvestment (data advantage)
  - Cross-sell: buyers become sellers (user-generated supply)
  - Brand partnerships: exclusive inventory on platform
```

### Demand Bootstrapping

```
Tactics:
  1. Paid search (Google Shopping): high intent, measurable CPA
  2. Price comparison: list on Google Shopping, PriceGrabber
  3. Social proof: curated collections, editorial content, buyer guides
  4. Influencer seeding: send products to micro-influencers in niche
  5. Price-match guarantee for first purchase: absorb margin to hook buyer

Cold Start for New Category:
  - Temporarily lower quality thresholds to allow more supply in
  - Run category-specific promotions (free shipping in category)
  - Show "coming soon" waitlist for high-demand items not yet listed
  - Partner with 1-2 anchor brands for exclusive launches
```

---

## 17. Scaling Strategy

### Service-Level Scaling

```
+------------------------------------------+
| Service        | Scaling Approach         |
|----------------|--------------------------|
| Search         | Elasticsearch cluster    |
|                | 3 master + 12 data nodes |
|                | Read replicas per shard  |
|                | Redis cache for hot queries|
|----------------|--------------------------|
| Listing writes | PostgreSQL primary-replica|
|                | Read replicas for reads  |
|                | Connection pooling PgBouncer|
|----------------|--------------------------|
| Transaction    | Strong consistency:       |
|                | Single-region write       |
|                | Multi-region read replicas|
|                | Saga pattern for rollback |
|----------------|--------------------------|
| Messaging      | Redis cluster (Pub/Sub)   |
|                | WebSocket servers autoscale|
|                | Message DB sharded by     |
|                | conversation_id hash      |
|----------------|--------------------------|
| Analytics      | Kafka + Flink stream     |
|                | ClickHouse cluster        |
|                | Pre-aggregated daily views|
+------------------------------------------+
```

### Caching Strategy

```
Layer 1: CDN (CloudFront)
  - Listing detail pages (static HTML, cache 5 min)
  - Product images (cache 30 days, cache-busted on update)
  - Category tree (cache 1 hour)

Layer 2: Application Cache (Redis)
  - Search results for popular queries: TTL 60s
  - User session data: TTL 24h
  - Seller profile: TTL 10 min
  - Exchange rates: TTL 1 hour
  - Listing view counters: Increment in Redis, flush to DB every 1 min

Layer 3: DB Read Replicas
  - Non-critical reads routed to replicas
  - Lag tolerance: < 100ms for listing reads; 0ms for payments
```

### Database Sharding Plan

```
Phase 1 (0-50M listings): Single PostgreSQL primary + read replicas
Phase 2 (50M-500M listings):
  - Shard listings table by category_id % N_SHARDS
  - Hot categories get dedicated shards
  - Cross-shard search queries routed via Elasticsearch (never direct DB)

Phase 3 (500M+ listings):
  - Separate OLTP (PostgreSQL, sharded) from OLAP (ClickHouse)
  - Event sourcing for orders: append-only order_events table
  - CQRS: separate read models for seller analytics
```

---

## 18. Trade-offs

| Decision                    | Option A                      | Option B                        | Choice           | Reason                                                                  |
| --------------------------- | ----------------------------- | ------------------------------- | ---------------- | ----------------------------------------------------------------------- |
| Search consistency          | Strong (DB read)              | Eventual (Elasticsearch)        | Eventual         | 500ms lag acceptable; ES provides better full-text and ranking          |
| Escrow model                | Bank escrow account per order | Virtual ledger (pooled account) | Virtual ledger   | Cheaper, faster; real bank escrow is slow and costly                    |
| Review reveal               | Immediate publish             | Simultaneous bilateral reveal   | Bilateral reveal | Prevents retaliation; Airbnb research shows higher quality reviews      |
| Payment gateway             | Build in-house                | Third-party (Stripe)            | Third-party      | PCI DSS compliance burden; time-to-market; Stripe handles 3DS, fraud    |
| Messaging storage           | Kafka (event log)             | PostgreSQL (relational)         | PostgreSQL       | Low message volume; conversation threading easier with relational model |
| Fraud detection             | Rules-only                    | ML model + rules                | ML + rules       | Rules handle known patterns fast; ML catches novel fraud patterns       |
| Search ranking              | Pure relevance                | Relevance + business metrics    | Hybrid           | Pure relevance ignores listing quality; pure business metrics kills UX  |
| Multi-currency FX rate lock | At payment time               | At order creation               | At payment time  | Rate locked when money moves; avoids rate staleness window              |

---

## 19. Common Interview Follow-ups

**Q: How do you prevent a seller from accepting the same order twice (double-sell)?**

A: For fixed-quantity listings, use optimistic locking on the inventory field:

```sql
UPDATE listings
SET quantity = quantity - :requested_qty,
    updated_at = NOW()
WHERE id = :listing_id
  AND quantity >= :requested_qty  -- guard
  AND status = 'ACTIVE'
RETURNING id;
-- If 0 rows updated: inventory gone, reject order
```

For auctions or high-contention items: use Redis `DECRBY listings:qty:{id} 1` atomically as a fast check before DB write.

---

**Q: How do you handle a payment succeeding but order creation failing (partial failure)?**

A: Use idempotency keys and the saga pattern:

```
1. Generate idempotency_key (UUID) on client before payment
2. Create order record with status=CREATED first
3. Initiate payment with idempotency_key
4. On payment webhook success: update order to PAID
5. If step 2 or 4 fails: compensating transaction refunds payment

Saga compensation:
  - If DB write fails after payment: schedule async refund job
  - Idempotency key stored in Redis prevents double-charge on retry
  - Dead letter queue for failed compensations; ops alert + manual review
```

---

**Q: How do you handle the cold start problem for recommendations?**

A: Use a tiered fallback strategy:

```
New user (0 purchases):
  -> Trending listings in their browsed category (popularity-based)
  -> Geographically relevant listings (IP-based)

Warm user (1-5 purchases):
  -> Item-based collaborative filtering on purchase history
  -> "Customers also bought" from same sellers

Mature user (5+ purchases):
  -> User-item matrix factorization (ALS or two-tower neural model)
  -> Personalized re-ranking of search results
  -> Serendipity injection: 10% explore budget for novel categories
```

---

**Q: How do you scale the messaging system to millions of concurrent connections?**

A: Use a horizontally scalable WebSocket tier backed by Redis Pub/Sub:

```
WebSocket servers (stateless, 10K connections each):
  - Each server subscribes to Redis channels for connected users
  - When a message is sent: publish to Redis channel conversation:{id}
  - All WebSocket servers subscribed to that channel forward to client
  - Redis Cluster handles Pub/Sub fan-out (N servers subscribe)

Scalability:
  - 10M active users / 10K connections per server = 1,000 WS servers
  - Redis Pub/Sub throughput: ~100K messages/sec per cluster
  - At 5M msgs/day = ~58 msgs/sec: well within single Redis cluster
```

---

**Q: How do you detect and handle listing price manipulation (e.g., seller raises price after order)?**

A: Price is snapshotted at order creation:

```sql
orders.item_price  -- price at time of purchase (immutable after PAID)
orders.listing_id  -- reference to listing (listing price may change)
```

The order price is locked when the buyer initiates checkout. The listing's current price is irrelevant once an order is created. Price history is tracked in a `listing_price_history` table for audit purposes.

---

**Q: How do you handle tax collection across 50 US states and international?**

A: Integrate a dedicated tax engine (Avalara TaxJar):

```
1. At checkout: call TaxService.calculate(buyerAddress, sellerAddress, items)
   -> Returns { taxAmount, jurisdictions: [...], breakdown }
2. Tax collected from buyer, held separately in tax escrow
3. Monthly batch: TaxService.remit(period) -> file returns with each jurisdiction
4. EU VAT: register for OSS (One-Stop-Shop) scheme, collect VAT at point of sale
5. Store tax_line_items table with each order for 7-year retention (audit)
```

---

**Q: How would you design the promoted listings auction system?**

A: Use a second-price auction (Vickrey auction) with quality score adjustment:

```
Effective CPM bid = seller_bid * quality_score

Seller A bids $2.00, quality = 0.9 -> effective = $1.80
Seller B bids $1.50, quality = 1.0 -> effective = $1.50
Seller C bids $1.80, quality = 0.8 -> effective = $1.44

Winner: Seller A (effective $1.80)
Price charged: second-price = $1.50 (Seller B's bid) + $0.01

Implementation:
  - Bids stored in Redis sorted set: ZADD promoted:cat:{id} score sellerListingId
  - Top-K extraction: ZREVRANGE promoted:cat:{id} 0 2
  - Auction runs at query time (<5ms) using pre-indexed effective scores
  - Scores recomputed when seller updates bid or quality score changes
```

---

**Q: What happens when the platform goes down during an active transaction?**

A: Design for at-least-once delivery with idempotency at every step:

```
Failure modes and recovery:
  1. Client timeout after POST /orders (no response)
     -> Client retries with same idempotency_key
     -> Server returns cached response if order was created
     -> Server creates fresh order if key not found

  2. Payment webhook missed
     -> Stripe retries webhooks with exponential backoff (72h window)
     -> Platform also polls Stripe for unresolved PaymentIntents (hourly job)

  3. Escrow service down after payment
     -> Payment succeeded but escrow not created
     -> Reconciliation job: for every PAID order with no escrow record,
        create escrow record (idempotent insert with payment_intent_id)

  4. Payout service down
     -> Payout record stays in PENDING state
     -> Retry job processes PENDING payouts on recovery
     -> Seller sees "payout delayed" status in dashboard
```
