# Data Model: E-commerce Inventory & Orders (Amazon)

An e-commerce inventory system must handle the critical challenge of selling physical goods without overselling. The core tension is between showing accurate availability to millions of concurrent browsers while ensuring that checkout does not sell more units than exist. This model uses a reservation-based pattern with TTLs to hold inventory during checkout without permanently locking it.

## High-Level Architecture

```mermaid
graph TD
    User[User / Browser] --> LB[Load Balancer]
    LB --> API[API Gateway]

    subgraph Application Services
        CatalogSvc[Catalog Service]
        CartSvc[Cart Service]
        CheckoutSvc[Checkout Service]
        InventorySvc[Inventory Service]
        OrderSvc[Order Service]
    end

    API --> CatalogSvc
    API --> CartSvc
    API --> CheckoutSvc

    CatalogSvc --> PG[(PostgreSQL<br/>products, skus)]
    CartSvc --> PG
    CheckoutSvc --> InventorySvc
    CheckoutSvc --> PaymentGW[Payment Gateway<br/>Stripe]
    CheckoutSvc --> OrderSvc

    InventorySvc --> PG
    InventorySvc -->|Optimistic Lock| InvTable[(inventory +<br/>inventory_reservations)]
    OrderSvc --> PG

    BgJob[Background Job<br/>Reservation Expiry] -->|Sweep expired TTLs| InvTable
    Warehouse[Warehouse / Fulfillment] --> OrderSvc
```

---

## Table Responsibilities

| Table                      | Purpose                                                    | Storage             | Key Characteristic                                                |
| -------------------------- | ---------------------------------------------------------- | ------------------- | ----------------------------------------------------------------- |
| **products**               | Parent catalog entries (title, brand, category)            | PostgreSQL + Cache  | Read-heavy catalog container grouping concrete SKUs               |
| **skus**                   | Sellable variants (size/color) with canonical integer price| PostgreSQL + Cache  | Atomic unit of stock, pricing (`price_cents`), and barcode lookup |
| **warehouses**             | Physical fulfillment centers and geo-coordinates           | PostgreSQL          | Enables proximity-based stock allocation during checkout          |
| **inventory**              | Per-SKU, per-warehouse stock counts (`available/reserved`) | PostgreSQL          | Protected by optimistic locking (`version`) + `CHECK (>= 0)`      |
| **cart_items**             | Persistent shopping cart lines with price snapshots        | PostgreSQL / Redis  | Non-blocking (`available_qty` untouched until checkout starts)    |
| **inventory_reservations** | Short-lived (15-min TTL) stock holds during checkout       | PostgreSQL          | Swept by expiry worker to prevent abandoned checkouts locking stock|
| **orders**                 | Customer purchase header, payment state, idempotency key   | PostgreSQL          | Exactly-once creation via `idempotency_key`                       |
| **order_items**            | Line items pinned to a specific warehouse and unit price   | PostgreSQL          | Independent fulfillment state machine (`picked` -> `delivered`)   |

---

## Detailed Field Descriptions

### products (PostgreSQL)

| Column      | Type                               | Constraints      | Why It Exists                                                                          |
| ----------- | ---------------------------------- | ---------------- | -------------------------------------------------------------------------------------- |
| product_id  | UUID                               | PK               | Groups all variant SKUs (e.g., all sizes/colors of one shoe model) on one detail page. |
| title       | VARCHAR(255)                       | NOT NULL         | Display name indexed for catalog browse and search sync.                               |
| description | TEXT                               | NOT NULL         | Rich product specification copy.                                                       |
| category_id | UUID                               | NOT NULL, INDEX  | Taxonomy foreign key for category navigation and facet filtering.                      |
| brand       | VARCHAR(128)                       | NOT NULL, INDEX  | Brand filter and merchandising dimension.                                              |
| status      | ENUM('draft', 'active', 'archived')| NOT NULL         | Controls storefront visibility without deleting historical order references.           |
| created_at  | TIMESTAMP                          | NOT NULL         | Used for "New Arrivals" sorting and catalog auditing.                                  |

### skus (PostgreSQL)

| Column          | Type         | Constraints              | Why It Exists                                                                                       |
| --------------- | ------------ | ------------------------ | --------------------------------------------------------------------------------------------------- |
| sku_id          | UUID         | PK                       | Exact sellable item key referenced by `inventory`, `cart_items`, and `order_items`.                 |
| product_id      | UUID         | FK -> products, INDEX    | Links variant back to its parent product page.                                                      |
| sku_code        | VARCHAR(64)  | UNIQUE, NOT NULL         | Human/scanner-readable warehouse stock-keeping code (e.g., `SHOE-BLK-10`).                          |
| attributes_json | JSONB        | NOT NULL                 | Variant dimensions (`{"color": "Black", "size": "10"}`) without rigid column sprawl per category.   |
| price_cents     | INT          | NOT NULL, CHECK (`> 0`)  | Current unit price in smallest currency unit (cents) to eliminate floating-point rounding bugs.     |
| currency        | VARCHAR(3)   | NOT NULL                 | ISO 4217 currency code (e.g., `USD`).                                                               |
| weight_grams    | INT          | NOT NULL                 | Drives shipping carrier rate calculation at checkout.                                               |
| is_active       | BOOLEAN      | NOT NULL, DEFAULT true   | Allows discontinuing one variant while sibling SKUs remain purchasable.                             |

### warehouses (PostgreSQL)

| Column       | Type         | Constraints      | Why It Exists                                                                                |
| ------------ | ------------ | ---------------- | -------------------------------------------------------------------------------------------- |
| warehouse_id | UUID         | PK               | Identifies the physical fulfillment center holding stock.                                    |
| code         | VARCHAR(16)  | UNIQUE, NOT NULL | Operational facility code (e.g., `US-WEST-ONT8`).                                            |
| region       | VARCHAR(64)  | NOT NULL, INDEX  | Shipping zone used to select the closest warehouse with `available_qty >= requested`.        |
| lat          | DECIMAL(9,6) | NOT NULL         | Facility latitude for distance/shipping-SLA calculation.                                     |
| lng          | DECIMAL(9,6) | NOT NULL         | Facility longitude for distance/shipping-SLA calculation.                                    |
| is_active    | BOOLEAN      | DEFAULT true     | Temporarily excludes a warehouse from new allocations during weather events or maintenance.  |

### inventory (PostgreSQL)

| Column        | Type      | Constraints                        | Why It Exists                                                                                               |
| ------------- | --------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| sku_id        | UUID      | PK (composite), FK -> skus         | Partitions stock counts per sellable SKU.                                                                   |
| warehouse_id  | UUID      | PK (composite), FK -> warehouses   | Tracks physical location so multi-warehouse split shipments can be allocated accurately.                    |
| available_qty | INT       | NOT NULL, CHECK (`>= 0`)           | Units immediately open to reserve; DB-level `CHECK (available_qty >= 0)` makes negative stock impossible.   |
| reserved_qty  | INT       | NOT NULL, CHECK (`>= 0`)           | Units locked in active 15-minute checkout sessions (`inventory_reservations`).                              |
| sold_qty      | INT       | NOT NULL, CHECK (`>= 0`)           | Cumulative paid units awaiting warehouse pick/ship reconciliation.                                          |
| version       | INT       | NOT NULL, DEFAULT 1                | Optimistic concurrency token: `UPDATE ... SET version = version + 1 WHERE version = :expected`.             |
| updated_at    | TIMESTAMP | NOT NULL                           | Tracks last stock mutation for CDC cache invalidation.                                                      |

**Why separate `available_qty`, `reserved_qty`, and `sold_qty` with a `CHECK (>= 0)` constraint?** Physical warehouse shelf stock equals `available_qty + reserved_qty` (until picked/shipped), while shoppers should only see `available_qty`. Tracking all three buckets preserves the conservation invariant (`physical_on_hand = available_qty + reserved_qty + unshipped_sold`) so lost reservations or double-allocations are detectable via audit queries.

### cart_items (PostgreSQL / Redis)

| Column               | Type      | Constraints             | Why It Exists                                                                                            |
| -------------------- | --------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| user_id              | UUID      | PK (composite)          | Scopes the shopping cart to a customer (or guest session UUID).                                          |
| sku_id               | UUID      | PK (composite), FK      | Ensures one row per SKU per cart; adding the same item increments `quantity`.                            |
| quantity             | INT       | NOT NULL, CHECK (`> 0`) | Desired unit count.                                                                                      |
| price_snapshot_cents | INT       | NOT NULL                | Captures SKU price at cart-add time so checkout can alert the buyer if the price changed in the interim. |
| added_at             | TIMESTAMP | NOT NULL                | Supports abandoned-cart reminders and TTL cleanup.                                                       |

### inventory_reservations (PostgreSQL)

| Column         | Type                                     | Constraints                | Why It Exists                                                                                         |
| -------------- | ---------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------- |
| reservation_id | UUID                                     | PK                         | Unique hold record created when checkout begins.                                                      |
| order_id       | UUID                                     | FK -> orders, NULLABLE     | Bound once the `orders` row is created; allows releasing all holds if payment fails.                  |
| sku_id         | UUID                                     | FK -> skus, NOT NULL       | Reserved SKU.                                                                                         |
| warehouse_id   | UUID                                     | FK -> warehouses, NOT NULL | Specific warehouse from which `available_qty` was deducted.                                           |
| quantity       | INT                                      | NOT NULL, CHECK (`> 0`)    | Number of units held in `inventory.reserved_qty`.                                                     |
| status         | ENUM('active', 'confirmed', 'released')  | NOT NULL, INDEX            | `active` during checkout, `confirmed` on payment capture, `released` on timeout or payment decline.   |
| expires_at     | TIMESTAMP                                | NOT NULL, INDEX            | Partial index `WHERE status = 'active'` lets the expiry sweeper reclaim abandoned holds in O(expired).|
| created_at     | TIMESTAMP                                | NOT NULL                   | Audit timestamp for hold duration metrics.                                                            |

### orders & order_items (PostgreSQL)

| Column                        | Type                                                                               | Constraints            | Why It Exists                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| orders.order_id               | UUID                                                                               | PK                     | Customer-facing order identifier.                                                                   |
| orders.user_id                | UUID                                                                               | NOT NULL, INDEX        | Buyer account for order history lookups.                                                            |
| orders.status                 | ENUM('pending_payment', 'paid', 'fulfilling', 'shipped', 'delivered', 'cancelled') | NOT NULL               | Top-level order state machine summarizing payment and fulfillment progress.                         |
| orders.total_cents            | INT                                                                                | NOT NULL               | Exact total charged (items + tax + shipping - discounts) in cents.                                  |
| orders.currency               | VARCHAR(3)                                                                         | NOT NULL               | ISO 4217 settlement currency.                                                                       |
| orders.idempotency_key        | VARCHAR(64)                                                                        | UNIQUE, NOT NULL       | Guarantees clicking "Place Order" twice during a network retry creates only one order and charge.   |
| orders.shipping_address_json  | JSONB                                                                              | NOT NULL               | Immutable snapshot of delivery address at purchase time (unaffected if user edits profile address). |
| orders.created_at             | TIMESTAMP                                                                          | NOT NULL, INDEX        | Purchase timestamp.                                                                                 |
| order_items.order_item_id     | UUID                                                                               | PK                     | Line-item identifier supporting split shipments across multiple warehouses.                         |
| order_items.order_id          | UUID                                                                               | FK -> orders, INDEX    | Parent order reference.                                                                             |
| order_items.sku_id            | UUID                                                                               | FK -> skus, NOT NULL   | Purchased SKU.                                                                                      |
| order_items.warehouse_id      | UUID                                                                               | FK -> warehouses       | Assigned fulfillment warehouse transferred from the confirmed `inventory_reservations` row.         |
| order_items.quantity          | INT                                                                                | NOT NULL, CHECK (`> 0`)| Units purchased on this line.                                                                       |
| order_items.unit_price_cents  | INT                                                                                | NOT NULL               | Locked unit price at purchase time for receipts and partial refunds.                                |
| order_items.status            | ENUM('allocated', 'picked', 'packed', 'shipped', 'delivered', 'cancelled')         | NOT NULL               | Granular warehouse fulfillment lifecycle per line item.                                             |

---

## ER Diagram

```mermaid
erDiagram
    products ||--o{ skus : "has sellable variants"
    skus ||--o{ inventory : "stocked per warehouse"
    warehouses ||--o{ inventory : "holds physical stock"
    skus ||--o{ cart_items : "added with price snapshot"
    inventory ||--o{ inventory_reservations : "locks stock via 15-min TTL"
    orders ||--o{ inventory_reservations : "confirms or releases holds"
    orders ||--o{ order_items : "contains line items"
    skus ||--o{ order_items : "purchased variant"
    warehouses ||--o{ order_items : "ships from facility"

    products {
        UUID product_id PK
        VARCHAR title
        TEXT description
        UUID category_id
        VARCHAR brand
        ENUM status
        TIMESTAMP created_at
    }
    skus {
        UUID sku_id PK
        UUID product_id FK
        VARCHAR sku_code UK
        JSONB attributes_json
        INT price_cents
        VARCHAR currency
        INT weight_grams
        BOOLEAN is_active
    }
    warehouses {
        UUID warehouse_id PK
        VARCHAR code UK
        VARCHAR region
        DECIMAL lat
        DECIMAL lng
        BOOLEAN is_active
    }
    inventory {
        UUID sku_id PK, FK
        UUID warehouse_id PK, FK
        INT available_qty
        INT reserved_qty
        INT sold_qty
        INT version
        TIMESTAMP updated_at
    }
    cart_items {
        UUID user_id PK
        UUID sku_id PK, FK
        INT quantity
        INT price_snapshot_cents
        TIMESTAMP added_at
    }
    inventory_reservations {
        UUID reservation_id PK
        UUID order_id FK
        UUID sku_id FK
        UUID warehouse_id FK
        INT quantity
        ENUM status
        TIMESTAMP expires_at
        TIMESTAMP created_at
    }
    orders {
        UUID order_id PK
        UUID user_id
        ENUM status
        INT total_cents
        VARCHAR currency
        VARCHAR idempotency_key UK
        JSONB shipping_address_json
        TIMESTAMP created_at
    }
    order_items {
        UUID order_item_id PK
        UUID order_id FK
        UUID sku_id FK
        UUID warehouse_id FK
        INT quantity
        INT unit_price_cents
        ENUM status
    }
```

---

## Data Flow

1. **Browse products** -- Users query products and skus. Inventory availability (available_qty > 0) is checked to show "In Stock" or "Out of Stock."

2. **Add to cart** -- A cart_items row is created with the current price_snapshot_cents. No inventory is reserved yet (carts are long-lived; reserving here would lock stock for days).

3. **Checkout initiated** -- The system attempts to reserve inventory for each cart item by creating `inventory_reservations` with a 15-minute TTL. The inventory record's `reserved_qty` is incremented and `available_qty` is decremented, using the optimistic lock version. If available_qty is insufficient, the item is shown as "Out of Stock."

4. **Payment processing** -- The payment processor authorizes the charge. The order is created with status=pending_payment and the idempotency_key prevents duplicate orders.

5. **Payment confirmed** -- On successful payment:

   - Order status updated to paid
   - Reservation status updated to confirmed
   - Inventory: reserved_qty decremented, sold_qty incremented
   - Order_items created with the confirmed warehouse and unit_price

6. **Reservation expiry** -- A background job periodically scans for reservations where `expires_at < NOW()` and status=active. Expired reservations are released: reservation status set to released, inventory available_qty incremented, reserved_qty decremented.

7. **Fulfillment** -- Warehouse picks, packs, and ships items. Order_items status updated to shipped, then delivered. Order status follows the latest item status.

8. **Cancellation** -- If an order is cancelled before shipping, inventory is restored: available_qty incremented, sold_qty decremented. Refund is issued via the payment processor.

```mermaid
flowchart TD
    A[User browses products] --> B[Query products + skus<br/>Check available_qty > 0]
    B --> C[Add to cart<br/>Create cart_item with price_snapshot<br/>No inventory reserved yet]
    C --> D[User initiates checkout]
    D --> E[For each cart item:<br/>Create inventory_reservation<br/>TTL = 15 minutes]
    E --> F{available_qty<br/>sufficient?}
    F -->|No| G[Show Out of Stock]
    F -->|Yes| H[Decrement available_qty<br/>Increment reserved_qty<br/>Optimistic lock on version]
    H --> I[Process payment<br/>Create order with idempotency_key]
    I --> J{Payment<br/>successful?}
    J -->|No| K[Release reservation<br/>Restore available_qty]
    J -->|Yes| L[Update order status = paid<br/>Reservation status = confirmed]
    L --> M[Decrement reserved_qty<br/>Increment sold_qty]
    M --> N[Create order_items<br/>with warehouse + unit_price]
    N --> O[Fulfillment:<br/>pick, pack, ship]
    O --> P[Update order_items<br/>shipped then delivered]

    Q[Background job] --> R{Scan reservations<br/>expires_at < NOW?}
    R -->|Expired| S[Release: status=released<br/>Restore available_qty<br/>Decrement reserved_qty]
```

---

## Interview Discussion Points

**Q: Why not reserve inventory when adding to cart?**
Carts are long-lived (days to weeks). Reserving at cart-add time would lock inventory for extended periods, causing phantom stock-outs. Reservation should only happen during the short checkout window (10-15 minutes).

**Q: How do you handle flash sales with 10,000 concurrent buyers for 100 items?**
Optimistic locking on the inventory version field. All 10,000 users can read concurrently. When they attempt to reserve, only updates where the version matches succeed. Failed attempts retry with fresh data. For extreme cases, use Redis atomic decrements as a fast pre-check before hitting the database.

**Q: Why store price in cents as INT instead of DECIMAL?**
Floating-point arithmetic causes rounding errors (0.1 + 0.2 = 0.30000000000000004). Cents as integers eliminate this entirely. All monetary calculations are exact. Display formatting (inserting the decimal point) is a presentation concern.

**Q: What if the price changes between cart add and checkout?**
The cart stores price_snapshot_cents at add time. At checkout, compare snapshot against current SKU price. If different, notify the user and let them confirm. Some businesses honor the lower price; others always use current price. The snapshot enables both policies.
