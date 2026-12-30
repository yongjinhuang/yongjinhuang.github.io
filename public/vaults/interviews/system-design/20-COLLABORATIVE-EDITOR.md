# Design a Collaborative Editor (Google Docs)

## Table of Contents

1. [Requirements Clarification](#1-requirements-clarification)
2. [API Design](#2-api-design)
3. [Data Model](#3-data-model)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Operational Transform (OT)](#5-operational-transform-ot)
6. [CRDT: Conflict-free Replicated Data Types](#6-crdt-conflict-free-replicated-data-types)
7. [OT vs CRDT Decision Matrix](#7-ot-vs-crdt-decision-matrix)
8. [Real-time Sync Protocol](#8-real-time-sync-protocol)
9. [Conflict Resolution with Concrete Examples](#9-conflict-resolution-with-concrete-examples)
10. [Cursor and Selection Presence](#10-cursor-and-selection-presence)
11. [Document Versioning and Revision History](#11-document-versioning-and-revision-history)
12. [Undo/Redo in Collaborative Context](#12-undoredo-in-collaborative-context)
13. [Permission Model](#13-permission-model)
14. [Offline Editing and Sync on Reconnect](#14-offline-editing-and-sync-on-reconnect)
15. [Rich Text: Formatting Operations](#15-rich-text-formatting-operations)
16. [Scaling Strategy](#16-scaling-strategy)
17. [Common Interview Follow-ups](#17-common-interview-follow-ups)

---

## 1. Requirements Clarification

### Functional Requirements

| Feature                 | Description                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------ |
| Real-time co-editing    | Multiple users edit the same document simultaneously with changes visible in < 500ms |
| Rich text formatting    | Bold, italic, underline, headings, lists, tables, inline images                      |
| Cursor presence         | See other users' cursors and text selections in real time                            |
| Comment and suggestion  | Inline comments, threaded replies, and suggested edits with accept/reject            |
| Revision history        | Full version history; restore any past version; see diff between versions            |
| Undo / Redo             | Per-user undo stack that does not undo collaborators' changes                        |
| Sharing and permissions | Owner, editor, commenter, viewer roles per document and per link                     |
| Offline editing         | Continue editing while offline; sync when connection resumes                         |
| Export                  | Export to DOCX, PDF, plain text, HTML                                                |
| Search                  | Full-text search across all documents the user has access to                         |

### Non-Functional Requirements

| Property            | Target                                                                   |
| ------------------- | ------------------------------------------------------------------------ |
| Local latency       | < 100ms: user's own keystroke appears instantly (optimistic local apply) |
| Remote sync latency | < 500ms for collaborators to see changes under normal network conditions |
| Consistency         | Eventual convergence: all clients must reach identical state             |
| Availability        | 99.99% uptime (< 53 min/year downtime)                                   |
| Offline support     | Unbounded offline editing; merge on reconnect without data loss          |
| Durability          | Zero data loss; every operation persisted before acknowledged            |
| Scalability         | 100M documents, 10M DAU, 30M concurrent WebSocket connections            |

### Scale Estimation

```
Users and Documents:
  Total documents:           100M
  Daily active users (DAU):  10M
  Peak concurrent sessions:  3M
  Avg editors per document:  3 concurrent

Operation Volume:
  Active users:              3M (peak)
  Ops per user per minute:   50 keystrokes/min ≈ 1 op/sec
  Peak operations/sec:       3M ops/sec (total system)
  Ops per WebSocket server:  ~10K connections per server
  WebSocket servers needed:  3M / 10K = 300 servers

Storage:
  Avg document size:         100 KB (text + formatting)
  Avg operation size:        200 bytes
  Operations per doc/day:    ~5,000
  Daily new ops storage:     100M docs x 5K ops x 200B = 100 TB/day (too much)
  Active docs (1%):          1M active docs generate ops daily
  Daily op storage:          1M x 5K x 200B = 1 TB/day

Snapshots:
  Snapshot every 500 ops:    Reduces replay cost
  Snapshot size:             100 KB
  New snapshots/day:         1M active docs x 10 snapshots = 10M snapshots
  Snapshot storage/day:      10M x 100 KB = 1 TB/day

Bandwidth:
  3M concurrent users sending 1 op/sec at 200B = 600 MB/s inbound
  Each op fanned out to avg 3 collaborators = 1.8 GB/s outbound
```

---

## 2. API Design

### REST Endpoints

```
# Document lifecycle
POST   /v1/documents                          Create new document
GET    /v1/documents/{docId}                  Get document metadata
PATCH  /v1/documents/{docId}                  Update metadata (title, etc.)
DELETE /v1/documents/{docId}                  Soft-delete document

# Document content (for initial load)
GET    /v1/documents/{docId}/content          Get latest snapshot + pending ops
GET    /v1/documents/{docId}/content?rev={n}  Get snapshot at revision n

# Revision history
GET    /v1/documents/{docId}/revisions            List named versions
POST   /v1/documents/{docId}/revisions            Create named version (bookmark)
GET    /v1/documents/{docId}/revisions/{revId}    Get specific revision content
POST   /v1/documents/{docId}/revisions/{revId}/restore  Restore to revision

# Permissions / sharing
GET    /v1/documents/{docId}/permissions          List access control entries
POST   /v1/documents/{docId}/permissions          Grant access to user or link
PATCH  /v1/documents/{docId}/permissions/{permId} Change role
DELETE /v1/documents/{docId}/permissions/{permId} Revoke access

# Comments
GET    /v1/documents/{docId}/comments              List all comments
POST   /v1/documents/{docId}/comments              Create a comment
POST   /v1/documents/{docId}/comments/{id}/replies Reply to comment
PATCH  /v1/documents/{docId}/comments/{id}         Resolve / reopen comment
DELETE /v1/documents/{docId}/comments/{id}         Delete comment

# Export
POST   /v1/documents/{docId}/export          Body: { format: "docx"|"pdf"|"txt" }
GET    /v1/exports/{exportId}                Poll status; get download URL when ready
```

### WebSocket Protocol

The WebSocket connection is the main channel for collaborative editing. All real-time events flow through it.

```
# Connection
WS  wss://collab.example.com/v1/documents/{docId}/session
    Query params: ?token={jwt}&clientId={uuid}&rev={lastKnownRev}

# Client -> Server messages (JSON)
{
  "type": "op",
  "clientId": "abc-123",
  "rev": 42,               # revision client is based on
  "ops": [                 # array of operations
    {
      "type": "insert",
      "pos": 15,
      "chars": "Hello",
      "attrs": { "bold": true }
    }
  ]
}

{
  "type": "cursor",
  "clientId": "abc-123",
  "selection": { "anchor": 20, "head": 25 }
}

{
  "type": "ack",
  "seq": 7               # acknowledge received server broadcast
}

{
  "type": "ping"
}

# Server -> Client messages
{
  "type": "op",
  "authorId": "user-789",
  "authorName": "Alice",
  "rev": 43,             # new server revision after applying this op
  "ops": [ ... ]         # transformed ops
}

{
  "type": "cursor",
  "clientId": "user-789",
  "selection": { "anchor": 10, "head": 10 },
  "color": "#FF5733"
}

{
  "type": "ack",
  "rev": 43              # server acknowledges client op, tells client new rev
}

{
  "type": "snapshot",    # sent on reconnect if client is too far behind
  "rev": 500,
  "content": { ... }
}

{
  "type": "presence",    # who else is in the doc
  "users": [
    { "userId": "user-789", "name": "Alice", "color": "#FF5733" }
  ]
}

{
  "type": "pong"
}
```

---

## 3. Data Model

### Document Table

```sql
documents (
  doc_id        UUID         PRIMARY KEY,
  owner_id      UUID         NOT NULL REFERENCES users(user_id),
  title         VARCHAR(500) NOT NULL DEFAULT 'Untitled Document',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,                   -- soft delete
  latest_rev    INT          NOT NULL DEFAULT 0,
  snapshot_rev  INT          NOT NULL DEFAULT 0,-- rev of most recent snapshot
  word_count    INT,
  is_template   BOOLEAN      NOT NULL DEFAULT false
)
```

### Operations Log (append-only)

```sql
document_ops (
  doc_id        UUID         NOT NULL REFERENCES documents(doc_id),
  rev           INT          NOT NULL,          -- server-assigned revision number
  client_id     VARCHAR(64)  NOT NULL,          -- who sent it
  user_id       UUID         NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  ops_json      JSONB        NOT NULL,           -- array of operations
  client_rev    INT          NOT NULL,           -- client's rev when op was submitted
  PRIMARY KEY (doc_id, rev)
)
-- Partition by doc_id hash for horizontal scale
-- Index on (doc_id, rev) for sequential replay
```

### Snapshots

```sql
document_snapshots (
  doc_id        UUID         NOT NULL,
  rev           INT          NOT NULL,
  content_json  JSONB        NOT NULL,   -- full document state at this rev
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  byte_size     INT          NOT NULL,
  PRIMARY KEY (doc_id, rev)
)
-- Store in object storage (S3) for large docs; table holds metadata + small docs
```

### Permissions

```sql
permissions (
  perm_id       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id        UUID         NOT NULL REFERENCES documents(doc_id),
  principal_type VARCHAR(16) NOT NULL,  -- 'user' | 'group' | 'link' | 'domain'
  principal_id  VARCHAR(256),           -- user_id, group_id, or link token
  role          VARCHAR(16)  NOT NULL,  -- 'owner' | 'editor' | 'commenter' | 'viewer'
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  created_by    UUID         NOT NULL,
  expires_at    TIMESTAMPTZ,
  UNIQUE (doc_id, principal_type, principal_id)
)
```

### Named Revisions (Version History)

```sql
named_revisions (
  revision_id   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id        UUID         NOT NULL,
  rev           INT          NOT NULL,     -- which server rev this points to
  name          VARCHAR(255),             -- user-provided name (optional)
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  created_by    UUID         NOT NULL,
  is_auto       BOOLEAN      NOT NULL DEFAULT true, -- auto vs manual
  UNIQUE (doc_id, rev)
)
```

### Operation Schema (JSONB detail)

```json
{
  "ops": [
    {
      "type": "retain",
      "count": 10
    },
    {
      "type": "insert",
      "chars": "Hello, ",
      "attrs": {
        "bold": true,
        "fontSize": 14
      }
    },
    {
      "type": "delete",
      "count": 3
    },
    {
      "type": "format",
      "count": 5,
      "attrs": {
        "italic": true
      }
    }
  ]
}
```

This is Delta format (used by Quill.js / ProseMirror), which encodes an operation as a sequence of retain/insert/delete with optional attribute objects. It is composable and invertible.

---

## 4. High-Level Architecture

### System Components

```html preview title="System Components"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>System Components</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>System Components</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1016" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="20-collaborative-editor-0-0-title 20-collaborative-editor-0-0-desc">
        <title id="20-collaborative-editor-0-0-title">System Components</title>
        <desc id="20-collaborative-editor-0-0-desc">Architecture diagram for System Components illustrating relationships across Browser / Client A Local Doc State | OT/CRDT Engine | Pending Op Queue, Browser / Client B Local Doc State | OT/CRDT Engine | Pending Op Queue,</desc>
        <defs>
          <pattern id="20-collaborative-editor-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="20-collaborative-editor-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="20-collaborative-editor-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="20-collaborative-editor-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="20-collaborative-editor-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#20-collaborative-editor-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 210,132 V 144 Q 210,152 218,152 H 431 Q 439,152 439,160 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#20-collaborative-editor-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 474,132 V 165 Q 474,168 477,168 H 477 Q 480,168 480,171 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 746,132 V 176 Q 746,184 738,184 H 529 Q 521,184 521,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 443,296 V 308 Q 443,316 435,316 H 246 Q 238,316 238,324 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,296 V 329 Q 484,332 487,332 H 487 Q 490,332 490,335 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 525,296 V 340 Q 525,348 533,348 H 718 Q 726,348 726,356 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 194,476 V 488 Q 194,496 186,496 H 174 Q 166,496 166,504 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 446,476 V 504 Q 446,512 438,512 H 222 Q 214,512 214,520 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 682,476 V 520 Q 682,528 674,528 H 270 Q 262,528 262,536 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 242,476 V 536 Q 242,544 250,544 H 256 a 6,6 0 0,1 12,0 H 399 Q 407,544 407,552 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 494,476 V 552 Q 494,560 486,560 H 470 Q 462,560 462,568 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 730,476 V 568 Q 730,576 722,576 H 525 Q 517,576 517,584 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 290,476 V 584 Q 290,592 298,592 H 401 a 6,6 0 0,1 12,0 H 456 a 6,6 0 0,1 12,0 H 511 a 6,6 0 0,1 12,0 H 677 Q 685,592 685,600 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 542,476 V 600 Q 542,608 550,608 H 679 a 6,6 0 0,1 12,0 H 728 Q 736,608 736,616 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 778,476 V 620 Q 778,624 782,624 H 783 Q 787,624 787,628 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,768 V 788 H 471 V 832" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 210,132 V 144 Q 210,152 218,152 H 431 Q 439,152 439,160 V 228"/>
        <rect class="dd-mask" x="292" y="159" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="324" y="168" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="488" y="192" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="520" y="201" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="602" y="165" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="634" y="174" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Browser / Client A, Browser / Client B, Browser / Client C">
          <rect class="dd-mask" x="96" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="96" y="48" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="104" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="122" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="210" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser / Client A</text>
          <text class="dd-txt-muted" x="210" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Doc State | OT/CRDT Engine |</text>
          <text class="dd-txt-muted" x="210" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pending Op Queue</text>
          <rect class="dd-mask" x="364" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="48" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="478" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser / Client B</text>
          <text class="dd-txt-muted" x="478" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Doc State | OT/CRDT Engine |</text>
          <text class="dd-txt-muted" x="478" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pending Op Queue</text>
          <rect class="dd-mask" x="632" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="632" y="48" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="640" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="658" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="746" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser / Client C</text>
          <text class="dd-txt-muted" x="746" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Doc State | OT/CRDT Engine |</text>
          <text class="dd-txt-muted" x="746" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pending Op Queue</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer (L7)">
          <rect class="dd-mask" x="392" y="228" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="228" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="234" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="243" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="265" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer (L7)</text>
          <text class="dd-txt-muted" x="480" y="283" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sticky sessions by doc_id</text>
          <text class="dd-wm-accent" x="560" y="290" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Collab Server 1, Collab Server 2, Collab Server N">
          <rect class="dd-mask" x="136" y="392" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="136" y="392" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="144" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="158" y="407" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="238" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server 1</text>
          <text class="dd-txt-muted" x="238" y="449" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WS Manager | OT Transform | Op</text>
          <text class="dd-txt-muted" x="238" y="462" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sequencer | Presence Mgr</text>
          <rect class="dd-mask" x="380" y="392" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="392" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="407" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="482" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server 2</text>
          <text class="dd-txt-muted" x="482" y="449" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WS Manager | OT Transform | Op</text>
          <text class="dd-txt-muted" x="482" y="462" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sequencer | Presence Mgr</text>
          <rect class="dd-mask" x="624" y="392" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="392" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="632" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="646" y="407" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="726" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server N</text>
          <text class="dd-txt-muted" x="726" y="449" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WS Manager | OT Transform | Op</text>
          <text class="dd-txt-muted" x="726" y="462" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sequencer | Presence Mgr</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Message Broker (Kafka / Redis Pub/Sub), Op Storage DB (PostgreSQL / Spa">
          <rect class="dd-mask" x="112" y="668" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="112" y="668" width="204" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="120" y="674" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="138" y="683" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="214" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Broker (Kafka /</text>
          <text class="dd-txt-ink" x="214" y="722" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Pub/Sub)</text>
          <text class="dd-txt-muted" x="214" y="740" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topics: doc.{docId}.ops,</text>
          <text class="dd-txt-muted" x="214" y="753" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">doc.{docId}.cursor</text>
          <rect class="dd-mask" x="356" y="668" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="668" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="364" y="674" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="378" y="683" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="472" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Op Storage DB (PostgreSQL /</text>
          <text class="dd-txt-ink" x="472" y="722" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Spanner)</text>
          <text class="dd-txt-muted" x="472" y="740" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">document_ops, document_snapshots,</text>
          <text class="dd-txt-muted" x="472" y="753" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">named_revisions</text>
          <rect class="dd-mask" x="628" y="684" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="628" y="684" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="636" y="690" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="654" y="699" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="736" y="721" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Snapshot Store (S3 / GCS)</text>
          <text class="dd-txt-muted" x="736" y="739" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">doc_snapshots/{docId}/{rev}.json</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Search / Analytics (Elasticsearch)">
          <rect class="dd-mask" x="376" y="832" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="832" width="204" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="838" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="847" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search / Analytics</text>
          <text class="dd-txt-ink" x="478" y="886" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Elasticsearch)</text>
          <text class="dd-txt-muted" x="478" y="904" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Full-text doc search, activity</text>
          <text class="dd-txt-muted" x="478" y="917" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">analytics</text>
        </g>
        <line class="dd-rule" x1="40" y1="964" x2="920" y2="964" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="980" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="992" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1000" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="992" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1000" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="992" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1000" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Request Flow for an Edit Operation

```html preview title="Request Flow for an Edit Operation"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Request Flow for an Edit Operation</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Interviews</p>
    <h1>Request Flow for an Edit Operation</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="20-collaborative-editor-1-1-title 20-collaborative-editor-1-1-desc">
        <title id="20-collaborative-editor-1-1-title">Request Flow for an Edit Operation</title>
        <desc id="20-collaborative-editor-1-1-desc">Steps diagram for Request Flow for an Edit Operation illustrating relationships across Client A types 'H', Local doc = 'Hello H', Collab Server: 3. Lock doc revision 4. Transform incoming op against ops since rev=42 5. A</desc>
        <defs>
          <pattern id="20-collaborative-editor-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="20-collaborative-editor-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="20-collaborative-editor-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="20-collaborative-editor-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="20-collaborative-editor-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#20-collaborative-editor-1-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="192" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="416" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="640" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="864" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="864" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="864" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client A types &#x27;H&#x27;">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="304" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="304" y1="128" x2="304" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="304" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="304" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="292" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="304" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client A types &#x27;H&#x27;</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Local doc = &#x27;Hello H&#x27;">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="528" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="528" y1="128" x2="528" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="528" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="528" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="516" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="528" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local doc = &#x27;Hello H&#x27;</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Collab Server:">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="752" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="752" y1="128" x2="752" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="752" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="752" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="740" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="752" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server:</text>
          <text class="dd-txt-muted" x="752" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">3. Lock doc revision · 4. Transform</text>
          <text class="dd-txt-muted" x="752" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">incoming op against ops since rev=…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Clients B and C receive tr…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="976" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="976" y1="128" x2="976" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="976" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="976" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="964" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="976" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clients B and C receive tr…</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

### Document Loading Flow

```
Client opens document
       |
       v
GET /v1/documents/{docId}/content
       |
       v
  API Server checks permissions
       |
       v
  Load latest snapshot (rev=500)
  + all ops from rev=500 to rev=current (e.g., rev=543)
       |
       v
  Return { snapshot, ops[], latestRev: 543 }
       |
       v
  Client replays 43 ops on top of snapshot
       |
       v
  Client opens WebSocket: ?rev=543
       |
       v
  Client is now live and synchronized
```

---

## 5. Operational Transform (OT)

### Core Concept

OT allows concurrent operations to be transformed against each other so that all clients converge to the same document state. Every operation is defined relative to a specific document state (revision). When two operations are submitted concurrently, one must be transformed to account for the other.

### Operation Types

```
Insert(pos, chars)   — insert chars at position pos
Delete(pos, count)   — delete count chars starting at pos
Retain(count)        — keep count chars unchanged (used in Delta format)
Format(pos, count, attrs) — apply formatting to range
```

### The Transform Function

The heart of OT is `transform(op1, op2) -> (op1', op2')` such that:

```
apply(apply(doc, op1), op2') == apply(apply(doc, op2), op1')
```

This is the convergence property. If it holds, all clients will reach the same state regardless of the order they apply operations.

```html preview title="OT Server Diamond vs CRDT (RGA/Yjs) Concurrent Edit Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 12.5px; line-height: 1.4;
    font-variant-numeric: tabular-nums;
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 9px; }
  .bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 7px 10px;
  }
  .grp { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .btn {
    border: 1px solid var(--border); background: var(--panel-alt); color: var(--ink);
    border-radius: 6px; padding: 4px 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;
  }
  .btn:hover { border-color: var(--accent); }
  .btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .editors {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 8px;
  }
  .ed-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px; display: flex; flex-direction: column; gap: 3px;
  }
  .ed-hdr { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; color: var(--muted); text-transform: uppercase; }
  .ed-doc { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 700; color: var(--ink); }
  .ed-op { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--muted); }
  .canvas-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  svg text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <div class="grp" role="group" aria-label="Sync engine mode">
      <button type="button" class="btn" data-mode="naive">Naive (No Transform)</button>
      <button type="button" class="btn active" data-mode="ot">OT (Server Diamond)</button>
      <button type="button" class="btn" data-mode="crdt">CRDT (RGA / Yjs)</button>
    </div>
    <div class="grp" role="group" aria-label="Concurrent edit scenarios">
      <button type="button" class="btn active" data-scen="cat">"cat" -&gt; "craot"</button>
      <button type="button" class="btn" data-scen="tie">Tie-Break "AC" -&gt; "ABXC"</button>
      <button type="button" class="btn" data-scen="del">Ins vs Del "Hello !"</button>
    </div>
    <div class="grp">
      <button type="button" class="btn" id="btn-step">Step Phase (3/3)</button>
    </div>
  </div>

  <div class="editors">
    <div class="ed-card" id="card-a">
      <div class="ed-hdr"><span>Client A (userId="alice")</span><span class="mono" id="rev-a">rev=2</span></div>
      <div class="ed-doc" id="doc-a">"craot"</div>
      <div class="ed-op" id="op-a">Local: Insert("r", pos=1)</div>
    </div>
    <div class="ed-card" id="card-b">
      <div class="ed-hdr"><span>Client B (userId="bob")</span><span class="mono" id="rev-b">rev=2</span></div>
      <div class="ed-doc" id="doc-b">"craot"</div>
      <div class="ed-op" id="op-b">Local: Insert("o", pos=2)</div>
    </div>
    <div class="ed-card" id="card-verdict">
      <div class="ed-hdr"><span>Convergence Verdict</span><span class="mono" id="verdict-tag">CONVERGED</span></div>
      <div class="ed-doc" id="verdict-main" style="font-size:13.5px;">A == B ("craot")</div>
      <div class="ed-op" id="verdict-sub">TP1 diamond satisfied</div>
    </div>
  </div>

  <div class="canvas-card">
    <svg id="ot-svg" viewBox="0 0 680 198" width="100%" height="auto" role="img" aria-label="OT convergence diamond and CRDT RGA character cell linked structure"></svg>
  </div>
</div>

<script>
(function() {
  var SCENARIOS = {
    cat: {
      base: 'cat',
      opA: { type: 'ins', pos: 1, str: 'r', label: 'Ins("r", 1)' },
      opB: { type: 'ins', pos: 2, str: 'o', label: 'Ins("o", 2)' },
      rgaCells: [
        { id: '0,S', ch: 'c', after: 'HEAD', tomb: false, origin: 'base' },
        { id: '1,A', ch: 'r', after: '0,S',  tomb: false, origin: 'A' },
        { id: '0,S2', ch: 'a', after: '0,S', tomb: false, origin: 'base' },
        { id: '1,B', ch: 'o', after: '0,S2', tomb: false, origin: 'B' },
        { id: '0,S3', ch: 't', after: '0,S2', tomb: false, origin: 'base' }
      ]
    },
    tie: {
      base: 'AC',
      opA: { type: 'ins', pos: 1, str: 'B', label: 'Ins("B", 1)' },
      opB: { type: 'ins', pos: 1, str: 'X', label: 'Ins("X", 1)' },
      rgaCells: [
        { id: '0,S', ch: 'A', after: 'HEAD', tomb: false, origin: 'base' },
        { id: '1,A', ch: 'B', after: '0,S',  tomb: false, origin: 'A' },
        { id: '1,B', ch: 'X', after: '0,S',  tomb: false, origin: 'B' },
        { id: '0,S2', ch: 'C', after: '0,S', tomb: false, origin: 'base' }
      ]
    },
    del: {
      base: 'Hello World',
      opA: { type: 'del', pos: 6, count: 5, label: 'Del(6, 5)' },
      opB: { type: 'ins', pos: 11, str: '!', label: 'Ins("!", 11)' },
      rgaCells: [
        { id: '0..5', ch: 'Hello ', after: 'HEAD', tomb: false, origin: 'base' },
        { id: '6..10', ch: 'World', after: '0..5', tomb: true,  origin: 'A-del' },
        { id: '11,B', ch: '!',      after: '6..10',tomb: false, origin: 'B' }
      ]
    }
  };

  function applyOp(str, op) {
    if (op.type === 'ins') {
      var p = Math.max(0, Math.min(str.length, op.pos));
      return str.slice(0, p) + op.str + str.slice(p);
    } else {
      var d = Math.max(0, Math.min(str.length, op.pos));
      return str.slice(0, d) + str.slice(d + op.count);
    }
  }

  // Transform(op1, op2) where op1 has higher tie-break priority (userId_A < userId_B)
  function transformPair(opA, opB) {
    var aPrime = JSON.parse(JSON.stringify(opA));
    var bPrime = JSON.parse(JSON.stringify(opB));

    if (opA.type === 'ins' && opB.type === 'ins') {
      if (opA.pos <= opB.pos) {
        bPrime.pos = opB.pos + opA.str.length;
      } else {
        aPrime.pos = opA.pos + opB.str.length;
      }
      aPrime.label = 'Ins("' + aPrime.str + '", ' + aPrime.pos + ')';
      bPrime.label = 'Ins("' + bPrime.str + '", ' + bPrime.pos + ')';
    } else if (opA.type === 'del' && opB.type === 'ins') {
      if (opB.pos <= opA.pos) {
        aPrime.pos = opA.pos + opB.str.length;
      } else if (opB.pos >= opA.pos + opA.count) {
        bPrime.pos = opB.pos - opA.count;
      } else {
        bPrime.pos = opA.pos;
      }
      aPrime.label = 'Del(' + aPrime.pos + ', ' + aPrime.count + ')';
      bPrime.label = 'Ins("' + bPrime.str + '", ' + bPrime.pos + ')';
    }
    return { aPrime: aPrime, bPrime: bPrime };
  }

  var mode = 'ot';
  var scenKey = 'cat';
  var phase = 3; // 1 = local optimistic, 2 = in-flight/transform, 3 = final settled

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function render() {
    var sc = SCENARIOS[scenKey];
    var localA = applyOp(sc.base, sc.opA);
    var localB = applyOp(sc.base, sc.opB);
    var tf = transformPair(sc.opA, sc.opB);

    var finalA, finalB, bEdgeLabel, aEdgeLabel;
    if (mode === 'naive') {
      finalA = applyOp(localA, sc.opB);
      finalB = applyOp(localB, sc.opA);
      bEdgeLabel = sc.opB.label + ' (untransformed)';
      aEdgeLabel = sc.opA.label + ' (untransformed)';
    } else {
      finalA = applyOp(localA, tf.bPrime);
      finalB = applyOp(localB, tf.aPrime);
      bEdgeLabel = "opB' = " + tf.bPrime.label;
      aEdgeLabel = "opA' = " + tf.aPrime.label;
    }

    var shownA = phase === 1 ? localA : (phase === 2 ? localA : finalA);
    var shownB = phase === 1 ? localB : (phase === 2 ? localB : finalB);
    var converged = finalA === finalB;

    document.getElementById('btn-step').textContent = 'Step Phase (' + phase + '/3)';
    document.getElementById('rev-a').textContent = mode === 'crdt' ? 'clock=2' : ('rev=' + (phase === 3 ? 2 : 1));
    document.getElementById('rev-b').textContent = mode === 'crdt' ? 'clock=2' : ('rev=' + (phase === 3 ? 2 : 0));
    document.getElementById('doc-a').textContent = '"' + shownA + '"';
    document.getElementById('doc-b').textContent = '"' + shownB + '"';
    document.getElementById('op-a').textContent = '1st: ' + sc.opA.label + (phase === 3 ? (' -> 2nd: ' + (mode === 'crdt' ? 'merge(B)' : bEdgeLabel)) : '');
    document.getElementById('op-b').textContent = '1st: ' + sc.opB.label + (phase === 3 ? (' -> 2nd: ' + (mode === 'crdt' ? 'merge(A)' : aEdgeLabel)) : '');

    var vCard = document.getElementById('card-verdict');
    var vTag = document.getElementById('verdict-tag');
    var vMain = document.getElementById('verdict-main');
    var vSub = document.getElementById('verdict-sub');

    if (phase < 3) {
      vTag.textContent = 'IN FLIGHT';
      vTag.style.color = 'var(--warn)';
      vCard.style.borderColor = 'var(--warn)';
      vMain.textContent = 'A="' + shownA + '" vs B="' + shownB + '"';
      vSub.textContent = phase === 1 ? 'Optimistic 0ms local apply; ops sent over WS' : 'Transforming concurrent ops against pending queue';
    } else if (converged) {
      vTag.textContent = 'CONVERGED';
      vTag.style.color = 'var(--good)';
      vCard.style.borderColor = 'var(--good)';
      vMain.textContent = 'A == B ("' + finalA + '")';
      vSub.textContent = mode === 'crdt' ? 'Commutative RGA ID sort + tombstone retention' : 'TP1 holds: apply(doc,A)+B\' == apply(doc,B)+A\'';
    } else {
      vTag.textContent = 'DIVERGED!';
      vTag.style.color = 'var(--bad)';
      vCard.style.borderColor = 'var(--bad)';
      vMain.textContent = '"' + finalA + '" != "' + finalB + '"';
      vSub.textContent = 'Stale indices corrupted state without OT/CRDT!';
    }

    var svg = document.getElementById('ot-svg');
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var defs = el('defs', {});
    var mk = el('marker', { id: 'arw', viewBox: '0 0 8 8', refX: '7', refY: '4', markerWidth: '6', markerHeight: '6', orient: 'auto' });
    mk.appendChild(el('path', { d: 'M0,1 L7,4 L0,7 Z', fill: 'var(--muted)' }));
    defs.appendChild(mk);
    svg.appendChild(defs);

    if (mode !== 'crdt') {
      // Draw TP1 Diamond Diagram
      // Top S0: (340, 26), Left SA: (135, 99), Right SB: (545, 99), Bottom: (340, 172)
      function nodeBox(cx, cy, w, title, val, strokeCol) {
        svg.appendChild(el('rect', {
          x: cx - w / 2, y: cy - 20, width: w, height: 40, rx: 7,
          fill: 'var(--panel-alt)', stroke: strokeCol || 'var(--border)', 'stroke-width': '1.5'
        }));
        svg.appendChild(el('text', { x: cx, y: cy - 5, 'text-anchor': 'middle', 'font-size': '9.8', 'font-weight': '700', fill: 'var(--muted)' }, title));
        svg.appendChild(el('text', { x: cx, y: cy + 12, 'text-anchor': 'middle', 'font-size': '12', 'font-weight': '700', class: 'mono', fill: 'var(--ink)' }, val));
      }

      nodeBox(340, 26, 150, 'Initial State (rev=0)', '"' + sc.base + '"', 'var(--accent)');

      // Top -> Left & Top -> Right arrows
      svg.appendChild(el('line', { x1: 265, y1: 36, x2: 175, y2: 75, stroke: 'var(--muted)', 'stroke-width': '1.6', 'marker-end': 'url(#arw)' }));
      svg.appendChild(el('text', { x: 196, y: 51, 'text-anchor': 'end', 'font-size': '10.5', class: 'mono', fill: 'var(--ink)', 'font-weight': '600' }, sc.opA.label));

      svg.appendChild(el('line', { x1: 415, y1: 36, x2: 505, y2: 75, stroke: 'var(--muted)', 'stroke-width': '1.6', 'marker-end': 'url(#arw)' }));
      svg.appendChild(el('text', { x: 484, y: 51, 'text-anchor': 'start', 'font-size': '10.5', class: 'mono', fill: 'var(--ink)', 'font-weight': '600' }, sc.opB.label));

      nodeBox(135, 99, 162, 'Client A Optimistic', '"' + localA + '"', phase >= 1 ? 'var(--accent)' : 'var(--border)');
      nodeBox(545, 99, 162, 'Client B Optimistic', '"' + localB + '"', phase >= 1 ? 'var(--accent)' : 'var(--border)');

      var bottomOpac = phase >= 2 ? '1' : '0.28';
      var gBot = el('g', { opacity: bottomOpac });
      var botCol = converged ? 'var(--good)' : 'var(--bad)';

      gBot.appendChild(el('line', { x1: 175, y1: 121, x2: 262, y2: 158, stroke: botCol, 'stroke-width': '1.6', 'marker-end': 'url(#arw)' }));
      gBot.appendChild(el('text', { x: 194, y: 151, 'text-anchor': 'end', 'font-size': '10.5', class: 'mono', fill: botCol, 'font-weight': '700' }, bEdgeLabel));

      gBot.appendChild(el('line', { x1: 505, y1: 121, x2: 418, y2: 158, stroke: botCol, 'stroke-width': '1.6', 'marker-end': 'url(#arw)' }));
      gBot.appendChild(el('text', { x: 486, y: 151, 'text-anchor': 'start', 'font-size': '10.5', class: 'mono', fill: botCol, 'font-weight': '700' }, aEdgeLabel));
      svg.appendChild(gBot);

      if (phase === 3) {
        var finalTxt = converged ? ('"' + finalA + '"') : ('A:"' + finalA + '" != B:"' + finalB + '"');
        nodeBox(340, 172, 236, converged ? 'Converged State (rev=2)' : 'Diverged Replicas!', finalTxt, botCol);
      } else {
        nodeBox(340, 172, 210, 'Pending Cross-Apply...', 'click Step Phase', 'var(--border)');
      }
    } else {
      // Draw CRDT RGA Linked Array with Immutable IDs + Tombstones
      svg.appendChild(el('text', { x: 14, y: 20, 'font-size': '11', 'font-weight': '700', fill: 'var(--muted)' },
        'CRDT RGA / YATA SEQUENCE: Immutable (clock, siteId) IDs + left-origin pointers eliminate index shifting'));

      var cells = sc.rgaCells;
      var totalW = 652;
      var gap = 12;
      var cw = Math.min(118, (totalW - gap * (cells.length - 1)) / cells.length);
      var startX = (680 - (cw * cells.length + gap * (cells.length - 1))) / 2;

      cells.forEach(function(c, i) {
        var x = startX + i * (cw + gap);
        var y = 42;
        var stroke = c.tomb ? 'var(--bad)' : (c.origin === 'A' ? 'var(--accent)' : (c.origin === 'B' ? 'var(--good)' : 'var(--border)'));

        svg.appendChild(el('rect', {
          x: x, y: y, width: cw, height: 92, rx: 8,
          fill: 'var(--panel-alt)', stroke: stroke,
          'stroke-width': c.origin === 'base' ? '1.2' : '1.8',
          'stroke-dasharray': c.tomb ? '4,3' : 'none'
        }));

        svg.appendChild(el('text', {
          x: x + cw / 2, y: y + 18, 'text-anchor': 'middle', 'font-size': '9.8', class: 'mono', fill: 'var(--muted)'
        }, 'id:(' + c.id + ')'));

        var chText = el('text', {
          x: x + cw / 2, y: y + 50, 'text-anchor': 'middle', 'font-size': '16', 'font-weight': '700', class: 'mono',
          fill: c.tomb ? 'var(--bad)' : 'var(--ink)'
        }, '"' + c.ch + '"');
        if (c.tomb) chText.setAttribute('text-decoration', 'line-through');
        svg.appendChild(chText);

        svg.appendChild(el('text', {
          x: x + cw / 2, y: y + 70, 'text-anchor': 'middle', 'font-size': '9.5', class: 'mono', fill: 'var(--muted)'
        }, 'after:' + c.after));

        svg.appendChild(el('text', {
          x: x + cw / 2, y: y + 84, 'text-anchor': 'middle', 'font-size': '9.5', 'font-weight': '700',
          fill: c.tomb ? 'var(--bad)' : 'var(--good)'
        }, c.tomb ? 'TOMBSTONE' : 'VISIBLE'));

        if (i < cells.length - 1) {
          svg.appendChild(el('line', {
            x1: x + cw + 1, y1: y + 46, x2: x + cw + gap - 2, y2: y + 46,
            stroke: 'var(--muted)', 'stroke-width': '1.4', 'marker-end': 'url(#arw)'
          }));
        }
      });

      svg.appendChild(el('text', {
        x: 340, y: 164, 'text-anchor': 'middle', 'font-size': '11.5', class: 'mono', fill: 'var(--ink)', 'font-weight': '600'
      }, 'Visible Readout (skip tombstones): "' + finalA + '"  |  merge(A, B) == merge(B, A) without central server'));
      svg.appendChild(el('text', {
        x: 340, y: 183, 'text-anchor': 'middle', 'font-size': '10.5', fill: 'var(--muted)'
      }, 'Same left-origin siblings tie-break deterministically by siteId (A < B), keeping all peers identical.'));
    }
  }

  document.querySelectorAll('[data-mode]').forEach(function(b) {
    b.addEventListener('click', function() {
      document.querySelectorAll('[data-mode]').forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active');
      mode = b.getAttribute('data-mode');
      phase = 3;
      render();
    });
  });

  document.querySelectorAll('[data-scen]').forEach(function(b) {
    b.addEventListener('click', function() {
      document.querySelectorAll('[data-scen]').forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active');
      scenKey = b.getAttribute('data-scen');
      phase = 3;
      render();
    });
  });

  document.getElementById('btn-step').addEventListener('click', function() {
    phase = (phase % 3) + 1;
    render();
  });

  render();
})();
</script>
</body>
</html>
```

#### Example: Two Concurrent Inserts

```
Initial document:  "AC"
                    01   (positions)

Client A: Insert("B", pos=1)   -- wants to insert B between A and C
Client B: Insert("X", pos=1)   -- wants to insert X between A and C

Without transform, both clients sending their raw ops would produce:
  Client A applies A then B: "AC" -> "ABC" -> "AXBC"   (applies B's op at pos=1 on "ABC")
  Client B applies B then A: "AC" -> "AXC" -> "ABXC"   (applies A's op at pos=1 on "AXC")

These diverge! "AXBC" != "ABXC"
```

The transform function must produce consistent results:

```
transform(Insert("B", pos=1), Insert("X", pos=1)):
  -> Tie-break: suppose User A wins over User B (userId_A < userId_B),
     so A's character ("B") precedes B's character ("X"):
     op1' = Insert("B", pos=1)   -- A stays at pos=1 (inserted before X)
     op2' = Insert("X", pos=2)   -- B shifts right by len("B")=1 because B was inserted at 1

Result (both application orders converge to "ABXC"):
  Client A (op1 then op2'): "AC" -> Insert("B", pos=1) -> "ABC" -> Insert("X", pos=2) -> "ABXC"
  Client B (op2 then op1'): "AC" -> Insert("X", pos=1) -> "AXC" -> Insert("B", pos=1) -> "ABXC"
```

Implementation in Python:

```python
def transform_insert_insert(op1, op2):
    """
    op1 = Insert(pos=p1, chars=c1)
    op2 = Insert(pos=p2, chars=c2)
    Returns (op1', op2') such that they can be applied in either order.
    """
    p1, c1 = op1.pos, op1.chars
    p2, c2 = op2.pos, op2.chars

    if p1 < p2:
        # op1 inserts before op2's position; op2 must shift right by len(c1)
        op1_prime = Insert(p1, c1)               # unchanged
        op2_prime = Insert(p2 + len(c1), c2)     # shifted right
    elif p1 > p2:
        # op2 inserts before op1's position; op1 must shift right by len(c2)
        op1_prime = Insert(p1 + len(c2), c1)     # shifted right
        op2_prime = Insert(p2, c2)               # unchanged
    else:
        # Same position: use tie-breaking rule (e.g., lexicographic userId)
        # Convention: op1 wins if userId_A < userId_B
        if user_a < user_b:
            op1_prime = Insert(p1, c1)           # unchanged
            op2_prime = Insert(p2 + len(c1), c2) # B shifts right
        else:
            op1_prime = Insert(p1 + len(c2), c1) # A shifts right
            op2_prime = Insert(p2, c2)           # unchanged

    return op1_prime, op2_prime
```

#### Example: Insert vs Delete

```
Initial document:  "Hello World"
                    01234567890

Client A: Insert("!", pos=11)   -- appends "!"
Client B: Delete(pos=6, count=5) -- deletes "World"

After Client A's op, Client B's delete should still delete "World":
  transform(Delete(6,5), Insert(11,"!")):
    Insert is at pos=11 which is >= 6+5=11 (boundary)
    -> Delete position unchanged: Delete(6, 5)

After Client B's op, Client A's insert needs adjustment:
  transform(Insert(11,"!"), Delete(6,5)):
    Insert pos=11 is after Delete start=6
    11 >= 6: shift left by min(count, pos-start) = min(5, 11-6) = 5
    -> Insert(11-5, "!") = Insert(6, "!")

Result on both clients:
  "Hello World" -> delete "World" -> "Hello " -> insert "!" at 6 -> "Hello !"
  "Hello World" -> insert "!" at 11 -> "Hello World!" -> delete "World" -> "Hello !"
```

### Server-Canonical Ordering (Jupiter Protocol)

Google Docs uses a client-server OT architecture based on the Jupiter protocol:

```
+----------+                                    +----------+
|  Client  |                                    |  Server  |
|          |                                    |          |
| State:   |                                    | State:   |
|  doc_c   |                                    |  doc_s   |
|  rev=n   |                                    |  rev=n   |
|          |                                    |          |
|   user   |                                    |          |
|  types   |                                    |          |
|          |                                    |          |
| op_c     |-------- Send(op_c, clientRev=n) -->|          |
| (insert  |                                    | Receive  |
|  "A"     |                                    | op_c     |
|  at 5)   |                                    |          |
|          |                                    | Meanwhile|
|          |<------- Broadcast(op_s, rev=n+1) --| server   |
|          |         (another user's op)        | got op_s |
|          |                                    | from B   |
|          |                                    |          |
| Client   |                                    | Server   |
| receives |                                    | receives |
| op_s     |                                    | op_c     |
|          |                                    |          |
| Must     |                                    | Must     |
| transform|                                    | transform|
| op_s     |                                    | op_c     |
| against  |                                    | against  |
| pending  |                                    | op_s     |
| op_c     |                                    | (op_c was|
|          |                                    | based on |
|          |                                    | old rev) |
```

The server is the single source of truth for operation ordering. Every op gets a global sequence number. Clients must transform incoming server ops against their own pending (unacknowledged) operations.

```
Client-side algorithm:

pending_ops = []          # ops sent but not yet acked
server_rev  = 42          # last rev received from server

function sendOp(op):
    op.clientRev = server_rev
    pending_ops.append(op)
    ws.send(op)

function onServerOp(serverOp, newRev):
    # Transform serverOp against all pending ops
    transformed = serverOp
    for i, pending in enumerate(pending_ops):
        pending_ops[i], transformed = transform(pending, transformed)
    # Apply transformed serverOp to local doc
    applyToDoc(transformed)
    server_rev = newRev

function onAck(newRev):
    pending_ops.pop(0)   # oldest pending op was acknowledged
    server_rev = newRev
```

---

## 6. CRDT: Conflict-free Replicated Data Types

### Core Concept

CRDTs are data structures that can be replicated across multiple nodes and merged without conflicts. No central server is needed for convergence. Every merge is commutative, associative, and idempotent.

```
Property         | Meaning
-----------------|------------------------------------------------------------
Commutative      | merge(A, B) == merge(B, A)  — order doesn't matter
Associative      | merge(merge(A,B), C) == merge(A, merge(B,C))
Idempotent       | merge(A, A) == A  — applying same op twice is safe
```

### CRDT Types for Text Editing

#### RGA (Replicated Growable Array)

Each character is assigned a unique, immutable identifier. Instead of positions (which shift), characters reference their left neighbor by ID.

```
Insert "H" after START  -> { id: (t=1, uid=A), char: "H", after: START }
Insert "i" after (1,A)  -> { id: (t=2, uid=A), char: "i", after: (1,A) }
Insert "!" after (2,A)  -> { id: (t=3, uid=A), char: "!", after: (2,A) }

Document: H(1,A) -> i(2,A) -> !(3,A)  =>  "Hi!"

Concurrent insert "." at same position as "!":
User B: Insert "." after (2,A) -> { id: (t=3, uid=B), char: ".", after: (2,A) }

Both (3,A) and (3,B) have after=(2,A), same position.
Tie-break by uid: A > B lexicographically, so A's "!" comes first.
Result: H -> i -> ! -> .  =>  "Hi!."   (same on all clients)
```

#### Yjs (YATA Algorithm)

Yjs is the most widely-used CRDT library. It uses YATA (Yet Another Transformation Approach), an RGA variant optimized for text. Key features:

```
- O(1) amortized insertion (uses doubly-linked list + skip list)
- Structural sharing for efficient snapshots
- Awareness protocol built in (cursor positions as CRDT)
- Works with ProseMirror, CodeMirror, Monaco, Quill
```

#### Logoot / LSEQ

Instead of relative positions (RGA), Logoot assigns a globally unique fractional position to each character. Positions are fractions between 0 and 1:

```
"AC"   ->   A(0.25)  C(0.75)

Insert B between A and C:
  User A: B gets position 0.5   -> A(0.25) B(0.5) C(0.75)
  User B concurrent insert of X:
    X also gets a position between 0.25 and 0.75, e.g., X(0.375)

Both clients can sort by position to get consistent order:
  A(0.25) X(0.375) B(0.5) C(0.75)  ->  "AXBC"
```

Problem: positions grow unboundedly with many insertions. LSEQ uses a variable-depth tree to manage this.

### CRDT Advantages and Disadvantages

```
Advantages:
  + No central server required for convergence
  + Natural offline support: merge on reconnect
  + Peer-to-peer architectures possible
  + No transform function needed (no OT cp2 requirement)

Disadvantages:
  - Larger metadata overhead per character (unique IDs)
  - Tombstones for deletes consume memory
  - Garbage collection is complex
  - Some CRDT types produce non-intuitive merge results
    (e.g., interleaving concurrent inserts)
  - Undo/redo is harder to implement correctly
```

---

## 7. OT vs CRDT Decision Matrix

| Dimension                | Operational Transform (OT)        | CRDT (e.g., Yjs)                     |
| ------------------------ | --------------------------------- | ------------------------------------ |
| Server requirement       | Central server REQUIRED           | Can work P2P or server-assisted      |
| Complexity of core logic | High (transform function is hard) | Medium (data structure complexity)   |
| Merge correctness        | Correct if cp2 property holds     | Provably correct by construction     |
| Metadata overhead        | Low (ops are compact)             | Higher (each char has unique ID)     |
| Undo/redo                | Straightforward (invert op)       | Complex (requires extra bookkeeping) |
| Offline support          | Harder (need server to transform) | Natural (merge on reconnect)         |
| Adoption                 | Google Docs, Quip, CKEditor       | Notion, Linear, Figma, VS Code       |
| Performance (large docs) | Good (ops are small deltas)       | Can degrade without GC               |
| Rich text support        | Well-studied (Delta format)       | Excellent (Yjs Y.XmlFragment)        |
| Network partitions       | Must buffer and retry             | Naturally handles disconnections     |

### When to Choose OT

```
Choose OT when:
  - You have a central server and always-online requirement
  - You need very low metadata overhead
  - Your team has deep OT expertise (or uses an OT library)
  - You want simpler undo/redo semantics
  - Building something like Google Docs (client-server model)
```

### When to Choose CRDT

```
Choose CRDT when:
  - Offline-first is a primary requirement
  - You want P2P collaboration (no server roundtrip)
  - You're building local-first software (CRDTs + sync on demand)
  - You want provable convergence without implementing transform
  - Building something like Figma, Linear, or a multiplayer game
```

### Google Docs' Actual Approach

Google Docs uses OT with a central server based on the Jupiter protocol. Key aspects:

```
1. Central server assigns global revision numbers
2. Server transforms and sequences all operations
3. Clients have one pending op at a time (simplified OT)
4. Client can "pipeline" (send next op before ack) with care
5. Server uses document-level locks (one shard = one doc)
6. In practice: 1 server process owns all sessions for a doc
```

---

## 8. Real-time Sync Protocol

### WebSocket Connection Management

```html preview title="WebSocket Connection Management"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WebSocket Connection Management</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>WebSocket Connection Management</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 564" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="20-collaborative-editor-2-2-title 20-collaborative-editor-2-2-desc">
        <title id="20-collaborative-editor-2-2-title">WebSocket Connection Management</title>
        <desc id="20-collaborative-editor-2-2-desc">Sequence diagram for WebSocket Connection Management illustrating relationships across Client, Load Balancer (sticky), Collab Server.</desc>
        <defs>
          <pattern id="20-collaborative-editor-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="20-collaborative-editor-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="20-collaborative-editor-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="20-collaborative-editor-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="20-collaborative-editor-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#20-collaborative-editor-2-2-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="262" y1="108" x2="262" y2="488" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="458" y1="108" x2="458" y2="488" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="654" y1="108" x2="654" y2="488" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to Load Balancer">
          <line class="dd-line-link" x1="262" y1="152" x2="458" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow-link)"/>
          <rect class="dd-mask" x="298" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP UPGRADE TO WEB…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Load Balancer to Collab Server">
          <line class="dd-line-muted" x1="458" y1="200" x2="654" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow)"/>
          <rect class="dd-mask" x="494" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="556" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ROUTE TO SERVER WIT…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Collab Server to Client">
          <line class="dd-line-muted" x1="654" y1="248" x2="262" y2="248" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#20-collaborative-editor-2-2-arrow)"/>
          <rect class="dd-mask" x="320" y="229" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="360" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WS CONNECTED</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Client to Collab Server">
          <line class="dd-line-link" x1="262" y1="296" x2="654" y2="296" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow-link)"/>
          <rect class="dd-mask" x="298" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="286" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SEND {TYPE: &quot;JOIN&quot;,…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Collab Server to Client">
          <line class="dd-line-muted" x1="654" y1="344" x2="262" y2="344" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#20-collaborative-editor-2-2-arrow)"/>
          <rect class="dd-mask" x="298" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="360" y="334" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">{TYPE: &quot;WELCOME&quot;, U…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Client to Collab Server">
          <line class="dd-line-link" x1="262" y1="392" x2="654" y2="392" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow-link)"/>
          <rect class="dd-mask" x="298" y="373" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="382" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HEARTBEAT PING (EVE…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Collab Server to Client">
          <line class="dd-line-accent" x1="654" y1="440" x2="262" y2="440" stroke="#bf4520" stroke-width="1.4" marker-end="url(#20-collaborative-editor-2-2-arrow-accent)"/>
          <rect class="dd-mask" x="342" y="421" width="36" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="360" y="430" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PONG</text>
        </g>
        <rect class="dd-mask" x="192" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="192" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="200" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="216" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="262" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <rect class="dd-mask" x="388" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="388" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="396" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="410" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="458" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        <text class="dd-txt-muted" x="458" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sticky</text>
        <rect class="dd-mask" x="584" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="584" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="592" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="606" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="654" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server</text>
        <line class="dd-rule" x1="40" y1="512" x2="920" y2="512" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="528" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="544" x2="68" y2="544" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="547" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="544" x2="212" y2="544" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#20-collaborative-editor-2-2-arrow)"/>
        <text class="dd-txt-muted" x="220" y="547" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="544" x2="352" y2="544" stroke="#bf4520" stroke-width="1.4" marker-end="url(#20-collaborative-editor-2-2-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="547" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Connection Affinity and Fan-out

A single document's WebSocket connections must all route to the same server (or servers that share state via pub/sub):

```
Option A: Single-server per document (simple)
+-----------------------------------+
|         Load Balancer             |
|    Hash(docId) -> Server index    |
+-----+------------+----------------+
      |            |
+-----v--+    +----v---+
| Server |    | Server |
|  S1    |    |  S2    |
| Docs:  |    | Docs:  |
| A,B,C  |    | D,E,F  |
+--------+    +--------+

Problem: If S1 has a hot doc (thousands of editors), S1 is overloaded.

Option B: Pub/Sub fan-out (scalable)
+----------+    +----------+    +----------+
| Server 1 |    | Server 2 |    | Server 3 |
| (ws A,B) |    | (ws C,D) |    | (ws E,F) |
+----+-----+    +----+-----+    +----+-----+
     |               |               |
     |    Subscribe to doc.{docId}   |
     +---------------+---------------+
                     |
              +------v------+
              | Redis PubSub|
              |  or Kafka   |
              |             |
              | When S1     |
              | applies op  |
              | -> publish  |
              |   to topic  |
              | S2, S3 fan  |
              |   out to    |
              |   their WS  |
              +-------------+
```

### Reconnection and Gap Fill

```
Client disconnects at rev=200, reconnects at rev=215.

Case 1: Gap is small (< 100 ops)
  Server queries: SELECT * FROM document_ops WHERE doc_id=X AND rev > 200
  Sends ops 201..215 over WebSocket
  Client replays ops on its state

Case 2: Gap is large (> 100 ops) or client was offline for days
  Server sends latest snapshot (e.g., rev=500)
  Client discards local state, rebuilds from snapshot
  Any local pending ops must be re-transformed or discarded
  (in practice: warn user "document was reset due to long offline period")

Case 3: Client has pending ops from before disconnect
  Client retains pending ops in localStorage
  On reconnect, client re-sends pending ops with original clientRev
  Server transforms them against everything that happened since clientRev
  Server acks with new server revs
```

---

## 9. Conflict Resolution with Concrete Examples

### Scenario 1: Concurrent Inserts (Index Shift & Tie-Breaking)

```
Initial document (rev=0): "cat"
                           012

User A submits: op_A = Insert("r", pos=1, clientRev=0)  -- locally: "cat" -> "crat"
User B submits: op_B = Insert("o", pos=2, clientRev=0)  -- locally: "cat" -> "caot"

Both operations are generated concurrently against rev=0. Server receives A's op first.

1. Server processes User A's op (clientRev=0 == serverRev=0):
   - No intervening ops to transform against.
   - Apply Insert("r", pos=1) to "cat" -> "crat" (rev=1).
   - Send ack(rev=1) to Client A; broadcast Insert("r", pos=1, rev=1) to Client B.

2. Server processes User B's op (clientRev=0 < serverRev=1):
   - Transform op_B = Insert("o", pos=2) against rev=1 op Insert("r", pos=1):
     Since pos_B (2) > pos_A (1), B's insertion index shifts right by len("r") = 1:
     op_B' = Insert("o", pos=3)
   - Apply Insert("o", pos=3) to "crat" (0:'c', 1:'r', 2:'a', 3:'t') -> "craot" (rev=2).
   - Send ack(rev=2) to Client B; broadcast Insert("o", pos=3, rev=2) to Client A.

3. Client A convergence:
   - Local state after optimistic apply: "crat", pending = [Insert("r", pos=1)].
   - Receives ack(rev=1) -> pending = [].
   - Receives broadcast Insert("o", pos=3, rev=2) -> applies to "crat" -> "craot".

4. Client B convergence:
   - Local state after optimistic apply: "caot", pending = [Insert("o", pos=2)].
   - Receives broadcast Insert("r", pos=1, rev=1) before its own ack:
     transform(pending=Insert("o", pos=2), server=Insert("r", pos=1))
       -> pending' = Insert("o", pos=3)
       -> server'  = Insert("r", pos=1)
   - Applies server' = Insert("r", pos=1) to "caot" (0:'c', 1:'a', 2:'o', 3:'t') -> "craot".
   - Receives ack(rev=2) -> pops pending', pending = [].

All replicas (Server, Client A, Client B) converge to "craot" at rev=2.

Same-position note: If both users had inserted at pos=1 (op_A = Insert("r", 1),
op_B = Insert("o", 1)) with deterministic tie-break userId_A < userId_B, the server
transforms op_B to Insert("o", pos=2) ("crat" -> "croat") while Client B transforms
incoming op_A to Insert("r", pos=1) ("coat" -> "croat"), again converging identically.
```

### Scenario 2: Insert Then Delete Overlap

```
Initial document: "Hello World"
                   01234567890

User A: Delete(6, 5)   -- deletes "World"  -> "Hello "
User B: Insert("!", 11) -- appends "!"     -> "Hello World!"

Server receives A's delete first (rev=1):
  Apply: "Hello World" -> "Hello "
  Broadcast to B.

Server receives B's insert (clientRev=0):
  Transform Insert(11,"!") against Delete(6,5):
    Insert pos=11. Delete covers [6..10].
    pos 11 > 6+5=11 (exactly at boundary)
    Chars deleted before insert pos: min(5, 11-6) = 5
    Transformed insert pos: 11 - 5 = 6
  Apply Insert("!",6) to "Hello ": "Hello !"

Client B already applied Insert("!",11) locally -> "Hello World!"
Receives server broadcast of Delete(6,5):
  Must transform Delete(6,5) against pending Insert("!",11):
    Insert at 11 > Delete end 11, so delete is unaffected.
    Transformed: Delete(6,5) unchanged.
  Apply Delete(6,5) to "Hello World!": "Hello !"

Both clients converge to: "Hello !"
```

### Scenario 3: Formatting Conflict

```
Initial: "hello" with no formatting

User A: Bold positions [0,5)    -- bolds "hello"
User B: Color positions [2,5) red -- colors "llo" red

Both are non-destructive attribute operations.
They can be merged by union of attributes:

Result: "he" is bold, "llo" is bold AND red.

Most editors handle this with a "last-writer-wins" per attribute key.
Since "bold" and "color" are different keys, no conflict.
If both users tried to set different colors, last write wins per server ordering.
```

---

## 10. Cursor and Selection Presence

### Presence Protocol

Cursors are ephemeral (not part of the persistent document) but must be kept synchronized. They use a separate lightweight channel.

```
Client sends cursor update on every cursor move:
{
  "type": "cursor",
  "clientId": "abc-123",
  "selection": {
    "anchor": 42,   // start of selection (or cursor position if no selection)
    "head": 55      // end of selection (== anchor for cursor with no selection)
  },
  "timestamp": 1709500000000
}

Server:
  1. Receives cursor update
  2. Stores in Redis (TTL = 30 seconds, refreshed on each update)
  3. Broadcasts to all other clients in same document session
  4. Does NOT persist to database (ephemeral)

Other clients receive:
{
  "type": "cursor",
  "userId": "user-789",
  "displayName": "Alice",
  "color": "#FF5733",      // assigned on join, stable per session
  "selection": { "anchor": 42, "head": 55 }
}
```

### Cursor Position Adjustment After Remote Op

When a remote operation is applied, all locally-tracked cursor positions (including other users' cursors) must be updated:

```python
def adjust_cursor_for_op(cursor_pos, op):
    """
    Adjust a cursor position after applying an operation.
    """
    if op.type == "insert":
        if cursor_pos > op.pos:
            return cursor_pos + len(op.chars)
        elif cursor_pos == op.pos:
            # Cursor is exactly at insert position.
            # Convention: cursor stays put (insert appears before cursor).
            return cursor_pos
        else:
            return cursor_pos
    elif op.type == "delete":
        if cursor_pos <= op.pos:
            return cursor_pos
        elif cursor_pos <= op.pos + op.count:
            # Cursor was inside deleted range; move to start of deletion.
            return op.pos
        else:
            return cursor_pos - op.count
    return cursor_pos
```

### Presence Architecture

```
+----------+         +---------------+        +----------+
| Client A |         | Collab Server |        | Client B |
|          |         |               |        |          |
| User moves|        |               |        |          |
| cursor   |-------->| Receive cursor|        |          |
|          | WS msg  | update from A |        |          |
|          |         |               |        |          |
|          |         | Publish to    |        |          |
|          |         | Redis:        |        |          |
|          |         | presence:docX |        |          |
|          |         |   -> A@pos42  |        |          |
|          |         |               |        |          |
|          |         | Fan-out to    |------->| Receive  |
|          |         | all sessions  | WS msg | cursor   |
|          |         | for docX      |        | from A   |
|          |         |               |        | at pos42 |
|          |         |               |        |          |
|          |         +---------------+        | Display  |
|          |                                  | A's      |
|          |                                  | cursor   |

Redis presence store:
  Key: presence:{docId}
  Type: Hash
  Fields: {clientId} -> { userId, pos, timestamp, color }
  TTL: 60 seconds (refreshed by heartbeat)
```

### Heartbeat and Timeout

```
Client sends heartbeat every 15 seconds:
  { "type": "ping" }

Server responds:
  { "type": "pong" }

Server also broadcasts presence list every 30 seconds to all clients.

If a client is not seen for 60 seconds:
  Remove from presence:docId hash
  Broadcast { "type": "user_left", "userId": "..." } to remaining clients
```

---

## 11. Document Versioning and Revision History

### Automatic vs Named Revisions

```
Auto-save revisions (system creates):
  - Every N operations (e.g., N=100)
  - Every M minutes of activity (e.g., M=5)
  - On document close / all editors disconnect

Named revisions (user creates):
  - User explicitly clicks "Save version"
  - Before risky bulk edits
  - These are kept indefinitely; auto-revisions are pruned after 30 days
```

### Storage Strategy: Append-Only Log + Snapshots

```
                   Ops log (append-only)
Rev:  1   2   3 ... 100  101 ... 200  201 ... 300  301 ... current
      |               |               |               |
      |               |               |               |
    Snap            Snap            Snap            Snap
   (rev=0)        (rev=100)      (rev=200)       (rev=300)

To get document at rev=250:
  1. Load snapshot at rev=200 (nearest before 250)
  2. Replay ops 201..250 on top of snapshot
  3. Return result

To show diff between rev=100 and rev=300:
  1. Materialize doc at rev=100 (from snapshot)
  2. Materialize doc at rev=300 (from snapshot)
  3. Compute text diff (Myers algorithm)
  4. Return unified diff format

Snapshot trigger:
  - Every 100 ops: create snapshot
  - Background job: take snapshot, store in S3
  - Update document_snapshots table
```

### Revision History UI Data

```
GET /v1/documents/{docId}/revisions

Response:
{
  "revisions": [
    {
      "revisionId": "rev-uuid-1",
      "rev": 543,
      "name": "Final version",       // user-named
      "isAuto": false,
      "createdAt": "2024-01-15T10:30:00Z",
      "createdBy": { "userId": "...", "displayName": "Alice" },
      "wordCount": 1250,
      "charCount": 7500
    },
    {
      "revisionId": "rev-uuid-2",
      "rev": 501,
      "name": null,                  // auto revision
      "isAuto": true,
      "createdAt": "2024-01-15T09:00:00Z",
      "createdBy": null,
      ...
    }
  ]
}
```

---

## 12. Undo/Redo in Collaborative Context

### The Problem

In a single-user editor, undo reverts the last action. In a collaborative editor, this gets complicated:

```
State:  "Hello"

User A types " World"   -> "Hello World"
User B types "!"        -> "Hello World!"

User A presses Ctrl+Z (undo).

What should happen?
  Option 1: Undo A's last op " World" -> "Hello!"   (B's "!" stays)
  Option 2: Undo the last op in global order -> undoes "!" (wrong! undoes B's work)

Correct behavior: Each user has their OWN undo stack.
  User A's undo should only undo User A's operations.
  User B's "!" should remain.
```

### Per-User Undo Stacks

```
Each user maintains:
  undoStack: [op1, op2, op3]   // ops they've performed, most recent last
  redoStack: [op4, op5]        // ops they've undone

When user presses Ctrl+Z:
  1. Pop op3 from undoStack
  2. Compute inverse of op3 (e.g., Insert becomes Delete, and vice versa)
  3. The inverse op must be transformed against ALL ops that have happened
     since op3 was applied (including other users' ops)
  4. Submit the transformed inverse as a new operation
  5. Push op3 to redoStack

Why transform the inverse?
  If User A inserted "World" at pos=6 (rev=10),
  and since then User B inserted "!" at pos=11 (rev=11),
  the inverse of A's op is Delete("World", pos=6, count=5).
  But this must be transformed against B's Insert("!",11):
    Insert is after Delete end -> Delete is unaffected.
  Submit Delete("World",6,5) -> "Hello!"
```

### Undo Stack Pruning

Over time, the undo stack accumulates many ops. If User B has made 1000 changes since User A's oldest undoable op, transforming becomes expensive. Solutions:

```
1. Limit undo history depth (e.g., 200 ops per user)
2. Mark ops as "un-undoable" if they've been transformed too many times
3. Use OT-based selective undo libraries (e.g., "any-undo" papers)
4. CRDT approach: inverse ops are first-class, no transform needed
   (Yjs implements this via undoManager that tracks origin)
```

---

## 13. Permission Model

### Roles

```
+----------+----------+-------------------+------------------------+
| Role     | View Doc | Comment on Doc    | Edit Doc Content       |
+----------+----------+-------------------+------------------------+
| Owner    |    YES   |        YES        |          YES           |
| Editor   |    YES   |        YES        |          YES           |
| Commenter|    YES   |        YES        |          NO            |
| Viewer   |    YES   |        NO         |          NO            |
+----------+----------+-------------------+------------------------+

Additional owner-only actions:
  - Change permissions of others
  - Delete document
  - Transfer ownership
  - Disable link sharing
```

### Permission Inheritance and Link Sharing

```
Document has:
  - Direct access: specific users or groups granted roles
  - Link sharing: anyone with link gets a role (view/comment/edit)
  - Domain sharing: all users in example.com get a role
  - Public: anyone on the internet can view

Resolution order (most specific wins):
  1. User is owner -> OWNER
  2. User has direct permission -> use that role
  3. User's group has permission -> use that role
  4. User's domain matches domain sharing -> use that role
  5. Link sharing is on -> use link role
  6. Document is public -> VIEWER
  7. Otherwise -> ACCESS DENIED
```

### Permission Checking in WebSocket Handler

```
On WebSocket connect:
  1. Validate JWT token
  2. Extract userId from token
  3. Query permissions table for (docId, userId)
  4. Determine effective role
  5. If role is NONE -> close WebSocket with 403

On receiving "op" message:
  1. Check role is EDITOR or OWNER
  2. If role is COMMENTER or VIEWER -> reject op, send error

On receiving "comment" message:
  1. Check role is EDITOR, COMMENTER, or OWNER
  2. If role is VIEWER -> reject

Cache permissions in Redis:
  Key: perm:{docId}:{userId}
  Value: role
  TTL: 5 minutes (invalidated on permission change)
```

---

## 14. Offline Editing and Sync on Reconnect

### Offline Architecture

The client stores all pending operations in durable local storage (IndexedDB for browsers):

```
+------------------+
|  Browser         |
|                  |
|  IndexedDB:      |
|  - doc state     |
|    (snapshot)    |
|  - pending ops   |
|    [op1, op2...] |
|  - last rev: 200 |
|                  |
|  In memory:      |
|  - applied ops   |
|  - undo stack    |
+------------------+

While offline:
  - User types normally
  - Ops applied to local state immediately
  - Ops appended to IndexedDB pending queue
  - No WebSocket communication

On reconnect:
  1. Open WebSocket: ?rev=200 (last known server rev)
  2. Server responds with ops 201..current (or snapshot if too large)
  3. Client must:
     a. Transform pending ops against received server ops
     b. Apply received server ops to local state
     c. Re-send transformed pending ops to server
  4. Server acks each pending op with new server revs
  5. Client removes acked ops from pending queue
```

### Conflict Resolution on Reconnect

```
Client was offline from rev=200 to current server rev=250.
Client has 10 pending ops (all based on rev=200).

Step 1: Receive server ops 201..250 (50 ops)
Step 2: Transform each pending op against the 50 server ops
         pending[0] = transform(pending[0], serverOps[0..49])
         pending[1] = transform(pending[1], serverOps[0..49], pending[0])
         ... etc.
Step 3: Apply server ops 201..250 to local state
Step 4: Send transformed pending ops to server one by one
         Server acks each with a new rev

If there is a fundamental conflict (e.g., user tried to edit text that was deleted):
  The transform function should handle this gracefully.
  Typically: ops on deleted content become no-ops.

Merge notification:
  Show user: "Your changes were merged with 5 other edits made while you were offline."
```

### Service Worker for Offline Detection

```javascript
// service-worker.js
self.addEventListener('fetch', (event) => {
  if (isDocumentApiRequest(event.request)) {
    event.respondWith(
      fetch(event.request).catch(() => {
        // Network failed: return cached version
        return caches.match(event.request);
      })
    );
  }
});

// In the client app
window.addEventListener('online', () => {
  collabEngine.reconnect();
});

window.addEventListener('offline', () => {
  collabEngine.enterOfflineMode();
});
```

---

## 15. Rich Text: Formatting Operations

### The Delta Format

Rich text requires encoding both content (characters) and attributes (formatting). The Delta format (Quill.js, used by many editors) represents documents as a sequence of ops:

```
Document: "Hello World" where "Hello" is bold and "World" is italic

Delta representation:
[
  { insert: "Hello", attributes: { bold: true } },
  { insert: " " },
  { insert: "World", attributes: { italic: true } }
]

An edit operation is also a Delta with retain/insert/delete:
  User selects "World" and makes it bold:
  [
    { retain: 6 },                              // skip "Hello "
    { retain: 5, attributes: { bold: true } }  // format "World"
  ]

Insert "!" at end:
  [
    { retain: 11 },   // skip all existing content
    { insert: "!" }
  ]

Delete "Hello":
  [
    { delete: 5 },
    { retain: 6 }
  ]
```

### Composing Deltas

Two deltas can be composed (when op2 is applied after op1):

```
compose(op1, op2) -> op3
such that: apply(apply(doc, op1), op2) == apply(doc, op3)

This is used for:
  - Compressing many small ops into one (for network efficiency)
  - Creating the inverse of a compound op for undo
  - Compacting ops in storage
```

### Transforming Attribute Operations

```
User A: Bold positions [0,10)    -> { retain:0, retain:10 attrs:{bold:true} }
User B: Delete positions [5,10)  -> { retain:5, delete:5 }

Transform A's format against B's delete:
  A's retain:10 now only covers [0,5) of surviving text (5 chars deleted after pos 5)
  Result: retain:5 attrs:{bold:true}

Transform B's delete against A's format:
  Format doesn't change positions, so delete is unchanged.
  Result: retain:5, delete:5

Both clients: bold "Hello" (first 5 chars), "World" is gone.
```

### Block-Level Formatting

Documents have block-level structure (paragraphs, headings, lists) in addition to inline formatting:

```
Block structure encoded as "newline with attributes":
[
  { insert: "My Heading", attributes: { bold: true, fontSize: 24 } },
  { insert: "\n", attributes: { header: 1 } },    // paragraph marker
  { insert: "Some paragraph text" },
  { insert: "\n" },                                // regular paragraph
  { insert: "• List item 1" },
  { insert: "\n", attributes: { list: "bullet" } }, // list item
  { insert: "• List item 2" },
  { insert: "\n", attributes: { list: "bullet" } }
]

Transforming block ops requires special care:
  - Deleting a newline merges two paragraphs
  - Must merge block attributes correctly
  - Table cells are especially complex (nested structure)
```

---

## 16. Scaling Strategy

### Document-Level Sharding

```
Each document is served by one primary Collab Server (or a small cluster).
Shard assignment:
  server_index = hash(doc_id) % num_servers

Load Balancer routes all WebSocket connections for a docId to the same server.

+---------------------+
| Load Balancer       |
| Hash(docId) % N     |
+----+----+----+------+
     |    |    |
  S1   S2   S3   ...
  Docs: Docs: Docs:
  A,D,G B,E,H C,F,I

Hot document problem:
  Doc X has 10,000 concurrent editors.
  All traffic for X goes to one server -> bottleneck.

Solution: Read replicas for documents with many viewers.
  - Primary server: receives writes, applies OT, broadcasts to replicas
  - Replica servers: forward ops to primary, receive broadcasts, fan out to viewer WS
  - Writers still connect to primary; viewers can connect to any replica
```

### Database Sharding

```
Shard document_ops and document_snapshots by doc_id:
  shard = hash(doc_id) % num_db_shards

Within a shard, operations for a doc_id are sequential (partitioned by doc_id, rev).

Hot spot handling:
  - VIP docs (e.g., company-wide announcements with 10K editors): dedicated shard
  - Consistent hashing with virtual nodes allows rebalancing

PostgreSQL partitioning:
  CREATE TABLE document_ops (
    doc_id UUID NOT NULL,
    rev    INT  NOT NULL,
    ...
    PRIMARY KEY (doc_id, rev)
  ) PARTITION BY HASH (doc_id);

  CREATE TABLE document_ops_0 PARTITION OF document_ops
    FOR VALUES WITH (modulus 8, remainder 0);
  -- ... 8 partitions total
```

### Caching Layer

```
Redis cluster caches:
  1. Recent ops for hot documents (last 1000 ops)
     Key: ops:{docId}:recent  (Redis list, capped at 1000)
     Purpose: serve reconnect gap-fill without hitting DB

  2. Latest snapshot metadata
     Key: snap:{docId}:latest
     Value: { rev, s3_key, byte_size }
     TTL: 5 minutes

  3. Permission cache
     Key: perm:{docId}:{userId}
     Value: role string
     TTL: 5 minutes, invalidated on permission change

  4. Presence
     Key: presence:{docId}
     Type: Hash {clientId -> serialized cursor state}
     TTL: per field, refreshed on each cursor update

  5. Document session lock
     Key: lock:{docId}
     Type: SET NX with TTL=30s
     Purpose: ensure only one server at a time is the primary for a doc
     (with pub/sub fallback if primary fails)
```

### Snapshot Compaction Job

```
Background job (runs every hour):

1. Find documents where:
   ops since last snapshot > 100

2. For each such doc:
   a. Load snapshot at last_snapshot_rev
   b. Load ops from last_snapshot_rev+1 to current_rev
   c. Apply all ops to snapshot
   d. Write new snapshot to S3
   e. Update document_snapshots table
   f. Mark old ops < (current_rev - 30_days_worth) for deletion

3. Prune old auto-revisions:
   Delete named_revisions WHERE is_auto=true AND created_at < now() - 30 days
   Keep all user-named revisions forever
```

### Global Architecture with Multiple Regions

```html preview title="Global Architecture with Multiple Regions"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Global Architecture with Multiple Regions</title>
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
      --motion-total: 1600ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Global Architecture with Multiple Regions</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 396" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="20-collaborative-editor-3-3-title 20-collaborative-editor-3-3-desc">
        <title id="20-collaborative-editor-3-3-title">Global Architecture with Multiple Regions</title>
        <desc id="20-collaborative-editor-3-3-desc">Architecture diagram for Global Architecture with Multiple Regions illustrating relationships across Region: US-East Load Balancer | Collab Servers | Redis (presence) Primary DB shard (for US docs), Region: EU-West Load </desc>
        <defs>
          <pattern id="20-collaborative-editor-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="20-collaborative-editor-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="20-collaborative-editor-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="20-collaborative-editor-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="20-collaborative-editor-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#20-collaborative-editor-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 224,132 V 144 Q 224,152 232,152 H 420 Q 428,152 428,160 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#20-collaborative-editor-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 488,132 V 165 Q 488,168 485,168 H 485 Q 482,168 482,171 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 744,132 V 176 Q 744,184 736,184 H 544 Q 536,184 536,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,132 V 144 Q 224,152 232,152 H 420 Q 428,152 428,160 V 228"/>
        <rect class="dd-mask" x="276" y="159" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="326" y="168" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-REGION SY…</text>
        <rect class="dd-mask" x="490" y="192" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="540" y="201" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-REGION SY…</text>
        <rect class="dd-mask" x="590" y="165" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="640" y="174" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-REGION SY…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Region: US-East, Region: EU-West, Region: AP-East">
          <rect class="dd-mask" x="108" y="48" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="108" y="48" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="116" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="134" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="224" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Region: US-East</text>
          <text class="dd-txt-muted" x="224" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Load Balancer | Collab Servers |</text>
          <text class="dd-txt-muted" x="224" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis (presence) · Primary DB shard…</text>
          <rect class="dd-mask" x="380" y="48" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="380" y="48" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="388" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="406" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="488" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Region: EU-West</text>
          <text class="dd-txt-muted" x="488" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Load Balancer | Collab Servers |</text>
          <text class="dd-txt-muted" x="488" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis (presence)</text>
          <rect class="dd-mask" x="636" y="48" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="636" y="48" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="644" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="662" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="744" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Region: AP-East</text>
          <text class="dd-txt-muted" x="744" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Load Balancer | Collab Servers |</text>
          <text class="dd-txt-muted" x="744" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis (presence)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Global Op Log">
          <rect class="dd-mask" x="368" y="228" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="228" width="228" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="390" y="243" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="482" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Op Log</text>
          <text class="dd-txt-muted" x="482" y="285" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Spanner / CockroachDB with global</text>
          <text class="dd-txt-muted" x="482" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">strong consistency)</text>
          <text class="dd-wm-accent" x="588" y="306" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="344" x2="920" y2="344" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="360" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="372" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="380" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="372" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="380" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

## 17. Common Interview Follow-ups

### Q: How does Google Docs handle the Jupiter protocol limitation of one pending op?

Traditional OT requires the client to wait for an ack before sending the next op. Google Docs improves on this:

```
Technique: Operation pipelining with revision tracking.

Client can send multiple ops without waiting for acks,
but must track:
  - which ops are unacknowledged (pending)
  - the revision each pending op was based on

Server processes them in order, acking each one.
Client adjusts pending ops as acks arrive.

This is safe because:
  - Server processes in order (FIFO per client connection)
  - Server transforms each against current server state
  - Client can reconstruct server's view by replaying acks
```

### Q: How do you handle a document with 1 million characters (very large doc)?

```
Challenges:
  1. Loading: 1M chars * 2 bytes = 2MB minimum
  2. OT/CRDT operations on large documents
  3. Network: sending full doc on load

Solutions:
  1. Chunked loading:
     - Load only visible viewport (e.g., 50KB around scroll position)
     - Lazy load sections as user scrolls

  2. Document partitioning:
     - Internally split doc into "segments" (e.g., per page or per 10K chars)
     - Each segment has its own op log and lock
     - Cross-segment ops require distributed transaction

  3. Streaming snapshots:
     - Snapshot stored in S3 as multi-part file
     - Client downloads via range requests

  4. Compression:
     - Snapshots and ops compressed with Brotli/gzip
     - Delta compression: send diff from last snapshot
```

### Q: How do you implement Suggested Edits (Track Changes)?

```
Suggested edits are regular operations annotated with a "suggestion" flag.
They are stored in the op log like any other op but rendered differently.

Data model:
{
  "type": "insert",
  "chars": "proposed text",
  "attrs": {
    "suggestion": {
      "suggestionId": "sugg-uuid",
      "authorId": "user-123",
      "createdAt": "..."
    }
  }
}

When suggestion is ACCEPTED:
  - Remove the suggestion attribute, keep the content
  - This is a new op that strips the "suggestion" attribute

When suggestion is REJECTED:
  - Delete the suggested chars (send a delete op)
  - Other users see the deletion

Suggestion ops participate in OT/CRDT like regular ops.
The rendering layer decides how to display them (strikethrough vs. green text).
```

### Q: How does the permission model interact with the real-time engine?

```
Permissions can change while editors are active:
  - Owner revokes editor's access while editor is typing

Solution:
  1. Collab server subscribes to permission change events
     (published by API server to a Kafka topic)
  2. On permission change event for docId:
     a. Look up all active WebSocket connections for docId on this server
     b. For each connection: recheck user's effective role
     c. If role is now VIEWER or NONE: reject subsequent op messages
     d. If role is now NONE: close WebSocket with 403 after short grace period
  3. Cache TTL of 5 minutes means max 5-min lag for revocation
     (acceptable for most use cases; shorter TTL for higher security)
```

### Q: What if two users simultaneously rename the document?

```
Document title is not part of the op log.
Title is a simple metadata field in the documents table.

Approach: last-write-wins for title.
  - Title changes go through REST API (PATCH /documents/{docId})
  - Use optimistic locking (version column) to detect conflicts
  - Inform user if their title was overwritten
  - Alternative: treat title as a one-character CRDT text field

Why not OT for title?
  - Title is short, simple, and rarely edited concurrently
  - Full OT infrastructure for a 256-char field is overkill
  - LWW is acceptable for metadata (not document body)
```

### Q: How do you handle comments as the document changes?

```
Comments are anchored to a text range (anchor + head position).
As the document changes, these positions must be updated.

Approach: Store comment anchor as an op-log reference, not an absolute position.

On comment creation:
  Record: { commentId, docRev: 543, anchor: 10, head: 20 }

To resolve comment position at current rev (600):
  Replay ops from rev=543 to rev=600, adjusting anchor/head at each step.
  Cache the resolved position.

When the anchored text is deleted:
  Mark comment as "orphaned" (text was deleted).
  Show in sidebar with note "The text this comment referred to was deleted."

Alternatively (simpler):
  Embed comment anchors as invisible CRDT nodes in the document text.
  The CRDT preserves them through all operations.
  This is how Notion and Linear handle it.
```

### Q: How do you test a distributed collaborative editor?

```
Testing layers:

1. Unit tests for OT/CRDT transform functions:
   Property-based testing (QuickCheck style):
     - Generate random pairs of ops
     - Verify convergence: apply(apply(doc, op1), transform(op2,op1)) ==
                           apply(apply(doc, op2), transform(op1,op2))
   Cover all op type combinations: insert-insert, insert-delete, etc.

2. Integration tests for the server:
   - Simulate N clients sending concurrent ops
   - Verify all clients converge to same final state
   - Test reconnect and gap-fill flows

3. Chaos/fault injection tests:
   - Drop random WebSocket messages
   - Kill Collab Server mid-session
   - Partition DB briefly
   - Verify no data loss, correct convergence

4. Load tests:
   - 100 concurrent editors on same document
   - 10K documents with 3 editors each
   - Measure convergence latency (p50, p99)
   - Measure WebSocket server CPU at capacity

5. Fuzz testing the transform function:
   Generate malformed or adversarial ops.
   Verify no panics, no data corruption.
```

### Q: How do you implement spell-check and grammar suggestions?

```
Spell/grammar checking runs on the client side (for privacy and latency):
  - Use browser's built-in spell-check (contenteditable attribute)
  - Or: run LanguageTool WebAssembly module locally
  - Underlines are local UI decoration, not stored in the document

For AI grammar suggestions (like Gemini in Google Docs):
  1. Client sends selected text to AI API (separate service)
  2. AI returns suggested replacement
  3. Suggested replacement is inserted as a "suggestion" op (see above)
  4. Other users can see and accept/reject AI suggestions just like human suggestions
```

### Q: How does export to DOCX work at scale?

```
Export is a background job (not synchronous):

1. Client calls POST /v1/documents/{docId}/export { format: "docx" }
2. API server enqueues export job to a queue
3. Return immediately: { exportId: "exp-123", status: "queued" }

Export worker:
  1. Dequeue job
  2. Load document snapshot + apply pending ops -> get final state
  3. Convert Delta format to DOCX using a library (e.g., pandoc, docx.js)
  4. Upload DOCX to S3
  5. Update export job status to "complete" with S3 URL

Client polls:
  GET /v1/exports/exp-123
  -> { status: "complete", downloadUrl: "https://s3.../doc.docx?sig=..." }
  Or uses webhook/WebSocket notification.

Scale:
  - Export workers are stateless, easily scalable
  - Large documents (> 10MB) may take 30+ seconds
  - Pre-generate common exports on document save (background, for popular docs)
```

---

## Summary: Key Design Decisions

| Decision              | Choice                              | Rationale                                        |
| --------------------- | ----------------------------------- | ------------------------------------------------ |
| Concurrency algorithm | OT (server-canonical ordering)      | Well-understood, works with central server model |
| Operation format      | Delta (retain/insert/delete/format) | Composable, invertible, supports rich text       |
| Transport             | WebSocket (persistent)              | Low latency, server-push, stateful session       |
| Database              | PostgreSQL (sharded by doc_id)      | ACID, good for sequential op log, easy to shard  |
| Snapshot storage      | S3 / object store                   | Cheap, durable, scales to any doc size           |
| Presence              | Redis (ephemeral, TTL-based)        | Fast, no persistence needed for cursors          |
| Fan-out               | Redis Pub/Sub or Kafka              | Decouple WebSocket servers from each other       |
| Offline support       | IndexedDB + transform on reconnect  | Works in browsers, handles gaps via replay       |
| Undo/redo             | Per-user undo stack + transform     | Users only undo their own changes                |
| Permissions           | Role hierarchy with caching         | Flexible, fast to check, invalidated on change   |
| Versioning            | Append-only op log + snapshots      | Efficient storage, supports any-point-in-time    |
