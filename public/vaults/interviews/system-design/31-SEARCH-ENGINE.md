# Design a Full-Text Search Engine (Elasticsearch / Solr / Algolia)

## Table of Contents

1. [Requirements Clarification](#1-requirements-clarification)
2. [API Design](#2-api-design)
3. [Data Model](#3-data-model)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Inverted Index](#5-inverted-index)
6. [Text Analysis Pipeline](#6-text-analysis-pipeline)
7. [Indexing Process](#7-indexing-process)
8. [BM25 Scoring](#8-bm25-scoring)
9. [Query Types](#9-query-types)
10. [Faceted Search](#10-faceted-search)
11. [Autocomplete and Suggestions](#11-autocomplete-and-suggestions)
12. [Relevance Tuning](#12-relevance-tuning)
13. [Distributed Search](#13-distributed-search)
14. [Near-Real-Time Search](#14-near-real-time-search)
15. [Index Lifecycle Management](#15-index-lifecycle-management)
16. [Hybrid Search](#16-hybrid-search)
17. [Elasticsearch Cluster Architecture](#17-elasticsearch-cluster-architecture)
18. [Scaling Strategy](#18-scaling-strategy)
19. [Trade-offs](#19-trade-offs)
20. [Comparison: Search Engines](#20-comparison-search-engines)
21. [Common Interview Follow-ups](#21-common-interview-follow-ups)

---

## 1. Requirements Clarification

### Functional Requirements

| #   | Requirement          | Description                                                             |
| --- | -------------------- | ----------------------------------------------------------------------- |
| 1   | Full-Text Search     | Accept user queries and return ranked documents based on text relevance |
| 2   | Document Indexing    | Ingest, parse, analyze, and index documents from multiple sources       |
| 3   | Query Language       | Support term, phrase, bool, fuzzy, wildcard, and range queries          |
| 4   | Faceted Search       | Return aggregated facet counts for drill-down navigation                |
| 5   | Autocomplete         | Prefix-based and edge n-gram suggestions with sub-50ms latency          |
| 6   | Relevance Tuning     | Field boosting, custom scoring functions, business rules injection      |
| 7   | Near-Real-Time (NRT) | Indexed documents become searchable within ~1 second                    |
| 8   | Multi-Tenancy        | Isolated indexes per tenant with per-tenant quotas                      |
| 9   | Highlight & Snippet  | Return matching term highlights and context snippets                    |
| 10  | Synonym Support      | Expand queries using synonym dictionaries at index or query time        |
| 11  | Analytics            | Track query counts, zero-result rates, click-through rates              |
| 12  | Hybrid Search        | Combine keyword (BM25) and vector (kNN) search with result fusion       |

### Non-Functional Requirements

| Requirement      | Target                                             |
| ---------------- | -------------------------------------------------- |
| Search latency   | < 100ms p99 for keyword search                     |
| Indexing latency | < 1 second (NRT) from document write to searchable |
| Availability     | 99.99% (< 52 minutes downtime/year)                |
| Query throughput | 10,000+ queries/sec sustained                      |
| Index throughput | 1,000,000 document updates/hour                    |
| Durability       | Zero data loss; replicated across 3 nodes minimum  |
| Scalability      | Linear horizontal scaling via sharding             |
| Consistency      | Eventual consistency acceptable for search results |

### Scale Estimates

```
Documents:
  Total document corpus:          1 billion documents
  Average document size:          5 KB (uncompressed text + metadata)
  Raw data size:                  1B * 5 KB = 5 TB raw

Index Size:
  Inverted index overhead:        ~10x (posting lists, term dict, norms, doc values)
  Index size for 1B docs:         ~50 TB across the cluster
  Per shard target:               25-50 GB (Elasticsearch recommended)
  Shards needed:                  50 TB / 40 GB avg = ~1,250 shards
  With 1 replica:                 2,500 primary+replica shards total

Query Load:
  Total QPS:                      10,000 queries/sec
  Peak QPS (2x):                  20,000 queries/sec
  Average query fan-out:          5 shards per query
  Shard-level QPS:                10,000 * 5 = 50,000 shard queries/sec

Indexing Load:
  1M updates/hour = ~278 updates/sec average
  Peak burst (10x):               2,780 updates/sec
  Each update: analyze + merge segment + WAL write

Network:
  Average query response size:    10 KB (10 hits with snippets)
  Bandwidth out:                  10,000 * 10 KB = 100 MB/sec query traffic
  Indexing bandwidth in:          2,780 * 5 KB = ~14 MB/sec

Nodes (rough sizing at 64 GB RAM each):
  Data nodes:                     ~100 nodes (50 TB / 500 GB usable per node)
  Master nodes:                   3 dedicated (odd quorum)
  Coordinating nodes:             10 (for query fan-out at 10K QPS)
  Ingest nodes:                   5 (for pipeline processing)
```

### Back-of-Envelope Summary

| Resource           | Estimate                     |
| ------------------ | ---------------------------- |
| Total documents    | 1 billion                    |
| Index storage      | 50 TB                        |
| Query throughput   | 10K QPS (20K peak)           |
| Indexing rate      | 278/sec avg, 2,780/sec burst |
| Data nodes         | ~100 nodes @ 64 GB RAM       |
| p99 search latency | < 100ms                      |
| NRT indexing delay | < 1 second                   |

---

## 2. API Design

### Index a Document

```
POST /indexes/{index_name}/documents
Authorization: Bearer <api_key>
Content-Type: application/json

{
  "id": "doc_a1b2c3",
  "title": "Introduction to Distributed Systems",
  "body": "A distributed system is a collection of computers...",
  "author": "Jane Smith",
  "tags": ["distributed", "systems", "computer-science"],
  "category": "technology",
  "published_at": "2024-01-15T10:00:00Z",
  "view_count": 12345,
  "embedding": [0.123, -0.456, ...]  // optional: for hybrid search
}

Response 201 Created:
{
  "id": "doc_a1b2c3",
  "index": "articles",
  "version": 1,
  "result": "created",
  "shards": { "total": 2, "successful": 2, "failed": 0 }
}
```

### Bulk Index Documents

```
POST /indexes/{index_name}/documents/bulk
Content-Type: application/json

{
  "documents": [
    { "id": "doc_001", "title": "...", "body": "..." },
    { "id": "doc_002", "title": "...", "body": "..." }
  ],
  "refresh": "wait_for"  // "true" | "false" | "wait_for"
}

Response 200 OK:
{
  "took": 42,
  "errors": false,
  "items": [
    { "index": { "_id": "doc_001", "result": "created", "status": 201 } },
    { "index": { "_id": "doc_002", "result": "created", "status": 201 } }
  ]
}
```

### Search Documents

```
POST /indexes/{index_name}/search
Content-Type: application/json

{
  "query": {
    "bool": {
      "must": [
        { "match": { "body": "distributed systems" } }
      ],
      "filter": [
        { "term": { "category": "technology" } },
        { "range": { "published_at": { "gte": "2024-01-01" } } }
      ],
      "should": [
        { "match": { "title": { "query": "distributed systems", "boost": 2.0 } } }
      ]
    }
  },
  "aggs": {
    "by_category": {
      "terms": { "field": "category", "size": 10 }
    },
    "by_author": {
      "terms": { "field": "author.keyword", "size": 5 }
    }
  },
  "highlight": {
    "fields": { "body": { "fragment_size": 150, "number_of_fragments": 3 } }
  },
  "sort": [
    { "_score": "desc" },
    { "published_at": "desc" }
  ],
  "from": 0,
  "size": 10,
  "track_total_hits": true
}

Response 200 OK:
{
  "took": 12,
  "timed_out": false,
  "hits": {
    "total": { "value": 4821, "relation": "eq" },
    "max_score": 8.74,
    "hits": [
      {
        "_id": "doc_a1b2c3",
        "_score": 8.74,
        "_source": {
          "title": "Introduction to Distributed Systems",
          "author": "Jane Smith",
          "category": "technology",
          "published_at": "2024-01-15T10:00:00Z"
        },
        "highlight": {
          "body": [
            "A <em>distributed</em> <em>system</em> is a collection of computers..."
          ]
        }
      }
    ]
  },
  "aggregations": {
    "by_category": {
      "buckets": [
        { "key": "technology", "doc_count": 2341 },
        { "key": "science", "doc_count": 1205 }
      ]
    }
  }
}
```

### Autocomplete / Suggest

```
POST /indexes/{index_name}/suggest
Content-Type: application/json

{
  "prefix": "distrib",
  "field": "title.suggest",
  "size": 5,
  "fuzzy": { "fuzziness": 1 }
}

Response 200 OK:
{
  "suggestions": [
    { "text": "distributed systems", "score": 0.98, "freq": 4821 },
    { "text": "distributed computing", "score": 0.94, "freq": 3102 },
    { "text": "distributed databases", "score": 0.91, "freq": 2567 }
  ]
}
```

### Delete Document

```
DELETE /indexes/{index_name}/documents/{doc_id}

Response 200 OK:
{
  "id": "doc_a1b2c3",
  "index": "articles",
  "result": "deleted",
  "version": 2
}
```

### Get Index Stats

```
GET /indexes/{index_name}/stats

Response 200 OK:
{
  "index": "articles",
  "docs": { "count": 1000000000, "deleted": 12345 },
  "store": { "size_bytes": 52428800000 },
  "indexing": { "index_total": 5000000, "index_time_ms": 14200 },
  "search": { "query_total": 8432000, "query_time_ms": 21043 },
  "shards": { "total": 10, "primary": 5, "replicas": 5 }
}
```

---

## 3. Data Model

### Index Mapping (Schema)

```json
{
  "mappings": {
    "properties": {
      "id": { "type": "keyword" },
      "title": {
        "type": "text",
        "analyzer": "english",
        "fields": {
          "keyword": { "type": "keyword", "ignore_above": 256 },
          "suggest": { "type": "completion" },
          "ngram": { "type": "text", "analyzer": "edge_ngram_analyzer" }
        }
      },
      "body": {
        "type": "text",
        "analyzer": "english",
        "index_options": "offsets",
        "term_vector": "with_positions_offsets"
      },
      "author": {
        "type": "text",
        "fields": {
          "keyword": { "type": "keyword" }
        }
      },
      "tags": { "type": "keyword" },
      "category": { "type": "keyword" },
      "published_at": { "type": "date", "format": "strict_date_time" },
      "view_count": { "type": "long" },
      "embedding": {
        "type": "dense_vector",
        "dims": 768,
        "index": true,
        "similarity": "cosine"
      }
    }
  },
  "settings": {
    "number_of_shards": 5,
    "number_of_replicas": 1,
    "analysis": {
      "analyzer": {
        "edge_ngram_analyzer": {
          "tokenizer": "edge_ngram_tokenizer",
          "filter": ["lowercase"]
        }
      },
      "tokenizer": {
        "edge_ngram_tokenizer": {
          "type": "edge_ngram",
          "min_gram": 2,
          "max_gram": 20,
          "token_chars": ["letter", "digit"]
        }
      }
    },
    "index.refresh_interval": "1s",
    "index.merge.scheduler.max_thread_count": 1
  }
}
```

### Posting List Entry

```
Term: "distributed"

Posting List:
+----------+--------+-------+---------------------+
| doc_id   | tf     | norm  | positions           |
+----------+--------+-------+---------------------+
| doc_001  |  3     | 0.72  | [4, 18, 42]         |
| doc_005  |  1     | 0.85  | [2]                 |
| doc_012  |  7     | 0.61  | [1, 3, 8, 11, ...]  |
| doc_019  |  2     | 0.78  | [6, 22]             |
+----------+--------+-------+---------------------+

Term Dictionary Entry:
{
  "term": "distributed",
  "doc_freq": 48210,      // number of docs containing this term
  "total_tf": 127443,     // sum of term frequency across all docs
  "offset": 4294967296    // byte offset in posting list file
}
```

### Lucene Segment Structure

```
Segment (immutable once written):
+-----------------------------+
|  .tim  - Term Dictionary    |  (FST: terms -> block offsets)
|  .tip  - Term Index         |  (FST index for .tim)
|  .doc  - Postings (docIDs)  |  (delta-encoded, FOR compressed)
|  .pos  - Positions          |  (position data for phrase queries)
|  .pay  - Payloads           |  (offsets for highlighting)
|  .nvd  - Norms              |  (per-field length norms)
|  .dvm  - Doc Values         |  (columnar: sorting, aggregations)
|  .fdt  - Stored Fields      |  (_source document storage)
|  .fdx  - Field Index        |  (offsets into .fdt)
|  .si   - Segment Info       |  (segment metadata)
+-----------------------------+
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
      max-width: 1224px;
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
    svg { display: block; width: 100%; min-width: 1224px; }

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1224 1028" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="31-search-engine-0-0-title 31-search-engine-0-0-desc">
        <title id="31-search-engine-0-0-title">High-Level Architecture</title>
        <desc id="31-search-engine-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Client Layer Web App | Mobile App | Internal Services, Load Balancer / API Gateway (rate limiting, auth, routing), Coordinating Nodes </desc>
        <defs>
          <pattern id="31-search-engine-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="31-search-engine-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="31-search-engine-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="31-search-engine-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="31-search-engine-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#31-search-engine-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="336" y="56" width="816" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="348" y="60" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="69" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SUPPORTING INFRASTRUC…</text>
        <path class="dd-line-accent" d="M 194,160 V 188 Q 194,196 202,196 H 604 Q 612,196 612,204 V 264" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#31-search-engine-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 575,332 V 360 Q 575,368 567,368 H 504 Q 496,368 496,376 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 649,332 V 376 Q 649,384 657,384 H 716 Q 724,384 724,392 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 500,520 V 548 Q 500,556 508,556 H 570 Q 578,556 578,564 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 728,520 V 564 Q 728,572 720,572 H 654 Q 646,572 646,580 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 616,740 V 771 Q 616,776 611,776 H 611 Q 606,776 606,781 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 194,160 V 188 Q 194,196 202,196 H 604 Q 612,196 612,204 V 264"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client Layer, Message Queue (Kafka) - Doc ingestion, Object Store (S3 /">
          <rect class="dd-mask" x="88" y="76" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="88" y="76" width="212" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="112" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="194" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Layer</text>
          <text class="dd-txt-muted" x="194" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Web App | Mobile App | Internal</text>
          <text class="dd-txt-muted" x="194" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Services</text>
          <rect class="dd-mask" x="352" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="84" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="468" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Queue (Kafka) - Doc</text>
          <text class="dd-txt-ink" x="468" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ingestion</text>
          <rect class="dd-mask" x="636" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="636" y="84" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="644" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="662" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="752" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object Store (S3 / MinIO) -</text>
          <text class="dd-txt-ink" x="752" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Snapshot store</text>
          <rect class="dd-mask" x="920" y="84" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="920" y="84" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="928" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="942" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1028" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Config Store (ZooKeeper /</text>
          <text class="dd-txt-ink" x="1028" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">etcd)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer / API Gateway">
          <rect class="dd-mask" x="496" y="264" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="496" y="264" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="504" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="520" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="612" y="301" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer / API Gateway</text>
          <text class="dd-txt-muted" x="612" y="319" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(rate limiting, auth, routing)</text>
          <text class="dd-wm-accent" x="720" y="326" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Coordinating Nodes, Ingest Nodes">
          <rect class="dd-mask" x="408" y="452" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="452" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="416" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="430" y="467" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="496" y="489" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Coordinating Nodes</text>
          <text class="dd-txt-muted" x="496" y="507" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Query Fan-out, 10 nodes)</text>
          <rect class="dd-mask" x="636" y="452" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="452" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="644" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="658" y="467" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="724" y="489" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ingest Nodes</text>
          <text class="dd-txt-muted" x="724" y="507" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Doc Processing, 5 nodes)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Data Node Cluster (100 nodes)">
          <rect class="dd-mask" x="504" y="640" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="640" width="216" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="679" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Node Cluster (100</text>
          <text class="dd-txt-ink" x="612" y="694" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">nodes)</text>
          <text class="dd-txt-muted" x="612" y="712" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Primary Shards (P0, P1, P2...) +</text>
          <text class="dd-txt-muted" x="612" y="725" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Replica Shards (R0, R1, R2...)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Master Node Cluster (3 nodes)">
          <rect class="dd-mask" x="496" y="844" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="844" width="228" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="850" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="859" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="610" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Master Node Cluster (3</text>
          <text class="dd-txt-ink" x="610" y="898" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">nodes)</text>
          <text class="dd-txt-muted" x="610" y="916" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cluster state | Shard allocation |</text>
          <text class="dd-txt-muted" x="610" y="929" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Election</text>
        </g>
        <line class="dd-rule" x1="40" y1="976" x2="1184" y2="976" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="992" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1004" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1012" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1004" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1012" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1004" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1012" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1004" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1012" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Write Path (Document Indexing)

```html preview title="Write Path (Document Indexing)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Write Path (Document Indexing)</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Interviews</p>
    <h1>Write Path (Document Indexing)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="31-search-engine-1-1-title 31-search-engine-1-1-desc">
        <title id="31-search-engine-1-1-title">Write Path (Document Indexing)</title>
        <desc id="31-search-engine-1-1-desc">Steps diagram for Write Path (Document Indexing) illustrating relationships across Document Source, Producer (API call or CDC), Kafka Topic (doc-updates), Ingest Node Pipeline - Enrich, Validate, Transform and 3 related </desc>
        <defs>
          <pattern id="31-search-engine-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="31-search-engine-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="31-search-engine-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="31-search-engine-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="31-search-engine-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#31-search-engine-1-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="240" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="400" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="560" y="188" width="160" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="560" y1="188" x2="720" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="560" y1="236" x2="720" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="720" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="880" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="7" data-index="7" x="1040" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Document Source">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="160" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="160" y1="128" x2="160" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="160" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="160" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="148" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="160" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Document Source</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Producer (API cal…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="320" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="320" y1="128" x2="320" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="320" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="320" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="308" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="320" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Producer (API cal…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Kafka Topic (doc…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="480" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="480" y1="128" x2="480" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="480" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="480" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="468" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="480" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Topic (doc…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Ingest Node Pipel…">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ingest Node Pipel…</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Enrich, Validate,</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Transform</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Text Analysis Pip…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="800" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="800" y1="128" x2="800" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="800" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="800" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="788" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="800" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Text Analysis Pip…</text>
          <text class="dd-txt-muted" x="800" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per field)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Primary Shard">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="960" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="960" y1="128" x2="960" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="960" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="960" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="948" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="960" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Primary Shard</text>
          <text class="dd-txt-muted" x="960" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Write to WAL · - Add</text>
          <text class="dd-txt-muted" x="960" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to buffer · - Refresh…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Replica Shards">
          <text class="dd-txt-muted" data-role="number" data-step="7" x="1120" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">07</text>
          <line class="dd-line-muted" x1="1120" y1="128" x2="1120" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1120" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="7" cx="1120" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1108" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 17h-8l-3.5 -5h-6.5" /><path d="M21 7h-8l-3.495 5" /><path d="M18 10l3 -3l-3 -3" /><path d="M18 20l3 -3l-3 -3" /></svg>
          <text class="dd-txt-ink" x="1120" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Replica Shards</text>
          <text class="dd-txt-muted" x="1120" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(parallel write)</text>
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

### Read Path (Query Execution)

```html preview title="Read Path (Query Execution)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Read Path (Query Execution)</title>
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
    <h1>Read Path (Query Execution)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 848" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="31-search-engine-2-2-title 31-search-engine-2-2-desc">
        <title id="31-search-engine-2-2-title">Read Path (Query Execution)</title>
        <desc id="31-search-engine-2-2-desc">Architecture diagram for Read Path (Query Execution) illustrating relationships across Client Query, Coordinating Node 1. Parse &amp; validate query 2. Determine target shards 3. Fan out (scatter) to N shards, Shard 0 Local </desc>
        <defs>
          <pattern id="31-search-engine-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="31-search-engine-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="31-search-engine-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="31-search-engine-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="31-search-engine-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#31-search-engine-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#31-search-engine-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 414,260 V 272 Q 414,280 406,280 H 200 Q 192,280 192,288 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 458,260 V 288 Q 458,296 450,296 H 392 Q 384,296 384,304 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 502,260 V 304 Q 502,312 510,312 H 568 Q 576,312 576,320 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 546,260 V 320 Q 546,328 554,328 H 570 a 6,6 0 0,1 12,0 H 760 Q 768,328 768,336 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 196,440 V 452 Q 196,460 204,460 H 410 Q 418,460 418,468 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 388,440 V 468 Q 388,476 396,476 H 412 a 6,6 0 0,1 12,0 H 454 Q 462,476 462,484 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 580,440 V 484 Q 580,492 572,492 H 514 Q 506,492 506,500 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 772,440 V 500 Q 772,508 764,508 H 558 Q 550,508 550,516 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 476,636 V 650 Q 476,656 482,656 H 482 Q 488,656 488,662 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-search-engine-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 132 H 484 V 176"/>
        <rect class="dd-mask" x="283" y="467" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="307" y="476" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GATHER</text>
        <rect class="dd-mask" x="470" y="508" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="494" y="517" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GATHER</text>
        <rect class="dd-mask" x="519" y="473" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="543" y="482" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GATHER</text>
        <rect class="dd-mask" x="637" y="489" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="661" y="498" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GATHER</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client Query">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="428" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Query</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Coordinating Node">
          <rect class="dd-mask" x="364" y="176" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="176" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Coordinating Node</text>
          <text class="dd-txt-muted" x="480" y="233" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1. Parse &amp; validate query · 2.</text>
          <text class="dd-txt-muted" x="480" y="246" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Determine target shards · 3. Fan out…</text>
          <text class="dd-wm-accent" x="588" y="254" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Shard 0, Shard 1, Shard 2">
          <rect class="dd-mask" x="116" y="372" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="116" y="372" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="124" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="138" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="192" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shard 0</text>
          <text class="dd-txt-muted" x="192" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Search Top-K</text>
          <rect class="dd-mask" x="308" y="372" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="372" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shard 1</text>
          <text class="dd-txt-muted" x="384" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Search Top-K</text>
          <rect class="dd-mask" x="500" y="372" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="372" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shard 2</text>
          <text class="dd-txt-muted" x="576" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Search Top-K</text>
          <rect class="dd-mask" x="692" y="372" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="692" y="372" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="700" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="714" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="768" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shard N</text>
          <text class="dd-txt-muted" x="768" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Search Top-K</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Coordinating Node">
          <rect class="dd-mask" x="364" y="552" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="552" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="558" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="567" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="591" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Coordinating Node</text>
          <text class="dd-txt-muted" x="480" y="609" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">4. Merge &amp; re-rank top-K · 5. Fetch</text>
          <text class="dd-txt-muted" x="480" y="622" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">_source for top hits · 6. Run aggreg…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Response">
          <rect class="dd-mask" x="404" y="700" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="700" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="706" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="715" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="743" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Response</text>
        </g>
        <line class="dd-rule" x1="40" y1="796" x2="920" y2="796" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="812" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="824" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="832" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="824" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="832" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="824" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="832" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

---

## 5. Inverted Index

### Concept and Structure

The inverted index is the core data structure enabling full-text search. Instead of mapping documents to words, it maps words (terms) to the documents containing them.

```
Forward Index (document -> words):
  doc_1: ["the", "quick", "brown", "fox"]
  doc_2: ["the", "lazy", "brown", "dog"]
  doc_3: ["quick", "fox", "jumped", "dog"]

Inverted Index (term -> document list):
  "brown"  -> [doc_1, doc_2]
  "dog"    -> [doc_2, doc_3]
  "fox"    -> [doc_1, doc_3]
  "jumped" -> [doc_3]
  "lazy"   -> [doc_2]
  "quick"  -> [doc_1, doc_3]
  "the"    -> [doc_1, doc_2]
```

### Posting List Detail

Each entry in the posting list stores more than just the document ID:

```
Posting List for "search":

+--------+---------+----------+--------------------+-----------+
| doc_id | term_freq | doc_norm | positions          | offsets   |
+--------+---------+----------+--------------------+-----------+
|   42   |    5    |  0.8165  | [3, 14, 28, 35, 51]| byte pos  |
|  107   |    2    |  0.9129  | [1, 7]             | byte pos  |
|  283   |    1    |  1.0000  | [22]               | byte pos  |
|  501   |    8    |  0.7071  | [2, 5, 9, ...]     | byte pos  |
+--------+---------+----------+--------------------+-----------+

Fields:
  doc_id    : Document identifier (delta-encoded for compression)
  term_freq : Number of times the term appears in the doc (TF)
  doc_norm  : Field-length normalization factor (1/sqrt(num_tokens))
  positions : Token positions within the field (for phrase queries)
  offsets   : Byte offsets of term occurrences (for highlighting)
```

### Posting List Compression

Delta encoding reduces storage significantly:

```
Raw doc IDs:     [100, 103, 110, 115, 120, 145, 200]
Delta encoded:   [100,   3,   7,   5,   5,  25,  55]

Frame of Reference (FOR) encoding:
  Block of 128 doc IDs:
  +-------+--------+--------+--------+--------+
  | bits  | delta0 | delta1 | delta2 | ...    |
  | per N |        |        |        |        |
  +-------+--------+--------+--------+--------+
  (each delta stored in minimum bits needed)

PForDelta: handles outliers separately, rest packed tightly
  -> 4-8x compression ratio over raw 32-bit integers
```

### Term Dictionary (FST)

The term dictionary uses a Finite State Transducer (FST) for O(term_length) lookup:

```
FST for terms: ["cat", "cats", "car", "cars", "bar"]

        +---+
  b --> | b | --> a --> r --> [output: posting offset for "bar"]
  c --> | c | --> a --> r --> [output: posting offset for "car"]
        |   |         |
        |   |         +-> r --> s --> [output: posting offset for "cars"]
        |   |
        |   |     --> a --> t --> [output: posting offset for "cat"]
        |   |               |
        +---+               +-> s --> [output: posting offset for "cats"]

Properties:
  - Immutable once built (matches Lucene's segment immutability)
  - Stored in a single array (compact memory layout)
  - Prefix sharing eliminates redundant storage
  - O(len(term)) lookup time
```

---

## 6. Text Analysis Pipeline

The analysis pipeline transforms raw text into indexable tokens.

### Pipeline Overview

```html preview title="Pipeline Overview"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pipeline Overview</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Interviews</p>
    <h1>Pipeline Overview</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="31-search-engine-3-3-title 31-search-engine-3-3-desc">
        <title id="31-search-engine-3-3-title">Pipeline Overview</title>
        <desc id="31-search-engine-3-3-desc">Steps diagram for Pipeline Overview illustrating relationships across Raw Input: 'The Quick-Brown Foxes are RUNNING fast!', Tokenizer (Split on whitespace/punctuation) ['The', 'Quick', 'Brown', 'Foxes', 'are', 'RUNNING',</desc>
        <defs>
          <pattern id="31-search-engine-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="31-search-engine-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="31-search-engine-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="31-search-engine-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="31-search-engine-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#31-search-engine-3-3-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="240" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="400" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="560" y="188" width="160" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="560" y1="188" x2="720" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="560" y1="236" x2="720" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="720" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="880" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="7" data-index="7" x="1040" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Raw Input: &#x27;The Q…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="160" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="160" y1="128" x2="160" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="160" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="160" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="148" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="160" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Raw Input: &#x27;The Q…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Tokenizer (Split…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="320" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="320" y1="128" x2="320" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="320" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="320" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="308" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="320" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tokenizer (Split…</text>
          <text class="dd-txt-muted" x="320" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[&#x27;The&#x27;, &#x27;Quick&#x27;,</text>
          <text class="dd-txt-muted" x="320" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;Brown&#x27;, &#x27;Foxes&#x27;, &#x27;are&#x27;…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Lowercase Filter">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="480" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="480" y1="128" x2="480" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="480" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="480" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="468" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="480" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lowercase Filter</text>
          <text class="dd-txt-muted" x="480" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[&#x27;the&#x27;, &#x27;quick&#x27;,</text>
          <text class="dd-txt-muted" x="480" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;brown&#x27;, &#x27;foxes&#x27;, &#x27;are&#x27;…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Stop Word Filter">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stop Word Filter</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[&#x27;quick&#x27;, &#x27;brown&#x27;,</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;foxes&#x27;, &#x27;running&#x27;, &#x27;fa…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Stemmer / Lemmati…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="800" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="800" y1="128" x2="800" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="800" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="800" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="788" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="800" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stemmer / Lemmati…</text>
          <text class="dd-txt-muted" x="800" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[&#x27;quick&#x27;, &#x27;brown&#x27;,</text>
          <text class="dd-txt-muted" x="800" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;fox&#x27;, &#x27;run&#x27;, &#x27;fast&#x27;]</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Synonym Expander">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="960" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="960" y1="128" x2="960" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="960" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="960" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="948" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="960" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Synonym Expander</text>
          <text class="dd-txt-muted" x="960" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[&#x27;quick&#x27;, &#x27;brown&#x27;,</text>
          <text class="dd-txt-muted" x="960" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;fox&#x27;, &#x27;run&#x27;, &#x27;fast&#x27;, &#x27;…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Final Tokens -&gt; W…">
          <text class="dd-txt-muted" data-role="number" data-step="7" x="1120" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">07</text>
          <line class="dd-line-muted" x1="1120" y1="128" x2="1120" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1120" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="7" cx="1120" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1108" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 17h-8l-3.5 -5h-6.5" /><path d="M21 7h-8l-3.495 5" /><path d="M18 10l3 -3l-3 -3" /><path d="M18 20l3 -3l-3 -3" /></svg>
          <text class="dd-txt-ink" x="1120" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Final Tokens -&gt; W…</text>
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

### Analyzer Types

```
+-------------------+------------------------------------------+
| Analyzer          | Behavior                                  |
+-------------------+------------------------------------------+
| standard          | Unicode tokenizer + lowercase + stop words|
| english           | Standard + Snowball stemmer (English)     |
| simple            | Whitespace split + lowercase only         |
| whitespace        | Split on whitespace, no other transforms  |
| keyword           | Entire input as single token (no analysis)|
| pattern           | Regex-based tokenization                  |
| fingerprint       | Fingerprint for dedup (sorted unique toks)|
| custom            | Compose any tokenizer + filters           |
+-------------------+------------------------------------------+
```

### Stemming Example

```
Snowball / Porter Stemmer (English):

  "running"   -> "run"
  "runs"      -> "run"
  "runner"    -> "runner"  (not "run" -- Porter keeps this)
  "foxes"     -> "fox"
  "studies"   -> "studi"
  "studying"  -> "studi"
  "beautiful" -> "beauti"
  "beauty"    -> "beauti"

Why stemming matters:
  Query: "running shoes"
  Doc contains: "run track shoes"
  Without stemming: 0 match on "running"
  With stemming:    "running" -> "run" = match!
```

### Synonym Handling

```
Two modes:

1. Index-time synonyms (expand at index):
   "quick, fast, rapid, swift"

   Input: "fast car"
   Indexed tokens: ["fast", "rapid", "swift", "quick", "car"]
   Pros: Simple queries, larger index
   Cons: Must reindex when synonyms change

2. Query-time synonyms (expand at query):
   Input query: "fast car"
   Expanded query: (fast OR rapid OR swift OR quick) AND car
   Pros: Change synonyms without reindex
   Cons: Slightly higher query cost, scoring differences

   Best Practice: Use query-time synonyms for flexibility
```

---

## 7. Indexing Process

### Document Lifecycle

```
1. Document Arrival
   +-----------+
   |  Document |  POST /indexes/articles/documents
   +-----------+
         |
         v
2. Ingest Pipeline
   +-------------------+
   | - Parse JSON      |
   | - Validate schema |
   | - Enrich fields   |
   | - Set timestamps  |
   +-------------------+
         |
         v
3. Routing
   shard = hash(doc._id) % num_primary_shards
   -> Routes to correct primary shard node
         |
         v
4. Write to Primary Shard
   +---------------------------------------------+
   |  a) Append to Translog (WAL) -- fsync       |
   |  b) Add to In-Memory Buffer (IndexWriter)   |
   |  c) Acknowledge to client (after translog)  |
   +---------------------------------------------+
         |
         v
5. Replicate to Replicas
   +-------------------------------+
   | Primary forwards to replicas  |
   | Replicas write translog + buf |
   | Success when all replicas ACK |
   +-------------------------------+
         |
         v
6. Refresh (default every 1 second)
   +----------------------------------------+
   | IndexWriter.flush() -> new Lucene seg  |
   | Segment opened for search (NRT reader) |
   | Document now SEARCHABLE                |
   +----------------------------------------+
         |
         v
7. Flush (translog -> durable)
   +----------------------------------------+
   | Periodic (default 30 min) or size-based|
   | Lucene commit -> fsync all segments    |
   | Translog cleared after commit          |
   +----------------------------------------+
         |
         v
8. Segment Merge (background)
   +----------------------------------------+
   | Small segments merged into larger ones |
   | Deleted docs physically removed        |
   | Reduces segment count -> faster search |
   +----------------------------------------+
```

### Translog (Write-Ahead Log)

```
Translog provides durability between Lucene commits:

  Time:  T0        T1 (refresh)  T2 (flush/commit)
         |              |              |
Translog [op1,op2,op3] [op4,op5]     (truncated)
Segments     seg_1                  seg_1 + seg_2 (committed)
Buffer   [op1,op2,op3]  (empty)    (empty)

On node restart:
  1. Load last Lucene commit point
  2. Replay translog entries since last commit
  3. Node recovers to consistent state
```

### Segment Merging

```
Over time, many small segments accumulate:

Before merge:
  [seg_0: 100 docs] [seg_1: 120 docs] [seg_2: 80 docs]
  [seg_3: 90 docs]  [seg_4: 110 docs]

After merge (TieredMergePolicy):
  [seg_merged: 500 docs]  (deleted docs removed!)

Benefits:
  - Fewer files to open per search
  - Deleted documents physically purged
  - Better compression ratios
  - Improved cache utilization

Merge policy controls:
  - max_merge_at_once: max segments per merge (default 10)
  - segments_per_tier: ideal segments per log tier (default 10)
  - max_merged_segment: do not merge if result > N GB (default 5 GB)
```

---

## 8. BM25 Scoring

### Evolution from TF-IDF

```
TF-IDF (original):
  score(q, d) = sum over terms t: TF(t,d) * IDF(t)

  TF(t,d)  = freq(t,d) / |d|    (raw frequency, no ceiling)
  IDF(t)   = log(N / df(t))     (N = total docs, df = doc freq)

Problems with TF-IDF:
  1. TF grows unboundedly -- a term appearing 100x is scored
     much higher than appearing 10x (diminishing returns ignored)
  2. No separate control over length normalization

BM25 (Okapi BM25) -- solves these:
  score(q, d) = sum over terms t in q:
                  IDF(t) * (TF(t,d) * (k1 + 1))
                           ---------------------------------
                           TF(t,d) + k1 * (1 - b + b * |d|/avgdl)

Where:
  TF(t,d) = term frequency of t in document d
  |d|     = number of tokens in document d
  avgdl   = average document length in the corpus
  k1      = term frequency saturation (default 1.2)
            higher k1 -> TF matters more (slower saturation)
  b       = length normalization (default 0.75)
            b=1 -> full length normalization
            b=0 -> no length normalization
  IDF(t)  = log(1 + (N - df(t) + 0.5) / (df(t) + 0.5))
            (smoothed to avoid zero/negative for common terms)
```

### BM25 Intuition

```
TF Saturation Effect:

  k1=1.2, b=0.75, |d|=avgdl

  tf=1  -> score component = 1 * (2.2) / (1 + 1.2) = ~1.0
  tf=2  -> score component = 2 * (2.2) / (2 + 1.2) = ~1.375
  tf=5  -> score component = 5 * (2.2) / (5 + 1.2) = ~1.77
  tf=10 -> score component = 10 * (2.2) / (10 + 1.2) = ~1.96
  tf=50 -> score component = 50 * (2.2) / (50 + 1.2) = ~2.15
  tf=inf -> approaches k1+1 = 2.2  (saturation ceiling)

Length Normalization Effect:

  short doc (|d| = 50, avgdl = 200):
    denominator factor = 1 - 0.75 + 0.75 * (50/200) = 0.4375
    -> shorter doc boosts term importance (less penalized)

  long doc (|d| = 800, avgdl = 200):
    denominator factor = 1 - 0.75 + 0.75 * (800/200) = 3.25
    -> longer doc penalizes term importance (spread thin)
```

### Parameter Tuning

```
Parameter Tuning Guide:

  k1 (saturation, default 1.2):
  +-------+--------------------------------------------------+
  | Value | Effect                                           |
  +-------+--------------------------------------------------+
  |  0.0  | TF ignored, only IDF matters (binary relevance) |
  |  1.2  | Default: moderate TF influence                  |
  |  2.0  | Higher TF influence (good for longer documents) |
  |  3.0+ | TF dominates (for very specialized corpora)     |
  +-------+--------------------------------------------------+

  b (length normalization, default 0.75):
  +-------+--------------------------------------------------+
  | Value | Effect                                           |
  +-------+--------------------------------------------------+
  |  0.0  | No length normalization                          |
  |  0.75 | Default: moderate normalization                  |
  |  1.0  | Full normalization (penalizes long docs heavily) |
  +-------+--------------------------------------------------+

  Tuning recommendations:
  - Short-field search (titles): k1=0.9, b=0.4
  - Long-form documents (articles): k1=1.5, b=0.75
  - Code search: k1=2.0, b=0.25 (code length varies widely)
  - E-commerce product titles: k1=0.8, b=0.5
```

---

## 9. Query Types

### Term Query (Exact Match)

```json
{ "term": { "category": "technology" } }
// No analysis applied -- match exact keyword value

// Use for: enums, IDs, status fields (mapped as keyword)
```

### Match Query (Full-Text)

```json
{
  "match": {
    "body": {
      "query": "distributed systems",
      "operator": "OR", // OR (default) or AND
      "minimum_should_match": "75%",
      "fuzziness": "AUTO"
    }
  }
}
// Analysis applied to query text
// "distributed systems" -> analyzed -> ["distribut", "system"]
// OR: doc matches if any token present

// AND: doc must contain all tokens
```

### Match Phrase Query

```json
{
  "match_phrase": {
    "body": {
      "query": "distributed systems",
      "slop": 1
    }
  }
}
// Requires tokens to appear in ORDER and ADJACENT
// slop=1 allows 1 intervening token
// "distributed computing systems" matches with slop=1

// Uses position data from posting list
```

### Bool Query (Compound)

```json
{
  "bool": {
    "must": [{ "match": { "body": "search engine" } }],
    "should": [
      { "match": { "title": { "query": "search engine", "boost": 3.0 } } },
      { "term": { "tags": "featured" } }
    ],
    "must_not": [{ "term": { "status": "deleted" } }],
    "filter": [
      { "range": { "published_at": { "gte": "now-30d" } } },
      { "term": { "category": "technology" } }
    ],
    "minimum_should_match": 1
  }
}
// must:     contributes to score, document MUST match
// should:   contributes to score, optional (boosts relevance)
// must_not: document MUST NOT match (no scoring, cached as bitset)

// filter:   document MUST match (NO scoring, cached as bitset)
```

### Fuzzy Query

```json
{
  "fuzzy": {
    "title": {
      "value": "serch",
      "fuzziness": "AUTO", // AUTO: 0 for len<3, 1 for 3-5, 2 for >5
      "prefix_length": 2, // first N chars must match exactly
      "max_expansions": 50 // max candidate terms to consider
    }
  }
}
// Uses Levenshtein distance (edit distance)
// "serch" matches "search" (1 insertion)

// Implemented via Levenshtein automaton on term dictionary
```

### Range Query

```json
{
  "range": {
    "published_at": {
      "gte": "2024-01-01",
      "lte": "2024-12-31",
      "format": "yyyy-MM-dd",
      "time_zone": "+05:30"
    }
  }
}
// Numeric and date fields use BKD tree (Block K-D Tree)

// O(log N) range lookups, efficient for multi-dimensional ranges
```

### Multi-Match Query

```json
{
  "multi_match": {
    "query": "search engine technology",
    "fields": ["title^3", "body^1", "tags^2"],
    "type": "best_fields", // or cross_fields, most_fields, phrase
    "tie_breaker": 0.3
  }
}
// best_fields: score = max(field_score) + tie_breaker * other_scores
// cross_fields: treats all fields as one big field (good for names)

// most_fields:  sum of all field scores (good for multi-analyzer)
```

---

## 10. Faceted Search

### Aggregation Architecture

```
Query with Aggregations:

Client Request
     |
     v
+--------------------+
| Coordinating Node  |
| - Executes query   |
| - Requests partial |
|   agg results      |
+--------------------+
     | scatter
     +--------+--------+--------+
     v        v        v        v
  Shard0   Shard1   Shard2   ShardN
  Local    Local    Local    Local
  Agg      Agg      Agg      Agg
     |        |        |        |
     +--------+--------+--------+
              | gather
              v
     +--------------------+
     | Merge partial aggs |
     | Return final counts|
     +--------------------+

Partial aggregation results from each shard:
  Shard0: { "technology": 412, "science": 301, "sports": 89 }
  Shard1: { "technology": 398, "science": 287, "sports": 102 }
  Shard2: { "technology": 445, "science": 312, "sports": 76 }

Merged: { "technology": 1255, "science": 900, "sports": 267 }
```

### Facet Types

```
Terms Aggregation (categorical facets):
  "aggs": {
    "by_category": {
      "terms": {
        "field": "category",
        "size": 10,
        "order": { "_count": "desc" }
      }
    }
  }
  Result: [{ "key": "tech", "doc_count": 1255 }, ...]

Range Aggregation (numeric facets):
  "aggs": {
    "by_price": {
      "range": {
        "field": "price",
        "ranges": [
          { "to": 10 },
          { "from": 10, "to": 50 },
          { "from": 50, "to": 100 },
          { "from": 100 }
        ]
      }
    }
  }

Date Histogram (time facets):
  "aggs": {
    "by_month": {
      "date_histogram": {
        "field": "published_at",
        "calendar_interval": "month"
      }
    }
  }

Nested Aggregations (drill-down):
  "aggs": {
    "by_category": {
      "terms": { "field": "category" },
      "aggs": {
        "by_author": {
          "terms": { "field": "author.keyword", "size": 3 }
        }
      }
    }
  }
```

### Doc Values for Aggregations

```
Doc Values (columnar storage, opposite of inverted index):

  Inverted index:  term  -> [doc1, doc2, doc5, ...]
  Doc Values:      doc1  -> { category: "tech", price: 29.99 }
                   doc2  -> { category: "sci",  price: 14.99 }

  Stored on disk in column-oriented format (like Parquet):
  +-------+-----------+-------+
  | docID | category  | price |
  +-------+-----------+-------+
  |   1   | "tech"    | 29.99 |
  |   2   | "sci"     | 14.99 |
  |   5   | "tech"    | 49.99 |
  +-------+-----------+-------+

  Benefits:
  - Sequential reads for aggregations (cache friendly)
  - No heap pressure (memory-mapped files)
  - Efficient sorting for sort-by-field queries
  - Used for: terms agg, range agg, sorting, scripting
```

---

## 11. Autocomplete and Suggestions

### Edge N-gram Approach

```
Index-time edge n-gram generation:
  Input: "distributed"
  min_gram=2, max_gram=10

  Tokens indexed:
  "di", "dis", "dist", "distr", "distri", "distrib",
  "distribu", "distribut", "distributi", "distribut..."

Search query "dist" -> matches all docs with "dist" as prefix
  -> works as simple prefix search

Mapping:
  "title": {
    "type": "text",
    "analyzer": "standard",          // for regular search
    "fields": {
      "autocomplete": {
        "type": "text",
        "analyzer": "edge_ngram_analyzer",  // for autocomplete
        "search_analyzer": "standard"       // don't n-gram the query
      }
    }
  }

Query for autocomplete:
  { "match": { "title.autocomplete": "dist" } }
```

### Completion Suggester (FST-based)

```
The completion suggester builds an in-memory FST for O(1) lookup:

  Mapping:
    "title_suggest": {
      "type": "completion",
      "analyzer": "standard",
      "preserve_separators": true,
      "preserve_position_increments": true,
      "max_input_length": 50
    }

  Index-time input:
    {
      "title_suggest": {
        "input": ["Introduction to Distributed Systems",
                  "Distributed Systems",
                  "distributed"],
        "weight": 42           // popularity score
      }
    }

  Query:
    {
      "suggest": {
        "title-suggest": {
          "prefix": "dist",
          "completion": {
            "field": "title_suggest",
            "size": 5,
            "skip_duplicates": true,
            "fuzzy": { "fuzziness": 1 }
          }
        }
      }
    }

  Benefits vs edge n-gram:
  - Entirely in-memory (FST)
  - Extremely fast (< 5ms typically)
  - Supports fuzzy prefix matching
  - Supports context filtering (e.g., by category)
```

### Did-You-Mean Suggestions

```
Spell correction for "no results" or low-recall queries:

  Term Suggester (frequency-based):
    Query: "distrubuted systems"  (typo)
    Suggestion: "distributed systems"

    Algorithm:
    1. For each term in query, find similar terms in dictionary
    2. Rank by edit distance + term frequency in corpus
    3. Generate corrected query

    Config:
    {
      "suggest": {
        "spell-check": {
          "text": "distrubuted systems",
          "term": {
            "field": "body",
            "suggest_mode": "missing",   // or "popular" | "always"
            "sort": "frequency",
            "size": 1
          }
        }
      }
    }

  Phrase Suggester (uses shingle model):
    - Considers word-pair frequencies
    - "apple iphone" corrects "aple iphne" as a phrase
    - Better than per-term correction for multi-word queries
```

---

## 12. Relevance Tuning

### Field Boosting

```
Boost fields at index time (in mapping):
  "title": { "type": "text", "boost": 2.0 }  // title matters more

Boost fields at query time (preferred, no reindex):
  {
    "multi_match": {
      "query": "search engine",
      "fields": ["title^3", "body^1", "tags^2"]
    }
  }

  Effective score for doc d and query term t:
    score(t, "title") * 3.0 + score(t, "body") * 1.0 + score(t,"tags") * 2.0

  Rule of thumb:
    - title/name fields: 2x-5x boost
    - exact-match fields (keyword copy): 5x-10x boost
    - body/description: 1x (baseline)
    - metadata tags: 1.5x-2x
```

### Function Score Query

```json
{
  "function_score": {
    "query": { "match": { "body": "search engine" } },
    "functions": [
      {
        "filter": { "term": { "is_sponsored": true } },
        "weight": 1.5
      },
      {
        "field_value_factor": {
          "field": "view_count",
          "factor": 1.2,
          "modifier": "log1p",
          "missing": 1
        }
      },
      {
        "gauss": {
          "published_at": {
            "origin": "now",
            "scale": "30d",
            "decay": 0.5
          }
        }
      }
    ],
    "score_mode": "multiply",
    "boost_mode": "multiply",
    "max_boost": 10
  }
}
```

### Custom Ranking Signals

```
Combining signals for production relevance:

  final_score = BM25_score
                * freshness_decay(published_at)
                * popularity_factor(log1p(view_count))
                * quality_signal(editorial_score)
                * personalization_factor(user_affinity)

  Freshness decay example:
  +------+-------+-------------+
  | Age  | Scale | Decay factor|
  +------+-------+-------------+
  | 0d   |  --   |    1.0      |
  | 7d   | 30d   |    0.85     |
  | 30d  | 30d   |    0.50     |
  | 90d  | 30d   |    0.12     |
  | 365d | 30d   |    0.001    |
  +------+-------+-------------+

  Popularity factor (log1p normalization):
    view_count=0    -> log1p(0)    = 0.0   -> factor ~0.5 (floor)
    view_count=10   -> log1p(10)   = 2.4
    view_count=100  -> log1p(100)  = 4.6
    view_count=1000 -> log1p(1000) = 6.9
    view_count=10k  -> log1p(10k)  = 9.2
    -> logarithmic prevents viral outliers from dominating
```

---

## 13. Distributed Search

### Shard Allocation Strategy

```
Index creation with 5 primary shards, 1 replica:

  Cluster: 10 data nodes (N0 - N9)

  Primary shards:   P0 P1 P2 P3 P4
  Replica shards:   R0 R1 R2 R3 R4

  Allocation (primary never on same node as its replica):
  +------+------------------+
  | Node | Shards           |
  +------+------------------+
  | N0   | P0, R1           |
  | N1   | P1, R2           |
  | N2   | P2, R3           |
  | N3   | P3, R4           |
  | N4   | P4, R0           |
  | N5   | (spare/other idx)|
  +------+------------------+

  Routing formula:
    shard_id = hash(document._id) % number_of_primary_shards

  Custom routing (e.g., by tenant):
    shard_id = hash(tenant_id) % number_of_primary_shards
    -> All docs for tenant go to same shard (avoids scatter)
    -> Risk: hotspot if one tenant is much larger
```

### Scatter-Gather Pattern

```
Query execution with scatter-gather:

Phase 1: QUERY (scatter)
  +-------------------+
  | Coordinating Node |
  | query_then_fetch  |
  +-------------------+
      |  broadcast to all shards (or routing-selected)
      v
  [Shard0] [Shard1] [Shard2] [Shard3] [Shard4]
     |         |         |         |        |
  Execute    Execute    Execute   Execute  Execute
  local      local      local     local    local
  query      query      query     query    query
     |         |         |         |        |
  Return     Return    Return    Return   Return
  Top-K      Top-K     Top-K     Top-K    Top-K
  (score +   (just     doc IDs   doc IDs  doc IDs
   doc_id)   scores)

Phase 2: FETCH (gather)
  Coordinating node:
  1. Collects all (score, doc_id, shard_id) tuples
  2. Merges and sorts by score globally
  3. Takes top 10 (from + size)
  4. Issues MULTI_GET to shards for full _source of top 10
  5. Returns final response

Efficiency note:
  Only top-K scores cross the network in phase 1
  Only final top-N documents fetched in phase 2
  K >> N (K = from+size per shard, N = final result size)
```

### Coordinating Node

```
Coordinating node responsibilities:

  +------------------------------------------+
  |           Coordinating Node              |
  |                                          |
  |  1. Parse & validate query               |
  |  2. Determine shard routing              |
  |  3. Forward to N shard nodes (scatter)   |
  |  4. Await responses (with timeout)       |
  |  5. Merge partial results (gather)       |
  |  6. Re-rank & paginate                   |
  |  7. Merge aggregation partial results    |
  |  8. Issue fetch requests for _source     |
  |  9. Assemble & return final response     |
  +------------------------------------------+

  Coordinating nodes are stateless:
  - No data, no shards
  - Pure CPU + memory for merge operations
  - Horizontally scalable
  - Behind load balancer

  Resource usage:
  - Memory: holds all K*N_shards score tuples in memory
  - For 1000 shards and size=10, from=0:
    1000 * 10 = 10,000 tuples in memory per query
  - Deep pagination (from=10000, size=10):
    1000 * 10010 = ~10M tuples -- avoid!
    Use search_after (cursor-based pagination) instead
```

---

## 14. Near-Real-Time Search

### Refresh Cycle

```
Timeline of a document's journey to searchability:

T+0ms:    Document indexed (write to in-memory buffer)
           |
           | (document NOT YET searchable)
           |
T+1000ms: REFRESH (default 1s interval)
           |
           | IndexWriter creates new in-memory segment
           | New NRT reader opened over segment
           |
T+1001ms: Document IS NOW SEARCHABLE  (<-- NRT)
           |
           | (translog still holds ops since last commit)
           |
T+30min:  FLUSH (Lucene commit)
           |
           | All segments written to disk durably
           | Translog truncated to new checkpoint
           |
T+varies: MERGE (background)
           |
           | Smaller segments merged into larger ones
           | Deleted docs purged from merged segments

Tuning refresh_interval:
  "1s"    -> NRT search, higher indexing overhead
  "30s"   -> Less overhead, good for bulk indexing
  "-1"    -> Disable (manual refresh only, max throughput)
  "5s"    -> Good balance for many use cases
```

### Lucene Segments Deep Dive

```
Segment Lifecycle:

  RAM Buffer
  +--------------------+
  | in-flight docs     |  <-- new writes go here
  +--------------------+
           | refresh (flush to disk)
           v
  seg_0001 (immutable, NRT-readable)
  seg_0002 (immutable, NRT-readable)
  seg_0003 (immutable, NRT-readable)
     ...
  seg_0020 (immutable, NRT-readable)
           | background merge
           v
  seg_merged_001 (seg_0001 + seg_0002 + seg_0003 merged)

Immutability benefits:
  - No locking required for concurrent reads
  - Safe to read while writing new segments
  - Cache-friendly (OS page cache works perfectly)
  - Simple: no partial writes, no corruption risk

Deletion handling:
  - Deletions stored in .liv (live docs bitset)
  - Segment file NOT modified
  - Deleted docs skipped during search (bitset AND)
  - Physically removed only when segment is merged
```

### Refresh Performance

```
Refresh cost analysis:

  Per refresh operation:
  - Create new FST term dictionary (CPU intensive)
  - Open new file handles for segment
  - Update NRT reader
  - Typical cost: ~10-50ms for small segments

  Impact on indexing throughput:
  +------------------+---------------------+-------------------+
  | refresh_interval | Indexing throughput | Search freshness  |
  +------------------+---------------------+-------------------+
  | 1s (default)     | ~10K docs/sec       | ~1 second         |
  | 5s               | ~30K docs/sec       | ~5 seconds        |
  | 30s              | ~80K docs/sec       | ~30 seconds       |
  | -1 (disabled)    | ~100K+ docs/sec     | Manual only       |
  +------------------+---------------------+-------------------+

  Bulk indexing optimization:
  1. Set refresh_interval = -1 before bulk load
  2. Set number_of_replicas = 0 during load
  3. Bulk index with large batch sizes (5-15 MB per request)
  4. After load: set replicas = 1, trigger manual refresh
  5. 5-10x throughput improvement
```

---

## 15. Index Lifecycle Management

### ILM Tiers

```
Index lifecycle phases for time-series data (logs, events):

  HOT TIER                WARM TIER               COLD TIER
  +------------------+    +------------------+    +------------------+
  | Active indexing  |    | Read-only        |    | Infrequent reads |
  | Fast NVMe SSDs   |    | Regular HDDs     |    | Compressed, S3   |
  | Full replicas    |    | Reduced replicas |    | Searchable snaps |
  | 0-7 days         |    | 7-30 days        |    | 30-90 days       |
  +------------------+    +------------------+    +------------------+
          |                       |                       |
          | Rollover               | Move to warm          | Move to cold
          | when: max_age=1d       | after 7d              | after 30d
          | or max_size=50gb       |                       |
          v                       v                       v
  logs-000001             logs-000001             logs-000001
  logs-000002             (forcemerge 1 seg)      (snapshot + mount)
  logs-000003 (current)   (shrink shards)         (searchable snapshot)

  FROZEN TIER (new):
  +------------------+
  | S3-backed        |
  | On-demand load   |
  | Very slow reads  |
  | 90+ days         |
  +------------------+

  DELETE PHASE:
  After 365 days -> delete index entirely
```

### ILM Policy Example

```json
{
  "policy": {
    "phases": {
      "hot": {
        "min_age": "0ms",
        "actions": {
          "rollover": {
            "max_primary_shard_size": "50gb",
            "max_age": "1d"
          },
          "set_priority": { "priority": 100 }
        }
      },
      "warm": {
        "min_age": "7d",
        "actions": {
          "shrink": { "number_of_shards": 1 },
          "forcemerge": { "max_num_segments": 1 },
          "allocate": {
            "number_of_replicas": 0,
            "require": { "data": "warm" }
          },
          "set_priority": { "priority": 50 }
        }
      },
      "cold": {
        "min_age": "30d",
        "actions": {
          "searchable_snapshot": {
            "snapshot_repository": "s3-backup"
          },
          "set_priority": { "priority": 0 }
        }
      },
      "delete": {
        "min_age": "365d",
        "actions": {
          "delete": {}
        }
      }
    }
  }
}
```

---

## 16. Hybrid Search

### Combining BM25 and Vector Search

```
Two retrieval paradigms:

  BM25 (Keyword):               Vector (kNN):
  - Exact term matching         - Semantic similarity
  - Fast (inverted index)       - Handles synonyms natively
  - No training needed          - Dense embeddings (768-1536 dims)
  - Fails on synonyms           - Expensive (ANN index)
  - Interpretable               - Slow for exact kNN at scale

  Hybrid search combines both:
  final_score = alpha * BM25_score + (1 - alpha) * kNN_score
  or via Reciprocal Rank Fusion (RRF)

Document Indexing for Hybrid:
+------------------+       +------------------+
|  Text Fields     |       |  Embedding Field  |
|  (BM25 indexed)  |       |  (HNSW indexed)   |
+------------------+       +------------------+
| title: "..."     |       | embedding:        |
| body:  "..."     |       |  [0.12, -0.34, ...]|
+------------------+       +------------------+
```

### Vector Index (HNSW)

```
Hierarchical Navigable Small World (HNSW) graph:

  Layer 2 (sparse, long-range links):
    O---O           O---O
    |               |
  Layer 1 (medium density):
    O-O-O-O         O-O-O-O
    |               |
  Layer 0 (dense, all nodes):
    O-O-O-O-O-O-O-O-O-O-O-O

  ANN search:
  1. Enter at top layer, greedy navigate to nearest neighbor
  2. Drop to lower layer, repeat from nearest neighbor
  3. At layer 0, explore ef_search candidate pool
  4. Return top-k nearest by cosine/dot-product similarity

  HNSW Parameters:
  +------------+------------------------------------------+
  | Parameter  | Effect                                   |
  +------------+------------------------------------------+
  | m          | Connections per node (default 16)        |
  |            | Higher m -> better recall, more memory   |
  | ef_construction | Build-time candidate pool (default 100)|
  |            | Higher -> better quality, slower index   |
  | ef_search  | Query-time candidate pool (default 100)  |
  |            | Higher -> better recall, slower query    |
  | num_candidates | k * multiplier for initial retrieval |
  +------------+------------------------------------------+

  Index size: 1B documents * 768 dims * 4 bytes = 3 TB (raw vectors)
              + HNSW graph overhead: ~1.5x = ~4.5 TB
```

### Reciprocal Rank Fusion (RRF)

```
RRF combines ranked lists without score normalization:

  BM25 Results:           kNN Results:
  Rank 1: doc_A (8.74)    Rank 1: doc_C (0.95)
  Rank 2: doc_B (7.21)    Rank 2: doc_A (0.92)
  Rank 3: doc_C (6.88)    Rank 3: doc_D (0.89)
  Rank 4: doc_D (5.91)    Rank 4: doc_B (0.85)

  RRF score for doc d:
    RRF(d) = sum over rankers: 1 / (k + rank(d))
    where k = 60 (constant, reduces impact of top ranks)

  For doc_A:
    RRF(A) = 1/(60+1) + 1/(60+2) = 0.01639 + 0.01613 = 0.03252

  For doc_C:
    RRF(C) = 1/(60+3) + 1/(60+1) = 0.01587 + 0.01639 = 0.03226

  For doc_B:
    RRF(B) = 1/(60+2) + 1/(60+4) = 0.01613 + 0.01563 = 0.03176

  Final ranking: [doc_A, doc_C, doc_B, doc_D, ...]

  Elasticsearch sub_searches API:
  {
    "sub_searches": [
      { "query": { "match": { "body": "fast search" } } },
      { "knn": { "field": "embedding", "query_vector": [...], "k": 100 } }
    ],
    "rank": {
      "rrf": { "rank_constant": 60, "rank_window_size": 100 }
    }
  }
```

---

## 17. Elasticsearch Cluster Architecture

### Node Types

```
+------------------------------------------------------------------+
|                    Elasticsearch Cluster                         |
|                                                                  |
|  +------------------+   +------------------+                    |
|  | Master Node 1    |   | Master Node 2    |  Master Node 3     |
|  | (active master)  |   | (eligible)       |  (eligible)        |
|  | - Cluster state  |   | - Standby        |  - Standby         |
|  | - Shard alloc    |   |                  |                    |
|  | - Index lifecycle|   |                  |                    |
|  +------------------+   +------------------+                    |
|                                                                  |
|  +------------------+   +------------------+   +------------+   |
|  | Data Node (hot)  |   | Data Node (warm) |   | Ingest Node|   |
|  | NVMe SSDs        |   | HDD storage      |   | - Pipelines|   |
|  | Primary shards   |   | Read-only shards |   | - Enrich   |   |
|  | Replica shards   |   | Force-merged     |   | - GeoIP    |   |
|  | ~50 nodes        |   | ~30 nodes        |   | 5 nodes    |   |
|  +------------------+   +------------------+   +------------+   |
|                                                                  |
|  +--------------------+   +--------------------+                |
|  | Coordinating Node  |   | ML Node            |                |
|  | Query fan-out      |   | Model inference    |                |
|  | Agg merging        |   | Anomaly detection  |                |
|  | 10 nodes           |   | 3 nodes            |                |
|  +--------------------+   +--------------------+                |
+------------------------------------------------------------------+

External:
  +------------------+   +------------------+   +------------------+
  |  Load Balancer   |   |  Kibana          |   |  Logstash/       |
  |  (to coord nodes)|   |  (visualization) |   |  Beats/Fluentd   |
  +------------------+   +------------------+   +------------------+
```

### Master Election (Raft-like)

```
Zen2 / Raft-based consensus in Elasticsearch 7+:

  3 master-eligible nodes: M1, M2, M3

  Normal operation:
    M1 (active) <-> M2 (follower) <-> M3 (follower)
    M1 publishes cluster state; M2,M3 acknowledge

  M1 fails:
    M2 and M3 detect heartbeat timeout
    Election: M2 or M3 requests votes
    Quorum = (3/2)+1 = 2 votes needed
    M2 gets votes from M2+M3 -> M2 becomes active master
    Publishes new cluster state (without M1's shards)
    Triggers shard reallocation

  Split-brain prevention:
    Minimum master nodes = (N/2) + 1
    With 3 masters: min = 2
    Two isolated nodes cannot both reach quorum
    One partition loses master -> cluster health: RED
    But data integrity maintained
```

### Shard Recovery

```
Shard recovery scenarios:

1. New primary (node restart):
   +----------+     +----------+
   | Old Node |     | New Node |
   | (failed) |     |          |
   +----------+     +----------+
                          |
   Replica promoted       |  Recover from:
   to primary             |  a) Replica (fast - no network resync)
                          |  b) Snapshot (restore from S3)
                          |  c) Peer recovery (copy from another node)

2. Peer recovery process:
   Source node -> Target node
   Phase 1: Send Lucene segment files (can be large)
   Phase 2: Send translog ops (delta since snapshot)
   Phase 3: Start accepting writes

3. Snapshot-based recovery (preferred for large shards):
   Node fails -> Restore from S3 snapshot
   Replay translog from snapshot point to current
   Much faster than full peer recovery for TB-sized shards
```

---

## 18. Scaling Strategy

### Horizontal Scaling

```
Scaling pattern for growing index:

  Phase 1: 1B docs, 10 primary shards
  +------+------+------+------+------+
  | N0   | N1   | N2   | N3   | N4   |
  | P0R1 | P1R2 | P2R3 | P3R4 | P4R0 |
  +------+------+------+------+------+
  (10 shards on 5 nodes, 2 shards/node)

  Phase 2: 5B docs -- need more shards, but CAN'T re-shard!
  Solution: Create new index with more shards, reindex into it
    OR: Use split/clone API

  Split Index (P -> 2P shards):
    POST /old-index/_split/new-index
    { "settings": { "index.number_of_shards": 20 } }
    Requires: old index must be read-only, divisible shard count

  Alternatively: Cross-Cluster Reindex
    POST /_reindex
    {
      "source": { "index": "articles_v1" },
      "dest":   { "index": "articles_v2" }
    }
    Then use alias to switch traffic atomically:
    POST /_aliases
    { "actions": [
        { "remove": { "index": "articles_v1", "alias": "articles" } },
        { "add":    { "index": "articles_v2", "alias": "articles" } }
    ]}
```

### Query Throughput Scaling

```
10K QPS breakdown:

  Single coordinating node capacity: ~500-1000 QPS (varies)
  Target: 10K QPS -> need 10-20 coordinating nodes

  Load balancer distributes across 10 coord nodes:
  10K QPS / 10 nodes = 1K QPS per coord node

  Each query fans out to 5 shards (avg):
  10K * 5 = 50K shard-level searches/sec

  50K / 100 data nodes = 500 shard searches/sec per node

  Each shard search at p99:
  - BKD tree range filter: 5ms
  - Inverted index scan + BM25: 20ms
  - Doc values aggregation: 15ms
  - Network (coord -> data): 5ms
  Total: ~45ms -> well within 100ms p99 budget

Caching layers:
  +---------------------+---------------------+
  | Request Cache       | Query Cache         |
  | Caches entire       | Caches filter       |
  | aggregation results | bitsets (segments)  |
  | (shard-level)       |                     |
  | TTL: until refresh  | TTL: until segment  |
  |                     |   merge/delete      |
  +---------------------+---------------------+
  Cache warm rate:
    Popular queries: >80% cache hit after warm-up
    Long-tail queries: ~20% cache hit
    Overall: 50-60% cache hit rate -> effective QPS doubled
```

### Indexing Throughput Scaling

```
Target: 1M documents/hour = 278 docs/sec

  Ingest pipeline: 5 ingest nodes
  278 / 5 = ~56 docs/sec per ingest node (trivial)

  Peak burst: 2,780 docs/sec
  Kafka absorbs burst -> smooths input for indexing pipeline

  Primary shard write throughput:
  2,780 / 100 data nodes = 27.8 writes/sec per node
  Each write: translog append + buffer add = ~1-2ms
  Max: 500 writes/sec per shard (practical limit)
  -> Headroom: 27.8 << 500, plenty of capacity

  Bulk indexing optimization:
    Batch size: 5-15 MB per bulk request
    Concurrency: 1-2 parallel bulk threads per shard
    Thread pool: bulk queue = 200, size = cpu_count / 2
```

---

## 19. Trade-offs

| Decision                          | Option A                   | Option B                  | Recommendation                                                    |
| --------------------------------- | -------------------------- | ------------------------- | ----------------------------------------------------------------- |
| Refresh interval                  | 1s (NRT)                   | 30s (high throughput)     | 1s for search apps, 30s for log ingestion                         |
| Shard size                        | Small (5GB)                | Large (50GB)              | 25-50 GB; avoid too-small (overhead) or too-large (slow recovery) |
| Replica count                     | 0 (no HA)                  | 2 (extra read)            | 1 replica for HA; 2 for read-heavy workloads                      |
| Index-time vs query-time analysis | Index-time synonyms        | Query-time synonyms       | Query-time: no reindex needed when vocab changes                  |
| Keyword vs text mapping           | text only                  | text + keyword sub-field  | Multi-field: text for search, keyword for aggs/sort               |
| BM25 vs TF-IDF                    | TF-IDF (simpler)           | BM25 (default since ES5)  | Always BM25; TF-IDF only for legacy compat                        |
| Mapping strict vs dynamic         | dynamic=true               | dynamic=false             | Strict in production; prevent mapping explosion                   |
| Deep pagination                   | from/size                  | search_after (cursor)     | Always search_after for >1000 results                             |
| Aggregation precision             | shard_size=10              | shard_size=1000           | Increase shard_size for accurate counts (vs latency)              |
| Vector search ANN                 | HNSW (fast, less accurate) | Exact kNN (slow, perfect) | HNSW with num_candidates tuning                                   |
| Cross-cluster search              | Single cluster             | CCS (federated)           | CCS for geo-distributed or isolation requirements                 |

### Deep Pagination Problem

```
Problem with from+size pagination:
  from=10000, size=10

  Each shard returns top 10,010 results
  100 shards * 10,010 = 1,001,000 score tuples in memory
  at coordinating node -> OOM risk!

  Elasticsearch protection:
    index.max_result_window = 10000 (default)
    Requests beyond this fail with ResultWindowTooLarge error

Solution: search_after (cursor pagination)
  Page 1: sort by [_score, _id]
  Page 2: { "search_after": [8.74, "doc_a1b2c3"] }
  -> Stateless, no memory explosion
  -> BUT: cannot jump to arbitrary page (linear scan only)

For jump-to-page: Pre-compute page boundaries with scroll
  (scroll API deprecated in ES 8 -> use PIT + search_after)
```

---

## 20. Comparison: Search Engines

| Feature               | Elasticsearch                       | Apache Solr                | Algolia                                 | Typesense               | Meilisearch               |
| --------------------- | ----------------------------------- | -------------------------- | --------------------------------------- | ----------------------- | ------------------------- |
| **License**           | Elastic License 2.0 (SSPL for old)  | Apache 2.0                 | Proprietary SaaS                        | GPL-3.0 / Cloud         | MIT (self-host)           |
| **Primary Use**       | General purpose, logs, APM          | Enterprise search, faceted | Developer-friendly SaaS search          | Open-source Algolia alt | Open-source, ease of use  |
| **Query Language**    | Query DSL (JSON)                    | Solr Query Syntax, JSON    | Custom JSON API                         | Custom JSON             | Simple JSON               |
| **Scalability**       | Excellent (PB-scale)                | Good (TB-scale)            | Managed / auto                          | Good (10s TB)           | Moderate (single TB)      |
| **Distributed**       | Native (shards+replicas)            | SolrCloud                  | Managed                                 | Native                  | Limited                   |
| **Relevance Default** | BM25 (tunable)                      | BM25 (tunable)             | Proprietary (typo, geo, business rules) | BM25 + typo-tolerance   | BM25 + typo-tolerance     |
| **Faceted Search**    | Excellent (aggregations)            | Excellent                  | Good                                    | Good                    | Good                      |
| **Geo Search**        | Excellent                           | Good                       | Excellent                               | Good                    | Basic                     |
| **Analytics**         | Kibana, X-Pack                      | Native + Solr Admin        | Built-in (click analytics)              | Basic                   | Basic                     |
| **Vector/Hybrid**     | Yes (kNN + RRF)                     | Yes (KNN)                  | No (only keyword)                       | Yes (hybrid)            | No                        |
| **Schema**            | Semi-schemaless (dynamic mapping)   | Schema-required            | Schemaless                              | Schema optional         | Schemaless                |
| **Hosting**           | Self-host or Elastic Cloud          | Self-host or Managed       | SaaS only                               | Self-host or Cloud      | Self-host or Cloud        |
| **Setup Complexity**  | High                                | High                       | Low (API key + JSON)                    | Medium                  | Very low                  |
| **Search Latency**    | 10-100ms                            | 20-200ms                   | < 50ms (SLA)                            | < 50ms                  | < 50ms                    |
| **Indexing Speed**    | Very fast (bulk API)                | Fast                       | Fast                                    | Fast                    | Fast                      |
| **Best For**          | Enterprise full-text, observability | Enterprise Java apps       | Startup/SaaS instant search             | Self-hosted Algolia     | Simple self-hosted search |

### When to Choose What

```
Use Elasticsearch when:
  - Need massive scale (billions of documents)
  - Complex aggregations and analytics (APM, logs, metrics)
  - Hybrid search (BM25 + vector)
  - Custom relevance tuning with full control
  - Part of ELK/Elastic stack

Use Solr when:
  - Existing Java/Spring ecosystem
  - Strong faceted search requirements
  - Prefer Apache-licensed software
  - Need XML/Solr query syntax compatibility

Use Algolia when:
  - Fast time-to-market is priority
  - Managed service preferred
  - Instant search (< 50ms SLA)
  - Built-in analytics and A/B testing
  - Budget allows SaaS pricing

Use Typesense when:
  - Open-source Algolia alternative
  - Typo tolerance out of the box
  - Simpler ops than Elasticsearch
  - Moderate scale (< 100M documents)

Use Meilisearch when:
  - Self-hosted, developer-friendly
  - Small to medium scale
  - Rapid prototyping
  - Minimal configuration needed
```

---

## 21. Common Interview Follow-ups

**Q: How does Elasticsearch prevent data loss during a node failure?**

A: Elasticsearch uses a combination of mechanisms. The translog (write-ahead log) durably records every operation before acknowledging to the client. After a crash, on restart the node replays the translog on top of the last Lucene commit point, recovering all operations since the last flush. Additionally, primary shards are always co-located with at least one replica on a different node; if the primary fails, a replica is immediately promoted to primary, and the cluster continues serving writes and reads without data loss.

**Q: How do you handle the relevance scoring inconsistency across shards (shard statistics problem)?**

A: BM25 IDF is computed per-shard, not globally. This means a rare term might have different IDF values on different shards, causing inconsistent scoring. Solutions: (1) Use `search_type=dfs_query_then_fetch` to pre-collect global term statistics before scoring (adds one round-trip, ~20% latency overhead). (2) Use a single shard for small indexes where global stats don't vary much. (3) Index enough data per shard so IDF approximates global IDF (law of large numbers). In practice, for indexes with >1M documents per shard, the shard-local IDF is close enough to global IDF that inconsistency is negligible.

**Q: How would you design autocomplete for a search box that handles 100K QPS?**

A: The completion suggester uses an in-memory FST per shard, giving O(prefix_length) lookup with no disk I/O. For 100K QPS: (1) Use prefix caching at the application tier (Redis) for the most common prefixes (top 1000 prefix patterns cover ~80% of traffic). (2) Route autocomplete queries to a dedicated index with completion fields only (smaller memory footprint, better cache locality). (3) Pre-warm FST on shard allocation. (4) Use client-side debouncing (150-200ms) to reduce actual QPS by ~5-10x. Combined, actual Elasticsearch QPS drops to 10-20K, easily handled by 5-10 data nodes.

**Q: How do you keep the index fresh without impacting search performance during a bulk reindex?**

A: Use the zero-downtime reindex pattern: (1) Create a new index (`articles_v2`) with improved mapping. (2) Use the Reindex API to copy documents from `articles_v1` to `articles_v2` (runs in background, does not affect live traffic). (3) While reindexing, any new writes go to `articles_v1` via the existing alias. (4) After reindex completes, identify the cutoff point (timestamp) and reindex the delta (documents written after reindex started). (5) Atomically switch the alias from `articles_v1` to `articles_v2` using the `_aliases` API. (6) Keep `articles_v1` briefly as fallback. Zero downtime, zero search disruption.

**Q: How does segment merging work and why does it matter for performance?**

A: Lucene writes new segments frequently (one per refresh, every 1 second). Each segment is a self-contained mini-index with its own term dictionary, posting lists, and doc values. Query execution must search ALL segments and merge results; more segments = more files to open + more partial results to merge. Merging consolidates small segments into large ones using the TieredMergePolicy. It also physically deletes "deleted" documents (previously just masked by a .liv bitset). Post-merge, queries read fewer, larger segments = better cache utilization, fewer file handles, faster aggregations. The merge scheduler (`ConcurrentMergeScheduler`) runs in the background on separate threads to minimize impact on indexing throughput.

**Q: How would you implement field-level security (FLS) so different users see different fields?**

A: Two approaches: (1) Application-level: store documents with all fields but filter fields from the `_source` response in your application layer based on user roles (simple but fields still indexed). (2) Elasticsearch X-Pack field-level security: define role mappings that restrict which fields users can read/query. Works at the shard level, fields are excluded before leaving the data node. (3) Index-level isolation (most secure): create separate indexes per security domain, route users to their authorized indexes. This provides true isolation but increases operational complexity (N times more indexes to manage). For most cases, X-Pack FLS provides the right balance of security and manageability.

**Q: How do you tune search relevance when users complain about irrelevant results?**

A: A systematic relevance tuning workflow: (1) Collect query-document pairs with explicit relevance judgments (A/B testing clicks as implicit feedback, or hire editors for explicit ratings). (2) Compute NDCG (Normalized Discounted Cumulative Gain) or MAP (Mean Average Precision) as your offline metric. (3) Use the Ranking Evaluation API (`_rank_eval`) to score current ranking against your judgment set. (4) Apply changes: field boost tuning, BM25 parameter tuning (k1/b), function score (freshness, popularity), synonym expansion, custom analyzer tweaks. (5) Measure NDCG improvement before deploying. (6) A/B test in production with a holdout group. Common quick wins: boost title over body (3-5x), add exact-match sub-field boost (10x), apply freshness decay, expand synonyms for zero-result queries.

**Q: What happens when the master node goes down?**

A: With 3 master-eligible nodes, the remaining 2 form a quorum (majority of 3 is 2) and elect a new master within seconds (typically 1-10 seconds in Zen2/Raft). During this window: (1) Existing search requests continue being served by data nodes (they don't need the master for queries). (2) New index operations are buffered or fail depending on `wait_for_active_shards` settings. (3) Shard allocation pauses until a new master is elected. (4) After election, the new master reconciles cluster state and resumes normal operation. The cluster never becomes completely unavailable for reads during master election; only writes and cluster state changes are paused.
