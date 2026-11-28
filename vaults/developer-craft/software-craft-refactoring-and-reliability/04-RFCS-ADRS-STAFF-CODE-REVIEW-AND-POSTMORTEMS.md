# RFCs, ADRs, Staff Code Review & Blameless Postmortems

Senior engineers scale through code they write; Staff and Principal engineers scale through **decisions they clarify**, **one-way doors they catch before merge**, and **structural guardrails they institutionalize after incidents**. In high-velocity organizations—especially where coding agents generate implementation PRs in minutes—written architectural clarity and mechanical incident learning separate resilient platforms from chaos.

---

## 1. Writing Crisp 2-Page RFCs That Force Decisions

Twenty-page design documents rarely fail from too little detail—they fail because critical trade-offs drown in boilerplate, reviewers bike-shed naming in paragraph four, and nobody states what the design **refuses to solve**. A Staff-grade Request for Comments (RFC) fits in **2–3 dense pages** and forces alignment on irreversible constraints *before* implementation begins.

<doc-steps>
<doc-step title="1. Context & Quantitative Envelope (15 lines)">

State the concrete bottleneck with numbers, never vague adjectives: current vs 18-month load ($4{,}200 \to 45{,}000\text{ writes/s}$), p99 latency ceiling ($\le 35\text{ ms}$), durability target ($\text{RPO} = 0$), and infrastructure budget ceiling ($\le \text{USD } 6{,}500/\text{month}$).

</doc-step>
<doc-step title="2. Goals & Explicit Non-Goals (10 lines)">

**Explicit Non-Goals** are the highest-leverage lines in any RFC. Declaring *"Non-Goal: Cross-region active-active synchronous writes (we accept 45s regional failover RTO)"* immediately eliminates 80% of unproductive scope-creep threads.

</doc-step>
<doc-step title="3. Proposed Architecture, Data Invariants & Failure Modes">

Show exact wire schemas, ownership boundaries, state transitions, and what happens when dependencies degrade (network partition, downstream 429s, poison-pill messages, rollback during 50% canary).

</doc-step>
<doc-step title="4. Killed Alternatives Ledger (Mandatory)">

Never present a lone "chosen" design—or strawman alternatives nobody would build. Document **2–3 genuinely viable designs you rejected** and the exact quantitative threshold that killed each one (e.g., *"Killed Postgres `LISTEN/NOTIFY`: fanout saturates single-primary WAL sender above 800 connected pods"*).

</doc-step>
</doc-steps>

---

## 2. Immutable ADRs: Preserving Chesterton's Fence in Git

An **RFC** is a mutable workspace for debating a future change; once decided, its Google Doc or Notion thread quickly rots. An **Architectural Decision Record (ADR)** (`docs/adr/0042-cellular-sharding-by-tenant-id.md`) is a concise, **append-only ledger entry** committed directly inside the repository.

```markdown
# ADR-0042: Partition Stateful Workers by Deterministic Tenant Cell

- **Status**: Accepted (Supersedes ADR-0019) | **Date**: 2026-11-14
- **Context**: Single shared Redis cluster suffered noisy-neighbor Lua script stalls (SEV-2 #418)
  affecting 100% of enterprise tenants when 1 tenant burst 90k req/s.
- **Decision**: Assign every tenant via jump-consistent-hash to 1 of 16 isolated cells (4% max blast radius).
- **Consequences**: Cross-tenant global analytics queries can no longer JOIN live OLTP stores; must
  consume async Iceberg CDC tables (<= 3 min freshness).
- **Invalidation Trigger**: Revisit if single-tenant throughput exceeds 1 cell's 15k write/s ceiling.
```

> [!IMPORTANT]
> **Why ADRs Matter Doubly for AI Agents**: Coding agents routinely refactor "redundant-looking" indirection unless repository docs state the invariant it protects. Never overwrite an obsolete ADR—keep it immutable, mark `Superseded by ADR-0058`, and cite the exact invalidation trigger that changed.

---

## 3. The Staff+ Code Review Pyramid

Human attention is the scarcest resource in software delivery. Enforce a strict **Code Review Pyramid** where lower tiers are 100% automated so human reviewers spend zero seconds acting as flesh-and-blood linters:

| Review Tier | Owner | What Gets Checked | Anti-Pattern to Ban |
| :--- | :--- | :--- | :--- |
| **Tier 3: One-Way Doors & Boundaries** | Staff / Domain Owner | Public APIs, DB migrations, wire compat, module coupling leaks | Approving irreversible schema lock-in because "tests pass" |
| **Tier 2: Failure & Concurrency Physics** | Senior / Staff | Idempotency keys, retry jitter, timeout cascades, lock ordering | Unbounded `Promise.all()`, retries without circuit breakers |
| **Tier 1: Local Logic & Falsifiability** | Peer Engineer | Invariants, resource cleanup, tests that actually fail when broken | Accepting tautological mock assertions |
| **Tier 0: Syntax, Style & Static Rules** | **100% CI / AST Hooks** | Formatting, imports, SQL `lock_timeout` lint, forbidden APIs | **Any human PR comment on style or formatting** |

### Timeout Cascade Inequality to Check on Every RPC Diff

Whenever service $A$ calls service $B$ with timeout $T_B$ and up to $k$ retries, verify that $A$'s upstream deadline $T_A$ satisfies:

$$
T_A > (k + 1) \cdot T_B + \sum_{j=1}^{k} \text{backoff}_j \quad \text{with } \text{retry\_budget} \le 10\% \text{ of baseline QPS}
$$

If $T_A < T_B$, callers hang up and retry while $B$ keeps burning CPU on orphaned requests—turning a brief latency blip into a **metastable retry storm** that refuses to recover even after load drops!

---

## 4. Swiss-Cheese Mechanics & Blameless Postmortems (COE)

In James Reason's **Swiss-Cheese Model**, every safety barrier in production—type checks, staging tests, canary analysis, circuit breakers, regional bulkheads—contains shifting apertures (**latent conditions** such as an unmonitored queue or a shared config template, plus **active triggers** such as a bad deploy).

If $L$ defense layers fail **independently** with aperture probabilities $p_1, p_2, \dots, p_L$, catastrophic penetration probability is tiny:

$$
P_{\text{SEV1}}^{\text{indep}} = \prod_{i=1}^{L} p_i \quad \text{e.g., } (0.10)^5 = 10^{-5}
$$

However, **Common-Mode Coupling**—such as pushing a global feature-flag config to 100% of regions in 200 milliseconds—punches aligned holes through Canary, Rate-Limiting, and Regional Bulkheads simultaneously, collapsing $P_{\text{SEV1}}$ from $10^{-5}$ to **$0.10$ ($10{,}000\times$ worse)**!

### Blameless Postmortems & Action-Item Half-Life Decay

"Human error" is never the conclusion of a postmortem—it is the symptom that an interface made the catastrophic action easy. Evaluate every postmortem remediation by its **reliability half-life** $R(t) = e^{-\lambda t}$:

1. **Human Vigilance / Process Docs ($t_{1/2} \approx 3\text{--}6\text{ weeks}$)**: *"Remind engineers to pass `--limit 500`"* or *"Document gotcha in runbook."* Erodes rapidly via team rotation, pager fatigue, and 03:00 UTC cognitive load.
2. **Detection / Alert Tuning ($t_{1/2} \approx 6\text{--}12\text{ months}$)**: Reduces **MTTR** ($T_{\text{detect}}$), but still permits the outage to strike first.
3. **Mechanical / Structural Invariant ($t_{1/2} \to \infty$)**: Make the dangerous operation uncompilable or blocked by infrastructure—e.g., CLI requires mandatory `--cell` + enforces progressive 30-minute wave bake with automatic SLO-burn abort.

---

## 5. Interactive Blueprint: Sliding Swiss-Cheese Optical Bench

Slide the **5 Defense Plate Phases**, inject **Common-Mode Global Config Coupling** or **6-Month Vigilance Drift**, and compare **Human Runbook Warnings vs Mechanical CI/Runtime Guardrails** against 8 live fault-vector rays.

```html preview title="DWG SCR-04 // Swiss-Cheese Defense Alignment & Action-Item Durability Bench"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: var(--docs-bg, #f8fafc);
    --fg: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #0f172a);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, #cbd5e1);
    --accent: var(--docs-accent, #0284c7);
    --panel: color-mix(in srgb, var(--bg) 92%, var(--fg) 8%);
    --grid: color-mix(in srgb, var(--border) 34%, transparent);
    --ok: #059669;
    --warn: #d97706;
    --danger: #dc2626;
  }
  html.dark, html[data-theme="dark"] {
    --ok: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 14px;
    background-color: var(--bg);
    background-image:
      linear-gradient(to right, var(--grid) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid) 1px, transparent 1px);
    background-size: 20px 20px;
    color: var(--fg);
    font-family: ui-monospace, 'JetBrains Mono', SFMono-Regular, Menlo, monospace;
    font-size: 12px;
  }
  .bench {
    border: 1.5px solid var(--border);
    background: color-mix(in srgb, var(--bg) 95%, transparent);
  }
  .hdr {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 1.5px solid var(--border);
    background: var(--panel);
  }
  .serif { font-family: Georgia, 'Times New Roman', serif; font-size: 16px; font-weight: 700; color: var(--head); }
  .meta { font-size: 10.5px; color: var(--muted); letter-spacing: 0.08em; }
  .actions-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 9px 14px;
    border-bottom: 1px solid var(--border);
    align-items: center;
    justify-content: space-between;
  }
  .btn {
    appearance: none;
    background: transparent;
    border: 1px solid var(--border);
    color: var(--fg);
    font-family: inherit;
    font-size: 11px;
    padding: 4px 8px;
    cursor: pointer;
  }
  .btn.active {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    color: var(--head);
    font-weight: 700;
  }
  .btn.danger-on {
    border-color: var(--danger);
    background: color-mix(in srgb, var(--danger) 15%, transparent);
    color: var(--danger);
    font-weight: 700;
  }
  .sliders-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    border-bottom: 1.5px solid var(--border);
  }
  .p-col {
    padding: 7px 8px;
    border-right: 1px solid var(--border);
    font-size: 10px;
  }
  .p-col:last-child { border-right: none; }
  .p-col label { display: block; color: var(--muted); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-col input { width: 100%; accent-color: var(--accent); }
  .main-grid {
    display: grid;
    grid-template-columns: 1.55fr 1fr;
    border-bottom: 1px solid var(--border);
  }
  @media (max-width: 640px) {
    .main-grid { grid-template-columns: 1fr; }
    .sliders-grid { grid-template-columns: repeat(2, 1fr); }
  }
  .pane { padding: 10px 12px; border-right: 1px solid var(--border); }
  .pane:last-child { border-right: none; }
  .pane-h { font-family: Georgia, 'Times New Roman', serif; font-size: 13px; font-weight: 700; color: var(--head); margin-bottom: 6px; }
  svg { width: 100%; height: auto; display: block; }
  .footer-tel {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 14px;
    background: var(--panel);
    font-size: 11px;
  }
</style>
</head>
<body>
<div class="bench">
  <div class="hdr">
    <div class="serif">Swiss-Cheese Defense Alignment &amp; Remediation Durability Bench</div>
    <div class="meta">DWG NO. SCR-04 // LATENT HOLE ALIGNMENT + HALF-LIFE DECAY</div>
  </div>

  <div class="actions-row">
    <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
      <span style="color:var(--muted);font-size:10.5px;">SCENARIO:</span>
      <button type="button" class="btn" id="btnStagger">Orthogonal Stagger</button>
      <button type="button" class="btn" id="btnDrift">Simulate 6-Mo Drift</button>
      <button type="button" class="btn" id="btnCommon">Common-Mode Global Push</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;" id="remBtns">
      <span style="color:var(--muted);font-size:10.5px;">COE FIX:</span>
      <button type="button" class="btn active" data-rem="wiki">Wiki / Vigilance</button>
      <button type="button" class="btn" data-rem="alert">Paging Alert</button>
      <button type="button" class="btn" data-rem="mech">Mechanical Gate</button>
    </div>
  </div>

  <div class="sliders-grid">
    <div class="p-col"><label>L1: AST/Type Lint</label><input type="range" class="pl-sl" data-idx="0" min="0" max="100" value="18" /></div>
    <div class="p-col"><label>L2: DST + Canary</label><input type="range" class="pl-sl" data-idx="1" min="0" max="100" value="56" /></div>
    <div class="p-col"><label>L3: Load Shedder</label><input type="range" class="pl-sl" data-idx="2" min="0" max="100" value="32" /></div>
    <div class="p-col"><label>L4: Tenant Cell</label><input type="range" class="pl-sl" data-idx="3" min="0" max="100" value="78" /></div>
    <div class="p-col"><label>L5: Auto-Rollback</label><input type="range" class="pl-sl" data-idx="4" min="0" max="100" value="44" /></div>
  </div>

  <div class="main-grid">
    <div class="pane">
      <div class="pane-h">I. 5-Layer Defense Optical Bench (8 Fault-Vector Rays)</div>
      <svg id="svgCheese" viewBox="0 0 420 190"></svg>
    </div>
    <div class="pane">
      <div class="pane-h">II. 12-Month Action-Item Survival R(t) = e<sup>-&lambda;t</sup></div>
      <svg id="svgDecay" viewBox="0 0 260 190"></svg>
    </div>
  </div>

  <div class="footer-tel">
    <div id="penStatus" style="font-weight:700;">--</div>
    <div id="probStatus" style="color:var(--muted);">--</div>
  </div>
</div>

<script>
(function() {
  var offsets = [18, 56, 32, 78, 44];
  var remMode = 'wiki'; // wiki | alert | mech
  var commonMode = false;

  // Base hole centers (normalized 0..160 vertical range) and aperture radius
  var plateDefs = [
    { code: 'L1', name: 'AST Lint',   holes: [28, 108], r: 15 },
    { code: 'L2', name: 'Canary/DST', holes: [44, 124], r: 15 },
    { code: 'L3', name: 'Shedder',    holes: [20, 96],  r: 16 },
    { code: 'L4', name: 'Cell Iso',   holes: [58, 132], r: 14 },
    { code: 'L5', name: 'AutoRevert', holes: [36, 114], r: 14 }
  ];

  var sliders = document.querySelectorAll('.pl-sl');
  sliders.forEach(function(sl) {
    sl.addEventListener('input', function() {
      var idx = parseInt(sl.getAttribute('data-idx'), 10);
      offsets[idx] = parseInt(sl.value, 10);
      commonMode = false;
      document.getElementById('btnCommon').classList.remove('danger-on');
      render();
    });
  });

  document.getElementById('btnStagger').addEventListener('click', function() {
    offsets = [14, 58, 29, 82, 45];
    commonMode = false;
    document.getElementById('btnCommon').classList.remove('danger-on');
    syncSliders();
    render();
  });

  document.getElementById('btnDrift').addEventListener('click', function() {
    // Align holes around ray y=86
    offsets = [56, 40, 64, 26, 48];
    commonMode = false;
    document.getElementById('btnCommon').classList.remove('danger-on');
    syncSliders();
    render();
  });

  document.getElementById('btnCommon').addEventListener('click', function() {
    commonMode = !commonMode;
    this.classList.toggle('danger-on', commonMode);
    if (commonMode) {
      offsets = [50, 50, 50, 50, 50];
      syncSliders();
    }
    render();
  });

  document.querySelectorAll('#remBtns .btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      remMode = btn.getAttribute('data-rem');
      document.querySelectorAll('#remBtns .btn').forEach(function(b) { b.classList.toggle('active', b === btn); });
      render();
    });
  });

  function syncSliders() {
    sliders.forEach(function(sl, i) { sl.value = String(offsets[i]); });
  }

  function getPlateHoles(pIdx) {
    var d = plateDefs[pIdx];
    // Mechanical gate shrinks aperture radius by 65% and seals L1+L4 holes!
    var rScale = remMode === 'mech' ? 0.36 : (remMode === 'alert' ? 0.78 : 1.0);
    var radius = d.r * (commonMode ? 1.35 : rScale);
    if (commonMode) {
      return [{ cy: 76, r: radius }, { cy: 136, r: radius }];
    }
    var shift = (offsets[pIdx] - 50) * 0.85;
    return d.holes.map(function(h) {
      var y = ((h + shift - 18 + 148) % 148) + 18;
      return { cy: y, r: radius };
    });
  }

  function render() {
    var svg = document.getElementById('svgCheese');
    var plateXs = [86, 150, 214, 278, 342];
    var rayYs = [28, 48, 68, 88, 108, 128, 148, 164];
    var topY = 14, botY = 172;

    var allHoles = plateDefs.map(function(_, i) { return getPlateHoles(i); });
    var out = [];

    // Hazard source manifold (left) & Prod target (right)
    out.push('<rect x="8" y="' + topY + '" width="34" height="' + (botY - topY) + '" fill="var(--panel)" stroke="var(--border)"/>');
    out.push('<text x="25" y="96" text-anchor="middle" fill="var(--muted)" font-size="8.5" transform="rotate(-90 25 96)">HAZARD FLUX</text>');

    var penetratedCount = 0;

    // Trace rays first
    rayYs.forEach(function(ry) {
      var stopX = 398;
      var blockedAt = -1;
      for (var p = 0; p < 5; p++) {
        var holes = allHoles[p];
        var passesHole = holes.some(function(h) { return Math.abs(ry - h.cy) < h.r; });
        if (!passesHole) {
          stopX = plateXs[p] - 5;
          blockedAt = p;
          break;
        }
      }
      if (blockedAt === -1) {
        penetratedCount++;
        out.push('<line x1="42" y1="' + ry + '" x2="396" y2="' + ry + '" stroke="var(--danger)" stroke-width="2.3"/>');
        out.push('<circle cx="402" cy="' + ry + '" r="4.5" fill="var(--danger)"/>');
      } else {
        out.push('<line x1="42" y1="' + ry + '" x2="' + stopX + '" y2="' + ry + '" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="3,2" opacity="0.8"/>');
        out.push('<rect x="' + (stopX - 2) + '" y="' + (ry - 3) + '" width="4" height="6" fill="var(--ok)"/>');
      }
    });

    // Draw 5 plates with hole cutouts
    plateXs.forEach(function(px, pIdx) {
      var holes = allHoles[pIdx].slice().sort(function(a, b) { return a.cy - b.cy; });
      var segStart = topY;
      holes.forEach(function(h) {
        var hTop = Math.max(topY, h.cy - h.r);
        var hBot = Math.min(botY, h.cy + h.r);
        if (hTop > segStart) {
          out.push('<rect x="' + (px - 5) + '" y="' + segStart + '" width="10" height="' + (hTop - segStart) + '" fill="var(--panel)" stroke="var(--fg)" stroke-width="1.2"/>');
        }
        // Dashed aperture markers
        out.push('<line x1="' + (px - 5) + '" y1="' + hTop + '" x2="' + (px - 5) + '" y2="' + hBot + '" stroke="var(--warn)" stroke-dasharray="2,2" stroke-width="0.9"/>');
        out.push('<line x1="' + (px + 5) + '" y1="' + hTop + '" x2="' + (px + 5) + '" y2="' + hBot + '" stroke="var(--warn)" stroke-dasharray="2,2" stroke-width="0.9"/>');
        segStart = Math.max(segStart, hBot);
      });
      if (segStart < botY) {
        out.push('<rect x="' + (px - 5) + '" y="' + segStart + '" width="10" height="' + (botY - segStart) + '" fill="var(--panel)" stroke="var(--fg)" stroke-width="1.2"/>');
      }
      out.push('<text x="' + px + '" y="185" text-anchor="middle" fill="var(--head)" font-size="8.5" font-weight="700">' + plateDefs[pIdx].code + '</text>');
    });

    var prodCol = penetratedCount > 0 ? 'var(--danger)' : 'var(--ok)';
    out.push('<rect x="396" y="' + topY + '" width="18" height="' + (botY - topY) + '" fill="none" stroke="' + prodCol + '" stroke-width="1.6"/>');
    out.push('<text x="405" y="96" text-anchor="middle" fill="' + prodCol + '" font-size="8" font-weight="700" transform="rotate(-90 405 96)">PROD SLO</text>');
    svg.innerHTML = out.join('');

    // Status footer
    var penEl = document.getElementById('penStatus');
    if (penetratedCount > 0) {
      penEl.style.color = 'var(--danger)';
      penEl.textContent = 'SEV-1 BREACH: ' + penetratedCount + ' / 8 fault rays aligned across all 5 defense plates!';
    } else {
      penEl.style.color = 'var(--ok)';
      penEl.textContent = 'CONTAINED: 0 / 8 fault rays reached Production (absorbed by staggered defense layers).';
    }

    var pHole = remMode === 'mech' ? 0.035 : (remMode === 'alert' ? 0.11 : 0.18);
    var pJoint = commonMode ? pHole : Math.pow(pHole, 5);
    document.getElementById('probStatus').textContent =
      (commonMode ? 'Common-Mode P(breach) = ' : 'Orthogonal P(breach) = ') +
      (pJoint * 100).toExponential(2) + '% | 6-Mo Control Survival: ' +
      (remMode === 'mech' ? '99.4%' : (remMode === 'alert' ? '68.0%' : '14.2%'));

    drawDecayPlot();
  }

  function drawDecayPlot() {
    var svg = document.getElementById('svgDecay');
    var L = 34, R = 248, T = 14, B = 162;
    var W = R - L, H = B - T;
    var out = [];

    [0, 0.25, 0.5, 0.75, 1.0].forEach(function(v) {
      var y = B - v * H;
      out.push('<line x1="' + L + '" y1="' + y + '" x2="' + R + '" y2="' + y + '" stroke="var(--border)" stroke-dasharray="2,3" stroke-width="0.8"/>');
      out.push('<text x="' + (L - 4) + '" y="' + (y + 3) + '" text-anchor="end" fill="var(--muted)" font-size="8.5">' + Math.round(v * 100) + '%</text>');
    });
    [0, 3, 6, 9, 12].forEach(function(m) {
      var x = L + (m / 12) * W;
      out.push('<text x="' + x + '" y="' + (B + 13) + '" text-anchor="middle" fill="var(--muted)" font-size="8.5">' + m + 'm</text>');
    });
    out.push('<line x1="' + L + '" y1="' + B + '" x2="' + R + '" y2="' + B + '" stroke="var(--fg)" stroke-width="1"/>');
    out.push('<line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + B + '" stroke="var(--fg)" stroke-width="1"/>');

    var curves = [
      { id: 'mech',  lam: 0.008, col: 'var(--ok)',     lbl: 'Mechanical CI/AST' },
      { id: 'alert', lam: 0.065, col: 'var(--warn)',   lbl: 'Paging Alert' },
      { id: 'wiki',  lam: 0.325, col: 'var(--danger)', lbl: 'Wiki / Vigilance' }
    ];

    curves.forEach(function(c) {
      var pts = [];
      for (var m = 0; m <= 12; m += 0.5) {
        var r = Math.exp(-c.lam * m);
        pts.push((L + (m / 12) * W).toFixed(1) + ',' + (B - r * H).toFixed(1));
      }
      var active = (c.id === remMode);
      out.push('<polyline fill="none" stroke="' + c.col + '" stroke-width="' + (active ? 2.5 : 1.2) + '" opacity="' + (active ? 1.0 : 0.45) + '" points="' + pts.join(' ') + '"/>');
    });

    out.push('<text x="' + (R - 2) + '" y="' + (T + 14) + '" text-anchor="end" fill="var(--ok)" font-size="8.5">Mechanical (~99%)</text>');
    out.push('<text x="' + (R - 2) + '" y="' + (T + 56) + '" text-anchor="end" fill="var(--warn)" font-size="8.5">Alert (~46%)</text>');
    out.push('<text x="' + (R - 2) + '" y="' + (B - 10) + '" text-anchor="end" fill="var(--danger)" font-size="8.5">Wiki (~2% at 12m)</text>');
    svg.innerHTML = out.join('');
  }

  render();
})();
</script>
</body>
</html>
```
