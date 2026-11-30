# Data Model: Search Engine (Elasticsearch)

A search engine's data model is fundamentally different from relational databases. Instead of tables with rows, it uses inverted indexes that map terms to documents, enabling full-text search in milliseconds across billions of documents. This model covers the core Lucene-based structures that power Elasticsearch: inverted indexes, term dictionaries, doc values, stored fields, and the segment-based architecture that makes writes and reads concurrent without locking.

---

## High-Level Architecture

```mermaid
graph TD
    Client[Client Application]
    Coord[Coordinating Node]

    subgraph Cluster
        direction TB
        subgraph Shard1[Primary Shard 1]
            S1Seg1[Segment A]
            S1Seg2[Segment B]
        end
        subgraph Shard2[Primary Shard 2]
            S2Seg1[Segment C]
            S2Seg2[Segment D]
        end
        subgraph Replicas
            R1[Replica Shard 1]
            R2[Replica Shard 2]
        end
    end

    subgraph Segment Internals
        InvIdx[Inverted Index]
        TermDict[Term Dictionary / FST]
        DocVals[Doc Values]
        Stored[Stored Fields]
    end

    Buffer[In-Memory Buffer]
    MergePolicy[Segment Merge Policy]

    Client -- Index/Search --> Coord
    Coord -- Route by _id hash --> Shard1
    Coord -- Route by _id hash --> Shard2
    Shard1 -- Replicate --> R1
    Shard2 -- Replicate --> R2
    Coord -- Fan-out query --> Shard1
    Coord -- Fan-out query --> Shard2
    Coord -- Fan-out query --> Replicas
    Buffer -- Refresh --> S1Seg1
    MergePolicy -- Compact --> Shard1
    S1Seg1 --- InvIdx
    S1Seg1 --- TermDict
    S1Seg1 --- DocVals
    S1Seg1 --- Stored
```

---

## Table Responsibilities

| Structure           | Purpose                                                        | Storage                              | Key Characteristic                                                |
| ------------------- | -------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------- |
| **index_shards**    | Cluster shard topology, analyzers, and `refresh_interval`      | Cluster State (Raft / Master nodes)  | Routes writes by `hash(_id) % primary_shards`                     |
| **segments**        | Self-contained immutable mini-indexes + `live_docs` bitset     | On-disk Lucene files (OS page cache) | Write-once immutability enables lock-free concurrent reads        |
| **term_dictionary** | Compact Finite State Transducer (FST) mapping `term -> offset` | Memory-mapped `.tip` + `.tim` blocks | Prefix-compressed FST fits in RAM for O(term_len) offset lookup   |
| **inverted_index**  | Delta-encoded posting lists (`doc_id`, `tf`, `positions`, `norms`)| On-disk `.doc`, `.pos`, `.nvd`   | Frame-of-Reference bit-packing + skip pointers for fast AND/OR    |
| **doc_values**      | Columnar field values indexed by internal `doc_id`             | Memory-mapped `.dvd` columnar files  | Powers `SORT BY price` and facet aggregations without heap bloat  |
| **stored_fields**   | Block-compressed raw `_source` JSON documents                  | LZ4/Zstd `.fdt` blocks               | Read ONLY in the final fetch phase for top-N winning `doc_id`s    |

---

## Detailed Field Descriptions

### index_shards & segments (Cluster Metadata + Lucene Segment Header)

| Column                         | Type                         | Constraints               | Why It Exists                                                                                           |
| ------------------------------ | ---------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------- |
| index_shards.index_name        | VARCHAR(128)                 | PK (composite)            | Logical index namespace (e.g., `products_v3`).                                                          |
| index_shards.shard_id          | INT                          | PK (composite)            | Unit of horizontal data partitioning (`hash(_id) % num_primary_shards`).                                |
| index_shards.role              | ENUM('primary', 'replica')   | PK (composite)            | Primaries sequence indexing & translog durability; replicas scale concurrent read throughput.           |
| index_shards.refresh_interval  | INT                          | NOT NULL, DEFAULT 1000    | Buffer flush cadence in ms controlling near-real-time search visibility vs segment-creation rate.       |
| index_shards.analyzer_config   | JSONB                        | NOT NULL                  | Tokenizer, lowercase, stop-word, and stemmer pipeline shared identically between indexing and querying. |
| segments.segment_id            | VARCHAR(64)                  | PK                        | Immutable Lucene segment generation name (e.g., `_4f`) flushed from the in-memory indexing buffer.      |
| segments.shard_id              | INT                          | FK -> index_shards        | Owning shard directory.                                                                                 |
| segments.max_doc               | INT                          | NOT NULL                  | Upper bound of dense 32-bit internal `doc_id`s (`0 .. max_doc - 1`) inside this segment.                |
| segments.live_docs             | BITSET                       | Mutable deletion mask     | Only mutable file per segment: clears a bit on DELETE/UPDATE until background merge reclaims space.     |
| segments.size_bytes            | BIGINT                       | NOT NULL                  | Drives tiered `MergePolicy` selection of similarly sized small segments for background compaction.      |

**Why dense 32-bit internal `doc_id`s (`0..max_doc-1`) per segment instead of 128-bit UUIDs in posting lists?** A popular term like `"wireless"` may appear in 50 million documents. Storing 16-byte UUIDs would consume 800 MB for a single posting list! Sorted 32-bit integers allow **delta encoding** (`[102, 105, 106] -> [102, +3, +1]`) + SIMD bit-packing down to a few bits per document, shrinking posting lists by ~10x and keeping them hot in the OS page cache.

### term_dictionary (`.tip` FST Index + `.tim` Term Blocks)

| Column               | Type         | Constraints              | Why It Exists                                                                                           |
| -------------------- | ------------ | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| segment_id           | VARCHAR(64)  | PK (composite), FK       | Each immutable segment maintains its own self-contained term dictionary.                                |
| field_name           | VARCHAR(128) | PK (composite)           | Scopes terms per field (`title:run` vs `description:run`) so field boosts and norms stay independent.   |
| term                 | STRING       | PK (composite, FST)      | Analyzed token; prefix-index stored in a RAM-resident Finite State Transducer (FST) pointing to block.  |
| doc_freq             | INT          | NOT NULL                 | Number of documents in the segment containing `term`; feeds BM25 Inverse Document Frequency (`IDF`).    |
| total_term_freq      | BIGINT       | NOT NULL                 | Total occurrences across all docs in the segment for corpus statistics.                                 |
| block_offset         | BIGINT       | NOT NULL                 | Exact byte offset into the `inverted_index` `.doc` posting file for O(1) disk/page-cache seek.          |

### inverted_index (Posting Lists + Positions + Norms)

| Column               | Type         | Constraints              | Why It Exists                                                                                           |
| -------------------- | ------------ | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| segment_id           | VARCHAR(64)  | PK (composite), FK       | Owning segment.                                                                                         |
| block_offset         | BIGINT       | PK (composite)           | Target address referenced by `term_dictionary.block_offset`.                                            |
| doc_ids_delta        | `INT[]`      | FOR bit-packed + skips   | Sorted internal `doc_id` list with skip-list pointers every 128 docs so `AND` intersections leapfrog.   |
| term_freqs           | `INT[]`      | Parallel to `doc_ids`    | Per-document term frequency (`TF`) plugged into BM25 saturating TF formula.                             |
| positions            | `INT[][]`    | `.pos` file              | Token word positions within each matching document, required to verify `"running shoes"` phrase adjacency.|
| norms                | `BYTE[]`     | `.nvd` 1-byte quantized  | Pre-computed field-length normalization factor so matches in short titles outscore matches in huge bodies.|

### doc_values & stored_fields (Columnar Sort/Aggs vs Row `_source` Fetch)

| Column                            | Type          | Constraints              | Why It Exists                                                                                           |
| --------------------------------- | ------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| doc_values.segment_id             | VARCHAR(64)   | PK (composite), FK       | Owning segment.                                                                                         |
| doc_values.field_name             | VARCHAR(128)  | PK (composite)           | Non-analyzed field (`price`, `created_at`, `brand.keyword`).                                            |
| doc_values.doc_id                 | INT           | PK (composite)           | O(1) columnar array lookup `doc_id -> value` for sorting, range filters, and histograms.                |
| doc_values.column_value           | BYTES/NUMERIC | GCD/delta compressed     | Stored column-wise on disk (OS page cache) instead of JVM heap to avoid OutOfMemory pauses.             |
| stored_fields.segment_id          | VARCHAR(64)   | PK (composite), FK       | Owning segment.                                                                                         |
| stored_fields.doc_id              | INT           | PK (composite)           | Internal segment document ordinal.                                                                      |
| stored_fields._id                 | VARCHAR(255)  | Indexed in `_id` lookup  | External application primary key used for routing, deduplication, and delete/update lookups.            |
| stored_fields._source             | BYTES         | LZ4/Zstd 16KB blocks     | Compressed original JSON document decompressed ONLY for the final global top-N results in phase 2.      |

---

## ER Diagram

```mermaid
erDiagram
    index_shards ||--o{ segments : "flushes and merges immutable segments"
    segments ||--o{ term_dictionary : "indexes analyzed terms via FST"
    term_dictionary ||--|| inverted_index : "points to posting block_offset"
    segments ||--o{ doc_values : "stores columnar sort/agg values"
    segments ||--o{ stored_fields : "compresses _source JSON per doc_id"

    index_shards {
        VARCHAR index_name PK
        INT shard_id PK
        ENUM role PK
        INT refresh_interval
        JSONB analyzer_config
    }
    segments {
        VARCHAR segment_id PK
        INT shard_id FK
        INT max_doc
        BITSET live_docs
        BIGINT size_bytes
    }
    term_dictionary {
        VARCHAR segment_id PK, FK
        VARCHAR field_name PK
        STRING term PK
        INT doc_freq
        BIGINT total_term_freq
        BIGINT block_offset
    }
    inverted_index {
        VARCHAR segment_id PK, FK
        BIGINT block_offset PK
        ARRAY doc_ids_delta
        ARRAY term_freqs
        ARRAY positions
        BYTES norms
    }
    doc_values {
        VARCHAR segment_id PK, FK
        VARCHAR field_name PK
        INT doc_id PK
        BYTES column_value
    }
    stored_fields {
        VARCHAR segment_id PK, FK
        INT doc_id PK
        VARCHAR _id
        BYTES _source
    }
```

---

## Data Flow

### Indexing (Write Path)

1. **Document ingested** -- A JSON document is submitted to the index API. The coordinating node routes it to the correct primary shard based on a hash of the document's \_id.

2. **Text analysis** -- For each text field, the configured analyzer processes the content:

   - **Tokenizer**: splits "The quick brown fox" into ["The", "quick", "brown", "fox"]
   - **Lowercase filter**: ["the", "quick", "brown", "fox"]
   - **Stop word filter**: ["quick", "brown", "fox"] (removes "the")
   - **Stemmer**: ["quick", "brown", "fox"] (or ["run", "shoe"] from "running shoes")

3. **In-memory buffer** -- Analyzed terms and their positions are added to an in-memory buffer (the "indexing buffer"). The document's \_source is also buffered.

4. **Refresh (new segment)** -- Every refresh_interval (default 1 second), the in-memory buffer is flushed to a new, small, immutable segment on disk. The segment contains the inverted index, doc values, stored fields, and norms for the buffered documents. After refresh, new documents become searchable.

5. **Segment merging** -- Over time, many small segments accumulate. A background merge policy combines small segments into larger ones, physically removes deleted documents (those marked in live_docs), and optimizes the data layout. This is similar to LSM-tree compaction. Merging is the only time data is physically rewritten.

6. **Replication** -- After the primary shard writes the segment, the operation is replicated to all replica shards for fault tolerance and read throughput.

### Querying (Read Path)

7. **Query parsing** -- The query string (e.g., "running shoes size 10") is parsed and analyzed using the same analyzer as the indexed field. This ensures "running" is stemmed to "run" to match indexed "run."

8. **Shard fan-out** -- The coordinating node sends the query to all shards (primary or replica) in parallel. Each shard searches independently.

9. **Per-shard search** -- On each shard:

   - Look up each query term in the **term_dictionary** (FST) to get the block_offset
   - Load the **posting list** from the **inverted_index** at that offset
   - For multi-term queries, intersect or union posting lists (AND/OR)
   - For phrase queries, check term **positions** for adjacency

10. **Scoring with BM25** -- Each matching document is scored:

    - **TF (term frequency)**: how often the term appears in the document
    - **IDF (inverse document frequency)**: how rare the term is across all documents
    - **Field length normalization (norms)**: shorter fields score higher (a match in a 5-word title is more relevant than in a 5000-word body)

11. **Top-N per shard** -- Each shard returns its top-N scored documents (only doc_ids and scores, not full documents).

12. **Coordinating node merge** -- The coordinating node merges top-N results from all shards, re-sorts globally, and takes the final top-N. If sorting by a field (e.g., price), **doc_values** are used instead of BM25 scores.

13. **Fetch phase** -- For the final top-N documents, **stored_fields** (\_source) are fetched from the relevant shards and returned to the client.

### Indexing (Write Path) Flow

```mermaid
flowchart TD
    A[JSON document submitted] --> B[Coordinating node routes<br/>to primary shard by _id hash]
    B --> C[Text analysis pipeline]
    C --> C1[Tokenizer: split into tokens]
    C1 --> C2[Lowercase filter]
    C2 --> C3[Stop word removal]
    C3 --> C4[Stemmer]
    C4 --> D[Add to in-memory buffer]
    D --> E{Refresh interval<br/>elapsed?}
    E -- Yes --> F[Flush to new immutable segment]
    F --> G[Segment contains:<br/>inverted index + doc values<br/>+ stored fields + norms]
    G --> H[Documents become searchable]
    E -- No --> D
    G --> I[Replicate to replica shards]
    G --> J{Too many small<br/>segments?}
    J -- Yes --> K[Merge segments<br/>+ remove deleted docs]
    J -- No --> L[Done]
```

### Querying (Read Path) Flow

```mermaid
flowchart TD
    A[Query string received] --> B[Parse and analyze query<br/>with same analyzer as index]
    B --> C[Coordinating node fans out<br/>to all shards in parallel]
    C --> D[Per-shard search]
    D --> D1[Look up terms in<br/>Term Dictionary / FST]
    D1 --> D2[Load posting lists<br/>from inverted index]
    D2 --> D3{Multi-term query?}
    D3 -- AND --> D4[Intersect posting lists]
    D3 -- OR --> D5[Union posting lists]
    D3 -- Phrase --> D6[Check term positions<br/>for adjacency]
    D4 --> E[Score with BM25:<br/>TF x IDF x norms]
    D5 --> E
    D6 --> E
    E --> F[Return top-N doc IDs + scores]
    F --> G[Coordinating node merges<br/>top-N from all shards]
    G --> H[Fetch stored_fields<br/>for final top-N]
    H --> I[Return results to client]
```

---

## Interview Discussion Points

**Q: Why inverted index instead of a B-tree?**
B-trees are optimized for exact match and range queries on structured data. Full-text search requires finding documents containing ANY of the query terms, ranked by relevance. An inverted index directly maps terms to documents, making this O(1) per term lookup + O(K) for K matching documents. A B-tree would require scanning all documents.

**Q: What is the trade-off with refresh_interval?**
Lower refresh_interval (e.g., 100ms) means near-real-time search but creates many small segments, increasing merge overhead. Higher refresh_interval (e.g., 30s) means better write throughput and fewer segments but documents are not searchable for up to 30 seconds. For logging use cases, 30s is fine. For e-commerce product search, 1s is typical.

**Q: How does Elasticsearch handle updates?**
Documents are immutable within segments. An "update" is actually a delete (mark in live_docs) + re-index (write to a new segment). This is why updates are more expensive than inserts, and why partial updates still reindex the entire document.

**Q: Why does Elasticsearch use BM25 instead of TF-IDF?**
BM25 improves on TF-IDF by adding term frequency saturation (diminishing returns beyond a certain TF) and configurable document length normalization. In practice, BM25 produces better ranking for most use cases and is the default since Elasticsearch 5.0.

**Q: How does sharding affect search accuracy?**
IDF (inverse document frequency) is computed per-shard, not globally. If term distribution is uneven across shards, scores may be slightly inaccurate. This is usually negligible for large indices but can matter for small ones. A `dfs_query_then_fetch` search type computes global IDF at the cost of an extra round trip.
