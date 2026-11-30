# Terminal-First Inner Loop: ast-grep, gh TUI, process-compose, lnav & Headless UI

Chapters 01 through 07 engineered the workstation substrate, editors, database clients, and cluster TUIs. Yet during the eight hours between `git checkout -b` and `gh pr merge`, full-stack engineers still lose velocity whenever they drop back into mice, multi-line regex hacks, five uncoordinated terminal tabs, or browser accordions just to read a failed CI log. This chapter closes the loop with **AI-isomorphic terminal primitives**: **`ast-grep`** for syntax-tree refactoring across Go/Java/Python/TS/CSS, **`process-compose` + `watchexec` + `mirrord`** for bare-metal full-stack orchestration, **`gh` + `gh-dash`** for zero-browser PR/CI operations, **`lnav`** for SQL queries over raw logs, and **headless browser CLIs** for deterministic UI verification.

---

## 1. The CLI-Agent Isomorphism Principle & Tool Decision Matrix

Why does mastering terminal-first workflows yield $3\text{--}5\times$ higher leverage in the AI era than GUI-centric habits? Because **GUI interactions are non-composable black boxes**, whereas **CLI commands are human-agent isomorphic**:

- Clicking *Refactor*, *Run Configuration*, or *Network Filter* inside three separate GUI windows produces ephemeral visual state that cannot be piped, committed to a `Justfile`, or handed to a coding agent (`Claude Code`).
- Expressing that exact workflow as deterministic CLI stages (`ast-grep`, `hurl`, `lnav -c`, `gh run view --log-failed`, `playwright test`) means **every command you master for your own hands immediately doubles as an automated verification gate for your agents**.

For $N$ daily edit-verify-diagnose micro-cycles per feature, net inner-loop wall time $T_{\text{inner}}$ obeys:

$$
T_{\text{inner}} = N \cdot \left( t_{\text{transform}} + t_{\text{orchestrate}} + t_{\text{diagnose}} \right) + K_{\text{switch}} \cdot \tau_{\text{GUI}\leftrightarrow\text{TTY}}
$$

Eliminating browser/GUI context switches ($K_{\text{switch}} \to 0$) while matching each code change to the lowest-entropy deterministic tool compresses a 4-minute manual cycle below $10\,\text{seconds}$:

| Problem Shape | Anti-Pattern (Slow / Brittle) | 2027 Terminal Primitive | Determinism & Latency |
| :--- | :--- | :--- | :--- |
| **Single-line literal rename across repo** | Prompting an LLM to edit 40 files ($90\,\text{s}$) | `rg -l 'old' \| xargs sd 'old' 'new'` | **100% deterministic**, $< 30\,\text{ms}$ |
| **Multi-line structural refactor (Go/Java/Py/TS/CSS)** | Fragile `sed` regex breaking on nested parens/newlines | **`ast-grep` (`sg`)** Tree-sitter AST rewrite | **100% AST-exact**, $< 60\,\text{ms}$ across 50k LOC |
| **Cross-language DTO / RPC / SQL sync** | Hand-typing Java/Go/Python structs + TS interfaces | **`buf generate` / `openapi-typescript` / `sqlc`** | **Zero schema drift**, CI-enforced |
| **Running 4 polyglot services locally** | 5 manual shell tabs or slow `docker build` loops | **`process-compose`** + **`watchexec`** + **`mirrord`** | Health-ordered bare-metal boot in $< 1\,\text{s}$ |
| **Inspecting failed GitHub CI or interleaved logs** | Clicking 12 browser tabs / scrolling raw `tail -f` | **`gh run view --log-failed`** + **`lnav` SQL** | Instant root-cause extraction in Ghostty |
| **Ambiguous business logic + edge-case tests** | Manual boilerplate typing across layers | **Coding Agent** constrained by the CLI gates above | High throughput with $0$ silent regressions |

---

## 2. Structural Polyglot Refactoring with `ast-grep` (`sg`)

Regular expressions (`sed`, `perl -pe`, `rg`) operate on flat byte streams—they cannot balance nested parentheses, distinguish a string literal from an identifier, or match a multi-line Java annotation or Go `if err != nil` block safely. **`ast-grep`** parses source files into concrete **Tree-sitter syntax trees** in parallel Rust threads and matches structural code patterns using two intuitive metavariables:
- **`$META`** — matches any **single** valid AST node (expression, identifier, type, selector).
- **`$$$ARGS`** — matches **zero or more** variadic AST nodes (function arguments, statements in a block, JSX props, CSS declarations).

<doc-tabs>
  <doc-tab title="Interactive Polyglot Rewrites (Go / Java / Python / TS)">

```zsh
# 1. Go: Upgrade legacy fmt.Errorf("%s", err) to Go 1.13+ error wrapping (%w) safely across multi-line calls
ast-grep run -l go \
  -p 'fmt.Errorf($FMT, $$$PRE, err)' \
  -r 'fmt.Errorf($FMT, $$$PRE, err)' # Preview matches first, or rewrite legacy pkg/errors:
ast-grep run -l go \
  -p 'errors.Wrap($ERR, $MSG)' \
  -r 'fmt.Errorf("%s: %w", $MSG, $ERR)' \
  --interactive

# 2. Java 21+: Migrate JUnit 4 Assertions.assertEquals(expected, actual) argument order or Spring @RequestMapping
ast-grep run -l java \
  -p '@RequestMapping(value = $PATH, method = RequestMethod.POST)' \
  -r '@PostMapping($PATH)' \
  --interactive

# 3. Python: Replace deprecated datetime.utcnow() with timezone-aware datetime.now(UTC)
ast-grep run -l python \
  -p 'datetime.utcnow()' \
  -r 'datetime.now(UTC)' \
  --update-all

# 4. TypeScript / React: Strip raw console.log($$$) while leaving console.error / console.warn untouched
ast-grep run -l tsx -p 'console.log($$$ARGS)' -r '' --interactive
```

  </doc-tab>
  <doc-tab title="sgconfig.yml + Custom Architectural Lint Rules">

Commit custom `ast-grep` YAML rules into `.ast-grep/rules/` and run `ast-grep scan` inside pre-commit hooks or Chapter 05 LSP diagnostics ($< 40\,\text{ms}$ across polyglot monorepos):

```yaml
# rules/no-unbounded-go-http-client.yml — Catch production-killing default Go HTTP clients!
id: no-default-http-get
language: go
severity: error
message: "http.Get uses http.DefaultClient with NO timeout. Use an explicit *http.Client{Timeout: 5 * time.Second}."
rule:
  any:
    - pattern: http.Get($URL)
    - pattern: http.Post($URL, $$$REST)
note: "Unbounded sockets exhaust file descriptors during upstream brownouts."
```

```yaml
# rules/css-no-hardcoded-hex-outside-tokens.yml — Enforce CSS design-system tokens!
id: css-prefer-theme-vars
language: css
severity: warning
message: "Avoid raw hex colors inside component rules; reference var(--color-*) or oklch() theme tokens."
rule:
  kind: color_value
  inside:
    kind: rule_set
    not:
      has:
        kind: selectors
        regex: "^:root"
```

  </doc-tab>
</doc-tabs>

> [!TIP]
> **`ast-grep` vs. `sg` Binary Collision on Linux SSH Hosts**: On macOS (`brew install ast-grep`), `sg` invokes `ast-grep` directly. On Debian/Ubuntu remote containers, `/usr/bin/sg` is a setgid `shadow-utils` binary for switching POSIX groups! In portable `Justfile` recipes and CI scripts, always write explicit **`ast-grep run`** / **`ast-grep scan`**.

---

## 3. Bare-Metal Full-Stack Orchestration: `process-compose`, `watchexec` & `mirrord`

Full-stack repositories routinely require running a **Go API gateway**, a **Java 25 / Spring worker**, a **Python FastAPI / ML sidecar**, and a **Vite TypeScript frontend** simultaneously. Building four Docker images on every code edit destroys your inner loop; opening four ad-hoc Ghostty tabs loses startup dependency ordering and unified log search.

1. **`process-compose` (`k9s` for Local Bare-Metal Processes)**: Reads a declarative `process-compose.yaml` and launches native host binaries (`go run`, `mvnd spring-boot:run`, `uv run`, `pnpm dev`) inside a single `k9s`-identical TUI—complete with HTTP/TCP readiness probes, `process_healthy` startup ordering, CPU/RAM telemetry per process, unified search (`/`), and single-key `Ctrl+R` process restarts.
2. **`watchexec` (Sub-20ms macOS FSEvents Test Runner)**: Pair a side split with `watchexec -r -c -e go,java,py,ts,css -- just test-changed` so saving any buffer in Neovim re-runs the targeted unit test in $< 150\,\text{ms}$ without touching the mouse.
3. **`mirrord` (Zero-Deploy Staging Cluster Bridge)**: When debugging a handler that depends on 14 upstream microservices, AWS IAM roles, and Kafka topics in staging, **`mirrord`** injects a lightweight Rust native library (`DYLD_INSERT_LIBRARIES` on macOS) into your local binary—forwarding remote staging Pod environment variables, ClusterDNS (`*.svc.cluster.local`), and **mirrored live HTTP traffic** straight into your local Go/Java/Python process or debugger in $2\,\text{seconds}$, with zero container build or registry push.

<doc-tabs>
  <doc-tab title="process-compose.yaml (Polyglot Full-Stack TUI)">

```yaml
# process-compose.yaml — Launch entire bare-metal full-stack with `$ process-compose`
version: "0.5"

processes:
  ledger-java:
    command: "mvnd spring-boot:run -Dspring-boot.run.jvmArguments='-Xmx512m'"
    working_dir: "./services/ledger-java"
    readiness_probe:
      http_get:
        host: 127.0.0.1
        port: 8081
        path: "/actuator/health/readiness"
      period_seconds: 2

  risk-python:
    command: "uv run uvicorn app.main:app --port 8082 --reload"
    working_dir: "./services/risk-python"
    readiness_probe:
      http_get:
        host: 127.0.0.1
        port: 8082
        path: "/healthz"

  gateway-go:
    command: "watchexec -r -e go -- go run ./cmd/gateway"
    working_dir: "./services/gateway-go"
    depends_on:
      ledger-java:
        condition: process_healthy
      risk-python:
        condition: process_healthy
    readiness_probe:
      http_get:
        host: 127.0.0.1
        port: 8080
        path: "/readyz"

  web-ui:
    command: "pnpm dev --port 5173"
    working_dir: "./apps/web"
    depends_on:
      gateway-go:
        condition: process_healthy
```

  </doc-tab>
  <doc-tab title=".mirrord/mirrord.json (Safe Read-Only Staging Bridge)">

```jsonc
// .mirrord/mirrord.json — Mirror live staging traffic into local Go/Java/Python process safely
{
  "target": {
    "path": "deployment/gateway-go",
    "namespace": "staging"
  },
  "feature": {
    "network": {
      // "mirror" duplicates incoming requests to your MacBook WITHOUT affecting staging responses!
      // Switch to "steal" (with header filter "x-dev-user: yongjin") only when testing mutated responses.
      "incoming": { "mode": "mirror" },
      "outgoing": { "tcp": true, "udp": true },
      "dns": true
    },
    "fs": { "mode": "read" },
    "env": true
  }
}
```

```zsh
# Plug local Go or Java process directly into staging K8s cluster DNS, Secrets & live traffic:
kubie ctx eks-staging -n staging
mirrord exec -f .mirrord/mirrord.json -- go run ./services/gateway-go/cmd/gateway
```

  </doc-tab>
</doc-tabs>

---

## 4. Zero-Browser GitHub (`gh` + `gh-dash`), SQL-on-Logs (`lnav`) & Headless UI CLI

### GitHub CLI (`gh`) + `gh-dash` TUI
Never open six GitHub browser tabs just to check review comments or expand a 10,000-line Actions log accordion:
- **`gh-dash`** (`gh extension install dlvhdr/gh-dash`): Renders configurable PR/Issue filter dashboards (`Needs My Review`, `My Open Stack`, `Failing CI`) inside Ghostty with single-keystroke `d` (`delta` side-by-side diff), `c` (`gh pr checkout`), and `v` (approve).
- **Instant CI Failure Surgery**: `gh run view --log-failed` downloads *only* the non-zero exit steps of the current branch's GitHub Actions run in $< 1\,\text{s}$—pipe it straight into Neovim's quickfix list (`nvim -q <(gh run view --log-failed)`) to jump directly to every failing file and line.

### `lnav`: Automatic Timeline Merge & SQLite Queries Over Raw Logs
When debugging a distributed race across Nginx access logs, Go `slog` JSON, and multi-line Java stack traces, `grep` loses cross-file chronology. **`lnav` (Logfile Navigator)** auto-detects timestamp formats across multiple files/directories (`lnav ./logs/*.log`), interleaves them onto one unified timeline, folds multi-line Java exceptions, and embeds **SQLite virtual tables**—press `;` inside `lnav` to aggregate unstructured logs with SQL:

```sql
-- Press ';' inside lnav to run SQL directly over parsed Nginx / JSON / application log lines:
SELECT
  jget(log_raw_text, '/service') AS svc,
  jget(log_raw_text, '/route')   AS route,
  count(*)                       AS err_count,
  round(avg(CAST(jget(log_raw_text, '/duration_ms') AS REAL)), 1) AS avg_ms
FROM all_logs
WHERE log_level >= 'error'
GROUP BY svc, route
ORDER BY err_count DESC
LIMIT 10;
```

### Terminal-Driven HTML / CSS & Browser Verification
Terminal-first full-stack engineers treat HTML/CSS verification as a **headless sensor pipeline** rather than manual browser pixel-squinting:
1. **Playwright CLI + ARIA Structural Snapshots**: Run `pnpm exec playwright test --reporter=line` to verify real Chromium/WebKit layout, computed CSS styles (`expect(locator).toHaveCSS(...)`), zero console errors, and semantic accessibility trees (`toMatchAriaSnapshot`) in $< 2\,\text{s}$ headless runs. When a test fails, `pnpm exec playwright show-trace` replays every DOM mutation, network waterfall, and CSS layout state frame-by-frame.
2. **Instant Webhook & Mobile Viewport Tunnels (`cloudflared` / `tailscale funnel`)**: Expose `localhost:5173` over trusted HTTPS to a physical iPhone Safari viewport or Stripe/GitHub webhook sender in one command without accounts (`cloudflared tunnel --url http://localhost:5173` or `tailscale funnel 5173`).

---

## 5. Interactive Workbench: `ast-grep` AST Rewriter, `process-compose` & `lnav` SQL

Test polyglot **Tree-sitter `ast-grep` rewrites** (Go, Java, Python, TypeScript/CSS), inspect live **`process-compose` bare-metal health graphs**, and execute **`lnav` SQL + `gh run view --log-failed`** terminal diagnostics below.

```html preview title="Terminal Inner-Loop Workbench — ast-grep AST Rewriter, process-compose & lnav SQL"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --i-bg: #0b1017;
    --i-chrome: #151c27;
    --i-pane: #090d14;
    --i-border: #273447;
    --i-fg: #e2e8f0;
    --i-dim: #7f8ea3;
    --i-ok: #3fb950;
    --i-warn: #e3b341;
    --i-err: #f85149;
    --i-cyan: #38bdf8;
  }
  html:not(.dark):not([data-theme="dark"]) {
    --i-bg: #0f1520;
    --i-chrome: #192231;
    --i-pane: #0c1119;
    --i-border: #2d3c54;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    background: transparent;
    padding: 6px;
    color: var(--i-fg);
  }
  .win {
    background: var(--i-bg);
    border: 1px solid var(--i-border);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: 0 12px 30px rgba(0,0,0,0.36);
  }
  .hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background: var(--i-chrome);
    border-bottom: 1px solid var(--i-border);
    font-size: 11.5px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .dots { display: flex; gap: 7px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .tabs {
    display: flex;
    background: #101722;
    border-bottom: 1px solid var(--i-border);
    overflow-x: auto;
  }
  .t-btn {
    background: transparent;
    border: 0;
    border-right: 1px solid var(--i-border);
    color: var(--i-dim);
    font-family: inherit;
    font-size: 11px;
    padding: 7px 12px;
    cursor: pointer;
    white-space: nowrap;
  }
  .t-btn.active {
    color: #fff;
    background: var(--i-bg);
    box-shadow: inset 0 2px 0 var(--docs-accent, #38bdf8);
    font-weight: 600;
  }
  .stage { padding: 12px; background: var(--i-pane); }
  .chip-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .chip {
    background: #141d2b;
    border: 1px solid var(--i-border);
    color: var(--i-dim);
    font-family: inherit;
    font-size: 10.5px;
    padding: 4px 9px;
    border-radius: 4px;
    cursor: pointer;
  }
  .chip.active {
    color: #fff;
    border-color: var(--docs-accent, #38bdf8);
    background: rgba(56,189,248,0.14);
  }
  .split {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .split > div { min-width: 0; }
  @media (max-width: 700px) { .split { grid-template-columns: 1fr; } }
  .box-lbl { font-size: 10px; color: var(--i-dim); text-transform: uppercase; margin-bottom: 4px; }
  pre.code {
    background: #0d131d;
    border: 1px solid var(--i-border);
    border-radius: 6px;
    padding: 9px 10px;
    font-size: 10.5px;
    line-height: 1.52;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    color: #cbd5e1;
  }
  .cmd-banner {
    background: #111927;
    border: 1px solid var(--i-border);
    border-radius: 5px;
    padding: 7px 10px;
    font-size: 10.5px;
    color: var(--i-cyan);
    margin-bottom: 10px;
    overflow-wrap: anywhere;
  }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 10px; }
  th { text-align: left; color: var(--i-cyan); padding: 4px 6px; border-bottom: 1px dashed var(--i-border); }
  td { padding: 5px 6px; white-space: nowrap; }
  .proc-table-wrap { overflow-x: auto; }
  .ftr {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    background: #131b27;
    border-top: 1px solid var(--i-border);
    font-size: 10.5px;
    color: var(--i-dim);
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
</head>
<body>
<div class="win">
  <div class="hdr">
    <div class="dots">
      <span class="dot" style="background:#ff5f57"></span>
      <span class="dot" style="background:#febc2e"></span>
      <span class="dot" style="background:#28c840"></span>
    </div>
    <div><strong>ghostty</strong> &mdash; inner-loop-workbench &mdash; CLI-Agent Isomorphic Mode</div>
    <div style="color:var(--i-ok);font-weight:700">&#10003; ZERO MOUSE / ZERO GUI</div>
  </div>

  <div class="tabs" id="mainTabs">
    <button class="t-btn active" data-tab="sg">[1] ast-grep Polyglot AST Surgery</button>
    <button class="t-btn" data-tab="pc">[2] process-compose + mirrord TUI</button>
    <button class="t-btn" data-tab="lnav">[3] lnav Log SQL &amp; gh --log-failed</button>
  </div>

  <div class="stage" id="viewSg">
    <div class="chip-row" id="langChips">
      <button class="chip active" data-lang="go">Go (errors.Wrap -&gt; %w)</button>
      <button class="chip" data-lang="java">Java 25 (Spring @PostMapping)</button>
      <button class="chip" data-lang="py">Python (datetime.now(UTC))</button>
      <button class="chip" data-lang="tsx">TSX / CSS (Strip Debug Logs)</button>
    </div>
    <div class="cmd-banner" id="sgCmd"></div>
    <div class="split">
      <div>
        <div class="box-lbl">Input Source Tree (Multi-Line AST Matched):</div>
        <pre class="code" id="sgBefore"></pre>
      </div>
      <div>
        <div class="box-lbl" style="color:var(--i-ok)">Rewritten AST Output (100% Syntax-Safe):</div>
        <pre class="code" id="sgAfter"></pre>
      </div>
    </div>
  </div>

  <div class="stage" id="viewPc" style="display:none">
    <div class="chip-row">
      <button class="chip active" id="btnRestartJava">[Ctrl-R] Restart ledger-java (mvnd warm)</button>
      <button class="chip" id="btnToggleMirrord">[m] Toggle mirrord Staging Traffic Bridge</button>
    </div>
    <div class="proc-table-wrap" id="pcTable"></div>
    <pre class="code" id="pcLogs"></pre>
  </div>

  <div class="stage" id="viewLnav" style="display:none">
    <div class="chip-row" id="diagChips">
      <button class="chip active" data-diag="sql">[;] lnav SQLite Error Aggregation</button>
      <button class="chip" data-diag="gh">gh run view --log-failed -&gt; nvim -q</button>
      <button class="chip" data-diag="pw">playwright test --reporter=line (Headless UI)</button>
    </div>
    <div class="cmd-banner" id="diagCmd"></div>
    <pre class="code" id="diagOut"></pre>
  </div>

  <div class="ftr">
    <div id="ftrLeft">ast-grep (Tree-sitter Rust) | 48,200 LOC scanned in 34 ms</div>
    <div>Isomorphic: Human CLI == Agent Verification Gate</div>
  </div>
</div>

<script>
(function() {
  var SG_DATA = {
    go: {
      cmd: "$ ast-grep run -l go -p 'errors.Wrap($ERR, $MSG)' -r 'fmt.Errorf(\"%s: %w\", $MSG, $ERR)' --update-all",
      before: "if err := repo.LockRow(ctx, tx, orderID); err != nil {\n  return errors.Wrap(\n    err,\n    \"settle order lock\",\n  )\n}",
      after: "if err := repo.LockRow(ctx, tx, orderID); err != nil {\n  return fmt.Errorf(\"%s: %w\", \"settle order lock\", err)\n}",
      stat: "Go AST: 19 multi-line call sites rewritten in 28 ms (0 regex parenthesis bugs)"
    },
    java: {
      cmd: "$ ast-grep run -l java -p '@RequestMapping(value = $P, method = RequestMethod.POST)' -r '@PostMapping($P)'",
      before: "@RestController\npublic class LedgerController {\n  @RequestMapping(value = \"/v1/settle\", method = RequestMethod.POST)\n  public Receipt settle(@RequestBody SettleCmd cmd) {\n    return svc.execute(cmd);\n  }\n}",
      after: "@RestController\npublic class LedgerController {\n  @PostMapping(\"/v1/settle\")\n  public Receipt settle(@RequestBody SettleCmd cmd) {\n    return svc.execute(cmd);\n  }\n}",
      stat: "Java AST: 34 Spring controllers modernized in 41 ms"
    },
    py: {
      cmd: "$ ast-grep run -l python -p 'datetime.utcnow()' -r 'datetime.now(UTC)' --update-all",
      before: "async def stamp_audit_event(payload: dict) -> dict:\n    return {\n        **payload,\n        \"created_at\": datetime.utcnow().isoformat(),\n    }",
      after: "async def stamp_audit_event(payload: dict) -> dict:\n    return {\n        **payload,\n        \"created_at\": datetime.now(UTC).isoformat(),\n    }",
      stat: "Python AST: 27 naive-UTC calls fixed in 19 ms; ruff + ty check PASS"
    },
    tsx: {
      cmd: "$ ast-grep run -l tsx -p 'console.log($$$ARGS)' -r '' --update-all",
      before: "export function PriceCard({ cents }: { cents: number }) {\n  console.log(\"render PriceCard\", { cents, ts: performance.now() });\n  console.error(\"keep real error telemetry intact\");\n  return <span className=\"tabular-nums\">${(cents / 100).toFixed(2)}</span>;\n}",
      after: "export function PriceCard({ cents }: { cents: number }) {\n  \n  console.error(\"keep real error telemetry intact\");\n  return <span className=\"tabular-nums\">${(cents / 100).toFixed(2)}</span>;\n}",
      stat: "TSX AST:variadic $$$ARGS removed multi-arg console.log while preserving console.error"
    }
  };

  var DIAG_DATA = {
    sql: {
      cmd: "lnav ./logs/*.log  -->  ;SELECT svc, route, count(*) AS errs, round(avg(ms),1) AS avg_ms FROM all_logs WHERE log_level >= 'error' GROUP BY 1, 2;",
      out: "svc           route                 errs   avg_ms\n------------  --------------------  -----  ------\ngateway-go    POST /v1/orders          14   412.6\nledger-java   GrpcLedger/Authorize     14   409.1\nrisk-python   POST /score               1    18.4\n\n[Root Cause]: All 14 gateway 504s correlate 1:1 with ledger-java HikariPool timeout on staging RDS."
    },
    gh: {
      cmd: "$ nvim -q <(gh run view --log-failed)",
      out: "build-and-verify / test-polyglot  FAIL  (fetched 18 lines in 420ms instead of 14,200-line raw log)\nservices/gateway-go/internal/auth/jwt_test.go:84:12: expected status 401 on expired clock-skew token, got 200\napps/web/src/components/CheckoutForm.spec.tsx:41:7: AriaSnapshot mismatch on button[name=\"Confirm\"]\n\n[Quickfix Ready]: Press ]q / [q inside Neovim to jump directly between failing CI assertions."
    },
    pw: {
      cmd: "$ pnpm exec playwright test tests/checkout-layout.spec.ts --reporter=line",
      out: "Running 4 tests using 4 workers (Headless Chromium + WebKit)\n  [1/4] checkout.spec.ts:12 › mobile 375px CSS @container grid has zero horizontal overflow (180ms)\n  [2/4] checkout.spec.ts:28 › dark-mode oklch() contrast ratio >= 7.1 AAA (95ms)\n  [3/4] checkout.spec.ts:44 › dialog focus trap & ARIA snapshot match (140ms)\n  4 passed (610ms)"
    }
  };

  var curLang = "go";
  var curDiag = "sql";
  var mirrordOn = false;
  var javaRestarts = 0;

  function renderSg() {
    var d = SG_DATA[curLang];
    document.getElementById("sgCmd").textContent = d.cmd;
    document.getElementById("sgBefore").textContent = d.before;
    document.getElementById("sgAfter").textContent = d.after;
    document.getElementById("ftrLeft").textContent = d.stat;
  }

  function renderPc() {
    var procs = [
      ["ledger-java", "Running", "http :8081 HEALTHY", javaRestarts, "385 MB (Temurin 25)"],
      ["risk-python", "Running", "http :8082 HEALTHY", 0, "64 MB (uv + uvicorn)"],
      ["gateway-go", mirrordOn ? "Running [mirrord]" : "Running", "http :8080 HEALTHY", 0, "29 MB (watchexec)"],
      ["web-ui", "Running", "http :5173 HEALTHY", 0, "92 MB (Vite + Rolldown)"]
    ];
    var rows = procs.map(function(p) {
      return "<tr><td style='color:#fff;font-weight:600'>" + p[0] + "</td><td style='color:var(--i-ok)'>" + p[1] +
        "</td><td>" + p[2] + "</td><td>" + p[3] + "</td><td>" + p[4] + "</td></tr>";
    }).join("");
    document.getElementById("pcTable").innerHTML =
      "<table><thead><tr><th>PROCESS</th><th>STATUS</th><th>READINESS PROBE</th><th>RESTARTS</th><th>RSS / RUNTIME</th></tr></thead><tbody>" + rows + "</tbody></table>";

    document.getElementById("pcLogs").textContent = mirrordOn
      ? "[mirrord] DYLD_INSERT_LIBRARIES attached to gateway-go (target: staging/deploy/gateway-go)\n[mirrord] Mirroring live staging HTTP/2 requests + ClusterDNS (*.svc.cluster.local) in READ-ONLY mode...\n[gateway-go] 200 POST /v1/orders (mirrored staging payload) -> local ledger-java:8081 in 6.2ms"
      : "[process-compose] All 4 bare-metal services healthy in 890ms (dependency DAG: java,python -> go -> web)\n[ledger-java] Hot-recompiled via mvnd daemon in 580ms (restart #" + javaRestarts + ")\n[watchexec] Watching ./services/gateway-go/**/*.go via macOS FSEvents...";
    document.getElementById("ftrLeft").textContent = "process-compose v1.x | Total Full-Stack RSS: 570 MB (vs 4.8 GB Docker Compose)";
  }

  function renderDiag() {
    var d = DIAG_DATA[curDiag];
    document.getElementById("diagCmd").textContent = d.cmd;
    document.getElementById("diagOut").textContent = d.out;
    document.getElementById("ftrLeft").textContent = "Zero-Browser Diagnostics | Output pipeable straight to Agent / Quickfix";
  }

  document.querySelectorAll("#mainTabs .t-btn").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("#mainTabs .t-btn").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      var t = b.getAttribute("data-tab");
      document.getElementById("viewSg").style.display = t === "sg" ? "block" : "none";
      document.getElementById("viewPc").style.display = t === "pc" ? "block" : "none";
      document.getElementById("viewLnav").style.display = t === "lnav" ? "block" : "none";
      if (t === "sg") renderSg();
      else if (t === "pc") renderPc();
      else renderDiag();
    });
  });

  document.querySelectorAll("#langChips .chip").forEach(function(ch) {
    ch.addEventListener("click", function() {
      document.querySelectorAll("#langChips .chip").forEach(function(x) { x.classList.remove("active"); });
      ch.classList.add("active");
      curLang = ch.getAttribute("data-lang");
      renderSg();
    });
  });

  document.getElementById("btnRestartJava").addEventListener("click", function() {
    javaRestarts++;
    renderPc();
  });
  document.getElementById("btnToggleMirrord").addEventListener("click", function(e) {
    mirrordOn = !mirrordOn;
    e.currentTarget.classList.toggle("active", mirrordOn);
    renderPc();
  });

  document.querySelectorAll("#diagChips .chip").forEach(function(ch) {
    ch.addEventListener("click", function() {
      document.querySelectorAll("#diagChips .chip").forEach(function(x) { x.classList.remove("active"); });
      ch.classList.add("active");
      curDiag = ch.getAttribute("data-diag");
      renderDiag();
    });
  });

  renderSg();
})();
</script>
</body>
</html>
```
