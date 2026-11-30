# Data Model: Ad Serving & Real-Time Bidding

An ad serving platform matches advertisers' ads with publisher inventory in real time, typically within 100ms. The data model spans the full lifecycle: campaign configuration, real-time auction mechanics, event tracking (impressions, clicks, conversions), and budget enforcement. Hot-path data (user profiles, budget counters) lives in Redis, while event analytics uses a columnar store like ClickHouse for fast aggregation over billions of rows.

## High-Level Architecture

```mermaid
graph TD
    Publisher[Publisher Ad Server] -->|Bid Request| AdExchange[Ad Exchange / SSP]
    AdExchange -->|Ad Request| AdServer[Ad Serving Platform]

    subgraph HotPath["Hot Path - Real Time < 100ms"]
        AdServer --> Redis[(Redis<br/>user_profiles +<br/>budget_counters)]
        AdServer --> AuctionEngine[Auction Engine<br/>predicted_ctr x bid]
    end

    subgraph ConfigPG["Config - PostgreSQL"]
        CampaignDB[(campaigns, ad_groups,<br/>ads, creatives,<br/>advertisers)]
    end

    AdServer --> CampaignDB

    AuctionEngine -->|Winning Ad| Publisher
    Publisher -->|Tracking Pixel| EventCollector[Event Collector]
    Publisher -->|Click Redirect| EventCollector
    Publisher -->|Conversion Pixel| EventCollector

    EventCollector --> ClickHouse[(ClickHouse<br/>impression_events,<br/>click_events,<br/>conversion_events)]

    BudgetSync[Budget Sync Job] --> Redis
    BudgetSync --> CampaignDB

    Dashboard[Reporting Dashboard] --> ClickHouse
```

---

## Table Responsibilities

| Table                  | Purpose                                                     | Storage                       | Key Characteristic                                               |
| ---------------------- | ----------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------- |
| **advertisers**        | Billing accounts, industry categories, and credit limits    | PostgreSQL                    | Root tenant entity owning ad spend and compliance status         |
| **campaigns**          | Flight dates, pacing strategy, daily/total budgets & spend  | PostgreSQL (cached on bidders)| Synced every few minutes from Redis real-time `budget_counters`  |
| **ad_groups**          | Audience targeting rules, bid strategy, and frequency caps  | PostgreSQL (indexed in RAM)   | Inverted targeting index evaluated in `< 5ms` per bid request    |
| **creatives / ads**    | Approved ad assets, click-through URLs, and ad-group links  | PostgreSQL + CDN              | Separated so one approved creative can run across many ad groups |
| **user_profiles**      | Behavioral interest segments and per-campaign `freq_caps`   | Redis / Aerospike             | Sub-millisecond key-value read on the `< 100ms` RTB hot path     |
| **budget_counters**    | Real-time atomic daily spend and impression counters        | Redis                         | Atomic `HINCRBY` prevents concurrent auctions overspending budget|
| **impression_events**  | Winning auction records fired by impression tracking pixels | ClickHouse (`MergeTree`)      | Billions of append-only rows/day, partitioned by date            |
| **click_events**       | Ad click redirect logs linked to `impression_id`            | ClickHouse (`MergeTree`)      | Feeds CTR model training and CPC billing reconciliation          |
| **conversion_events**  | Post-click / post-view purchase & signup attributions       | ClickHouse (`MergeTree`)      | Joined to impressions/clicks for CPA billing and ROAS reporting  |

---

## Detailed Field Descriptions

### advertisers & campaigns (PostgreSQL)

| Column                       | Type                                                       | Constraints                | Why It Exists                                                                                           |
| ---------------------------- | ---------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| advertisers.advertiser_id    | UUID                                                       | PK                         | Top-level billing account and tenant boundary.                                                          |
| advertisers.name             | VARCHAR(255)                                               | NOT NULL                   | Legal advertiser name disclosed in "Why this ad?" transparency UI.                                      |
| advertisers.iab_category     | VARCHAR(32)                                                | NOT NULL                   | IAB content taxonomy code (`IAB13` Finance) used so publishers can block competitor/sensitive categories.|
| advertisers.currency         | VARCHAR(3)                                                 | NOT NULL                   | Settlement currency (e.g., `USD`).                                                                      |
| campaigns.campaign_id        | UUID                                                       | PK                         | Groups ad groups sharing a marketing objective, flight window, and budget cap.                          |
| campaigns.advertiser_id      | UUID                                                       | FK -> advertisers, INDEX   | Owning advertiser.                                                                                      |
| campaigns.status             | ENUM('draft', 'active', 'paused', 'exhausted', 'ended')    | NOT NULL, INDEX            | Only `active` campaigns are loaded into bidder memory; flips to `exhausted` when `spend_total` hits cap.|
| campaigns.budget_daily       | BIGINT                                                     | NOT NULL, CHECK (`> 0`)    | Daily cap in **micro-dollars** (`$1.00 = 1,000,000` micros) because CPM clears in fractions of a cent.  |
| campaigns.budget_total       | BIGINT                                                     | NOT NULL, CHECK (`> 0`)    | Lifetime cap in micro-dollars.                                                                          |
| campaigns.spend_today        | BIGINT                                                     | NOT NULL, DEFAULT 0        | Periodically synced from Redis `budget_counters` for durable recovery and UI display.                   |
| campaigns.spend_total        | BIGINT                                                     | NOT NULL, DEFAULT 0        | Cumulative spend in micro-dollars; triggers `status = 'exhausted'` when `>= budget_total`.              |
| campaigns.pacing_strategy    | ENUM('even', 'accelerated')                                | NOT NULL                   | `even` throttles auction participation smoothly across 24h so budget does not burn out at 12:05 AM.     |
| campaigns.start_at / end_at  | TIMESTAMP                                                  | NOT NULL                   | Flight schedule window checked during campaign eligibility filtering.                                   |

**Why store monetary amounts in micro-dollars (`10^-6`) instead of cents (`10^-2`)?** Display ads are priced per 1,000 impressions (CPM). A `$2.50` CPM equals `$0.0025` (0.25 cents) per single impression! Cents cannot represent sub-cent auction clearing prices without rounding to zero, whereas integer micro-dollars (`2,500` micros) preserve exact integer arithmetic across billions of impressions.

### ad_groups, creatives & ads (PostgreSQL)

| Column                         | Type                                   | Constraints               | Why It Exists                                                                                         |
| ------------------------------ | -------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| ad_groups.ad_group_id          | UUID                                   | PK                        | Unit of audience targeting and bidding within a campaign.                                             |
| ad_groups.campaign_id          | UUID                                   | FK -> campaigns, INDEX    | Parent campaign providing budget and schedule constraints.                                            |
| ad_groups.bid_strategy         | ENUM('cpm', 'cpc', 'cpa')              | NOT NULL                  | Determines how `max_bid_micros` converts into an impression-level `effective_bid` (`pCTR * CPC_bid`). |
| ad_groups.max_bid_micros       | BIGINT                                 | NOT NULL                  | Advertiser's maximum bid in micro-dollars.                                                            |
| ad_groups.targeting_rules_json | JSONB                                  | NOT NULL                  | Structured geo, device, OS, agerange, and required/excluded `interest_segments` compiled into bitsets.|
| ad_groups.freq_cap_max         | INT                                    | NOT NULL                  | Max impressions per user within `freq_cap_window_sec` to prevent ad fatigue.                          |
| ad_groups.freq_cap_window_sec  | INT                                    | NOT NULL                  | Rolling/bucketed window (e.g., `86400` for max 3 impressions/day).                                    |
| creatives.creative_id          | UUID                                   | PK                        | Reusable media asset reviewed once for policy compliance.                                             |
| creatives.format               | ENUM('banner', 'native', 'video_vast') | NOT NULL                  | Matches incoming publisher slot format requirements.                                                  |
| creatives.width / height       | INT                                    | NOT NULL                  | Exact slot dimensions (e.g., `300x250`, `728x90`).                                                    |
| creatives.asset_cdn_url        | TEXT                                   | NOT NULL                  | CDN URL to image/HTML5/VAST asset returned in the OpenRTB bid response.                               |
| creatives.click_through_url    | TEXT                                   | NOT NULL                  | Advertiser landing page forwarded to after logging `click_events`.                                    |
| ads.ad_id                      | UUID                                   | PK                        | Binds a `creative_id` into an `ad_group_id` so auction scoring & CTR features are tracked per pair.   |
| ads.ad_group_id                | UUID                                   | FK -> ad_groups, INDEX    | Parent targeting group.                                                                               |
| ads.creative_id                | UUID                                   | FK -> creatives, INDEX    | Attached creative asset.                                                                              |
| ads.status                     | ENUM('active', 'paused')               | NOT NULL                  | Allows pausing underperforming ad variations during creative A/B tests.                               |

### user_profiles & budget_counters (Redis Hot Path)

| Column                            | Type                     | Constraints        | Why It Exists                                                                                           |
| --------------------------------- | ------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------- |
| user_profiles.user_id_hash        | STRING                   | KEY                | Privacy-hashed cookie/MAID identifier (`TTL = 30d` if inactive).                                        |
| user_profiles.interest_segments   | `STRING[]`               | NOT NULL           | Pre-computed audience segment IDs (`in_market:auto`, `tech:cloud`) read in `< 1ms` during bid filtering.|
| user_profiles.freq_caps           | `MAP<campaign_id, INT>`  | TTL-scoped         | Per-campaign impression counters checked in step 4 and incremented when the impression pixel fires.     |
| budget_counters.campaign_day_key  | STRING                   | KEY                | Pattern `budget:{campaign_id}:{YYYY-MM-DD}` (`EXPIRE 172800`).                                          |
| budget_counters.spend_micros      | BIGINT                   | Atomic `HINCRBY`   | Real-time daily spend checked before entering an auction and incremented upon impression win notice.    |
| budget_counters.impressions       | BIGINT                   | Atomic `HINCRBY`   | Real-time daily impression count for pacing and delivery health monitoring.                             |

### Event Tables: `impression_events`, `click_events`, `conversion_events` (ClickHouse)

| Column                                   | Type                    | Constraints / Ordering                 | Why It Exists                                                                                       |
| ---------------------------------------- | ----------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| impression_events.impression_id          | UUID                    | Unique token in tracking pixel         | Primary join/attribution key echoed back on click redirects and conversion callbacks.               |
| impression_events.campaign_id / ad_id    | UUID                    | `ORDER BY (campaign_id, event_time)`   | Primary sorting prefix in ClickHouse `MergeTree` for instant per-campaign dashboard rollups.        |
| impression_events.user_id_hash           | String                  | NOT NULL                               | Powers unique-reach (`uniqCombined`) and multi-touch attribution queries.                           |
| impression_events.predicted_ctr          | Float32                 | NOT NULL                               | Logged ML score (`pCTR`) to monitor model calibration (predicted CTR vs realized CTR).              |
| impression_events.auction_price_micros   | Int64                   | NOT NULL                               | Second-price clearing amount billed to the advertiser for this impression.                          |
| impression_events.geo_country / device   | LowCardinality(String)  | Dictionary-encoded                     | Compresses repeated dimension strings by >10x for fast OLAP slice-and-dice.                         |
| impression_events.event_time             | DateTime64(3)           | Partitioned `toYYYYMMDD(event_time)`   | Millisecond event timestamp enabling fast time-range pruning and partition drops.                   |
| click_events.click_id                    | UUID                    | Generated at redirect                  | Deduplicates accidental double-taps and tracks click-to-landing latency.                            |
| click_events.impression_id               | UUID                    | Links -> impression_events             | Ties click back to auction context (`ad_id`, `predicted_ctr`, slot) for ML training labels.         |
| click_events.click_cost_micros           | Int64                   | NOT NULL                               | Charge recorded for CPC-billed campaigns.                                                           |
| conversion_events.conversion_id          | UUID                    | Advertiser idempotency ID              | Prevents duplicate conversion pixels from inflating ROAS.                                           |
| conversion_events.impression_id          | UUID                    | Attributed impression                  | Supports view-through and click-through attribution windows (e.g., 7-day click, 1-day view).        |
| conversion_events.click_id               | Nullable(UUID)          | Null for view-through conversions      | Distinguishes post-click conversions from view-through conversions.                                 |
| conversion_events.revenue_micros         | Int64                   | NOT NULL                               | Order value passed by advertiser pixel to compute Return on Ad Spend (`ROAS = revenue / spend`).    |

---

## ER Diagram

```mermaid
erDiagram
    advertisers ||--o{ campaigns : "funds and owns"
    advertisers ||--o{ creatives : "uploads ad assets"
    campaigns ||--o{ ad_groups : "contains targeting groups"
    campaigns ||..o{ budget_counters : "enforced in Redis per day"
    ad_groups ||--o{ ads : "runs ad variations"
    creatives ||--o{ ads : "rendered by ad"
    ads ||..o{ impression_events : "logs winning impressions"
    impression_events ||..o{ click_events : "attributed on click redirect"
    impression_events ||..o{ conversion_events : "attributed on conversion"
    user_profiles ||..o{ impression_events : "matched and freq-capped"

    advertisers {
        UUID advertiser_id PK
        VARCHAR name
        VARCHAR iab_category
        VARCHAR currency
    }
    campaigns {
        UUID campaign_id PK
        UUID advertiser_id FK
        ENUM status
        BIGINT budget_daily
        BIGINT budget_total
        BIGINT spend_today
        BIGINT spend_total
        ENUM pacing_strategy
        TIMESTAMP start_at
        TIMESTAMP end_at
    }
    ad_groups {
        UUID ad_group_id PK
        UUID campaign_id FK
        ENUM bid_strategy
        BIGINT max_bid_micros
        JSONB targeting_rules_json
        INT freq_cap_max
        INT freq_cap_window_sec
    }
    creatives {
        UUID creative_id PK
        UUID advertiser_id FK
        ENUM format
        INT width
        INT height
        TEXT asset_cdn_url
        TEXT click_through_url
    }
    ads {
        UUID ad_id PK
        UUID ad_group_id FK
        UUID creative_id FK
        ENUM status
    }
    user_profiles {
        STRING user_id_hash PK
        ARRAY interest_segments
        MAP freq_caps
    }
    budget_counters {
        STRING campaign_day_key PK
        BIGINT spend_micros
        BIGINT impressions
    }
    impression_events {
        UUID impression_id PK
        UUID campaign_id
        UUID ad_id
        STRING user_id_hash
        FLOAT predicted_ctr
        BIGINT auction_price_micros
        VARCHAR geo_country
        VARCHAR device_type
        TIMESTAMP event_time
    }
    click_events {
        UUID click_id PK
        UUID impression_id FK
        UUID campaign_id
        UUID ad_id
        BIGINT click_cost_micros
        TIMESTAMP event_time
    }
    conversion_events {
        UUID conversion_id PK
        UUID impression_id FK
        UUID click_id FK
        UUID campaign_id
        BIGINT revenue_micros
        TIMESTAMP event_time
    }
```

---

## Data Flow

1. **Publisher sends ad request** -- A user loads a webpage. The publisher's ad server sends a bid request to the ad exchange with the ad slot dimensions, user_id_hash, page URL, and user consent flags.

2. **Load user profile** -- The system reads the `user_profiles` from Redis to get the user's interest segments, behavioral data, and current frequency cap counters.

3. **Filter eligible campaigns** -- Query campaigns where status=active, date range includes today, and budget is not exhausted. Check `budget_counters` in Redis to verify daily spend has not exceeded budget_daily.

4. **Apply targeting** -- For eligible campaigns, check ad_groups targeting rules: does the user's geo, device, and age match? Are they in the required interest segments? Has the frequency cap been reached (check freq_caps in user_profiles)?

5. **Run auction** -- For all eligible ads, compute the ranking score: `predicted_ctr x effective_bid`. The highest score wins. In a second-price auction, the winner pays just enough to beat the second-highest bid.

6. **Serve creative** -- The winning ad's creative is returned to the publisher. A tracking pixel URL is embedded for impression confirmation.

7. **Log impression** -- When the tracking pixel fires, an `impression_events` row is written to ClickHouse. The `budget_counters` in Redis are atomically incremented (spend += auction_price, impressions += 1). The user's freq_caps in user_profiles are updated.

8. **Track clicks** -- If the user clicks the ad, a redirect through the ad server logs a `click_events` row before forwarding to the click_through_url.

9. **Track conversions** -- A conversion pixel or server-to-server callback fires when the user completes an action (purchase, signup). A `conversion_events` row is written, attributed to the original impression and click.

10. **Budget sync** -- Periodically (every few minutes), Redis budget_counters are synced back to campaigns.spend_today and spend_total in Postgres. If spend_total >= budget_total, the campaign status is set to exhausted.

11. **Reporting** -- Dashboards query ClickHouse to aggregate impression, click, and conversion events by campaign, ad_group, ad, date, geo, and device. CTR, CPC, CPA, and ROAS are computed on the fly.

```mermaid
flowchart TD
    A[Publisher sends bid request<br/>ad slot, user_id_hash, page URL] --> B[Load user_profiles from Redis<br/>segments, interests, freq_caps]
    B --> C[Filter eligible campaigns<br/>status=active, date in range]
    C --> D[Check budget_counters in Redis<br/>daily spend < budget_daily?]
    D --> E[Apply targeting rules<br/>geo, device, age, interests]
    E --> F[Check frequency caps<br/>freq_cap not exceeded?]
    F --> G[Run auction<br/>Score = predicted_ctr x effective_bid]
    G --> H[Winner pays second-price<br/>just enough to beat runner-up]
    H --> I[Return winning creative<br/>to publisher with tracking pixel]
    I --> J[Tracking pixel fires<br/>on page load]
    J --> K[Log impression_events<br/>to ClickHouse]
    K --> L[Atomic increment<br/>budget_counters in Redis]
    L --> M[Update user freq_caps<br/>in Redis]

    N[User clicks ad] --> O[Redirect through ad server<br/>Log click_events to ClickHouse]
    O --> P[Forward to click_through_url]

    Q[User converts<br/>purchase/signup] --> R[Conversion pixel fires<br/>Log conversion_events<br/>attributed to impression + click]

    S[Budget sync job<br/>every few minutes] --> T[Sync Redis counters<br/>to Postgres spend_today/spend_total]
    T --> U{spend_total >=<br/>budget_total?}
    U -->|Yes| V[Set campaign<br/>status = exhausted]
```

---

## Interview Discussion Points

**Q: Why separate ClickHouse and Postgres?**
Postgres handles the relational campaign configuration (hundreds of rows, complex relationships). ClickHouse handles billions of event rows with columnar compression and fast aggregations. Using Postgres for events would collapse under the write volume; using ClickHouse for campaign config would be awkward for transactional updates.

**Q: Why second-price auction instead of first-price?**
Second-price auctions encourage bidders to bid their true value (it is the dominant strategy). First-price auctions incentivize bid shading, which is harder to optimize. Google and most exchanges have moved to first-price auctions for transparency, but the data model supports both -- it is the auction logic, not the schema, that determines pricing.

**Q: How do you prevent budget overspend?**
Redis atomic counters are checked before each auction. If incrementing spend would exceed the daily budget, the campaign is excluded from the auction. Because Redis operations are atomic, concurrent auctions cannot both read "under budget" and both increment past the limit. A small overspend margin (e.g., 1%) is acceptable in practice.

**Q: How do you handle frequency capping at scale?**
Each user's freq_caps in Redis is a hash map of campaign_id to impression count. The frequency window is enforced by TTL on the hash field or by including a time bucket in the key. At 100K auctions/second, this must be sub-millisecond, which is why Redis (not a database) is essential.
