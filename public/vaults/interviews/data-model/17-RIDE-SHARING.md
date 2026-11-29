# Data Model: Ride-Sharing (Uber/Lyft)

A ride-sharing platform matches riders with nearby drivers in real-time and manages the full trip lifecycle from request to payment. The data model must support sub-second geospatial queries to find available drivers, track driver locations continuously, handle concurrent trip state transitions, and process payments reliably. The key challenge is the real-time matching: every second of delay in finding a driver reduces rider conversion.

## High-Level Architecture

```mermaid
graph TD
    Rider[Rider App] -->|Request ride| LB[Load Balancer]
    Driver[Driver App] -->|Location updates| LB
    LB --> API[Trip API Service]
    API -->|Read/write trips, riders, drivers| PG[(PostgreSQL)]
    API -->|GEOSEARCH matching| Redis[(Redis GEO ZSET +<br/>driver:pos:{id} Hash)]
    Driver -->|GPS every 3-5s| LocService[Location Service]
    LocService --> Redis
    LocService -->|Append history| Cassandra[(Cassandra<br/>driver_location_history)]
    API -->|Charge rider| PayProcessor[Payment Processor]
    API -->|Push notifications| NotifService[Notification Service]
    NotifService --> Rider
    NotifService --> Driver

    subgraph Data Stores
        PG
        Redis
        Cassandra
    end
```

## Table Responsibilities

| Table                       | Purpose                                  | Storage        | Key Characteristic                                    |
| --------------------------- | ---------------------------------------- | -------------- | ----------------------------------------------------- |
| **riders**                  | Rider accounts and preferences           | PostgreSQL     | Read-heavy, cached                                    |
| **drivers**                 | Driver profiles, vehicles, and status    | PostgreSQL     | Status transitions drive matching eligibility         |
| **trips**                   | Core trip lifecycle and fare information | PostgreSQL     | State-machine driven, immutable history               |
| **driver_locations**        | Real-time driver positions & metadata    | Redis (GEO ZSET + Hash) | Updated every 3-5 seconds per active driver        |
| **driver_location_history** | Historical GPS traces for trips          | Cassandra      | Append-only, partitioned by driver, high write volume |
| **payments**                | Trip payment processing                  | PostgreSQL     | Created at trip completion, idempotent                |

## Detailed Field Descriptions

### riders

| Field                     | Type                          | Description                                                                                                                               |
| ------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| rider_id                  | BIGINT, PK                    | Unique rider identifier.                                                                                                                  |
| name                      | VARCHAR(255), NOT NULL        | Display name shown to matched drivers.                                                                                                    |
| phone                     | VARCHAR(20), UNIQUE           | Phone number used for SMS verification and in-trip communication. Unique constraint prevents duplicate accounts.                          |
| email                     | VARCHAR(255)                  | Contact email for receipts and notifications.                                                                                             |
| rating                    | DECIMAL(2,1)                  | Average rating from drivers (1.0-5.0). Riders below 4.0 may be deprioritized in matching. Updated asynchronously after each rated trip.   |
| default_payment_method_id | BIGINT, FK -> payment_methods | Pre-selected payment method for frictionless checkout. Eliminates payment selection from the ride request flow, reducing request latency. |

**Why store `rating` on the rider?** Drivers see the rider's rating before accepting a trip. Computing it from historical trip ratings at request time would add latency to the time-critical matching flow. A denormalized, asynchronously updated rating enables instant display.

### drivers

| Field              | Type                                                          | Description                                                                                                                         |
| ------------------ | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| driver_id          | BIGINT, PK                                                    | Unique driver identifier.                                                                                                           |
| name               | VARCHAR(255), NOT NULL                                        | Display name shown to matched riders.                                                                                               |
| phone              | VARCHAR(20), UNIQUE                                           | Phone number for verification and rider communication.                                                                              |
| vehicle_type       | ENUM('economy', 'comfort', 'xl', 'premium', 'pool')           | Vehicle tier. Determines which ride categories this driver is eligible for. A rider requesting "XL" only matches with XL drivers.   |
| vehicle_model      | VARCHAR(100)                                                  | Car make and model (e.g., "Toyota Camry 2022"). Shown to riders after matching for vehicle identification.                          |
| license_plate      | VARCHAR(20), UNIQUE                                           | License plate number. Shown to riders for vehicle identification at pickup. Unique constraint enforces one-driver-per-vehicle.      |
| rating             | DECIMAL(2,1)                                                  | Average rider-given rating (1.0-5.0). Drivers below 4.6 receive warnings; below 4.2 may be deactivated.                             |
| status             | ENUM('offline', 'available', 'en_route_to_pickup', 'on_trip') | Current driver state. Only `available` drivers appear in matching queries. This is the most frequently updated field in the system. |
| bank_account_id    | BIGINT, FK -> bank_accounts                                   | Payout destination. Drivers are paid weekly to this account.                                                                        |
| documents_verified | BOOLEAN, DEFAULT false                                        | Whether license, insurance, and background check have cleared. Drivers cannot go `available` until this is true.                    |

**Why `status` on the driver rather than derived from trips?** The matching algorithm must find available drivers in <100ms. Querying all trips to determine which drivers are free would require joins and exclusion logic. A denormalized `status` field enables a simple indexed query: "all drivers where status = 'available'."

### trips

| Field            | Type                                                                                                          | Description                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| trip_id          | BIGINT, PK                                                                                                    | Unique trip identifier.                                                                                                                                                          |
| rider_id         | BIGINT, FK -> riders, INDEX                                                                                   | Who requested the ride. Indexed for rider trip history.                                                                                                                          |
| driver_id        | BIGINT, FK -> drivers, INDEX, NULLABLE                                                                        | Assigned driver. Null until a driver accepts. Indexed for driver trip history and earnings calculation.                                                                          |
| pickup_lat       | DECIMAL(9,6)                                                                                                  | Rider's pickup latitude. Stored for matching (find nearest drivers) and post-trip route reconstruction.                                                                          |
| pickup_lng       | DECIMAL(9,6)                                                                                                  | Rider's pickup longitude.                                                                                                                                                        |
| dropoff_lat      | DECIMAL(9,6)                                                                                                  | Requested destination latitude. Used for fare estimation before the trip starts.                                                                                                 |
| dropoff_lng      | DECIMAL(9,6)                                                                                                  | Requested destination longitude.                                                                                                                                                 |
| status           | ENUM('requested', 'matched', 'driver_en_route', 'arrived_at_pickup', 'in_progress', 'completed', 'cancelled') | Trip lifecycle state. Each transition triggers downstream actions (e.g., `completed` triggers fare calculation and payment). State machine ensures valid transitions only.       |
| distance_km      | DECIMAL(8,2), NULLABLE                                                                                        | Actual trip distance, computed from driver_location_history GPS trace. Null until trip completes. More accurate than straight-line distance because it follows the actual route. |
| duration_min     | DECIMAL(6,1), NULLABLE                                                                                        | Actual trip duration. Null until trip completes. Used in fare calculation (time component).                                                                                      |
| fare_amount      | BIGINT, NULLABLE                                                                                              | Final fare in cents. Computed at trip completion: `(base_fare + distance_km * per_km_rate + duration_min * per_min_rate) * surge_multiplier`. Null until computed.            |
| surge_multiplier | DECIMAL(3,1), DEFAULT 1.0                                                                                     | Demand-based price multiplier. Locked at request time so the rider's quoted price is honored even if surge changes during the trip.                                              |
| payment_id       | BIGINT, FK -> payments, NULLABLE                                                                              | Link to the payment record. Null until payment is processed after trip completion.                                                                                               |

**Why lock `surge_multiplier` at request time?** If surge pricing changed mid-trip (e.g., from 2.0x to 1.0x), the rider would pay a different amount than quoted. Locking at request time provides price transparency and prevents disputes. The platform absorbs the risk of surge changes.

**Why store both requested coordinates and actual distance?** The fare estimate uses straight-line distance between pickup/dropoff coordinates. The actual fare uses GPS-traced distance, which accounts for detours, traffic routing, and driver navigation choices. Storing both enables dispute resolution ("the route was 40% longer than expected").

### driver_locations (Redis GEO ZSET + Companion Hash)

Redis `GEOADD` is backed by a Sorted Set (`ZSET`) where each member is `driver_id` and its 64-bit float score encodes a **52-bit geohash** of `(lng, lat)`. Because a `ZSET` member cannot store extra fields, live telemetry is stored in a companion Redis Hash `driver:pos:{driver_id}` (with a 30s TTL) updated in the same pipeline/Lua call:

| Structure / Field             | Type                      | Description                                                                                                                                                  |
| ----------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `drivers:geo` (`driver_id`)   | ZSET member + 52-bit hash | Spatial index populated via `GEOADD drivers:geo lng lat driver_id` and queried via `GEOSEARCH` (`FROMLONLAT` + `BYRADIUS`).                                  |
| `driver:pos:{id}` → lat / lng | FLOAT                     | Exact coordinates updated every 3-5 seconds while the driver's app is online.                                                                                |
| `driver:pos:{id}` → heading   | FLOAT                     | Compass heading (0-360 degrees). Used to orient the car icon on the rider's map and penalize drivers heading away from pickup on highways.                   |
| `driver:pos:{id}` → speed     | FLOAT                     | Current speed in km/h. Used for ETA calculation and anomaly detection (stationary driver with `available` status).                                           |
| `driver:pos:{id}` → timestamp | TIMESTAMP                 | Epoch timestamp of last GPS ping. Companion Hash carries `EXPIRE 30` so offline/crashed clients auto-evict; stale entries in the ZSET are lazily pruned.     |
| `driver:pos:{id}` → status    | STRING                    | Mirrors `drivers.status` (`available`, `en_route_to_pickup`, `on_trip`) plus `vehicle_type`, avoiding a PostgreSQL round-trip during candidate filtering.    |

**Why Redis `GEOSEARCH` + companion Hash instead of PostgreSQL PostGIS?** The matching query ("find all available drivers within 3km of this pickup point") must complete in <10ms. `GEOSEARCH` (which replaced the deprecated `GEORADIUS` command) scans 52-bit geohash ranges in the in-memory `ZSET` in `O(N + log M)` time, and a single pipelined `HMGET` (or server-side Lua script) fetches `driver:pos:{id}` metadata to filter by `status = available` and `vehicle_type` without touching disk or PostgreSQL.

### driver_location_history (Cassandra)

| Field     | Type                           | Description                                                                                                                    |
| --------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| driver_id | BIGINT, PARTITION KEY          | Cassandra partition key. All location history for a driver is co-located for efficient sequential reads.                       |
| timestamp | TIMESTAMP, CLUSTERING KEY DESC | Descending order so the most recent locations are read first. Enables "last N minutes" queries without scanning old data.      |
| lat       | FLOAT                          | Latitude at this point in time.                                                                                                |
| lng       | FLOAT                          | Longitude at this point in time.                                                                                               |
| heading   | FLOAT                          | Direction of travel.                                                                                                           |
| speed     | FLOAT                          | Instantaneous speed. Used for trip distance calculation (integrating speed over time) and fraud detection (impossible speeds). |

**Why Cassandra?** Each active driver sends a location update every 3-5 seconds. With 500K concurrent drivers, that is 100K-170K writes/second. Cassandra is optimized for high write throughput with its LSM-tree storage engine and handles this load on modest hardware. The access pattern (all locations for one driver, ordered by time) maps perfectly to Cassandra's partition + clustering key model.

### payments

| Field        | Type                                                 | Description                                                                                                                   |
| ------------ | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| payment_id   | BIGINT, PK                                           | Unique payment identifier.                                                                                                    |
| trip_id      | BIGINT, FK -> trips, UNIQUE                          | One-to-one with the trip. UNIQUE constraint prevents double-charging for the same trip.                                       |
| amount       | BIGINT, NOT NULL                                     | Fare amount in cents. Matches trips.fare_amount.                                                                              |
| method       | VARCHAR(20)                                          | Payment method used (card, wallet, cash).                                                                                     |
| status       | ENUM('pending', 'processing', 'succeeded', 'failed') | Payment lifecycle. Failed payments trigger a retry with an alternative payment method or flag the trip for manual resolution. |
| processor_id | VARCHAR(255)                                         | External payment processor transaction ID for reconciliation.                                                                 |

## ER Diagram

```mermaid
erDiagram
    riders ||--o{ trips : "one rider takes many trips"
    drivers ||--o{ trips : "one driver completes many trips"
    drivers ||--|| driver_locations : "one current location per driver"
    drivers ||--o{ driver_location_history : "many historical GPS points"
    trips ||--|| payments : "one payment per trip"

    riders {
        BIGINT rider_id PK
        VARCHAR name
        VARCHAR phone UK
        VARCHAR email
        DECIMAL rating
        BIGINT default_payment_method_id FK
    }
    drivers {
        BIGINT driver_id PK
        VARCHAR name
        VARCHAR phone UK
        ENUM vehicle_type
        VARCHAR vehicle_model
        VARCHAR license_plate UK
        DECIMAL rating
        ENUM status
        BIGINT bank_account_id FK
        BOOLEAN documents_verified
    }
    trips {
        BIGINT trip_id PK
        BIGINT rider_id FK
        BIGINT driver_id FK
        DECIMAL pickup_lat
        DECIMAL pickup_lng
        DECIMAL dropoff_lat
        DECIMAL dropoff_lng
        ENUM status
        DECIMAL distance_km
        DECIMAL duration_min
        BIGINT fare_amount
        DECIMAL surge_multiplier
        BIGINT payment_id FK
    }
    driver_locations {
        STRING driver_id
        FLOAT lat
        FLOAT lng
        FLOAT heading
        FLOAT speed
        TIMESTAMP timestamp
        STRING status
    }
    driver_location_history {
        BIGINT driver_id
        TIMESTAMP timestamp
        FLOAT lat
        FLOAT lng
        FLOAT heading
        FLOAT speed
    }
    payments {
        BIGINT payment_id PK
        BIGINT trip_id FK, UK
        BIGINT amount
        VARCHAR method
        ENUM status
        VARCHAR processor_id
    }
```


## Data Flow

### Ride Matching (Critical Path)

```mermaid
flowchart TD
    A[Rider requests ride:<br/>pickup, dropoff, vehicle_type] --> B[INSERT trip<br/>status = requested]
    B --> C[GEOSEARCH in Redis ZSET + HMGET driver:pos:{id}:<br/>Find drivers within 3km<br/>status = available, matching vehicle_type]
    C --> D[Score candidates:<br/>Distance, rating,<br/>heading, accept rate]
    D --> E[Send offer to top driver]
    E --> F{Driver accepts?}
    F -->|No / timeout| D
    F -->|Yes| G[Update trip: status = matched<br/>Update driver: en_route_to_pickup<br/>Update Redis status]
    G --> H[Notify rider with<br/>driver details & ETA]
```

### Trip Lifecycle

```mermaid
flowchart TD
    A[Driver navigates to pickup<br/>GPS trail recorded] --> B[Driver arrives<br/>status = arrived_at_pickup]
    B --> C[Rider enters vehicle<br/>status = in_progress]
    C --> D[Trip in progress:<br/>Location updates every 3-5s<br/>Redis + Cassandra<br/>ETA recalculated]
    D --> E[Driver ends trip<br/>status = completed]
    E --> F[Calculate fare:<br/>distance_km from GPS trace<br/>duration_min from timestamps<br/>Apply surge_multiplier]
    F --> G[Process payment:<br/>Charge rider default method<br/>INSERT payment record]
    G --> H[Both parties rate each other<br/>Update ratings async]
    H --> I[Update driver:<br/>status = available]
```

**Why offer to one driver at a time instead of broadcasting?** Broadcasting to multiple drivers creates a thundering herd: multiple drivers might accept simultaneously, requiring complex conflict resolution and disappointing rejected drivers. Sequential offers with short timeouts (10-15 seconds) provide a cleaner UX and simpler concurrency model.

**Why compute distance from GPS trace instead of the requested route?** The actual path may differ from the original route due to road closures, driver shortcuts, or rider-requested detours. GPS trace is ground truth. This also protects against fare manipulation (a driver taking a longer route still gets paid for the actual distance, but the rider can dispute if it exceeds the estimate by too much).
