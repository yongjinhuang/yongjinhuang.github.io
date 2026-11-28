# High-Signal CLI vs MCP Tool Ergonomics & Token Economics

## The 2026–2027 Practitioner Debate: "Just Give It a Bash CLI!" vs MCP

Few topics generated sharper debate among Staff engineers in 2026–2027—across Armin Ronacher's *"Tools: Code Is All You Need,"* Simon Willison's tool benchmarks, and Anthropic's *"Code Execution with MCP"*—than when to expose capabilities via **standard UNIX CLIs inside `Bash`** versus **Model Context Protocol (MCP) tools**.

In 2025, dozens of vendors auto-generated MCP servers 1:1 from OpenAPI specifications, exposing 60–90 granular REST endpoints per service (`jira_get_issue`, `jira_get_issue_transitions`, `jira_list_project_statuses`, ...). Connecting four such servers to a coding session dumped **55,000 to 80,000 tokens of JSON Schema definitions** into the prompt before the user typed a single word—consuming half the practical working context budget before Turn 1, degrading tool-selection accuracy, and forcing chatty $N+1$ LLM round trips.

By 2027, practitioners converged on a crisp architectural split governed by **token physics, UNIX stream composition, and credential trust boundaries**:

| Evaluation Axis | UNIX CLI + Pipes (`gh`, `jq`, `rg`, `kubectl`) | Naive 1:1 OpenAPI REST-Wrapper MCP | High-Signal Intent-MCP + `ToolSearch` / PTC |
| :--- | :--- | :--- | :--- |
| **Upfront Schema Token Tax** | **$0\text{ tokens}$** (CLI flags live in model pretraining + `--help` on demand). | **$30,000\text{--}80,000\text{ tokens}$** loaded eagerly on every session. | **$< 1,500\text{ tokens}$** via `defer_loading: true` + BM25 `ToolSearch`. |
| **In-Flight Payload Filtering** | **Native OS pipes** (`gh api ... \| jq '.[] \| {id, state}'`). | **None**—raw 45 KB JSON with 80 null fields lands directly in `messages[]`. | **Server-side compact Markdown** or filtered in **Programmatic Tool Calling (PTC)**. |
| **Credential Isolation** | **Weak inside sandbox**: CLI usually needs `GITHUB_TOKEN` / `KUBECONFIG` in env/disk. | **Strong**: OAuth/mTLS tokens stay inside host MCP process, invisible to `Bash`. | **Strong**: Zero raw credentials in agent sandbox; scoped per-intent RBAC. |
| **Approval & Audit Granularity** | Opaque command string (`bash -c "..."`) requires shell AST heuristics. | Too noisy (approving 8 low-level CRUD calls per user action). | **Exact domain intent** (`promote_canary(service, pct)`) with `strict: true`. |

> [!IMPORTANT]
> **The 2027 Tool Surface Heuristic**: Default to **existing battle-tested CLIs (`git`, `gh`, `rg`, `jq`, `sqlite3`)** and **PEP 723 `uv run` scripts** for local, read-heavy developer workflows where credentials are already scoped to the repo. Promote an operation to a **custom MCP tool** when you need (1) **credential isolation** (the agent must never read raw OAuth/DB secrets), (2) **typed `PreToolUse` human approval gates** on irreversible mutations, or (3) **cross-org remote tool distribution** without local binary installation.

---

## First-Principles Math of Schema Tax, `ToolSearch` & Programmatic Calling

Consider an investigative debugging task requiring $K$ service queries across an ecosystem of $M$ tools (mean JSON Schema footprint $\bar{s}_{\text{schema}} \approx 580\text{ tokens/tool}$), where each raw API endpoint returns $\bar{P}_{\text{raw}}$ tokens of JSON, of which only $\rho \in (0.03, 0.15)$ is relevant signal ($\bar{P}_{\text{compact}} = \rho \bar{P}_{\text{raw}}$).

1. **Naive Eager REST-Wrapper MCP** ($K$ sequential LLM turns, all $M$ schemas loaded upfront, raw JSON returned to context):
   $$T_{\text{in, eager}}(K) = K \cdot M \bar{s}_{\text{schema}} + \bar{P}_{\text{raw}} \frac{K(K + 1)}{2}$$
2. **Deferred BM25 `ToolSearch` + Intent-Level Compact MCP** (1 search turn loads $k \ll M$ coarse tools; intent bundling collapses $K$ CRUD calls into $K' = \lceil K / 3 \rceil$ compact responses):
   $$T_{\text{in, deferred}}(K') = (K' + 1) T_{\text{stub}} + K' \cdot k \bar{s}_{\text{schema}} + \rho \bar{P}_{\text{raw}} \frac{K'(K' + 1)}{2}$$
   Crucially, Anthropic's `tool_search_tool_bm25_20251119` **appends** discovered schemas at the conversation tail rather than mutating the top-level `tools` array—preserving 100% of your prompt cache prefix!
3. **Programmatic Tool Calling (`code_execution_20260120` + `allowed_callers`)**: Claude writes a single Python orchestration block inside Anthropic's code execution container. Tool results return to the **Python interpreter's RAM**, *not* the LLM context window; only filtered `stdout` ($\approx 400\text{ tokens}$) enters `messages[]` in **1 model round trip**!

```html preview title="Naive REST-Wrapper MCP vs Deferred Intent-MCP vs CLI Token & Turn Comparator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --ink: #0f172a;
    --muted: #475569;
    --border: #cbd5e1;
    --accent: #2563eb;
    --c-schema: #ef4444;
    --c-payload: #f59e0b;
    --c-reason: #10b981;
    --good: #059669;
    --bad: #dc2626;
    --warn: #d97706;
    --track: #f1f5f9;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117;
      --panel: #161b22;
      --ink: #e6edf3;
      --muted: #8b949e;
      --border: #30363d;
      --accent: #58a6ff;
      --c-schema: #f87171;
      --c-payload: #fbbf24;
      --c-reason: #34d399;
      --good: #34d399;
      --bad: #f87171;
      --warn: #fbbf24;
      --track: #21262d;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117;
    --panel: #161b22;
    --ink: #e6edf3;
    --muted: #8b949e;
    --border: #30363d;
    --accent: #58a6ff;
    --c-schema: #f87171;
    --c-payload: #fbbf24;
    --c-reason: #34d399;
    --good: #34d399;
    --bad: #f87171;
    --warn: #fbbf24;
    --track: #21262d;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 16px 18px; max-width: 980px; margin: 0 auto; }
  .ctrls {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
    gap: 10px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 12px; margin-bottom: 10px;
  }
  .ctrl label { display: flex; justify-content: space-between; font-weight: 600; font-size: 12px; margin-bottom: 3px; }
  .val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--accent); font-variant-numeric: tabular-nums; }
  input[type="range"] { width: 100%; accent-color: var(--accent); cursor: pointer; }
  .sec-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
    background: var(--panel); border: 1px solid var(--border); border-radius: 9px;
    padding: 8px 12px; margin-bottom: 12px;
  }
  .chk { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; font-size: 12px; cursor: pointer; }
  .chk input { accent-color: var(--accent); cursor: pointer; }
  .leg { display: flex; flex-wrap: wrap; gap: 12px; font-size: 11.5px; color: var(--muted); }
  .sw { width: 10px; height: 10px; border-radius: 2px; display: inline-block; margin-right: 4px; vertical-align: middle; }
  .rows { display: flex; flex-direction: column; gap: 9px; }
  .arch {
    background: var(--panel); border: 1px solid var(--border); border-radius: 9px;
    padding: 10px 12px;
  }
  .arch-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 6px; margin-bottom: 6px; }
  .arch-title { font-weight: 700; font-size: 13px; }
  .arch-stats {
    display: flex; flex-wrap: wrap; gap: 10px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px; font-variant-numeric: tabular-nums;
  }
  .stack-track {
    height: 18px; width: 100%; background: var(--track); border-radius: 5px;
    overflow: hidden; display: flex; border: 1px solid var(--border);
  }
  .s-part { height: 100%; transition: width 0.18s ease; }
  .arch-foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; font-size: 11px; color: var(--muted); margin-top: 5px; }
  .badge { padding: 1px 6px; border-radius: 4px; font-weight: 700; font-size: 10.5px; font-family: monospace; }
</style>
</head>
<body>
<div class="wrap">
  <div class="ctrls">
    <div class="ctrl">
      <label><span>Connected Tool Catalog (M)</span><span class="val" id="vTools">85 tools</span></label>
      <input type="range" id="rTools" min="12" max="160" step="4" value="85" />
    </div>
    <div class="ctrl">
      <label><span>API Data Lookups per Task (K)</span><span class="val" id="vSteps">6 calls</span></label>
      <input type="range" id="rSteps" min="1" max="12" step="1" value="6" />
    </div>
    <div class="ctrl">
      <label><span>Raw API Response Payload</span><span class="val" id="vKb">18 KB</span></label>
      <input type="range" id="rKb" min="2" max="50" step="2" value="18" />
    </div>
  </div>

  <div class="sec-bar">
    <label class="chk">
      <input type="checkbox" id="cZeroTrust" checked />
      Require Zero-Trust Secret Isolation (Forbid raw OAuth / DB credentials in Bash env)
    </label>
    <div class="leg">
      <span><i class="sw" style="background:var(--c-schema)"></i>Upfront Schema Tax</span>
      <span><i class="sw" style="background:var(--c-payload)"></i>Tool Result Payload</span>
      <span><i class="sw" style="background:var(--c-reason)"></i>Reasoning & Code Output</span>
    </div>
  </div>

  <div class="rows" id="archRows"></div>
</div>

<script>
(function() {
  var rTools = document.getElementById('rTools');
  var rSteps = document.getElementById('rSteps');
  var rKb = document.getElementById('rKb');
  var cZero = document.getElementById('cZeroTrust');

  [rTools, rSteps, rKb, cZero].forEach(function(el) {
    el.addEventListener('input', render);
  });

  function render() {
    var M = parseInt(rTools.value, 10);
    var K = parseInt(rSteps.value, 10);
    var kb = parseInt(rKb.value, 10);
    var zeroTrust = cZero.checked;

    document.getElementById('vTools').textContent = M + ' tools';
    document.getElementById('vSteps').textContent = K + ' calls';
    document.getElementById('vKb').textContent = kb + ' KB';

    var rawTokPerCall = kb * 290;
    var schemaPerTool = 580;

    // 1. Naive Eager REST-MCP
    var naiveSchema = M * schemaPerTool;
    var naivePayload = K * rawTokPerCall;
    var naiveReason = K * 950;
    var naiveTotal = naiveSchema + naivePayload + naiveReason;
    var naiveTurns = K + 1;
    var naiveAcc = Math.max(54, 97 - M * 0.22 - (naivePayload > 60000 ? 12 : 0));
    var naiveCost = (naiveSchema * 5 + naiveSchema * (K) * 0.20 + naivePayload * ((K + 1) / 2) * 1.1) / 1e6 + (naiveReason * 20) / 1e6;

    // 2. Deferred BM25 + Intent-MCP
    var intentCalls = Math.max(1, Math.ceil(K / 3));
    var defSchema = 650 + Math.min(M, 3) * 480;
    var defPayload = intentCalls * Math.round(rawTokPerCall * 0.11);
    var defReason = (intentCalls + 1) * 850;
    var defTotal = defSchema + defPayload + defReason;
    var defTurns = intentCalls + 2;
    var defAcc = 95.5;
    var defCost = ((defSchema + defPayload) * 4.2 + defReason * 20) / 1e6;

    // 3. Programmatic Tool Calling (PTC)
    var ptcSchema = 900 + Math.min(M, 4) * 480;
    var ptcPayload = 480; // Filtered in code_execution RAM!
    var ptcReason = 1950;
    var ptcTotal = ptcSchema + ptcPayload + ptcReason;
    var ptcTurns = 2;
    var ptcAcc = 96.8;
    var ptcCost = ((ptcSchema + ptcPayload) * 4.2 + ptcReason * 20) / 1e6;

    // 4. Bash CLI + jq Pipes
    var cliSchema = 350;
    var cliPayload = Math.max(1, Math.ceil(K / 2)) * Math.round(rawTokPerCall * 0.08);
    var cliReason = Math.max(1, Math.ceil(K / 2)) * 820;
    var cliTotal = cliSchema + cliPayload + cliReason;
    var cliTurns = Math.max(2, Math.ceil(K / 2) + 1);
    var cliAcc = 96.2;
    var cliCost = ((cliSchema + cliPayload) * 4.2 + cliReason * 20) / 1e6;

    var maxTok = Math.max(naiveTotal, 40000);

    var items = [
      {
        name: '1. Naive 1:1 OpenAPI REST-Wrapper MCP (Eager Load)',
        s: naiveSchema, p: naivePayload, r: naiveReason, tot: naiveTotal,
        turns: naiveTurns, acc: naiveAcc, cost: naiveCost,
        secOk: true,
        secNote: 'Secrets isolated in MCP host, but context bloats by ' + Math.round(naiveTotal / 1000) + 'K tok!'
      },
      {
        name: '2. Deferred BM25 ToolSearch + Coarse Intent-MCP',
        s: defSchema, p: defPayload, r: defReason, tot: defTotal,
        turns: defTurns, acc: defAcc, cost: defCost,
        secOk: true,
        secNote: 'Recommended for typed approval gates + OAuth secret isolation.'
      },
      {
        name: '3. Programmatic Tool Calling (code_execution + allowed_callers)',
        s: ptcSchema, p: ptcPayload, r: ptcReason, tot: ptcTotal,
        turns: ptcTurns, acc: ptcAcc, cost: ptcCost,
        secOk: true,
        secNote: 'Filters ' + (K * kb) + ' KB in Python RAM; only ~480 tok summary enters LLM context!'
      },
      {
        name: '4. Local UNIX CLI + jq / rg Pipes (Bash)',
        s: cliSchema, p: cliPayload, r: cliReason, tot: cliTotal,
        turns: cliTurns, acc: cliAcc, cost: cliCost,
        secOk: !zeroTrust,
        secNote: zeroTrust
          ? 'BLOCKED BY POLICY: Requires raw API token in sandbox env (use egress proxy or Intent-MCP).'
          : 'Fastest zero-schema option for trusted local repos (git, gh, jq, sqlite3).'
      }
    ];

    document.getElementById('archRows').innerHTML = items.map(function(it) {
      var ws = ((it.s / maxTok) * 100).toFixed(1);
      var wp = ((it.p / maxTok) * 100).toFixed(1);
      var wr = ((it.r / maxTok) * 100).toFixed(1);
      var secBadge = it.secOk
        ? '<span class="badge" style="background:rgba(16,185,129,0.14);color:var(--good);">AUTH SAFE</span>'
        : '<span class="badge" style="background:rgba(239,68,68,0.15);color:var(--bad);">TOKEN EXPOSED</span>';
      return '<div class="arch" style="' + (!it.secOk ? 'opacity:0.78;border-color:var(--bad);' : '') + '">' +
        '<div class="arch-top">' +
          '<span class="arch-title">' + it.name + '</span>' +
          '<div class="arch-stats">' +
            '<span>Context: <strong>' + (it.tot / 1000).toFixed(1) + 'K tok</strong></span>' +
            '<span>Turns: <strong>' + it.turns + '</strong></span>' +
            '<span>Tool Acc: <strong>' + it.acc.toFixed(1) + '%</strong></span>' +
            '<span>Est: <strong>USD ' + it.cost.toFixed(3) + '</strong></span>' +
            secBadge +
          '</div>' +
        '</div>' +
        '<div class="stack-track">' +
          '<div class="s-part" style="background:var(--c-schema);width:' + ws + '%" title="Schema tokens"></div>' +
          '<div class="s-part" style="background:var(--c-payload);width:' + wp + '%" title="Payload tokens"></div>' +
          '<div class="s-part" style="background:var(--c-reason);width:' + wr + '%" title="Reasoning tokens"></div>' +
        '</div>' +
        '<div class="arch-foot">' +
          '<span>Schema: ' + it.s.toLocaleString() + ' | Payload: ' + it.p.toLocaleString() + ' | Reasoning: ' + it.r.toLocaleString() + ' tok</span>' +
          '<span>' + it.secNote + '</span>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  render();
})();
</script>
</body>
</html>
```

---

## Five Practitioner Laws for High-Signal Custom MCP Tools

When an operation crosses a security or credential boundary and genuinely belongs in an MCP server rather than a shell CLI, engineer every tool definition around **LLM ergonomics**, not microservice symmetry:

### 1. Bundle Around Agent Intent, Never 1:1 REST CRUD
Do not ship separate `get_build_id`, `list_build_jobs`, `get_job_steps`, and `download_step_log` tools that force 4 sequential model round trips. Ship a single intent-aligned `inspect_ci_failure(pr_number, tail_lines=80)` tool that performs the N+1 fan-out concurrently in Go or TypeScript and returns only the failing job step and relevant traceback lines.

### 2. Return Token-Dense Markdown / TSV Envelopes With Explicit Truncation Hints
REST APIs return nested JSON stuffed with 36-character UUIDs, avatar URLs, permissions bitmasks, and HAL `_links`. Strip decorative fields before returning `tool_result` and enforce a hard character ceiling (e.g., `6,000 chars`) with an actionable continuation instruction:

```text
PR #482 ("Refactor settlement retry queue") — State: OPEN | CI: FAILING (1/9 jobs)
Failing Job: integration-postgres (exit 1, duration 41s)
--- Last 12 error lines (filtered from 3,840 total log lines) ---
internal/ledger/outbox_test.go:118: deadlock detected (SQLSTATE 40P01)
FAIL github.com/acme/pay/internal/ledger 4.219s
[Truncated 3,828 passing log lines. Pass job_id="99182" and grep_pattern="..." to inspect raw logs.]
```

### 3. Engineer Self-Recovery Error Messages (`is_error: true`)
Never bubble raw `HTTP 400: Invalid parameter 'env'` back to the agent—opaque errors trigger 3–5 blind retry guesses. Return valid candidates and exact corrective syntax inside the error payload:

```text
Invalid environment "prod-us". Allowed values for service "checkout-api" are:
["staging-us-east", "canary-us-west", "prod-us-west-2"].
Retry with one of those exact strings.
```

### 4. Combine `tool_search_tool_bm25_20251119` With `defer_loading: true` & `strict: true`
When your harness connects more than ~12 tools, mark domain tools `defer_loading: true` and keep only your core workspace tools + the BM25 search tool active upfront.

> [!WARNING]
> **Critical Anthropic API Validation Rule**: Never set `defer_loading: true` on `tool_search_tool_bm25_20251119` itself, and ensure **at least one** tool in `tools[]` is non-deferred—otherwise `POST /v1/messages` rejects the request with `400 invalid_request_error: All tools have defer_loading set`.

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const tools: Anthropic.ToolUnion[] = [
  // 1. Search tool MUST NOT have defer_loading: true
  {
    type: "tool_search_tool_bm25_20251119",
    name: "tool_search_tool_bm25",
  },
  // 2. Core high-frequency tool kept active upfront
  {
    name: "run_sandboxed_test",
    description: "Execute a single test target inside the local Bubblewrap sandbox.",
    strict: true,
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Repo-relative test file path" },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  // 3. Specialized enterprise MCP-backed tools deferred until discovered on demand!
  {
    name: "sentry_triage_regression",
    description:
      "Fetch deduplicated stack trace, release commit suspect, and affected tenant count for a Sentry issue.",
    defer_loading: true,
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        issue_short_id: { type: "string", description: "e.g. PAY-4821" },
        environment: { type: "string", enum: ["staging", "canary", "prod"] },
      },
      required: ["issue_short_id", "environment"],
      additionalProperties: false,
    },
  },
];

export async function investigateIncident(prompt: string) {
  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive", display: "summarized" },
    output_config: { effort: "high" },
    cache_control: { type: "ephemeral" },
    tools,
    messages: [{ role: "user", content: prompt }],
  });
  return stream.finalMessage();
}
```

### 5. Use Programmatic Tool Calling (`allowed_callers`) for Bulk Fan-Out
When an investigation genuinely needs to inspect 25 paginated shards or correlate 40 deployment records, attach `code_execution_20260120` alongside `allowed_callers: ["code_execution_20260120"]` on your read-only data tool (note: omit `strict: true` on tools participating in programmatic calling per API compatibility rules):

```python
import anthropic

client = anthropic.Anthropic()

tools = [
    {"type": "code_execution_20260120", "name": "code_execution"},
    {
        "name": "query_canary_metrics",
        "description": "Return p99 latency and 5xx counts for a regional shard as JSON.",
        "allowed_callers": ["code_execution_20260120"],
        "input_schema": {
            "type": "object",
            "properties": {"shard_id": {"type": "string"}},
            "required": ["shard_id"],
        },
    },
]
# Claude writes a Python loop inside code_execution that calls query_canary_metrics()
# across all 24 shards, computes z-scores in Python memory, and prints only the 2 outliers!
```

---

## Failure-Mode Postmortem: The 74,000-Token Enterprise MCP Startup Tax

> [!CAUTION]
> **Incident Summary (`SEV-3` Developer Productivity & Cost Spike, Q3 2026)**: An internal developer-experience team pre-configured every engineer's IDE/CLI profile with five corporate MCP servers (GitHub Full, Jira OpenAPI, Confluence, Datadog 82-tool suite, and PagerDuty)—totalling **194 eagerly loaded tools** (~74,200 schema tokens).

### Root Causes & Measured Fix

1. **Silent Prompt Cache Thrashing**: One internal MCP server dynamically regenerated its tool descriptions at startup with the user's current Kubernetes namespace and OAuth token expiry timestamp—invalidating the 74,200-token `tools` cache prefix every 15 minutes across 320 engineers and driving monthly API spend from **USD 9,400** to **USD 68,000**.
2. **Tool Confusion Between Overlapping Verbs**: With 14 separate search tools (`jira_search`, `confluence_cql_search`, `datadog_log_search`, `github_code_search`), agents invoked the wrong search surface on 23% of first turns.
3. **Architectural Fix**: Replaced GitHub read operations with local `gh` + `jq` inside Seatbelt sandboxes, enabled `defer_loading: true` (`ToolSearch`) across all remaining MCP servers, collapsed Datadog's 82 REST wrappers into **4 intent-level compact tools**, and froze deterministic tool schemas. Upfront token footprint plunged from **74,200 tokens to 1,850 tokens ($-97.5\%$)**, and first-turn tool accuracy rose from 77% to **96.4%**.
