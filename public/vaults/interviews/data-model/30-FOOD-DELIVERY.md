# Data Model: Food Delivery (DoorDash/Uber Eats)

A food delivery platform coordinates three parties in real time: customers ordering food, restaurants preparing it, and drivers delivering it. The data model must handle menu management with real-time availability, order lifecycle across multiple status transitions, driver matching using geospatial queries, live location tracking, and split payments to restaurants and drivers. The core challenge is coordinating these three independent actors with different incentives and constraints.

---

## High-Level Architecture

```mermaid
graph TD
    Customer[Customer App]
    Restaurant[Restaurant App]
    Driver[Driver App]
    LB[Load Balancer]
    API[API Gateway]

    subgraph Application Services
        OrderSvc[Order Service]
        MatchSvc[Driver Matching Service]
        MenuSvc[Menu Service]
        TrackSvc[Tracking Service]
        PaySvc[Payment Service]
        PayoutSvc[Payout Service]
    end

    subgraph Data Stores
        PG[(PostgreSQL)]
        Redis[(Redis<br/>Driver Locations)]
    end

    subgraph External
        PayGW[Payment Gateway]
        MapAPI[Maps / Routing API]
    end

    MQ[Message Queue / Events]

    Customer --> LB
    Restaurant --> LB
    Driver --> LB
    LB --> API
    API --> OrderSvc
    API --> MenuSvc
    API --> TrackSvc
    OrderSvc --> PG
    OrderSvc --> PaySvc
    OrderSvc --> MQ
    MatchSvc --> Redis
    MatchSvc --> PG
    MenuSvc --> PG
    TrackSvc --> Redis
    PaySvc --> PayGW
    PaySvc --> PG
    PayoutSvc --> PG
    PayoutSvc --> PayGW
    MQ --> MatchSvc
    MQ --> PayoutSvc
    Driver -- GPS updates --> TrackSvc
    MatchSvc --> MapAPI
```

---

## Table Responsibilities

| Table                | Purpose                                                       | Storage                   | Key Characteristic                                                |
| -------------------- | ------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------- |
| **restaurants**      | Store location, open/busy flags, prep time & commission rate  | PostgreSQL (`PostGIS`)    | Spatial `GIST` index powers nearby restaurant discovery           |
| **menu_items**       | Dish catalog, base prices, modifier groups & live availability| PostgreSQL + Cache        | Real-time `is_available` toggle when kitchen 86s an ingredient    |
| **drivers**          | Courier profiles, vehicle class, rating & `acceptance_rate`   | PostgreSQL                | Feeds dispatch ranking alongside live Redis coordinates           |
| **driver_locations** | Sub-second courier GPS coordinates and availability status    | Redis (`GEO` ZSET + Hash) | Updated every 3-5s; queried via `GEOSEARCH` near restaurant       |
| **orders**           | 3-party order state machine, fee breakdown & delivery address | PostgreSQL                | Coordinates customer, restaurant kitchen, and assigned courier    |
| **order_items**      | Immutable dish name, price, and customization snapshots       | PostgreSQL                | Insulates historical receipts from subsequent menu edits          |
| **deliveries**       | Courier assignment, pickup/dropoff timestamps & route metrics | PostgreSQL                | Decouples courier dispatch attempts from kitchen order prep       |
| **payments**         | Customer payment authorization (at order) & capture (delivery)| PostgreSQL                | Two-phase auth/capture avoids refunding restaurant cancellations  |
| **payouts**          | Split settlement records for restaurants and couriers         | PostgreSQL                | Computes net commission deduction and driver base + distance + tip|

---

## Detailed Field Descriptions

### restaurants & menu_items (PostgreSQL)

| Column                           | Type                     | Constraints              | Why It Exists                                                                                           |
| -------------------------------- | ------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| restaurants.restaurant_id        | UUID                     | PK                       | Unique merchant store identifier.                                                                       |
| restaurants.name                 | VARCHAR(255)             | NOT NULL                 | Storefront display name.                                                                                |
| restaurants.cuisine_tags         | `VARCHAR[]`              | GIN INDEX                | Powers category browse (`thai`, `pizza`, `halal`).                                                      |
| restaurants.location             | GEOGRAPHY(POINT, 4326)   | NOT NULL, GIST INDEX     | Spatial coordinate queried for restaurants within delivery radius of the customer.                      |
| restaurants.is_open              | BOOLEAN                  | NOT NULL                 | Operating-hours flag toggled automatically by schedule or tablet heartbeat.                             |
| restaurants.accepting_orders     | BOOLEAN                  | NOT NULL, DEFAULT true   | Manual "Kitchen Busy / Pause Orders" switch without changing regular operating hours.                   |
| restaurants.avg_prep_minutes     | INT                      | NOT NULL                 | Rolling prep-time estimate used both for customer ETA and for timing when to dispatch a driver.         |
| restaurants.commission_rate      | DECIMAL(4,3)             | NOT NULL                 | Contractual platform take-rate (e.g., `0.220` = 22%) used when scheduling restaurant `payouts`.         |
| restaurants.rating               | DECIMAL(2,1)             | NOT NULL                 | Denormalized store rating for discovery ranking.                                                        |
| menu_items.item_id               | UUID                     | PK                       | Unique dish identifier.                                                                                 |
| menu_items.restaurant_id         | UUID                     | FK -> restaurants, INDEX | Owning restaurant menu.                                                                                 |
| menu_items.name                  | VARCHAR(255)             | NOT NULL                 | Dish title copied into `order_items.name_snapshot` at checkout.                                         |
| menu_items.price_cents           | INT                      | NOT NULL, CHECK (`>= 0`) | Dish base price in cents.                                                                               |
| menu_items.modifier_groups_json  | JSONB                    | NOT NULL                 | Nested customization rules (`{"group": "Spice Level", "min": 1, "max": 1, "options": [...]}`).          |
| menu_items.is_available          | BOOLEAN                  | NOT NULL, DEFAULT true   | Instant out-of-stock toggle when a restaurant runs out of an item mid-service.                          |

### drivers (PostgreSQL) & driver_locations (Redis)

| Column                           | Type                                                 | Constraints        | Why It Exists                                                                                           |
| -------------------------------- | ---------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------- |
| drivers.driver_id                | UUID                                                 | PK                 | Unique courier account identifier.                                                                      |
| drivers.vehicle_type             | ENUM('bike', 'scooter', 'car')                       | NOT NULL           | Prevents assigning large catering orders or highway routes to bicycles.                                 |
| drivers.status                   | ENUM('offline', 'online', 'assigned', 'delivering')  | NOT NULL, INDEX    | Eligibility state mirrored in Redis for fast dispatch filtering.                                        |
| drivers.rating                   | DECIMAL(2,1)                                         | NOT NULL           | Quality signal weighted in candidate scoring.                                                           |
| drivers.acceptance_rate          | DECIMAL(4,3)                                         | NOT NULL           | Rolling offer acceptance ratio used to deprioritize couriers likely to stall dispatch timeouts.         |
| driver_locations.driver_id       | STRING                                               | ZSET member + Hash | Indexed via `GEOADD` (52-bit geohash) for `< 10ms` spatial search around `restaurants.location`.        |
| driver_locations.lat / lng       | FLOAT                                                | Updated every 3-5s | Streams live courier map pin to the customer once `status = 'en_route'`.                                |
| driver_locations.status          | STRING                                               | Companion Hash TTL | Mirrors `online`/`assigned` with a 30s TTL so disconnected couriers drop out of matching automatically. |

### orders, order_items & deliveries (PostgreSQL)

| Column                            | Type                                                                                                 | Constraints               | Why It Exists                                                                                          |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------ |
| orders.order_id                   | UUID                                                                                                 | PK                        | Central 3-party coordination identifier.                                                               |
| orders.customer_id                | UUID                                                                                                 | NOT NULL, INDEX           | Ordering customer.                                                                                     |
| orders.restaurant_id              | UUID                                                                                                 | FK -> restaurants, INDEX  | Preparing restaurant.                                                                                  |
| orders.driver_id                  | UUID                                                                                                 | FK -> drivers, NULLABLE   | Remains `NULL` while kitchen starts prep; populated ~5 min before ready time so driver does not wait.  |
| orders.status                     | ENUM('placed', 'accepted', 'preparing', 'ready', 'picked_up', 'en_route', 'delivered', 'cancelled')  | NOT NULL, INDEX           | 8-state lifecycle driving tablet alerts, dispatch timing, and payment capture.                         |
| orders.subtotal_cents             | INT                                                                                                  | NOT NULL                  | Sum of food items + modifiers before tax, tip, and delivery fee; basis for restaurant commission.      |
| orders.delivery_fee_cents         | INT                                                                                                  | NOT NULL                  | Distance/surge delivery fee charged to customer.                                                       |
| orders.tax_cents / tip_cents      | INT                                                                                                  | NOT NULL                  | Pass-through tax and 100%-to-driver tip in cents.                                                      |
| orders.delivery_address_json      | JSONB                                                                                                | NOT NULL                  | Snapshot of drop-off coordinates, apartment buzzer instructions, and drop-off preference.              |
| order_items.order_item_id         | UUID                                                                                                 | PK                        | Individual cart line on the order.                                                                     |
| order_items.order_id              | UUID                                                                                                 | FK -> orders, INDEX       | Parent order.                                                                                          |
| order_items.item_id               | UUID                                                                                                 | FK -> menu_items          | Reference for dish popularity analytics.                                                               |
| order_items.name_snapshot         | VARCHAR(255)                                                                                         | NOT NULL                  | Frozen dish name at order time.                                                                        |
| order_items.price_snapshot        | INT                                                                                                  | NOT NULL                  | Frozen unit price (including selected modifiers) in cents.                                             |
| order_items.quantity              | INT                                                                                                  | NOT NULL, CHECK (`> 0`)   | Item count.                                                                                            |
| order_items.customizations_json   | JSONB                                                                                                | NOT NULL                  | Selected modifiers (`["No onions", "Extra cheese (+$1.50)"]`) printed on kitchen ticket.               |
| deliveries.delivery_id            | UUID                                                                                                 | PK                        | Tracks courier fulfillment leg (supports re-dispatching a new delivery if first courier cancels).      |
| deliveries.order_id               | UUID                                                                                                 | FK -> orders, INDEX       | Associated food order.                                                                                 |
| deliveries.driver_id              | UUID                                                                                                 | FK -> drivers, INDEX      | Assigned courier.                                                                                      |
| deliveries.distance_km            | DECIMAL(6,2)                                                                                         | NOT NULL                  | Road-network distance used to compute courier `distance_bonus`.                                        |
| deliveries.picked_up_at/delivered | TIMESTAMP                                                                                            | NULLABLE                  | Exact timestamps for courier SLA auditing and cold-food dispute resolution.                            |

### payments & payouts (PostgreSQL)

| Column                 | Type                                                  | Constraints              | Why It Exists                                                                                           |
| ---------------------- | ----------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| payments.payment_id    | UUID                                                  | PK                       | Customer charge record.                                                                                 |
| payments.order_id      | UUID                                                  | FK -> orders, UNIQUE     | Enforces at most one active charge per order.                                                           |
| payments.amount_cents  | INT                                                   | NOT NULL                 | Total authorized/captured amount (`subtotal + delivery_fee + tax + tip`).                               |
| payments.status        | ENUM('authorized', 'captured', 'voided', 'refunded')  | NOT NULL                 | `authorized` at checkout, `captured` on `delivered`, or `voided` if restaurant times out/cancels.       |
| payments.idempotency_key| VARCHAR(64)                                          | UNIQUE, NOT NULL         | Prevents double-charging on checkout retries.                                                           |
| payouts.payout_id      | UUID                                                  | PK                       | Outbound settlement credit generated upon delivery completion.                                          |
| payouts.order_id       | UUID                                                  | FK -> orders, INDEX      | Each delivered order generates 2 rows: one `restaurant` payout and one `driver` payout.                 |
| payouts.recipient_type | ENUM('restaurant', 'driver')                          | NOT NULL                 | Distinguishes merchant weekly settlement from courier daily/instant cash-out.                           |
| payouts.recipient_id   | UUID                                                  | NOT NULL, INDEX          | Target `restaurant_id` or `driver_id`.                                                                  |
| payouts.amount_cents   | INT                                                   | NOT NULL                 | Net transfer (`subtotal * (1 - commission_rate)` for restaurant; `base_pay + distance_bonus + tip` for driver).|
| payouts.status         | ENUM('scheduled', 'processing', 'paid')               | NOT NULL, INDEX          | Settlement batch state machine.                                                                         |
| payouts.scheduled_for  | DATE                                                  | NOT NULL, INDEX          | Settlement date (daily for drivers, weekly for restaurants).                                            |

---

## ER Diagram

```mermaid
erDiagram
    restaurants ||--o{ menu_items : "publishes menu"
    restaurants ||--o{ orders : "accepts and prepares"
    drivers ||--|| driver_locations : "streams GPS to Redis"
    drivers ||--o{ deliveries : "completes delivery legs"
    orders ||--o{ order_items : "snapshots ordered dishes"
    menu_items ||--o{ order_items : "referenced by snapshot"
    orders ||--o{ deliveries : "dispatched to courier"
    orders ||--|| payments : "authorized then captured"
    orders ||--o{ payouts : "splits into restaurant + driver payouts"

    restaurants {
        UUID restaurant_id PK
        VARCHAR name
        ARRAY cuisine_tags
        GEOGRAPHY location
        BOOLEAN is_open
        BOOLEAN accepting_orders
        INT avg_prep_minutes
        DECIMAL commission_rate
        DECIMAL rating
    }
    menu_items {
        UUID item_id PK
        UUID restaurant_id FK
        VARCHAR name
        INT price_cents
        JSONB modifier_groups_json
        BOOLEAN is_available
    }
    drivers {
        UUID driver_id PK
        ENUM vehicle_type
        ENUM status
        DECIMAL rating
        DECIMAL acceptance_rate
    }
    driver_locations {
        STRING driver_id PK
        FLOAT lat
        FLOAT lng
        STRING status
    }
    orders {
        UUID order_id PK
        UUID customer_id
        UUID restaurant_id FK
        UUID driver_id FK
        ENUM status
        INT subtotal_cents
        INT delivery_fee_cents
        INT tax_cents
        INT tip_cents
        JSONB delivery_address_json
    }
    order_items {
        UUID order_item_id PK
        UUID order_id FK
        UUID item_id FK
        VARCHAR name_snapshot
        INT price_snapshot
        INT quantity
        JSONB customizations_json
    }
    deliveries {
        UUID delivery_id PK
        UUID order_id FK
        UUID driver_id FK
        DECIMAL distance_km
        TIMESTAMP picked_up_at
        TIMESTAMP delivered_at
    }
    payments {
        UUID payment_id PK
        UUID order_id FK, UK
        INT amount_cents
        ENUM status
        VARCHAR idempotency_key UK
    }
    payouts {
        UUID payout_id PK
        UUID order_id FK
        ENUM recipient_type
        UUID recipient_id
        INT amount_cents
        ENUM status
        DATE scheduled_for
    }
```

---

## Data Flow

1. **Customer browses** -- Customer opens the app. The system queries `restaurants` near the customer's location using a geo-query on the `location` field, filtered by is_open=true AND accepting_orders=true. Results are ranked by distance, rating, and cuisine match.

2. **Menu selection** -- Customer views a restaurant's `menu_items` where is_available=true. They add items with customizations to the cart.

3. **Checkout** -- The system computes the total: sum of order_items (price_cents x quantity + customization prices) + delivery_fee (distance-based) + tax. Payment is authorized (payments.status=authorized).

4. **Order placed** -- An `orders` row is created with status=placed. `order_items` rows capture name_snapshot, price_snapshot, and customizations_json.

5. **Restaurant accepts** -- The restaurant app shows the new order. Restaurant sets status=accepted. If the restaurant does not respond within a timeout (e.g., 5 minutes), the order is auto-cancelled and the customer is notified.

6. **Preparation** -- Restaurant sets status=preparing. The ETA is computed: avg_prep_minutes + estimated driving time from restaurant to customer (based on delivery_address distance).

7. **Driver matching** -- When the order is approaching ready (e.g., 5 minutes before expected ready time), the system queries `driver_locations` in Redis using GEORADIUS to find the nearest available drivers (status=online). The matching algorithm considers distance, driver rating, and acceptance_rate. The selected driver is offered the delivery.

8. **Driver assigned** -- When a driver accepts, a `deliveries` row is created. Driver status changes to assigned. `orders.driver_id` is set.

9. **Pickup** -- Restaurant sets status=ready. Driver navigates to the restaurant. Upon arrival and pickup, status changes to picked_up. Driver location updates continue streaming to Redis every 3-5 seconds.

10. **En route** -- Status changes to en_route. The customer sees live driver location on a map, powered by polling `driver_locations` from Redis.

11. **Delivered** -- Driver confirms delivery. Status changes to delivered. Payment is captured (payments.status=captured). Driver status returns to online.

12. **Payouts scheduled** -- Two `payouts` rows are created:
    - Restaurant: subtotal - (subtotal x commission_rate)
    - Driver: base_pay + distance_bonus + tip
    - Payouts are scheduled per the settlement frequency (daily for drivers, weekly for restaurants).

### Order Lifecycle Flow

```mermaid
flowchart TD
    A[Customer browses restaurants] --> B[View menu, add items to cart]
    B --> C[Checkout: compute total + delivery fee + tax]
    C --> D[Authorize payment]
    D --> E[Create order: status=placed]
    E --> F{Restaurant accepts<br/>within timeout?}
    F -- No --> G[Auto-cancel, notify customer]
    F -- Yes --> H[status=accepted]
    H --> I[status=preparing]
    I --> J[Approaching ready time]
    J --> K[GEOSEARCH query for nearest drivers]
    K --> L[Score drivers: distance, rating, acceptance_rate]
    L --> M[Offer delivery to top driver]
    M --> N{Driver accepts?}
    N -- No --> O[Offer to next driver]
    N -- Yes --> P[Create delivery, status=assigned]
    P --> Q[Restaurant marks ready]
    Q --> R[Driver picks up: status=picked_up]
    R --> S[status=en_route<br/>Live tracking via Redis]
    S --> T[Driver confirms delivery]
    T --> U[Capture payment]
    U --> V[Schedule payouts:<br/>Restaurant + Driver]
```

### Driver Matching Flow

```mermaid
flowchart TD
    A[Order approaching ready time] --> B[Query Redis GEOSEARCH<br/>near restaurant location]
    B --> C[Filter: driver status=online]
    C --> D[Score candidates]
    D --> E[Rank by distance + rating + acceptance_rate]
    E --> F[Offer to top-ranked driver]
    F --> G{Accepted?}
    G -- Yes --> H[Create deliveries record]
    H --> I[Set driver status=assigned]
    I --> J[Set orders.driver_id]
    G -- No / Timeout --> K[Remove from candidates]
    K --> L{More candidates?}
    L -- Yes --> F
    L -- No --> M[Expand search radius and retry]
```

---

## Interview Discussion Points

**Q: Why snapshot item names and prices instead of just referencing the menu_item?**
Restaurants frequently update menus (rename items, change prices, mark items unavailable). An order record must be self-contained -- if you look at an order from 6 months ago, you need to see exactly what was ordered and at what price. A foreign key to a potentially changed menu_item would show incorrect data.

**Q: How do you handle the driver matching problem?**
The matching algorithm balances multiple objectives: minimize customer wait time (nearest driver), maximize driver utilization (batching nearby pickups), and maintain fairness (rotate among available drivers). Redis GEORADIUS finds candidates; the ranking algorithm scores them. This is one of the most valuable IP in food delivery platforms.

**Q: Why authorize payment at order time but capture at delivery?**
If the restaurant cancels or is out of items, the customer should not be charged. Authorization holds the funds without transferring them. Capture only happens on successful delivery. This is standard for two-sided marketplaces where fulfillment is not guaranteed at order time.

**Q: How do you compute accurate delivery ETAs?**
ETA = restaurant prep time (avg_prep_minutes, adjusted for current order volume) + driver travel time to restaurant + driver travel time to customer. Travel times use real-time traffic data. The ETA is updated continuously as driver_locations stream in. Accurate ETAs are critical for customer satisfaction and are a major competitive differentiator.
