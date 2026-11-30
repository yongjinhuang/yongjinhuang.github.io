# Modern Database Landscape 2026

## Introduction

The database landscape in 2026 is defined by three converging trends: **serverless scaling** (databases that scale to zero and auto-scale without manual intervention), **embedded databases** (SQLite running everywhere from edge functions to mobile apps), and **AI-native storage** (vector databases becoming a standard part of the stack). Understanding these trends -- and more importantly, when each database type is the right choice -- is what separates backend engineers who can design systems from those who just follow tutorials.

This guide covers the new generation of databases that interviewers expect you to know deeply: their architectures, trade-offs, and the specific scenarios where each excels.

---

## Database Landscape Overview

```mermaid
flowchart TD
    subgraph Tax["MODERN DATABASE TAXONOMY (2026)"]
        Rel["RELATIONAL<br/>PostgreSQL (traditional) / Neon (serverless) / Supabase (Pg + BaaS) / PlanetScale (Vitess)"]
        NewSQL["NEWSQL (Distributed SQL)<br/>CockroachDB (Spanner) / TiDB (HTAP) / YugabyteDB (Postgres)"]
        Emb["EMBEDDED<br/>SQLite (local) / Turso (libSQL) / DuckDB (analytics)"]
        Vec["VECTOR (AI/ML)<br/>pgvector (Postgres) / Pinecone (managed) / Weaviate (hybrid) / Qdrant (Rust)"]
        Analytic["ANALYTICS / TIME-SERIES<br/>ClickHouse (OLAP) / TimescaleDB (time-series) / DuckDB (embedded)"]
    end
```

---

## NewSQL: Distributed SQL Databases

### CockroachDB Architecture

CockroachDB implements the Spanner model: globally distributed SQL with serializable isolation and automatic sharding. Understanding its architecture reveals why distributed SQL is fundamentally different from traditional Postgres replication.

```mermaid
flowchart TD
    subgraph CRDB["COCKROACHDB ARCHITECTURE"]
        SQL["SQL Layer<br/>SQL Parser -&gt; Optimizer -&gt; Distributed Execution Engine"]
        Txn["Transaction Layer<br/>MVCC + Serializable Isolation + Hybrid Logical Clocks (HLC)"]
        Dist["Distribution Layer<br/>Range-based sharding (64MB default), auto split/merge, Raft consensus (3 or 5 replicas)"]
        Store["Storage Layer<br/>Pebble (LSM-tree key-value store)"]

        SQL --> Txn --> Dist --> Store

        subgraph Nodes["Multi-Region Raft Data Distribution (* = Raft Leader)"]
            N1[("Node 1 (US-East)<br/>Range A, Range B*, Range D")]
            N2[("Node 2 (EU-West)<br/>Range A, Range C, Range D*")]
            N3[("Node 3 (AP-South)<br/>Range A, Range B, Range C*")]
        end
        Store --> N1 & N2 & N3
    end
```

**Key Interview Points:**

- **Serializable isolation** (not READ COMMITTED like most Postgres setups) prevents anomalies but adds latency
- **Raft consensus** per range means writes require majority acknowledgment across replicas
- **Hybrid Logical Clocks** provide causal ordering without GPS clocks (unlike Google Spanner's TrueTime)
- **Locality-optimized** reads: configure table data to be pinned to specific regions

```sql
-- CockroachDB: Multi-region table configuration
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  region TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
) LOCALITY REGIONAL BY ROW;

-- Pin data to specific regions for compliance (GDPR)
ALTER TABLE users SET LOCALITY REGIONAL BY ROW AS region;

-- Global tables (replicated to all regions, fast reads everywhere)
CREATE TABLE feature_flags (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
) LOCALITY GLOBAL;
-- Reads from any region, writes go to a single leaseholder
```

### TiDB (HTAP)

TiDB combines OLTP and OLAP in a single system. The key architectural innovation is separating row storage (TiKV) from columnar storage (TiFlash).

```mermaid
flowchart TD
    subgraph TiDB["TiDB HTAP ARCHITECTURE"]
        Srv["TiDB Server<br/>(Stateless SQL Layer &amp; Cost-Based Optimizer)"]
        TiKV[("TiKV (Row Store — OLTP)<br/>Fast point lookups &amp; transactions")]
        TiFlash[("TiFlash (Column Store — OLAP)<br/>Fast aggregations &amp; scans")]

        Srv -->|"OLTP queries"| TiKV
        Srv -->|"OLAP queries"| TiFlash
        TiKV -->|"Raft learner async replication"| TiFlash
    end
```

---

## Serverless Postgres

### Neon Architecture (Deep Dive)

Neon's core innovation is separating compute (Postgres processes) from storage (a distributed page server). This enables true scale-to-zero -- when no queries are running, compute costs nothing.

```mermaid
flowchart TD
    subgraph NeonArch["NEON ARCHITECTURE"]
        subgraph Compute["COMPUTE LAYER (Scales to Zero)"]
            C1["Postgres Process (Primary Compute)<br/>No local data, fetches pages from Pageserver"]
            C2["Postgres Process (Read Replica)<br/>No local data, fetches pages from Pageserver"]
        end
        subgraph Storage["STORAGE LAYER (Always On)"]
            SK["Safekeeper Cluster (WAL Durability)<br/>Receives WAL from compute, 3-node Paxos quorum"]
            PS["Pageserver<br/>Materializes pages from WAL, caches hot pages, serves on demand"]
            S3[("Cloud Object Storage (S3)<br/>Long-term archival, PITR, instant copy-on-write branching")]
        end
        C1 -->|"Stream WAL"| SK --> PS
        C1 & C2 <-->|"GetPage@LSN"| PS
        PS <--> S3
    end
```

**Why This Architecture Matters:**

1. **Branching**: Create a full copy of your database in seconds (copy-on-write, like git). Use branches for dev environments, CI testing, and staging.
2. **Point-in-time recovery**: Restore to any moment in the WAL history.
3. **Scale-to-zero**: When no queries arrive, compute shuts down. You only pay for storage.
4. **Autoscaling**: Compute scales from 0.25 vCPU to 8 vCPU based on query load.

```typescript
// Neon branching for CI/CD
// Create a branch for each pull request
const { execSync } = require('child_process');

// In CI pipeline
const branchName = process.env.PR_BRANCH;

// Create Neon branch via API
const response = await fetch(
  'https://console.neon.tech/api/v2/projects/my-project/branches',
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.NEON_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      branch: {
        name: `pr-${branchName}`,
        parent_id: 'main-branch-id',
      },
      endpoints: [
        {
          type: 'read_write',
        },
      ],
    }),
  }
);

const { branch, endpoints } = await response.json();
const connectionString = endpoints[0].connection_uri;

// Run migrations on the branch
execSync(`DATABASE_URL="${connectionString}" npx prisma migrate deploy`);

// Run tests against the branch
execSync(`DATABASE_URL="${connectionString}" npm test`);

// Branch auto-deletes when PR is merged (via webhook)
```

### Supabase Architecture

Supabase wraps PostgreSQL with a comprehensive backend-as-a-service layer.

```mermaid
flowchart TD
    subgraph Supa["SUPABASE ARCHITECTURE"]
        SDK["CLIENT: supabase-js SDK<br/>Auto-generated REST client, Realtime WebSocket, JWT Auth, S3 Storage"]
        subgraph API["API LAYER (Behind Kong / Gateway)"]
            REST["PostgREST<br/>(Auto REST from schema)"]
            Auth["Auth (GoTrue)<br/>(JWT, OAuth, Magic Link)"]
            RT["Realtime<br/>(Postgres WAL / Broadcast)"]
            Stor["Storage<br/>(S3-compatible + CDN)"]
        end
        subgraph DB["DATABASE LAYER: PostgreSQL 15+"]
            Ext["Extensions:<br/>RLS (Row-Level Security) / pg_net (HTTP) / pg_graphql / pgvector / pg_cron"]
        end
        SDK --> REST & Auth & RT & Stor --> DB
    end
```

### Row Level Security (RLS)

```sql
-- Supabase RLS: Security at the database layer, not the application layer

-- Enable RLS on table
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only read published posts or their own drafts
CREATE POLICY "read_posts" ON posts
  FOR SELECT
  USING (
    published = true
    OR auth.uid() = author_id
  );

-- Policy: Users can only insert their own posts
CREATE POLICY "insert_posts" ON posts
  FOR INSERT
  WITH CHECK (auth.uid() = author_id);

-- Policy: Users can only update their own posts
CREATE POLICY "update_posts" ON posts
  FOR UPDATE
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

-- Policy: Only admins can delete posts
CREATE POLICY "delete_posts" ON posts
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Supabase Realtime: Subscribe to database changes
-- Client-side (supabase-js)
-- const channel = supabase
--   .channel('public:posts')
--   .on('postgres_changes', {
--     event: 'INSERT',
--     schema: 'public',
--     table: 'posts',
--     filter: 'published=eq.true',
--   }, (payload) => {
--     console.log('New post:', payload.new)
--   })
--   .subscribe()
```

**Interview insight**: RLS moves authorization from the application layer to the database layer. This means every access path to the data -- direct SQL, PostgREST, pg_graphql, functions -- is automatically protected. The trade-off is that RLS policies can become complex and hard to debug, and they add overhead to every query (Postgres must evaluate the policy for each row). For simple applications, RLS is powerful. For complex multi-tenant systems with dynamic permissions, application-level authorization may be more maintainable.

---

## Embedded Databases: The SQLite Renaissance

### Why SQLite in 2026?

```
+------------------------------------------------------------------+
|              SQLITE RENAISSANCE                                  |
+------------------------------------------------------------------+
|                                                                  |
|  WHY SQLITE IS EVERYWHERE NOW:                                   |
|                                                                  |
|  1. Edge computing needs embedded databases                      |
|     (Cannot run Postgres in a V8 isolate)                        |
|                                                                  |
|  2. Single-server is back                                        |
|     (Modern servers: 128 cores, 2TB RAM)                         |
|     (Single-server SQLite handles most workloads)                |
|                                                                  |
|  3. Replication solved                                           |
|     - LiteFS: FUSE-based replication                             |
|     - Litestream: S3-based replication                           |
|     - Turso/libSQL: Managed multi-region                         |
|                                                                  |
|  4. Performance                                                  |
|     - No network round trip (embedded)                           |
|     - Single file (simple ops)                                   |
|     - WAL mode: concurrent reads + single writer                 |
|     - ~50,000 inserts/sec on commodity hardware                  |
|                                                                  |
|  SQLITE LIMITATIONS TO KNOW:                                     |
|  - Single writer (no concurrent writes)                          |
|  - No built-in replication (need LiteFS/Turso)                   |
|  - Limited ALTER TABLE support                                   |
|  - No GRANT/REVOKE (security is filesystem-based)                |
|  - 281 TB max database size (rarely a concern)                   |
|                                                                  |
+------------------------------------------------------------------+
```

### Turso (libSQL)

Turso extends SQLite with replication, making it suitable for distributed applications.

```mermaid
flowchart TD
    subgraph Turso["TURSO / LIBSQL ARCHITECTURE"]
        App["Application Server: Embedded Replica (Local SQLite file)<br/>- All reads are LOCAL (~0ms latency)<br/>- Writes forwarded to Primary"]
        Primary[("Turso Primary (Single Writer)<br/>Handles all writes &amp; replicates WAL frames")]
        R1[("Edge Replica<br/>(Tokyo)")]
        R2[("Edge Replica<br/>(London)")]
        R3[("Edge Replica<br/>(Sao Paulo)")]

        App <-->|"sync (WAL frames) &amp; write forwarding"| Primary
        Primary --> R1 & R2 & R3
    end
```

```typescript
// Turso with embedded replicas
import { createClient } from '@libsql/client';

const db = createClient({
  url: 'file:local-replica.db', // Local embedded replica
  syncUrl: process.env.TURSO_URL, // Remote primary for sync
  authToken: process.env.TURSO_TOKEN,
  syncInterval: 60, // Sync every 60 seconds
});

// Reads: instant (local file)
const users = await db.execute('SELECT * FROM users WHERE active = 1');

// Writes: forwarded to primary, then synced back
await db.execute({
  sql: 'INSERT INTO users (name, email) VALUES (?, ?)',
  args: ['Alice', 'alice@example.com'],
});

// Manual sync (for when you need fresh data)
await db.sync();

// Batch operations (single network round trip)
const result = await db.batch(
  [
    {
      sql: 'INSERT INTO orders (user_id, total) VALUES (?, ?)',
      args: [userId, total],
    },
    {
      sql: 'UPDATE inventory SET quantity = quantity - ? WHERE product_id = ?',
      args: [qty, productId],
    },
  ],
  'write'
); // 'write' means these execute in a transaction
```

### DuckDB for Analytics

```typescript
// DuckDB: Embedded analytical database
// Perfect for: log analysis, data export, aggregations
import * as duckdb from 'duckdb-async';

const db = await duckdb.Database.create(':memory:');

// Query Parquet files directly (no import needed)
const result = await db.all(`
  SELECT
    date_trunc('hour', timestamp) as hour,
    status_code,
    COUNT(*) as request_count,
    AVG(response_time_ms) as avg_response_ms,
    PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY response_time_ms) as p99_ms
  FROM read_parquet('s3://my-bucket/logs/2026-01-*.parquet')
  WHERE timestamp >= '2026-01-01'
  GROUP BY 1, 2
  ORDER BY 1, 2
`);

// Query CSV files
const csvResult = await db.all(`
  SELECT * FROM read_csv_auto('data/users.csv')
  WHERE signup_date > '2025-01-01'
`);

// Export query results to Parquet
await db.run(`
  COPY (
    SELECT * FROM read_csv_auto('raw_data.csv')
    WHERE amount > 0
  ) TO 'cleaned_data.parquet' (FORMAT PARQUET)
`);
```

---

## Modern ORMs

### Drizzle ORM (SQL-Like, Schema-as-Code)

Drizzle's philosophy: "If you know SQL, you know Drizzle." It maps SQL concepts directly to TypeScript, with zero abstraction leakage.

```mermaid
flowchart TD
    subgraph Drizzle["DRIZZLE ORM ARCHITECTURE"]
        Schema["SCHEMA DEFINITION (TypeScript)"] --> Infer["TYPE INFERENCE<br/>(No codegen — pure TS inference)"]
        Infer --> QB["Query Builder (SQL-like API)"]
        QB --> SQL["SQL Generation (Parameterized queries)"]
        SQL --> Driver["Database Driver<br/>(pg, mysql2, better-sqlite3, libsql)"]

        Infer --> Kit["Drizzle Kit (CLI)"]
        Kit --> Gen["generate (create SQL migration files)"]
        Kit --> Push["push (apply schema directly — dev only)"]
        Kit --> Studio["studio (visual database browser)"]
    end
```

```typescript
// drizzle/schema.ts
import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enum
export const userRoleEnum = pgEnum('user_role', ['admin', 'user', 'moderator']);

// Users table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  role: userRoleEnum('role').notNull().default('user'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Posts table
export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  published: boolean('published').notNull().default(false),
  authorId: uuid('author_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Relations (for query builder relational queries)
export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
}));

export const postsRelations = relations(posts, ({ one }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
}));
```

```typescript
// drizzle/queries.ts
import { eq, and, gt, desc, sql, count } from 'drizzle-orm';
import { db } from './db';
import { users, posts } from './schema';

// Type-safe queries -- return types are inferred from schema

// Simple select
async function getActiveUsers() {
  return db.select().from(users).where(eq(users.active, true));
  // Return type: { id: string, name: string, email: string, ... }[]
}

// Select specific columns
async function getUserNames() {
  return db.select({ id: users.id, name: users.name }).from(users);
  // Return type: { id: string, name: string }[]
}

// Complex query with joins
async function getPublishedPostsWithAuthors() {
  return db
    .select({
      postId: posts.id,
      postTitle: posts.title,
      authorName: users.name,
      authorEmail: users.email,
    })
    .from(posts)
    .innerJoin(users, eq(posts.authorId, users.id))
    .where(eq(posts.published, true))
    .orderBy(desc(posts.createdAt))
    .limit(20);
}

// Relational queries (similar to Prisma's include)
async function getUserWithPosts(userId: string) {
  return db.query.users.findFirst({
    where: eq(users.id, userId),
    with: {
      posts: {
        where: eq(posts.published, true),
        orderBy: [desc(posts.createdAt)],
        limit: 10,
      },
    },
  });
}

// Aggregations
async function getPostCountByAuthor() {
  return db
    .select({
      authorId: posts.authorId,
      authorName: users.name,
      postCount: count(posts.id),
    })
    .from(posts)
    .innerJoin(users, eq(posts.authorId, users.id))
    .groupBy(posts.authorId, users.name)
    .orderBy(desc(count(posts.id)));
}

// Upsert (insert or update on conflict)
async function upsertUser(data: { email: string; name: string }) {
  return db
    .insert(users)
    .values({ email: data.email, name: data.name })
    .onConflictDoUpdate({
      target: users.email,
      set: { name: data.name, updatedAt: new Date() },
    })
    .returning();
}

// Transaction
async function createPostWithTags(
  postData: { title: string; content: string; authorId: string },
  tagNames: string[]
) {
  return db.transaction(async (tx) => {
    const [post] = await tx.insert(posts).values(postData).returning();

    if (tagNames.length > 0) {
      await tx
        .insert(postTags)
        .values(tagNames.map((name) => ({ postId: post.id, tagName: name })));
    }

    return post;
  });
}

// Raw SQL (when the query builder is insufficient)
async function customQuery() {
  return db.execute(sql`
    SELECT
      u.name,
      COUNT(p.id) as post_count,
      MAX(p.created_at) as latest_post
    FROM ${users} u
    LEFT JOIN ${posts} p ON p.author_id = u.id
    WHERE u.active = true
    GROUP BY u.id, u.name
    HAVING COUNT(p.id) > 5
  `);
}
```

### Prisma (Schema-First)

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  role      Role     @default(USER)
  active    Boolean  @default(true)
  posts     Post[]
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@map("users")
}

model Post {
  id        String   @id @default(uuid())
  title     String
  content   String
  published Boolean  @default(false)
  author    User     @relation(fields: [authorId], references: [id], onDelete: Cascade)
  authorId  String   @map("author_id")
  createdAt DateTime @default(now()) @map("created_at")

  @@index([authorId])
  @@map("posts")
}

enum Role {
  ADMIN
  USER
  MODERATOR
}
```

```typescript
// Prisma queries (generated client)
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Find with relations (Prisma's include is its strongest feature)
async function getUserWithPosts(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      posts: {
        where: { published: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });
}

// Select only needed fields (reduces data transfer)
async function getUserNames() {
  return prisma.user.findMany({
    select: {
      id: true,
      name: true,
    },
  });
}

// Complex filtering
async function searchUsers(query: string) {
  return prisma.user.findMany({
    where: {
      AND: [
        { active: true },
        {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    },
  });
}
```

### Drizzle vs Prisma Comparison

```
+-------------------+------------------+------------------+
| Feature           | Drizzle          | Prisma           |
+-------------------+------------------+------------------+
| Schema Definition | TypeScript       | Prisma DSL       |
| Type Generation   | Inference (0ms)  | Codegen (build)  |
| Query Style       | SQL-like         | Fluent/Object    |
| Raw SQL           | First-class      | Escape hatch     |
| Bundle Size       | ~25KB            | ~800KB           |
| Serverless Ready  | Yes (lightweight)| Yes (Accelerate) |
| Migration Tool    | drizzle-kit      | prisma migrate   |
| Edge Compatible   | Yes              | Via Accelerate   |
| Learning Curve    | SQL knowledge    | Prisma DSL       |
| Join Support      | Native SQL joins | Limited (include)|
| Performance       | Faster (thinner) | Slightly slower  |
| Ecosystem         | Growing          | Mature           |
| Studio/GUI        | Drizzle Studio   | Prisma Studio    |
+-------------------+------------------+------------------+
```

**Interview insight**: Choose Drizzle when you want SQL-level control, minimal bundle size (critical for serverless/edge), and zero codegen. Choose Prisma when your team prefers a higher-level abstraction, needs the mature migration system, and values the extensive documentation and community.

---

## Vector Databases for AI/RAG

### pgvector (Postgres Extension)

```mermaid
flowchart TD
    subgraph RAG["VECTOR SEARCH ARCHITECTURE (RAG)"]
        subgraph Idx["1. INDEXING (Offline)"]
            Doc["Document"] --> Chunk["Chunk"] --> Emb1["Embed (OpenAI)"] --> Store[("Store (pgvector)<br/>Indexes: HNSW (Graph) / IVFFlat")]
        end
        subgraph Qry["2. QUERYING (Online)"]
            UQ["User Query"] --> Emb2["Embed"] --> Sim["Similarity Search<br/>(&lt;-&gt; L2 / &lt;=&gt; Cosine / &lt;#&gt; Inner Product)"]
            Sim --> TopK["Top-K Chunks"] --> Prompt["Inject into LLM Prompt"] --> Ans["Generate Answer"]
        end
        Store -.-> Sim
    end
```

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create table with vector column
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  embedding vector(1536),  -- OpenAI ada-002 dimension
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create HNSW index for fast similarity search
CREATE INDEX ON documents
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- Similarity search (find 5 most similar documents)
SELECT
  id,
  content,
  metadata,
  1 - (embedding <=> $1::vector) as similarity  -- cosine similarity
FROM documents
WHERE metadata->>'category' = 'engineering'      -- pre-filter
ORDER BY embedding <=> $1::vector                -- nearest neighbor
LIMIT 5;
```

```typescript
// pgvector with Drizzle ORM
import {
  pgTable,
  uuid,
  text,
  jsonb,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { vector } from 'drizzle-orm/pg-core'; // pgvector support in Drizzle

const documents = pgTable(
  'documents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    content: text('content').notNull(),
    metadata: jsonb('metadata').default({}),
    embedding: vector('embedding', { dimensions: 1536 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    embeddingIdx: index('embedding_idx').using(
      'hnsw',
      table.embedding.op('vector_cosine_ops')
    ),
  })
);

// RAG pipeline implementation
async function searchDocuments(query: string, topK: number = 5) {
  // 1. Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query);

  // 2. Similarity search
  const results = await db.execute(sql`
    SELECT
      id,
      content,
      metadata,
      1 - (embedding <=> ${sql.raw(`'[${queryEmbedding.join(',')}]'::vector`)}) as similarity
    FROM documents
    ORDER BY embedding <=> ${sql.raw(`'[${queryEmbedding.join(',')}]'::vector`)}
    LIMIT ${topK}
  `);

  return results;
}

async function generateEmbedding(text: string): Promise<number[]> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: text,
      model: 'text-embedding-3-small',
    }),
  });

  const data = await response.json();
  return data.data[0].embedding;
}
```

### Vector Database Comparison

```
+-------------------+------------------+------------------+------------------+------------------+
| Feature           | pgvector         | Pinecone         | Weaviate         | Qdrant           |
+-------------------+------------------+------------------+------------------+------------------+
| Type              | Pg extension     | Managed SaaS     | Open source      | Open source      |
| Language          | C                | Proprietary      | Go               | Rust             |
| Hosting           | Any Postgres     | Cloud only       | Self/cloud       | Self/cloud       |
| Max Dimensions    | 16,000           | 20,000           | 65,535           | 65,535           |
| Filtering         | SQL WHERE        | Metadata filter  | GraphQL/filter   | Payload filter   |
| Hybrid Search     | Via tsvector     | Sparse vectors   | BM25 + vector    | Sparse + dense   |
| Best For          | Existing Pg      | Zero ops         | Multi-modal      | Performance      |
| Cost              | Free (ext.)      | $70+/mo          | Free/paid        | Free/paid        |
| Scalability       | Single node      | Auto-scale       | Horizontal       | Horizontal       |
+-------------------+------------------+------------------+------------------+------------------+
```

**Interview insight**: For most applications, pgvector is the right starting point because you likely already have Postgres. It handles up to ~5M vectors efficiently on a single node. Only move to a dedicated vector database when you need: (1) >10M vectors, (2) sub-10ms latency at scale, (3) features like hybrid search that pgvector handles less efficiently, or (4) you want to avoid the operational complexity of managing Postgres indexes for vectors alongside your transactional workload.

---

## Database Selection Decision Tree

```mermaid
flowchart LR
    Start{"Primary Workload?"}
    Start --> OLTP["TRANSACTIONAL (OLTP)"]
    Start --> OLAP["ANALYTICAL (OLAP)"]
    Start --> Vec["AI / VECTOR"]
    Start --> Emb["SIMPLE / EMBEDDED"]

    OLTP -->|"Single region"| O1["Neon / Supabase / Standard Postgres"]
    OLTP -->|"Multi-region active-active"| O2["CockroachDB / YugabyteDB"]
    OLTP -->|"Scale-to-zero"| O3["Neon (Postgres) / Turso (SQLite)"]
    OLTP -->|"Edge-first (&lt;10ms reads)"| O4["Turso (embedded replicas) / CF D1"]

    OLAP -->|"Real-time dashboards"| A1["ClickHouse / TimescaleDB"]
    OLAP -->|"Ad-hoc analysis"| A2["DuckDB"]
    OLAP -->|"Mixed OLTP + OLAP"| A3["TiDB (HTAP)"]

    Vec -->|"Already on Postgres"| V1["pgvector"]
    Vec -->|"&gt;10M vectors"| V2["Pinecone / Qdrant"]
    Vec -->|"Multi-modal search"| V3["Weaviate"]

    Emb -->|"Single server app"| E1["SQLite (+ Litestream backup)"]
    Emb -->|"Edge function"| E2["CF D1 / Turso"]
    Emb -->|"Local analytics"| E3["DuckDB"]
```

---

## Connection Pooling Strategies

```
+------------------------------------------------------------------+
|              CONNECTION POOLING COMPARISON                        |
+------------------------------------------------------------------+
|                                                                  |
|  WHY POOLING MATTERS:                                            |
|  - Each Postgres connection uses ~10MB RAM                       |
|  - Default max_connections: 100                                  |
|  - 100 Lambda functions = 100 connections = pool exhausted       |
|  - Connection setup: ~50ms (TCP + TLS + auth)                    |
|                                                                  |
|  +------------------+                                            |
|  | PgBouncer        |  Transaction pooling mode                  |
|  |                  |  - Oldest and most battle-tested            |
|  | Client -> PgB -> |  - Recycles connections after each txn     |
|  |           Postgres|  - Cannot use prepared statements (txn)   |
|  +------------------+  - 10,000+ clients -> 100 PG connections   |
|                                                                  |
|  +------------------+                                            |
|  | Supavisor        |  Supabase's pooler (Elixir-based)         |
|  |                  |  - Named prepared statement support         |
|  |                  |  - Tenant-aware (multi-database)            |
|  |                  |  - Built for serverless workloads           |
|  +------------------+                                            |
|                                                                  |
|  +------------------+                                            |
|  | Neon Pooler      |  Built into Neon (PgBouncer-based)        |
|  |                  |  - Auto-configured (add -pooler to host)   |
|  |                  |  - Handles scale-to-zero reconnection      |
|  |                  |  - Websocket support for edge functions     |
|  +------------------+                                            |
|                                                                  |
|  POOLING MODES:                                                  |
|  +------------------+-------------------------------------------+|
|  | Session          | Client owns connection for entire session ||
|  | Transaction      | Client owns connection for one txn only   ||
|  | Statement        | Client owns connection for one statement  ||
|  +------------------+-------------------------------------------+|
|                                                                  |
|  Best for serverless: TRANSACTION mode                           |
|  (connection released between transactions)                      |
|                                                                  |
+------------------------------------------------------------------+
```

```html preview title="Serverless Postgres Connection Pooler (Direct vs Session vs Transaction) & Neon CoW Branching Lab"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Serverless Postgres Pooler & Neon CoW Lab</title>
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
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 9px; }
  .controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
    gap: 8px; align-items: center;
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 8px 10px;
  }
  .grp { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .lbl { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); margin-right: 2px; }
  button {
    appearance: none; border: 1px solid var(--border); background: var(--panel-alt);
    color: var(--ink); border-radius: 6px; padding: 4px 8px; font-size: 11px;
    font-weight: 600; cursor: pointer; font-family: inherit; transition: all 0.14s ease;
  }
  button:hover { border-color: var(--accent); }
  button.active { background: var(--accent); color: #ffffff; border-color: var(--accent); }
  input[type="range"] { accent-color: var(--accent); width: 110px; cursor: pointer; }
  .val-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums;
    padding: 2px 6px; border-radius: 5px; background: var(--panel-alt); border: 1px solid var(--border);
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 145px), 1fr));
    gap: 7px;
  }
  .metric {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 6px 9px; font-variant-numeric: tabular-nums;
  }
  .metric .k { font-size: 10px; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .metric .v { font-size: 13px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin-top: 1px; }
  .canvas-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
    padding: 8px 10px 6px;
  }
  svg { display: block; width: 100%; height: auto; }
  .explain {
    font-size: 11.5px; color: var(--muted); padding: 6px 10px;
    background: var(--panel-alt); border-radius: 7px; border-left: 3px solid var(--accent);
  }
  .explain strong { color: var(--ink); }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  @keyframes flowAnim { to { stroke-dashoffset: -16; } }
  .flow { stroke-dasharray: 5 3; animation: flowAnim 0.7s linear infinite; }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="grp">
      <span class="lbl">Pool Mode</span>
      <button type="button" class="pm-btn" data-m="direct">Direct TCP</button>
      <button type="button" class="pm-btn" data-m="session">Session</button>
      <button type="button" class="pm-btn active" data-m="txn">Transaction</button>
    </div>
    <div class="grp">
      <span class="lbl">Lambda Burst</span>
      <input type="range" id="burst-slider" min="50" max="600" step="25" value="300" aria-label="Concurrent Lambda burst count" />
      <span class="val-pill" id="burst-val">300 fn</span>
    </div>
    <div class="grp">
      <span class="lbl">Neon CoW</span>
      <button type="button" id="cow-fork" class="active">1. Fork @ 0/1A40</button>
      <button type="button" id="cow-write">2. Write P2 (+8KB)</button>
      <button type="button" id="cow-reset">Base Only</button>
    </div>
  </div>

  <div class="metrics">
    <div class="metric"><div class="k">PG Backends (max=100)</div><div class="v" id="m-pg">24 / 100 · 240 MB RAM</div></div>
    <div class="metric"><div class="k">53300 Errors / Queue</div><div class="v" id="m-err">0 errors · 4 queued</div></div>
    <div class="metric"><div class="k">P95 Connect + Query</div><div class="v" id="m-lat">11 ms (TLS reused)</div></div>
    <div class="metric"><div class="k">Neon Branch Storage</div><div class="v" id="m-cow">0 KB delta (100% CoW)</div></div>
  </div>

  <div class="canvas-card">
    <svg id="db-svg" viewBox="0 0 880 272" role="img" aria-label="Postgres connection pooler multiplexing and Neon copy-on-write LSN branching diagram"></svg>
  </div>

  <div class="explain" id="db-explain"></div>
</div>

<script>
(function () {
  var state = { mode: 'txn', burst: 300, cowStage: 1 }; // cowStage: 0=base, 1=forked, 2=mutated
  var svg = document.getElementById('db-svg');

  function el(tag, attrs, text) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function render() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var burst = state.burst;
    var activeSql = Math.max(1, Math.round(burst * 0.08)); // ~8% actively inside SQL transaction at any millisecond
    var maxConn = 100;
    var poolCap = 24;

    var pgUsed, rejected, queued, p95;
    if (state.mode === 'direct') {
      pgUsed = Math.min(maxConn, burst);
      rejected = Math.max(0, burst - maxConn);
      queued = 0;
      p95 = rejected > 0 ? 'FAIL (SQLSTATE 53300)' : '62 ms (+50ms TCP/TLS)';
    } else if (state.mode === 'session') {
      pgUsed = Math.min(maxConn, burst);
      rejected = burst > 200 ? burst - 200 : 0;
      queued = Math.max(0, Math.min(100, burst - maxConn));
      p95 = burst > maxConn ? (rejected > 0 ? 'TIMEOUT / Pin Exhaust' : '420 ms (Idle Hold)') : '14 ms';
    } else {
      pgUsed = Math.min(poolCap, activeSql);
      rejected = 0;
      queued = Math.max(0, activeSql - poolCap);
      p95 = (9 + queued * 2) + ' ms (Multiplexed)';
    }

    var defs = el('defs', {});
    var mk = el('marker', { id: 'p-arr', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
    mk.appendChild(el('path', { d: 'M 0 1 L 9 5 L 0 9 z', fill: 'var(--accent)' }));
    var mkGood = el('marker', { id: 'g-arr', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
    mkGood.appendChild(el('path', { d: 'M 0 1 L 9 5 L 0 9 z', fill: 'var(--good)' }));
    defs.appendChild(mk); defs.appendChild(mkGood);
    svg.appendChild(defs);

    // Headers & Center Divider
    svg.appendChild(el('text', { x: 16, y: 18, fill: 'var(--muted)', 'font-size': '10.5', 'font-weight': '700' },
      '1. CONNECTION MULTIPLEXING (' + burst + ' LAMBDAS → max_connections = 100)'));
    svg.appendChild(el('text', { x: 458, y: 18, fill: 'var(--muted)', 'font-size': '10.5', 'font-weight': '700' },
      '2. NEON PAGESERVER COPY-ON-WRITE (CoW) BRANCHING BY WAL LSN'));
    svg.appendChild(el('line', { x1: 442, y1: 8, x2: 442, y2: 264, stroke: 'var(--border)', 'stroke-dasharray': '3 3' }));

    // LEFT HALF: Lambda Invocations -> Pooler -> Postgres Backends
    svg.appendChild(el('rect', { x: 16, y: 32, width: 118, height: 162, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--border)', 'stroke-width': '1.2' }));
    svg.appendChild(el('text', { x: 24, y: 48, fill: 'var(--ink)', 'font-size': '10', 'font-weight': '700' }, 'Serverless Burst'));
    svg.appendChild(el('text', { x: 24, y: 64, fill: 'var(--accent)', 'font-size': '11', 'font-family': 'monospace', 'font-weight': '700' }, burst + ' isolates'));
    svg.appendChild(el('text', { x: 24, y: 84, fill: 'var(--good)', 'font-size': '9.4', 'font-family': 'monospace' }, 'SQL active: ' + activeSql));
    svg.appendChild(el('text', { x: 24, y: 100, fill: 'var(--muted)', 'font-size': '9.4', 'font-family': 'monospace' }, 'Idle JS/HTTP: ' + (burst - activeSql)));
    if (rejected > 0) {
      svg.appendChild(el('rect', { x: 23, y: 114, width: 104, height: 42, rx: 5, fill: 'rgba(220,38,38,0.14)', stroke: 'var(--bad)' }));
      svg.appendChild(el('text', { x: 28, y: 130, fill: 'var(--bad)', 'font-size': '9.2', 'font-weight': '700', 'font-family': 'monospace' }, 'FATAL 53300:'));
      svg.appendChild(el('text', { x: 28, y: 145, fill: 'var(--bad)', 'font-size': '9.2', 'font-family': 'monospace' }, rejected + ' dropped!'));
    } else {
      svg.appendChild(el('rect', { x: 23, y: 114, width: 104, height: 42, rx: 5, fill: 'rgba(5,150,105,0.11)', stroke: 'var(--good)' }));
      svg.appendChild(el('text', { x: 28, y: 131, fill: 'var(--good)', 'font-size': '9.2', 'font-weight': '700', 'font-family': 'monospace' }, '0 Dropped'));
      svg.appendChild(el('text', { x: 28, y: 145, fill: 'var(--muted)', 'font-size': '9', 'font-family': 'monospace' }, '100% served'));
    }

    // Middle Pooler Box
    var poolStroke = state.mode === 'txn' ? 'var(--good)' : (state.mode === 'session' ? 'var(--warn)' : 'var(--bad)');
    svg.appendChild(el('rect', { x: 158, y: 52, width: 122, height: 122, rx: 7, fill: 'var(--panel-alt)', stroke: poolStroke, 'stroke-width': '1.6' }));
    svg.appendChild(el('text', { x: 166, y: 69, fill: poolStroke, 'font-size': '10', 'font-weight': '700' },
      state.mode === 'direct' ? 'Bypassed (Direct)' : (state.mode === 'session' ? 'PgBouncer Session' : 'Txn Pooler (-pooler)')));
    svg.appendChild(el('text', { x: 166, y: 88, fill: 'var(--ink)', 'font-size': '9.2', 'font-family': 'monospace' },
      state.mode === 'direct' ? '1 client = 1 backend' : (state.mode === 'session' ? 'Pinned until close' : 'Release on COMMIT')));
    svg.appendChild(el('text', { x: 166, y: 106, fill: 'var(--muted)', 'font-size': '9', 'font-family': 'monospace' },
      'Wait queue: ' + queued));
    svg.appendChild(el('text', { x: 166, y: 124, fill: 'var(--muted)', 'font-size': '8.8', 'font-family': 'monospace' },
      state.mode === 'txn' ? 'SET LOCAL: SAFE' : 'Session vars: pinned'));
    svg.appendChild(el('text', { x: 166, y: 140, fill: 'var(--muted)', 'font-size': '8.8', 'font-family': 'monospace' },
      state.mode === 'txn' ? 'Pool cap: 24 conns' : 'Cap: max_connections'));

    svg.appendChild(el('line', { x1: 134, y1: 112, x2: 156, y2: 112, stroke: 'var(--accent)', 'stroke-width': '2', class: 'flow', 'marker-end': 'url(#p-arr)' }));
    svg.appendChild(el('line', { x1: 280, y1: 112, x2: 302, y2: 112, stroke: poolStroke, 'stroke-width': '2', class: 'flow', 'marker-end': 'url(#p-arr)' }));

    // Postgres Backend 10x10 Grid (100 max_connections)
    svg.appendChild(el('rect', { x: 304, y: 32, width: 124, height: 162, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--border)', 'stroke-width': '1.2' }));
    svg.appendChild(el('text', { x: 312, y: 47, fill: 'var(--ink)', 'font-size': '9.6', 'font-weight': '700' }, 'Postgres (100 slots)'));
    for (var idx = 0; idx < 100; idx++) {
      var gx = 313 + (idx % 10) * 10.6;
      var gy = 56 + Math.floor(idx / 10) * 10.6;
      var cellCol = 'var(--panel)';
      if (idx < Math.min(pgUsed, activeSql)) {
        cellCol = 'var(--good)'; // actively executing SQL
      } else if (idx < pgUsed) {
        cellCol = 'var(--warn)'; // pinned idle backend wasting 10MB RAM!
      }
      svg.appendChild(el('rect', { x: gx, y: gy, width: 8.2, height: 8.2, rx: 1.5, fill: cellCol, stroke: 'var(--border)', 'stroke-width': '0.6' }));
    }
    svg.appendChild(el('text', { x: 312, y: 176, fill: 'var(--muted)', 'font-size': '8.8', 'font-family': 'monospace' },
      '■ Executing  ■ Idle-Pinned'));
    svg.appendChild(el('text', { x: 312, y: 188, fill: 'var(--ink)', 'font-size': '9', 'font-family': 'monospace', 'font-weight': '700' },
      'RAM: ~' + (pgUsed * 10) + ' MB backend'));

    // Bottom Left Legend bar
    svg.appendChild(el('rect', { x: 16, y: 204, width: 412, height: 54, rx: 6, fill: 'var(--panel-alt)', stroke: 'var(--border)' }));
    svg.appendChild(el('text', { x: 24, y: 221, fill: 'var(--ink)', 'font-size': '9.8', 'font-weight': '700' },
      'Why Serverless Exhausts Direct/Session Pools:'));
    svg.appendChild(el('text', { x: 24, y: 237, fill: 'var(--muted)', 'font-size': '9.3', 'font-family': 'monospace' },
      'Each backend fork costs ~10MB RAM + 50ms handshake. Transaction mode'));
    svg.appendChild(el('text', { x: 24, y: 250, fill: 'var(--muted)', 'font-size': '9.3', 'font-family': 'monospace' },
      'shares ' + poolCap + ' warm backends across ' + burst + ' isolates by unpinning on COMMIT.'));

    // RIGHT HALF: Neon Copy-on-Write Branching
    // Main WAL stream + Shared Base Pages P0..P3
    svg.appendChild(el('text', { x: 458, y: 40, fill: 'var(--ink)', 'font-size': '10', 'font-weight': '700' }, 'main Branch Timeline (Safekeeper WAL → Pageserver)'));
    svg.appendChild(el('line', { x1: 462, y1: 56, x2: 852, y2: 56, stroke: 'var(--accent)', 'stroke-width': '2.2', 'marker-end': 'url(#p-arr)' }));

    var lsns = [
      { x: 482, lbl: '0/1A00' },
      { x: 595, lbl: '0/1A40 (Fork LSN)' },
      { x: 775, lbl: '0/1A80 (main HEAD)' }
    ];
    lsns.forEach(function (pt, li) {
      svg.appendChild(el('circle', { cx: pt.x, cy: 56, r: li === 1 && state.cowStage > 0 ? 5.5 : 4, fill: li === 1 && state.cowStage > 0 ? 'var(--good)' : 'var(--accent)' }));
      svg.appendChild(el('text', { x: pt.x - 22, y: 73, fill: 'var(--muted)', 'font-size': '9', 'font-family': 'monospace' }, pt.lbl));
    });

    // Shared 8KB Pages in Pageserver
    svg.appendChild(el('rect', { x: 458, y: 86, width: 406, height: 68, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--border)' }));
    svg.appendChild(el('text', { x: 468, y: 101, fill: 'var(--muted)', 'font-size': '9.5', 'font-weight': '700' },
      'Shared Immutable 8KB Page Versions in Pageserver / S3:'));
    var basePages = ['P0 (8KB)', 'P1 (8KB)', 'P2 (8KB @ 1A40)', 'P3 (8KB)'];
    basePages.forEach(function (bp, bi) {
      var px = 468 + bi * 98;
      svg.appendChild(el('rect', { x: px, y: 110, width: 90, height: 34, rx: 5, fill: 'var(--panel)', stroke: 'var(--accent)', 'stroke-width': '1.2' }));
      svg.appendChild(el('text', { x: px + 7, y: 130, fill: 'var(--ink)', 'font-size': '9', 'font-family': 'monospace' }, bp));
    });

    // PR Child Branch
    if (state.cowStage === 0) {
      svg.appendChild(el('rect', { x: 458, y: 170, width: 406, height: 88, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--border)', 'stroke-dasharray': '4 3' }));
      svg.appendChild(el('text', { x: 472, y: 210, fill: 'var(--muted)', 'font-size': '10.2', 'font-family': 'monospace' },
        'Click "1. Fork @ 0/1A40" above to create an instant zero-copy PR branch.'));
    } else {
      // Fork line from 0/1A40 down to pr-482
      svg.appendChild(el('path', {
        d: 'M 595 62 L 595 170',
        stroke: 'var(--good)', 'stroke-width': '2', fill: 'none', class: 'flow', 'marker-end': 'url(#g-arr)'
      }));
      svg.appendChild(el('rect', { x: 458, y: 172, width: 406, height: 86, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--good)', 'stroke-width': '1.5' }));
      svg.appendChild(el('text', { x: 468, y: 189, fill: 'var(--good)', 'font-size': '10', 'font-weight': '700' },
        'Child Branch pr-482 (Parent LSN = 0/1A40 · Provisioned in ~0.4s)'));

      for (var ci = 0; ci < 4; ci++) {
        var cpx = 468 + ci * 98;
        var isDelta = state.cowStage === 2 && ci === 2;
        svg.appendChild(el('rect', {
          x: cpx, y: 200, width: 90, height: 44, rx: 5,
          fill: isDelta ? 'rgba(217,119,6,0.15)' : 'rgba(5,150,105,0.09)',
          stroke: isDelta ? 'var(--warn)' : 'var(--good)',
          'stroke-width': isDelta ? '1.8' : '1.1',
          'stroke-dasharray': isDelta ? '' : '3 2'
        }));
        svg.appendChild(el('text', { x: cpx + 6, y: 217, fill: 'var(--ink)', 'font-size': '9', 'font-family': 'monospace', 'font-weight': '700' },
          isDelta ? "P2' (CoW Delta)" : 'P' + ci + ' → Ref'));
        svg.appendChild(el('text', { x: cpx + 6, y: 233, fill: isDelta ? 'var(--warn)' : 'var(--muted)', 'font-size': '8.6', 'font-family': 'monospace' },
          isDelta ? '+8 KB new WAL' : '0 KB (shared)'));
      }
    }

    // Metrics update
    document.getElementById('m-pg').textContent = pgUsed + ' / 100 · ' + (pgUsed * 10) + ' MB';
    document.getElementById('m-err').textContent = rejected > 0 ? (rejected + ' ERR 53300!') : ('0 err · ' + queued + ' queued');
    document.getElementById('m-err').style.color = rejected > 0 ? 'var(--bad)' : 'var(--ink)';
    document.getElementById('m-lat').textContent = p95;
    document.getElementById('m-cow').textContent = state.cowStage === 0 ? 'No child branch' : (state.cowStage === 1 ? '0 KB delta (CoW)' : '+8 KB delta (P2\')');

    var exp = document.getElementById('db-explain');
    if (state.mode === 'direct') {
      exp.innerHTML = '<strong>Direct TCP Exhaustion:</strong> With <strong>' + burst + '</strong> concurrent Lambda cold starts opening direct Postgres connections, every isolate holds a ~10MB backend process even while waiting on HTTP/JSON. Anything past <span class="mono">max_connections=100</span> immediately fails with <span class="mono">FATAL: sorry, too many clients already (53300)</span>.';
    } else if (state.mode === 'session') {
      exp.innerHTML = '<strong>Session Mode Bottleneck:</strong> PgBouncer Session mode avoids repeated TLS handshakes, but keeps a server connection pinned for the client\'s entire lifetime—so idle serverless isolates still starve the 100-slot backend pool. Meanwhile, Neon\'s <span class="mono">pr-482</span> branch reads <span class="mono">GetPage@LSN(0/1A40)</span> with ' + (state.cowStage === 2 ? 'only an <strong>8 KB CoW delta</strong> on <span class="mono">P2\'</span>.' : '<strong>zero duplicated storage</strong>.');
    } else {
      exp.innerHTML = '<strong>Transaction Pooling + CoW Branching:</strong> PgBouncer/Supavisor Transaction mode assigns a Postgres backend <em>only</em> between <span class="mono">BEGIN</span> and <span class="mono">COMMIT</span> (~8% of request wall-clock), multiplexing <strong>' + burst + '</strong> Lambdas onto <strong>' + pgUsed + '</strong> warm backends. Pair with Neon LSN branching (<span class="mono">' + (state.cowStage === 2 ? '+8 KB CoW delta' : '0 KB copy') + '</span>) for isolated CI migration tests.';
    }
  }

  document.querySelectorAll('.pm-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.pm-btn').forEach(function (b) { b.classList.remove('active'); });
      this.classList.add('active');
      state.mode = this.getAttribute('data-m');
      render();
    });
  });

  document.getElementById('burst-slider').addEventListener('input', function () {
    state.burst = parseInt(this.value, 10);
    document.getElementById('burst-val').textContent = state.burst + ' fn';
    render();
  });

  function setCow(stage, btnId) {
    state.cowStage = stage;
    ['cow-fork', 'cow-write', 'cow-reset'].forEach(function (id) {
      document.getElementById(id).classList.toggle('active', id === btnId);
    });
    render();
  }
  document.getElementById('cow-fork').addEventListener('click', function () { setCow(1, 'cow-fork'); });
  document.getElementById('cow-write').addEventListener('click', function () { setCow(2, 'cow-write'); });
  document.getElementById('cow-reset').addEventListener('click', function () { setCow(0, 'cow-reset'); });

  render();
})();
</script>
</body>
</html>
```

---

## Migration Strategies

```mermaid
flowchart LR
    subgraph ExpandContract["ZERO-DOWNTIME MIGRATION: EXPAND-CONTRACT PATTERN"]
        S1["Step 1: EXPAND<br/>ALTER TABLE users ADD COLUMN full_name TEXT<br/>(App v1 writes to BOTH name &amp; full_name)"]
        S2["Step 2: MIGRATE (Backfill)<br/>Batched UPDATE users SET full_name = name<br/>WHERE full_name IS NULL (LIMIT 1000)"]
        S3["Step 3: SWITCH<br/>Deploy App v2 that reads &amp; writes full_name"]
        S4["Step 4: CONTRACT<br/>ALTER TABLE users DROP COLUMN name<br/>(Tools: pgroll, gh-ost, Neon branching, Drizzle/Prisma)"]
        S1 --> S2 --> S3 --> S4
    end
```

---

## Time-Series and Analytics

### ClickHouse

```sql
-- ClickHouse: Column-oriented OLAP database
-- Designed for: billions of rows, real-time aggregations

CREATE TABLE events (
  timestamp DateTime,
  user_id UInt64,
  event_type LowCardinality(String),
  properties String,  -- JSON stored as String
  country LowCardinality(String)
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(timestamp)
ORDER BY (event_type, user_id, timestamp)
TTL timestamp + INTERVAL 90 DAY;

-- Query: 1 billion rows in <1 second
SELECT
  toStartOfHour(timestamp) as hour,
  event_type,
  count() as event_count,
  uniq(user_id) as unique_users
FROM events
WHERE timestamp >= now() - INTERVAL 24 HOUR
GROUP BY hour, event_type
ORDER BY hour DESC;

-- Why it is fast:
-- 1. Columnar storage: Only reads columns used in query
-- 2. Compression: 10-40x compression on columnar data
-- 3. Vectorized execution: SIMD processing on column batches
-- 4. Partitioning: Skips irrelevant partitions entirely
-- 5. Primary key index: Sparse index on ORDER BY columns
```

---

## Common Interview Questions

### Q: When would you choose Drizzle ORM over Prisma?

**Strong answer**: I would choose Drizzle in three scenarios. First, for serverless and edge deployments where bundle size matters -- Drizzle is ~25KB vs Prisma's ~800KB, and Drizzle works natively in Cloudflare Workers without a proxy layer like Prisma Accelerate. Second, when the team has strong SQL knowledge and wants a query builder that maps 1:1 to SQL semantics -- Drizzle's `select().from().where().join()` reads like SQL, making it easier to reason about the generated queries and optimize them. Third, for performance-sensitive applications -- Drizzle generates simpler queries (fewer subqueries) and has thinner runtime overhead because it does type inference at compile time rather than runtime client generation. I would still choose Prisma when the team prefers a higher-level abstraction (the Prisma schema language is more readable for non-SQL developers), when the mature migration tooling and extensive documentation are important, or when using Prisma Pulse/Accelerate for real-time database events.

### Q: How does Neon separate compute and storage, and why does this matter?

**Strong answer**: Neon separates the Postgres compute process from data storage by intercepting the storage layer. In standard Postgres, the compute process reads and writes pages directly to local disk. In Neon, the compute process sends WAL records to a Safekeeper cluster (for durability via quorum writes), and the Pageserver materializes pages from WAL records and serves them back to compute on demand. Data is ultimately stored in S3 for durability. This matters for three reasons: (1) Scale-to-zero -- when no queries are running, the compute process shuts down while storage remains intact, eliminating costs for idle databases. (2) Instant branching -- creating a database copy is a metadata operation (copy-on-write), not a data copy, enabling per-PR database branches in seconds. (3) Point-in-time recovery -- since all WAL records are stored in S3, you can recover to any point in history. The trade-off is latency: the first page access after cold start requires a network round-trip to the Pageserver instead of local disk access, adding ~5-10ms. Neon mitigates this with local compute caching and prefetching.

### Q: How would you implement a RAG (Retrieval Augmented Generation) pipeline with pgvector?

**Strong answer**: The pipeline has two phases. In the indexing phase, I chunk documents into ~500 token segments with 50 token overlap (overlap prevents losing context at chunk boundaries), generate embeddings using OpenAI's text-embedding-3-small (1536 dimensions, $0.02/M tokens), and store chunks with their embeddings and metadata in a Postgres table with a pgvector column and an HNSW index for approximate nearest neighbor search. In the query phase, I embed the user's query with the same model, perform a cosine similarity search (`<=>` operator) with a LIMIT of 5-10 chunks, optionally pre-filter by metadata (category, date range) using a WHERE clause _before_ the vector search for efficiency, then inject the retrieved chunks into the LLM prompt as context. Key implementation details: (1) HNSW index parameters -- `m=16, ef_construction=64` for good recall/speed balance, (2) chunk size affects quality -- too large loses precision, too small loses context, (3) metadata filtering should use B-tree indexes alongside the HNSW index, (4) for hybrid search, combine pgvector similarity with Postgres full-text search (`tsvector`) using reciprocal rank fusion. The system scales to ~5M vectors on a single Postgres instance; beyond that, I would evaluate Qdrant or Pinecone for dedicated vector infrastructure.

### Q: Explain the trade-offs of CockroachDB's serializable isolation.

**Strong answer**: CockroachDB uses serializable isolation by default, which is the strongest isolation level in SQL. This means transactions appear to execute one at a time, even when running concurrently, preventing all anomalies including phantom reads, write skew, and lost updates. The trade-off is performance: serializable isolation requires tracking read and write sets, and transactions that conflict must be retried. In CockroachDB specifically, the distributed nature adds another dimension -- transactions that span multiple ranges (on different nodes) require coordination via the transaction coordinator, adding network round-trips. Write-heavy workloads with high contention (many transactions updating the same rows) will see significantly higher abort rates compared to READ COMMITTED (Postgres default). The practical impact: applications must implement retry logic for serializable transactions, and schema design should minimize cross-range transactions by co-locating related data. CockroachDB provides `AS OF SYSTEM TIME` for stale reads that bypass serializable overhead, useful for analytics queries that do not need the latest data. In my experience, the correctness guarantees of serializable isolation prevent an entire class of production bugs that are extremely difficult to reproduce and debug with weaker isolation levels, making the performance trade-off worthwhile for financial and inventory systems.
