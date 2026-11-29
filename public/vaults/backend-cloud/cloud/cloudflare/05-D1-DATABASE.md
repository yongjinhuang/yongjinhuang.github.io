# Cloudflare D1 Database

D1 is Cloudflare's serverless SQLite database, designed to run at the edge alongside Workers. It provides a familiar SQL interface with automatic replication and zero configuration. Think of it as "SQLite as a managed service at the edge."

---

## Table of Contents

1. [What Is D1?](#what-is-d1)
2. [Architecture](#architecture)
3. [Usage with Workers](#usage-with-workers)
4. [Replication and Consistency](#replication-and-consistency)
5. [Limitations](#limitations)
6. [When to Use D1](#when-to-use-d1)
7. [Comparison with Other Databases](#comparison-with-other-databases)
8. [Common Interview Questions](#common-interview-questions)

---

## What Is D1?

D1 takes SQLite -- the most deployed database in the world -- and makes it available as a managed service in Cloudflare's edge network.

```
Traditional database:
  Worker (edge, Tokyo) ----network----> PostgreSQL (us-east-1)
  Latency: 150-300ms per query

D1:
  Worker (edge, Tokyo) ----local----> D1 read replica (Tokyo)
  Latency: <5ms for reads
```

### Key Properties

| Property | Details |
| -------- | ------- |
| **Engine** | SQLite (full SQL support) |
| **API** | SQL via Workers binding |
| **Read latency** | <5ms (from edge read replica) |
| **Write latency** | Higher (must reach primary) |
| **Max DB size** | 10 GB |
| **Max databases** | 50,000 per account |
| **Pricing** | Free tier: 5M reads/day, 100K writes/day |
| **Backups** | Automatic, point-in-time recovery |

---

## Architecture

```
+----------------------------------------------------------+
|                    D1 Database                             |
|                                                           |
|  Primary (single region - auto-selected)                  |
|  +------------------+                                     |
|  | SQLite Primary   |  <-- All writes go here             |
|  | (durable, WAL)   |                                     |
|  +------------------+                                     |
|         |                                                  |
|         v (async replication)                              |
|  Read Replicas (global, at edge)                          |
|  +--------+  +--------+  +--------+  +--------+          |
|  | Tokyo  |  | London |  | NYC    |  | Sydney |          |
|  | replica|  | replica|  | replica|  | replica|          |
|  +--------+  +--------+  +--------+  +--------+          |
|                                                           |
+----------------------------------------------------------+
```

### Write Path

```
Worker (Tokyo) -> Write request -> D1 Primary (auto-region)
                                   -> WAL commit
                                   -> Async replicate to edge
                                   -> Return result to Worker
```

### Read Path

```
Worker (Tokyo) -> Read request -> D1 Read Replica (Tokyo)
                                   -> Local SQLite query
                                   -> Return result (<5ms)
```

---

## Usage with Workers

```javascript
export default {
  async fetch(request, env) {
    // Simple query
    const { results } = await env.DB.prepare(
      "SELECT * FROM users WHERE id = ?"
    ).bind(1).all();

    // Insert
    await env.DB.prepare(
      "INSERT INTO users (name, email) VALUES (?, ?)"
    ).bind("Alice", "alice@example.com").run();

    // Batch (multiple statements in one round-trip)
    const results = await env.DB.batch([
      env.DB.prepare("INSERT INTO orders (user_id, total) VALUES (?, ?)").bind(1, 99.99),
      env.DB.prepare("UPDATE users SET order_count = order_count + 1 WHERE id = ?").bind(1),
    ]);

    // First result
    const user = await env.DB.prepare(
      "SELECT * FROM users WHERE email = ?"
    ).bind("alice@example.com").first();

    // Raw (multiple statements, no bindings -- use with caution)
    const raw = await env.DB.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    `);

    return Response.json(results);
  },
};
```

### Query Methods

| Method | Returns | Use Case |
| ------ | ------- | -------- |
| `.all()` | `{ results, meta }` | Multiple rows |
| `.first()` | Single object or null | Single row lookup |
| `.run()` | `{ meta }` (no results) | INSERT/UPDATE/DELETE |
| `.raw()` | Array of arrays | Raw column values |
| `.batch([])` | Array of results | Multiple queries in one round-trip |

---

## Replication and Consistency

When **D1 Global Read Replication** is enabled on a database, Cloudflare automatically maintains regional read replicas across the globe alongside the single primary Durable Object-backed SQLite instance. Without read replication (or without using the Sessions API), queries route directly to the primary.

| Operation | Consistency | Latency |
| --------- | ----------- | ------- |
| **Read (via `withSession` replica)** | Sequential / bookmark-consistent within session | <5-20ms (nearest regional replica) |
| **Read (direct `env.DB` without session)** | Strongly consistent (routed to primary) | 50-200ms (distance to primary) |
| **Write** | Strongly consistent (serialized at primary) | 50-200ms |
| **Batch** | Atomic transaction (all-or-nothing at primary) | 50-200ms |

### Sessions API (`withSession`) & Bookmark Consistency

To avoid stale reads across distributed regional replicas (read-your-own-writes), D1 provides the **Sessions API** (`env.DB.withSession(constraintOrBookmark)`). Each session tracks a **commit bookmark** representing the database state sequence number:

- `'first-unconstrained'` (default): First read hits the nearest regional replica regardless of lag; subsequent queries in the session never go backward in state.
- `'first-primary'`: First query goes to the primary to capture the latest bookmark, guaranteeing linearizable freshness before subsequent replica reads.
- `<bookmark>` string: Pass the bookmark returned by `session.getBookmark()` (e.g., via a response header or cookie) into the next HTTP request so a user always sees a replica caught up to at least their own prior write.

```javascript
export default {
  async fetch(request, env) {
    const incomingBookmark =
      request.headers.get("x-d1-bookmark") ?? "first-unconstrained";
    const session = env.DB.withSession(incomingBookmark);

    if (request.method === "POST") {
      const { name, email } = await request.json();
      await session
        .prepare("INSERT INTO users (name, email) VALUES (?, ?)")
        .bind(name, email)
        .run();
    }

    // Guaranteed to see at least the state at incomingBookmark (and any write above)
    const { results } = await session
      .prepare("SELECT id, name, email FROM users ORDER BY id DESC LIMIT 20")
      .all();

    const latestBookmark = session.getBookmark();
    return Response.json(results, {
      headers: latestBookmark ? { "x-d1-bookmark": latestBookmark } : {},
    });
  },
};
```

---

## Limitations

| Limitation | Details |
| ---------- | ------- |
| **Max DB size** | 10 GB |
| **Max row size** | 1 MB (SQLite limit) |
| **Max rows per query** | 5,000 (configurable) |
| **Concurrent writes** | Serialized at primary (SQLite WAL mode) |
| **No JOINs across DBs** | Each D1 database is independent |
| **No stored procedures** | SQLite does not support stored procedures |
| **No extensions** | Cannot load SQLite extensions (e.g., FTS5 is built-in) |
| **No streaming results** | Entire result set loaded into memory |

### SQLite-Specific Considerations

- **Type affinity** -- SQLite is dynamically typed (columns suggest types but don't enforce)
- **No ENUM type** -- Use CHECK constraints instead
- **No ALTER COLUMN** -- Must recreate table to change column type
- **Single-writer** -- SQLite allows one writer at a time (WAL mode improves concurrency for reads)

---

## When to Use D1

### Good Fit

| Use Case | Why |
| -------- | --- |
| **Edge-first applications** | Low-latency reads from nearest PoP |
| **Small-medium datasets** | <10 GB fits well |
| **Read-heavy workloads** | Replicas at every edge PoP |
| **Simple schemas** | Standard SQL, familiar to everyone |
| **Serverless full-stack** | Pairs naturally with Workers + R2 |
| **Multi-tenant** | One D1 database per tenant (up to 50K DBs) |

### Poor Fit

| Use Case | Use Instead |
| -------- | ----------- |
| **Large datasets (>10 GB)** | PostgreSQL, MySQL |
| **Write-heavy workloads** | PostgreSQL (concurrent writers) |
| **Complex queries/JOINs** | PostgreSQL |
| **Full-text search** | Elasticsearch (D1 has basic FTS5) |
| **Global strong consistency** | Spanner, CockroachDB |
| **Real-time updates** | Durable Objects |

---

## Comparison with Other Databases

| Feature | D1 | Supabase (Postgres) | PlanetScale (MySQL) | DynamoDB |
| ------- | -- | ------------------- | ------------------- | -------- |
| **Engine** | SQLite | PostgreSQL | MySQL (Vitess) | NoSQL |
| **Max size** | 10 GB | 500 MB (free) - 500 GB+ | Cluster-dependent (unlimited sharded) | Unlimited |
| **Edge reads** | Yes (regional read replicas) | Read replicas (paid) | Read-only regions (paid) | Global Tables (multi-region) |
| **Consistency** | Sequential sessions (`withSession`), strong writes | Strong | Strong | Eventual or strong |
| **Pricing** | Generous free tier + usage | Free tier, then compute/usage | Instance-based (~$39+/mo; retired free tier & per-row billing) | Per RCU/WCU or on-demand |
| **SQL** | SQLite SQL | Full PostgreSQL | MySQL | No (DynamoDB API) |
| **Workers integration** | Native binding | HTTP/TCP (Hyperdrive) | HTTP / Hyperdrive | HTTP (AWS SDK) |
| **Serverless** | Yes | Managed instances | Managed Vitess clusters | Yes |

---

## Common Interview Questions

1. **What is D1 and how does it differ from a traditional database?** D1 is managed SQLite at the edge. Reads come from replicas at each Cloudflare PoP (<5ms). Writes go to a single primary. Unlike traditional databases, there's no connection management -- Workers access D1 via a direct binding.

2. **When would you use D1 vs Hyperdrive?** D1 for new databases that fit in 10 GB and are read-heavy. Hyperdrive for existing PostgreSQL/MySQL databases that you can't migrate -- it provides connection pooling and query caching at the edge.

3. **What are D1's consistency guarantees?** Writes are strongly consistent and serialized at the single primary. With Global Read Replication enabled, Workers use the **Sessions API** (`env.DB.withSession(bookmark)`) to achieve sequential read-your-own-writes consistency across regional replicas: passing `session.getBookmark()` between requests ensures replicas never serve a state older than the client's bookmark.

4. **Can D1 replace PostgreSQL?** For small, read-heavy workloads at the edge, yes. For large datasets, write-heavy workloads, complex queries, or when you need PostgreSQL extensions (PostGIS, pgvector), no.

5. **How does D1 handle concurrent writes?** SQLite uses WAL (Write-Ahead Logging) mode with a single writer. Writes are serialized at the primary. This is fine for moderate write volumes but becomes a bottleneck for write-heavy workloads.
