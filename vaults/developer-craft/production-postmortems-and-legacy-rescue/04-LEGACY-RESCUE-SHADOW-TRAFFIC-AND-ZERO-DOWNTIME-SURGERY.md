# Legacy Rescue, Shadow Traffic & Zero-Downtime Surgery

Taking over an undocumented, revenue-critical monolith is **live open-heart surgery**, not greenfield software engineering. The original authors have left, the architecture wiki describes a topology from four years ago, the test suite is either missing or mocked into irrelevance, and the database holds billions of rows backing live financial or operational state. Yet the business cannot afford a freeze, a "big-bang rewrite," or a single minute of unscheduled downtime.

Every successful legacy rescue obeys three non-negotiable operational invariants:

1. **Runtime Truth Supersedes Documentation**: Treat source code comments, ERDs, and tribal lore as unverified hypotheses. Only kernel syscalls, distributed traces, wire traffic, and database query digests define what the system actually does.
2. **Freeze Behavior Before Changing Structure**: Under **Hyrum's Law**, once an API or batch job has enough callers, *every* observable behavior—including rounding quirks, silent `NULL` coercions, and HTTP `200 OK` payloads containing error strings—becomes an implicit contract. Capture and pin existing behavior before moving a single line of business logic.
3. **Lossless, Sub-Minute Reversibility**: Across every migration step $t \in [t_0, t_{\text{done}}]$, rolling back from the new system ($v_{\text{new}}, S_{\text{new}}$) to the legacy system ($v_{\text{old}}, S_{\text{old}}$) must never discard customer writes committed during the forward window:

$$
\forall t \in [t_0, t_{\text{done}}]: \quad \text{Compat}(v_{\text{old}}, S_t) \;\land\; \text{Compat}(v_{\text{new}}, S_t) \;\land\; \Delta_{\text{write\_loss}}(v_{\text{new}} \to v_{\text{old}}) = 0
$$

```mermaid
flowchart LR
    P0["Phase 0: Runtime Archaeology<br/>eBPF / APM / SQL Digests"] --> P1["Phase 1: Seam Extraction<br/>Feathers Seam Model"]
    P1 --> P2["Phase 2: Behavior Pinning<br/>Characterization & Golden Masters"]
    P2 --> P3["Phase 3: Dark Launch & Shadow<br/>Envoy Mirror + Diff Comparator"]
    P3 --> P4["Phase 4: Billion-Row Migration<br/>Expand-Contract + Outbox + Backfill"]
    P4 --> P5["Phase 5: Progressive Cutover<br/>Canary 1% -> 100% + Reverse-Sync"]
    P5 -.->|"Instant Lossless Rollback (p = 0%)"| P3
```

---

## 1. Phase 0 Archaeology: Mapping Runtime Truth & Breaking Dependency Tangles

Before refactoring a single class or adding a database index, spend the first two weeks executing **Phase 0 Archaeology (运行时考古)**—constructing a verified empirical map of live traffic, hidden dependencies, phantom database writers, and dead code paths. In almost every ten-year-old monolith, **80–95% of production traffic traverses fewer than 15% of endpoints and tables**, while the remaining 85% contains a lethal mixture of genuinely dead code and once-a-quarter compliance or settlement cron jobs.

### Runtime Cartography Matrix

Never rely on a single telemetry source; each observability layer has blind spots that another layer closes.

| Discovery Layer | Primary Tooling | What It Reveals | Classic Blind Spot |
| :--- | :--- | :--- | :--- |
| **Kernel & Socket eBPF** | `bpftrace`, Cilium Hubble, Pixie | Hardcoded partner IPs, uninstrumented DNS lookups, undocumented Redis/SMTP/FTP sockets, file-descriptor leaks | Encrypted TLS payloads without `uprobe` SSL hooks; logical business intent |
| **Distributed APM Traces** | OpenTelemetry, Datadog, Jaeger | End-to-end call graphs, $N+1$ query fan-outs, synchronous RPC chains, tail-latency contributors | Uninstrumented sidecar cron jobs, native C/JNI extensions, head-sampled rare errors |
| **Database Forensics** | `pg_stat_statements`, `auto_explain`, MySQL `performance_schema`, `pt-query-digest` | True table hot spots, dead tables, lock-wait chains, hidden DB triggers, phantom direct-SQL ETL writers | Cache-hit reads that never reach the database; application-layer fan-in callers |
| **Edge & L7 Traffic Heatmaps** | Envoy/Nginx access logs, GoAccess, ClickHouse log tables | Endpoint QPS Pareto curve, status-code distribution, payload sizes, undocumented query parameters & headers | Internal east-west RPCs, message-queue consumers, async batch workers |

### Production Forensics: Uncovering Dead Tables, Lock Contention & Undocumented Sockets

Use read-only catalog forensics and zero-instrumentation kernel probes to ground your rescue roadmap in hard numbers.

<doc-tabs>
<doc-tab title="PostgreSQL Catalog Forensics (SQL)">

```sql
-- 1. Identify truly hot vs. suspected-dead tables (reset stats timestamp matters!)
SELECT
    schemaname || '.' || relname AS table_name,
    pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
    seq_scan,
    idx_scan,
    n_tup_ins + n_tup_upd + n_tup_del AS total_writes,
    n_live_tup,
    n_dead_tup,
    ROUND(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_pct
FROM pg_stat_user_tables
ORDER BY total_writes DESC, (seq_scan + idx_scan) DESC
LIMIT 30;

-- 2. Surface the top cumulative execution-time & I/O queries via pg_stat_statements (PG 13+)
SELECT
    queryid,
    calls,
    ROUND(total_exec_time::numeric, 1) AS total_ms,
    ROUND(mean_exec_time::numeric, 2) AS mean_ms,
    rows,
    shared_blks_read,
    ROUND(100.0 * shared_blks_hit / NULLIF(shared_blks_hit + shared_blks_read, 0), 2) AS cache_hit_pct,
    LEFT(query, 120) AS query_sample
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 25;

-- 3. Uncover hidden database-enforced coupling: triggers, views & foreign keys
SELECT
    event_object_table AS table_name,
    trigger_name,
    action_timing,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE trigger_schema NOT IN ('pg_catalog', 'information_schema')
ORDER BY event_object_table, trigger_name;
```

</doc-tab>
<doc-tab title="eBPF Outbound Socket Audit (bpftrace)">

```bash
# Audit every outbound IPv4 TCP connection made by a legacy monolith binary or PID
# Catches hardcoded partner IPs, legacy SOAP services, and shadow DB pools without restarting the process.
sudo bpftrace -e '
#include <net/sock.h>
#include <linux/socket.h>

kprobe:tcp_connect /comm == "legacy-billing" && ((struct sock *)arg0)->__sk_common.skc_family == AF_INET/ {
    $sk = (struct sock *)arg0;
    $daddr = ntop($sk->__sk_common.skc_daddr);
    $dport = $sk->__sk_common.skc_dport;
    $dport_host = ($dport >> 8) | (($dport << 8) & 0xff00);
    @outbound_endpoints[comm, pid, $daddr, $dport_host] = count();
}

interval:s:60 {
    time("%Y-%m-%d %H:%M:%S --- Outbound TCP Connect Heatmap ---\n");
    print(@outbound_endpoints);
}
'
```

</doc-tab>
</doc-tabs>

> [!TIP]
> **Watch for `pg_stat_reset()` and Seasonal Cron Jobs**: A table showing `seq_scan = 0 AND total_writes = 0` over 48 hours is *not* confirmed dead. Check `stats_reset` in `pg_stat_database`, inspect `/etc/cron.*`, Kubernetes `CronJob` manifests, Airflow DAGs, and BI warehouse (`Snowflake`/`BigQuery`) CDC connectors before classifying any table as unused.

### Michael Feathers' Seam Model: Breaking Dependency Tangles Safely

Once runtime forensics identify the high-value target module, you hit the classic **Legacy Code Dilemma** articulated by Michael Feathers (*Working Effectively with Legacy Code*): *to change code safely you need tests, but to put tests in place you often have to change the code*.

The escape hatch is the **Seam Model (接缝模型)**:

- **Seam**: A place in a codebase where you can alter behavior **without editing in that place**.
- **Enabling Point**: The specific locus where you make the decision to route execution down behavior $A$ (production) or behavior $B$ (test stub / shadow candidate).

| Seam Type | Mechanism | Enabling Point | Ideal Rescue Scenario |
| :--- | :--- | :--- | :--- |
| **Object Seam** | Polymorphism / interface injection / subclass override | Constructor argument, factory method, or DI container | Decoupling business rules from `Clock.now()`, global DB handles, or payment SDKs |
| **Link Seam** | Dynamic linker (`LD_PRELOAD`), classpath/module resolution, Go build tags (`//go:build`), Node/TS module mocks | Build/linker command line or test runner config | Interposing on static C/C++/Java singletons you cannot modify yet |
| **Preprocessing Seam** | C/C++ `#ifdef` macro substitution or compile-time conditional flags | Compiler `-D` flags | Legacy embedded/C++ monoliths with deeply nested static calls |
| **Network / Process Seam** | Envoy sidecar, PgBouncer/ProxySQL, DNS override, HTTP egress proxy | Routing table, proxy config, or environment variable | Strangling an opaque binary or proprietary runtime without recompiling it |

When a 2,000-line legacy service calls `GlobalDbPool.query()` and `Date.now()` inline inside a billing calculation, do not attempt a clean hexagonal rewrite on Day 1. Apply the minimal mechanical edit—**Extract and Override Call** or **Parameterize Constructor with Legacy Default**—so existing callers require zero edits while tests gain a deterministic seam:

```typescript
// BEFORE: Untestable monolith handler coupled to wall-clock time and static singleton DB
export class LegacyInvoiceEngine {
  async calculateInvoice(accountId: string): Promise<Invoice> {
    const now = new Date(); // Non-deterministic wall clock
    const account = await GlobalDbSingleton.fetchAccount(accountId); // Hardwired prod DB
    const taxRate = await LegacyTaxSoapClient.lookup(account.zipCode); // Live SOAP call
    // ... 600 lines of undocumented rounding, proration & discount precedence ...
    return buildInvoice(account, taxRate, now);
  }
}

// AFTER: Minimal Object Seam via default-parameterized collaborator interface (zero caller breakage)
export interface InvoiceSeam {
  now(): Date;
  fetchAccount(accountId: string): Promise<AccountRecord>;
  lookupTaxRate(zipCode: string): Promise<number>;
}

const defaultProdSeam: InvoiceSeam = {
  now: () => new Date(),
  fetchAccount: (id) => GlobalDbSingleton.fetchAccount(id),
  lookupTaxRate: (zip) => LegacyTaxSoapClient.lookup(zip),
};

export class LegacyInvoiceEngine {
  constructor(private readonly seam: InvoiceSeam = defaultProdSeam) {}

  async calculateInvoice(accountId: string): Promise<Invoice> {
    const now = this.seam.now();
    const account = await this.seam.fetchAccount(accountId);
    const taxRate = await this.seam.lookupTaxRate(account.zipCode);
    return buildInvoice(account, taxRate, now);
  }
}
```

When adding *new* behavior to a tangled function whose control flow you do not yet trust, prefer **Sprout Method / Sprout Class** (write the new logic in a cleanly tested standalone unit and invoke it via a single surgical hook inside the legacy function) or **Wrap Method** (rename the old method, expose a wrapper with the original signature, and execute new pre/post logic outside the fragile core).

---

## 2. Characterization Tests & Golden-Master Approval Testing

Traditional unit tests verify *intent* ("what the code should do"). On a legacy rescue, intent is unknowable from code inspection alone. Instead, you write **Characterization Tests (特征测试)** and **Golden-Master Approval Tests (黄金样本审批测试)** to document and lock down *actual* behavior—bugs, quirks, and edge cases included.

### Why Bugs Must Be Frozen as Features First

Consider a legacy billing engine that rounds half-cent discounts *down* for `USD` accounts created before 2019, truncates UTF-8 descriptions at 64 bytes rather than 64 code points, and returns HTTP `200 OK` with `{"error_code": "INSUFFICIENT_FUNDS"}` instead of `422`. If you "clean up" those quirks during a migration:

- Downstream accounting reconciliation jobs expecting penny-exact parity fail on Day 1.
- Mobile clients compiled two years ago that parse `200 OK` JSON bodies crash when given `422`.
- You can no longer distinguish **accidental regressions introduced by your refactor** from **intentional behavior fixes**.

**Rule of Surgical Separation**: First achieve **100% bug-for-bug parity** behind a characterization safety net. Only *after* the new architecture owns 100% of traffic should you file explicit, versioned product changes to retire legacy quirks.

### Constructing a High-Coverage Golden-Master Corpus

A Golden-Master test feeds a high-entropy matrix of inputs—combining **scrubbed production traffic replays** with **combinatorial boundary vectors**—into the untouched legacy code and persists the canonicalized outputs (`.approved.json`) in version control.

1. **Production Input Sampling**: Capture 5,000–50,000 representative requests across all active tenant tiers, currencies, locales, and time windows (month-end billing, leap-day February 29, DST spring-forward/fall-back, zero-value and negative adjustments).
2. **Combinatorial Pairwise Expansion**: Generate Cartesian/pairwise combinations of edge flags (`is_enterprise x currency x tax_exempt x promo_code x partial_refund`) to trigger deeply nested legacy `if/else` branches that rarely fire on an average Tuesday.
3. **Deterministic Canonicalization & Scrubbing**: Normalize volatile fields (timestamps, UUIDs, map iteration order, transient request IDs) before hashing or diffing so snapshots never flake.

```typescript
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface ScrubRule {
  readonly pathPattern: RegExp;
  readonly replacement: string;
}

const DEFAULT_SCRUB_RULES: readonly ScrubRule[] = [
  { pathPattern: /\.(createdAt|updatedAt|processedAt|timestamp)$/, replacement: '<ISO_TIMESTAMP>' },
  { pathPattern: /\.(traceId|requestId|correlationId)$/, replacement: '<TRACE_ID>' },
  { pathPattern: /\.idempotencyKey$/, replacement: '<UUID>' },
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Recursively sorts object keys, normalizes IEEE-754 negative zero (-0 -> 0),
 * and scrubs volatile fields so Golden-Master snapshots are byte-deterministic.
 */
export function canonicalizeForApproval(
  value: unknown,
  currentPath = '$',
  rules: readonly ScrubRule[] = DEFAULT_SCRUB_RULES
): unknown {
  for (const rule of rules) {
    if (rule.pathPattern.test(currentPath)) {
      return rule.replacement;
    }
  }
  if (typeof value === 'number') {
    if (Object.is(value, -0)) return 0;
    return Number.isFinite(value) && !Number.isInteger(value) ? Number(value.toFixed(6)) : value;
  }
  if (typeof value === 'string' && UUID_REGEX.test(value)) {
    return '<UUID_SCRUBBED>';
  }
  if (Array.isArray(value)) {
    return value.map((item, idx) => canonicalizeForApproval(item, `${currentPath}[${idx}]`, rules));
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = canonicalizeForApproval(
        (value as Record<string, unknown>)[key],
        `${currentPath}.${key}`,
        rules
      );
    }
    return sorted;
  }
  return value;
}

export function verifyGoldenMaster(caseName: string, actualPayload: unknown, snapshotDir: string): void {
  const canonical = JSON.stringify(canonicalizeForApproval(actualPayload), null, 2) + '\n';
  const approvedPath = path.join(snapshotDir, `${caseName}.approved.json`);
  const receivedPath = path.join(snapshotDir, `${caseName}.received.json`);

  if (!fs.existsSync(approvedPath)) {
    fs.writeFileSync(receivedPath, canonical, 'utf8');
    throw new Error(`Missing approved master. Inspect and promote: mv ${receivedPath} ${approvedPath}`);
  }

  const approved = fs.readFileSync(approvedPath, 'utf8');
  const hashA = crypto.createHash('sha256').update(approved).digest('hex');
  const hashB = crypto.createHash('sha256').update(canonical).digest('hex');

  if (hashA !== hashB) {
    fs.writeFileSync(receivedPath, canonical, 'utf8');
    throw new Error(
      `Golden-Master drift detected for "${caseName}". Diff: diff -u ${approvedPath} ${receivedPath}`
    );
  }
  if (fs.existsSync(receivedPath)) fs.unlinkSync(receivedPath);
}
```

> [!WARNING]
> **Side-Effect & PII Containment**: Never replay raw production payloads into a characterization runner without two hard barriers: (1) **deterministic PII tokenization** (replace real emails, SSNs, PANs, and OAuth tokens with format-preserving synthetic tokens before writing fixtures to disk/Git), and (2) **egress isolation** (stub or blackhole every external payment gateway, email/SMS provider, and partner webhook so test replays can never charge a real card or spam customers).

---

## 3. Dark Launches & Shadow Traffic Verification

Offline Golden Masters validate known inputs, but production always harbors long-tail request shapes, malformed UTF-8 headers, concurrency races, and stale database rows that never appear in staging fixtures. **Dark Launches (暗发布)** and **Shadow Traffic Verification (影子流量验证)** prove behavioral and performance equivalence against **100% real production entropy** while exposing **0% of users** to candidate defects.

### Dark Launch vs. L7 Shadow Mirroring

- **In-Process Dark Launch (GitHub Scientist Pattern)**: Inside the running monolith (or BFF), execute the legacy path (`control`) and the new path (`candidate`) for the same logical request. Always return `control` to the caller; asynchronously score diffs, latency deltas, and exceptions. Ideal for **Branch by Abstraction** and fine-grained internal domain rewrites.
- **L7 Proxy Shadow Mirroring (Envoy / Nginx)**: Duplicate live HTTP/gRPC traffic at the ingress proxy, forwarding the primary request to `legacy_monolith` and asynchronously firing a copy to `candidate_service_shadow`, completely discarding the shadow response on the wire. Ideal for **Strangler Fig** service extractions, language rewrites (e.g., Ruby/Java $\to$ Go/Rust), and verifying real kernel/connection-pool/GC behavior under production load.

```mermaid
flowchart TB
    Client["Live Client Traffic"] --> Envoy["Envoy L7 Ingress Proxy"]
    Envoy -- "100% Primary Path (Synchronous)" --> Legacy["Legacy Monolith Cluster"]
    Legacy -- "Authoritative Response" --> Client
    Envoy -. "Mirror Policy (Async Fire-and-Forget<br/>Host: api.internal-shadow)" .-> ShadowGW["Shadow Collector / Comparator"]
    ShadowGW --> Candidate["Candidate Service Cluster<br/>(Dry-Run / Sandboxed Egress)"]
    Legacy -. "Async Tee (Sampled Control Response)" .-> ShadowGW
    ShadowGW --> Norm["Noise Normalizer<br/>(Timestamps / UUIDs / Float Epsilon)"]
    Norm --> Scorer["Deterministic Diff Scorer<br/>(P0 / P1 / P2 Severity Buckets)"]
    Scorer --> Metrics["Prometheus & Diff Warehouse<br/>(Zero-P0 Gate Verification)"]
```

### Envoy vs. Nginx Traffic Mirroring Internals

In production, **Envoy** is strongly preferred over **Nginx `ngx_http_mirror_module`** for high-throughput shadow verification:

- **Backpressure Isolation**: Envoy dispatches mirrored requests asynchronously using bounded cluster circuit breakers (`max_connections`, `max_pending_requests`, `max_requests`). If the shadow service hangs or crashes, Envoy immediately drops excess shadow requests (`upstream_rq_pending_overflow`) with **zero latency impact** on the primary user response. In Nginx, mirroring large request bodies (`mirror_request_body on;`) forces full body buffering into memory or disk temp files before proxying, and misconfigured subrequest timeouts can hold worker connections open.
- **Dynamic Fraction Control**: Envoy supports live `runtime_fraction` updates (e.g., `0.1% -> 1% -> 10% -> 100%`) via xDS/runtime filesystem reload without restarting workers or dropping keep-alive connections.
- **Shadow Identification**: Envoy automatically appends `-shadow` to the `Host`/`:authority` header on mirrored traffic (unless `disable_shadow_host_suffix_append: true`), allowing downstream middleware and observability pipelines to unambiguously detect shadow invocations and disable external side effects.

### Production Envoy Shadow Mirroring Configuration (`envoy.yaml`)

```yaml
static_resources:
  listeners:
    - name: ingress_http
      address:
        socket_address: { address: 0.0.0.0, port_value: 8080 }
      filter_chains:
        - filters:
            - name: envoy.filters.network.http_connection_manager
              typed_config:
                "@type": type.googleapis.com/envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager
                stat_prefix: legacy_rescue_ingress
                route_config:
                  name: pricing_strangler_routes
                  virtual_hosts:
                    - name: pricing_api
                      domains: ["*"]
                      routes:
                        # Mirror ONLY idempotent read endpoints first (GET/HEAD)
                        - match:
                            prefix: "/v1/pricing/quote"
                            headers:
                              - name: ":method"
                                string_match: { exact: "GET" }
                          route:
                            cluster: legacy_monolith
                            timeout: 2s
                            request_mirror_policies:
                              - cluster: candidate_pricing_shadow
                                runtime_fraction:
                                  # Ramp 10% (1000 / 10000) dynamically via runtime key without restart
                                  default_value: { numerator: 1000, denominator: TEN_THOUSAND }
                                  runtime_key: "shadow.pricing.mirror_fraction"
                                trace_sampled: false
                        # Write endpoints remain unmirrored until dry-run sandbox + outbox verification
                        - match: { prefix: "/" }
                          route:
                            cluster: legacy_monolith
                            timeout: 5s
                http_filters:
                  - name: envoy.filters.http.router
                    typed_config:
                      "@type": type.googleapis.com/envoy.extensions.filters.http.router.v3.Router

  clusters:
    - name: legacy_monolith
      type: STRICT_DNS
      connect_timeout: 500ms
      lb_policy: LEAST_REQUEST
      load_assignment:
        cluster_name: legacy_monolith
        endpoints:
          - lb_endpoints:
              - endpoint:
                  address:
                    socket_address: { address: legacy-monolith.prod.svc.cluster.local, port_value: 8000 }

    - name: candidate_pricing_shadow
      type: STRICT_DNS
      connect_timeout: 250ms
      lb_policy: ROUND_ROBIN
      # Strict circuit breakers ensure a wedged shadow cluster NEVER leaks memory or stalls Envoy workers
      circuit_breakers:
        thresholds:
          - priority: DEFAULT
            max_connections: 128
            max_pending_requests: 64
            max_requests: 256
            max_retries: 0
      load_assignment:
        cluster_name: candidate_pricing_shadow
        endpoints:
          - lb_endpoints:
              - endpoint:
                  address:
                    socket_address: { address: candidate-pricing.prod.svc.cluster.local, port_value: 8000 }
```

> [!IMPORTANT]
> **Shadowing Write Endpoints Safely**: Never point mirrored `POST`/`PUT`/`DELETE` traffic at a candidate service connected to production databases, payment processors, or Kafka topics. Write-path shadowing requires three explicit defenses: (1) a dedicated shadow database or transaction-rolled-back dry-run executor (`BEGIN; ...; ROLLBACK;` with captured row deltas), (2) an egress network policy (`NetworkPolicy` / Envoy egress proxy) returning synthetic `200 OK` stubs for all third-party webhooks/emails/charges, and (3) a middleware guard that rejects any request carrying the `-shadow` authority suffix unless `SHADOW_SANDBOX_MODE=true` is explicitly enabled in the container environment.

### Scientist-Style Asynchronous Comparator with Noise Normalization & Deterministic Diff Scoring

Raw byte-for-byte comparison of `control` and `candidate` responses produces a 99% false-positive rate due to microsecond timestamp differences, fresh UUIDs, unsorted set arrays, and minor floating-point formatting (`10.5` vs `10.50`). A production comparator separates **execution isolation**, **domain noise normalization**, and **severity-weighted diff scoring**.

<doc-tabs>
<doc-tab title="Go Scientist Comparator (Production)">

```go
package shadow

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"reflect"
	"regexp"
	"sort"
	"time"
)

type DiffSeverity string

const (
	SeverityNone  DiffSeverity = "NONE"
	SeverityNoise DiffSeverity = "NOISE" // Expected volatile fields (timestamps, trace IDs)
	SeverityP2    DiffSeverity = "P2"    // Formatting, ordering, sub-epsilon float jitter
	SeverityP1    DiffSeverity = "P1"    // Missing optional fields, non-critical metadata drift
	SeverityP0    DiffSeverity = "P0"    // Status mismatch, monetary/authz divergence, candidate panic
)

type DiffField struct {
	Path      string       `json:"path"`
	Control   any          `json:"control"`
	Candidate any          `json:"candidate"`
	Severity  DiffSeverity `json:"severity"`
}

type Observation[T any] struct {
	Value    T
	Duration time.Duration
	Err      error
	Panicked bool
}

type DiffReport struct {
	Experiment   string        `json:"experiment"`
	ControlDur   time.Duration `json:"control_duration_ns"`
	CandidateDur time.Duration `json:"candidate_duration_ns"`
	MaxSeverity  DiffSeverity  `json:"max_severity"`
	DiffScore    float64       `json:"diff_score"` // 0.0 = exact normalized parity
	Mismatches   []DiffField   `json:"mismatches,omitempty"`
}

type ExperimentConfig struct {
	Name             string
	CandidateTimeout time.Duration
	FloatEpsilon     float64
	IgnorePaths      map[string]bool
	CriticalPaths    map[string]bool // e.g. "$.total_minor_units", "$.currency", "$.authorized"
	UnorderedArrays  map[string]bool // e.g. "$.eligible_discounts"
	Publish          func(report DiffReport)
}

var (
	reISO8601 = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$`)
	reUUID    = regexp.MustCompile(`(?i)^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`)
)

// Run executes control synchronously on the request critical path and runs candidate
// asynchronously in a bounded, panic-recovered goroutine. Caller latency is NEVER impacted.
func Run[T any](
	ctx context.Context,
	cfg ExperimentConfig,
	controlFn func(context.Context) (T, error),
	candidateFn func(context.Context) (T, error),
) (T, error) {
	cStart := time.Now()
	ctrlVal, ctrlErr := controlFn(ctx)
	ctrlObs := Observation[T]{Value: ctrlVal, Duration: time.Since(cStart), Err: ctrlErr}

	// Detach from caller cancellation so completing the HTTP response does not abort shadow scoring.
	shadowCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), cfg.CandidateTimeout)

	go func() {
		defer cancel()
		candObs := executeSafely(shadowCtx, candidateFn)
		report := compareObservations(cfg, ctrlObs, candObs)
		if cfg.Publish != nil {
			cfg.Publish(report)
		}
	}()

	return ctrlVal, ctrlErr
}

func executeSafely[T any](ctx context.Context, fn func(context.Context) (T, error)) (obs Observation[T]) {
	start := time.Now()
	defer func() {
		obs.Duration = time.Since(start)
		if r := recover(); r != nil {
			obs.Panicked = true
			obs.Err = fmt.Errorf("candidate panic: %v", r)
		}
	}()
	obs.Value, obs.Err = fn(ctx)
	return obs
}

func compareObservations[T any](cfg ExperimentConfig, ctrl, cand Observation[T]) DiffReport {
	report := DiffReport{
		Experiment:   cfg.Name,
		ControlDur:   ctrl.Duration,
		CandidateDur: cand.Duration,
		MaxSeverity:  SeverityNone,
	}

	if cand.Panicked || (ctrl.Err == nil) != (cand.Err == nil) {
		report.MaxSeverity = SeverityP0
		report.DiffScore = 100.0
		report.Mismatches = append(report.Mismatches, DiffField{
			Path:      "$.error",
			Control:   fmt.Sprint(ctrl.Err),
			Candidate: fmt.Sprint(cand.Err),
			Severity:  SeverityP0,
		})
		return report
	}

	ctrlNorm := normalizeValue(toGenericJSON(ctrl.Value), "$", cfg)
	candNorm := normalizeValue(toGenericJSON(cand.Value), "$", cfg)

	var mismatches []DiffField
	diffRecursive("$", ctrlNorm, candNorm, cfg, &mismatches)
	report.Mismatches = mismatches

	severityWeight := map[DiffSeverity]float64{
		SeverityNone: 0, SeverityNoise: 0, SeverityP2: 1, SeverityP1: 10, SeverityP0: 100,
	}
	for _, m := range mismatches {
		report.DiffScore += severityWeight[m.Severity]
		if severityWeight[m.Severity] > severityWeight[report.MaxSeverity] {
			report.MaxSeverity = m.Severity
		}
	}
	return report
}

func toGenericJSON(v any) any {
	raw, _ := json.Marshal(v)
	var out any
	_ = json.Unmarshal(raw, &out)
	return out
}

func normalizeValue(v any, path string, cfg ExperimentConfig) any {
	if cfg.IgnorePaths[path] {
		return "<IGNORED>"
	}
	switch x := v.(type) {
	case string:
		if reISO8601.MatchString(x) {
			return "<TIMESTAMP>"
		}
		if reUUID.MatchString(x) {
			return "<UUID>"
		}
		return x
	case map[string]any:
		out := make(map[string]any, len(x))
		for k, val := range x {
			out[k] = normalizeValue(val, path+"."+k, cfg)
		}
		return out
	case []any:
		out := make([]any, len(x))
		for i, item := range x {
			out[i] = normalizeValue(item, path+"[]", cfg)
		}
		if cfg.UnorderedArrays[path] {
			sort.Slice(out, func(i, j int) bool {
				bi, _ := json.Marshal(out[i])
				bj, _ := json.Marshal(out[j])
				return string(bi) < string(bj)
			})
		}
		return out
	default:
		return v
	}
}

func diffRecursive(path string, a, b any, cfg ExperimentConfig, out *[]DiffField) {
	if fa, okA := a.(float64); okA {
		if fb, okB := b.(float64); okB {
			if math.Abs(fa-fb) <= cfg.FloatEpsilon {
				return
			}
		}
	}
	if reflect.DeepEqual(a, b) {
		return
	}
	mapA, okA := a.(map[string]any)
	mapB, okB := b.(map[string]any)
	if okA && okB {
		keys := map[string]struct{}{}
		for k := range mapA {
			keys[k] = struct{}{}
		}
		for k := range mapB {
			keys[k] = struct{}{}
		}
		for k := range keys {
			diffRecursive(path+"."+k, mapA[k], mapB[k], cfg, out)
		}
		return
	}
	sliceA, okSA := a.([]any)
	sliceB, okSB := b.([]any)
	if okSA && okSB && len(sliceA) == len(sliceB) {
		for i := range sliceA {
			diffRecursive(fmt.Sprintf("%s[%d]", path, i), sliceA[i], sliceB[i], cfg, out)
		}
		return
	}
	sev := SeverityP1
	if cfg.CriticalPaths[path] {
		sev = SeverityP0
	}
	*out = append(*out, DiffField{Path: path, Control: a, Candidate: b, Severity: sev})
}
```

</doc-tab>
<doc-tab title="TypeScript Async Diff Scorer">

```typescript
export interface ShadowPolicy {
  readonly experiment: string;
  readonly timeoutMs: number;
  readonly floatEpsilon: number;
  readonly ignorePaths: ReadonlySet<string>;
  readonly criticalPaths: ReadonlySet<string>;
  readonly onReport: (report: ShadowDiffReport) => void;
}

export interface ShadowDiffReport {
  readonly experiment: string;
  readonly controlMs: number;
  readonly candidateMs: number;
  readonly status: 'MATCH' | 'P2_DRIFT' | 'P1_DRIFT' | 'P0_CRITICAL';
  readonly score: number;
  readonly diffs: Array<{ path: string; control: unknown; candidate: unknown }>;
}

export async function runScientist<T>(
  policy: ShadowPolicy,
  controlFn: () => Promise<T>,
  candidateFn: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const t0 = performance.now();
  const controlVal = await controlFn();
  const controlMs = performance.now() - t0;

  // Fire-and-forget shadow evaluation bounded by AbortSignal.timeout
  void (async () => {
    const t1 = performance.now();
    const signal = AbortSignal.timeout(policy.timeoutMs);
    try {
      const candidateVal = await candidateFn(signal);
      const candidateMs = performance.now() - t1;
      const diffs = collectNormalizedDiffs('$', controlVal, candidateVal, policy);
      const hasP0 = diffs.some((d) => policy.criticalPaths.has(d.path));
      policy.onReport({
        experiment: policy.experiment,
        controlMs,
        candidateMs,
        status: diffs.length === 0 ? 'MATCH' : hasP0 ? 'P0_CRITICAL' : 'P1_DRIFT',
        score: diffs.reduce((acc, d) => acc + (policy.criticalPaths.has(d.path) ? 100 : 10), 0),
        diffs,
      });
    } catch (err) {
      policy.onReport({
        experiment: policy.experiment,
        controlMs,
        candidateMs: performance.now() - t1,
        status: 'P0_CRITICAL',
        score: 100,
        diffs: [{ path: '$.exception', control: null, candidate: String(err) }],
      });
    }
  })();

  return controlVal;
}

function collectNormalizedDiffs(
  path: string,
  a: unknown,
  b: unknown,
  policy: ShadowPolicy
): Array<{ path: string; control: unknown; candidate: unknown }> {
  if (policy.ignorePaths.has(path)) return [];
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= policy.floatEpsilon ? [] : [{ path, control: a, candidate: b }];
  }
  if (Object.is(a, b)) return [];
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    const out: Array<{ path: string; control: unknown; candidate: unknown }> = [];
    for (let i = 0; i < a.length; i++) {
      out.push(...collectNormalizedDiffs(`${path}[${i}]`, a[i], b[i], policy));
    }
    return out;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    const out: Array<{ path: string; control: unknown; candidate: unknown }> = [];
    for (const k of keys) {
      out.push(
        ...collectNormalizedDiffs(
          `${path}.${k}`,
          (a as Record<string, unknown>)[k],
          (b as Record<string, unknown>)[k],
          policy
        )
      );
    }
    return out;
  }
  return [{ path, control: a, candidate: b }];
}
```

</doc-tab>
</doc-tabs>

### Quantitative Exit Gate: How Many Shadow Requests Prove Parity?

"We ran shadow traffic for an hour and it looked clean" is not an engineering standard. Treat shadow verification as a binomial hypothesis test. If you observe **zero** `P0` mismatches across $N$ independent production requests, the upper bound on the true residual defect rate $\epsilon$ at confidence level $1 - \alpha$ is governed by:

$$
(1 - \epsilon)^N \le \alpha \implies N \ge \frac{-\ln(\alpha)}{\epsilon}
$$

- To assert with **$99.9\%$ confidence** ($\alpha = 10^{-3}$) that the true `P0` defect rate is below **1 in 1,000,000** ($\epsilon = 10^{-6}$), you must observe:
  $$N \ge \frac{-\ln(0.001)}{10^{-6}} \approx 6.91 \times 10^6 \text{ clean shadowed requests}$$
- **Calendar Coverage Constraint**: Volume alone is insufficient if all $7\text{M}$ requests occurred during a single Tuesday afternoon. Require **both** $N \ge N_{\text{min}}$ **and** continuous zero-`P0` coverage across at least one full business cycle (weekday peak, weekend batch jobs, UTC midnight rollover, and billing/settlement trigger).

---

## 4. Billion-Row Zero-Downtime Schema & Service Migrations

Splitting a multi-terabyte monolith table—for example, migrating a 1.2-billion-row `orders` table ($900\text{ GB}$ including B-tree indexes) to a new schema or extracted microservice—fails catastrophically under naive DDL or application-level dual-writes.

### Why Naive DDL Takes Down Billion-Row Databases

1. **PostgreSQL Lock Queue Amplification**: Even a sub-millisecond metadata `ALTER TABLE` requires an `AccessExclusiveLock`. If a 30-second reporting query currently holds an `AccessShareLock` on `orders`, your `ALTER TABLE` blocks in the lock queue—and **every incoming OLTP `SELECT`, `INSERT`, and `UPDATE` queues behind your waiting `ALTER TABLE`**. Within 5 seconds, connection pools saturate and the entire platform goes dark.
2. **MySQL Metadata Lock (MDL) & Unthrottled Replication Lag**: Running `ALTER TABLE ... ALGORITHM=COPY` locks writes for hours. Even `ALGORITHM=INPLACE` generates massive binlog events that apply **serially** on single-threaded or row-conflicting replicas, spiking `Seconds_Behind_Master` from `0s` to `1,800s` and starving read-replica traffic.
3. **MVCC Write Amplification & Bloat**: Executing a single `UPDATE orders SET amount_minor = amount_dollars * 100;` across $10^9$ rows in PostgreSQL doubles table size on disk, saturates WAL bandwidth, blocks `autovacuum` from reclaiming dead tuples, and risks catastrophic transaction-ID wraparound (`autovacuum_freeze_max_age`).

### Online Schema Migration Tooling Comparison

| Tool / Mechanism | Engine | Core Mechanism | Lock Profile | Replication Lag Protection | Key Operational Pitfall |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`gh-ost`** | MySQL / MariaDB | **Triggerless**: creates `_table_gho`, copies chunks, tails row-based binlog asynchronously, swaps via atomic `RENAME TABLE` | Brief atomic metadata swap with cutover lock sentry | Built-in live throttling via `--max-lag-millis`, `--max-load`, `--critical-load`, & UNIX socket pause | Requires `binlog_format=ROW` and `binlog_row_image=FULL`; cannot migrate tables with incoming foreign keys |
| **`pt-online-schema-change`** | MySQL / MariaDB | **Trigger-based**: attaches synchronous `AFTER INSERT/UPDATE/DELETE` triggers writing to `_table_new` | Brief final `RENAME TABLE` swap | `--max-lag` & `--max-load` pause chunk copy (but **triggers still fire on every live write!**) | Trigger overhead & lock contention on hot rows; incompatible with tables that already define triggers |
| **`pg_repack`** | PostgreSQL | Creates log table + trigger, copies table into clean replacement heap, replays log deltas, swaps catalog entries | Brief `AccessExclusiveLock` only at setup & final catalog swap | Manual/external throttle (`--wait-timeout`, `--no-kill-backend` avoids killing queries) | Requires ~2× free disk space and a `PRIMARY KEY` or `NOT NULL UNIQUE` index; spikes WAL generation |
| **Native Additive DDL + `CONCURRENTLY`** | PostgreSQL 11+ | `ADD COLUMN ... NULL` (metadata-only), `ADD CONSTRAINT ... NOT VALID`, `VALIDATE CONSTRAINT`, `CREATE INDEX CONCURRENTLY` | `AccessExclusiveLock` bounded by `SET lock_timeout = '1500ms'`; scans use `ShareUpdateExclusiveLock` | Controlled by batched keyset backfiller | `CREATE INDEX CONCURRENTLY` can leave `INVALID` index on deadlock/constraint error—must inspect `pg_index.indisvalid` |

```bash
# Example: Production gh-ost invocation for a 1B-row MySQL table with live lag throttling
gh-ost \
  --host="replica-01.prod.internal" \
  --assume-master-host="primary-01.prod.internal" \
  --database="commerce" \
  --table="orders" \
  --alter="ADD COLUMN amount_minor BIGINT NULL, ADD INDEX idx_orders_acct_created (account_id, created_at)" \
  --chunk-size=2000 \
  --max-lag-millis=500 \
  --throttle-control-replicas="replica-02.prod.internal:3306,replica-03.prod.internal:3306" \
  --max-load="Threads_running=30" \
  --critical-load="Threads_running=120" \
  --critical-load-interval-millis=2000 \
  --cut-over=atomic \
  --default-retries=120 \
  --serve-socket-file="/tmp/gh-ost.commerce.orders.sock" \
  --postpone-cut-over-flag-file="/tmp/gh-ost.postpone.flag" \
  --execute
```

### The 4-Step Expand-Contract Pattern & SQL Migration State Machine

Whether refactoring columns inside one database or extracting a full microservice database, govern the lifecycle through an explicit, monotonic **SQL Migration State Machine** rather than ad-hoc Confluence checklists.

<doc-steps>
<doc-step title="Step 1: EXPAND — Non-Blocking Additive Schema & Outbox Setup">

Deploy purely additive DDL (`NULL` columns, new target tables, outbox table, `CONCURRENTLY` indexes, `NOT VALID` check constraints) using strict `lock_timeout` retry loops. Legacy $v_1$ binaries remain 100% oblivious and unaffected.

</doc-step>
<doc-step title="Step 2: DUAL-WRITE & BACKFILL — Transactional Outbox + Fenced Keyset Worker">

Do **not** perform naive application-level dual-writes across two separate databases (a crash between DB-A commit and DB-B write causes permanent silent divergence, and concurrent threads can land writes in inverted order on DB-B). Instead, commit the business mutation and an **outbox event** atomically inside DB-A's local transaction; a CDC connector (Debezium via `pgoutput` logical replication or MySQL row-based binlog) streams ordered mutations to DB-B. Simultaneously, run an **idempotent, keyset-paginated backfiller** fenced by monotonic version/timestamp predicates so historical rows never overwrite newer live CDC writes.

</doc-step>
<doc-step title="Step 3: VERIFY & CUTOVER — Continuous Drift Reconciliation + Progressive Ramp">

Run continuous bucketed checksum audits comparing DB-A and DB-B until drift is identically zero. Ramp reads via dark launch $\to$ shadow diff $\to$ canary cutover. Once writes shift to the new service ($S_{\text{new}}$), activate **Reverse-Sync** back to $S_{\text{legacy}}$ for the entire rollback soak window.

</doc-step>
<doc-step title="Step 4: CONTRACT — Freeze Legacy, Scream Test & Reclaim Storage">

After the rollback horizon closes with zero incidents, disable reverse-sync, run a **7-day read-only Scream Test** on legacy tables/columns (catching forgotten BI queries and cron jobs before data is destroyed), deploy binaries with explicit column lists (never `SELECT *`), and drop legacy columns, triggers, and outbox infrastructure.

</doc-step>
</doc-steps>

### Concrete SQL Migration State Machine, Outbox & Fenced Backfill

```sql
-- =============================================================================
-- 1. Monotonic Migration State Machine (prevents out-of-order phase execution)
-- =============================================================================
CREATE TABLE IF NOT EXISTS schema_migration_fsm (
    migration_id    TEXT PRIMARY KEY,
    phase           TEXT NOT NULL CHECK (phase IN (
                        'EXPAND', 'DUAL_WRITE_BACKFILL', 'SHADOW_VERIFY',
                        'CANARY_CUTOVER', 'REVERSE_SYNC_SOAK', 'CONTRACT_DONE'
                    )),
    cursor_pk       BIGINT NOT NULL DEFAULT 0,
    rows_backfilled BIGINT NOT NULL DEFAULT 0,
    drift_count     BIGINT NOT NULL DEFAULT 0,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- 2. Phase 1 EXPAND: Bounded-lock DDL + Transactional Outbox (PostgreSQL)
-- =============================================================================
SET lock_timeout = '1500ms';
SET statement_timeout = '10s';

ALTER TABLE orders ADD COLUMN IF NOT EXISTS amount_minor BIGINT NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS row_version BIGINT NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS outbox_events (
    event_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    aggregate_type TEXT NOT NULL,
    aggregate_id   BIGINT NOT NULL,
    row_version    BIGINT NOT NULL,
    sync_origin    TEXT NOT NULL CHECK (sync_origin IN ('legacy_monolith', 'new_order_svc')),
    payload        JSONB NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Partial index keeps backfill scans tiny; Debezium tails WAL directly via pgoutput.
-- CRITICAL: Reset statement_timeout = 0 before CONCURRENTLY on a 1B-row table so the
-- 10s DDL timeout above does not kill the build and leave an INVALID index behind!
SET statement_timeout = '0';
SET maintenance_work_mem = '512MB';
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_backfill_null
    ON orders (id) WHERE amount_minor IS NULL;
RESET statement_timeout;
RESET maintenance_work_mem;

-- =============================================================================
-- 3. Phase 2 Fenced Idempotent Backfill Batch (Keyset Pagination — NEVER OFFSET)
-- =============================================================================
-- Executed in a loop by the throttled worker; updates ONLY rows untouched by live writes.
WITH batch AS (
    SELECT id, amount_dollars, row_version
    FROM orders
    WHERE id > $1               -- $1 = last committed cursor_pk
      AND amount_minor IS NULL  -- Fence: skips rows already populated by live dual-write
    ORDER BY id ASC
    LIMIT $2                    -- $2 = adaptive batch size (e.g., 500..5000)
    FOR UPDATE SKIP LOCKED      -- Never block live OLTP transactions holding row locks!
)
UPDATE orders o
SET amount_minor = ROUND(b.amount_dollars * 100)::BIGINT
FROM batch b
WHERE o.id = b.id
  AND o.row_version = b.row_version -- Optimistic fence against concurrent update
  AND o.amount_minor IS NULL
RETURNING o.id;

-- =============================================================================
-- 4. Cross-Service Fenced Upsert (Target DB-B applying CDC or Backfill rows)
-- =============================================================================
INSERT INTO target_orders (id, account_id, amount_minor, source_version, updated_at)
VALUES ($1, $2, $3, $4, $5)
ON CONFLICT (id) DO UPDATE
SET account_id     = EXCLUDED.account_id,
    amount_minor   = EXCLUDED.amount_minor,
    source_version = EXCLUDED.source_version,
    updated_at     = EXCLUDED.updated_at
WHERE target_orders.source_version < EXCLUDED.source_version; -- Monotonic LWW fence!
```

### Adaptive Backfill Throttling & Continuous Drift-Audit Reconciliation

Backfilling $10^9$ rows at reckless speed destroys primary IOPS and saturates replication slots. Treat the backfiller as a closed-loop feedback controller monitoring live database health:

$$
T_{\text{backfill}} = \frac{N_{\text{rows}}}{B / (t_{\text{batch}} + \Delta t_{\text{sleep}})}, \qquad
\Delta t_{\text{sleep}} = \begin{cases}
\Delta t_{\min} & \text{if } L_{\text{WAL}} < 32\text{ MiB} \;\land\; \text{CPU} < 55\% \\
\Delta t \times 2 & \text{if } 32\text{ MiB} \le L_{\text{WAL}} < 128\text{ MiB} \\
\text{PAUSE} & \text{if } L_{\text{WAL}} \ge 128\text{ MiB} \;\lor\; \text{CPU} \ge 75\%
\end{cases}
$$

Query PostgreSQL replica WAL lag before every chunk:

```sql
-- Adaptive throttle probe: returns worst-case replay lag in bytes across all streaming replicas
SELECT
    COALESCE(MAX(pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)), 0) AS max_replay_lag_bytes,
    COALESCE(MAX(EXTRACT(EPOCH FROM replay_lag)), 0) AS max_replay_lag_sec
FROM pg_stat_replication
WHERE state = 'streaming';
```

To verify that all $10^9$ migrated rows match without pulling terabytes over the network, run a **Continuous Drift-Audit Reconciler (持续漂移校验器)** using range-bucketed 64-bit XOR hashes (a shallow Merkle tree over primary-key intervals):

```sql
-- Compute a deterministic 64-bit order-independent fingerprint per 100,000-ID bucket (PG 14+ for BIT_XOR(bigint)).
-- Wrap nullable columns with COALESCE so NULL values do not turn the concatenation NULL and hide rows from BIT_XOR!
-- Run against read replicas of DB-A and DB-B; drill down ONLY into buckets whose XOR differs!
SELECT
    (id / 100000) AS bucket_id,
    COUNT(*) AS row_count,
    BIT_XOR(
        hashtextextended(
            id::text || '|' || account_id::text || '|' ||
            COALESCE(amount_minor::text, '<NULL>') || '|' ||
            COALESCE(status, '<NULL>'),
            0
        )
    ) AS bucket_checksum
FROM orders
WHERE id >= $1 AND id < $2
  AND updated_at < now() - INTERVAL '30 seconds' -- Exclude in-flight CDC lag window
GROUP BY 1
ORDER BY 1;
```

Whenever a bucket's `row_count` or `bucket_checksum` diverges between $S_{\text{legacy}}$ and $S_{\text{new}}$, the reconciler bisects that 100,000-row range down to the exact primary keys, emits a structured `migration_drift_rows_total` metric (alerting on any systematic root cause such as a missing trigger or timezone cast bug), and re-enqueues the divergent IDs through the fenced upsert pipeline. **Never mask systematic drift by blindly auto-repairing without alerting**—auto-repair hides bugs until cutover day.

---

## 5. Progressive Cutover & Instant Rollback Invariants

The most dangerous moment in any legacy rescue is **not** 0% traffic or 100% traffic—it is **10% to 50% write cutover**. If 50% of customer mutations commit to the new service ($S_{\text{new}}$) and a subtle memory leak or downstream partner incompatibility forces an emergency rollback to the legacy monolith ($S_{\text{legacy}}$), **any write that did not propagate back to $S_{\text{legacy}}$ is permanently orphaned or lost**.

### Reverse-Sync & Loop-Breaking Architecture

To uphold $\Delta_{\text{write\_loss}}(v_{\text{new}} \to v_{\text{old}}) = 0$ across every canary step, establish **asynchronous Reverse-Sync (反向同步)** from $S_{\text{new}} \to S_{\text{legacy}}$ *before* shifting even 1% of write authority:

1. **Authoritative Ownership Partitioning**: Partition write traffic deterministically by **tenant ID** or **account ID** (`hash(account_id) % 100 < canary_pct`), **never randomly per HTTP request**. Per-request randomization breaks read-your-own-writes whenever replication lag exceeds request inter-arrival time.
2. **Bidirectional Ping-Pong Loop Prevention**: If Forward CDC streams $S_{\text{legacy}} \to S_{\text{new}}$ and Reverse CDC streams $S_{\text{new}} \to S_{\text{legacy}}$, an unguarded write bounces infinitely between both databases. Stamp every outbox event or CDC transaction with an immutable **`sync_origin`** marker (or PostgreSQL `pg_replication_origin` / dedicated `sync_service` DB role):
   - Forward CDC ignores any transaction/event where `sync_origin = 'new_order_svc'`.
   - Reverse CDC ignores any transaction/event where `sync_origin = 'legacy_monolith'`.
3. **Sub-Second Kill Switch**: Store the canary cohort table and global `write_authority_mode` in a low-latency dynamic config store (etcd, Consul, LaunchDarkly, or Envoy xDS) cached in memory with $< 500\text{ ms}$ propagation. Flipping `canary_pct = 0` immediately routes all writes back to $S_{\text{legacy}}$, which already holds every recent mutation via Reverse-Sync.

```mermaid
flowchart LR
    Edge["Sticky Tenant Router<br/>hash(tenant_id) % 100"]
    Edge -- "(100 - p)% Tenants" --> OldSvc["Legacy Monolith (v_old)"]
    Edge -- "p% Canary Tenants" --> NewSvc["New Service (v_new)"]

    OldSvc --> OldDB[("Legacy DB (S_legacy)")]
    NewSvc --> NewDB[("New DB (S_new)")]

    OldDB -- "Forward Outbox/CDC<br/>Filter: origin != 'new_svc'" --> NewDB
    NewDB -- "Reverse Outbox/CDC<br/>Filter: origin != 'legacy'" --> OldDB

    Kill["Instant Kill-Switch<br/>Set p = 0% (sub-second)"] -. "Zero-Loss Fallback" .-> Edge
```

### Progressive Canary Ramp Runbook ($1\% \to 10\% \to 50\% \to 100\%$)

<doc-steps>
<doc-step title="Stage 0 (0%): Dark Launch, Shadow Proof & Reverse-Sync Dry Run">

Confirm $N \ge -\ln(\alpha)/\epsilon$ shadowed requests with **zero `P0` diffs**, drift audit at **0 unexplainable rows** for 72 consecutive hours, and end-to-end Reverse-Sync verified using synthetic canary test accounts (verify no ping-pong loop in `outbox_events` and `< 250 ms` p99 reverse replication lag).

</doc-step>
<doc-step title="Stage 1 (1%): Internal Dogfood & Synthetic Tenant Cohort">

Route internal staff accounts and low-risk synthetic tenants to $S_{\text{new}}$. Practice one **live rollback drill** ($1\% \to 0\% \to 1\%$) during business hours while actively mutating test orders—proving empirically that rollback preserves 100% of writes and triggers zero alert storms.

</doc-step>
<doc-step title="Stage 2 (10%): Representative Production Slice (24–72h Soak)">

Expand hash bucket to 10% of production tenants. Observe full diurnal traffic curves, garbage collection pauses, connection-pool saturation, cache hit ratios, and third-party API rate limits. Hold for at least one midnight UTC batch/settlement cycle.

</doc-step>
<doc-step title="Stage 3 (50%): Peak-Load Stress & Saturation Validation">

Ramp to 50% during controlled peak hours (never Friday afternoon). Compare side-by-side Golden Signals between the 50% legacy cohort and 50% candidate cohort (`p50/p95/p99` latency, `5xx` rate, DB CPU, IOPS, lock waits). Verify Reverse-Sync throughput scales linearly without queuing under peak write burst.

</doc-step>
<doc-step title="Stage 4 (100% + Rollback Soak): Full Cutover with Hot Reverse-Sync">

Route 100% of traffic to $S_{\text{new}}$, but **keep Reverse-Sync active for the full business rollback horizon** (typically 7–14 days, spanning at least one monthly/weekly billing, invoicing, or partner reconciliation cycle). Any newly discovered edge case still rolls back cleanly in $< 5\text{ seconds}$.

</doc-step>
<doc-step title="Stage 5 (Decommission): Freeze, Scream Test & Contract">

Disable Reverse-Sync. Revoke `INSERT`, `UPDATE`, and `DELETE` privileges from the legacy application role on the retired tables—or route legacy endpoints to return `410 Gone` behind a feature flag—for a **7-day Scream Test (尖叫测试)**. Monitor for unexpected failures from forgotten reporting scripts, partner integrations, or quarterly cron jobs. Only after 7 silent days should you archive a cold Parquet/SQL snapshot to object storage and execute `DROP TABLE` / `DROP COLUMN`.

</doc-step>
</doc-steps>

### Automated Canary Abort Criteria (Hard Guardrails)

Never rely on manual dashboard eyeballing during a ramp. Wire automated canary rollback triggers directly to your telemetry pipeline:

| Signal Category | Exact Metric / Probe | Hard Abort Threshold | Automated Action |
| :--- | :--- | :--- | :--- |
| **Correctness / Error Rate** | `sum(rate(http_requests_total{service="new",code=~"5.."}[2m])) / sum(rate(http_requests_total{service="new"}[2m]))` | $> 0.1\%$ absolute OR $> 2\times$ legacy baseline for 2 consecutive minutes | Immediate kill-switch flip (`canary_pct = 0`) + page on-call |
| **Tail Latency Regression** | `histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket{service="new"}[5m])))` | $> 1.5\times$ legacy `p99` OR exceeds SLO budget for 5 minutes | Halt ramp; auto-rollback if $> 2.0\times$ legacy `p99` |
| **Reverse-Sync Lag** | `max(reverse_sync_lag_seconds{pipeline="new_to_legacy"})` | $> 5\text{ s}$ sustained for 3 minutes (threatens lossless rollback SLA) | Freeze canary progression; rollback if lag exceeds $30\text{ s}$ or DLQ $> 0$ |
| **Data Drift Audit** | `increase(migration_drift_rows_total{severity="P0"}[15m])` | $> 0$ unexplained `P0` financial/state divergences | Immediate rollback (`canary_pct = 0`) + freeze promotion |
| **Sync Loop Detection** | `sum(rate(outbox_events_total{sync_origin="new_order_svc"}[1m])) / clamp_min(sum(rate(http_requests_total{method!="GET"}[1m])), 1)` | Ratio $> 1.2\times$ expected write fan-out (signals replication ping-pong) | Circuit-break reverse-sync consumer + rollback canary |

---

## 6. Legacy Rescue Field Checklist

Before signing off on any surgical cutover of a revenue-critical legacy system, verify every gate below is backed by an artifact rather than verbal assurance:

- [ ] **Phase 0 Runtime Map Complete**: Verified via `pg_stat_statements`, `information_schema.triggers`, eBPF outbound socket trace, and 30-day L7 access-log Pareto heatmap—not legacy wikis.
- [ ] **Characterization Suite Green**: Golden-Master corpus covers top 99% of production payload shapes plus boundary edge cases, with PII scrubbed and all external side effects isolated behind seams.
- [ ] **Shadow Parity Statistically Proven**: Zero `P0` diffs across $N \ge -\ln(\alpha)/\epsilon$ mirrored production requests spanning a full business cycle; Envoy shadow cluster bounded by strict circuit breakers.
- [ ] **Schema Evolution Lock-Safe**: Every DDL guarded by `SET lock_timeout = '1500ms'`, `NOT VALID` constraints, `CONCURRENTLY` index builds, or `gh-ost` lag-throttled cutovers; `SELECT *` eliminated before Phase 4 contraction.
- [ ] **Backfill Idempotent & Throttled**: Keyset pagination (`WHERE id > $cursor`), optimistic version fencing (`source_version < EXCLUDED.source_version`), dynamic WAL/replica-lag pause, and bucketed XOR drift audit at zero unexplained mismatches.
- [ ] **Rollback Empirically Drilled**: Reverse-Sync loop-prevention verified (`sync_origin` filter), sticky tenant routing active, and a live $1\% \to 0\% \to 1\%$ rollback drill executed with verified zero write loss.
