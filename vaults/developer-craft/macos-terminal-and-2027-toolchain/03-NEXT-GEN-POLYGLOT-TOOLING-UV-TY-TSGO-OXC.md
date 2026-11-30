# Next-Gen Polyglot Tooling: uv, ty, tsgo, Oxc, Go 1.24+ & Terminal Java

For a decade, polyglot full-stack engineers accepted a painful paradox: Python, TypeScript, CSS, and Java maximized application delivery speed, while their *own* package managers, linters, typecheckers, and build wrappers degraded $O(N)$ into multi-second CLI cold starts. By 2027, every critical path across **Python**, **TypeScript / HTML / CSS**, **Go**, and **Java 21–25** runs either as native Rust/Go machine code or resident daemon/AppCDS pipelines—keeping 100% compatibility with upstream specs (`pyproject.toml`, `tsconfig.json`, `package.json`, `go.mod`, `pom.xml` / `libs.versions.toml`).

---

## 1. The Astral Python Stack: `uv`, PEP 723 Scripts, `ruff` & `ty`

Python packaging historically fractured across six incompatible tools (`pyenv`, `virtualenv`, `pip`, `pip-tools`, `poetry`, `pipx`). **Astral's `uv`** collapses all six into a single static Rust binary.

### APFS `clonefile(2)` & Universal Resolution Mechanics
When `uv sync --frozen` materializes a 900-MB machine-learning or FastAPI `.venv` on macOS in **$38\,\text{ms}$**, it is not copying files:
1. Extracted wheels live once inside a content-addressed global cache (`~/.cache/uv/archive-v0`).
2. On macOS APFS (and Linux Btrfs/XFS reflinks), `uv` invokes the **`clonefile(2)`** syscall to create copy-on-write inode clones inside `.venv/lib/python3.13/site-packages/`. Disk space overhead is **$0\,\text{bytes}$** for unmodified site-packages, and environment teardown/recreation becomes instantaneous.
3. Unlike `pip-compile` (which resolves only for the current OS/interpreter), `uv.lock` computes a **universal resolution graph** across PEP 508 environment markers (`sys_platform`, `platform_machine`), guaranteeing a MacBook M4 (`aarch64-apple-darwin`) locks exact transitive hashes for production Linux (`x86_64-unknown-linux-gnu`) containers.

### PEP 723 Single-File Self-Bootstrapping Scripts (`uv run --script`)
Bash scripts become unmaintainable past 40 lines (quoting traps, missing JSON parsers, silent pipe failures), yet traditional Python utility scripts broke whenever a teammate lacked `httpx` or `rich` in their global Python. **PEP 723 inline script metadata** solves this permanently:

```python
#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.13"
# dependencies = [
#   "httpx>=0.28",
#   "rich>=13.9",
#   "pydantic>=2.10",
# ]
# [tool.uv]
# exclude-newer = "2026-11-01T00:00:00Z"
# ///

import httpx
from rich.console import Console

console = Console()
resp = httpx.get("https://pypi.org/pypi/uv/json", timeout=5.0).raise_for_status()
console.print(f"[bold green]Latest uv release:[/] {resp.json()['info']['version']}")
```

Marking the file `chmod +x scripts/audit.py` makes `./scripts/audit.py` auto-download Python 3.13 if missing, materialize an ephemeral cached environment in $< 15\,\text{ms}$ on warm runs, and pin dependency cutoff dates via `exclude-newer` so the script still runs identically two years later.

### `ty` (Incremental Rust Type Checker) & `ruff`
While **`ruff`** replaced `flake8 + black + isort + pyupgrade` at $100\times$ speed, **`mypy`** (CPython/mypyc) and **`pyright`** (Node.js) remained the final Python bottleneck. Astral's **`ty`** implements Python's gradual type system (including intersection types and narrowing) on top of a **Salsa fine-grained incremental query database**: editing a function body without changing its public signature invalidates zero downstream module queries, keeping LSP diagnostics under $8\,\text{ms}$ on 300k-LOC monorepos.

---

## 2. The Native TypeScript, HTML & CSS Era: `tsgo`, Oxc, Rolldown & Lightning CSS

### Why Microsoft Ported TypeScript 7 (`tsgo`) to Go
In 2025–2026, Anders Hejlsberg and the TypeScript team ported the compiler and language server (`tsgo`, shipped as TypeScript 7) to **Go** rather than Rust—achieving a **$10\times$ end-to-end speedup** across real-world codebases (`vscode` 1.5M LOC check dropping from $\sim 77\,\text{s}$ to $\sim 7.5\,\text{s}$).

Why Go instead of Rust for `tsc`? TypeScript's checker relies heavily on cyclic, Arena-like graph structures (parent pointers on AST nodes, circular generic type instantiations, lazy symbol binding) that map 1-to-1 onto Go garbage-collected structs without re-architecting algorithmic semantics—preserving bug-for-bug type inference compatibility. The $10\times$ speedup factors multiplicatively into two terms:

$$
S_{\text{tsgo}} = S_{\text{AOT+Memory}} \times S_{\text{Parallel}}(P) \approx 3.2\times \;\cdot\; 3.1\times \approx 10\times
$$

- **Memory & AOT ($3.2\times$)**: Contiguous Go struct slices replace V8 pointer-boxed objects and JIT polymorphism, cutting peak heap RSS by $\sim 55\%$.
- **Shared-Memory Concurrency ($3.1\times$)**: Parsing, binding, and partitioned multi-phase typechecking execute concurrently across goroutines sharing one immutable AST symbol table—impossible across Node.js `Worker` threads without expensive `structuredClone` serialization.

### VoidZero Unified Pipeline (`oxlint` + `Rolldown` + Vite) & `pnpm` Catalogs
Legacy Vite setups suffered from a dual-engine split: **`esbuild`** (Go) handled dev dependency pre-bundling and TS stripping, while **`Rollup`** (JS) bundled production chunks—causing subtle tree-shaking and CJS/ESM discrepancies only discovered at deploy time.
- **`Rolldown` (Rust)**: Drop-in Rollup plugin-compatible bundler built on the **Oxc** AST/resolver/minifier core. Unifies dev and prod bundling in Vite with $10\text{--}25\times$ faster production builds than Rollup + Terser.
- **`oxlint`**: Zero-config Rust linter catching correctness bugs $50\text{--}100\times$ faster than ESLint, with `--type-aware` rules bridging native type metadata without spinning up TS's legacy JS API.
- **`pnpm` `catalog:` Protocol**: Centralizes dependency versions inside `pnpm-workspace.yaml` so sub-packages declare `"react": "catalog:"`, preventing duplicate React/Zod instances across monorepo workspaces.
- **Lightning CSS + Tailwind CSS v4 Oxide + Biome (HTML/CSS CLI)**: Legacy `PostCSS + autoprefixer + cssnano + Prettier` re-parsed stylesheets up to four times in single-threaded JavaScript. **Lightning CSS** (Rust) lowers CSS nesting, `oklch()` / `color-mix()` gamut fallbacks, and `@container` queries while minifying in a single SIMD-friendly pass at **$100\times$ PostCSS speed**. **Tailwind CSS v4** (`@tailwindcss/cli` / `@tailwindcss/vite`) builds directly on Lightning CSS + a Rust scanner (`Oxide`), replacing `tailwind.config.js` with pure CSS `@import "tailwindcss";` and `@theme` tokens ($< 2\,\text{ms}$ incremental rebuilds), while **Biome** (`biome check --write`) formats and lints HTML, CSS, JSON, and TypeScript in $< 15\,\text{ms}$ without Node startup lag.

---

## 3. Go 1.24+ `tool` Directives & Terminal-First Java 21–25 (`mvnd`, `jbang`, Arthas)

### Go 1.24+ Cached `go.mod` Tooling
Before Go 1.24, pinning CLI generators (`sqlc`, `stringer`, `oapi-codegen`, `golangci-lint`) required an ugly `tools.go` file with `//go:build tools` blank imports. Go 1.24+ promotes tool dependencies directly into `go.mod` via `go get -tool`, caching compiled binaries inside `GOCACHE`.

### Terminal-First Java 21–25 Without Heavy IDE Lock-In
Historically, Java felt hostile in the terminal because every `mvn` invocation paid $4\text{--}8\,\text{s}$ of JVM + ClassLoader + C2 JIT warmup, and live debugging required clicking through IntelliJ dialogs. Four terminal-native tools bring Java 21–25 into the sub-second Ghostty workflow:
1. **Directory-Scoped JDK Switching (`mise` / `SDKMAN!`)**: Pin `java = "temurin-25"` inside `.mise.toml` (Chapter 07) so switching from a legacy Java 17 service to a Java 25 Virtual-Threads repo updates `JAVA_HOME` in $< 3\,\text{ms}$ on `cd`.
2. **Resident Build Daemons (`mvnd` & Gradle Configuration Cache)**: **Apache Maven Daemon (`mvnd`)** pairs a native GraalVM C-compiled CLI binary with a pool of long-lived, C2-warmed background JVMs and parallel module scheduling—compressing incremental `mvnd test-compile` from $7.5\,\text{s}$ to **$< 650\,\text{ms}$**. On Gradle 8/9+, enabling `org.gradle.configuration-cache=true` alongside `gradle/libs.versions.toml` serializes the resolved task graph to disk so subsequent CLI runs execute tasks immediately at $0\,\text{ms}$ Kotlin-DSL evaluation cost.
3. **Single-File Self-Bootstrapping Java (`jbang`)**: The exact Java analogue of `uv run --script`. Adding `///usr/bin/env jbang "$0" "$@" ; exit $?` and `//DEPS` coordinates lets you execute `.java` files directly from Zsh, automatically generating **AppCDS (Application Class-Data Sharing)** archives for $< 120\,\text{ms}$ warm starts.
4. **Alibaba Arthas (`as.sh`) + `jcmd` Live Bytecode TUI**: When a local or containerized Spring Boot / Netty service misbehaves, attach **Arthas** directly inside Ghostty without restarting or adding debug `log.info` commits:
   - `jad com.acme.OrderService placeOrder` — live-decompiles the loaded bytecode in memory (verifying whether hot-swap or AOP proxies actually took effect).
   - `watch com.acme.OrderService placeOrder '{params, returnObj, throwExp}' ' cost>50 ' -x 2` — streams live input/output object trees *only* for invocations slower than $50\,\text{ms}$ or throwing exceptions.
   - `trace com.acme.OrderService placeOrder '#cost > 10'` — prints an exact microsecond call-hierarchy tree pinpointing slow JDBC/Redis calls, paired with `-Djdk.tracePinnedThreads=short` or `jcmd <pid> Thread.dump_to_file -format=json threads.json` to inspect Java 21–25 Virtual Thread state directly in `jq`.

<doc-tabs>
  <doc-tab title="Python: pyproject.toml (uv + ruff + ty)">

```toml
[project]
name = "billing-core"
version = "0.4.0"
requires-python = ">=3.13"
dependencies = ["fastapi>=0.115", "pydantic>=2.10"]

[dependency-groups]
dev = ["pytest>=8.3", "ruff>=0.9", "ty>=0.0.1"]

[tool.uv]
managed = true
package = true

[tool.ruff]
line-length = 100
target-version = "py313"

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "SIM", "RUF"]

[tool.ty.rules]
unresolved-import = "error"
possibly-unbound-attribute = "error"
```

  </doc-tab>
  <doc-tab title="Web: pnpm-workspace.yaml + package.json">

```yaml
# pnpm-workspace.yaml — Single Source of Version Truth
packages:
  - "apps/*"
  - "packages/*"

catalog:
  typescript: "^7.0.0"
  "@typescript/native-preview": "^7.0.0"
  oxlint: "^1.2.0"
  vite: "^7.0.0"
  zod: "^4.0.0"
```

```json
{
  "scripts": {
    "typecheck": "tsgo --noEmit",
    "lint": "oxlint --deny-warnings src/",
    "build": "vite build"
  },
  "devDependencies": {
    "@typescript/native-preview": "catalog:",
    "oxlint": "catalog:",
    "vite": "catalog:"
  }
}
```

  </doc-tab>
  <doc-tab title="Go 1.24+: go.mod Tool Stanza">

```go
module github.com/acme/ledger

go 1.24

require github.com/jackc/pgx/v5 v5.7.2

// Native Go 1.24+ tool tracking (replaces tools.go hack!)
tool (
    github.com/sqlc-dev/sqlc/cmd/sqlc
    golang.org/x/tools/cmd/stringer
)
```

```zsh
# Execute pinned version reproducibly with cached binary compilation:
go tool sqlc generate
go tool stringer -type=AccountState
```

  </doc-tab>
  <doc-tab title="Java 21–25: mvnd + Gradle + jbang + Arthas">

```properties
# ~/.m2/mvnd.properties & gradle.properties — Sub-Second Warm JVM Builds
mvnd.threads = 1C
mvnd.keepAlive = 30m

org.gradle.daemon = true
org.gradle.parallel = true
org.gradle.caching = true
org.gradle.configuration-cache = true
```

```java
///usr/bin/env jbang "$0" "$@" ; exit $?
//JAVA 25+
//CDS
//DEPS com.fasterxml.jackson.core:jackson-databind:2.18.2

import java.net.URI;
import java.net.http.*;
import com.fasterxml.jackson.databind.ObjectMapper;

void main() throws Exception {
    var client = HttpClient.newHttpClient();
    var req = HttpRequest.newBuilder(URI.create("https://api.ledger.orb.local/health")).build();
    var body = client.send(req, HttpResponse.BodyHandlers.ofString()).body();
    System.out.println(new ObjectMapper().readTree(body).toPrettyString());
}
```

```zsh
# Attach Arthas TUI to a running JVM & record/replay slow calls in Ghostty:
# $ uvx / brew install arthas  OR  java -jar ~/.arthas/arthas-boot.jar
# [arthas@48210]$ trace com.acme.ledger.CheckoutService settle '#cost > 20' -n 5
# [arthas@48210]$ tt -t com.acme.ledger.CheckoutService settle -n 3   # Time-Tunnel capture
# [arthas@48210]$ tt -i 1000 -p                                       # Replay captured request!

# Zero-restart Virtual Thread JSON dump + jq inspection (Java 21+):
jcmd $(pgrep -f ledger-app) Thread.dump_to_file -format=json /tmp/vt.json
jq '.threadContainers[] | {name: .container, count: (.threads | length)}' /tmp/vt.json
```

  </doc-tab>
</doc-tabs>

> [!WARNING]
> **`tsgo` Ecosystem Caveat**: `tsgo` implements standard TypeScript typechecking, `tsc --build` project references, and LSP features natively, but **legacy JavaScript AST transformer plugins** (`ts-patch`, `ttypescript`) cannot hook into Go's internal AST memory. Migrate compile-time codegen to explicit Vite/Oxc plugins or standard decorators.

---

## 4. Interactive TUI Stack Configurator & Cold/Warm Build Calculator

Select an ecosystem tab and toggle native compiler/bundler capabilities in the left Ghostty pane to synthesize production config files and inspect Cold CI vs. Warm Incremental latency deltas.

```html preview title="Ghostty TUI Stack Configurator — Live Config Generator & Build Timing Telemetry"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --t-bg: #0c1017;
    --t-chrome: #161d27;
    --t-border: #283446;
    --t-fg: #e2e8f0;
    --t-dim: #7f8ea3;
    --t-green: #3fb950;
    --t-amber: #e3b341;
  }
  html:not(.dark):not([data-theme="dark"]) {
    --t-bg: #101620;
    --t-chrome: #1a2332;
    --t-border: #2e3d54;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    background: transparent;
    padding: 6px;
    color: var(--t-fg);
  }
  .tui-win {
    background: var(--t-bg);
    border: 1px solid var(--t-border);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: 0 12px 30px rgba(0,0,0,0.32);
  }
  .win-hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background: var(--t-chrome);
    border-bottom: 1px solid var(--t-border);
    font-size: 11.5px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .dots { display: flex; gap: 7px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .tabs {
    display: flex;
    background: #111722;
    border-bottom: 1px solid var(--t-border);
    overflow-x: auto;
  }
  .tab {
    background: transparent;
    border: 0;
    border-right: 1px solid var(--t-border);
    color: var(--t-dim);
    font-family: inherit;
    font-size: 11.5px;
    padding: 7px 13px;
    cursor: pointer;
    white-space: nowrap;
  }
  .tab.active {
    color: #fff;
    background: var(--t-bg);
    box-shadow: inset 0 2px 0 var(--docs-accent, #38bdf8);
  }
  .panes {
    display: grid;
    grid-template-columns: 0.92fr 1.08fr;
    border-bottom: 1px solid var(--t-border);
  }
  @media (max-width: 680px) { .panes { grid-template-columns: 1fr; } }
  .pane { padding: 11px 12px; }
  .pane + .pane { border-left: 1px solid var(--t-border); background: #090d13; }
  @media (max-width: 680px) { .pane + .pane { border-left: 0; border-top: 1px solid var(--t-border); } }
  .sub-hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    color: var(--t-dim);
    border-bottom: 1px dashed var(--t-border);
    padding-bottom: 5px;
    margin-bottom: 8px;
  }
  .opt-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 8px;
    margin-bottom: 5px;
    background: #121925;
    border: 1px solid #1f2a3c;
    border-radius: 4px;
    font-size: 11px;
    cursor: pointer;
    user-select: none;
  }
  .opt-item:hover { border-color: var(--docs-accent, #38bdf8); }
  .chk { color: var(--docs-accent, #38bdf8); font-weight: 700; margin-right: 7px; }
  .code-out {
    font-size: 11px;
    line-height: 1.52;
    color: #cbd5e1;
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 215px;
    overflow-y: auto;
  }
  .copy-btn {
    background: #192334;
    border: 1px solid var(--t-border);
    color: var(--t-fg);
    border-radius: 3px;
    padding: 2px 7px;
    font-family: inherit;
    font-size: 10px;
    cursor: pointer;
  }
  .copy-btn:hover { border-color: var(--docs-accent, #38bdf8); }
  .telemetry {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    padding: 9px 12px;
    background: #101621;
    font-size: 11px;
  }
  @media (max-width: 620px) { .telemetry { grid-template-columns: repeat(2, 1fr); } }
  .metric-cell {
    border-left: 2px solid var(--docs-accent, #38bdf8);
    padding-left: 8px;
  }
  .m-lbl { color: var(--t-dim); font-size: 10px; }
  .m-val { color: #fff; font-weight: 700; margin-top: 2px; }
  .m-delta { color: var(--t-green); font-size: 10px; }
</style>
</head>
<body>
<div class="tui-win">
  <div class="win-hdr">
    <div class="dots">
      <span class="dot" style="background:#ff5f57"></span>
      <span class="dot" style="background:#febc2e"></span>
      <span class="dot" style="background:#28c840"></span>
    </div>
    <div><strong>ghostty</strong> &mdash; polyglot-stack-tui &mdash; 180k LOC Workspace Model</div>
    <div style="color:var(--t-green)">AOT Native</div>
  </div>

  <div class="tabs" id="stackTabs">
    <button class="tab active" data-stack="py">[1] Python (uv + ty + ruff)</button>
    <button class="tab" data-stack="ts">[2] Web &amp; CSS (tsgo + Oxc + LightningCSS)</button>
    <button class="tab" data-stack="go">[3] Go 1.24+ &amp; Justfile</button>
    <button class="tab" data-stack="java">[4] Java 25 (mvnd + jbang + Arthas)</button>
  </div>

  <div class="panes">
    <div class="pane">
      <div class="sub-hdr"><span>TUI Feature Flags (Space/Click)</span><span>Impact</span></div>
      <div id="flagList"></div>
    </div>
    <div class="pane">
      <div class="sub-hdr">
        <span id="fileHeader">pyproject.toml</span>
        <button class="copy-btn" id="copyCfgBtn">Copy Snippet</button>
      </div>
      <pre class="code-out" id="cfgPreview"></pre>
    </div>
  </div>

  <div class="telemetry" id="telemetryRow"></div>
</div>

<script>
(function() {
  var STACKS = {
    py: {
      file: "pyproject.toml + Justfile",
      base: { cold: 44.0, warm: 11.8, watch: 2400, rss: 1120 },
      flags: [
        { id: "uv", label: "uv sync + APFS clonefile cache", on: true, tag: "-26s cold", coldMul: 0.28, warmMul: 0.12, watchMul: 1, rssMul: 0.85 },
        { id: "ruff", label: "ruff lint + format (replace flake8/black)", on: true, tag: "80x lint", coldMul: 0.65, warmMul: 0.45, watchMul: 0.45, rssMul: 0.82 },
        { id: "ty", label: "ty incremental Rust typecheck (replace mypy)", on: true, tag: "45x check", coldMul: 0.22, warmMul: 0.08, watchMul: 0.015, rssMul: 0.48 },
        { id: "pep723", label: "PEP 723 exclude-newer script lock", on: true, tag: "repro", coldMul: 0.98, warmMul: 0.95, watchMul: 1, rssMul: 1 }
      ],
      renderCfg: function(st) {
        var lines = [
          "[project]",
          'name = "core-api"',
          'requires-python = ">=3.13"',
          "",
          "[dependency-groups]",
          "dev = [" +
            (st.ruff ? '"ruff>=0.9", ' : '"flake8", "black", ') +
            (st.ty ? '"ty>=0.0.1"' : '"mypy>=1.14"') + "]"
        ];
        if (st.uv) {
          lines.push("", "[tool.uv]", "managed = true", "link-mode = \"clone\"  # APFS CoW zero-copy");
        }
        if (st.pep723) {
          lines.push('exclude-newer = "2026-11-01T00:00:00Z"');
        }
        if (st.ty) {
          lines.push("", "[tool.ty.rules]", 'unresolved-import = "error"');
        }
        lines.push("", "# Verify target:", st.uv && st.ty && st.ruff
          ? "# $ uv run ruff check . && uv run ty check src/"
          : "# $ poetry run flake8 . && poetry run mypy src/");
        return lines.join("\n");
      }
    },
    ts: {
      file: "package.json + vite.config.ts",
      base: { cold: 68.0, warm: 22.5, watch: 3100, rss: 2650 },
      flags: [
        { id: "tsgo", label: "tsgo (TypeScript 7 Go port --noEmit)", on: true, tag: "10x tsc", coldMul: 0.26, warmMul: 0.14, watchMul: 0.12, rssMul: 0.46 },
        { id: "oxlint", label: "oxlint + Biome HTML/CSS check", on: true, tag: "60x lint", coldMul: 0.52, warmMul: 0.35, watchMul: 0.22, rssMul: 0.68 },
        { id: "rolldown", label: "Rolldown + LightningCSS / Tailwind v4 Oxide", on: true, tag: "18x build", coldMul: 0.34, warmMul: 0.24, watchMul: 0.45, rssMul: 0.62 },
        { id: "catalog", label: "pnpm-workspace catalog: dedupe", on: true, tag: "0 drift", coldMul: 0.88, warmMul: 0.85, watchMul: 1, rssMul: 0.95 }
      ],
      renderCfg: function(st) {
        return [
          "// package.json",
          "{",
          '  "scripts": {',
          '    "typecheck": "' + (st.tsgo ? "tsgo --noEmit" : "tsc --noEmit") + '",',
          '    "lint": "' + (st.oxlint ? "oxlint --deny-warnings src/" : "eslint src/") + '",',
          '    "build": "vite build"',
          "  },",
          '  "devDependencies": {',
          '    "typescript": "' + (st.catalog ? "catalog:" : "^5.8.0") + '",',
          (st.rolldown ? '    "vite": "npm:rolldown-vite@latest"' : '    "vite": "^6.0.0"'),
          "  }",
          "}"
        ].join("\n");
      }
    },
    go: {
      file: "go.mod + Justfile",
      base: { cold: 29.0, warm: 6.4, watch: 820, rss: 940 },
      flags: [
        { id: "gotool", label: "Go 1.24+ native tool (...) directive", on: true, tag: "GOCACHE", coldMul: 0.72, warmMul: 0.42, watchMul: 0.7, rssMul: 0.85 },
        { id: "pgo", label: "default.pgo profile-guided build", on: true, tag: "+7% RPS", coldMul: 1.04, warmMul: 0.95, watchMul: 1, rssMul: 0.95 },
        { id: "just", label: "Parallel Justfile verification runner", on: true, tag: "all-cores", coldMul: 0.62, warmMul: 0.55, watchMul: 0.45, rssMul: 0.9 }
      ],
      renderCfg: function(st) {
        var out = ["module github.com/org/gateway", "", "go 1.24"];
        if (st.gotool) {
          out.push("", "tool (", "    github.com/sqlc-dev/sqlc/cmd/sqlc", "    github.com/golangci/golangci-lint/cmd/golangci-lint", ")");
        }
        out.push("", "# Justfile", "check:");
        out.push(st.just
          ? "    go test -race ./... & go tool sqlc vet && wait"
          : "    go test ./... && golangci-lint run");
        return out.join("\n");
      }
    },
    java: {
      file: ".mise.toml + gradle.properties + Arthas",
      base: { cold: 54.0, warm: 9.8, watch: 1950, rss: 2100 },
      flags: [
        { id: "mvnd", label: "mvnd / Gradle Configuration Cache", on: true, tag: "12x warm", coldMul: 0.58, warmMul: 0.09, watchMul: 0.35, rssMul: 0.78 },
        { id: "jbang", label: "jbang + AppCDS single-file scripts", on: true, tag: "&lt;120ms boot", coldMul: 0.92, warmMul: 0.82, watchMul: 0.5, rssMul: 0.88 },
        { id: "arthas", label: "Arthas watch/trace/tt live TUI (0 restarts)", on: true, tag: "0s redeploy", coldMul: 1.0, warmMul: 0.75, watchMul: 0.2, rssMul: 0.95 }
      ],
      renderCfg: function(st) {
        var out = [
          "# .mise.toml — Scoped JDK 25 + Terminal Tooling",
          "[tools]",
          'java = "temurin-25"',
          st.mvnd ? 'mvnd = "2.0.0"' : '# maven = "3.9.9"',
          st.jbang ? 'jbang = "latest"' : '# jbang disabled',
          "",
          "# Build & Live TUI Triage:",
          st.mvnd ? "$ mvnd test-compile  # ~620ms via warm daemon" : "$ mvn test-compile   # ~7.8s cold JVM"
        ];
        if (st.arthas) {
          out.push("$ as.sh --select ledger-app -c \"trace com.acme.OrderService * '#cost>20'\"");
        }
        return out.join("\n");
      }
    }
  };

  var cur = "py";

  function update() {
    var s = STACKS[cur];
    var fl = document.getElementById("flagList");
    fl.innerHTML = "";
    var stateMap = {};
    var cold = s.base.cold, warm = s.base.warm, watch = s.base.watch, rss = s.base.rss;

    s.flags.forEach(function(f, idx) {
      stateMap[f.id] = f.on;
      if (f.on) {
        cold *= f.coldMul;
        warm *= f.warmMul;
        watch *= f.watchMul;
        rss *= f.rssMul;
      }
      var d = document.createElement("div");
      d.className = "opt-item";
      d.innerHTML =
        "<span><span class='chk'>[" + (f.on ? "x" : " ") + "]</span>" + f.label + "</span>" +
        "<span style='color:" + (f.on ? "var(--t-green)" : "var(--t-dim)") + "'>" + f.tag + "</span>";
      d.addEventListener("click", function() {
        s.flags[idx].on = !s.flags[idx].on;
        update();
      });
      fl.appendChild(d);
    });

    document.getElementById("fileHeader").textContent = s.file;
    document.getElementById("cfgPreview").textContent = s.renderCfg(stateMap);

    var tr = document.getElementById("telemetryRow");
    var cells = [
      { l: "Cold CI Pipeline", v: cold.toFixed(2) + " s", d: (s.base.cold / cold).toFixed(1) + "x vs legacy" },
      { l: "Warm Local Check", v: warm < 1 ? Math.round(warm * 1000) + " ms" : warm.toFixed(2) + " s", d: warm <= 0.5 ? "Flow preserved" : "Sub-second target" },
      { l: "Incremental LSP/Watch", v: Math.round(watch) + " ms", d: watch <= 50 ? "Sub-50ms instant!" : "Background watch" },
      { l: "Peak Checker RSS", v: Math.round(rss) + " MB", d: Math.round((1 - rss / s.base.rss) * 100) + "% RAM saved" }
    ];
    tr.innerHTML = cells.map(function(c) {
      return "<div class='metric-cell'><div class='m-lbl'>" + c.l + "</div><div class='m-val'>" + c.v + "</div><div class='m-delta'>" + c.d + "</div></div>";
    }).join("");
  }

  document.querySelectorAll("#stackTabs .tab").forEach(function(btn) {
    btn.addEventListener("click", function() {
      document.querySelectorAll("#stackTabs .tab").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      cur = btn.getAttribute("data-stack");
      update();
    });
  });

  document.getElementById("copyCfgBtn").addEventListener("click", function() {
    var txt = document.getElementById("cfgPreview").textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    var b = document.getElementById("copyCfgBtn");
    b.textContent = "Copied!";
    setTimeout(function() { b.textContent = "Copy Snippet"; }, 1100);
  });

  update();
})();
</script>
</body>
</html>
```
