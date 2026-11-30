# Data Model: Marketplace (Airbnb/Etsy/eBay)

A two-sided marketplace connects buyers and sellers, earning revenue by facilitating transactions. The data model must handle the full lifecycle: seller onboarding with KYC verification, hierarchical product categorization, listing management with quality scoring, payment escrow for trust, bilateral reviews, and dispute resolution. The core design challenge is building trust between strangers through escrow, reviews, and seller tiers.

---

## High-Level Architecture

```mermaid
graph TD
    Buyer[Buyer Client]
    Seller[Seller Client]
    LB[Load Balancer]
    API[API Gateway]

    subgraph Application Services
        UserSvc[User / KYC Service]
        CatalogSvc[Catalog Service]
        SearchSvc[Search Service]
        OrderSvc[Order Service]
        EscrowSvc[Escrow Service]
        ReviewSvc[Review Service]
        DisputeSvc[Dispute Service]
    end

    subgraph Data Stores
        PG[(PostgreSQL)]
        SearchIdx[(Search Index)]
        CDN[CDN / Image Storage]
    end

    subgraph External
        PayGW[Payment Gateway<br/>e.g. Stripe Connect]
        KYCProvider[KYC Verification Provider]
        ShipTrack[Shipping / Tracking API]
    end

    MQ[Message Queue]

    Buyer --> LB --> API
    Seller --> LB
    API --> UserSvc --> PG
    API --> CatalogSvc --> PG
    API --> SearchSvc --> SearchIdx
    API --> OrderSvc --> PG
    OrderSvc --> EscrowSvc --> PayGW
    API --> ReviewSvc --> PG
    API --> DisputeSvc --> PG
    UserSvc --> KYCProvider
    CatalogSvc --> CDN
    OrderSvc --> ShipTrack
    OrderSvc --> MQ
    MQ --> ReviewSvc
    MQ --> EscrowSvc
```

---

## Table Responsibilities

| Table                | Purpose                                                        | Storage                 | Key Characteristic                                                 |
| -------------------- | -------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------ |
| **users**            | Unified buyer/seller accounts                                  | PostgreSQL              | Single identity table so any buyer can onboard as a seller         |
| **seller_profiles**  | KYC verification level (`1..4`), seller tier, ratings & payout | PostgreSQL              | Progressive KYC levels unlock higher selling limits and badges     |
| **categories**       | Self-referencing taxonomy tree with `allowed_attributes_json`  | PostgreSQL + Cache      | Leaf categories define structured facet schemas without DDL changes|
| **listings**         | Item catalog, condition, multi-currency price & `quality_score`| PostgreSQL + SearchIdx  | Pre-computed `quality_score` blends media, text & conversion rate  |
| **listing_photos**   | Ordered CDN image gallery per listing                          | PostgreSQL + S3/CDN     | `display_order` controls hero thumbnail and gallery sequencing     |
| **shipping_options** | Per-listing destination rates and carrier transit windows      | PostgreSQL              | Enables international/domestic shipping filtering at discovery     |
| **orders**           | Purchase contract, escrow lifecycle, locked fee & payout split | PostgreSQL              | Locks `platform_fee` + `seller_payout` and FX conversion at order  |
| **reviews**          | Double-blind bilateral ratings (`buyer <-> seller`)            | PostgreSQL              | Held hidden until both submit (or window closes) to curb retaliation|
| **disputes**         | Evidence-backed mediation and escrow resolution state machine  | PostgreSQL              | Freezes escrow release during open/mediation/escalated stages      |

---

## Detailed Field Descriptions

### users, seller_profiles & categories (PostgreSQL)

| Column                               | Type                                                      | Constraints                | Why It Exists                                                                                           |
| ------------------------------------ | --------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| users.user_id                        | UUID                                                      | PK                         | Unified account ID used across buying, selling, reviews, and disputes.                                  |
| users.email                          | VARCHAR(255)                                              | UNIQUE, NOT NULL           | Verified contact and login credential.                                                                  |
| seller_profiles.seller_id            | UUID                                                      | PK, FK -> users.user_id    | 1:1 extension created when a user begins seller onboarding.                                             |
| seller_profiles.kyc_level            | SMALLINT                                                  | NOT NULL, CHECK (`1..4`)   | `1`=email, `2`=gov ID, `3`=address, `4`=business docs; enforces progressive GMV caps.                   |
| seller_profiles.tier                 | ENUM('new', 'standard', 'top_rated', 'power_seller')      | NOT NULL                   | Composite trust badge combining volume, `avg_rating`, response speed, and low dispute rate.             |
| seller_profiles.avg_rating           | DECIMAL(3,2)                                              | NOT NULL, DEFAULT 0        | Denormalized rating updated when bilateral `reviews` are revealed.                                      |
| seller_profiles.review_count         | INT                                                       | NOT NULL, DEFAULT 0        | Distinguishes a `4.8` across 5,000 sales from a `5.0` across 2 sales.                                   |
| seller_profiles.payout_account_id    | VARCHAR(128)                                              | NOT NULL                   | External Stripe Connect / bank settlement reference receiving released escrow funds.                    |
| categories.category_id               | UUID                                                      | PK                         | Node in the hierarchical product taxonomy.                                                              |
| categories.parent_id                 | UUID                                                      | FK -> categories, NULLABLE | Self-referencing pointer (`NULL` for root nodes like `Electronics`).                                    |
| categories.depth                     | SMALLINT                                                  | NOT NULL                   | Tree level (`0, 1, 2...`) for UI hierarchy validation.                                                  |
| categories.is_leaf                   | BOOLEAN                                                   | NOT NULL                   | Enforces invariant that `listings` attach only to specific leaf categories (`Gaming Laptops`).          |
| categories.allowed_attributes_json   | JSONB                                                     | NOT NULL                   | Schema of structured attributes (`ram_gb`, `vintage_year`) valid for listings in this leaf category.    |

### listings, listing_photos & shipping_options (PostgreSQL)

| Column                               | Type                                                      | Constraints                | Why It Exists                                                                                           |
| ------------------------------------ | --------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| listings.listing_id                  | UUID                                                      | PK                         | Unique marketplace listing identifier synced to the search index.                                       |
| listings.seller_id                   | UUID                                                      | FK -> seller_profiles      | Owning seller.                                                                                          |
| listings.category_id                 | UUID                                                      | FK -> categories, INDEX    | Leaf category governing facet filters.                                                                  |
| listings.title / description         | VARCHAR(255) / TEXT                                       | NOT NULL                   | Indexed full-text copy; description word count (`> 100` words) feeds `quality_score`.                   |
| listings.condition                   | ENUM('new', 'like_new', 'good', 'fair', 'refurbished')    | NOT NULL                   | Critical trust expectation in secondhand/vintage marketplaces; benchmarked in "not as described" claims.|
| listings.price_cents / currency      | INT / VARCHAR(3)                                          | NOT NULL                   | Seller's native listing price and ISO currency.                                                         |
| listings.attributes_json             | JSONB                                                     | NOT NULL, GIN INDEX        | Validated key-value attributes conforming to `categories.allowed_attributes_json`.                      |
| listings.quantity                    | INT                                                       | NOT NULL, CHECK (`>= 0`)   | Remaining stock decremented atomically on purchase (`1` for one-of-a-kind vintage items).               |
| listings.quantity_sold               | INT                                                       | NOT NULL, DEFAULT 0        | Social-proof and search-ranking signal.                                                                 |
| listings.view_count                  | BIGINT                                                    | NOT NULL, DEFAULT 0        | Buffered view counter used to compute historical listing conversion rate.                               |
| listings.quality_score               | FLOAT                                                     | NOT NULL, INDEX            | Pre-computed `[0.0, 1.0]` search rank feature (photo count, description depth, price competitiveness).  |
| listings.status                      | ENUM('draft', 'active', 'sold_out', 'removed')            | NOT NULL, INDEX            | Controls search index visibility.                                                                       |
| listing_photos.photo_id              | UUID                                                      | PK                         | Individual listing image metadata row.                                                                  |
| listing_photos.listing_id            | UUID                                                      | FK -> listings, INDEX      | Parent listing (`>= 3` photos boosts `quality_score`).                                                  |
| listing_photos.cdn_url               | VARCHAR(512)                                              | NOT NULL                   | CDN image URL (raw binary stored in object storage).                                                    |
| listing_photos.display_order         | SMALLINT                                                  | NOT NULL                   | `0` = primary card thumbnail; `1..N` = gallery sequence.                                                |
| shipping_options.shipping_option_id  | UUID                                                      | PK                         | Selectable shipping tier for a listing.                                                                 |
| shipping_options.listing_id          | UUID                                                      | FK -> listings, INDEX      | Parent listing.                                                                                         |
| shipping_options.destination_region  | VARCHAR(64)                                               | NOT NULL                   | Target country/zone (`US`, `EU`, `WORLDWIDE`) enabling "Ships to me" search filters.                    |
| shipping_options.price_cents         | INT                                                       | NOT NULL, CHECK (`>= 0`)   | Shipping charge (`0` for free shipping).                                                                |

### orders, reviews & disputes (PostgreSQL)

| Column                          | Type                                                                                           | Constraints                  | Why It Exists                                                                                           |
| ------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| orders.order_id                 | UUID                                                                                           | PK                           | Escrowed transaction contract between `buyer_id` and `seller_id`.                                       |
| orders.buyer_id / seller_id     | UUID                                                                                           | FK -> users / seller_profiles| Counterparties to the transaction.                                                                      |
| orders.listing_id               | UUID                                                                                           | FK -> listings               | Purchased listing.                                                                                      |
| orders.shipping_option_id       | UUID                                                                                           | FK -> shipping_options       | Chosen delivery method.                                                                                 |
| orders.listing_price_cents      | INT                                                                                            | NOT NULL                     | Locked seller price in `listing_currency` at purchase time.                                             |
| orders.buyer_paid_cents         | INT                                                                                            | NOT NULL                     | Amount charged in `buyer_currency` (locks FX rate at checkout).                                         |
| orders.platform_fee             | INT                                                                                            | NOT NULL                     | Marketplace take-rate locked at checkout (discounted for higher `seller_profiles.tier`).                |
| orders.seller_payout            | INT                                                                                            | NOT NULL                     | Net amount held in escrow to release to `payout_account_id` after the 3-day inspection grace window.    |
| orders.tracking_number          | VARCHAR(128)                                                                                   | NULLABLE                     | Carrier tracking ID integrated via webhook to auto-detect `delivered` status.                           |
| orders.status                   | ENUM('paid', 'escrowed', 'shipped', 'delivered', 'completed', 'disputed', 'refunded')          | NOT NULL, INDEX              | Drives escrow hold/release timer: `completed` triggers payout transfer; `disputed` freezes escrow.      |
| orders.idempotency_key          | VARCHAR(64)                                                                                    | UNIQUE, NOT NULL             | Guarantees safe checkout retries without duplicate charges or double stock decrements.                  |
| orders.escrow_release_at        | TIMESTAMP                                                                                      | NULLABLE, INDEX              | Set to `delivered_at + INTERVAL '3 days'`; scanned by escrow release worker when no dispute exists.     |
| reviews.review_id               | UUID                                                                                           | PK                           | Bilateral trust record (`UNIQUE (order_id, reviewer_id)` requires a completed order).                   |
| reviews.order_id                | UUID                                                                                           | FK -> orders, INDEX          | Prevents fake reviews without an actual verified transaction.                                           |
| reviews.reviewer_id/reviewee_id | UUID                                                                                           | FK -> users                  | Supports both buyer-reviewing-seller and seller-reviewing-buyer.                                        |
| reviews.rating / comment        | SMALLINT / TEXT                                                                                | CHECK (`1 <= rating <= 5`)   | Star score and qualitative review checked for incentivized-review abuse.                                |
| reviews.is_revealed             | BOOLEAN                                                                                        | NOT NULL, DEFAULT false      | Kept `false` until both parties submit (or 14-day window expires) so neither can retaliate!             |
| disputes.dispute_id             | UUID                                                                                           | PK                           | Buyer/seller conflict record freezing escrow release.                                                   |
| disputes.order_id               | UUID                                                                                           | FK -> orders, UNIQUE         | At most one dispute lifecycle per order.                                                                |
| disputes.reason                 | ENUM('not_received', 'not_as_described', 'damaged')                                            | NOT NULL                     | Categorizes required evidence (carrier proof vs listing photo comparison).                              |
| disputes.evidence_json          | JSONB                                                                                          | NOT NULL                     | Buyer photos/messages and seller counter-evidence (tracking proof, packing video).                      |
| disputes.status                 | ENUM('open', 'mediation', 'escalated', 'closed')                                               | NOT NULL, INDEX              | Escalation workflow from peer negotiation -> staff mediation -> senior escalation.                      |
| disputes.resolution             | ENUM('full_refund', 'partial_refund', 'replacement', 'dismissed')                              | NULLABLE                     | Dictates how frozen escrow funds are disbursed upon closure.                                            |

---

## ER Diagram

```mermaid
erDiagram
    users ||--o| seller_profiles : "onboards with KYC 1..4"
    categories ||--o{ categories : "parent_id hierarchy"
    categories ||--o{ listings : "leaf category schema"
    seller_profiles ||--o{ listings : "publishes items"
    listings ||--o{ listing_photos : "ordered CDN gallery"
    listings ||--o{ shipping_options : "configures carrier rates"
    users ||--o{ orders : "purchases as buyer"
    seller_profiles ||--o{ orders : "fulfills and receives escrow"
    listings ||--o{ orders : "decremented on purchase"
    orders ||--o{ reviews : "unlocks double-blind bilateral reviews"
    orders ||--o| disputes : "freezes escrow during mediation"

    users {
        UUID user_id PK
        VARCHAR email UK
        TIMESTAMP created_at
    }
    seller_profiles {
        UUID seller_id PK, FK
        SMALLINT kyc_level
        ENUM tier
        DECIMAL avg_rating
        INT review_count
        VARCHAR payout_account_id
    }
    categories {
        UUID category_id PK
        UUID parent_id FK
        SMALLINT depth
        BOOLEAN is_leaf
        JSONB allowed_attributes_json
    }
    listings {
        UUID listing_id PK
        UUID seller_id FK
        UUID category_id FK
        VARCHAR title
        ENUM condition
        INT price_cents
        VARCHAR currency
        JSONB attributes_json
        INT quantity
        INT quantity_sold
        BIGINT view_count
        FLOAT quality_score
        ENUM status
    }
    listing_photos {
        UUID photo_id PK
        UUID listing_id FK
        VARCHAR cdn_url
        SMALLINT display_order
    }
    shipping_options {
        UUID shipping_option_id PK
        UUID listing_id FK
        VARCHAR destination_region
        INT price_cents
    }
    orders {
        UUID order_id PK
        UUID buyer_id FK
        UUID seller_id FK
        UUID listing_id FK
        UUID shipping_option_id FK
        INT listing_price_cents
        INT buyer_paid_cents
        INT platform_fee
        INT seller_payout
        VARCHAR tracking_number
        ENUM status
        VARCHAR idempotency_key UK
        TIMESTAMP escrow_release_at
    }
    reviews {
        UUID review_id PK
        UUID order_id FK
        UUID reviewer_id FK
        UUID reviewee_id FK
        SMALLINT rating
        TEXT comment
        BOOLEAN is_revealed
    }
    disputes {
        UUID dispute_id PK
        UUID order_id FK, UK
        ENUM reason
        JSONB evidence_json
        ENUM status
        ENUM resolution
    }
```

---

## Data Flow

1. **Seller onboarding** -- User registers and requests seller access. KYC verification progresses through levels: email verification (level 1), government ID upload (level 2), address verification (level 3), business documentation (level 4). Each level unlocks higher selling limits. A `seller_profiles` row is created.

2. **Listing creation** -- Seller selects a leaf category, which determines the available attributes (from allowed_attributes_json). They fill in title, description, condition, price, and category-specific attributes. Photos are uploaded and assigned display_order. Shipping options are configured. The listing starts as draft, then published to active.

3. **Quality scoring** -- The platform computes quality_score based on: number of photos (min 3 for high score), description word count (>100 words), price competitiveness (compared to similar listings), seller rating, and historical conversion rate. Quality_score influences search ranking.

4. **Discovery** -- Buyers browse by category tree or search by keywords. Results are ranked by a combination of quality_score, relevance, seller tier, view_count, and quantity_sold. Filters apply on category attributes, price range, condition, shipping destination, and seller rating.

5. **Purchase** -- Buyer selects a listing and shipping option. Payment is authorized through the payment processor. An `orders` row is created with status=paid. The platform_fee and seller_payout are calculated and locked. Listing quantity is decremented.

6. **Escrow** -- Payment funds are held in escrow (status=escrowed). The seller is notified to ship. This is the critical trust mechanism: the buyer's money is held by the platform, not sent to the seller.

7. **Shipping** -- Seller ships the item and enters the tracking_number. Order status changes to shipped. The buyer can track delivery.

8. **Delivery confirmation** -- When tracking shows delivered, or the buyer confirms receipt, status changes to delivered. A grace period (e.g., 3 days) begins for the buyer to inspect the item.

9. **Escrow release** -- After the grace period without dispute, status changes to completed. Escrow is released: seller_payout is transferred to the seller's payout_account_id. Platform retains platform_fee as revenue.

10. **Bilateral reviews** -- Both buyer and seller are prompted to leave reviews. Reviews are held until both parties submit (or the review window closes), then revealed simultaneously. Seller's avg_rating and review_count are updated. Tier re-evaluation may occur.

11. **Dispute flow** -- If the buyer is unhappy (item not received, not as described, damaged):
    - Buyer opens a dispute (status=open) with reason and evidence (photos, messages)
    - Seller responds with counter-evidence (tracking proof, listing photos)
    - If unresolved, status changes to mediation and platform staff reviews
    - Resolution options: full_refund (escrow returned to buyer), partial_refund, replacement (seller ships new item), dismissed (escrow released to seller)
    - If either party disagrees, dispute can be escalated

### Purchase and Escrow Flow

```mermaid
flowchart TD
    A[Buyer selects listing + shipping] --> B[Authorize payment]
    B --> C[Create order: status=paid]
    C --> D[Calculate platform_fee + seller_payout]
    D --> E[Decrement listing quantity]
    E --> F[Hold funds in escrow: status=escrowed]
    F --> G[Notify seller to ship]
    G --> H[Seller ships + enters tracking_number]
    H --> I[status=shipped]
    I --> J[Tracking shows delivered]
    J --> K[status=delivered]
    K --> L[Grace period: 3 days]
    L --> M{Buyer files dispute?}
    M -- No --> N[status=completed]
    N --> O[Release escrow to seller]
    O --> P[Platform retains platform_fee]
    M -- Yes --> Q[Open dispute]
```

### Dispute Resolution Flow

```mermaid
flowchart TD
    A[Buyer opens dispute<br/>with reason + evidence] --> B[status=open]
    B --> C[Seller responds<br/>with counter-evidence]
    C --> D{Resolved between<br/>buyer and seller?}
    D -- Yes --> E[Apply agreed resolution]
    D -- No --> F[status=mediation<br/>Platform staff reviews]
    F --> G{Resolution decision}
    G --> H[Full refund:<br/>escrow returned to buyer]
    G --> I[Partial refund]
    G --> J[Replacement:<br/>seller ships new item]
    G --> K[Dismissed:<br/>escrow released to seller]
    H --> L{Party disagrees?}
    I --> L
    J --> L
    K --> L
    L -- Yes --> M[status=escalated<br/>Senior review]
    L -- No --> N[Dispute closed]
```

---

## Interview Discussion Points

**Q: Why escrow instead of direct payment to sellers?**
Without escrow, the marketplace has no leverage over the transaction. If a buyer pays a seller directly and the item never arrives, the platform cannot intervene. Escrow gives the platform control: funds are released only after successful delivery. This is what makes strangers willing to transact.

**Q: How do you prevent review manipulation?**
Several mechanisms: (1) Reviews require a completed order (no fake reviews without a purchase). (2) Bilateral reveal prevents retaliation. (3) Anomaly detection flags suspicious patterns (many 5-star reviews from new accounts). (4) Review text is checked for incentivized language ("seller offered me a discount for 5 stars").

**Q: How does the category hierarchy scale?**
The self-referencing tree with depth and is_leaf flags supports any depth. For performance, the full category tree is cached (it changes infrequently). Breadcrumb navigation (Electronics > Computers > Laptops > Gaming) is computed by walking parent_id up to root. Category-specific attributes enable structured filtering without schema changes.

**Q: How do you handle multi-currency?**
Each listing has its own currency. At checkout, the platform converts to the buyer's preferred currency using current exchange rates. The order stores the original listing currency and price for the seller, plus the converted amount for the buyer. Exchange rate risk is managed by the platform.

**Q: Why seller tiers instead of just ratings?**
Ratings alone do not capture the full picture. A seller with a 4.8 rating but 3 sales is very different from one with 4.7 and 10,000 sales. Tiers combine multiple signals (rating, volume, response rate, dispute rate) into a single, actionable badge that buyers understand. Tiers also give the platform levers to incentivize desired behavior (lower fees for top-rated sellers).
