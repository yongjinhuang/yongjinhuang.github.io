# Context Engineering, Surgical CLAUDE.md & Progressive Skills

## Context Window Economics & The 40–60% "Context Rot" Cliff

Frontier models in 2027 (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-fable-5-2`) advertise a **1,000,000-token context window**. The single costliest mistake made by engineering teams is treating a 1M-token ceiling like POSIX RAM—assuming an instruction at token 1,400 commands the exact same causal influence when total prompt length is 480,000 tokens as when it is 18,000 tokens.

In practice, practitioners across Anthropic's Engineering team, Armin Ronacher's field logs, and large-scale SWE-bench / enterprise harness telemetry observe a sharp behavioral degradation—**Context Rot**—once an interactive coding session crosses **$40\%\text{ to }60\%$ of working context budget** (or roughly 120K–180K tokens of noisy multi-turn tool transcripts).

### Softmax Attention Dilution Physics

Inside each attention head of a Transformer layer, query vector $q_t \in \mathbb{R}^{d_k}$ at generation step $t$ attends over $N$ preceding tokens with logit scores $s_j = \frac{q_t^\top k_j}{\sqrt{d_k}}$. Suppose token $i^*$ encodes a critical repository invariant from `CLAUDE.md` with score $s_{i^*}$, while $N - 1$ historical tool-output tokens (stale grep dumps, verbose test logs, abandoned code) have scores drawn with mean $\mu_d$ and variance $\sigma_d^2$. By log-normal moment expectation, the attention mass allocated to invariant $i^*$ decays inversely with $N$:

$$\alpha_{i^*}(N) = \frac{e^{s_{i^*}}}{e^{s_{i^*}} + \sum_{j \neq i^*} e^{s_j}} \approx \frac{1}{1 + (N - 1)\exp\left(\mu_d + \frac{1}{2}\sigma_d^2 - s_{i^*}\right)}$$

Simultaneously, the Shannon entropy of the attention distribution grows logarithmically, $H(\alpha) \sim O(\ln N)$, flattening sharp constraint boundaries. Worse still, **stale failed attempts act as adversarial in-context examples**: when turns 4 through 19 contain three broken approaches and 40,000 tokens of stack traces, autoregressive next-token conditioning pulls subsequent edits back toward the vocabulary and structure of those broken attempts.

### Quadratic Multi-Turn Cost & Prefix Cache Fragility

In a stateless Messages API loop over $K$ tool-use turns, let $T_{\text{prefix}}$ be static upfront tokens (`tools` + `system` + `CLAUDE.md`) and $\bar{T}_{\text{turn}}$ be average net tokens appended per turn (tool call + tool result + preserved thinking). Under Anthropic's prefix-match prompt caching (`claude-opus-5-5`: base input **USD 4.00 / 1M**, cache write **USD 5.00 / 1M**, cache read **USD 0.20 / 1M**—a $20\times$ discount on reads), cumulative input spend is:

$$\text{Cost}_{\text{cached}}(K) = \frac{T_{\text{prefix}}}{10^6}\Big(5.00 + 0.20(K - 1)\Big) + \frac{\bar{T}_{\text{turn}}}{10^6}\sum_{t=1}^{K}\Big(5.00 + 0.20(K - t)\Big)$$

If a **silent prefix invalidator** mutates even a single byte near the top of `tools` or `system` on every turn (for instance, injecting `Current timestamp: 2026-11-28T14:03:19Z` into `system` or serializing tool schemas from an unordered hash map), every turn pays full base input price across the entire history:

$$\text{Cost}_{\text{uncached}}(K) = \frac{4.00}{10^6}\left(K \cdot T_{\text{prefix}} + \bar{T}_{\text{turn}}\frac{K(K + 1)}{2}\right)$$

At $T_{\text{prefix}} = 35,000$, $\bar{T}_{\text{turn}} = 4,500$, and $K = 30$ turns, breaking prefix stability inflates input token cost from **USD 0.99** to **USD 12.57** per task ($12.7\times$ cost explosion) while doubling P95 Time-to-First-Token (TTFT).

```html preview title="Context Window Rot, Prompt Cache Prefix & Progressive Skill Disclosure Simulator"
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
    --good: #059669;
    --warn: #d97706;
    --bad: #dc2626;
    --seg-claude: #3b82f6;
    --seg-skills: #8b5cf6;
    --seg-hist: #f59e0b;
    --seg-free: #e2e8f0;
    --grid: #e2e8f0;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117;
      --panel: #161b22;
      --ink: #e6edf3;
      --muted: #8b949e;
      --border: #30363d;
      --accent: #58a6ff;
      --good: #34d399;
      --warn: #fbbf24;
      --bad: #f87171;
      --seg-claude: #3b82f6;
      --seg-skills: #a78bfa;
      --seg-hist: #f59e0b;
      --seg-free: #21262d;
      --grid: #21262d;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117;
    --panel: #161b22;
    --ink: #e6edf3;
    --muted: #8b949e;
    --border: #30363d;
    --accent: #58a6ff;
    --good: #34d399;
    --warn: #fbbf24;
    --bad: #f87171;
    --seg-claude: #3b82f6;
    --seg-skills: #a78bfa;
    --seg-hist: #f59e0b;
    --seg-free: #21262d;
    --grid: #21262d;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 16px 18px; max-width: 980px; margin: 0 auto; }
  .presets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 11px; }
  .btn {
    border: 1px solid var(--border); background: var(--panel); color: var(--ink);
    padding: 5px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .btn:hover { border-color: var(--accent); }
  .btn.active { background: var(--accent); border-color: var(--accent); color: #fff; }
  :root[data-theme="dark"] .btn.active, .dark .btn.active { color: #081018; }
  .grid-ctrl {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
    gap: 10px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 12px; margin-bottom: 10px;
  }
  .ctrl label { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; margin-bottom: 3px; }
  .val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--accent); font-variant-numeric: tabular-nums; }
  input[type="range"] { width: 100%; accent-color: var(--accent); cursor: pointer; }
  .toggles {
    display: flex; flex-wrap: wrap; gap: 12px; background: var(--panel);
    border: 1px solid var(--border); border-radius: 10px; padding: 9px 12px; margin-bottom: 12px;
  }
  .chk { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; cursor: pointer; }
  .chk input { accent-color: var(--accent); cursor: pointer; }
  .bar-panel {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
    padding: 11px 12px; margin-bottom: 12px;
  }
  .bar-head { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; font-size: 12px; font-weight: 600; margin-bottom: 6px; }
  .bar-track {
    position: relative; height: 22px; width: 100%; background: var(--seg-free);
    border-radius: 6px; overflow: hidden; display: flex; border: 1px solid var(--border);
  }
  .seg { height: 100%; transition: width 0.18s ease; }
  .rot-marker {
    position: absolute; top: 0; bottom: 0; left: 45%;
    border-left: 2px dashed var(--bad); pointer-events: none;
  }
  .bar-legend { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 7px; font-size: 11.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .dot { width: 9px; height: 9px; border-radius: 2px; display: inline-block; margin-right: 4px; vertical-align: middle; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin-bottom: 12px; }
  .kpi { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 9px 11px; }
  .kpi-t { font-size: 11px; color: var(--muted); text-transform: uppercase; }
  .kpi-v { font-size: 17.5px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; margin-top: 2px; }
  .kpi-s { font-size: 11px; color: var(--muted); margin-top: 2px; }
  .chart-box { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 11px 12px; }
  svg { width: 100%; height: auto; display: block; }
</style>
</head>
<body>
<div class="wrap">
  <div class="presets">
    <button type="button" class="btn" data-p="bloat">Preset 1: Monolithic Prompt + Timestamp Bug</button>
    <button type="button" class="btn" data-p="mid">Preset 2: Trimmed CLAUDE.md, Eager Docs</button>
    <button type="button" class="btn active" data-p="surgical">Preset 3: 3-Tier Progressive Skills + PEP 723</button>
  </div>

  <div class="grid-ctrl">
    <div class="ctrl">
      <label><span>Root CLAUDE.md Lines</span><span class="val" id="vLines">95</span></label>
      <input type="range" id="rLines" min="30" max="1500" step="15" value="95" />
    </div>
    <div class="ctrl">
      <label><span>Domain Workflows / Skills</span><span class="val" id="vSkills">18</span></label>
      <input type="range" id="rSkills" min="2" max="32" step="1" value="18" />
    </div>
    <div class="ctrl">
      <label><span>Active Turn Count (K)</span><span class="val" id="vTurns">24</span></label>
      <input type="range" id="rTurns" min="2" max="40" step="1" value="24" />
    </div>
  </div>

  <div class="toggles">
    <label class="chk"><input type="checkbox" id="cProg" checked /> Progressive Skill Disclosure (Tier 1 metadata only until needed)</label>
    <label class="chk"><input type="checkbox" id="cPep" checked /> Offload Checks to PEP 723 Scripts (compact stdout)</label>
    <label class="chk"><input type="checkbox" id="cBug" /> Inject Timestamp in System Prompt (breaks prefix cache!)</label>
  </div>

  <div class="bar-panel">
    <div class="bar-head">
      <span>200K Practical Working Context Budget Allocation</span>
      <span id="rotLabel" style="font-family: monospace;">Utilization: 24.1% (Healthy Signal Zone)</span>
    </div>
    <div class="bar-track">
      <div class="seg" id="segClaude" style="background: var(--seg-claude); width: 5%;"></div>
      <div class="seg" id="segSkills" style="background: var(--seg-skills); width: 4%;"></div>
      <div class="seg" id="segHist" style="background: var(--seg-hist); width: 15%;"></div>
      <div class="rot-marker" title="45% Context Rot Cliff (90K working tokens)"></div>
    </div>
    <div class="bar-legend">
      <span><i class="dot" style="background: var(--seg-claude)"></i>CLAUDE.md + System: <strong id="tClaude">0</strong> tok</span>
      <span><i class="dot" style="background: var(--seg-skills)"></i>Skills Loaded: <strong id="tSkills">0</strong> tok</span>
      <span><i class="dot" style="background: var(--seg-hist)"></i>Tool Transcript (K turns): <strong id="tHist">0</strong> tok</span>
      <span style="color: var(--bad); font-weight: 600;">| Dashed Line = 45% Context Rot Cliff (90K tok)</span>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-t">End-of-Session Tokens</div>
      <div class="kpi-v" id="kTok">48.2K</div>
      <div class="kpi-s">Working context footprint</div>
    </div>
    <div class="kpi">
      <div class="kpi-t">Rule Compliance Rate</div>
      <div class="kpi-v" id="kComp">96.4%</div>
      <div class="kpi-s" id="kCompSub">High invariant retention</div>
    </div>
    <div class="kpi">
      <div class="kpi-t">Prefix Cache Hit Ratio</div>
      <div class="kpi-v" id="kCache">91.2%</div>
      <div class="kpi-s" id="kCacheSub">USD 0.20 / 1M cached reads</div>
    </div>
    <div class="kpi">
      <div class="kpi-t">K-Turn Input Spend</div>
      <div class="kpi-v" id="kCost">USD 0.34</div>
      <div class="kpi-s">claude-opus-5-5 input billing</div>
    </div>
  </div>

  <div class="chart-box">
    <svg id="rotSvg" viewBox="0 0 760 185" aria-label="Rule compliance across session turns"></svg>
  </div>
</div>

<script>
(function() {
  var rLines = document.getElementById('rLines');
  var rSkills = document.getElementById('rSkills');
  var rTurns = document.getElementById('rTurns');
  var cProg = document.getElementById('cProg');
  var cPep = document.getElementById('cPep');
  var cBug = document.getElementById('cBug');
  var btns = document.querySelectorAll('.btn[data-p]');

  var presets = {
    bloat:    { lines: 1260, skills: 22, turns: 30, prog: false, pep: false, bug: true },
    mid:      { lines: 210,  skills: 18, turns: 26, prog: false, pep: true,  bug: false },
    surgical: { lines: 95,   skills: 18, turns: 24, prog: true,  pep: true,  bug: false }
  };

  btns.forEach(function(b) {
    b.addEventListener('click', function() {
      var p = presets[b.getAttribute('data-p')];
      rLines.value = p.lines; rSkills.value = p.skills; rTurns.value = p.turns;
      cProg.checked = p.prog; cPep.checked = p.pep; cBug.checked = p.bug;
      btns.forEach(function(x) { x.classList.toggle('active', x === b); });
      update();
    });
  });

  [rLines, rSkills, rTurns, cProg, cPep, cBug].forEach(function(el) {
    el.addEventListener('input', function() {
      btns.forEach(function(x) { x.classList.remove('active'); });
      update();
    });
  });

  function calcAtTurn(t, claudeTok, skillTok, turnDelta, lines) {
    var total = claudeTok + skillTok + t * turnDelta;
    var util = total / 200000;
    var bloatPenalty = Math.max(0, (lines - 140) * 0.014);
    var rotPenalty = util > 0.45 ? Math.pow((util - 0.45) * 100, 1.32) * 0.55 : util * 8;
    var comp = Math.max(24, Math.min(98.5, 99.0 - bloatPenalty - rotPenalty));
    return { total: total, util: util, comp: comp };
  }

  function update() {
    var lines = parseInt(rLines.value, 10);
    var skills = parseInt(rSkills.value, 10);
    var K = parseInt(rTurns.value, 10);
    var prog = cProg.checked;
    var pep = cPep.checked;
    var bug = cBug.checked;

    document.getElementById('vLines').textContent = lines;
    document.getElementById('vSkills').textContent = skills;
    document.getElementById('vTurns').textContent = K;

    var claudeTok = 3200 + lines * 11;
    var skillTok = prog ? (skills * 85 + 2100) : (skills * 2650);
    var turnDelta = pep ? 1450 : 4900;

    var endState = calcAtTurn(K, claudeTok, skillTok, turnDelta, lines);
    var budget = 200000;
    var pClaude = Math.min(100, (claudeTok / budget) * 100);
    var pSkills = Math.min(100 - pClaude, (skillTok / budget) * 100);
    var pHist = Math.min(100 - pClaude - pSkills, ((K * turnDelta) / budget) * 100);

    document.getElementById('segClaude').style.width = pClaude.toFixed(1) + '%';
    document.getElementById('segSkills').style.width = pSkills.toFixed(1) + '%';
    document.getElementById('segHist').style.width = pHist.toFixed(1) + '%';

    document.getElementById('tClaude').textContent = claudeTok.toLocaleString();
    document.getElementById('tSkills').textContent = skillTok.toLocaleString();
    document.getElementById('tHist').textContent = (K * turnDelta).toLocaleString();

    var utilPct = (endState.util * 100).toFixed(1);
    var rotLabel = document.getElementById('rotLabel');
    rotLabel.textContent = 'Utilization: ' + utilPct + '% ' + (endState.util > 0.45 ? '(CONTEXT ROT ZONE!)' : '(Healthy Signal Zone)');
    rotLabel.style.color = endState.util > 0.45 ? 'var(--bad)' : 'var(--good)';

    var prefixTok = claudeTok + skillTok;
    var cost = 0;
    var totalReadTok = 0;
    var totalSentTok = 0;
    for (var i = 1; i <= K; i++) {
      var prevHist = (i - 1) * turnDelta;
      totalSentTok += prefixTok + prevHist + turnDelta;
      if (bug) {
        cost += ((prefixTok + prevHist + turnDelta) / 1e6) * 4.0;
      } else {
        if (i === 1) {
          cost += ((prefixTok + turnDelta) / 1e6) * 5.0;
        } else {
          var cached = prefixTok + prevHist;
          totalReadTok += cached;
          cost += (cached / 1e6) * 0.20 + (turnDelta / 1e6) * 5.0;
        }
      }
    }
    var hitRatio = bug ? 0 : (totalReadTok / Math.max(1, totalSentTok)) * 100;

    document.getElementById('kTok').textContent = (endState.total / 1000).toFixed(1) + 'K';
    var kComp = document.getElementById('kComp');
    kComp.textContent = endState.comp.toFixed(1) + '%';
    kComp.style.color = endState.comp >= 88 ? 'var(--good)' : (endState.comp >= 70 ? 'var(--warn)' : 'var(--bad)');
    document.getElementById('kCompSub').textContent =
      endState.comp >= 88 ? 'Sharp invariant adherence' : 'Run /clear or split subagent!';

    var kCache = document.getElementById('kCache');
    kCache.textContent = hitRatio.toFixed(1) + '%';
    kCache.style.color = bug ? 'var(--bad)' : 'var(--good)';
    document.getElementById('kCacheSub').textContent = bug ? 'BROKEN: Dynamic system timestamp!' : 'Prefix-aligned 0.05x reads';

    var kCost = document.getElementById('kCost');
    kCost.textContent = 'USD ' + cost.toFixed(2);
    kCost.style.color = cost > 3.0 ? 'var(--bad)' : (cost > 1.2 ? 'var(--warn)' : 'var(--good)');

    drawSvg(K, claudeTok, skillTok, turnDelta, lines);
  }

  function drawSvg(maxK, claudeTok, skillTok, turnDelta, lines) {
    var svg = document.getElementById('rotSvg');
    var W = 760, H = 185, padL = 44, padR = 20, padT = 16, padB = 26;
    var pW = W - padL - padR, pH = H - padT - padB;
    function xP(t) { return padL + ((t - 1) / 39) * pW; }
    function yP(c) { return padT + pH - ((c - 20) / 80) * pH; }

    var out = '';
    [20, 40, 60, 80, 100].forEach(function(v) {
      var y = yP(v);
      out += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--grid)" stroke-width="1" />';
      out += '<text x="' + (padL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" fill="var(--muted)" font-size="10" font-family="monospace">' + v + '%</text>';
    });
    for (var t = 1; t <= 40; t += 5) {
      out += '<text x="' + xP(t).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" fill="var(--muted)" font-size="10" font-family="monospace">T' + t + '</text>';
    }

    var pts = [];
    var rotTurn = null;
    for (var k = 1; k <= 40; k++) {
      var st = calcAtTurn(k, claudeTok, skillTok, turnDelta, lines);
      if (rotTurn === null && st.util > 0.45) rotTurn = k;
      pts.push(xP(k).toFixed(1) + ',' + yP(st.comp).toFixed(1));
    }
    if (rotTurn !== null) {
      var rx = xP(rotTurn);
      out += '<line x1="' + rx.toFixed(1) + '" y1="' + padT + '" x2="' + rx.toFixed(1) + '" y2="' + (padT + pH) + '" stroke="var(--bad)" stroke-dasharray="4,3" stroke-width="1.5" />';
      out += '<text x="' + Math.min(W - 135, rx + 5).toFixed(1) + '" y="' + (padT + 12) + '" fill="var(--bad)" font-size="10.5" font-weight="700">45% Rot Cliff (T' + rotTurn + ')</text>';
    }
    out += '<polyline fill="none" stroke="var(--accent)" stroke-width="2.6" points="' + pts.join(' ') + '" />';
    var cur = calcAtTurn(maxK, claudeTok, skillTok, turnDelta, lines);
    out += '<circle cx="' + xP(maxK).toFixed(1) + '" cy="' + yP(cur.comp).toFixed(1) + '" r="4.5" fill="var(--good)" stroke="var(--panel)" stroke-width="1.5" />';
    out += '<text x="' + (padL + 6) + '" y="' + (padT + pH - 6) + '" fill="var(--muted)" font-size="11">Curve: Instruction Compliance Probability across Turns T1..T40 (dot = current K)</text>';
    svg.innerHTML = out;
  }

  update();
})();
</script>
</body>
</html>
```

---

## Crafting Surgical, High-Compliance `CLAUDE.md` & `AGENTS.md` Files

Root `CLAUDE.md` (and cross-tool `AGENTS.md`) occupies the highest-leverage—and most abused—real estate in your harness. Because it is injected into **every single session and turn**, every superfluous paragraph acts as permanent attention ballast.

> [!TIP]
> **The Two-Question Deletion Litmus Test**: Before adding a line to root `CLAUDE.md`, ask:
> 1. *Would `claude-opus-5-5` violate this rule if the line were deleted?* (If no—e.g., *"Use descriptive variable names and handle errors cleanly"*—**delete it**.)
> 2. *Does this rule apply to $>70\%$ of tasks across the entire repository?* (If no—e.g., Stripe webhook retry idiosyncrasies—move it to `.claude/rules/billing.md` or an on-demand `SKILL.md`.)

### What Belongs in Root `CLAUDE.md` vs What Must Be Purged

| Category | Anti-Pattern (Bloated `/init` Slop — Purge!) | Practitioner Standard (`< 100` Lines Total) |
| :--- | :--- | :--- |
| **Build & Test Commands** | Listing generic `npm install` or omitting how to run a *single* test file quickly. | Exact fast single-target invocations: `pnpm vitest run src/auth/jwt.test.ts --reporter=dot` (`< 1.5s`). |
| **Directory Trees** | Pasting a 90-line ASCII `tree` output that drifts out of date within two sprints. | 6–10 high-level module responsibility boundaries (`internal/ledger/` owns double-entry invariants; never import `api/` from `ledger/`). |
| **Style & Formatting** | 40 bullet points specifying semicolons, 2-space indent, and import sort order. | **Zero prose lines**—enforce deterministically via `PostToolUse` `biome check --write` or `ruff format` ([Module 02](./02-DETERMINISTIC-HOOKS-SANDBOXING-AND-PERMISSIONS.md)). |
| **Non-Obvious Footguns** | Vague warnings like *"Be careful with database transactions and concurrency."* | Concrete invariant: *"All monetary columns store integer minor units (`bigint`); `SELECT ... FOR UPDATE SKIP LOCKED` is mandatory in `outbox_worker.go`."* |
| **Dated Prompt Cruft** | Legacy 2024–2025 nudges (*"Think step-by-step!"*, *"Take a deep breath, I will tip USD 200"*). | Delete completely; `claude-opus-5-5` runs adaptive thinking natively and over-prescriptive crutches degrade reasoning quality. |

### Production Root `CLAUDE.md` + Path-Scoped `.claude/rules/` Example

Keep root `CLAUDE.md` terse and pair it with glob-scoped rule files so specialized constraints load *only* when matching files are read or edited:

```markdown
# CLAUDE.md (Root — 34 Lines, Loaded Always)

## Fast Verification Commands (Prefer Single-Target Runs)
- Typecheck workspace: `pnpm tsc --build --pretty false`
- Single unit test: `pnpm vitest run <path/to/file.test.ts> --no-coverage`
- Go package test (race detector): `go test -race -run TestName ./internal/ledger/...`

## Non-Negotiable Architectural Invariants
- Monetary amounts are integer minor units (`Brand<bigint, "MinorUnits">`). Never use `number` or `parseFloat` on currency.
- `internal/domain/` has zero I/O dependencies: never import `pgx`, `redis`, or `net/http` inside `internal/domain/`.
- Outbound HTTP requests in `internal/connectors/` must propagate `ctx` via `httpx.NewTracedRequest(ctx, ...)`—never `http.Get`.
- Database schema changes happen exclusively via `db/migrations/*.sql` (`goose`); never mutate existing applied migration files.
```

And place domain-specific invariants inside `.claude/rules/sql-migrations.md`:

```markdown
---
paths:
  - "db/migrations/**/*.sql"
  - "internal/storage/**/*.go"
---
# PostgreSQL Zero-Downtime Migration Rules

1. Every `CREATE INDEX` or `DROP INDEX` MUST use `CONCURRENTLY` alongside `-- +goose NO TRANSACTION`.
2. Never add a `NOT NULL` column without a fast metadata-only `DEFAULT`, or use a two-phase `CHECK (...) NOT VALID` -> `VALIDATE CONSTRAINT` rollout.
3. Verify lock acquisition impact before finishing by running: `uv run scripts/check_pg_locks.py db/migrations/`.
```

---

## Three-Tier Progressive Disclosure via Skills (`SKILL.md`)

While `.claude/rules/` triggers on file globs, **Skills** trigger on *task intent* (deploying a canary, diagnosing a heap leak, authoring a database migration, triaging production Sentry traces). Anthropic's Skills architecture solves the $O(M)$ instruction-scaling bottleneck via three strict disclosure tiers:

```html preview title="Three-Tier Progressive Disclosure via Skills (SKILL.md)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Three-Tier Progressive Disclosure via Skills (SKILL.md)</title>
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
      --motion-total: 1680ms;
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Developer Craft</p>
    <h1>Three-Tier Progressive Disclosure via Skills (SKILL.md)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-context-engineering-claude-md-and-0-title 01-context-engineering-claude-md-and-0-desc">
        <title id="01-context-engineering-claude-md-and-0-title">Three-Tier Progressive Disclosure via Skills (SKILL.md)</title>
        <desc id="01-context-engineering-claude-md-and-0-desc">Steps diagram for Three-Tier Progressive Disclosure via Skills (SKILL.md) illustrating relationships across Tier 1: Always in Context YAML Frontmatter (~80 tok/skill) name + trigger description, Tier 2: Loaded On Demand </desc>
        <defs>
          <pattern id="01-context-engineering-claude-md-and-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-context-engineering-claude-md-and-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-context-engineering-claude-md-and-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-context-engineering-claude-md-and-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-context-engineering-claude-md-and-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-context-engineering-claude-md-and-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="2" data-index="2" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Tier 1: Always in Context">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 1: Always in Context</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">YAML Frontmatter (~80 tok/skill) ·</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">name + trigger description</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Tier 2: Loaded On Demand">
          <text class="dd-txt-accent" data-role="number" data-step="2" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="2" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 2: Loaded On Demand</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SKILL.md (&lt; 350 lines) · Workflow +</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">decision rules</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Tier 3: Zero Prompt Footpr…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 3: Zero Prompt Footpr…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">scripts/*.py (uv run PEP 723) ·</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">references/*.md (selective read)</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

1. **Tier 1 (Routing Index — Always Resident)**: Only `name` and `description` from each `SKILL.md` frontmatter sit in the system prompt (~70–100 tokens per skill). Thirty rich team workflows consume **$< 2,800$ tokens total** instead of $90,000$ tokens! Write descriptions as concrete trigger conditions (*"Use when adding or reviewing PostgreSQL migrations, modifying `db/migrations/`, or debugging lock timeouts"*), never vague slogans.
2. **Tier 2 (Execution Playbook — Loaded Once Triggered)**: `SKILL.md` provides exact step order, edge-case checklists, and command invocations in under 350 lines.
3. **Tier 3 (Out-of-Context Reference & Compute)**: Heavy schema catalogs (`references/billing-events.md`) are read selectively only when needed, and deterministic validation logic lives in executable scripts (`scripts/*.py`) whose source code **never enters the LLM context window**—only their compact 5-line diagnostic output does!

---

## Self-Contained `uv run` PEP 723 Single-File Agent Scripts

One of the highest-signal field patterns popularized by Simon Willison and Armin Ronacher in 2025–2027 is replacing fragile multi-step Bash instructions in `SKILL.md` with **self-contained PEP 723 single-file Python scripts executed via `uv run`**.

Without PEP 723, an agent asked to parse OpenAPI specs, AST-check SQL migrations, or query Parquet traces wastes 4–7 turns fighting broken virtualenvs (`python: command not found`, `ModuleNotFoundError: No module named 'sqlglot'`, polluting global site-packages). With Astral's `uv` and PEP 723 inline metadata:

- Dependencies resolve and cache in `~/.cache/uv` in **$< 80\text{ ms}$** on warm runs with zero repo virtualenv pollution.
- Setting `exclude-newer` pins deterministic dependency resolution across every developer laptop and CI runner.
- Formatting script stdout as **compact, actionable `file:line` diagnostics** with explicit remediation hints lets the agent self-correct in a single turn.

```python
#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = [
#   "sqlglot>=26.0.0",
# ]
# [tool.uv]
# exclude-newer = "2026-10-01T00:00:00Z"
# ///
"""
Deterministic Tier-3 Skill helper: scans SQL migrations for table-locking DDL.
Usage: ./scripts/check_pg_locks.py db/migrations/20261128_add_idx.sql
Exit codes: 0 = safe, 1 = unsafe lock hazard found, 2 = CLI usage error.
"""

from __future__ import annotations

import pathlib
import sys
import sqlglot
from sqlglot import exp


def audit_migration(sql_path: pathlib.Path) -> list[str]:
    raw = sql_path.read_text(encoding="utf-8")
    has_no_tx = "-- +goose NO TRANSACTION" in raw
    findings: list[str] = []

    for idx, stmt in enumerate(sqlglot.parse(raw, read="postgres"), start=1):
        if stmt is None:
            continue
        if isinstance(stmt, exp.Create) and stmt.args.get("kind") == "INDEX":
            if not stmt.args.get("concurrently"):
                findings.append(
                    f"{sql_path}:stmt#{idx} LOCK_HAZARD: CREATE INDEX without CONCURRENTLY "
                    f"blocks writes. Fix: use CREATE INDEX CONCURRENTLY + '-- +goose NO TRANSACTION'."
                )
            elif not has_no_tx:
                findings.append(
                    f"{sql_path}:stmt#{idx} TX_CONFLICT: CONCURRENTLY fails inside a transaction block. "
                    f"Fix: add '-- +goose NO TRANSACTION' at line 1."
                )
    return findings


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print("Usage: check_pg_locks.py <migration.sql [...]>", file=sys.stderr)
        return 2

    all_errors: list[str] = []
    for arg in argv[1:]:
        path = pathlib.Path(arg)
        for target in sorted(path.glob("*.sql")) if path.is_dir() else [path]:
            all_errors.extend(audit_migration(target))

    if all_errors:
        print(f"FAIL ({len(all_errors)} lock hazard(s) detected):")
        for err in all_errors:
            print(f"  - {err}")
        return 1

    print("OK: zero table-locking DDL hazards detected.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
```

---

## Auditing Silent Prompt-Cache Invalidators in Custom Agent Loops

When running your own harness against the Anthropic API, verify that `usage.cache_read_input_tokens` exceeds **85% of total input tokens** past Turn 3. Use this Go canonicalizer pattern to guarantee byte-identical `tools` and `system` prefixes across deploys and turns:

```go
package harness

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"sort"
)

type ToolSpec struct {
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Strict      bool            `json:"strict"`
	InputSchema json.RawMessage `json:"input_schema"`
}

// CanonicalizeTools enforces deterministic lexicographical tool ordering and
// canonical JSON key order (via json.Marshal on decoded map[string]any) so Go's
// randomized map iteration never invalidates Anthropic prompt cache prefixes.
func CanonicalizeTools(tools []ToolSpec) ([]ToolSpec, string, error) {
	out := make([]ToolSpec, len(tools))
	copy(out, tools)
	sort.Slice(out, func(i, j int) bool { return out[i].Name < out[j].Name })

	hasher := sha256.New()
	for i := range out {
		var normalized any
		if err := json.Unmarshal(out[i].InputSchema, &normalized); err != nil {
			return nil, "", fmt.Errorf("tool %s invalid schema: %w", out[i].Name, err)
		}
		canonicalBytes, err := json.Marshal(normalized) // encoding/json sorts map keys alphabetically
		if err != nil {
			return nil, "", err
		}
		out[i].InputSchema = canonicalBytes
		hasher.Write([]byte(out[i].Name))
		hasher.Write(canonicalBytes)
	}
	return out, hex.EncodeToString(hasher.Sum(nil))[:16], nil
}
```

---

## Failure-Mode Postmortem: The 2,400-Line Shared `AGENTS.md`

> [!CAUTION]
> **Incident Summary (`SEV-2` Production Table Lock, Q2 2026)**: A platform engineering org concatenated rules from 11 backend squads into a single 2,410-line corporate `AGENTS.md` (~28,500 tokens). During a routine billing index addition, an agent generated a bare `CREATE INDEX` on a 180M-row `invoices` table, stalling checkout writes for 14 minutes—even though *"Always use `CREATE INDEX CONCURRENTLY`"* was explicitly written at line 1,892 of `AGENTS.md`!

### Why It Failed & How It Was Fixed

1. **Severe Instruction Dilution**: Line 1,892 sat buried between 600 lines of GraphQL naming conventions and 400 lines of Kubernetes Helm label rules. Combined with 115,000 tokens of prior turn history ($u > 65\%$), attention weight on the migration rule dropped below enforcement threshold.
2. **Probabilistic Rule for a Binary Safety Invariant**: Table-locking DDL is a catastrophic binary hazard; relying solely on prose instructions without an AST parser violated defense-in-depth.
3. **Permanent Fix**: Root `CLAUDE.md` was cut from 2,410 lines to **68 lines**; PostgreSQL DDL rules moved into `.claude/rules/sql-migrations.md` + a `db-migration` Skill invoking the PEP 723 `check_pg_locks.py` script above, backed by a deterministic `PostToolUse` hook ([Module 02](./02-DETERMINISTIC-HOOKS-SANDBOXING-AND-PERMISSIONS.md)) that rejects non-concurrent index DDL automatically. Compliance jumped from ~79% in long sessions to **100% deterministic enforcement**.
