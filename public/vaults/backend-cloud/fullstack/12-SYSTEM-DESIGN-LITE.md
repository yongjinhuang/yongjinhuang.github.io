# System Design Lite

## Overview

Full-stack interviews increasingly include system design questions, but at a different scope than dedicated system design interviews. You will not be asked to design YouTube or Twitter from scratch. Instead, you will be asked to design features or systems at the scale of a typical product team: a blog platform, a task management app, a real-time notification feature. The expectation is that you can think beyond code -- reasoning about data models, APIs, architecture trade-offs, and scaling strategies while keeping the design practical and implementable.

This guide covers how to structure your answer, three complete design walkthroughs (blog platform, task management app, real-time chat), the common components you should reach for, and how to discuss trade-offs.

---

## Core Concepts

### 1. How to Structure Your Answer

Use a consistent framework so the interviewer can follow your thinking. Spend about 5 minutes on each step in a 30-minute design question.

**Step 1: Clarify Requirements (3-5 minutes)**

Ask questions to narrow the scope. Interviewers deliberately leave things vague to see if you can clarify.

- **Functional requirements:** What can users do? (CRUD, search, real-time updates)
- **Non-functional requirements:** How many users? How fast must it be? What is the availability target?
- **Constraints:** Are we building for mobile, web, or both? Do we need offline support?
- **Out of scope:** What are we explicitly NOT building?

**Step 2: Data Model (5 minutes)**

Define the core entities and their relationships. Start with the database schema.

- What are the main tables/collections?
- What are the relationships (one-to-one, one-to-many, many-to-many)?
- What indexes do we need for the query patterns?

**Step 3: API Design (5 minutes)**

Define the REST (or GraphQL) API endpoints.

- What are the endpoints? (CRUD + any special operations)
- What are the request/response shapes?
- How is authentication handled?
- What about pagination, filtering, sorting?

**Step 4: Architecture (5-10 minutes)**

Draw the high-level architecture.

- Client (browser/mobile) -> API gateway / load balancer -> application servers -> database
- What additional components do we need? (cache, queue, CDN, search index)
- How do components communicate?

**Step 5: Scaling and Trade-offs (5-10 minutes)**

Discuss what happens as the system grows.

- What is the bottleneck first? (Usually the database)
- How do we scale reads? (Caching, read replicas, CDN)
- How do we scale writes? (Sharding, write-behind, queues)
- What are the trade-offs of each decision?

### 2. Common Components to Reach For

These are the building blocks of most web architectures. Know when and why to use each.

| Component                        | Purpose                               | When to Use                                      |
| -------------------------------- | ------------------------------------- | ------------------------------------------------ |
| **CDN**                          | Cache static assets close to users    | Images, JS/CSS bundles, static pages             |
| **Load Balancer**                | Distribute traffic across servers     | Multiple application instances                   |
| **Application Cache (Redis)**    | Cache frequently-read data            | Session storage, hot data, rate limiting         |
| **Message Queue (RabbitMQ/SQS)** | Decouple producers from consumers     | Email sending, background jobs, event processing |
| **Search Index (Elasticsearch)** | Full-text search, faceted search      | Product search, log search, content search       |
| **Object Storage (S3)**          | Store files and media                 | User uploads, backups, static assets             |
| **Database Read Replicas**       | Scale read queries                    | Read-heavy workloads                             |
| **Database Sharding**            | Scale write queries and data volume   | Data too large for one database                  |
| **WebSocket Server**             | Real-time bidirectional communication | Chat, live updates, notifications                |
| **Task Queue (Celery/Bull)**     | Background job processing             | Report generation, data processing               |

### 3. Trade-off Discussions

Interviewers want to see that you can reason about trade-offs, not just pick the "right" answer.

**Common trade-offs in system design:**

| Decision                    | Option A                               | Option B                                                  |
| --------------------------- | -------------------------------------- | --------------------------------------------------------- |
| SQL vs NoSQL                | Strong consistency, rich queries, ACID | Flexible schema, horizontal scaling, eventual consistency |
| Cache                       | Fast reads, less DB load               | Stale data, cache invalidation complexity                 |
| Sync vs Async               | Simple, immediate feedback             | Decoupled, resilient, handles spikes                      |
| Monolith vs Services        | Simple, fast to build                  | Independent scaling, team autonomy                        |
| Polling vs WebSocket        | Simple, stateless                      | Real-time, lower latency, stateful connections            |
| Normalize vs Denormalize    | Less storage, single source of truth   | Faster reads, more complex writes                         |
| Consistency vs Availability | All users see the same data            | System remains available during partitions                |

---

## Practical Scenarios

### Design 1: Blog Platform

**Requirements Clarification:**

- Users can create, edit, and delete blog posts
- Posts support rich text (markdown), images, and tags
- Users can comment on posts
- Homepage shows a feed of recent posts
- Full-text search across posts
- Assume 100K registered users, 1K posts/day, 10K daily active readers

**Data Model:**

```sql
-- Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500),
    bio TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Posts
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(250) UNIQUE NOT NULL,
    content TEXT NOT NULL,           -- Markdown content
    excerpt VARCHAR(500),            -- Auto-generated or manual
    cover_image_url VARCHAR(500),
    status VARCHAR(20) DEFAULT 'draft',  -- draft, published, archived
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_posts_author ON posts(author_id);
CREATE INDEX idx_posts_status_published ON posts(status, published_at DESC)
    WHERE status = 'published';
CREATE INDEX idx_posts_slug ON posts(slug);

-- Tags (many-to-many)
CREATE TABLE tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    slug VARCHAR(60) UNIQUE NOT NULL
);

CREATE TABLE post_tags (
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

-- Comments
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id),
    parent_id UUID REFERENCES comments(id),  -- For nested replies
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_comments_post ON comments(post_id, created_at);
```

**API Design:**

```
# Posts
GET    /api/posts                    -- List published posts (paginated, filterable by tag)
GET    /api/posts/:slug              -- Get single post by slug
POST   /api/posts                    -- Create post (auth required)
PUT    /api/posts/:id                -- Update post (author only)
DELETE /api/posts/:id                -- Delete post (author only)
POST   /api/posts/:id/publish        -- Publish a draft

# Comments
GET    /api/posts/:postId/comments   -- List comments for a post
POST   /api/posts/:postId/comments   -- Add comment (auth required)
DELETE /api/comments/:id             -- Delete comment (author or post author)

# Search
GET    /api/search?q=query&tag=tag   -- Full-text search

# Users
GET    /api/users/:username          -- Public profile
GET    /api/users/:username/posts    -- Posts by user
```

**Architecture:**

```html preview title="Design 1: Blog Platform"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Design 1: Blog Platform</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Design 1: Blog Platform</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 860" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-system-design-lite-0-0-title 12-system-design-lite-0-0-desc">
        <title id="12-system-design-lite-0-0-title">Design 1: Blog Platform</title>
        <desc id="12-system-design-lite-0-0-desc">Architecture diagram for Design 1: Blog Platform illustrating relationships across Browser, Mobile App, CDN (images, static assets), Object Storage (S3) and 7 related components.</desc>
        <defs>
          <pattern id="12-system-design-lite-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-system-design-lite-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-system-design-lite-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-system-design-lite-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-system-design-lite-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-system-design-lite-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 257,112 V 124 Q 257,132 265,132 H 342 Q 350,132 350,140 V 240" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 449,112 V 140 Q 449,148 441,148 H 410 Q 402,148 402,156 V 240" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 376,308 V 328 H 372 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 303,112 V 156 Q 303,164 311,164 H 344 a 6,6 0 0,1 12,0 H 396 a 6,6 0 0,1 12,0 H 533 Q 541,164 541,172 V 240" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 495,112 V 172 Q 495,180 503,180 H 535 a 6,6 0 0,1 12,0 H 568 Q 576,180 576,188 V 240" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 664,112 V 188 Q 664,196 656,196 H 619 Q 611,196 611,204 V 240" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 580,304 V 344 H 584 V 388" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-system-design-lite-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 536,456 V 468 Q 536,476 528,476 H 288 Q 280,476 280,484 V 568" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 565,456 V 484 Q 565,492 557,492 H 480 Q 472,492 472,500 V 568" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 624,456 V 500 Q 624,508 632,508 H 752 Q 760,508 760,516 V 644 Q 760,652 752,652 H 509 Q 501,652 501,660 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 595,456 V 516 Q 595,524 603,524 H 660 Q 668,524 668,532 V 568" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 660,632 V 660 Q 660,668 652,668 H 507 a 6,6 0 0,0 -12,0 H 447 Q 439,668 439,676 V 712" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#12-system-design-lite-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 580,304 V 344 H 584 V 388"/>
        <rect class="dd-mask" x="500" y="649" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="658" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC INDEX SYNC</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Browser, Mobile App, RSS">
          <rect class="dd-mask" x="204" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="204" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="212" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="228" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="280" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser</text>
          <rect class="dd-mask" x="396" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="396" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="404" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="420" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="472" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile App</text>
          <rect class="dd-mask" x="588" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="610" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="664" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RSS</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN, Load Balancer">
          <rect class="dd-mask" x="292" y="240" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="292" y="240" width="168" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="300" y="246" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="318" y="255" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="376" y="277" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN</text>
          <text class="dd-txt-muted" x="376" y="295" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(images, static assets)</text>
          <rect class="dd-mask" x="500" y="240" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="240" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="246" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="255" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Object Storage (S3), API Server (x2-3)">
          <rect class="dd-mask" x="284" y="388" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="284" y="388" width="176" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="292" y="394" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="310" y="403" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="372" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Storage (S3)</text>
          <rect class="dd-mask" x="500" y="388" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="500" y="388" width="160" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="508" y="394" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="522" y="403" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="580" y="425" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Server (x2-3)</text>
          <text class="dd-txt-muted" x="580" y="443" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Node.js / Go)</text>
          <text class="dd-wm-accent" x="652" y="450" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Postgres (DB), Redis Cache, Queue (RabbitMQ)">
          <rect class="dd-mask" x="204" y="568" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="204" y="568" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="212" y="574" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="226" y="583" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="280" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Postgres (DB)</text>
          <rect class="dd-mask" x="396" y="568" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="568" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="404" y="574" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="422" y="583" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="472" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cache</text>
          <rect class="dd-mask" x="588" y="568" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="568" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="574" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="614" y="583" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="664" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Queue (RabbitMQ)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Elasticsearch (Search)">
          <rect class="dd-mask" x="372" y="712" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="712" width="196" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="718" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="727" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="470" y="755" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Elasticsearch (Search)</text>
        </g>
        <line class="dd-rule" x1="40" y1="808" x2="920" y2="808" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="824" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="836" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="836" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="265" y="836" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-store" x="385" y="836" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="495" y="836" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Key decisions and trade-offs:**

1. **Markdown stored as-is, rendered on read.** Alternative: pre-render and cache HTML. Trade-off: storing markdown is simpler and allows re-rendering with updated styles, but costs CPU on every read. Solution: cache rendered HTML in Redis.

2. **Elasticsearch for search.** When a post is published or updated, enqueue a job to index it in Elasticsearch. There is a brief delay between publishing and searchability (eventual consistency), but search quality is much better than SQL `LIKE` queries.

3. **CDN for images.** Users upload images to object storage (S3). The CDN caches and serves them from edge locations close to readers. This is much cheaper and faster than serving from the application server.

4. **Redis for caching.** Cache the homepage feed, popular posts, and tag listings. Invalidate on write. Cache TTL of 5 minutes is a good default -- blog content is not highly time-sensitive.

**Scaling discussion:**

At 100K users and 1K posts/day, a single Postgres instance is more than sufficient. The first bottleneck will be read traffic on popular posts. Solution: Redis cache + CDN. If the platform grows to millions of users, add Postgres read replicas for non-cached queries.

---

### Design 2: Task Management App

**Requirements Clarification:**

- Users create projects and add tasks to them
- Tasks have title, description, status, priority, assignee, due date
- Users can reorder tasks (drag-and-drop)
- Users can filter and sort tasks
- Real-time updates: when one user changes a task, others see it immediately
- Assume team size of 5-50 users per project, up to 10K projects total

**Data Model:**

```sql
-- Projects
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    owner_id UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Project membership
CREATE TABLE project_members (
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'member',  -- owner, admin, member, viewer
    PRIMARY KEY (project_id, user_id)
);

-- Tasks
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'todo',  -- todo, in_progress, review, done
    priority VARCHAR(10) DEFAULT 'medium',  -- low, medium, high, urgent
    assignee_id UUID REFERENCES users(id),
    reporter_id UUID NOT NULL REFERENCES users(id),
    due_date DATE,
    position FLOAT NOT NULL,  -- For ordering within a status column
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_project_status ON tasks(project_id, status, position);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id) WHERE assignee_id IS NOT NULL;
CREATE INDEX idx_tasks_due_date ON tasks(due_date) WHERE due_date IS NOT NULL;

-- Activity log
CREATE TABLE task_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    action VARCHAR(50) NOT NULL,  -- created, status_changed, assigned, etc.
    old_value TEXT,
    new_value TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activities_task ON task_activities(task_id, created_at DESC);
```

**API Design:**

```
# Projects
GET    /api/projects                         -- List user's projects
POST   /api/projects                         -- Create project
GET    /api/projects/:id                     -- Get project details
PUT    /api/projects/:id                     -- Update project
DELETE /api/projects/:id                     -- Delete project

# Tasks
GET    /api/projects/:projectId/tasks        -- List tasks (filterable, sortable)
POST   /api/projects/:projectId/tasks        -- Create task
GET    /api/tasks/:id                        -- Get task detail
PUT    /api/tasks/:id                        -- Update task
DELETE /api/tasks/:id                        -- Delete task
PATCH  /api/tasks/:id/move                   -- Move task (change status and/or position)

# Real-time
WS     /ws/projects/:projectId               -- WebSocket for live updates

# Activity
GET    /api/tasks/:id/activities             -- Task activity history
```

**Handling Drag-and-Drop Ordering:**

The `position` field uses floating-point numbers to allow insertion between existing tasks without rewriting all positions.

```typescript
// When moving a task between two others:
// Task A has position 1.0
// Task B has position 2.0
// Insert between them: new position = 1.5

// API handler
async function moveTask(taskId: string, body: MoveTaskInput) {
  const { status, afterTaskId, beforeTaskId } = body;

  let newPosition: number;

  if (!afterTaskId && !beforeTaskId) {
    // Moving to the top
    const firstTask = await db.tasks.findFirst({
      where: { projectId, status },
      orderBy: { position: 'asc' },
    });
    newPosition = firstTask ? firstTask.position / 2 : 1000;
  } else if (!beforeTaskId) {
    // Moving to the bottom
    const afterTask = await db.tasks.findUnique({ where: { id: afterTaskId } });
    newPosition = afterTask.position + 1000;
  } else if (!afterTaskId) {
    // Moving to the top
    const beforeTask = await db.tasks.findUnique({
      where: { id: beforeTaskId },
    });
    newPosition = beforeTask.position / 2;
  } else {
    // Moving between two tasks
    const afterTask = await db.tasks.findUnique({ where: { id: afterTaskId } });
    const beforeTask = await db.tasks.findUnique({
      where: { id: beforeTaskId },
    });
    newPosition = (afterTask.position + beforeTask.position) / 2;
  }

  const updatedTask = await db.tasks.update({
    where: { id: taskId },
    data: { status, position: newPosition, updatedAt: new Date() },
  });

  // Broadcast to WebSocket subscribers
  broadcastToProject(updatedTask.projectId, {
    type: 'task.moved',
    task: updatedTask,
  });

  return updatedTask;
}
```

**Real-Time Architecture:**

```html preview title="Design 2: Task Management App"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Design 2: Task Management App</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Design 2: Task Management App</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 428" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-system-design-lite-1-1-title 12-system-design-lite-1-1-desc">
        <title id="12-system-design-lite-1-1-title">Design 2: Task Management App</title>
        <desc id="12-system-design-lite-1-1-desc">Architecture diagram for Design 2: Task Management App illustrating relationships across Browser 1, WS Server 1, Browser 2, WS Server 2 and 3 related components.</desc>
        <defs>
          <pattern id="12-system-design-lite-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-system-design-lite-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-system-design-lite-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-system-design-lite-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-system-design-lite-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-system-design-lite-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 200,80 H 220 V 84 H 300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 200,180 H 236 V 184 H 300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 200,280 H 252 V 284 H 300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 452,76 H 464 Q 472,76 472,84 V 147 Q 472,155 480,155 H 552" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-system-design-lite-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 452,188 H 482 Q 488,188 488,182 V 182 Q 488,176 494,176 H 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 452,276 H 496 Q 504,276 504,268 V 205 Q 504,197 512,197 H 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 452,76 H 464 Q 472,76 472,84 V 147 Q 472,155 480,155 H 552"/>
        <rect class="dd-mask" x="228" y="65" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="260" y="74" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="228" y="165" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="260" y="174" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="486" y="136" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="512" y="145" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUB/SUB</text>
        <rect class="dd-mask" x="494" y="157" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="520" y="166" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUB/SUB</text>
        <rect class="dd-mask" x="444" y="230" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="470" y="239" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUB/SUB</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Browser 1, Browser 2, Browser 3">
          <rect class="dd-mask" x="48" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="48" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="56" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="72" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="124" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser 1</text>
          <rect class="dd-mask" x="48" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="48" y="148" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="56" y="154" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="72" y="163" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="124" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser 2</text>
          <rect class="dd-mask" x="48" y="248" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="48" y="248" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="56" y="254" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="72" y="263" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="124" y="291" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser 3</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: WS Server 1, WS Server 2, WS Server 3">
          <rect class="dd-mask" x="300" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="376" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WS Server 1</text>
          <rect class="dd-mask" x="300" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="376" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WS Server 2</text>
          <rect class="dd-mask" x="300" y="248" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="248" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="376" y="291" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WS Server 3</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Redis">
          <rect class="dd-mask" x="552" y="132" width="152" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="552" y="132" width="152" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="560" y="138" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="578" y="147" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="628" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-wm-accent" x="696" y="222" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="376" x2="920" y2="376" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="392" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="404" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="404" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="404" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

Each WebSocket server subscribes to a Redis Pub/Sub channel per project. When a task is updated (via any server), the update is published to Redis, which fans it out to all connected servers, which push it to connected clients.

```typescript
// Real-time update flow
// 1. Client updates task via REST API
// 2. API server saves to database
// 3. API server publishes event to Redis
// 4. All WS servers subscribed to that project receive the event
// 5. WS servers push the event to connected clients

// WebSocket server
import { WebSocketServer } from 'ws';
import Redis from 'ioredis';

const subscriber = new Redis();
const publisher = new Redis();

// Map of projectId -> Set of WebSocket connections
const projectSubscriptions = new Map<string, Set<WebSocket>>();

function handleConnection(ws: WebSocket, projectId: string) {
  // Add to subscription
  if (!projectSubscriptions.has(projectId)) {
    projectSubscriptions.set(projectId, new Set());
    subscriber.subscribe(`project:${projectId}`);
  }
  projectSubscriptions.get(projectId).add(ws);

  ws.on('close', () => {
    const subs = projectSubscriptions.get(projectId);
    subs?.delete(ws);
    if (subs?.size === 0) {
      projectSubscriptions.delete(projectId);
      subscriber.unsubscribe(`project:${projectId}`);
    }
  });
}

// Receive events from Redis and broadcast to WebSocket clients
subscriber.on('message', (channel, message) => {
  const projectId = channel.replace('project:', '');
  const clients = projectSubscriptions.get(projectId);
  if (clients) {
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }
});

// Called from REST API after task update
function broadcastToProject(projectId: string, event: object) {
  publisher.publish(`project:${projectId}`, JSON.stringify(event));
}
```

**Scaling discussion:**

At 10K projects with 5-50 users each, a single Postgres instance and a few WebSocket servers behind a load balancer is sufficient. The first bottleneck will be WebSocket connections if many users are online simultaneously. Each WebSocket server can handle ~10K connections, so 3-5 servers cover the initial load. Redis Pub/Sub handles cross-server message routing efficiently.

---

### Design 3: Real-Time Chat Feature

**Requirements Clarification:**

- One-on-one and group chat (up to 50 members per group)
- Messages: text, images, file attachments
- Read receipts and typing indicators
- Message history with infinite scroll
- Online/offline status (presence)
- Assume 50K daily active users, average 100 messages/user/day

**Data Model:**

```sql
-- Conversations (both 1:1 and group)
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(10) NOT NULL,  -- 'direct' or 'group'
    name VARCHAR(200),          -- Group name (null for direct)
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Conversation membership
CREATE TABLE conversation_members (
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'member',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    last_read_at TIMESTAMPTZ DEFAULT NOW(),  -- For read receipts
    PRIMARY KEY (conversation_id, user_id)
);

-- Messages
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id),
    sender_id UUID NOT NULL REFERENCES users(id),
    content TEXT,
    message_type VARCHAR(20) DEFAULT 'text',  -- text, image, file
    attachment_url VARCHAR(500),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    edited_at TIMESTAMPTZ
);

-- Partition messages by time for performance
-- In production, consider partitioning by conversation_id or date range

CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at DESC);
CREATE INDEX idx_messages_sender ON messages(sender_id, created_at DESC);
```

**API Design:**

```
# Conversations
GET    /api/conversations                         -- List user's conversations
POST   /api/conversations                         -- Create conversation
GET    /api/conversations/:id                     -- Get conversation details

# Messages (REST for history, WebSocket for real-time)
GET    /api/conversations/:id/messages?before=cursor  -- Message history (cursor pagination)
POST   /api/conversations/:id/messages             -- Send message (also via WebSocket)

# Real-time (all via WebSocket)
WS     /ws/chat

# WebSocket message types (client -> server):
# { type: "message", conversationId: "...", content: "Hello" }
# { type: "typing", conversationId: "..." }
# { type: "read", conversationId: "...", messageId: "..." }

# WebSocket message types (server -> client):
# { type: "new_message", message: { ... } }
# { type: "typing", conversationId: "...", userId: "..." }
# { type: "read_receipt", conversationId: "...", userId: "...", messageId: "..." }
# { type: "presence", userId: "...", status: "online" | "offline" }
```

**Architecture:**

```html preview title="Design 3: Real-Time Chat Feature"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Design 3: Real-Time Chat Feature</title>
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
      --motion-total: 2240ms;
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
    svg { display: block; width: 100%; min-width: 996px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Design 3: Real-Time Chat Feature</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 996 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-system-design-lite-2-2-title 12-system-design-lite-2-2-desc">
        <title id="12-system-design-lite-2-2-title">Design 3: Real-Time Chat Feature</title>
        <desc id="12-system-design-lite-2-2-desc">Architecture diagram for Design 3: Real-Time Chat Feature illustrating relationships across Client, Nginx (LB), API Server (REST), Postgres and 3 related components.</desc>
        <defs>
          <pattern id="12-system-design-lite-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-system-design-lite-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-system-design-lite-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-system-design-lite-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-system-design-lite-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-system-design-lite-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,139 H 212 Q 220,139 220,131 V 104 Q 220,96 228,96 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-system-design-lite-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,100 H 460 Q 464,100 464,96 V 96 Q 464,92 468,92 H 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 696,104 H 708 Q 716,104 716,96 V 96 Q 716,88 724,88 H 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 200,161 H 228 Q 236,161 236,169 V 188 Q 236,196 244,196 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 444,200 H 476 Q 480,200 480,196 V 196 Q 480,192 484,192 H 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 692,204 H 732 V 208 H 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-system-design-lite-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,139 H 212 Q 220,139 220,131 V 104 Q 220,96 228,96 H 292"/>
        <rect class="dd-mask" x="224" y="77" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="256" y="86" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP REST</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client">
          <rect class="dd-mask" x="48" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="56" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="72" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="124" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
          <text class="dd-wm-accent" x="192" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Nginx (LB), Nginx (LB)">
          <rect class="dd-mask" x="292" y="64" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="64" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="70" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="316" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="368" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Nginx (LB)</text>
          <rect class="dd-mask" x="292" y="164" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="164" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="170" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="316" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="368" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Nginx (LB)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Server (REST), WS Server (x3-5)">
          <rect class="dd-mask" x="536" y="64" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="64" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="558" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="616" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Server (REST)</text>
          <rect class="dd-mask" x="540" y="164" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="164" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="170" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="616" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WS Server (x3-5)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Postgres, Redis">
          <rect class="dd-mask" x="788" y="64" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="788" y="64" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="796" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="810" y="79" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="864" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Postgres</text>
          <rect class="dd-mask" x="788" y="164" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="788" y="164" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="796" y="170" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="814" y="179" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="864" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="864" y="219" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Presence + Pub/Sub)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="956" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

**Presence System:**

```typescript
// presence.ts -- Track who is online using Redis

const PRESENCE_TTL = 60; // seconds

async function setOnline(userId: string) {
  await redis.setex(`presence:${userId}`, PRESENCE_TTL, 'online');
}

async function setOffline(userId: string) {
  await redis.del(`presence:${userId}`);
}

async function isOnline(userId: string): Promise<boolean> {
  const status = await redis.get(`presence:${userId}`);
  return status === 'online';
}

async function getOnlineUsers(userIds: string[]): Promise<string[]> {
  if (userIds.length === 0) return [];

  const pipeline = redis.pipeline();
  for (const id of userIds) {
    pipeline.get(`presence:${id}`);
  }
  const results = await pipeline.exec();

  return userIds.filter((_, i) => results[i][1] === 'online');
}

// Heartbeat: client sends a ping every 30 seconds
// If no heartbeat received, presence key expires after 60 seconds
function handleHeartbeat(ws: WebSocket, userId: string) {
  setOnline(userId);
}
```

**Message Flow:**

```
1. Client sends message via WebSocket
2. WS server validates and saves to Postgres
3. WS server publishes to Redis Pub/Sub: channel = conversation:{id}
4. All WS servers subscribed to that conversation receive the message
5. WS servers push to all connected members of that conversation
6. If a member is offline, message is stored in Postgres (they'll load it on reconnect)
7. Push notification sent to offline users via a background job
```

**Cursor-based pagination for message history:**

```typescript
// Message history with cursor pagination
async function getMessages(
  conversationId: string,
  before?: string,
  limit = 50
) {
  const whereClause = before
    ? 'AND m.created_at < (SELECT created_at FROM messages WHERE id = $3)'
    : '';

  const params = before
    ? [conversationId, limit, before]
    : [conversationId, limit];

  const { rows } = await db.query(
    `
    SELECT m.id, m.content, m.message_type, m.attachment_url,
           m.created_at, m.sender_id, u.username, u.avatar_url
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    WHERE m.conversation_id = $1 ${whereClause}
    ORDER BY m.created_at DESC
    LIMIT $2
  `,
    params
  );

  const hasMore = rows.length === limit;
  const nextCursor = hasMore ? rows[rows.length - 1].id : null;

  return {
    messages: [...rows].reverse(), // Return in chronological order
    hasMore,
    nextCursor,
  };
}
```

**Scaling discussion:**

At 50K DAU with 100 messages/user/day, that is 5M messages/day or ~58 messages/second. A single Postgres instance handles this easily. The bottleneck will be WebSocket connections. With ~50K concurrent connections across 5 WS servers, each handles ~10K connections, which is comfortable for most WebSocket libraries.

For further scale (millions of users), partition messages by conversation_id or time range. Consider using a dedicated message store (Cassandra or ScyllaDB) optimized for time-series append patterns.

---

## Interview Questions

### Question 1: How do you decide between SQL and NoSQL for a new project?

**Answer:**

Start with SQL (PostgreSQL) unless you have a specific reason not to. SQL databases provide:

- Strong consistency and ACID transactions
- Rich query capabilities (JOINs, aggregations, window functions)
- Well-understood tooling and operational practices
- Flexible enough for most use cases

Choose NoSQL when:

- **Document store (MongoDB):** Your data is naturally document-shaped, schema varies per record, and you rarely need cross-document joins. Example: content management where each content type has different fields.
- **Key-value store (Redis, DynamoDB):** You need extremely low latency for simple lookups, caching, or session storage.
- **Wide-column store (Cassandra, ScyllaDB):** You need massive write throughput and can model your queries upfront. Example: event logging, time-series data, IoT sensor data.
- **Graph database (Neo4j):** Your core queries traverse relationships (social networks, recommendation engines, fraud detection).

In practice, most full-stack applications use SQL as the primary database with Redis for caching and session storage. This covers 90% of use cases.

### Question 2: How do you handle pagination in an API?

**Answer:**

Two approaches:

**Offset-based pagination:**

```
GET /api/posts?page=3&limit=20
```

The server runs `SELECT * FROM posts LIMIT 20 OFFSET 40`. Simple to implement, allows jumping to any page, but has two problems: performance degrades on high offsets (the database must scan and discard `offset` rows), and results shift when new items are inserted.

**Cursor-based pagination:**

```
GET /api/posts?limit=20&cursor=eyJpZCI6MTAwfQ==
```

The cursor encodes the position (e.g., the ID or timestamp of the last item returned). The server runs `SELECT * FROM posts WHERE created_at < $cursor ORDER BY created_at DESC LIMIT 20`. No offset penalty, stable results regardless of insertions, but cannot jump to an arbitrary page.

**When to use which:**

- Offset: Admin interfaces, tables with small datasets, when users need page numbers
- Cursor: Infinite scroll, feeds, real-time data, large datasets, mobile apps

### Question 3: When would you add a cache, and what caching strategy would you use?

**Answer:**

Add a cache when you observe repeated reads of the same data that is expensive to compute or slow to fetch. Do not add caching preemptively -- measure first.

**Common strategies:**

**Cache-aside (lazy loading):**

1. Check cache. If hit, return cached value.
2. If miss, read from database, write to cache with a TTL, return value.

- Pros: Simple, only caches what is actually requested
- Cons: First request is always slow (cache miss), data can become stale until TTL expires

**Write-through:**

1. Write to cache and database simultaneously on every write.

- Pros: Cache is always up to date
- Cons: Every write is slower (two writes), cache may store data that is never read

**Write-behind (write-back):**

1. Write to cache immediately, asynchronously write to database.

- Pros: Fastest writes
- Cons: Risk of data loss if cache crashes before database write

**Cache invalidation:**
The hardest problem. Options:

- TTL-based: Set a time-to-live. Accept staleness within the TTL window.
- Event-based: Invalidate or update cache when the underlying data changes (via application logic or database triggers).
- Versioned keys: Include a version number in the cache key. Bump the version to invalidate.

For most full-stack applications, cache-aside with TTL-based expiration is the right starting point.

### Question 4: How do you design an API for a feature that needs real-time updates?

**Answer:**

Three approaches, in order of complexity:

**Polling:** Client sends a request every N seconds. Simple, works everywhere, but wasteful (most responses are "no change") and has latency equal to the polling interval.

**Server-Sent Events (SSE):** Server pushes data to the client over a single HTTP connection. Simple, works with HTTP/2 multiplexing, automatic reconnection built into the browser API. Good for one-way data flow (notifications, live scores, stock prices).

**WebSockets:** Full-duplex bidirectional communication over a single TCP connection. Required when the client also needs to send frequent messages (chat, collaborative editing, gaming).

**Decision:**

- Notifications, live dashboards, activity feeds: SSE (simpler, one-way)
- Chat, collaborative editing, real-time multiplayer: WebSocket (bidirectional)
- Infrequent updates, simple requirements: Polling (simplest)

For WebSocket at scale, use Redis Pub/Sub to coordinate messages across multiple WebSocket server instances. Each server subscribes to channels for its connected users. When a message is published, Redis fans it out to all subscribed servers.

### Question 5: Walk me through designing a notification system.

**Answer:**

**Requirements:** Users receive notifications for mentions, replies, and system announcements. Notifications can be delivered via in-app, email, and push. Users can mark notifications as read.

**Data model:**

```sql
CREATE TABLE notifications (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    type VARCHAR(50) NOT NULL,        -- mention, reply, system
    title VARCHAR(200) NOT NULL,
    body TEXT,
    data JSONB,                        -- Flexible payload (link, entity IDs)
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications(user_id, read_at)
    WHERE read_at IS NULL;
```

**Architecture:**

1. An event occurs (user is mentioned in a comment)
2. The application publishes a `UserMentioned` event to a message queue
3. A notification worker consumes the event and:
   a. Creates a notification record in the database
   b. Pushes to WebSocket/SSE for in-app real-time delivery
   c. Enqueues an email notification (with a delay for batching)
   d. Sends a push notification to mobile devices (via FCM/APNs)
4. User preferences determine which channels are enabled

**Key design decisions:**

- Use a message queue to decouple notification generation from delivery
- Batch email notifications (e.g., collect mentions over 5 minutes, send one email)
- Allow users to configure notification preferences per type and channel
- Use SSE (not WebSocket) for the in-app notification stream (one-way data)
- Store unread count in Redis for fast badge updates

### Question 6: How do you handle file uploads in a full-stack application?

**Answer:**

**Never upload files through your API server to your database.** Instead, upload directly to object storage (S3, GCS) using presigned URLs.

**Flow:**

1. Client requests a presigned upload URL from the API server
2. API server generates a presigned URL with constraints (max size, allowed content types, expiration)
3. Client uploads directly to S3 using the presigned URL (API server is not involved)
4. Client notifies the API server that the upload is complete, providing the S3 key
5. API server validates the upload (checks it exists, verifies content type via file magic bytes) and records the metadata

**Why this approach:**

- API server is not a bottleneck for large file transfers
- Scales naturally (S3 handles the load)
- Reduces API server memory usage (no large file buffers)
- Supports resumable uploads for large files

```typescript
// Generate presigned upload URL
async function getUploadUrl(req, res) {
  const { filename, contentType } = req.body;

  const key = `uploads/${req.user.id}/${randomUUID()}/${sanitizeFilename(filename)}`;

  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });

  res.json({
    uploadUrl,
    key,
    expiresIn: 300,
  });
}
```

---

## Code Examples

### Example 1: Complete REST API with Pagination, Filtering, and Sorting

```typescript
// routes/posts.ts
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../database';

const router = Router();

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  tag: z.string().optional(),
  sort: z.enum(['created_at', 'updated_at', 'title']).default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().optional(),
});

router.get('/api/posts', async (req, res) => {
  const query = listQuerySchema.parse(req.query);
  const offset = (query.page - 1) * query.limit;

  let whereConditions = ['1=1'];
  const params: unknown[] = [];
  let paramIndex = 1;

  if (query.status) {
    whereConditions = [...whereConditions, `p.status = $${paramIndex}`];
    params.push(query.status);
    paramIndex++;
  }

  if (query.tag) {
    whereConditions = [
      ...whereConditions,
      `EXISTS (
      SELECT 1 FROM post_tags pt
      JOIN tags t ON pt.tag_id = t.id
      WHERE pt.post_id = p.id AND t.slug = $${paramIndex}
    )`,
    ];
    params.push(query.tag);
    paramIndex++;
  }

  if (query.search) {
    whereConditions = [
      ...whereConditions,
      `(p.title ILIKE $${paramIndex} OR p.excerpt ILIKE $${paramIndex})`,
    ];
    params.push(`%${query.search}%`);
    paramIndex++;
  }

  const whereClause = whereConditions.join(' AND ');

  const countResult = await db.query(
    `SELECT COUNT(*) FROM posts p WHERE ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count);

  const postsResult = await db.query(
    `SELECT p.id, p.title, p.slug, p.excerpt, p.cover_image_url,
            p.status, p.published_at, p.created_at,
            u.username as author_username, u.avatar_url as author_avatar
     FROM posts p
     JOIN users u ON p.author_id = u.id
     WHERE ${whereClause}
     ORDER BY p.${query.sort} ${query.order}
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...params, query.limit, offset]
  );

  res.json({
    data: postsResult.rows,
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  });
});

export default router;
```

### Example 2: Optimistic UI Update Pattern (Frontend)

```typescript
// hooks/useUpdateTask.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface Task {
  id: string;
  title: string;
  status: string;
  position: number;
}

interface UpdateTaskInput {
  taskId: string;
  updates: Partial<Task>;
}

export function useUpdateTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ taskId, updates }: UpdateTaskInput) => {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error('Failed to update task');
      return response.json();
    },

    // Optimistic update: update the UI immediately before the server responds
    onMutate: async ({ taskId, updates }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['tasks', projectId] });

      // Snapshot the previous value
      const previousTasks = queryClient.getQueryData<Task[]>([
        'tasks',
        projectId,
      ]);

      // Optimistically update to the new value
      queryClient.setQueryData<Task[]>(['tasks', projectId], (old) => {
        if (!old) return old;
        return old.map((task) =>
          task.id === taskId ? { ...task, ...updates } : task
        );
      });

      return { previousTasks };
    },

    // If the mutation fails, roll back to the previous value
    onError: (err, variables, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(['tasks', projectId], context.previousTasks);
      }
    },

    // After success or error, refetch to ensure cache is consistent
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
    },
  });
}
```

### Example 3: Rate-Limited API Client with Retry

```typescript
// lib/api-client.ts
interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelayMs: 1000,
  maxDelayMs: 10000,
};

async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retryConfig.maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(10000), // 10 second timeout
      });

      // Retry on rate limit (429) and server errors (5xx)
      if (response.status === 429) {
        const retryAfter = parseInt(response.headers.get('Retry-After') || '0');
        const delay =
          retryAfter > 0
            ? retryAfter * 1000
            : Math.min(
                retryConfig.baseDelayMs * Math.pow(2, attempt),
                retryConfig.maxDelayMs
              );
        await sleep(delay);
        continue;
      }

      if (response.status >= 500 && attempt < retryConfig.maxRetries) {
        const delay = Math.min(
          retryConfig.baseDelayMs * Math.pow(2, attempt),
          retryConfig.maxDelayMs
        );
        await sleep(delay);
        continue;
      }

      return response;
    } catch (error) {
      lastError = error as Error;
      if (attempt < retryConfig.maxRetries) {
        const delay = Math.min(
          retryConfig.baseDelayMs * Math.pow(2, attempt),
          retryConfig.maxDelayMs
        );
        await sleep(delay);
      }
    }
  }

  throw lastError || new Error('Request failed after retries');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
```

---

## Quick Reference

### System Design Answer Framework

```
1. REQUIREMENTS (3-5 min)
   - Functional: What can users do?
   - Non-functional: Scale, latency, availability
   - Constraints: Platform, compliance, budget
   - Out of scope: What are we NOT building?

2. DATA MODEL (5 min)
   - Core entities and relationships
   - Database choice and justification
   - Key indexes for query patterns

3. API DESIGN (5 min)
   - RESTful endpoints
   - Request/response shapes
   - Auth, pagination, error handling

4. ARCHITECTURE (5-10 min)
   - High-level component diagram
   - Data flow for key operations
   - Additional components (cache, queue, CDN)

5. SCALING & TRADE-OFFS (5-10 min)
   - Current bottlenecks
   - Scaling strategies
   - Trade-offs of each decision
```

### When to Use What

| Need                    | Solution                          |
| ----------------------- | --------------------------------- |
| Fast reads of hot data  | Redis cache                       |
| Full-text search        | Elasticsearch                     |
| Background jobs         | Message queue + workers           |
| File storage            | Object storage (S3) + CDN         |
| Real-time one-way       | Server-Sent Events                |
| Real-time bidirectional | WebSocket + Redis Pub/Sub         |
| Scale reads             | Database read replicas + cache    |
| Scale writes            | Sharding or write-optimized store |

### Database Decision Quick Guide

| Requirement                           | Choose                 |
| ------------------------------------- | ---------------------- |
| Transactions, JOINs, complex queries  | PostgreSQL             |
| Document-shaped data, flexible schema | MongoDB                |
| Key-value lookups, caching            | Redis                  |
| Time-series, high write throughput    | Cassandra, TimescaleDB |
| Graph traversal                       | Neo4j                  |
| Full-text search                      | Elasticsearch          |

### Pagination Quick Reference

| Type   | URL                       | Best For                               |
| ------ | ------------------------- | -------------------------------------- |
| Offset | `?page=3&limit=20`        | Admin tables, small datasets           |
| Cursor | `?cursor=abc123&limit=20` | Feeds, infinite scroll, large datasets |
| Keyset | `?after_id=100&limit=20`  | Simple cursor based on primary key     |

### Estimation Cheat Sheet

| Metric                       | Approximate Value             |
| ---------------------------- | ----------------------------- |
| 1 day                        | ~100K seconds                 |
| 1 million requests/day       | ~12 requests/second           |
| 1 GB stored                  | ~1 billion characters of text |
| Average web page             | ~2-3 MB                       |
| Average API response         | ~1-10 KB                      |
| Redis read latency           | < 1ms                         |
| Database read latency        | 1-10ms                        |
| Cross-region network latency | 50-150ms                      |
| CDN cache hit latency        | 10-50ms                       |

### Key Takeaways

1. **Start simple.** A monolith with Postgres, Redis, and a CDN handles more scale than you think.
2. **Clarify requirements first.** The design for 1K users is different from 1M users. Ask.
3. **Design for the data model.** Most system design problems are really data modeling problems.
4. **Cache the right things.** Cache frequently-read, rarely-written data. Use TTL to manage staleness.
5. **Push work to the background.** If the user does not need to wait for it, use a queue.
6. **Use presigned URLs for file uploads.** Never proxy large files through your API server.
7. **Trade-offs matter more than the "right" answer.** Every design decision has pros and cons. Articulate them.
8. **Draw a diagram.** Even a simple box-and-arrow diagram makes your thinking 10x clearer to the interviewer.
