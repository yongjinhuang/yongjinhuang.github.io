# Data Model: Booking & Reservation (Airbnb)

A booking and reservation system must solve the double-booking problem: two guests should never be able to book the same listing for overlapping dates. The core design uses a per-date availability model with optimistic locking, a short-lived hold mechanism to protect inventory during checkout, and pricing rules that allow dynamic pricing based on season, day of week, and demand. The waitlist feature captures demand for fully booked dates.

---

## High-Level Architecture

```mermaid
graph TD
    Client[Guest / Host Client]
    LB[Load Balancer]
    API[API Gateway]

    subgraph Application Services
        SearchSvc[Search Service]
        BookingSvc[Booking Service]
        PricingSvc[Pricing Service]
        WaitlistSvc[Waitlist Service]
        HoldSvc[Hold Manager]
    end

    subgraph Data Stores
        PG[(PostgreSQL)]
        Cache[(Redis Cache)]
        GeoIdx[(Geo Index)]
    end

    subgraph Background Jobs
        HoldExpiry[Hold Expiry Worker]
        WaitlistNotifier[Waitlist Notifier]
    end

    PaymentGW[Payment Gateway]

    Client --> LB --> API
    API --> SearchSvc
    API --> BookingSvc
    API --> PricingSvc
    API --> WaitlistSvc
    SearchSvc --> GeoIdx
    SearchSvc --> Cache
    SearchSvc --> PG
    BookingSvc --> HoldSvc
    HoldSvc --> PG
    BookingSvc --> PaymentGW
    BookingSvc --> PG
    PricingSvc --> PG
    WaitlistSvc --> PG
    HoldExpiry --> PG
    WaitlistNotifier --> PG
```

---

## Table Responsibilities

| Table                | Purpose                                                       | Storage                   | Key Characteristic                                                |
| -------------------- | ------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------- |
| **listings**         | Host properties, geo-coordinates, guest capacity & base price | PostgreSQL + Geo Index    | Read-heavy property metadata synced to spatial search index       |
| **pricing_rules**    | Dynamic seasonal, weekend, and early-bird price modifiers     | PostgreSQL                | Evaluated in priority order per night before checkout quote       |
| **availability**     | Per-listing, per-date inventory row (`available/held/booked`) | PostgreSQL                | Composite PK `(listing_id, stay_date)` + `calendar_version` lock  |
| **holds**            | 15-minute checkout locks with full `price_snapshot_json`      | PostgreSQL                | Prevents double-booking during payment entry; swept every minute  |
| **bookings**         | Confirmed reservations, payout/refund policy, idempotency key | PostgreSQL                | Immutable financial contract once payment succeeds                |
| **waitlist_entries** | Guest demand queue for sold-out dates                         | PostgreSQL                | Triggered on booking cancellation in priority order               |

---

## Detailed Field Descriptions

### listings & pricing_rules (PostgreSQL)

| Column                            | Type                                                 | Constraints              | Why It Exists                                                                                           |
| --------------------------------- | ---------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| listings.listing_id               | UUID                                                 | PK                       | Unique property identifier.                                                                             |
| listings.host_id                  | UUID                                                 | NOT NULL, INDEX          | Property owner receiving payouts and managing calendar blocks.                                          |
| listings.title                    | VARCHAR(255)                                         | NOT NULL                 | Search result headline.                                                                                 |
| listings.property_type            | ENUM('entire_home', 'private_room', 'hotel_room')    | NOT NULL, INDEX          | Core search filter dimension.                                                                           |
| listings.lat / lng                | DECIMAL(9,6)                                         | NOT NULL                 | Coordinates indexed via PostGIS / H3 cells for bounding-box and radius queries.                         |
| listings.timezone                 | VARCHAR(64)                                          | NOT NULL                 | IANA timezone (`America/Los_Angeles`) interpreting local `DATE` check-in/check-out cutoffs.             |
| listings.max_guests               | INT                                                  | NOT NULL, CHECK (`> 0`)  | Enforces occupancy filter (`max_guests >= requested_guests`).                                           |
| listings.amenities                | `VARCHAR[]`                                          | GIN INDEX                | Multi-select filter tags (`wifi`, `pool`, `ev_charger`).                                                |
| listings.base_price_cents         | INT                                                  | NOT NULL, CHECK (`> 0`)  | Default nightly rate in cents when no `price_override` or `pricing_rules` match.                        |
| listings.currency                 | VARCHAR(3)                                           | NOT NULL                 | ISO 4217 listing currency.                                                                              |
| listings.cancellation_policy      | ENUM('flexible', 'moderate', 'strict')               | NOT NULL                 | Governs refund percentage based on days remaining before check-in.                                      |
| pricing_rules.rule_id             | UUID                                                 | PK                       | Unique dynamic pricing rule identifier.                                                                 |
| pricing_rules.listing_id          | UUID                                                 | FK -> listings, INDEX    | Property to which the rule applies.                                                                     |
| pricing_rules.rule_type           | ENUM('seasonal', 'weekend', 'early_bird', 'length')  | NOT NULL                 | Categorizes rule evaluation logic.                                                                      |
| pricing_rules.priority            | INT                                                  | NOT NULL                 | Resolves overlaps deterministically (`seasonal` > `weekend` > `early_bird`).                            |
| pricing_rules.start_date/end_date | DATE                                                 | NULLABLE                 | Date window for seasonal/event rules (`NULL` for recurring weekend rules).                              |
| pricing_rules.adjustment_factor   | DECIMAL(5,3)                                         | NOT NULL                 | Multiplier (e.g., `1.250` for +25% weekend surge, `0.900` for 10% early-bird discount).                 |

### availability (PostgreSQL — Per-Date Inventory)

| Column               | Type                                                   | Constraints                     | Why It Exists                                                                                           |
| -------------------- | ------------------------------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| listing_id           | UUID                                                   | PK (composite), FK -> listings  | Co-locates all calendar dates of one property in B-tree index order.                                    |
| stay_date            | DATE                                                   | PK (composite)                  | Each night (`checkin <= stay_date < checkout`) is one explicit row—eliminating range-overlap races.     |
| status               | ENUM('available', 'held', 'booked', 'blocked_by_host') | NOT NULL, INDEX                 | Only `available` rows can transition to `held`; `checkout` day itself stays `available` for next guest. |
| price_override_cents | INT                                                    | NULLABLE                        | Explicit host override for a specific date (e.g., New Year's Eve), taking precedence over `pricing_rules`.|
| hold_id              | UUID                                                   | FK -> holds, NULLABLE           | Points to the active 15-minute checkout hold locking this night.                                        |
| booking_id           | UUID                                                   | FK -> bookings, NULLABLE        | Points to the confirmed booking occupying this night.                                                   |
| calendar_version     | INT                                                    | NOT NULL, DEFAULT 1             | Optimistic lock incremented on every mutation; multi-night `UPDATE` must match expected row count `N`.  |

**Why check `affected_rows == nights_count` during the optimistic `UPDATE`?** A 4-night stay updates 4 `availability` rows in one SQL statement (`WHERE listing_id = $1 AND stay_date = ANY($2) AND status = 'available' AND calendar_version = ANY($3)`). If a concurrent guest grabs even 1 overlapping night, PostgreSQL updates fewer than 4 rows, the transaction immediately rolls back, and double-booking is structurally impossible.

### holds, bookings & waitlist_entries (PostgreSQL)

| Column                               | Type                                                 | Constraints              | Why It Exists                                                                                           |
| ------------------------------------ | ---------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| holds.hold_id                        | UUID                                                 | PK                       | Short-lived reservation lock created when the guest clicks "Reserve."                                   |
| holds.listing_id                     | UUID                                                 | FK -> listings, INDEX    | Target property.                                                                                        |
| holds.guest_id                       | UUID                                                 | NOT NULL, INDEX          | Guest completing checkout.                                                                              |
| holds.checkin_date / checkout_date   | DATE                                                 | NOT NULL                 | Requested `[checkin, checkout)` date interval.                                                          |
| holds.price_snapshot_json            | JSONB                                                | NOT NULL                 | Freezes per-night breakdown, cleaning fee, and taxes so host edits mid-checkout cannot alter the total. |
| holds.status                         | ENUM('active', 'converted', 'expired', 'released')   | NOT NULL, INDEX          | Lifecycle state swept every minute by the `HoldExpiry` worker (`WHERE status='active' AND expires_at < NOW()`).|
| holds.expires_at                     | TIMESTAMP                                            | NOT NULL, INDEX          | 15-minute TTL deadline protecting hosts from abandoned checkouts.                                       |
| bookings.booking_id                  | UUID                                                 | PK                       | Confirmed reservation identifier.                                                                       |
| bookings.listing_id                  | UUID                                                 | FK -> listings, INDEX    | Booked property.                                                                                        |
| bookings.guest_id                    | UUID                                                 | NOT NULL, INDEX          | Confirmed guest.                                                                                        |
| bookings.checkin_date / checkout_date| DATE                                                 | NOT NULL                 | Confirmed stay dates (`DATE`, not `TIMESTAMP`, avoiding DST/timezone off-by-one bugs).                  |
| bookings.total_cents                 | INT                                                  | NOT NULL                 | Total charged in cents matching `holds.price_snapshot_json`.                                            |
| bookings.cancellation_policy         | ENUM('flexible', 'moderate', 'strict')               | NOT NULL                 | Snapshotted at booking time so later policy edits by the host do not retroactively penalize the guest.  |
| bookings.status                      | ENUM('confirmed', 'cancelled', 'completed')          | NOT NULL                 | Reservation state machine.                                                                              |
| bookings.idempotency_key             | VARCHAR(64)                                          | UNIQUE, NOT NULL         | Prevents duplicate charges/bookings if the client retries confirmation.                                 |
| waitlist_entries.waitlist_id         | UUID                                                 | PK                       | Demand capture entry for unavailable dates.                                                             |
| waitlist_entries.listing_id          | UUID                                                 | FK -> listings, INDEX    | Desired property.                                                                                       |
| waitlist_entries.guest_id            | UUID                                                 | NOT NULL                 | Interested guest.                                                                                       |
| waitlist_entries.checkin_date/checkout| DATE                                                | NOT NULL                 | Desired date window matched on booking cancellation.                                                    |
| waitlist_entries.priority_score      | INT                                                  | NOT NULL                 | Ranks waitlisted guests (FIFO timestamp + loyalty tier).                                                |
| waitlist_entries.status              | ENUM('waiting', 'notified', 'converted', 'expired')  | NOT NULL                 | Tracks the 4-hour exclusive booking window once notified.                                               |
| waitlist_entries.notified_at         | TIMESTAMP                                            | NULLABLE                 | Timestamp when cancellation alert was sent; drives cascade to the next guest on timeout.                |

---

## ER Diagram

```mermaid
erDiagram
    listings ||--o{ pricing_rules : "configures dynamic rates"
    listings ||--o{ availability : "has 1 row per calendar night"
    listings ||--o{ holds : "locked temporarily at checkout"
    listings ||--o{ bookings : "reserved for stay dates"
    listings ||--o{ waitlist_entries : "queues demand when full"
    holds ||--o{ availability : "marks nights status=held"
    bookings ||--o{ availability : "marks nights status=booked"
    holds ||--o| bookings : "converts into on payment"

    listings {
        UUID listing_id PK
        UUID host_id
        VARCHAR title
        ENUM property_type
        DECIMAL lat
        DECIMAL lng
        VARCHAR timezone
        INT max_guests
        ARRAY amenities
        INT base_price_cents
        VARCHAR currency
        ENUM cancellation_policy
    }
    pricing_rules {
        UUID rule_id PK
        UUID listing_id FK
        ENUM rule_type
        INT priority
        DATE start_date
        DATE end_date
        DECIMAL adjustment_factor
    }
    availability {
        UUID listing_id PK, FK
        DATE stay_date PK
        ENUM status
        INT price_override_cents
        UUID hold_id FK
        UUID booking_id FK
        INT calendar_version
    }
    holds {
        UUID hold_id PK
        UUID listing_id FK
        UUID guest_id
        DATE checkin_date
        DATE checkout_date
        JSONB price_snapshot_json
        ENUM status
        TIMESTAMP expires_at
    }
    bookings {
        UUID booking_id PK
        UUID listing_id FK
        UUID guest_id
        DATE checkin_date
        DATE checkout_date
        INT total_cents
        ENUM cancellation_policy
        ENUM status
        VARCHAR idempotency_key UK
    }
    waitlist_entries {
        UUID waitlist_id PK
        UUID listing_id FK
        UUID guest_id
        DATE checkin_date
        DATE checkout_date
        INT priority_score
        ENUM status
        TIMESTAMP notified_at
    }
```

---

## Data Flow

1. **Search listings** -- Guest searches by location (geo-query on lat/lng within radius), dates (check availability rows for status=available across the date range), guest count (max_guests >= requested), and filters (amenities, property_type).

2. **View listing details** -- Load the listing record with pricing. For each date in the requested range, apply pricing_rules in priority order: check for price_override on the specific availability row first, then matching pricing_rules (seasonal > weekend > early_bird), finally fall back to base_price.

3. **Place hold** -- When the guest clicks "Reserve":

   - Create a `holds` row with a 15-minute expires_at
   - UPDATE all `availability` rows for the date range: SET status='held', hold_id=X WHERE status='available' AND calendar_version matches
   - If affected row count does not equal the number of dates, another user grabbed a date -- rollback and show "dates unavailable"
   - Store the full price breakdown in price_snapshot_json

4. **Complete payment** -- Guest enters payment details and confirms:

   - Charge the guest via the payment processor
   - Create a `bookings` row with all pricing details and idempotency_key
   - UPDATE `availability` rows: SET status='booked', booking_id=X, hold_id=NULL
   - UPDATE `holds` row: SET status=converted

5. **Hold expiry** -- A background job runs every minute, scanning for holds where `expires_at < NOW()` and status=active:

   - UPDATE `availability` rows: SET status='available', hold_id=NULL, increment calendar_version
   - UPDATE `holds` row: SET status=expired

6. **Cancellation** -- If a confirmed booking is cancelled:

   - Apply refund policy based on cancellation_policy and time until checkin
   - UPDATE `availability` rows: SET status='available', booking_id=NULL
   - UPDATE `bookings` row: SET status=cancelled
   - Query `waitlist_entries` for matching listing_id and overlapping dates
   - Notify top-priority waitlisted guests; set notified_at and status=notified

7. **Waitlist conversion** -- Notified guest has a time window (e.g., 4 hours) to book. If they do, waitlist status=converted. If they do not, notify the next guest.

### Search and Booking Flow

```mermaid
flowchart TD
    A[Guest searches by location, dates, guests] --> B[Geo-query listings within radius]
    B --> C[Filter by availability, max_guests, amenities]
    C --> D[Return ranked results]
    D --> E[Guest selects listing]
    E --> F[Compute per-night pricing via pricing_rules]
    F --> G[Guest clicks Reserve]
    G --> H[Create hold with 15-min TTL]
    H --> I{UPDATE availability<br/>WHERE status=available<br/>AND version matches}
    I -- Row count matches --> J[Hold placed successfully]
    I -- Row count mismatch --> K[Dates unavailable - rollback]
    J --> L[Guest enters payment details]
    L --> M[Charge via payment processor]
    M --> N[Create booking record]
    N --> O[UPDATE availability: status=booked]
    O --> P[UPDATE hold: status=converted]
```

### Hold Expiry and Cancellation Flow

```mermaid
flowchart TD
    subgraph Hold Expiry
        HE1[Background job scans holds<br/>where expires_at < NOW] --> HE2[Reset availability to available]
        HE2 --> HE3[Set hold status=expired]
        HE3 --> HE4[Increment calendar_version]
    end

    subgraph Cancellation
        C1[Guest cancels booking] --> C2[Apply refund policy]
        C2 --> C3[Reset availability to available]
        C3 --> C4[Set booking status=cancelled]
        C4 --> C5{Waitlisted guests<br/>for these dates?}
        C5 -- Yes --> C6[Notify top-priority guest]
        C6 --> C7{Guest books<br/>within window?}
        C7 -- Yes --> C8[Waitlist status=converted]
        C7 -- No --> C9[Notify next guest]
        C5 -- No --> C10[Dates remain available]
    end
```

---

## Interview Discussion Points

**Q: Why per-date rows instead of a single booking range with overlap checks?**
Per-date rows make availability checks O(1) per date (primary key lookup). Overlap detection with ranges requires checking `NOT EXISTS (SELECT 1 FROM bookings WHERE listing_id=X AND checkin < :checkout AND checkout > :checkin)` which is harder to index correctly and more prone to race conditions under concurrency.

**Q: How do you handle time zones?**
Checkin and checkout are DATE (not TIMESTAMP) because hospitality operates on dates, not times. The listing's timezone determines when "check-in on Oct 15" actually starts. Storing dates avoids time zone conversion bugs.

**Q: What if the hold expires while the user is entering their credit card?**
The payment flow should extend the hold if the user is actively progressing (e.g., extend by 5 minutes when payment form is submitted). If it truly expires, the booking attempt fails gracefully with a "dates no longer available" message.

**Q: Why not use database-level locks (SELECT FOR UPDATE) on availability?**
Database locks create contention. If 100 users are viewing the same popular listing, SELECT FOR UPDATE would serialize them. Optimistic locking with calendar_version allows all 100 to read concurrently; only the two who try to hold overlapping dates will conflict, and only one will succeed.
