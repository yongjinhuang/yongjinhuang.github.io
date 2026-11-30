# Local & Bastion Data Clients: PostgreSQL, Elasticsearch, Redis & Secret Injection

Building on Chapter 04's dynamic-memory OrbStack (`*.orb.local`) containers and FIDO2 `ed25519-sk` SSH `ControlMaster` sockets, the stateful data plane—PostgreSQL, Elasticsearch/OpenSearch, Redis/Valkey, and Kafka/Redpanda—is where local ergonomics and production blast-radius discipline collide. Two failure modes dominate incident postmortems: **static credential sprawl** (plaintext passwords cached in `.env`, `~/.pgpass`, or GUI XML plists where any malicious `postinstall` script can harvest them) and **unguarded interactive sessions** (a single `ALTER TABLE` triggering a FIFO lock-queue stall, or an unbounded `KEYS *` / deep-paginated `_search` freezing single-threaded event loops and JVM heaps). A Staff+ workstation enforces four invariants: **$0$ plaintext credentials on disk via biometric IPC secret injection**, **sub-$400\,\text{ms}$ native client cold starts**, **mandatory session-level `lock_timeout = 2s` and `default_transaction_read_only = on` guards**, and **buffer/page-level query telemetry** over deceptive warm-cache wall clocks.

---

## 1. Zero-Plaintext Connection Plumbing & Production Lock-Queue Physics

Storing database passwords in `.env`, `~/.pgpass`, DBeaver `data-sources.json`, or Zsh history (`PGPASSWORD=... psql`) leaves long-lived credentials readable by every user-space process running under your macOS UID. Modern secret plumbing eliminates disk persistence entirely by combining biometric IPC secret brokers with ephemeral mTLS or IAM tokens:

1. **1Password CLI Biometric Injection (`op run --env-file=.env.tpl -- ...`)**: Commit `.env.tpl` (or manage personal profiles via Chapter 02's GNU Stow) containing only secret references such as `PGPASSWORD="op://Infra-Prod/rds-ledger-ro/password"`. When invoked, `op` authenticates via Touch ID or Apple Watch over the local XPC/UNIX IPC socket to `1Password.app`, injects resolved variables exclusively into the child process's `execve` memory block, and automatically masks secret literals on `stdout`/`stderr` so accidental debug dumps never leak into Ghostty scrollback or Tmux capture buffers (Chapter 01).
2. **`~/.pg_service.conf` Topology Decoupling**: Native `libpq` service definitions (`service=prod-replica`) decouple non-secret routing parameters (`host`, `hostaddr`, `port`, `dbname`, `sslmode=verify-full`, `application_name`, and read-only `options`) from authentication, honored natively by `libpq` clients (`psql`, `pgcli`, TablePlus, Python `psycopg`) and Go `pgx`, while JVM DataGrip requires `jdbc:postgresql://?service=...` URL mode (`pgjdbc` 42.6+, without `hostaddr`).
3. **Loopback-Bound Tunnels & Ephemeral Certificates**:
   - **SSH `ControlMaster` Local Forwarding**: Reuse Chapter 04's hardware-attested socket with explicit loopback binding: `ssh -fNT -L 127.0.0.1:25432:rds-ro.prod.internal:5432 bastion.corp.internal` (omitting `127.0.0.1:` risks binding `0.0.0.0` if `GatewayPorts` is misconfigured).
   - **Kubernetes SPDY / WebSocket Port-Forward**: `kubectl port-forward svc/pg-bouncer-ro 15432:5432 --address 127.0.0.1` for short-lived cluster debugging without Ingress exposure.
   - **AWS RDS IAM & Gravitational Teleport (`tsh db connect`)**: Replace static passwords with $15\,\text{min}$ SigV4 presigned tokens (`aws rds generate-db-auth-token`) or Teleport ephemeral X.509 mTLS client certificates (`tsh db login --db-user=readonly_sre prod-ledger`), binding every SQL AST statement in audit logs to your SSO identity.

### PostgreSQL Heavyweight Lock-Queue Collapse

Even a metadata-only `ALTER TABLE orders ADD COLUMN flags jsonb;` (which takes $<2\,\text{ms}$ in isolation) can cause a total production outage if executed without `lock_timeout`. Suppose an analytics query holds an `ACCESS SHARE` lock on `orders` for remaining duration $T_{\text{blocker}} = 25\,\text{s}$. Your `ALTER TABLE` requests an **`ACCESS EXCLUSIVE`** lock, conflicts with `ACCESS SHARE`, and enters PostgreSQL's `PROCLOCK` wait queue. To prevent writer starvation, PostgreSQL enforces **strict FIFO queue ordering**: every subsequent OLTP `SELECT` (`ACCESS SHARE`) or `INSERT`/`UPDATE` (`ROW EXCLUSIVE`) arriving at rate $\lambda_{\text{req}}$ sees a conflicting `ACCESS EXCLUSIVE` waiter ahead of it and **queues behind your waiting DDL**.

With session `lock_timeout` set to $\tau_{\text{lock}}$, the effective head-of-line stall window is $T_{\text{stall}} = \min(T_{\text{blocker}}, \tau_{\text{lock}})$, during which table throughput collapses to zero and blocked active connections $Q_{\text{blocked}}$ plus mean queued wait time $\mathbb{E}[W_{\text{queue}}]$ scale as:

$$
Q_{\text{blocked}}(\tau_{\text{lock}}) = \lambda_{\text{req}} \cdot \min\!\left(T_{\text{blocker}},\, \tau_{\text{lock}}\right), \qquad \mathbb{E}[W_{\text{queue}}] = \frac{1}{2}\,\min\!\left(T_{\text{blocker}},\, \tau_{\text{lock}}\right) + \frac{Q_{\text{blocked}}(\tau_{\text{lock}})}{\mu_{\text{drain}}}
$$

At $\lambda_{\text{req}} = 1{,}200\,\text{qps}$, an unguarded session ($\tau_{\text{lock}} = \infty$) behind a $15\,\text{s}$ report accumulates $18{,}000$ blocked queries—exhausting a $500$-connection `PgBouncer` pool in **$416\,\text{ms}$**. Enforcing four non-negotiable session guardrails via `PGOPTIONS` or `ALTER ROLE ... SET` eliminates interactive outages:
- **`default_transaction_read_only = on`**: Blocks mutating SQL by default; deliberate writes require an explicit `BEGIN; SET LOCAL transaction_read_only = off;` envelope.
- **`lock_timeout = '2s'`**: Caps $\tau_{\text{lock}} = 2\,\text{s}$ so contended DDL aborts fast and retries in a backoff loop instead of wedging `PROCLOCK`.
- **`statement_timeout = '10s'`**: Aborts unindexed sequential scans or accidental cartesian joins on interactive terminals.
- **`idle_in_transaction_session_timeout = '30s'`**: Reaps forgotten `BEGIN;` blocks inside detached Tmux panes before they pin the MVCC `xmin` horizon, stall `VACUUM` dead-tuple cleanup, and bloat heap pages.

> [!IMPORTANT]
> **Concurrent Index Cleanup Invariant**: `CREATE INDEX CONCURRENTLY` avoids `ACCESS EXCLUSIVE` writes stalls by scanning the heap in two passes under `SHARE UPDATE EXCLUSIVE`, but if it aborts due to a deadlock, unique violation, or `statement_timeout`, PostgreSQL leaves behind an **`INVALID` index** (`pg_index.indisvalid = false`). Never leave an invalid index sitting in production—it is ignored by the query planner yet **still incurs full B-Tree write amplification on every `INSERT` and non-HOT `UPDATE`** until removed with `DROP INDEX CONCURRENTLY`.

---

## 2. PostgreSQL Client Mastery: TablePlus, DataGrip, Weaponized psql & Terminal TUIs

No single SQL client wins across every workflow; pairing a zero-overhead terminal CLI (`psql + pspg`) for $90\%$ of daily queries and bastion sessions with a sub-second native GUI (**TablePlus**) for staged row edits—or a full SQL AST analyzer (**DataGrip**) for complex schema refactoring—covers the entire spectrum cleanly.

| Client & Runtime | Cold Start & Idle RSS | AST / Completion & Plan Inspection | Production Write Guardrails | Primary Engineering Sweet Spot |
| :--- | :--- | :--- | :--- | :--- |
| **Weaponized `psql + pspg`** (`C` `libpq` + `ncurses`) | **$<15\,\text{ms}$** / $\sim 12\,\text{MB}$ | Basic catalog tab-complete; raw wire-accurate `EXPLAIN (BUFFERS, WAL)`, `\watch`, `\crosstabview`, `COPY` streams | Transaction-aware `%x` prompt (`*`/`!`), `ON_ERROR_ROLLBACK`, native `~/.pg_service.conf` `options` | Bastion sessions, incident triage, reproducible scripts, zero-abstraction wire debugging |
| **TablePlus** (Native macOS `Swift` / `AppKit`) | **$<0.4\,\text{s}$** / $\sim 110\,\text{MB}$ | Fast schema-cached autocomplete, inline FK navigation, clean table filter bar | **Safe Mode** stages edits as raw SQL diff requiring explicit review + color-coded **Red/Amber/Green** environment chrome | Instant visual row inspection (`Hyper+D` via Chapter 02), quick multi-DB browsing without JVM bloat |
| **DataGrip** (`JetBrains` JVM SQL IDE) | $3.8\text{--}6.0\,\text{s}$ / $1.1\text{--}1.8\,\text{GB}$ | **Full dialect SQL AST static analysis** (catches implicit casts & unresolved cols pre-run), schema diff, visual `EXPLAIN` flame tree | Read-only data-source lock, unresolved-WHERE `DELETE`/`UPDATE` AST warnings, manual transaction commit mode | Authoring $200$-line CTEs/window queries, cross-env schema drift diffs, complex migration verification |
| **`pgcli`** (`Python` `prompt_toolkit` via Chapter 03 `uv tool`) | $\sim 220\,\text{ms}$ / $\sim 55\,\text{MB}$ | Smart context-aware FK `JOIN` condition suggestions & column-type completion | Respects `libpq` `~/.pg_service.conf` & `destructive_warning` confirmation prompts | Exploratory ad-hoc querying on unfamiliar schemas with hundreds of tables |
| **`usql` / `Harlequin` / `Lazysql`** (`Go` / `Textual` TUIs) | $35\text{--}180\,\text{ms}$ / $28\text{--}65\,\text{MB}$ | `usql` unifies $35+$ DSNs (PG, DuckDB, ClickHouse, SQLite); `Harlequin` offers 3-pane IDE TUI; `Lazysql` gives Vim grid navigation | Connection-level read-only flags & explicit keymap commit flows | Polyglot local data-lake + OLTP workflows inside Ghostty/Tmux without leaving keyboard home row |

<doc-tabs>
  <doc-tab title="~/.psqlrc + pspg (Production-Safe Power Config)">

```sql
-- ~/.psqlrc — Suppress \pset / \timing startup chatter on interactive launches and non-"-X" psql -c runs
\set QUIET 1

-- Transaction-aware prompt: host:port user@db=#[*|!]
-- %x renders '*' inside open BEGIN blocks and '!' when a statement errored & awaits ROLLBACK!
\set PROMPT1 '%[%033[1;36m%]%M:%>%[%033[0m%] %n@%/%R%#%[%033[1;31m%]%x%[%033[0m%] '
\set PROMPT2 '%[%033[0;90m%]  ... %R%#%[%033[0m%] '

-- Visually distinguish SQL NULL ('¤') from empty string ('') & whitespace
\pset null '¤'
\pset linestyle 'unicode'
\pset border 2
\x auto
\timing on

-- Interactive savepoints: a typo inside BEGIN; won't poison the entire open transaction
\set ON_ERROR_ROLLBACK interactive
\set COMP_KEYWORD_CASE upper
\set HISTFILE ~/.local/state/psql/history- :DBNAME
\set HISTSIZE 10000
\set HISTCONTROL ignoredups

-- pspg tabular TUI pager: sticky headers, '/' regex search, '0..9' freeze cols, native Ghostty mouse select
\setenv PAGER 'pspg -bX --no-mouse --quit-if-one-screen'

-- Instant lock-queue inspector macro (invoke via `:locks` at the psql prompt)
\set locks 'SELECT a.pid, a.usename, a.state, concat_ws('':'', a.wait_event_type, a.wait_event) AS wait, now() - a.query_start AS age, pg_blocking_pids(a.pid) AS blockers, left(a.query, 90) AS sql FROM pg_stat_activity a WHERE a.pid <> pg_backend_pid() AND (a.state <> ''idle'' OR cardinality(pg_blocking_pids(a.pid)) > 0) ORDER BY age DESC;'

\unset QUIET
```

  </doc-tab>
  <doc-tab title="~/.pg_service.conf + op run Bastion Wrapper">

```ini
# ~/.pg_service.conf — Native to libpq (psql, pgcli, TablePlus, psycopg) & Go pgx; DataGrip requires jdbc:postgresql://?service=... (pgjdbc 42.6+, without hostaddr)
[local-orb]
host=postgres.ledger.orb.local
port=5432
dbname=ledger_dev
user=postgres
sslmode=prefer
application_name=ghostty-local

# host matches server X.509 SAN for sslmode=verify-full + SNI; hostaddr routes TCP to 127.0.0.1 without DNS lookup
# (use sslmode=verify-ca when tunneling to a CNAME not present in the RDS certificate SAN)
[staging-ro]
host=pg-stg.internal
hostaddr=127.0.0.1
port=15432
dbname=ledger
user=sre_readonly
sslmode=verify-full
options=-c default_transaction_read_only=on -c lock_timeout=2000 -c statement_timeout=15000

[prod-replica]
host=rds-ro.prod.internal
hostaddr=127.0.0.1
port=25432
dbname=ledger
user=sre_readonly
sslmode=verify-full
application_name=yongjin-prod-ro
options=-c default_transaction_read_only=on -c lock_timeout=2000 -c statement_timeout=10000 -c idle_in_transaction_session_timeout=30000
```

```zsh
# ~/.config/zsh/functions/pg-prod-ro — Biometric op run + FIDO2 ControlMaster tunnel
pg-prod-ro() {
  if ! nc -z 127.0.0.1 25432 2>/dev/null; then
    ssh -fNT -L 127.0.0.1:25432:rds-ro.prod.internal:5432 bastion.corp.internal
  fi
  # ~/.config/pg/prod-ro.env.tpl contains: PGPASSWORD="op://Infra-Prod/rds-ro/password"
  op run --env-file="$HOME/.config/pg/prod-ro.env.tpl" -- psql "service=prod-replica" "$@"
}
```

  </doc-tab>
  <doc-tab title="EXPLAIN (ANALYZE, BUFFERS, WAL, SETTINGS) + pg_activity">

Wall-clock execution time in `EXPLAIN ANALYZE` is a trap: on a warm staging instance, scanning $64{,}000$ heap pages from RAM (`Buffers: shared hit=64000`) finishes in **$19\,\text{ms}$**, whereas the exact same plan against evicted production pages (`shared read=64000` $\times$ $8\,\text{KB} = 500\,\text{MB}$ of physical EBS I/O) stalls for **$3.8\,\text{seconds}$**. Always inspect **page-buffer counts**, never milliseconds alone:

```sql
-- Wrap mutating UPDATE/DELETE plans inside BEGIN ... ROLLBACK; ALWAYS include BUFFERS!
BEGIN;
EXPLAIN (ANALYZE, BUFFERS, WAL, SETTINGS)
SELECT id, account_id, amount_cents, created_at
FROM ledger_entries
WHERE account_id = 'acc_01J9Z8K' AND status = 'SETTLED'
ORDER BY created_at DESC
LIMIT 50;
ROLLBACK;

-- Export JSON plan to clipboard for offline Dalibo PEV2 single-file HTML inspection (zero cloud leak!):
-- $ psql service=prod-replica -XqAt -c "EXPLAIN (ANALYZE, BUFFERS, WAL, FORMAT JSON) SELECT ..." | pbcopy
```

```zsh
# Install & launch pg_activity for live htop-style IOWait + Waiting/Blocking lock views ('2'/'3' or F2/F3 keys) triage:
uv tool install "pg_activity[psycopg]"
op run --env-file="$HOME/.config/pg/prod-ro.env.tpl" -- pg_activity "service=prod-replica" --rds --refresh 1
```

  </doc-tab>
</doc-tabs>

---

## 3. Elasticsearch & OpenSearch Local & Cluster Workbench

Unconstrained Elasticsearch 8/9 and OpenSearch containers inspect host total memory at boot and claim $50\%$ of VM RAM for the JVM heap—quietly pinning $4\text{--}8\,\text{GB}$ of wired memory even on an empty local index. Running inside Chapter 04's **OrbStack** (`https://es.search.orb.local` via OrbStack TLS proxy or `http://es.search.orb.local:9200` direct) with a symmetric **`ES_JAVA_OPTS=-Xms768m -Xmx768m`** heap, `discovery.type=single-node`, `xpack.ml.enabled=false` (skipping heavy C++ ML native processes), and disabled local disk watermarks (`cluster.routing.allocation.disk.threshold_enabled=false` so a $90\%$-full MacBook NVMe drive never flips local indices into `read_only_allow_delete`) keeps total idle memory around **$950\,\text{MB}$** while letting Lucene's off-heap `MMapDirectory` segments ride OrbStack's dynamic Virtio-Balloon page cache.

### Four-Tier Search Client Architecture

1. **Elasticvue (Native Rust/Tauri macOS App & Extension)**: Installed via `brew install --cask elasticvue`, its native WebKit + Rust binary uses **$\sim 45\,\text{MB}$ RSS (zero JVM)** and connects directly to `es.search.orb.local:9200` or SSH-forwarded cluster ports. It provides an immediate cluster health bar, visual primary/replica shard allocation matrix, index mappings/settings inspector, filtered document browser, and ad-hoc REST runner—eliminating the need to boot a $2\,\text{GB}$ Kibana container just to inspect shards or mappings.
2. **Kibana / OpenSearch Dashboards Dev Tools Console**: Reserve heavyweight Dashboards for tasks requiring live **Query DSL schema autocomplete**, the interactive **Search Profiler** (visualizing per-shard Lucene `BooleanWeight`, `BlockMaxConjunctionScorer`, and `TopScoreDocCollector` nanosecond breakdowns), or visual `Grok` ingest-pipeline and `_analyze` token-graph debugging.
3. **Git-Versioned `.http` / `.es` Scratchbooks**: Store reproducible mapping fixtures and BM25 + kNN hybrid queries in `search/benchmarks/catalog-hybrid.http` (executed via VS Code REST Client or Neovim's **`kulala.nvim`**) so relevance tuning diffs are code-reviewed in pull requests rather than lost inside browser `IndexedDB` state.
4. **Terminal Pipeline (`xh` + `jq` + `jless`)**: Replace brittle multi-flag `curl -sS -H 'Content-Type: application/json' -X POST` incantations with **`xh`** (native Rust HTTPie CLI), filter structured metrics with **`jq`**, and pipe $50\,\text{KB}$ `_mapping` or `"profile": true` trees into **`jless`** (a Vim-navigable structural JSON folding pager).

<doc-tabs>
  <doc-tab title="compose.yaml (OrbStack Lightweight ES + Elasticvue Ready)">

```yaml
# compose.yaml — Accessed directly at http://es.search.orb.local:9200 (zero port collisions)
name: search
services:
  es:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.17.2
    labels:
      dev.orbstack.domains: es.search.orb.local
    environment:
      - discovery.type=single-node
      - ES_JAVA_OPTS=-Xms768m -Xmx768m
      - xpack.security.enabled=false
      - xpack.ml.enabled=false
      - cluster.routing.allocation.disk.threshold_enabled=false
      - http.cors.enabled=true
      - http.cors.allow-origin=*
      - http.cors.allow-headers=X-Requested-With,Content-Type,Content-Length,Authorization
    ulimits:
      memlock: { soft: -1, hard: -1 }
    volumes:
      - es_data:/usr/share/elasticsearch/data
    healthcheck:
      test: ["CMD-SHELL", "curl -fsS http://127.0.0.1:9200/_cluster/health >/dev/null"]
      interval: 10s
      timeout: 3s
      retries: 5

volumes:
  es_data:
```

  </doc-tab>
  <doc-tab title="High-Signal xh + jq Cluster & Query DSL Recipes">

```zsh
# 1. Cluster health + largest indices sorted descending by physical store size
xh GET es.search.orb.local:9200/_cluster/health
xh GET 'es.search.orb.local:9200/_cat/indices?v&s=store.size:desc&h=health,status,index,pri,rep,docs.count,store.size'

# 2. Diagnose YELLOW/RED UNASSIGNED shards in 2 seconds (no log grepping!)
xh POST es.search.orb.local:9200/_cluster/allocation/explain | jq '{
  index, shard, primary, current_state, unassigned_info,
  blocking_deciders: [.node_allocation_decisions[]?.deciders[]? | select(.decision != "YES")]
}'

# 3. Inspect custom tokenizer / char_filter / synonym emission via _analyze
xh POST es.search.orb.local:9200/products/_analyze \
  tokenizer=standard filter:='["lowercase","asciifolding"]' text="Café-RTX-5090" \
  | jq -c '.tokens | map({token, pos: .position, start: .start_offset, end: .end_offset})'

# 4. Profile Lucene shard collectors + BM25 tf-idf math & fold interactively in jless
xh POST es.search.orb.local:9200/products/_search \
  size:=5 profile:=true explain:=true \
  query:='{"bool":{"must":[{"match":{"title":"mechanical keyboard"}}],"filter":[{"term":{"in_stock":true}}]}}' \
  | jless
```

  </doc-tab>
</doc-tabs>

> [!WARNING]
> **Deep Pagination (`from + size > 10,000`) & Leading-Wildcard Hazards**: Never raise `index.max_result_window` past $10{,}000$ to fake SQL `OFFSET` pagination! Across $K$ primary shards, requesting `from: 50000, size: 20` forces *every* shard to score and maintain a priority queue of $50{,}020$ documents, shipping $K \times 50{,}020$ entries to the coordinating node for an $O(K(F+S)\log(F+S))$ JVM heap merge that triggers Old-Gen GC stalls. Always paginate statelessly with **`search_after`** backed by a **Point-in-Time (`POST /products/_pit?keep_alive=2m`)** view and a deterministic `_shard_doc` tie-breaker. Likewise, avoid leading wildcards (`*foo`) on standard `keyword` fields—Lucene must scan the full term-dictionary FST in $O(|V|)$ time unless you map a dedicated **`wildcard`** (3-gram + binary doc-value) field or reverse-token analyzer.

---

## 4. Redis / Valkey & Kafka / Redpanda Local Companions

### Redis & Valkey: Single-Threaded Dictionary Physics

Even when Redis 7+ or **Valkey 8+** offloads socket reads/writes onto `io-threads`, command execution and main hash-table (`dict`) traversal remain **strictly single-threaded**. Issuing **`KEYS session:*`** across $20\,\text{million}$ keys freezes the event loop for **$250\text{--}850\,\text{ms}$**, starving cluster `PING`/`PONG` heartbeats, risking false Sentinel/Cluster failovers, and queuing every upstream microservice call. Enforce three operational rules:
- **Cursor Iteration & Lazy Eviction**: Always iterate via **`SCAN 0 MATCH session:* COUNT 500`** ($O(1)$ per cursor step, yielding the event loop between round-trips) and delete large `HASH`/`SET`/`ZSET` keys with **`UNLINK`** rather than `DEL` so deallocation runs asynchronously on `bio_lazy_free` background threads.
- **Bounded `redis-cli` Diagnostics**: `redis-cli --stat` is safe anywhere ($1\,\text{s}$ `INFO` polling). Run **`redis-cli --memkeys -i 0.05`** (injecting a $50\,\text{ms}$ sleep every $100$ `SCAN` probes) and **`--hotkeys`** (requires `allkeys-lfu` or `volatile-lfu` policy) **exclusively against read replicas**. Never run **`redis-cli MONITOR`** on a loaded primary—synchronous command echoing across client output buffers degrades QPS by **$35\text{--}55\%$**; query **`SLOWLOG GET 25`** instead.
- **Lightweight Clients**: Install **`iredis`** (`uv tool install iredis`) for fish-style syntax completion that renders inline Big-O complexity badges (highlighting `O(N)` danger before you press Enter), paired with **TinyRDM** (`brew install --cask tiny-rdm`, a $\sim 55\,\text{MB}$ native Go + Wails/WebKit GUI with built-in `SCAN` pagination and MsgPack/Protobuf/Zstd decoders) or **RedisInsight** when inspecting Streams consumer groups.

### Kafka & Redpanda: Sub-$300\,\text{ms}$ C++ Streaming Without JVM KRaft Bloat

Local Apache Kafka + Schema Registry stacks routinely consume $2.5\,\text{GB}$ of JVM RAM and $15\,\text{s}$ of startup time. **Redpanda** (a 100% Kafka wire-compatible C++ Seastar broker with built-in Schema Registry and HTTP Pandaproxy) boots inside OrbStack in **$<300\,\text{ms}$** on $512\,\text{MB}$ RAM (`rpk container start` or `redpandadata/redpanda` with `--smp 1 --memory 512M --overprovisioned` at `kafka.orb.local:9092`). Pair **`kcat`** (`C` `librdkafka` binary) with `jq` for surgical partition/offset tailing from Ghostty, and **Redpanda Console** (or **Kafbat UI**) for live Protobuf/Avro Schema Registry decoding and Dead-Letter Queue (DLQ) replay:

```zsh
# Consume the last 10 records on topic `orders.v1`, exit at high-watermark (-e), and decode JSON envelopes:
kcat -b kafka.orb.local:9092 -t orders.v1 -C -o -10 -e -J \
  | jq -c '{part: .partition, off: .offset, key, ts, body: (.payload | fromjson? // .payload)}'
```

---

## 5. Interactive Workbench: Data-Plane Inspector & Production Query Safety Firewall

Explore the four interactive tabs below to simulate PostgreSQL `PROCLOCK` FIFO queue amplification and `EXPLAIN (BUFFERS)` page math, Elasticsearch `_search` profiling and shard allocation diagnostics, Redis/Redpanda safe stream inspection, and live zero-plaintext `op run` + bastion connection synthesis.

```html preview title="Data-Plane TUI Workbench — Postgres, Elasticsearch, Redis & Bastion Guard"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --bg: #0b1017; --chrome: #151c27; --panel: #101722; --border: #273346;
    --fg: #e2e8f0; --dim: #7f8ea3; --accent: var(--docs-accent, #38bdf8);
    --ok: #3fb950; --warn: #e3b341; --err: #f85149;
  }
  html:not(.dark):not([data-theme="dark"]) {
    --bg: #0f1520; --chrome: #192231; --panel: #131b28; --border: #2d3b52;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace; background: transparent; padding: 6px; color: var(--fg); }
  .win { background: var(--bg); border: 1px solid var(--border); border-radius: 11px; overflow: hidden; box-shadow: 0 12px 30px rgba(0,0,0,0.38); }
  .hdr { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: var(--chrome); border-bottom: 1px solid var(--border); font-size: 11.5px; flex-wrap: wrap; gap: 8px; transition: border-color 0.2s; }
  .dots { display: flex; gap: 7px; align-items: center; }
  .dot { width: 11px; height: 11px; border-radius: 50%; }
  .tabs { display: grid; grid-template-columns: repeat(4, 1fr); background: #0e141e; border-bottom: 1px solid var(--border); }
  @media (max-width: 720px) { .tabs { grid-template-columns: repeat(2, 1fr); } }
  .tab-btn { background: transparent; color: var(--dim); border: 0; border-right: 1px solid var(--border); border-bottom: 2px solid transparent; padding: 8px 9px; font-family: inherit; font-size: 10.5px; font-weight: 600; cursor: pointer; text-align: left; }
  .tab-btn:hover { color: #fff; background: rgba(255,255,255,0.03); }
  .tab-btn.active { color: var(--accent); background: #131c29; border-bottom-color: var(--accent); }
  .toolbar { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 10px; padding: 10px 12px; background: var(--panel); border-bottom: 1px solid var(--border); font-size: 11px; align-items: end; }
  @media (max-width: 680px) { .toolbar { grid-template-columns: 1fr; } }
  .lbl { color: var(--dim); font-size: 10px; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.04em; }
  select, button.act-btn { width: 100%; background: #172131; color: #fff; border: 1px solid var(--border); border-radius: 5px; padding: 6px 8px; font-family: inherit; font-size: 11px; outline: none; }
  select:focus { border-color: var(--accent); }
  button.act-btn { cursor: pointer; font-weight: 600; text-align: center; }
  button.act-btn:hover { border-color: var(--accent); color: var(--accent); }
  .toggle-row { display: flex; gap: 8px; flex-wrap: wrap; }
  .pill { cursor: pointer; padding: 5px 9px; border-radius: 5px; border: 1px solid var(--border); background: #141d2b; color: var(--dim); font-family: inherit; font-size: 10.5px; }
  .pill.on { border-color: rgba(63,185,80,0.65); color: var(--ok); background: rgba(63,185,80,0.09); }
  .split { display: grid; grid-template-columns: 1.12fr 0.88fr; border-bottom: 1px solid var(--border); }
  @media (max-width: 700px) { .split { grid-template-columns: 1fr; } }
  .pane { padding: 11px 12px; font-size: 11px; line-height: 1.52; }
  .pane + .pane { border-left: 1px solid var(--border); background: #0d131d; }
  @media (max-width: 700px) { .pane + .pane { border-left: 0; border-top: 1px solid var(--border); } }
  pre { white-space: pre-wrap; word-break: break-word; background: #080c12; border: 1px solid #1e293b; border-radius: 6px; padding: 8px 10px; color: #cbd5e1; font-size: 10.5px; margin-top: 6px; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 10px; font-weight: 700; }
  .b-ok { background: rgba(63,185,80,0.14); color: var(--ok); border: 1px solid rgba(63,185,80,0.45); }
  .b-warn { background: rgba(227,179,65,0.14); color: var(--warn); border: 1px solid rgba(227,179,65,0.45); }
  .b-err { background: rgba(248,81,73,0.15); color: var(--err); border: 1px solid rgba(248,81,73,0.5); }
  .kv-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; margin-top: 7px; }
  .kv { background: #121a27; border: 1px solid var(--border); border-radius: 5px; padding: 6px 8px; }
  .kv-k { font-size: 9.5px; color: var(--dim); }
  .kv-v { font-size: 11.5px; font-weight: 700; color: #fff; margin-top: 2px; }
  .ftr { display: flex; justify-content: space-between; padding: 6px 12px; background: #131b27; font-size: 10.5px; color: var(--dim); flex-wrap: wrap; gap: 6px; }
</style>
</head>
<body>
<div class="win">
  <div class="hdr" id="winHdr">
    <div class="dots">
      <span class="dot" style="background:#ff5f57"></span>
      <span class="dot" style="background:#febc2e"></span>
      <span class="dot" style="background:#28c840"></span>
      <span style="margin-left:6px"><strong>ghostty</strong> &mdash; data-plane-workbench</span>
    </div>
    <div id="hdrBadge"></div>
  </div>

  <div class="tabs" id="tabBar">
    <button class="tab-btn active" data-tab="pg">[1] PostgreSQL Lock &amp; BUFFERS</button>
    <button class="tab-btn" data-tab="es">[2] Elasticsearch DSL &amp; Shards</button>
    <button class="tab-btn" data-tab="kv">[3] Redis &amp; Redpanda Streams</button>
    <button class="tab-btn" data-tab="op">[4] Bastion &amp; op run Synth</button>
  </div>

  <div class="toolbar" id="toolbar"></div>

  <div class="split">
    <div class="pane">
      <div id="leftTitle" style="color:var(--accent);font-weight:700"></div>
      <pre id="leftPre"></pre>
    </div>
    <div class="pane">
      <div id="rightTitle" style="color:#e3b341;font-weight:700"></div>
      <div id="rightBody" style="margin-top:6px;color:#cbd5e1"></div>
      <div class="kv-grid" id="metricsGrid"></div>
    </div>
  </div>

  <div class="ftr">
    <div id="ftrLeft">Secrets on disk: 0 (1Password XPC + ed25519-sk mux)</div>
    <div id="ftrRight"></div>
  </div>
</div>

<script>
(function() {
  var state = {
    tab: "pg",
    pgCase: "ddl",
    lockGuard: true,
    roGuard: true,
    esCase: "pit",
    kvCase: "scan",
    env: "prod",
    client: "psql"
  };

  var PG_CASES = {
    ddl: {
      title: "psql + PROCLOCK Queue Trace (lambda = 900 qps, BI holder = 18s)",
      render: function(st) {
        var safe = st.lockGuard;
        var ro = st.roGuard;
        if (ro) {
          return {
            badge: ["b-ok", "READ-ONLY FIREWALL BLOCKED DDL"],
            sql: "127.0.0.1:25432 sre_readonly@ledger=> ALTER TABLE orders ADD COLUMN flags jsonb;\nERROR:  cannot execute ALTER TABLE in a read-only transaction\n127.0.0.1:25432 sre_readonly@ledger=> -- Zero PROCLOCK entry; OLTP traffic untouched!",
            diag: "default_transaction_read_only = on intercepted the DDL at parse/plan check before acquiring any relation lock. Deliberate migrations must run as migration role with SET LOCAL lock_timeout = '2s'.",
            m: [["Blocked OLTP Conns", "0 / 500"], ["Stall Window", "0.0 ms"], ["Pool Saturation", "14% (Healthy)"], ["PROMPT1 %x State", "Clean (no open tx)"]]
          };
        }
        if (safe) {
          return {
            badge: ["b-warn", "ABORTED FAST AT lock_timeout = 2s"],
            sql: "BEGIN;\nSET LOCAL transaction_read_only = off;\nSET LOCAL lock_timeout = '2s';\nALTER TABLE orders ADD COLUMN flags jsonb;\nERROR:  canceling statement due to lock timeout",
            diag: "PID 41892 (BI SELECT) held ACCESS SHARE. Your ACCESS EXCLUSIVE waiter queued 1,800 requests over 2.0s, then aborted cleanly before exhausting PgBouncer max_client_conn (2,000), allowing retry with pg_blocking_pids() check.",
            m: [["Queued Requests", "1,800 (Drained)"], ["Stall Window", "2.00 s (Bounded)"], ["PgBouncer Pool", "Recovered in 140ms"], ["PROMPT1 %x State", "! (Needs ROLLBACK)"]]
          };
        }
        return {
          badge: ["b-err", "OUTAGE: FIFO LOCK-QUEUE COLLAPSE"],
          sql: "-- lock_timeout = 0 (UNBOUNDED!) & read_only = off\nALTER TABLE orders ADD COLUMN flags jsonb;\n-- Waiting 18.0s behind PID 41892 [ACCESS SHARE]...\n-- 16,200 OLTP SELECT/INSERTs wedged behind PID 50211 [ACCESS EXCLUSIVE]!",
          diag: "Without lock_timeout, your instantaneous metadata DDL waited 18s behind a slow analytics scan. FIFO fairness blocked every subsequent SELECT on orders, saturating all 500 backend connections in 555ms!",
          m: [["Blocked Queries", "16,200 (Saturated!)"], ["Stall Window", "18.0 s Outage"], ["PgBouncer Pool", "100% EXHAUSTED"], ["Mean Wait E[W]", "9.4 s (HTTP 504s)"]]
        };
      }
    },
    buffers: {
      title: "EXPLAIN (ANALYZE, BUFFERS, WAL) — Page Math vs Wall-Clock Illusion",
      render: function() {
        return {
          badge: ["b-warn", "501.6 MB PHYSICAL READ EXPOSURE"],
          sql: "EXPLAIN (ANALYZE, BUFFERS)\nSELECT id, total_cents FROM orders WHERE tenant_id = 't_99' ORDER BY created_at DESC LIMIT 25;\n\nLimit  (actual time=3812.4..3812.5 ms rows=25 loops=1)\n  Buffers: shared hit=312 read=64208\n  -> Sort (Sort Method: top-N heapsort  Memory: 27kB)\n       -> Index Scan using idx_orders_tenant on orders (rows=98410)\n            Buffers: shared hit=312 read=64208",
          diag: "On warm staging RAM (shared hit=64520), this ran in 21ms and passed PR review. In prod with cold cache, 64,208 x 8KB pages = 501.6 MB of random EBS reads! Fix: composite index (tenant_id, created_at DESC) drops touched buffers to shared hit=4.",
          m: [["8KB Pages Touched", "64,520 pages"], ["Cold Disk Read", "501.6 MB I/O"], ["After Composite Idx", "4 pages (32 KB)"], ["Plan Viewer", "Dalibo pev2 (Offline)"]]
        };
      }
    }
  };

  var ES_CASES = {
    pit: {
      badge: ["b-ok", "GREEN | O(1) PIT + SEARCH_AFTER"],
      leftT: "xh POST es.search.orb.local:9200/_search (PIT + Profile)",
      sql: "xh POST es.search.orb.local:9200/_search size:=25 profile:=true \\\n  pit:='{\"id\":\"46ToAwMDaWR...\",\"keep_alive\":\"2m\"}' \\\n  sort:='[{\"_score\":\"desc\"},{\"_shard_doc\":\"asc\"}]' \\\n  search_after:='[8.412, 109482]' \\\n  query:='{\"bool\":{\"must\":[{\"match\":{\"title\":\"nvme ssd\"}}],\"filter\":[{\"term\":{\"in_stock\":true}}]}}'\n\n# Shard [0] Profile: BlockMaxConjunctionScorer 0.42ms | TopDocsCollector 0.09ms",
      diag: "Point-in-Time freezes segment view across pages while search_after streams the next 25 hits in constant O(size) coordinator heap—zero deep-offset priority queue allocation.",
      m: [["Coordinator Queue", "25 docs / shard"], ["JVM Heap Config", "-Xms768m -Xmx768m"], ["Lucene p99 Time", "1.1 ms (MMap hit)"], ["Client RSS", "Elasticvue 44 MB"]]
    },
    deep: {
      badge: ["b-err", "HEAP HAZARD: DEEP OFFSET + WILDCARD"],
      leftT: "Anti-Pattern: from=45000 + Leading Wildcard (*@corp.com)",
      sql: "xh POST es.search.orb.local:9200/users/_search \\\n  from:=45000 size:=25 \\\n  query:='{\"wildcard\":{\"email\":{\"value\":\"*@apple-partner.com\"}}}'\n\n# HTTP 400 search_phase_execution_exception:\n# Result window [45025] > index.max_result_window [10000]!",
      diag: "Across 5 shards, from=45000 forces 5 x 45,025 = 225,125 scored docs into coordinator heap, while leading '*@...' scans the entire FST term dictionary linearly. Map a 'wildcard' 3-gram field + switch to search_after.",
      m: [["Shard Priority Docs", "225,125 (5 shards)"], ["Term FST Scan", "O(|V|) Full Scan"], ["GC Pause Risk", "Old-Gen Stop-World"], ["Safe Alternative", "wildcard type + PIT"]]
    },
    alloc: {
      badge: ["b-warn", "YELLOW: REPLICA UNASSIGNED EXPLAINED"],
      leftT: "xh POST /_cluster/allocation/explain | jq (2-Second Triage)",
      sql: "{\n  \"index\": \"orders-2026.11\",\n  \"shard\": 2,\n  \"primary\": false,\n  \"current_state\": \"UNASSIGNED\",\n  \"blocking_deciders\": [{\n    \"decider\": \"same_shard\",\n    \"decision\": \"NO\",\n    \"explanation\": \"a copy of this shard is already allocated to [es-node-1]\"\n  }]\n}",
      diag: "_cluster/allocation/explain pinpoints why cluster health is YELLOW in <2ms without reading logs: single-node OrbStack dev cluster has number_of_replicas=1 with only 1 data node. Set auto_expand_replicas: '0-1'!",
      m: [["Cluster Health", "YELLOW (3 pri, 0 rep)"], ["Triage Latency", "1.8 ms via xh+jq"], ["Root Decider", "SameShardDecider"], ["Local Disk Guard", "threshold_enabled=false"]]
    }
  };

  var KV_CASES = {
    scan: {
      badge: ["b-ok", "NON-BLOCKING CURSOR + LAZY UNLINK"],
      leftT: "iredis / redis-cli Safe Keyspace Inspection",
      sql: "# SAFE: O(1) cursor tick + async bio_lazy_free thread reclamation\n127.0.0.1:6379> SCAN 0 MATCH session:expired:* COUNT 500\n1) \"14829\"\n2) 1) \"session:expired:9921\" ...\n127.0.0.1:6379> UNLINK session:expired:9921 session:expired:9922\n(integer) 2   # Freed on background thread in 0.04ms main-loop time",
      diag: "Redis/Valkey executes dictionary commands single-threaded. SCAN yields the event loop every ~500 slots (~0.18ms), whereas KEYS * blocks 20M keys for ~640ms and triggers Sentinel failovers.",
      m: [["Main-Loop Block", "0.18 ms / tick"], ["Deallocation", "bio_lazy_free async"], ["Replica Sampling", "--memkeys -i 0.05"], ["Native macOS GUI", "TinyRDM (~55 MB)"]]
    },
    monitor: {
      badge: ["b-err", "DANGER: KEYS * & MONITOR BLAST RADIUS"],
      leftT: "Production Anti-Pattern: KEYS * & redis-cli MONITOR",
      sql: "# NEVER RUN ON PRIMARY:\n$ redis-cli -h valkey-primary.prod.internal MONITOR\n# -> Synchronous command-echo buffer drops primary throughput by ~46%!\n# -> Slow SSH tunnel overflows client-output-buffer-limit -> OOM risk!\n\n# SAFE ALTERNATIVE:\n$ redis-cli -h valkey-replica.prod.internal SLOWLOG GET 20",
      diag: "MONITOR hooks every command dispatch into a synchronous formatting & socket-buffer copy path. Restrict latency debugging to SLOWLOG GET and replica-only --memkeys with -i sleep throttling.",
      m: [["Primary QPS Drop", "-35% to -55%"], ["KEYS * Stall (20M)", "~640 ms Freeze!"], ["Failover Hazard", "CLUSTER_NODE_TIMEOUT"], ["Safe Telemetry", "SLOWLOG + --stat"]]
    },
    kcat: {
      badge: ["b-ok", "REDPANDA C++ (<300ms BOOT) + KCAT"],
      leftT: "kcat + jq Tail on OrbStack Redpanda (kafka.orb.local:9092)",
      sql: "$ kcat -b kafka.orb.local:9092 -t orders.v1 -C -o -3 -e -J | jq -c .\n{\"topic\":\"orders.v1\",\"partition\":0,\"offset\":94810,\"key\":\"ord_81\",\"ts\":1764501902,\"payload\":\"{\\\"status\\\":\\\"PAID\\\",\\\"cents\\\":4900}\"}\n{\"topic\":\"orders.v1\",\"partition\":0,\"offset\":94811,\"key\":\"ord_82\",\"ts\":1764501904,\"payload\":\"{\\\"status\\\":\\\"PAID\\\",\\\"cents\\\":12900}\"}",
      diag: "Single-binary C++ Redpanda (--smp 1 --memory 512M) replaces 2.5GB JVM Kafka+Schema Registry locally. Pair kcat -o -10 -e -J for CLI tailing with Redpanda Console for Protobuf/DLQ replay.",
      m: [["Broker Cold Boot", "260 ms (Seastar C++)"], ["Broker Memory", "512 MB Capped"], ["Wire Compatibility", "100% Kafka + SchemaReg"], ["Web Workbench", "Redpanda Console"]]
    }
  };

  var ENV_SYNTH = {
    local: {
      color: "#3fb950", label: "LOCAL ORBSTACK (GREEN CHROME)",
      psql: "# Zero port-mapping collision via OrbStack *.orb.local wildcard DNS:\npsql \"service=local-orb\"\n\n# Live PROMPT1 preview (Green Local):\npostgres.ledger.orb.local:5432 postgres@ledger_dev=# ",
      tp: "# TablePlus URI (Titlebar = GREEN 'LOCAL', Safe Mode = Optional):\npostgresql://postgres@postgres.ledger.orb.local:5432/ledger_dev?application_name=tableplus-local",
      xh: "# Direct HTTP/2 to single-node 768MB OrbStack Elasticsearch (NO_PROXY=.orb.local):\nxh GET http://es.search.orb.local:9200/_cluster/health",
      redis: "# Direct Valkey/Redis CLI via OrbStack container DNS:\niredis --url redis://valkey.ledger.orb.local:6379/0",
      diag: "Traffic stays on macOS OrbStack bridge100 (0.4ms RTT, excluded from TUN Fake-IP via Chapter 04 rules). Read-only guard disabled for local migrations.",
      m: [["Titlebar Chrome", "GREEN (Local Dev)"], ["Secret Source", "Local Dev Trust"], ["read_only Guard", "off (Mutable Dev)"], ["lock_timeout", "5s"]]
    },
    staging: {
      color: "#e3b341", label: "STAGING JUMP (AMBER CHROME)",
      psql: "# Multiplexed FIDO2 ed25519-sk tunnel + Touch ID 1Password injection:\nssh -fNT -L 127.0.0.1:15432:pg-stg.internal:5432 bastion.stg.internal\nop run --env-file=\"$HOME/.config/pg/stg.env.tpl\" -- psql \"service=staging-ro\"\n\n# Live PROMPT1 preview (Amber Staging):\npg-stg.internal:15432 sre_readonly@ledger=> ",
      tp: "# TablePlus Staging Profile (Titlebar = AMBER 'STAGING', Safe Mode = ON):\n# Bind local 127.0.0.1:15432 via SSH ControlMaster; password injected via IAM/op.",
      xh: "ssh -fNT -L 127.0.0.1:19200:es-stg.internal:9200 bastion.stg.internal\nop run --env-file=\"$HOME/.config/es/stg.env.tpl\" -- sh -c 'xh -a \"$ES_USER:$ES_PASS\" \"http://127.0.0.1:19200/_cat/nodes?v\"'",
      redis: "ssh -fNT -L 127.0.0.1:16379:valkey-stg.internal:6379 bastion.stg.internal\nop run --env-file=\"$HOME/.config/kv/stg.env.tpl\" -- iredis -h 127.0.0.1 -p 16379",
      diag: "Binds strictly to 127.0.0.1:15432 over reused ControlMaster socket. Credentials exist only in child process RAM via op://Infra-Staging URI.",
      m: [["Titlebar Chrome", "AMBER (Staging)"], ["Secret Source", "op://Infra-Staging"], ["read_only Guard", "on (Override w/ SET)"], ["lock_timeout", "2s / stmt 15s"]]
    },
    prod: {
      color: "#f85149", label: "PROD READ-REPLICA (RED LOCKDOWN)",
      psql: "# Strict Loopback Bastion + Biometric op run + Read-Only Session Firewall:\nssh -fNT -L 127.0.0.1:25432:rds-ro.prod.internal:5432 bastion.corp.internal\nop run --env-file=\"$HOME/.config/pg/prod-ro.env.tpl\" -- psql \"service=prod-replica\"\n\n# PGOPTIONS enforced automatically via ~/.pg_service.conf:\n# -c default_transaction_read_only=on -c lock_timeout=2000 -c statement_timeout=10000 -c idle_in_transaction_session_timeout=30000",
      tp: "# TablePlus Prod Profile (Titlebar = RED 'PROD-RO', Safe Mode = STRICT):\n# Connect to service=prod-replica on 127.0.0.1:25432 (Replica endpoint + read_only=on).",
      xh: "ssh -fNT -L 127.0.0.1:29200:es-prod.internal:9200 bastion.corp.internal\nop run --env-file=\"$HOME/.config/es/prod-ro.env.tpl\" -- sh -c 'curl --cacert ca.pem --resolve es-prod.internal:29200:127.0.0.1 -H \"Authorization: ApiKey $ES_API_KEY\" https://es-prod.internal:29200/_cluster/allocation/explain'",
      redis: "# Connect strictly to Read-Replica (never primary!) with TLS SNI + SCAN throttling:\nssh -fNT -L 127.0.0.1:26379:valkey-ro.prod.internal:6379 bastion.corp.internal\nop run --env-file=\"$HOME/.config/kv/prod-ro.env.tpl\" -- redis-cli --tls --sni valkey-ro.prod.internal -h 127.0.0.1 -p 26379 --memkeys -i 0.05",
      diag: "Maximum defense-in-depth: physical read-replica endpoint + libpq default_transaction_read_only=on + 2s lock_timeout + 30s idle-tx reaper + Touch ID biometric XPC auth.",
      m: [["Titlebar Chrome", "RED (PROD-RO)"], ["Secret Source", "op:// + YubiKey FIDO2"], ["read_only Guard", "STRICT ON + Replica"], ["Timeouts", "lock 2s | idle-tx 30s"]]
    }
  };

  function setToolbar() {
    var tb = document.getElementById("toolbar");
    if (state.tab === "pg") {
      tb.innerHTML =
        "<div><div class='lbl'>PostgreSQL Diagnostic Scenario</div>" +
        "<select id='pgSel'><option value='ddl'" + (state.pgCase === "ddl" ? " selected" : "") + ">1. ALTER TABLE behind 18s Analytics Query (Lock-Queue Physics)</option>" +
        "<option value='buffers'" + (state.pgCase === "buffers" ? " selected" : "") + ">2. EXPLAIN (ANALYZE, BUFFERS) — Warm RAM vs Cold Disk Trap</option></select></div>" +
        "<div><div class='lbl'>Session Safety Guards (Toggle Live)</div><div class='toggle-row'>" +
        "<button class='pill " + (state.roGuard ? "on" : "") + "' id='btnRo'>read_only = " + (state.roGuard ? "on" : "off") + "</button>" +
        "<button class='pill " + (state.lockGuard ? "on" : "") + "' id='btnLk'>lock_timeout = " + (state.lockGuard ? "2s" : "0 (off)") + "</button></div></div>";
      document.getElementById("pgSel").onchange = function(e) { state.pgCase = e.target.value; renderBody(); };
      document.getElementById("btnRo").onclick = function() { state.roGuard = !state.roGuard; setToolbar(); renderBody(); };
      document.getElementById("btnLk").onclick = function() { state.lockGuard = !state.lockGuard; setToolbar(); renderBody(); };
    } else if (state.tab === "es") {
      tb.innerHTML =
        "<div><div class='lbl'>Elasticsearch / OpenSearch Probe</div>" +
        "<select id='esSel'><option value='pit'" + (state.esCase === "pit" ? " selected" : "") + ">1. search_after + Point-in-Time (PIT) + Shard Profile</option>" +
        "<option value='deep'" + (state.esCase === "deep" ? " selected" : "") + ">2. Deep Pagination (from=45000) + Leading Wildcard Hazard</option>" +
        "<option value='alloc'" + (state.esCase === "alloc" ? " selected" : "") + ">3. _cluster/allocation/explain — UNASSIGNED Shard Triage</option></select></div>" +
        "<div><div class='lbl'>Active Workbench</div><div style='color:#cbd5e1;padding:6px 0'>OrbStack 768MB Heap + Elasticvue (Rust/Tauri) + xh/jless</div></div>";
      document.getElementById("esSel").onchange = function(e) { state.esCase = e.target.value; renderBody(); };
    } else if (state.tab === "kv") {
      tb.innerHTML =
        "<div><div class='lbl'>Redis / Valkey &amp; Redpanda Operation</div>" +
        "<select id='kvSel'><option value='scan'" + (state.kvCase === "scan" ? " selected" : "") + ">1. Redis SCAN COUNT 500 + Async UNLINK (Event-Loop Safe)</option>" +
        "<option value='monitor'" + (state.kvCase === "monitor" ? " selected" : "") + ">2. Hazard: KEYS * &amp; redis-cli MONITOR on Primary</option>" +
        "<option value='kcat'" + (state.kvCase === "kcat" ? " selected" : "") + ">3. Redpanda C++ Broker + kcat -J | jq Offset Tail</option></select></div>" +
        "<div><div class='lbl'>Runtime Footprint</div><div style='color:#cbd5e1;padding:6px 0'>iredis + TinyRDM (55MB) | Redpanda 512MB (&lt;300ms boot)</div></div>";
      document.getElementById("kvSel").onchange = function(e) { state.kvCase = e.target.value; renderBody(); };
    } else {
      tb.innerHTML =
        "<div style='display:grid;grid-template-columns:1fr 1fr;gap:8px'>" +
        "<div><div class='lbl'>Target Environment</div><select id='envSel'>" +
        "<option value='local'" + (state.env === "local" ? " selected" : "") + ">Local OrbStack (*.orb.local)</option>" +
        "<option value='staging'" + (state.env === "staging" ? " selected" : "") + ">Staging SSH Jump</option>" +
        "<option value='prod'" + (state.env === "prod" ? " selected" : "") + ">Prod Read-Replica (Strict)</option></select></div>" +
        "<div><div class='lbl'>Client Tool</div><select id='cliSel'>" +
        "<option value='psql'" + (state.client === "psql" ? " selected" : "") + ">psql + pspg + op run</option>" +
        "<option value='tp'" + (state.client === "tp" ? " selected" : "") + ">TablePlus Native GUI</option>" +
        "<option value='xh'" + (state.client === "xh" ? " selected" : "") + ">xh Elasticsearch CLI</option>" +
        "<option value='redis'" + (state.client === "redis" ? " selected" : "") + ">iredis / redis-cli</option></select></div></div>" +
        "<div><div class='lbl'>Export Pipeline</div><button class='act-btn' id='copyBtn'>Copy Synthesized Command</button></div>";
      document.getElementById("envSel").onchange = function(e) { state.env = e.target.value; renderBody(); };
      document.getElementById("cliSel").onchange = function(e) { state.client = e.target.value; renderBody(); };
      document.getElementById("copyBtn").onclick = function(e) {
        var txt = document.getElementById("leftPre").textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).catch(function() {});
        }
        e.target.textContent = "Copied Zero-Plaintext Pipeline!";
        setTimeout(function() { if (document.getElementById("copyBtn")) document.getElementById("copyBtn").textContent = "Copy Synthesized Command"; }, 1400);
      };
    }
  }

  function renderBody() {
    var hdr = document.getElementById("winHdr");
    var hb = document.getElementById("hdrBadge");
    var lt = document.getElementById("leftTitle");
    var lp = document.getElementById("leftPre");
    var rt = document.getElementById("rightTitle");
    var rb = document.getElementById("rightBody");
    var mg = document.getElementById("metricsGrid");
    var fr = document.getElementById("ftrRight");
    hdr.style.borderBottomColor = "var(--border)";

    var d;
    if (state.tab === "pg") {
      var pg = PG_CASES[state.pgCase];
      d = pg.render(state);
      lt.textContent = pg.title;
      rt.textContent = "Lock-Manager & Buffer-Cache Diagnosis";
      fr.textContent = "Pager: pspg -bX --no-mouse | Null glyph: ¤";
    } else if (state.tab === "es") {
      var es = ES_CASES[state.esCase];
      d = { badge: es.badge, sql: es.sql, diag: es.diag, m: es.m };
      lt.textContent = es.leftT;
      rt.textContent = "Coordinator Heap & Lucene Segment Analysis";
      fr.textContent = "OrbStack: http://es.search.orb.local:9200 (768MB JVM)";
    } else if (state.tab === "kv") {
      var kv = KV_CASES[state.kvCase];
      d = { badge: kv.badge, sql: kv.sql, diag: kv.diag, m: kv.m };
      lt.textContent = kv.leftT;
      rt.textContent = "Event-Loop & Partition-Log Mechanics";
      fr.textContent = "Valkey 8 + Redpanda C++ (kafka.orb.local:9092)";
    } else {
      var ev = ENV_SYNTH[state.env];
      hdr.style.borderBottomColor = ev.color;
      var cls = state.env === "prod" ? "b-err" : (state.env === "staging" ? "b-warn" : "b-ok");
      d = { badge: [cls, ev.label], sql: ev[state.client], diag: ev.diag, m: ev.m };
      lt.textContent = "Synthesized Zero-Plaintext Invocation";
      rt.textContent = "Defense-in-Depth Posture";
      fr.textContent = "Auth: Touch ID XPC (op run) + FIDO2 ControlMaster";
    }

    hb.innerHTML = "<span class='badge " + d.badge[0] + "'>" + d.badge[1] + "</span>";
    lp.textContent = d.sql;
    rb.textContent = d.diag;
    mg.innerHTML = d.m.map(function(pair) {
      return "<div class='kv'><div class='kv-k'>" + pair[0] + "</div><div class='kv-v'>" + pair[1] + "</div></div>";
    }).join("");
  }

  Array.prototype.forEach.call(document.querySelectorAll(".tab-btn"), function(btn) {
    btn.addEventListener("click", function() {
      state.tab = btn.getAttribute("data-tab");
      Array.prototype.forEach.call(document.querySelectorAll(".tab-btn"), function(b) {
        b.classList.toggle("active", b === btn);
      });
      setToolbar();
      renderBody();
    });
  });

  setToolbar();
  renderBody();
})();
</script>
</body>
</html>
```
