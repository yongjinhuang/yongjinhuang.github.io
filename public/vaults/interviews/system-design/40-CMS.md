# Design a Content Management System (WordPress / Contentful / Strapi)

A Content Management System (CMS) provides a platform for creating, managing, and delivering structured content across multiple channels. Modern headless CMS architectures decouple the content repository from the presentation layer, exposing content via APIs (REST and GraphQL) to websites, mobile apps, IoT devices, and static site generators. The core challenge is designing a flexible content modeling system that supports arbitrary schemas, versioning, editorial workflows, and high-performance content delivery at scale.

## Table of Contents

1. [Requirements Clarification](#requirements-clarification)
2. [API Design](#api-design)
3. [Data Model](#data-model)
4. [High-Level Architecture](#high-level-architecture)
5. [Deep Dive: Content Modeling](#deep-dive-content-modeling)
6. [Deep Dive: Versioning & Publishing](#deep-dive-versioning--publishing)
7. [Deep Dive: Editorial Workflow](#deep-dive-editorial-workflow)
8. [Deep Dive: Media Asset Pipeline](#deep-dive-media-asset-pipeline)
9. [Deep Dive: Content Delivery](#deep-dive-content-delivery)
10. [Deep Dive: Search & Filtering](#deep-dive-search--filtering)
11. [Deep Dive: Localization (i18n)](#deep-dive-localization-i18n)
12. [Scaling Strategy](#scaling-strategy)
13. [Deployment Architecture](#deployment-architecture)
14. [Common Interview Follow-ups](#common-interview-follow-ups)
15. [Summary](#summary)

---

## Requirements Clarification

### Clarifying Questions to Ask

- Is this a headless CMS (API-first) or a traditional CMS with built-in rendering?
- How many content types and fields do we need to support? Are they defined by developers or business users?
- Do we need multi-tenant support (SaaS) or single-tenant (self-hosted)?
- What content delivery channels are in scope? (web, mobile, IoT, digital signage)
- Do we need multi-locale support? How many locales?
- What is the editorial workflow? Simple draft/publish or multi-stage approval?
- What media types need support? (images, video, documents, 3D models)
- Do we need real-time collaboration on content editing?
- What are the integration requirements? (SSG, e-commerce, DAM, analytics)

### Functional Requirements

| #   | Requirement         | Description                                                                                           |
| --- | ------------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Content Modeling    | Define custom content types with typed fields (text, rich text, number, date, media, reference, JSON) |
| 2   | CRUD Operations     | Create, read, update, delete content entries with validation against content type schema              |
| 3   | Content Versioning  | Maintain full version history of every entry; compare and rollback to any version                     |
| 4   | Publishing Workflow | Draft/review/published/archived lifecycle with scheduled publishing and unpublishing                  |
| 5   | Media Management    | Upload, store, transform (resize, crop, format conversion), and deliver media assets via CDN          |
| 6   | API Delivery        | Serve content via REST and GraphQL APIs; support filtering, pagination, and field selection           |
| 7   | Localization        | Per-field localization with locale fallback chains; translation workflow support                      |
| 8   | Webhooks            | Notify external systems on content lifecycle events (create, publish, unpublish, delete)              |
| 9   | Search              | Full-text search across all content with faceted filtering and relevance ranking                      |
| 10  | Access Control      | Role-based permissions (author, editor, admin) with per-content-type and per-field granularity        |
| 11  | Preview             | Generate preview URLs for unpublished content for editorial review                                    |
| 12  | Audit Trail         | Log all content mutations with actor, timestamp, and changeset for compliance                         |

### Non-Functional Requirements

| #   | Requirement                    | Target                                                           |
| --- | ------------------------------ | ---------------------------------------------------------------- |
| 1   | Content Delivery API latency   | < 50ms P99 (CDN cache hit), < 200ms P99 (origin)                 |
| 2   | Content Management API latency | < 500ms P99 for CRUD operations                                  |
| 3   | Availability                   | 99.99% for delivery API, 99.9% for management API                |
| 4   | Throughput (delivery)          | 100K requests/second at peak                                     |
| 5   | Throughput (management)        | 1K writes/second at peak                                         |
| 6   | Media upload                   | Support files up to 500MB; process within 60 seconds             |
| 7   | Search latency                 | < 100ms for full-text queries                                    |
| 8   | Scalability                    | Support 10K content types, 100M entries, 50M assets              |
| 9   | SEO-friendly                   | Clean URLs, structured data (JSON-LD), sitemap generation        |
| 10  | Data consistency               | Strong consistency for management API, eventual for delivery API |
| 11  | Multi-locale                   | Support 50+ locales with per-field localization                  |
| 12  | Webhook delivery               | At-least-once delivery within 30 seconds of event                |

### Scale Estimation

```
Content volume:
  Content types:              10,000 (across all tenants in SaaS model)
  Total entries:              100M entries
  Avg entry size:             5KB (JSON payload)
  Total entry storage:        100M x 5KB = 500GB (current versions)
  Version history:            Avg 20 versions/entry = 2B version records
  Version storage:            2B x 5KB = 10TB

Media assets:
  Total assets:               50M files
  Avg file size:              2MB (images), 50MB (video)
  Total media storage:        50M x 5MB avg = 250TB
  Derived assets (thumbnails, 20 x 50M x 200KB = 200TB
    crops, formats):

API traffic:
  Delivery API:
    Peak QPS:                 100,000 req/s
    CDN cache hit rate:       90-95%
    Origin QPS:               5,000-10,000 req/s
    Bandwidth:                100K x 5KB avg = 500MB/s

  Management API:
    Peak writes/s:            1,000
    Peak reads/s:             5,000
    Webhook events/s:         1,000

Search:
  Indexed entries:            100M documents
  Index size:                 100M x 2KB avg = 200GB
  Search QPS:                 5,000 queries/s

Database:
  Primary DB size:            ~500GB entries + 200GB metadata = 700GB
  Read replicas:              3-5 per region
  Write throughput:           1,000 TPS
  Read throughput:            50,000 TPS (across replicas)

Webhook delivery:
  Events/day:                 ~86M (1K/s)
  Avg delivery attempts:      1.2 (20% retry rate)
  Webhook endpoints:          100K registered endpoints
```

---

## API Design

### Content Management API (REST)

```
# Content Type Management
POST   /v1/content-types                           Create content type
GET    /v1/content-types                           List content types
GET    /v1/content-types/{typeId}                  Get content type definition
PUT    /v1/content-types/{typeId}                  Update content type schema
DELETE /v1/content-types/{typeId}                  Delete content type (if no entries)

# Content Type Field Management
POST   /v1/content-types/{typeId}/fields           Add field to content type
PUT    /v1/content-types/{typeId}/fields/{fieldId}  Update field definition
DELETE /v1/content-types/{typeId}/fields/{fieldId}  Remove field

# Entry Management
POST   /v1/entries                                 Create entry
GET    /v1/entries                                 List entries (filter by type, status, locale)
GET    /v1/entries/{entryId}                       Get entry (latest version)
PUT    /v1/entries/{entryId}                       Update entry (creates new version)
DELETE /v1/entries/{entryId}                       Delete entry (soft delete)

# Entry Versions
GET    /v1/entries/{entryId}/versions               List all versions
GET    /v1/entries/{entryId}/versions/{versionNum}  Get specific version
POST   /v1/entries/{entryId}/versions/{versionNum}/restore  Restore to version

# Publishing
POST   /v1/entries/{entryId}/publish               Publish entry
POST   /v1/entries/{entryId}/unpublish             Unpublish entry
POST   /v1/entries/{entryId}/schedule              Schedule publish/unpublish
POST   /v1/entries/{entryId}/archive               Archive entry

# Asset Management
POST   /v1/assets/upload                           Upload asset (multipart)
GET    /v1/assets                                  List assets
GET    /v1/assets/{assetId}                        Get asset metadata
PUT    /v1/assets/{assetId}                        Update asset metadata
DELETE /v1/assets/{assetId}                        Delete asset
POST   /v1/assets/{assetId}/transform              Request transformation

# Workflow
POST   /v1/entries/{entryId}/submit-for-review     Submit to editorial queue
POST   /v1/entries/{entryId}/approve               Approve entry
POST   /v1/entries/{entryId}/reject                Reject with comments
GET    /v1/workflow/queue                           Get editorial review queue

# Webhooks
POST   /v1/webhooks                                Register webhook endpoint
GET    /v1/webhooks                                List webhooks
PUT    /v1/webhooks/{webhookId}                    Update webhook
DELETE /v1/webhooks/{webhookId}                    Remove webhook
GET    /v1/webhooks/{webhookId}/deliveries         View delivery history
```

### Content Management API - Request/Response Examples

```
POST /v1/content-types
Content-Type: application/json

Request:
{
  "name": "Blog Post",
  "api_identifier": "blog_post",
  "description": "Blog articles with rich content",
  "display_field": "title",
  "fields": [
    {
      "name": "title",
      "api_identifier": "title",
      "type": "text",
      "required": true,
      "localized": true,
      "validations": {
        "max_length": 200,
        "unique": true
      }
    },
    {
      "name": "slug",
      "api_identifier": "slug",
      "type": "text",
      "required": true,
      "localized": true,
      "validations": {
        "pattern": "^[a-z0-9-]+$",
        "unique": true
      }
    },
    {
      "name": "body",
      "api_identifier": "body",
      "type": "rich_text",
      "required": true,
      "localized": true
    },
    {
      "name": "featured_image",
      "api_identifier": "featured_image",
      "type": "media",
      "required": false,
      "validations": {
        "mime_types": ["image/jpeg", "image/png", "image/webp"],
        "max_file_size_mb": 10
      }
    },
    {
      "name": "author",
      "api_identifier": "author",
      "type": "reference",
      "reference_type": "author",
      "cardinality": "one"
    },
    {
      "name": "tags",
      "api_identifier": "tags",
      "type": "reference",
      "reference_type": "tag",
      "cardinality": "many"
    },
    {
      "name": "published_date",
      "api_identifier": "published_date",
      "type": "datetime"
    },
    {
      "name": "seo_metadata",
      "api_identifier": "seo_metadata",
      "type": "json",
      "schema": {
        "type": "object",
        "properties": {
          "meta_title": { "type": "string", "maxLength": 70 },
          "meta_description": { "type": "string", "maxLength": 160 },
          "canonical_url": { "type": "string", "format": "uri" }
        }
      }
    }
  ]
}

Response 201:
{
  "id": "ct_blog_post_001",
  "name": "Blog Post",
  "api_identifier": "blog_post",
  "fields": [ ... ],
  "created_at": "2026-03-01T10:00:00Z",
  "updated_at": "2026-03-01T10:00:00Z",
  "version": 1
}
```

```
PUT /v1/entries/entry_abc123
Content-Type: application/json

Request:
{
  "content_type": "blog_post",
  "fields": {
    "title": {
      "en": "Understanding Microservices Architecture",
      "zh": "理解微服务架构"
    },
    "slug": {
      "en": "understanding-microservices-architecture",
      "zh": "understanding-microservices-architecture-zh"
    },
    "body": {
      "en": {
        "type": "document",
        "content": [
          {
            "type": "paragraph",
            "content": [
              { "type": "text", "value": "Microservices is an architectural pattern..." }
            ]
          }
        ]
      }
    },
    "featured_image": { "asset_id": "asset_img_001" },
    "author": { "entry_id": "entry_author_042" },
    "tags": [
      { "entry_id": "entry_tag_arch" },
      { "entry_id": "entry_tag_backend" }
    ],
    "published_date": "2026-03-01T08:00:00Z",
    "seo_metadata": {
      "meta_title": "Understanding Microservices Architecture | Tech Blog",
      "meta_description": "A comprehensive guide to microservices..."
    }
  }
}

Response 200:
{
  "id": "entry_abc123",
  "content_type": "blog_post",
  "version": 5,
  "status": "draft",
  "fields": { ... },
  "created_at": "2026-02-15T09:00:00Z",
  "updated_at": "2026-03-01T11:30:00Z",
  "created_by": "user_042",
  "updated_by": "user_042"
}
```

### Content Delivery API (GraphQL)

```graphql
# Auto-generated schema from content type definitions

type BlogPost {
  id: ID!
  title(locale: Locale): String!
  slug(locale: Locale): String!
  body(locale: Locale): RichText!
  featuredImage: Asset
  author: Author!
  tags: [Tag!]!
  publishedDate: DateTime
  seoMetadata: JSON
  sys: SystemMetadata!
}

type Author {
  id: ID!
  name: String!
  bio(locale: Locale): String
  avatar: Asset
  posts(limit: Int, skip: Int): [BlogPost!]!
}

type Asset {
  id: ID!
  url(transform: ImageTransformInput): String!
  title: String
  description: String
  contentType: String!
  width: Int
  height: Int
  size: Int!
}

input ImageTransformInput {
  width: Int
  height: Int
  format: ImageFormat
  quality: Int
  fit: ImageFit
  focus: FocusArea
}

enum ImageFormat {
  WEBP
  AVIF
  JPG
  PNG
}
enum ImageFit {
  FILL
  FIT
  CROP
  PAD
  SCALE
}
enum Locale {
  en
  zh
  fr
  de
  ja
  es
}

type SystemMetadata {
  id: ID!
  contentType: String!
  createdAt: DateTime!
  updatedAt: DateTime!
  publishedAt: DateTime
  version: Int!
  locale: Locale!
}

type Query {
  # Single entry by ID
  blogPost(id: ID!, locale: Locale, preview: Boolean): BlogPost

  # Collection with filtering
  blogPostCollection(
    where: BlogPostFilter
    order: [BlogPostOrder!]
    limit: Int = 20
    skip: Int = 0
    locale: Locale
    preview: Boolean
  ): BlogPostCollection!

  # Generic entry lookup
  entry(id: ID!, locale: Locale, preview: Boolean): Entry

  # Asset lookup
  asset(id: ID!): Asset
  assetCollection(where: AssetFilter, limit: Int, skip: Int): AssetCollection!
}

input BlogPostFilter {
  title: StringFilter
  slug: StringFilter
  publishedDate: DateTimeFilter
  author: EntryFilter
  tags_contains: [ID!]
  AND: [BlogPostFilter!]
  OR: [BlogPostFilter!]
  NOT: BlogPostFilter
}

input StringFilter {
  eq: String
  ne: String
  contains: String
  starts_with: String
  in: [String!]
}

type BlogPostCollection {
  items: [BlogPost!]!
  total: Int!
  skip: Int!
  limit: Int!
}
```

### Content Delivery API (REST)

```
# Published content delivery
GET /v1/delivery/entries?content_type=blog_post&locale=en&limit=10&skip=0
GET /v1/delivery/entries/{entryId}?locale=en
GET /v1/delivery/entries?content_type=blog_post&fields.slug=my-post&locale=en

# Preview (draft content)
GET /v1/preview/entries/{entryId}?locale=en
    Header: Authorization: Bearer <preview_token>

# Asset delivery with on-the-fly transformation
GET /v1/assets/{assetId}/file?w=800&h=600&fit=crop&format=webp&quality=80

Response 200 (delivery):
{
  "items": [
    {
      "sys": {
        "id": "entry_abc123",
        "content_type": "blog_post",
        "created_at": "2026-02-15T09:00:00Z",
        "updated_at": "2026-03-01T11:30:00Z",
        "published_at": "2026-03-01T12:00:00Z",
        "version": 5,
        "locale": "en"
      },
      "fields": {
        "title": "Understanding Microservices Architecture",
        "slug": "understanding-microservices-architecture",
        "body": { ... },
        "featured_image": {
          "sys": { "id": "asset_img_001" },
          "url": "https://cdn.cms.com/assets/asset_img_001/image.webp",
          "width": 1200,
          "height": 630
        },
        "author": {
          "sys": { "id": "entry_author_042" },
          "fields": { "name": "Jane Smith" }
        },
        "tags": [
          { "sys": { "id": "entry_tag_arch" }, "fields": { "name": "Architecture" } },
          { "sys": { "id": "entry_tag_backend" }, "fields": { "name": "Backend" } }
        ]
      }
    }
  ],
  "total": 142,
  "skip": 0,
  "limit": 10
}
```

---

## Data Model

### Schema Design Approaches

Before defining tables, we must choose a schema strategy for storing user-defined content types with arbitrary fields.

```
Approach 1: Entity-Attribute-Value (EAV)
+-----------------------------------------------------------------------+
| Pros                              | Cons                              |
|-----------------------------------|-----------------------------------|
| Fully dynamic, no schema changes  | Complex queries (many JOINs)     |
| Add fields without ALTER TABLE    | No native type enforcement        |
| Works for any content structure   | Poor query performance at scale   |
| Used by: Magento, older CMSs     | Hard to index efficiently         |
+-----------------------------------------------------------------------+

Approach 2: JSON/JSONB Columns
+-----------------------------------------------------------------------+
| Pros                              | Cons                              |
|-----------------------------------|-----------------------------------|
| Flexible schema per entry         | Limited indexing (GIN index helps)|
| Single row per entry              | JSON schema validation in app    |
| Good query performance (JSONB)    | Complex queries with nested JSON |
| Used by: Strapi, many modern CMSs| Storage overhead for repeated keys|
+-----------------------------------------------------------------------+

Approach 3: Document Store (MongoDB)
+-----------------------------------------------------------------------+
| Pros                              | Cons                              |
|-----------------------------------|-----------------------------------|
| Native flexible schemas           | Weaker transaction support       |
| Excellent read performance        | No JOINs for references          |
| Schema validation built in        | Consistency model more complex   |
| Used by: Contentful, Payload CMS | Migration complexity              |
+-----------------------------------------------------------------------+

Approach 4: Hybrid (Metadata in SQL + Content in JSONB)  <-- RECOMMENDED
+-----------------------------------------------------------------------+
| Pros                              | Cons                              |
|-----------------------------------|-----------------------------------|
| System tables are relational      | Still need JSON path queries      |
| Content benefits from JSONB flex  | Schema validation in application  |
| References use FK integrity       | Two query patterns to maintain    |
| Indexing on common query fields   | Slightly higher complexity        |
+-----------------------------------------------------------------------+

Decision: Hybrid approach with PostgreSQL.
  - System metadata (types, users, workflows) in normalized relational tables
  - Content field values stored in JSONB columns
  - GIN indexes on JSONB for content queries
  - Separate reference table for explicit FK enforcement on content links
```

### Core SQL Schema

```sql
-- =============================================
-- SPACE / TENANT
-- =============================================
CREATE TABLE spaces (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(255) NOT NULL,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    plan            VARCHAR(50) NOT NULL DEFAULT 'free',  -- free, pro, enterprise
    settings        JSONB NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- CONTENT TYPES
-- =============================================
CREATE TABLE content_types (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL REFERENCES spaces(id),
    name            VARCHAR(255) NOT NULL,
    api_identifier  VARCHAR(100) NOT NULL,
    description     TEXT,
    display_field   VARCHAR(100),           -- which field to show as entry title
    version         INT NOT NULL DEFAULT 1,
    is_published    BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (space_id, api_identifier)
);

CREATE TABLE content_type_fields (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type_id UUID NOT NULL REFERENCES content_types(id) ON DELETE CASCADE,
    name            VARCHAR(255) NOT NULL,
    api_identifier  VARCHAR(100) NOT NULL,
    field_type      VARCHAR(50) NOT NULL,   -- text, rich_text, number, boolean,
                                            -- datetime, media, reference, json,
                                            -- location, color, enum
    position        INT NOT NULL DEFAULT 0, -- field ordering in UI
    required        BOOLEAN NOT NULL DEFAULT false,
    localized       BOOLEAN NOT NULL DEFAULT false,
    disabled        BOOLEAN NOT NULL DEFAULT false,
    omitted         BOOLEAN NOT NULL DEFAULT false,  -- exclude from API response
    validations     JSONB NOT NULL DEFAULT '{}',
    default_value   JSONB,
    appearance      JSONB,                  -- UI widget configuration
    -- Reference-specific fields
    reference_type  VARCHAR(100),           -- target content_type api_identifier
    cardinality     VARCHAR(10),            -- 'one' or 'many'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (content_type_id, api_identifier)
);

CREATE INDEX idx_ct_fields_type ON content_type_fields(content_type_id);

-- =============================================
-- ENTRIES (Content Records)
-- =============================================
CREATE TABLE entries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL REFERENCES spaces(id),
    content_type_id UUID NOT NULL REFERENCES content_types(id),
    -- Current state
    status          VARCHAR(20) NOT NULL DEFAULT 'draft',
                    -- draft, in_review, published, archived, deleted
    current_version INT NOT NULL DEFAULT 1,
    published_version INT,                  -- NULL if never published
    -- Denormalized content for fast reads (current draft version)
    fields          JSONB NOT NULL DEFAULT '{}',
    -- Published content snapshot (frozen at publish time)
    published_fields JSONB,
    -- Metadata
    created_by      UUID NOT NULL,
    updated_by      UUID NOT NULL,
    published_by    UUID,
    published_at    TIMESTAMPTZ,
    first_published_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ            -- soft delete
);

CREATE INDEX idx_entries_space_type ON entries(space_id, content_type_id);
CREATE INDEX idx_entries_status ON entries(space_id, status);
CREATE INDEX idx_entries_published ON entries(space_id, content_type_id)
    WHERE status = 'published';
CREATE INDEX idx_entries_fields ON entries USING GIN (fields jsonb_path_ops);
CREATE INDEX idx_entries_pub_fields ON entries USING GIN (published_fields jsonb_path_ops);

-- =============================================
-- ENTRY VERSIONS (Full Version History)
-- =============================================
CREATE TABLE entry_versions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id        UUID NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    version_number  INT NOT NULL,
    fields          JSONB NOT NULL,
    status          VARCHAR(20) NOT NULL,   -- status at time of version creation
    change_summary  TEXT,                   -- optional description of changes
    created_by      UUID NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (entry_id, version_number)
);

CREATE INDEX idx_versions_entry ON entry_versions(entry_id, version_number DESC);

-- Partition by created_at for efficient cleanup of old versions
-- CREATE TABLE entry_versions_2026_q1 PARTITION OF entry_versions
--     FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');

-- =============================================
-- CONTENT REFERENCES (Explicit Link Table)
-- =============================================
CREATE TABLE entry_references (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_entry_id UUID NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    target_entry_id UUID NOT NULL REFERENCES entries(id) ON DELETE RESTRICT,
    field_id        UUID NOT NULL REFERENCES content_type_fields(id),
    position        INT NOT NULL DEFAULT 0, -- ordering for many-references
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refs_source ON entry_references(source_entry_id, field_id);
CREATE INDEX idx_refs_target ON entry_references(target_entry_id);
-- Reverse lookup: "where is this entry referenced?"

-- =============================================
-- ASSETS (Media Files)
-- =============================================
CREATE TABLE assets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL REFERENCES spaces(id),
    title           JSONB NOT NULL DEFAULT '{}',    -- localized: {"en": "Photo", "zh": "照片"}
    description     JSONB NOT NULL DEFAULT '{}',    -- localized
    file_name       VARCHAR(500) NOT NULL,
    content_type    VARCHAR(255) NOT NULL,           -- MIME type
    file_size       BIGINT NOT NULL,                 -- bytes
    storage_key     VARCHAR(1000) NOT NULL,          -- S3/GCS key
    cdn_url         VARCHAR(2000),
    -- Image-specific metadata
    width           INT,
    height          INT,
    -- Processing status
    processing_status VARCHAR(20) NOT NULL DEFAULT 'pending',
                    -- pending, processing, ready, failed
    -- Derived assets (thumbnails, transcoded versions)
    variants        JSONB NOT NULL DEFAULT '{}',
    -- Metadata extracted from file (EXIF, duration, etc.)
    file_metadata   JSONB NOT NULL DEFAULT '{}',
    -- Tags for organization
    tags            TEXT[] DEFAULT '{}',
    folder_path     VARCHAR(1000) DEFAULT '/',
    created_by      UUID NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assets_space ON assets(space_id);
CREATE INDEX idx_assets_content_type ON assets(space_id, content_type);
CREATE INDEX idx_assets_tags ON assets USING GIN (tags);
CREATE INDEX idx_assets_folder ON assets(space_id, folder_path);

-- =============================================
-- WORKFLOW STATES
-- =============================================
CREATE TABLE workflows (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL REFERENCES spaces(id),
    name            VARCHAR(255) NOT NULL,
    steps           JSONB NOT NULL,         -- ordered list of workflow steps
    applies_to      UUID[],                 -- content_type IDs this workflow applies to
    is_default      BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE workflow_transitions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id        UUID NOT NULL REFERENCES entries(id),
    from_status     VARCHAR(20) NOT NULL,
    to_status       VARCHAR(20) NOT NULL,
    actor_id        UUID NOT NULL,
    comment         TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wf_transitions_entry ON workflow_transitions(entry_id, created_at DESC);

-- =============================================
-- SCHEDULED ACTIONS
-- =============================================
CREATE TABLE scheduled_actions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL REFERENCES spaces(id),
    entry_id        UUID NOT NULL REFERENCES entries(id),
    action          VARCHAR(20) NOT NULL,   -- publish, unpublish, archive
    scheduled_for   TIMESTAMPTZ NOT NULL,
    executed_at     TIMESTAMPTZ,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',
                    -- pending, executed, cancelled, failed
    created_by      UUID NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_scheduled_pending ON scheduled_actions(scheduled_for)
    WHERE status = 'pending';

-- =============================================
-- WEBHOOKS
-- =============================================
CREATE TABLE webhooks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL REFERENCES spaces(id),
    name            VARCHAR(255) NOT NULL,
    url             VARCHAR(2000) NOT NULL,
    events          TEXT[] NOT NULL,        -- entry.publish, entry.unpublish, etc.
    headers         JSONB DEFAULT '{}',     -- custom headers (auth tokens)
    secret          VARCHAR(255),           -- HMAC signing secret
    is_active       BOOLEAN NOT NULL DEFAULT true,
    content_types   UUID[],                 -- filter: only trigger for these types
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE webhook_deliveries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    webhook_id      UUID NOT NULL REFERENCES webhooks(id),
    event_type      VARCHAR(100) NOT NULL,
    payload         JSONB NOT NULL,
    status_code     INT,
    response_body   TEXT,
    attempt_number  INT NOT NULL DEFAULT 1,
    delivered_at    TIMESTAMPTZ,
    next_retry_at   TIMESTAMPTZ,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending',
                    -- pending, delivered, failed, retrying
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_webhook_del_pending ON webhook_deliveries(next_retry_at)
    WHERE status IN ('pending', 'retrying');

-- =============================================
-- USERS AND ROLES
-- =============================================
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    name            VARCHAR(255) NOT NULL,
    avatar_url      VARCHAR(2000),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE space_memberships (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL REFERENCES spaces(id),
    user_id         UUID NOT NULL REFERENCES users(id),
    role            VARCHAR(50) NOT NULL,   -- admin, editor, author, viewer
    permissions     JSONB NOT NULL DEFAULT '{}',
    -- Per content-type overrides:
    -- { "blog_post": { "can_publish": true }, "page": { "can_edit": false } }
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (space_id, user_id)
);

-- =============================================
-- LOCALES
-- =============================================
CREATE TABLE space_locales (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL REFERENCES spaces(id),
    locale_code     VARCHAR(10) NOT NULL,   -- en, en-US, zh-CN, fr-FR
    name            VARCHAR(100) NOT NULL,
    is_default      BOOLEAN NOT NULL DEFAULT false,
    fallback_locale VARCHAR(10),            -- fallback chain: zh-CN -> zh -> en
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (space_id, locale_code)
);

-- =============================================
-- AUDIT LOG
-- =============================================
CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id        UUID NOT NULL,
    entity_type     VARCHAR(50) NOT NULL,   -- entry, asset, content_type, webhook
    entity_id       UUID NOT NULL,
    action          VARCHAR(50) NOT NULL,   -- create, update, publish, delete, etc.
    actor_id        UUID NOT NULL,
    changes         JSONB,                  -- diff of what changed
    metadata        JSONB DEFAULT '{}',     -- IP, user agent, etc.
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX idx_audit_space ON audit_logs(space_id, created_at DESC);
```

### JSONB Field Storage Example

```
Entry fields column stores localized content as nested JSON:

{
  "title": {
    "en": "Understanding Microservices",
    "zh": "理解微服务"
  },
  "slug": {
    "en": "understanding-microservices",
    "zh": "li-jie-wei-fu-wu"
  },
  "body": {
    "en": {
      "type": "document",
      "content": [
        {
          "type": "heading",
          "attrs": { "level": 2 },
          "content": [{ "type": "text", "text": "Introduction" }]
        },
        {
          "type": "paragraph",
          "content": [{ "type": "text", "text": "Microservices is..." }]
        }
      ]
    }
  },
  "published_date": "2026-03-01T08:00:00Z",
  "featured_image": "asset_img_001",
  "author": "entry_author_042",
  "tags": ["entry_tag_arch", "entry_tag_backend"],
  "seo_metadata": {
    "meta_title": "Understanding Microservices | Tech Blog",
    "meta_description": "A comprehensive guide..."
  }
}

Query examples with JSONB:

-- Find all blog posts with title containing "microservices" in English
SELECT * FROM entries
WHERE content_type_id = 'ct_blog_post'
  AND status = 'published'
  AND fields->'title'->>'en' ILIKE '%microservices%';

-- Find entries by reference
SELECT * FROM entries
WHERE fields->'author' = '"entry_author_042"';

-- GIN index query for array contains
SELECT * FROM entries
WHERE fields->'tags' @> '["entry_tag_arch"]'::jsonb;
```

---

## High-Level Architecture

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
      max-width: 1348px;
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
    svg { display: block; width: 100%; min-width: 1348px; }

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1348 1260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="40-cms-0-0-title 40-cms-0-0-desc">
        <title id="40-cms-0-0-title">High-Level Architecture</title>
        <desc id="40-cms-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across CLIENTS Admin UI (React) | Web App (Next.js) | Mobile App | SSG (Gatsby) | IoT Device, CDN / Edge Layer (CloudFront / Fastly / Cloudflare</desc>
        <defs>
          <pattern id="40-cms-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="40-cms-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="40-cms-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="40-cms-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="40-cms-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#40-cms-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 620,132 V 152 H 624 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 583,296 V 308 Q 583,316 575,316 H 500 Q 492,316 492,324 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 657,296 V 324 Q 657,332 665,332 H 746 Q 754,332 754,340 V 376" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#40-cms-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 733,476 V 488 Q 733,496 725,496 H 612 Q 604,496 604,504 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 758,476 V 504 Q 758,512 766,512 H 846 Q 854,512 854,520 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 783,476 V 520 Q 783,528 791,528 H 848 a 6,6 0 0,1 12,0 H 1078 Q 1086,528 1086,536 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1090,792 V 812 Q 1090,820 1098,820 H 1188 Q 1196,820 1196,828 V 1040 Q 1196,1048 1188,1048 H 512 Q 504,1048 504,1056 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 426,476 V 536 Q 426,544 418,544 H 130 Q 122,544 122,552 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,476 V 552 Q 470,560 462,560 H 343 Q 335,560 335,568 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 514,476 V 568 Q 514,576 522,576 H 598 a 6,6 0 0,1 12,0 H 848 a 6,6 0 0,1 12,0 H 1080 a 6,6 0 0,1 12,0 H 1204 Q 1212,576 1212,584 V 828 Q 1212,836 1204,836 H 1202 a 6,6 0 0,0 -12,0 H 471 Q 463,836 463,844 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 558,476 V 584 Q 558,592 566,592 H 598 a 6,6 0 0,1 12,0 H 848 a 6,6 0 0,1 12,0 H 1080 a 6,6 0 0,1 12,0 H 1220 Q 1228,592 1228,600 V 844 Q 1228,852 1220,852 H 1202 a 6,6 0 0,0 -12,0 H 735 Q 727,852 727,860 V 952" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 683,476 V 600 Q 683,608 675,608 H 610 a 6,6 0 0,0 -12,0 H 341 a 6,6 0 0,0 -12,0 H 182 Q 174,608 174,616 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 708,476 V 616 Q 708,624 700,624 H 610 a 6,6 0 0,0 -12,0 H 401 Q 393,624 393,632 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 808,476 V 632 Q 808,640 816,640 H 848 a 6,6 0 0,1 12,0 H 1080 a 6,6 0 0,1 12,0 H 1206 a 6,6 0 0,1 12,0 H 1236 Q 1244,640 1244,648 V 860 Q 1244,868 1236,868 H 1202 a 6,6 0 0,0 -12,0 H 733 a 6,6 0 0,0 -12,0 H 545 Q 537,868 537,876 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 833,476 V 648 Q 833,656 841,656 H 848 a 6,6 0 0,1 12,0 H 1080 a 6,6 0 0,1 12,0 H 1206 a 6,6 0 0,1 12,0 H 1222 a 6,6 0 0,1 12,0 H 1252 Q 1260,656 1260,664 V 876 Q 1260,884 1252,884 H 1202 a 6,6 0 0,0 -12,0 H 797 Q 789,884 789,892 V 952" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 148,780 V 892 Q 148,900 156,900 H 457 a 6,6 0 0,1 12,0 H 531 a 6,6 0 0,1 12,0 H 721 a 6,6 0 0,1 12,0 H 783 a 6,6 0 0,1 12,0 H 1190 a 6,6 0 0,1 12,0 H 1268 Q 1276,900 1276,908 V 1056 Q 1276,1064 1268,1064 H 758 Q 750,1064 750,1072 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 657,296 V 324 Q 657,332 665,332 H 746 Q 754,332 754,340 V 376"/>
        <rect class="dd-mask" x="504" y="323" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="332" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <rect class="dd-mask" x="658" y="313" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="706" y="322" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALWAYS (WRITES)</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: CLIENTS">
          <rect class="dd-mask" x="504" y="48" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="504" y="48" width="232" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="512" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="528" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="620" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CLIENTS</text>
          <text class="dd-txt-muted" x="620" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Admin UI (React) | Web App (Next.js)</text>
          <text class="dd-txt-muted" x="620" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Mobile App | SSG (Gatsby) | IoT De…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN / Edge Layer (CloudFront / Fastly / Cloudflare)">
          <rect class="dd-mask" x="504" y="196" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="504" y="196" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="512" y="202" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="530" y="211" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="620" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN / Edge Layer (CloudFront</text>
          <text class="dd-txt-ink" x="620" y="250" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ Fastly / Cloudflare)</text>
          <text class="dd-txt-muted" x="620" y="268" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cache delivery API responses (TTL +</text>
          <text class="dd-txt-muted" x="620" y="281" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">surrogate keys) | Edge image transfo…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Content Delivery API (Read-only, high-perf), Content Management API (CR">
          <rect class="dd-mask" x="376" y="376" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="376" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="402" y="391" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="492" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Delivery API</text>
          <text class="dd-txt-ink" x="492" y="430" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Read-only, high-perf)</text>
          <text class="dd-txt-muted" x="492" y="448" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">REST + GraphQL, Redis cache,</text>
          <text class="dd-txt-muted" x="492" y="461" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reference resolution, Locale negotia…</text>
          <rect class="dd-mask" x="648" y="376" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="648" y="376" width="212" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="656" y="382" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="672" y="391" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="754" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Management API</text>
          <text class="dd-txt-ink" x="754" y="430" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(CRUD, auth, validation)</text>
          <text class="dd-txt-muted" x="754" y="448" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Schema validation, Versioning,</text>
          <text class="dd-txt-muted" x="754" y="461" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Permissions, Audit logging</text>
          <text class="dd-wm-accent" x="852" y="470" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Webhook Service, Scheduled Action Worker, Media Asset Pipeline">
          <rect class="dd-mask" x="496" y="716" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="496" y="716" width="216" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="504" y="722" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="518" y="731" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="604" y="753" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Webhook Service</text>
          <text class="dd-txt-muted" x="604" y="771" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(async delivery, retry, signing)</text>
          <rect class="dd-mask" x="752" y="716" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="752" y="716" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="760" y="722" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="776" y="731" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="854" y="753" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scheduled Action Worker</text>
          <text class="dd-txt-muted" x="854" y="771" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(cron publish/unpublish)</text>
          <rect class="dd-mask" x="996" y="708" width="180" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="996" y="708" width="180" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1004" y="714" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1020" y="723" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="1086" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Media Asset Pipeline</text>
          <text class="dd-txt-muted" x="1086" y="765" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Upload, Sharp/imgproxy,</text>
          <text class="dd-txt-muted" x="1086" y="778" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">FFmpeg/MediaConvert</text>
          <rect class="dd-mask" x="64" y="716" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="716" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="722" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="731" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="148" y="759" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Replicas (PG)</text>
          <rect class="dd-mask" x="272" y="700" width="184" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="272" y="700" width="184" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="280" y="706" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="298" y="715" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="364" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Index</text>
          <text class="dd-txt-ink" x="364" y="754" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Elasticsearch)</text>
          <text class="dd-txt-muted" x="364" y="772" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Full-text, Faceted filter,</text>
          <text class="dd-txt-muted" x="364" y="785" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Autocomplete</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Cache Layer (Redis Cluster), Preview Service">
          <rect class="dd-mask" x="384" y="944" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="944" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="950" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="410" y="959" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="500" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache Layer (Redis Cluster)</text>
          <text class="dd-txt-muted" x="500" y="1001" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Delivery cache, Session, Rate limit,</text>
          <text class="dd-txt-muted" x="500" y="1014" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CDN tags</text>
          <rect class="dd-mask" x="656" y="952" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="952" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="958" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="967" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="754" y="989" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Preview Service</text>
          <text class="dd-txt-muted" x="754" y="1007" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Draft rendering, Token-gated</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Object Storage (S3 / GCS), Primary DB (PG)">
          <rect class="dd-mask" x="392" y="1108" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="392" y="1108" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="400" y="1114" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="418" y="1123" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="504" y="1145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Storage (S3 / GCS)</text>
          <text class="dd-txt-muted" x="504" y="1163" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Original files + Derived variants</text>
          <rect class="dd-mask" x="656" y="1108" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="656" y="1108" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="664" y="1114" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="678" y="1123" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="754" y="1145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Primary DB (PG)</text>
          <text class="dd-txt-muted" x="754" y="1163" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Entries, Types, Users, Audit</text>
        </g>
        <line class="dd-rule" x1="40" y1="1208" x2="1308" y2="1208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1236" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="150" y="1236" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="260" y="1236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="380" y="1236" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="500" y="1236" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="520" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Request Flow: Content Delivery

```
Client requests: GET /v1/delivery/entries?content_type=blog_post&locale=en

1. CDN Layer
   - Check cache: key = hash(path + query + locale)
   - Cache HIT (90%): return cached response (< 10ms)
   - Cache MISS: forward to origin

2. Content Delivery API
   - Parse query parameters (content_type, filters, locale, pagination)
   - Check Redis cache for exact query match
   - Redis HIT: return cached response
   - Redis MISS: query database

3. Database Query
   - Query read replica:
     SELECT id, published_fields, published_at
     FROM entries
     WHERE space_id = $1
       AND content_type_id = $2
       AND status = 'published'
       AND deleted_at IS NULL
     ORDER BY published_at DESC
     LIMIT $3 OFFSET $4
   - Resolve references (batch load referenced entries)
   - Apply locale resolution (fallback chain)

4. Response Assembly
   - Build JSON/GraphQL response
   - Set Cache-Control headers: max-age=60, s-maxage=3600
   - Set Surrogate-Key headers for targeted invalidation
   - Store in Redis (TTL = 5 minutes)
   - Return to CDN (CDN caches for s-maxage duration)
```

### Request Flow: Content Publishing

```
Editor publishes entry via Admin UI: POST /v1/entries/{entryId}/publish

1. Management API
   - Authenticate user (JWT)
   - Authorize: check role has publish permission for this content type
   - Validate entry: all required fields present, references valid

2. Database Transaction
   BEGIN;
     -- Create version snapshot
     INSERT INTO entry_versions (entry_id, version_number, fields, status, created_by)
     VALUES ($1, $2, $3, 'published', $4);

     -- Update entry
     UPDATE entries SET
       status = 'published',
       published_fields = fields,       -- freeze current fields as published
       published_version = current_version,
       published_by = $4,
       published_at = NOW(),
       first_published_at = COALESCE(first_published_at, NOW());

     -- Log audit
     INSERT INTO audit_logs (space_id, entity_type, entity_id, action, actor_id)
     VALUES ($5, 'entry', $1, 'publish', $4);
   COMMIT;

3. Post-Publish Events (async via message queue)
   - Invalidate CDN cache (surrogate key purge)
   - Invalidate Redis cache for affected queries
   - Update Elasticsearch index
   - Trigger webhooks (entry.publish event)
   - Notify SSG rebuild (if configured)

4. Response
   - Return updated entry with status = 'published'
```

---

## Deep Dive: Content Modeling

### Dynamic Schema Definition

Content types are defined at runtime by CMS users (developers or content architects), not hardcoded. The system must validate and enforce these dynamic schemas.

```
Content Type Registration Flow:

1. User defines content type via Admin UI or API
2. System validates field definitions:
   - No duplicate api_identifiers
   - Reference fields point to existing content types
   - Validation rules are valid for field type
   - No circular required references
3. Store content type definition in content_types + content_type_fields tables
4. Generate GraphQL schema fragment (for delivery API)
5. Update Elasticsearch mapping (for search)

Schema Validation at Entry Write Time:

  function validateEntry(entry, contentType):
    for each field in contentType.fields:
      value = entry.fields[field.api_identifier]

      // Required check
      if field.required and value is null/missing:
        error("Field '{field.name}' is required")

      // Type check
      if value is not null:
        validateFieldType(field.field_type, value)

      // Localization check
      if field.localized:
        for each locale in value:
          if locale not in space.active_locales:
            error("Unknown locale '{locale}'")

      // Custom validations
      for each validation in field.validations:
        applyValidation(validation, value)

  function validateFieldType(type, value):
    switch type:
      case 'text':       assert typeof value == 'string' (or object if localized)
      case 'rich_text':  assert valid rich text document structure
      case 'number':     assert typeof value == 'number'
      case 'boolean':    assert typeof value == 'boolean'
      case 'datetime':   assert valid ISO 8601 string
      case 'media':      assert asset exists with given ID
      case 'reference':  assert target entry exists and matches reference_type
      case 'json':       assert valid against field's JSON schema
      case 'location':   assert { lat: number, lon: number }
      case 'enum':       assert value in field.validations.allowed_values
```

### Field Types and Storage

```
+---------------+------------------+------------------------------------+
| Field Type    | JSONB Storage    | Validation Rules                   |
+---------------+------------------+------------------------------------+
| text          | "string value"   | min/max_length, pattern (regex),   |
|               |                  | unique, prohibited_values          |
+---------------+------------------+------------------------------------+
| rich_text     | { document AST } | max_length (text only), allowed    |
|               |                  | node types, embedded entry types   |
+---------------+------------------+------------------------------------+
| number        | 42 or 3.14       | min, max, integer_only             |
+---------------+------------------+------------------------------------+
| boolean       | true/false       | (none)                             |
+---------------+------------------+------------------------------------+
| datetime      | "ISO 8601"       | min_date, max_date                 |
+---------------+------------------+------------------------------------+
| media         | "asset_id"       | mime_types, max_file_size,         |
|               |                  | min/max dimensions                 |
+---------------+------------------+------------------------------------+
| reference     | "entry_id" or    | allowed content types,             |
|               | ["id1", "id2"]   | min/max items (for many)           |
+---------------+------------------+------------------------------------+
| json          | { arbitrary }    | JSON schema validation             |
+---------------+------------------+------------------------------------+
| location      | {lat, lon}       | bounding box                       |
+---------------+------------------+------------------------------------+
| enum          | "value"          | allowed_values list                |
+---------------+------------------+------------------------------------+
| color         | "#FF5733"        | format (hex, rgb, hsl)             |
+---------------+------------------+------------------------------------+
```

### Content Relationships

```
Reference Types:

1. ONE-TO-ONE (cardinality: "one")
   Blog Post -> Author
   Stored as: "author": "entry_author_042"
   + entry_references row for FK integrity

2. ONE-TO-MANY (cardinality: "many")
   Blog Post -> Tags
   Stored as: "tags": ["entry_tag_1", "entry_tag_2"]
   + entry_references rows (one per target, with position)

3. EMBEDDED ENTRY (within rich text)
   Rich text can embed references to other entries inline:
   {
     "type": "embedded-entry",
     "attrs": { "entry_id": "entry_code_block_001", "type": "code_snippet" }
   }

4. BIDIRECTIONAL (virtual)
   Not stored explicitly. Computed via reverse lookup:
   "Find all entries that reference Author X"
   SELECT source_entry_id FROM entry_references
   WHERE target_entry_id = 'entry_author_042';

Reference Integrity on Delete:
+---------------------+---------------------------------------------+
| Strategy            | Behavior                                     |
+---------------------+---------------------------------------------+
| RESTRICT (default)  | Cannot delete entry if referenced elsewhere  |
| SET_NULL            | Set reference field to null in referencing    |
|                     | entries                                       |
| CASCADE             | Delete referencing entries (dangerous)        |
| SOFT_DELETE         | Mark as deleted but keep reference intact     |
+---------------------+---------------------------------------------+

Reference Resolution (Delivery API):
  When returning an entry, resolve references to a configurable depth:
  - include=1 (default): return referenced entries one level deep
  - include=5 (max): resolve up to 5 levels of nested references
  - Circular reference detection: track visited entry IDs, stop if revisited

  Batch resolution to avoid N+1:
    1. Collect all referenced entry IDs from response
    2. Batch load: SELECT * FROM entries WHERE id IN ($1, $2, ...)
    3. Assemble into response tree
```

### Content Type Migrations

```
When a content type schema changes, existing entries may need migration.

Migration Types:

1. ADDITIVE (safe, no migration needed):
   - Add new optional field
   - Increase max_length validation
   - Add new allowed enum value

2. RESTRICTIVE (needs validation pass):
   - Add new required field (must provide default or backfill)
   - Decrease max_length
   - Remove allowed enum value
   - Change field type

3. DESTRUCTIVE (data loss risk):
   - Remove a field
   - Rename a field

Migration Workflow:
+------------------+     +------------------+     +------------------+
| Detect Schema    |---->| Generate         |---->| Apply Migration  |
| Change           |     | Migration Plan   |     | (Background Job) |
+------------------+     +------------------+     +------------------+
                                                         |
                           +-----------------------------+
                           |
                           v
                    +------+-------+
                    | Validate All |
                    | Entries      |
                    +--------------+

Example: Add required field "category" with default value:

  Step 1: Add field as optional (no migration needed)
  Step 2: Background job: UPDATE entries
          SET fields = jsonb_set(fields, '{category}', '"general"')
          WHERE content_type_id = $1
            AND NOT (fields ? 'category');
  Step 3: Mark field as required
  Step 4: Rebuild Elasticsearch index for this content type
```

---

## Deep Dive: Versioning & Publishing

### Entry Lifecycle State Machine

```html preview title="Entry Lifecycle State Machine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Entry Lifecycle State Machine</title>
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
    <p class="eyebrow">State Machine · Interviews</p>
    <h1>Entry Lifecycle State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 948" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="40-cms-1-1-title 40-cms-1-1-desc">
        <title id="40-cms-1-1-title">Entry Lifecycle State Machine</title>
        <desc id="40-cms-1-1-desc">State Machine diagram for Entry Lifecycle State Machine illustrating relationships across [start], draft, in_review, published and 2 related components.</desc>
        <defs>
          <pattern id="40-cms-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="40-cms-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="40-cms-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="40-cms-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="40-cms-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#40-cms-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 488,64 V 76 Q 488,84 496,84 H 522 Q 530,84 530,92 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#40-cms-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 453,240 V 252 Q 453,260 461,260 H 503 Q 511,260 511,268 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 465,352 V 284 Q 465,276 457,276 H 400 Q 392,276 392,268 V 108 Q 392,100 400,100 H 438 Q 446,100 446,108 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 492,416 V 432 Q 492,436 488,436 H 488 Q 484,436 484,440 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 488,240 V 284 Q 488,292 496,292 H 505 a 6,6 0 0,1 12,0 H 576 Q 584,292 584,300 V 444 Q 584,452 576,452 H 527 Q 519,452 519,460 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 449,512 V 476 Q 449,468 441,468 H 384 Q 376,468 376,460 V 124 Q 376,116 384,116 H 386 a 6,6 0 0,1 12,0 H 440 a 6,6 0 0,1 12,0 H 466 Q 474,116 474,124 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 496,576 V 592 Q 496,596 492,596 H 492 Q 488,596 488,600 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 523,240 V 300 Q 523,308 531,308 H 592 Q 600,308 600,316 V 604 Q 600,612 592,612 H 531 Q 523,612 523,620 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-link" d="M 453,672 V 636 Q 453,628 445,628 H 368 Q 360,628 360,620 V 140 Q 360,132 368,132 H 370 a 6,6 0 0,1 12,0 H 386 a 6,6 0 0,1 12,0 H 440 a 6,6 0 0,1 12,0 H 468 a 6,6 0 0,1 12,0 H 494 Q 502,132 502,140 V 176" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow-link)"/>
        <path class="dd-line-muted" d="M 480,736 V 752 Q 480,756 484,756 H 484 Q 488,756 488,760 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,64 V 76 Q 488,84 496,84 H 522 Q 530,84 530,92 V 176"/>
        <rect class="dd-mask" x="538" y="124" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="562" y="133" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATE</text>
        <rect class="dd-mask" x="519" y="300" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="543" y="309" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUBMIT</text>
        <rect class="dd-mask" x="336" y="182" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="360" y="191" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REJECT</text>
        <rect class="dd-mask" x="492" y="468" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="518" y="477" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">APPROVE</text>
        <rect class="dd-mask" x="592" y="366" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="618" y="375" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH</text>
        <rect class="dd-mask" x="384" y="286" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="295" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UNPUBLISH</text>
        <rect class="dd-mask" x="496" y="628" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="522" y="637" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ARCHIVE</text>
        <rect class="dd-mask" x="608" y="454" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="634" y="463" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ARCHIVE</text>
        <rect class="dd-mask" x="300" y="374" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="326" y="383" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTORE</text>
        <rect class="dd-mask" x="496" y="772" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="781" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DELETE (SOFT, R…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="488" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: draft">
          <rect class="dd-mask" x="412" y="176" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="412" y="176" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="420" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="438" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">draft</text>
          <text class="dd-wm-accent" x="556" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: in_review">
          <rect class="dd-mask" x="412" y="352" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="352" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="358" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">in_review</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: published">
          <rect class="dd-mask" x="412" y="512" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="512" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="518" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="527" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">published</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: archived">
          <rect class="dd-mask" x="412" y="672" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="672" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="678" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="687" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="715" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">archived</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: deleted">
          <rect class="dd-mask" x="412" y="800" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="800" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="806" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="815" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="843" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">deleted</text>
        </g>
        <line class="dd-rule" x1="40" y1="896" x2="920" y2="896" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="912" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="924" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="932" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="924" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="932" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Version Management

```
Every mutation to an entry creates a new version:

Entry: "Blog Post about Microservices"
+----------+----------+-----------+------------+------------------+
| Version  | Status   | Actor     | Timestamp  | Change Summary   |
+----------+----------+-----------+------------+------------------+
| v1       | draft    | alice     | Mar 1 9:00 | Created entry    |
| v2       | draft    | alice     | Mar 1 10:00| Updated title    |
| v3       | draft    | alice     | Mar 1 11:00| Added body text  |
| v4       | in_review| alice     | Mar 1 12:00| Submitted review |
| v5       | draft    | bob       | Mar 1 14:00| Rejected: needs  |
|          |          |           |            | more detail      |
| v6       | draft    | alice     | Mar 1 16:00| Revised body     |
| v7       | published| bob       | Mar 2 09:00| Published        |
| v8       | draft    | alice     | Mar 3 10:00| Updated for      |
|          |          |           |            | new info (draft) |
| v9       | published| bob       | Mar 3 14:00| Re-published     |
+----------+----------+-----------+------------+------------------+

Key insight: "published_fields" on the entries table is a frozen snapshot.
When the author edits a published entry, "fields" (draft) diverges from
"published_fields" (live). The published version stays live until the
next explicit publish action.

Version Diff Comparison:

  GET /v1/entries/{entryId}/versions/diff?from=6&to=9

  Response:
  {
    "from_version": 6,
    "to_version": 9,
    "changes": [
      {
        "field": "title",
        "locale": "en",
        "type": "modified",
        "old_value": "Understanding Microservices",
        "new_value": "Understanding Microservices Architecture"
      },
      {
        "field": "body",
        "locale": "en",
        "type": "modified",
        "diff": [
          { "op": "equal", "text": "Microservices is an architectural..." },
          { "op": "insert", "text": "\n\nNew section about service mesh..." },
          { "op": "delete", "text": "Old conclusion paragraph..." }
        ]
      },
      {
        "field": "tags",
        "type": "modified",
        "added": ["entry_tag_service_mesh"],
        "removed": []
      }
    ]
  }
```

### Version Storage Optimization

```
Naive approach: Store full JSONB fields for every version.
  100M entries x 20 versions x 5KB = 10TB (expensive)

Optimization strategies:

1. DELTA COMPRESSION
   Store only the diff between consecutive versions:
   Version 1: full fields (5KB)
   Version 2: diff from v1 (200B) — only changed fields
   Version 3: diff from v2 (150B)
   ...
   Version N: periodic full snapshot (every 10 versions)

   Reconstruct version K:
     Find nearest snapshot <= K
     Apply diffs forward to K

   Storage savings: ~80% for typical edit patterns

2. TIERED STORAGE
   Recent versions (last 30 days):  PostgreSQL (hot, fast access)
   Older versions (30d-1y):         S3 (warm, acceptable latency)
   Archive (> 1 year):              S3 Glacier (cold, rare access)

   Background job migrates versions between tiers.

3. SNAPSHOT STRATEGY
   Keep full snapshots at:
   - Every published version (always stored in full)
   - Every 10th version (for efficient reconstruction)
   - Most recent version (always full for fast reads)
   All other versions: delta-compressed
```

### Scheduled Publishing

```
Scheduled Action Worker:

  Runs every 30 seconds (or triggered by scheduler like pg_cron):

  poll_loop:
    SELECT * FROM scheduled_actions
    WHERE status = 'pending'
      AND scheduled_for <= NOW()
    ORDER BY scheduled_for ASC
    LIMIT 100
    FOR UPDATE SKIP LOCKED;    -- concurrent-safe with multiple workers

    for each action:
      try:
        if action.action == 'publish':
          publishEntry(action.entry_id, system_user_id)
        elif action.action == 'unpublish':
          unpublishEntry(action.entry_id, system_user_id)

        UPDATE scheduled_actions
        SET status = 'executed', executed_at = NOW()
        WHERE id = action.id;

      catch error:
        UPDATE scheduled_actions
        SET status = 'failed'
        WHERE id = action.id;

        log_error(action, error)

Scheduling API:

  POST /v1/entries/{entryId}/schedule
  {
    "action": "publish",
    "scheduled_for": "2026-03-15T06:00:00Z",  // 6 AM UTC
    "timezone": "America/New_York"              // for display
  }

  Response:
  {
    "id": "sched_001",
    "entry_id": "entry_abc123",
    "action": "publish",
    "scheduled_for": "2026-03-15T06:00:00Z",
    "status": "pending"
  }

Edge Cases:
  - Entry is manually published before schedule fires: cancel scheduled action
  - Entry is deleted before schedule fires: cancel and log
  - Worker crashes mid-execution: FOR UPDATE SKIP LOCKED prevents double processing;
    action remains pending and is picked up on next poll cycle
  - Clock skew between workers: use database time (NOW()), not application time
```

---

## Deep Dive: Editorial Workflow

### Multi-Stage Approval Pipeline

```
Workflow Definition (stored as JSON in workflows table):

{
  "name": "Enterprise Blog Review",
  "steps": [
    {
      "id": "step_draft",
      "name": "Draft",
      "status": "draft",
      "allowed_roles": ["author", "editor", "admin"],
      "transitions": [
        { "to": "step_editorial_review", "action": "submit_for_review" }
      ]
    },
    {
      "id": "step_editorial_review",
      "name": "Editorial Review",
      "status": "in_review",
      "assignee_role": "editor",
      "sla_hours": 24,
      "transitions": [
        { "to": "step_legal_review", "action": "approve" },
        { "to": "step_draft", "action": "reject", "requires_comment": true }
      ]
    },
    {
      "id": "step_legal_review",
      "name": "Legal Review",
      "status": "in_review",
      "assignee_role": "legal_reviewer",
      "sla_hours": 48,
      "transitions": [
        { "to": "step_published", "action": "approve" },
        { "to": "step_draft", "action": "reject", "requires_comment": true }
      ]
    },
    {
      "id": "step_published",
      "name": "Published",
      "status": "published",
      "transitions": [
        { "to": "step_draft", "action": "unpublish" }
      ]
    }
  ]
}

Workflow Visualization:

  [Draft] --submit--> [Editorial Review] --approve--> [Legal Review] --approve--> [Published]
     ^                      |                              |                          |
     |                  reject                          reject                    unpublish
     +----------------------+------------------------------+--------------------------+
```

### Role-Based Access Control

```
Permission Matrix:

+---------------------+--------+--------+--------+-------+---------+
| Action              | Viewer | Author | Editor | Admin | Custom  |
+---------------------+--------+--------+--------+-------+---------+
| View published      |   YES  |  YES   |  YES   |  YES  | config  |
| View drafts         |   NO   |  OWN   |  YES   |  YES  | config  |
| Create entries      |   NO   |  YES   |  YES   |  YES  | config  |
| Edit entries        |   NO   |  OWN   |  YES   |  YES  | config  |
| Submit for review   |   NO   |  OWN   |  YES   |  YES  | config  |
| Approve/reject      |   NO   |  NO    |  YES   |  YES  | config  |
| Publish             |   NO   |  NO    |  YES   |  YES  | config  |
| Delete entries      |   NO   |  NO    |  NO    |  YES  | config  |
| Manage content types|   NO   |  NO    |  NO    |  YES  | config  |
| Manage users        |   NO   |  NO    |  NO    |  YES  | config  |
| Manage webhooks     |   NO   |  NO    |  NO    |  YES  | config  |
| Upload assets       |   NO   |  YES   |  YES   |  YES  | config  |
| Delete assets       |   NO   |  OWN   |  YES   |  YES  | config  |
+---------------------+--------+--------+--------+-------+---------+

"OWN" = only for entries/assets created by this user

Per-Content-Type Overrides (stored in space_memberships.permissions):

  User "alice" has role "author" but with overrides:
  {
    "blog_post": { "can_publish": true },   -- alice can publish blog posts
    "legal_page": { "can_edit": false }      -- alice cannot edit legal pages
  }

Permission Check Algorithm:

  function canPerform(user, action, entry):
    membership = getSpaceMembership(user, entry.space_id)

    // Check per-content-type override first
    override = membership.permissions[entry.content_type.api_identifier]
    if override and override[action] is defined:
      return override[action]

    // Fall back to role-based permission ("YES" | "OWN" | "NO")
    permission = ROLE_PERMISSIONS[membership.role][action]

    // Special case: "OWN" means only for entries created by this user
    if permission == "OWN":
      return entry.created_by == user.id

    return permission == "YES"
```

### Comments and Change Requests

```
Comment Model (attached to entries, specific fields, or versions):

CREATE TABLE entry_comments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id        UUID NOT NULL REFERENCES entries(id),
    parent_id       UUID REFERENCES entry_comments(id),  -- threaded replies
    author_id       UUID NOT NULL REFERENCES users(id),
    -- Anchor: where in the entry this comment applies
    field_path      VARCHAR(255),     -- e.g., "body.en" or "title.zh"
    version_number  INT,              -- version this comment was made on
    -- Content
    body            TEXT NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'open',
                    -- open, resolved, wont_fix
    resolved_by     UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

Comment Flow in Workflow:

  1. Editor reviews entry v6
  2. Editor adds comment on "body.en" field:
     "The third paragraph needs a source citation."
  3. Entry is rejected with comment, transitions back to draft
  4. Author sees comments, edits content, marks comment as resolved
  5. Author resubmits for review (creates v7)
  6. Editor sees resolved comments, verifies fix, approves

Notification System:
  Events that trigger notifications:
  - Entry submitted for review -> notify editors
  - Entry approved/rejected -> notify author
  - Comment added -> notify entry author and other commenters
  - Approaching SLA deadline -> notify assigned reviewer
  - Entry published -> notify author

  Delivered via:
  - In-app notification feed
  - Email digest (configurable frequency)
  - Slack/Teams webhook integration
```

---

## Deep Dive: Media Asset Pipeline

### Upload Flow

```html preview title="Upload Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Upload Flow</title>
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
    <h1>Upload Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 668" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="40-cms-2-2-title 40-cms-2-2-desc">
        <title id="40-cms-2-2-title">Upload Flow</title>
        <desc id="40-cms-2-2-desc">Sequence diagram for Upload Flow illustrating relationships across Client, API Server, Object Storage (S3).</desc>
        <defs>
          <pattern id="40-cms-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="40-cms-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="40-cms-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="40-cms-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="40-cms-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#40-cms-2-2-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="262" y1="108" x2="262" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="458" y1="108" x2="458" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="654" y1="108" x2="654" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to API Server">
          <line class="dd-line-link" x1="262" y1="152" x2="458" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow-link)"/>
          <rect class="dd-mask" x="302" y="133" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. POST /V1/ASSETS…</text>
          <line class="dd-line-muted" x1="458" y1="200" x2="654" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
          <rect class="dd-mask" x="494" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="556" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. GENERATE PRESIGN…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Object Storage to API Server">
          <line class="dd-line-muted" x1="654" y1="248" x2="458" y2="248" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#40-cms-2-2-arrow)"/>
          <rect class="dd-mask" x="494" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="556" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. RETURN PRESIGNED…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: API Server to Client">
          <line class="dd-line-muted" x1="458" y1="296" x2="262" y2="296" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#40-cms-2-2-arrow)"/>
          <rect class="dd-mask" x="302" y="277" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="360" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. PRESIGNED URL +…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Client to Object Storage">
          <line class="dd-line-link" x1="262" y1="344" x2="654" y2="344" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow-link)"/>
          <rect class="dd-mask" x="298" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="334" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5. PUT FILE DIRECTL…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Client to API Server">
          <line class="dd-line-link" x1="262" y1="392" x2="458" y2="392" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow-link)"/>
          <rect class="dd-mask" x="302" y="373" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="382" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. POST /V1/ASSETS…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: API Server to Object Storage">
          <line class="dd-line-muted" x1="458" y1="440" x2="654" y2="440" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
          <rect class="dd-mask" x="494" y="421" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="556" y="430" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">7. VERIFY FILE EXIS…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: API Server to API Server">
          <path class="dd-line-muted" d="M 458 488 H 494 V 512 H 460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
          <rect class="dd-mask" x="502" y="494" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="564" y="503" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">8. ENQUEUE PROCESSI…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: API Server to Client">
          <line class="dd-line-accent" x1="458" y1="544" x2="262" y2="544" stroke="#bf4520" stroke-width="1.4" marker-end="url(#40-cms-2-2-arrow-accent)"/>
          <rect class="dd-mask" x="304" y="525" width="112" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="360" y="534" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">9. ASSET CONFIRMED</text>
        </g>
        <rect class="dd-mask" x="192" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="192" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="200" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="218" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="262" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <rect class="dd-mask" x="388" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="388" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="396" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="410" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="458" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Server</text>
        <rect class="dd-mask" x="584" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="584" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="592" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="610" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="654" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Storage</text>
        <text class="dd-txt-muted" x="654" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">S3</text>
        <line class="dd-rule" x1="40" y1="616" x2="920" y2="616" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="632" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="648" x2="68" y2="648" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="651" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="648" x2="212" y2="648" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#40-cms-2-2-arrow)"/>
        <text class="dd-txt-muted" x="220" y="651" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="648" x2="352" y2="648" stroke="#bf4520" stroke-width="1.4" marker-end="url(#40-cms-2-2-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="651" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Image Processing Pipeline

```
Processing Queue Worker:

  On receiving asset processing job:

  1. Download original from S3
  2. Extract metadata (EXIF, dimensions, color profile)
  3. Generate variants based on asset type:

  Image Variants:
  +--------------------+----------+--------+---------+
  | Variant            | Width    | Format | Quality |
  +--------------------+----------+--------+---------+
  | thumbnail          | 150px    | webp   | 80      |
  | small              | 400px    | webp   | 80      |
  | medium             | 800px    | webp   | 85      |
  | large              | 1200px   | webp   | 85      |
  | xlarge             | 2000px   | webp   | 90      |
  | original_webp      | original | webp   | 90      |
  | original_avif      | original | avif   | 80      |
  +--------------------+----------+--------+---------+

  4. Upload variants to S3 with predictable key pattern:
     s3://assets/{space_id}/{asset_id}/original.{ext}
     s3://assets/{space_id}/{asset_id}/thumb_150.webp
     s3://assets/{space_id}/{asset_id}/w800.webp
     s3://assets/{space_id}/{asset_id}/w1200.webp

  5. Update asset record:
     UPDATE assets SET
       processing_status = 'ready',
       width = $1,
       height = $2,
       file_metadata = $3,
       variants = $4
     WHERE id = $5;

  variants JSONB:
  {
    "thumbnail": {
      "url": "https://cdn.cms.com/assets/.../thumb_150.webp",
      "width": 150,
      "height": 100,
      "size": 8420,
      "format": "webp"
    },
    "medium": {
      "url": "https://cdn.cms.com/assets/.../w800.webp",
      "width": 800,
      "height": 533,
      "size": 45200,
      "format": "webp"
    }
    // ... more variants
  }
```

### On-the-Fly Image Transformation

```
For dynamic transformations not covered by pre-generated variants:

URL-based transformation (similar to Contentful Images API):

  https://cdn.cms.com/assets/{assetId}/file?w=600&h=400&fit=crop&format=webp&q=85

Processing:
  1. CDN receives request
  2. CDN checks cache for this exact transformation
  3. Cache MISS: forward to image transformation service (imgproxy / Cloudinary)
  4. Transformation service:
     a. Fetch original from S3
     b. Apply transformations using libvips (via imgproxy) or Sharp
     c. Return transformed image
  5. CDN caches transformed image (TTL = 30 days)

Supported Transformations:
+------------------+------------------------------------------+
| Parameter        | Description                              |
+------------------+------------------------------------------+
| w (width)        | Target width in pixels                   |
| h (height)       | Target height in pixels                  |
| fit              | fill, contain, cover, crop, pad, scale   |
| format           | webp, avif, jpg, png, auto               |
| q (quality)      | 1-100 (default 85)                       |
| focus            | face, center, top, bottom, left, right   |
| blur             | Gaussian blur radius (0-100)             |
| sharpen          | Unsharp mask amount                      |
| bg               | Background color for pad mode            |
+------------------+------------------------------------------+

format=auto: Content negotiation based on Accept header
  If browser supports AVIF -> serve AVIF
  Else if browser supports WebP -> serve WebP
  Else -> serve JPEG

Security:
  - URL signing to prevent abuse: ?w=600&h=400&sig=hmac_sha256(secret, params)
  - Rate limit: max 100 unique transformations per asset per hour
  - Max dimensions: 4096x4096 to prevent resource exhaustion
```

### Video Transcoding

```
Video Processing Pipeline:

  1. Upload video to S3 (via presigned URL, supports multipart)
  2. Enqueue transcoding job to dedicated video queue

  Transcoding Worker (using FFmpeg or AWS MediaConvert):

  Input: original.mp4 (H.264, 1080p, 50MB)

  Output variants:
  +--------------------+----------+---------+----------+---------+
  | Variant            | Resolution| Codec  | Bitrate  | Format  |
  +--------------------+----------+---------+----------+---------+
  | adaptive_hls       | multi    | H.264   | adaptive | HLS     |
  |   - 1080p          | 1920x1080| H.264   | 5 Mbps   | .ts     |
  |   - 720p           | 1280x720 | H.264   | 2.5 Mbps | .ts     |
  |   - 480p           | 854x480  | H.264   | 1 Mbps   | .ts     |
  |   - 360p           | 640x360  | H.264   | 600 Kbps | .ts     |
  | mp4_720p           | 1280x720 | H.264   | 2.5 Mbps | .mp4    |
  | thumbnail          | 400x225  | -       | -        | .webp   |
  | poster             | 1280x720 | -       | -        | .webp   |
  +--------------------+----------+---------+----------+---------+

  3. Generate HLS manifest (.m3u8) for adaptive bitrate streaming
  4. Extract poster frame and thumbnail at multiple timestamps
  5. Upload all variants to S3
  6. Update asset record with variant URLs and metadata
  7. Trigger CDN warmup for frequently accessed variants

  Processing time estimates:
    1080p 60s video: ~2-5 minutes (GPU-accelerated)
    1080p 10min video: ~10-20 minutes
    4K 30min video: ~45-90 minutes
```

---

## Deep Dive: Content Delivery

### Headless API Architecture

```
The CMS exposes two separate APIs with different characteristics:

+---------------------------+---------------------------+
| Content Management API    | Content Delivery API      |
+---------------------------+---------------------------+
| Read-write                | Read-only                 |
| Authenticated (JWT)       | API key or public         |
| Drafts + published        | Published content only    |
| No caching                | Aggressively cached       |
| 99.9% availability        | 99.99% availability       |
| < 500ms P99              | < 50ms P99 (CDN hit)     |
| 1K writes/s              | 100K reads/s             |
| Runs on: 5-10 instances  | Runs on: 20-50 instances |
+---------------------------+---------------------------+

Delivery API is deployed as a separate service with its own:
  - Database read replicas (no writes)
  - Redis cache cluster
  - Auto-scaling group (scale on QPS)
  - CDN configuration
```

### Static Site Generation Integration

```
SSG Integration Pattern (Next.js / Gatsby / Hugo):

Build-time fetching:
  1. SSG build triggers: fetch all published entries from Delivery API
  2. For each page, resolve content + references
  3. Generate static HTML files
  4. Deploy to CDN (Vercel, Netlify, CloudFront)

Webhook-triggered rebuild:
  CMS publishes entry
    -> Webhook fires: POST https://api.vercel.com/v1/deployments
       { "trigger": "cms_publish", "entry_id": "..." }
    -> SSG rebuilds only affected pages (ISR)
    -> New static files deployed

Next.js ISR (Incremental Static Regeneration):

  // pages/blog/[slug].tsx
  export async function getStaticProps({ params }) {
    const entry = await cmsClient.getEntry({
      content_type: 'blog_post',
      'fields.slug': params.slug,
      locale: 'en'
    })
    return {
      props: { post: entry },
      revalidate: 60  // regenerate every 60 seconds
    }
  }

On-Demand Revalidation (triggered by webhook):

  // pages/api/revalidate.ts
  export default async function handler(req, res) {
    const { entry_id, content_type, slug } = req.body

    // Verify webhook signature
    if (!verifyWebhookSignature(req)) {
      return res.status(401).json({ error: 'Invalid signature' })
    }

    // Revalidate the specific page
    await res.revalidate(`/blog/${slug}`)
    return res.json({ revalidated: true })
  }

Content Delivery Flow for SSG:

  [CMS Publish] -> [Webhook] -> [SSG Build/Revalidate] -> [CDN Deploy]
                                        |
                                        v
                               [Static HTML on CDN]
                                        |
                                        v
                               [User sees updated page]

  Total latency from publish to user-visible:
    Webhook delivery:        ~5 seconds
    ISR revalidation:        ~10-30 seconds
    CDN propagation:         ~5-30 seconds
    Total:                   ~20-65 seconds
```

### Edge Caching Strategy

```
Cache Hierarchy:

  Layer 1: CDN Edge Cache (Fastly / CloudFront)
    - Cache key: hash(path + query_params + locale + Accept header)
    - TTL: controlled by s-maxage header
    - Invalidation: surrogate key purge on publish/unpublish

  Layer 2: Application Cache (Redis)
    - Cache key: hash(query + filters + locale + version_tag)
    - TTL: 5 minutes
    - Invalidation: explicit on write

  Layer 3: Database Read Replica
    - Replication lag: < 100ms
    - Serves all cache-miss queries

Surrogate Key Strategy (for targeted CDN purge):

  Every delivery API response includes Surrogate-Key header:

  GET /v1/delivery/entries?content_type=blog_post

  Response headers:
    Surrogate-Key: space_abc type_blog_post entry_001 entry_002 entry_003
    Cache-Control: public, max-age=60, s-maxage=3600

  When entry_001 is published/unpublished:
    Purge all CDN objects with surrogate key "entry_001"
    This invalidates:
      - The entry detail page
      - Any collection pages that included this entry
      - Any page that referenced this entry

  CDN purge is fast (Fastly: < 150ms globally)

Cache-Control Headers:
+------------------------+-----------------------------------------+
| Endpoint               | Cache-Control                           |
+------------------------+-----------------------------------------+
| Collection (list)      | public, max-age=60, s-maxage=3600       |
| Single entry           | public, max-age=60, s-maxage=86400      |
| Asset file             | public, max-age=31536000, immutable     |
| Preview API            | private, no-cache, no-store             |
| GraphQL                | public, max-age=60, s-maxage=3600       |
+------------------------+-----------------------------------------+

GraphQL Caching Challenge:
  POST requests are not cached by CDN by default.
  Solutions:
  1. Support GET requests for GraphQL (query in URL param)
     GET /v1/graphql?query={blogPost(id:"123"){title}}&variables={}
  2. Automatic Persisted Queries (APQ):
     Client sends hash of query; server looks up full query from cache.
     GET /v1/graphql?extensions={"persistedQuery":{"sha256Hash":"abc..."}}
  3. CDN-level query normalization and caching
```

---

## Deep Dive: Search & Filtering

### Elasticsearch Integration

```
Index Architecture:

  One Elasticsearch index per space per content type:
    cms_space_abc_blog_post
    cms_space_abc_author
    cms_space_abc_tag

  Mapping generated dynamically from content type definition:

  PUT /cms_space_abc_blog_post
  {
    "mappings": {
      "properties": {
        "entry_id":       { "type": "keyword" },
        "content_type":   { "type": "keyword" },
        "status":         { "type": "keyword" },
        "fields": {
          "properties": {
            "title": {
              "properties": {
                "en": { "type": "text", "analyzer": "english",
                         "fields": { "keyword": { "type": "keyword" } } },
                "zh": { "type": "text", "analyzer": "icu_analyzer" }
              }
            },
            "slug": {
              "properties": {
                "en": { "type": "keyword" },
                "zh": { "type": "keyword" }
              }
            },
            "body": {
              "properties": {
                "en": { "type": "text", "analyzer": "english" },
                "zh": { "type": "text", "analyzer": "icu_analyzer" }
              }
            },
            "published_date": { "type": "date" },
            "author":         { "type": "keyword" },
            "tags":           { "type": "keyword" }
          }
        },
        "sys": {
          "properties": {
            "created_at":   { "type": "date" },
            "updated_at":   { "type": "date" },
            "published_at": { "type": "date" },
            "created_by":   { "type": "keyword" }
          }
        }
      }
    }
  }

Sync Strategy:
  1. On entry create/update/publish/delete:
     Enqueue index update to message queue
  2. Index worker processes updates:
     - Upsert document in Elasticsearch
     - Delete document on entry unpublish/delete
  3. Periodic full re-index job (weekly):
     - Ensures consistency between DB and search index
     - Handles any missed events
  4. Replication lag: typically < 2 seconds
```

### Search API

```
Full-Text Search:

  GET /v1/delivery/entries/search?q=microservices&content_type=blog_post&locale=en

  Elasticsearch query:
  {
    "query": {
      "bool": {
        "must": [
          {
            "multi_match": {
              "query": "microservices",
              "fields": [
                "fields.title.en^3",
                "fields.body.en",
                "fields.tags^2"
              ],
              "type": "best_fields",
              "fuzziness": "AUTO"
            }
          }
        ],
        "filter": [
          { "term": { "content_type": "blog_post" } },
          { "term": { "status": "published" } }
        ]
      }
    },
    "highlight": {
      "fields": {
        "fields.title.en": {},
        "fields.body.en": { "fragment_size": 200 }
      }
    },
    "size": 10,
    "from": 0
  }

Faceted Filtering:

  GET /v1/delivery/entries/search?
    q=architecture&
    content_type=blog_post&
    facets=tags,author,published_date&
    filter[tags]=entry_tag_backend&
    locale=en

  Response:
  {
    "items": [ ... ],
    "total": 42,
    "facets": {
      "tags": [
        { "value": "entry_tag_backend", "count": 42 },
        { "value": "entry_tag_arch", "count": 28 },
        { "value": "entry_tag_cloud", "count": 15 }
      ],
      "author": [
        { "value": "entry_author_042", "display": "Jane Smith", "count": 18 },
        { "value": "entry_author_007", "display": "John Doe", "count": 12 }
      ],
      "published_date": [
        { "range": "2026-03", "count": 8 },
        { "range": "2026-02", "count": 15 },
        { "range": "2026-01", "count": 19 }
      ]
    }
  }

Reference Traversal Search:

  "Find all blog posts by author 'Jane Smith' tagged with 'backend'"

  This requires joining across content types. Two approaches:

  Approach 1: Denormalize at index time
    When indexing a blog post, resolve references and index denormalized data:
    { "author_name": "Jane Smith", "tag_names": ["Backend", "Architecture"] }
    Pros: Fast search, single index query
    Cons: Must re-index referencing entries when referenced entry changes

  Approach 2: Two-phase search
    Phase 1: Find author entry by name -> get author entry_id
    Phase 2: Search blog posts with filter[author]=author_entry_id
    Pros: Always consistent, no reindex cascade
    Cons: Extra round trip, higher latency

  Decision: Denormalize for display fields (name, title). Use entry IDs for
  filtering. Re-index cascade on referenced entry updates (bounded: only
  entries that reference the changed entry).
```

---

## Deep Dive: Localization (i18n)

### Multi-Locale Content Architecture

```
Localization Strategy: Per-Field Localization

Each field in a content type can be independently marked as "localized" or not.

Content Type: "Product Page"
  Fields:
    name:           localized = true    (different per locale)
    slug:           localized = true    (URL slug per language)
    description:    localized = true
    price:          localized = false   (same in all locales)
    sku:            localized = false
    image:          localized = false   (same image everywhere)
    size_chart:     localized = true    (different per region)

Entry fields storage:
{
  "name": {
    "en": "Running Shoes",
    "zh": "跑步鞋",
    "fr": "Chaussures de Course",
    "ja": "ランニングシューズ"
  },
  "slug": {
    "en": "running-shoes",
    "zh": "pao-bu-xie",
    "fr": "chaussures-de-course",
    "ja": "running-shoes-ja"
  },
  "description": {
    "en": "Premium running shoes...",
    "zh": "高端跑步鞋...",
    "fr": "Chaussures de course premium..."
    // ja: not translated yet
  },
  "price": 129.99,           // not localized, single value
  "sku": "RS-001",           // not localized
  "image": "asset_shoe_001"  // not localized
}
```

### Locale Fallback Chain

```
Fallback Configuration per Space:

space_locales table:
  en      (default, no fallback)
  en-US   (fallback: en)
  en-GB   (fallback: en)
  zh-CN   (fallback: zh)
  zh-TW   (fallback: zh)
  zh      (fallback: en)
  fr-FR   (fallback: fr)
  fr      (fallback: en)
  ja      (fallback: en)

Fallback Chain Examples:
  zh-CN -> zh -> en
  fr-FR -> fr -> en
  en-GB -> en
  ja -> en

Resolution Algorithm:

  function resolveLocalizedField(entry, fieldName, requestedLocale, fieldDef):
    if not fieldDef.localized:
      return entry.fields[fieldName]    // non-localized: return as-is

    localeValues = entry.fields[fieldName]

    // Walk the fallback chain
    locale = requestedLocale
    while locale is not null:
      if localeValues[locale] is defined and not empty:
        return localeValues[locale]
      locale = getFallbackLocale(locale)

    // No translation found in any fallback
    return null  // or return default locale value with a "missing" flag

  Example:
    Request locale: ja
    Field "description" has: { "en": "Premium...", "zh": "高端..." }
    Resolution: ja -> (no "ja" value) -> en -> "Premium..."

API Response with Locale Metadata:

  GET /v1/delivery/entries/entry_abc?locale=ja

  Response:
  {
    "fields": {
      "name": "ランニングシューズ",           // resolved: ja (direct)
      "description": "Premium running shoes...",  // resolved: en (fallback)
      "price": 129.99                              // non-localized
    },
    "sys": {
      "locale": "ja",
      "resolved_locales": {
        "name": "ja",
        "description": "en",    // indicates fallback was used
        "price": null            // non-localized field
      }
    }
  }
```

### Translation Workflow

```
Translation Status Tracking:

  For each entry, track translation completeness per locale:

  GET /v1/entries/{entryId}/localization-status

  Response:
  {
    "entry_id": "entry_abc123",
    "content_type": "blog_post",
    "locales": {
      "en": {
        "status": "complete",
        "translated_fields": 8,
        "total_localizable_fields": 8,
        "completion": 100
      },
      "zh": {
        "status": "partial",
        "translated_fields": 5,
        "total_localizable_fields": 8,
        "missing_fields": ["body", "seo_metadata", "excerpt"],
        "completion": 62.5
      },
      "ja": {
        "status": "not_started",
        "translated_fields": 0,
        "total_localizable_fields": 8,
        "completion": 0
      }
    }
  }

Translation Workflow:

  [English Entry Complete] -> [Submit for Translation]
          |
          v
  +-------+--------+--------+
  |        |        |        |
  v        v        v        v
  [zh]    [fr]    [ja]    [de]     (parallel translation tasks)
  |        |        |        |
  v        v        v        v
  [Translation Review per locale]
  |        |        |        |
  v        v        v        v
  [Approved] -> [Publish All Locales]

  Considerations:
  - Allow publishing per locale (en published, zh still in draft)
  - Lock source (en) fields while translations are in progress
  - Show diff when source content changes after translation started
  - Integration with translation management systems (Phrase, Crowdin)
    via webhook or direct API integration
```

---

## Scaling Strategy

### Read-Heavy Optimization

```
CMS workloads are extremely read-heavy:
  Write:Read ratio = 1:100 to 1:1000

Optimization Stack:

Layer 1: CDN (90-95% of delivery traffic)
  - 100K req/s at edge, < 10ms latency
  - Only 5-10K req/s reach origin
  - Cache hit rate target: > 90%

Layer 2: Application Response Cache (Redis)
  - Cache full API responses for common queries
  - Key: hash(content_type + filters + locale + page + include_depth)
  - TTL: 5 minutes (or until invalidated by write)
  - Hit rate: 60-70% of origin traffic

Layer 3: Database Read Replicas
  - 3-5 read replicas per region
  - All delivery API queries go to replicas
  - Replication lag < 100ms (acceptable for eventual consistency)

Layer 4: Connection Pooling
  - PgBouncer in front of PostgreSQL
  - 5000 application connections -> 100 database connections
  - Transaction-level pooling

Effective load on primary database:
  100K req/s (CDN) -> 5K-10K req/s (origin) -> 1.5K-4K req/s (Redis miss)
  -> Split across 5 read replicas = 300-800 req/s per replica
  Primary only handles writes: ~1K TPS
```

### Write Scaling

```
Write path is simpler but still needs attention:

1. Entry Writes (1K TPS)
   - Single primary PostgreSQL handles 1K TPS easily
   - Bottleneck: JSONB validation and index updates
   - Optimization: validate in application, use partial indexes

2. Async Processing (decouple from write path)
   Write Path (synchronous):
     Validate -> Write to DB -> Return response
     Target: < 500ms

   Post-Write (asynchronous via message queue):
     -> Invalidate CDN cache
     -> Invalidate Redis cache
     -> Update Elasticsearch index
     -> Deliver webhooks
     -> Generate asset variants

   Message Queue: Kafka or SQS
     Topics:
       cms.entries.created      (partition by space_id)
       cms.entries.updated      (partition by space_id)
       cms.entries.published    (partition by space_id)
       cms.entries.deleted      (partition by space_id)
       cms.assets.uploaded      (partition by space_id)
       cms.assets.processed     (partition by space_id)
       cms.webhooks.deliver     (partition by webhook_id)

3. Version Table Growth
   2B version records (10TB) is significant.
   Partition by created_at (monthly) for efficient cleanup.
   Archive versions > 1 year to cold storage.

4. Multi-Region Writes
   For global SaaS:
   - Each space is "homed" to a region
   - Writes go to that region's primary
   - Cross-region reads via read replicas
   - No cross-region write conflicts (space-level isolation)
```

### Database Partitioning

```
Partitioning Strategy:

1. Entries Table: Partition by space_id (hash)
   - Even distribution across partitions
   - Queries always include space_id (tenant isolation)
   - 16-64 partitions depending on total entries

   CREATE TABLE entries (
     ...
   ) PARTITION BY HASH (space_id);

   CREATE TABLE entries_p0 PARTITION OF entries
     FOR VALUES WITH (modulus 16, remainder 0);
   -- ... 16 partitions

2. Entry Versions: Partition by created_at (range, monthly)
   - Efficient cleanup: DROP PARTITION for old months
   - Queries always include entry_id (indexed within partition)

3. Audit Logs: Partition by created_at (range, monthly)
   - Write-heavy, append-only
   - Old partitions moved to cold storage
   - Retention: 2 years online, 7 years archived

4. Webhook Deliveries: Partition by created_at (range, weekly)
   - High volume, short retention (30 days)
   - Drop old partitions weekly

5. Assets: No partitioning needed (50M rows is manageable)
   - Indexed by space_id, content_type, tags
```

---

## Deployment Architecture

```
Multi-Region Deployment:

Region: US-East-1 (Primary)
+------------------------------------------------------------------+
|                                                                    |
|  +------------------+    +------------------+                      |
|  | CDN Edge PoPs    |    | CDN Edge PoPs    |  (200+ global PoPs) |
|  +--------+---------+    +--------+---------+                      |
|           |                       |                                |
|           v                       v                                |
|  +--------+-----------------------+--------+                       |
|  |          Load Balancer (ALB)            |                       |
|  +----+----------+----------+----+---------+                       |
|       |          |          |    |                                  |
|       v          v          v    v                                  |
|  +----+---+ +----+---+ +---+----+--+ +----+---+                   |
|  |Delivery| |Delivery| |Management| |Management                   |
|  |API x20 | |API x20 | |API x5   | |API x5  |                    |
|  +--------+ +--------+ +----------+ +---------+                   |
|                                                                    |
|  +------------------+    +------------------+                      |
|  | Redis Cluster    |    | Elasticsearch    |                      |
|  | (6 nodes, 3     |    | Cluster          |                      |
|  |  primary +       |    | (3 data nodes +  |                      |
|  |  3 replica)      |    |  2 coordinator)  |                      |
|  +------------------+    +------------------+                      |
|                                                                    |
|  +------------------+    +------------------+                      |
|  | PostgreSQL       |    | PostgreSQL       |                      |
|  | Primary          |    | Read Replicas    |                      |
|  | (db.r6g.4xlarge) |    | x5               |                      |
|  +------------------+    +------------------+                      |
|                                                                    |
|  +------------------+    +------------------+                      |
|  | Kafka Cluster    |    | Worker Nodes     |                      |
|  | (3 brokers)      |    | - Webhook x5     |                      |
|  |                  |    | - Search Index x3|                      |
|  |                  |    | - Asset Proc x10 |                      |
|  |                  |    | - Scheduler x2   |                      |
|  +------------------+    +------------------+                      |
|                                                                    |
|  +------------------+                                              |
|  | S3 Bucket        |  (cross-region replication to EU, AP)       |
|  | - Media assets   |                                              |
|  | - Version archive|                                              |
|  +------------------+                                              |
+------------------------------------------------------------------+

Region: EU-West-1 (Read Replica Region)
+------------------------------------------------------------------+
|  +------------------+    +------------------+                      |
|  | CDN Edge PoPs    |    | Load Balancer    |                      |
|  +--------+---------+    +--------+---------+                      |
|           |                       |                                |
|           v                       v                                |
|  +--------+---------+    +-------+---------+                       |
|  | Delivery API x10 |    | Read Replica x3 |                      |
|  +------------------+    +-----------------+                       |
|  +------------------+    +------------------+                      |
|  | Redis Replica    |    | ES Replica       |                      |
|  +------------------+    +------------------+                      |
|  +------------------+                                              |
|  | S3 Replica       |  (replicated from US-East-1)               |
|  +------------------+                                              |
+------------------------------------------------------------------+

Management API writes are proxied to US-East-1 primary for
EU-based users. Added ~80ms latency for writes (acceptable).
Reads are served locally from EU replicas.
```

### Infrastructure Sizing

```
+---------------------------+-------------------+-------------------+
| Component                 | Spec              | Monthly Cost (est)|
+---------------------------+-------------------+-------------------+
| Delivery API (20 pods)    | 2 vCPU, 4GB RAM   | $2,000            |
| Management API (5 pods)   | 2 vCPU, 4GB RAM   | $500              |
| PostgreSQL Primary        | db.r6g.4xlarge     | $3,000            |
| PostgreSQL Replicas (5)   | db.r6g.2xlarge     | $5,000            |
| Redis Cluster (6 nodes)   | cache.r6g.xlarge   | $2,400            |
| Elasticsearch (5 nodes)   | r6g.2xlarge        | $3,500            |
| Kafka (3 brokers)         | kafka.m5.2xlarge   | $2,100            |
| Worker Nodes (20 pods)    | 2 vCPU, 4GB RAM   | $2,000            |
| S3 Storage (250TB)        | Standard + IA      | $5,500            |
| CDN (CloudFront)          | 500TB transfer     | $15,000           |
| Load Balancers (2)        | ALB                | $200              |
+---------------------------+-------------------+-------------------+
| Total (US-East primary)   |                   | ~$41,200/month    |
| EU-West replica region    |                   | ~$12,000/month    |
+---------------------------+-------------------+-------------------+
| Grand Total               |                   | ~$53,200/month    |
+---------------------------+-------------------+-------------------+
```

---

## Common Interview Follow-ups

**Q: How do you handle content type schema migrations without downtime?**

Schema changes must be backward-compatible during rollout. Use a two-phase approach: (1) Additive changes (new optional fields, relaxed validations) apply immediately with no migration needed -- old entries are valid under the new schema; (2) Breaking changes (new required fields, type changes) use a migration pipeline: first deploy the new schema as "draft" (not enforced on writes), run a background job to backfill/transform all existing entries, validate 100% compliance, then activate the new schema. During migration, the delivery API continues serving the old published snapshots. If a field is removed, mark it as "omitted" first (excluded from API responses but still stored), wait 30 days for consumers to update, then physically remove. Version the content type schema itself (content_types.version column) so the API can serve schema-aware responses.

**Q: How would you implement real-time collaborative editing of CMS entries?**

For basic conflict prevention, use optimistic locking: each entry update includes an expected_version field; the server rejects writes where the version has changed (HTTP 409 Conflict). The client then re-fetches and merges. For true real-time collaboration (like Notion), each entry editing session establishes a WebSocket connection. Use Operational Transform or CRDT (Yjs) per field rather than per document, since CMS entries have structured fields. Each localized field value can be an independent collaboration unit. The collaboration server tracks presence (who is editing which field) and broadcasts changes. This is significantly more complex -- most CMS implementations use the simpler lock-based approach where only one user can edit an entry at a time, with a lock that expires after 15 minutes of inactivity.

**Q: How do you handle reference integrity when deleting a published entry that other entries link to?**

Implement a reference graph check before deletion. Query the entry_references table: SELECT COUNT(\*) FROM entry_references WHERE target_entry_id = $1. If references exist, return HTTP 409 with a list of referencing entries. Offer the user three options: (1) Cancel deletion; (2) Remove all references first (batch update referencing entries to null out the field); (3) Force delete with cascade (admin only, removes references). For the delivery API, handle dangling references gracefully -- if a referenced entry is not found, return null for that reference field rather than failing the entire response. Run a weekly background job to detect orphaned references and alert content editors.

**Q: How would you design the preview system for unpublished content?**

The preview service serves draft content through a separate API endpoint (/v1/preview/) that requires a short-lived preview token. When an editor clicks "Preview," the management API generates a signed JWT token (expiry: 1 hour) containing the entry_id and space_id. This token is embedded in a preview URL: https://preview.mysite.com/blog/my-post?preview_token=xyz. The preview service fetches draft fields (not published_fields) from the entry and returns them. For SSG-based sites, the preview URL points to the SSG framework's preview mode (Next.js draft mode, Gatsby preview). The preview service must never be cached by CDN -- all responses include Cache-Control: private, no-store. For multi-locale preview, include locale in the preview token to allow previewing specific translations.

**Q: EAV vs JSON columns vs document store -- when would you choose each?**

EAV (Entity-Attribute-Value) is appropriate when you need SQL-native querying across arbitrary fields and your field count per entity is very high (1000+), but it creates terrible join performance and should be avoided for most CMS use cases. JSON/JSONB columns (our choice) work well when content structure varies per type, you need flexible schemas with reasonable query performance, and your database (PostgreSQL) has mature JSON support with GIN indexes. Choose a document store (MongoDB) when your content is deeply nested, you never need cross-document transactions, and read patterns are primarily by ID or simple filters. The hybrid approach (relational metadata + JSONB content) gives the best of both worlds: relational integrity for system data (users, types, references) and schema flexibility for user-defined content fields.

**Q: How do you ensure webhook delivery reliability?**

Use at-least-once delivery with exponential backoff. When a content event occurs, write the webhook delivery record to the webhook_deliveries table and enqueue to Kafka. The webhook worker: (1) Reads the delivery record; (2) Signs the payload with HMAC-SHA256 using the webhook's secret; (3) POSTs to the endpoint with a 10-second timeout; (4) On success (2xx), marks as delivered; (5) On failure, schedules retry with exponential backoff (1min, 5min, 30min, 2h, 12h) up to 5 attempts; (6) After all retries exhausted, marks as failed and notifies the space admin. Include an idempotency key (webhook_delivery_id) in the payload so consumers can deduplicate. Provide a webhook delivery log in the admin UI showing status, response codes, and retry history. Allow manual retry of failed deliveries. Rate limit webhook delivery to prevent overwhelming consumer endpoints (max 50 concurrent deliveries per endpoint).

**Q: How would you design the system to support 50+ locales efficiently?**

The per-field localization model scales well because non-localized fields are stored once regardless of locale count. For localized fields with 50 locales, the JSONB payload grows linearly -- a 200-character title field across 50 locales is only ~10KB additional. Optimization strategies: (1) Sparse storage: only store locale values that have been explicitly set (not all 50 for every field); (2) Delivery API returns only the requested locale (after fallback resolution), not all 50; (3) Elasticsearch: index only active locales with content (skip empty ones); (4) CDN cache: cache per locale (locale is part of cache key), so each locale's cache warms independently; (5) Bulk translation import: support CSV/XLIFF import for batch translation updates rather than per-field API calls. For the management UI, show a locale completion dashboard so editors can prioritize translation efforts.

**Q: How do you implement content delivery for a global audience with low latency?**

Multi-layer caching is the key. Layer 1: CDN with 200+ edge PoPs serves 90%+ of delivery traffic at < 10ms. Layer 2: Regional application caches (Redis) handle CDN misses at < 5ms. Layer 3: Regional read replicas serve database queries at < 50ms. For content that changes rarely (marketing pages, product descriptions), set long CDN TTLs (24h+) and use surrogate key purging for instant invalidation on publish. For frequently updated content (news, pricing), use shorter TTLs (60s) with stale-while-revalidate to serve slightly stale content while refreshing in the background. Deploy delivery API instances in 3+ regions (US, EU, APAC). Use anycast DNS or latency-based routing to direct users to the nearest region. For asset delivery, S3 cross-region replication ensures media files are served from the nearest region's CDN origin.

**Q: How would you add AI-powered features to the CMS?**

Several AI integration points: (1) Content generation: integrate LLM APIs for drafting content, generating SEO metadata, writing alt text for images -- expose as "AI Assist" buttons in the editor UI; (2) Auto-tagging: run image classification on uploaded assets to suggest tags; (3) Translation: use MT APIs (DeepL, Google Translate) as a starting point for human translators; (4) Content quality: score readability (Flesch-Kincaid), check grammar, detect duplicate content across entries; (5) Smart search: use embeddings (OpenAI, Cohere) for semantic search in addition to keyword search -- store embeddings in a vector index (pgvector or Pinecone) alongside Elasticsearch; (6) Personalization: use content embeddings to recommend related entries. All AI features should be asynchronous (queue-based) to avoid blocking the content workflow, and results should be suggestions that editors can accept or modify -- never auto-publish AI-generated content.

---

## Summary

### Key Architecture Decisions

| Decision          | Choice                                                  | Rationale                                                                           |
| ----------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Content storage   | JSONB columns in PostgreSQL                             | Flexible schema per content type without EAV complexity; GIN indexes for queries    |
| Schema definition | Runtime-defined content types                           | Business users can create and modify content models without code deploys            |
| API style         | REST (management) + REST/GraphQL (delivery)             | REST for CRUD simplicity; GraphQL for flexible content fetching by frontend teams   |
| Versioning        | Append-only version table with full snapshots           | Simple to implement; efficient rollback; delta compression for storage optimization |
| Publishing        | Separate draft/published fields on entry                | Live content unaffected by draft edits; atomic publish operation                    |
| Caching           | CDN + Redis + Read Replicas (3 layers)                  | 90%+ CDN hit rate; Redis catches common queries; replicas handle the rest           |
| CDN invalidation  | Surrogate key purging                                   | Targeted invalidation without TTL waiting; sub-second global purge                  |
| Search            | Elasticsearch with async indexing                       | Full-text search with facets; decoupled from write path for performance             |
| Media processing  | Async pipeline with pre-generated + on-the-fly variants | Pre-generate common sizes; on-the-fly for long tail; CDN caches all                 |
| Localization      | Per-field localization with fallback chains             | Granular control; only localize what needs it; fallback prevents empty content      |
| Webhooks          | At-least-once delivery with exponential backoff         | Reliable notification; consumers handle idempotency                                 |
| Multi-tenancy     | Shared database with space_id partitioning              | Cost efficient; row-level isolation; partition by space for performance             |
| Workflow          | Configurable state machine per content type             | Flexible approval pipelines; different workflows for different content              |
| Deployment        | Multi-region with single write primary                  | Simplifies consistency; delivery API reads from local replicas                      |

### Trade-offs

| Trade-off                                 | Our Choice                    | Alternative                            | When to Reconsider                                                       |
| ----------------------------------------- | ----------------------------- | -------------------------------------- | ------------------------------------------------------------------------ |
| JSONB vs normalized tables                | JSONB for content fields      | Normalized EAV                         | If complex SQL reporting on individual fields is critical                |
| Separate delivery API vs unified          | Separate (read-only)          | Single API                             | If operational complexity budget is limited; small-scale CMS             |
| Pre-generated vs on-the-fly images        | Both (hybrid)                 | On-the-fly only                        | If storage cost is a bigger concern than compute cost                    |
| Strong vs eventual consistency (delivery) | Eventual (via CDN + replicas) | Strong consistency                     | If content accuracy is life-safety critical (medical, legal)             |
| Per-field vs per-entry localization       | Per-field                     | Per-entry (duplicate entry per locale) | If most fields are localized; per-entry simplifies the model             |
| GraphQL vs REST-only delivery             | Both supported                | REST-only                              | If team lacks GraphQL expertise; REST-only is simpler to cache           |
| Single-region vs multi-region writes      | Single write region           | Multi-region with conflict resolution  | If write latency from non-primary regions becomes unacceptable (> 300ms) |
