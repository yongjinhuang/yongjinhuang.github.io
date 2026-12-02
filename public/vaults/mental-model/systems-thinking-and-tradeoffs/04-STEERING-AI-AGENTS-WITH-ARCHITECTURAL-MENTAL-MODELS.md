# Turning Mental Models into Agent Prompts, Types & Harnesses

> [!TIP]
> **Mental Model Thesis**: An AI coding agent is a high-velocity stochastic compiler over your specification: feed it a vague vibe, and it will synthesize the median GitHub race condition at a thousand tokens per second. In the post-syntax era, human leverage shifts from typing control flow to reifying **irreducible invariants** across canonical prompts, algebraic types, and deterministic verification harnesses.

---

## 1. Why Vibe Prompts Drift Into Production Landmines

Ask an unguided coding agent for a "wallet endpoint," and its autoregressive weights gravitate toward tutorial-grade happy paths—mutable floating-point columns, unguarded `READ COMMITTED` reads, and retry handlers that silently double-charge on network timeouts. Syntax compiles on the first try, unit tests paper over concurrency seams, and six weeks later a thundering herd pushes balances out of lockstep.

Mental models compress a combinatorial explosion of failure states into **four or five canonical nouns**. Naming *double-entry immutable ledger*, *idempotent mutation key*, or *commutative CRDT op-log* collapses ambiguous probability mass before a single token of implementation is emitted—and pairing that vocabulary with algebraic types and deterministic hooks turns probabilistic generation into verifiable engineering.

```mermaid
flowchart TB
    MM["Human Mental Model (Conservation Laws & Pareto Coordinates)"]
    MM --> PR["Invariant Prompt Spec (Canonical Nouns + Explicit Non-Goals)"]
    MM --> TY["Algebraic Domain Types (Illegal States Unrepresentable)"]
    MM --> VH["Deterministic Harness (Property Tests + AST Lint + Hooks)"]

    PR --> AG["AI Coding Agent (High-Velocity Candidate Synthesis)"]
    TY --> AG

    AG --> GATE{"Compiler + Property Test + Hook Gate"}
    VH --> GATE

    GATE -->|"Violation: Counterexample & Diagnostics"| AG
    GATE -->|"All Invariants Hold"| PROD["Production-Safe Module (Bounded Blast Radius)"]
```

---

## 2. Live Studio: Prompt-to-Architecture Trajectory Simulator

Select any of three real engineering tasks below, then toggle between the **Vibe Prompt** and the **Mental-Model Prompt** (side by side) to watch how stochastic agent rollouts propagate through state space—either detonating red production landmines or locking onto a narrow emerald manifold guarded by **Types + Property Tests + Hooks**.

```html preview title="Prompt-to-Architecture Trajectory Simulator: Vibe Prompt vs Mental-Model Specification"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-stage: #f1f5f9;
    --bg-elev: #ffffff;
    --fg-main: #0f172a;
    --fg-muted: #64748b;
    --border-col: #cbd5e1;
    --vibe-col: #e11d48;
    --vibe-soft: rgba(225, 29, 72, 0.10);
    --spec-col: #059669;
    --spec-soft: rgba(16, 185, 129, 0.11);
    --gate-col: #0284c7;
    --canvas-bg: #ffffff;
    --grid-col: rgba(148, 163, 184, 0.20);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0b1120;
      --bg-stage: #070d19;
      --bg-elev: #111827;
      --fg-main: #f1f5f9;
      --fg-muted: #94a3b8;
      --border-col: #1e293b;
      --vibe-col: #fb7185;
      --vibe-soft: rgba(244, 63, 94, 0.13);
      --spec-col: #34d399;
      --spec-soft: rgba(16, 185, 129, 0.14);
      --gate-col: #38bdf8;
      --canvas-bg: #070d19;
      --grid-col: rgba(148, 163, 184, 0.12);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0b1120;
    --bg-stage: #070d19;
    --bg-elev: #111827;
    --fg-main: #f1f5f9;
    --fg-muted: #94a3b8;
    --border-col: #1e293b;
    --vibe-col: #fb7185;
    --vibe-soft: rgba(244, 63, 94, 0.13);
    --spec-col: #34d399;
    --spec-soft: rgba(16, 185, 129, 0.14);
    --gate-col: #38bdf8;
    --canvas-bg: #070d19;
    --grid-col: rgba(148, 163, 184, 0.12);
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 2px;
  }

  .studio {
    background: var(--bg-card);
    border: 1px solid var(--border-col);
    border-radius: 14px;
    overflow: hidden;
  }

  .topbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    background: var(--bg-stage);
    border-bottom: 1px solid var(--border-col);
  }

  .task-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .task-btn, .burst-btn {
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-col);
    background: var(--bg-elev);
    color: var(--fg-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .task-btn:hover, .burst-btn:hover { color: var(--fg-main); }
  .task-btn.active {
    background: var(--gate-col);
    border-color: var(--gate-col);
    color: #ffffff;
  }
  :root[data-theme="dark"] .task-btn.active, .dark .task-btn.active {
    color: #04111f;
  }
  .burst-btn {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: var(--fg-main);
  }

  .prompt-duel {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    padding: 11px 12px 0;
  }
  @media (max-width: 640px) {
    .prompt-duel { grid-template-columns: 1fr; }
  }

  .p-card {
    text-align: left;
    padding: 9px 11px;
    border-radius: 10px;
    border: 1.5px solid var(--border-col);
    background: var(--bg-elev);
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .p-card.vibe.selected {
    border-color: var(--vibe-col);
    background: var(--vibe-soft);
  }
  .p-card.spec.selected {
    border-color: var(--spec-col);
    background: var(--spec-soft);
  }
  .p-tag {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 4px;
  }
  .p-card.vibe .p-tag { color: var(--vibe-col); }
  .p-card.spec .p-tag { color: var(--spec-col); }
  .p-quote {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    line-height: 1.4;
    color: var(--fg-main);
  }

  .canvas-box {
    margin: 10px 12px;
    border-radius: 11px;
    border: 1px solid var(--border-col);
    background: var(--canvas-bg);
    overflow: hidden;
    position: relative;
  }
  canvas {
    display: block;
    width: 100%;
    height: 258px;
  }

  .hud-strip {
    display: grid;
    grid-template-columns: 1.3fr 1fr 0.8fr;
    gap: 8px;
    padding: 9px 12px 11px;
    border-top: 1px solid var(--border-col);
    background: var(--bg-stage);
    font-size: 11.5px;
  }
  @media (max-width: 640px) {
    .hud-strip { grid-template-columns: 1fr; }
  }
  .hud-cell {
    background: var(--bg-elev);
    border: 1px solid var(--border-col);
    border-radius: 8px;
    padding: 6px 9px;
  }
  .hud-lbl {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--fg-muted);
    margin-bottom: 2px;
  }
  .hud-val {
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
  }
</style>
</head>
<body>
<div class="studio">
  <div class="topbar">
    <div class="task-tabs" id="taskTabs">
      <button type="button" class="task-btn active" data-task="wallet">1. Build a Wallet API</button>
      <button type="button" class="task-btn" data-task="search">2. Add Real-Time Search</button>
      <button type="button" class="task-btn" data-task="sync">3. Sync Offline Notes</button>
    </div>
    <button type="button" class="burst-btn" id="burstBtn">↻ Spawn 16 Rollouts</button>
  </div>

  <div class="prompt-duel">
    <button type="button" class="p-card vibe selected" id="btnVibe">
      <div class="p-tag"><span>● Vibe Prompt (High Entropy)</span><span id="vibeState">ACTIVE</span></div>
      <div class="p-quote" id="vibeText"></div>
    </button>
    <button type="button" class="p-card spec" id="btnSpec">
      <div class="p-tag"><span>◆ Mental-Model Spec (Guarded Manifold)</span><span id="specState">Click to Engage</span></div>
      <div class="p-quote" id="specText"></div>
    </button>
  </div>

  <div class="canvas-box">
    <canvas id="simCanvas" width="760" height="258"></canvas>
  </div>

  <div class="hud-strip">
    <div class="hud-cell">
      <div class="hud-lbl">Active Verification Harness</div>
      <div class="hud-val" id="hudGates"></div>
    </div>
    <div class="hud-cell">
      <div class="hud-lbl">Primary Failure Seam</div>
      <div class="hud-val" id="hudSeam"></div>
    </div>
    <div class="hud-cell">
      <div class="hud-lbl">Rollout Survival Rate</div>
      <div class="hud-val" id="hudRate"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var TASKS = {
    wallet: {
      vibe: '"Make a user balance endpoint that adds or deducts funds."',
      spec: '"Double-entry immutable ledger + integer minor units + idempotency key + SELECT FOR UPDATE."',
      gates: "Branded Cents Type · Ledger Zero-Sum Property Test · No-Float Lint Hook",
      vibeGates: "Happy-Path HTTP 200 Mock Test Only",
      seam: "Concurrent Debit Race & Retry Double-Charge",
      mines: [
        { rx: 0.34, ry: 0.23, label: "Double-Spend Race" },
        { rx: 0.56, ry: 0.79, label: "Retry Duplicate Debit" },
        { rx: 0.75, ry: 0.25, label: "IEEE-754 Float Drift" }
      ]
    },
    search: {
      vibe: '"Add live search results that update as the user types."',
      spec: '"AbortController token cancellation + monotonic requestSeq guard + bounded concurrency backpressure."',
      gates: "Discriminated Async State · Out-of-Order Fuzz Test · Query Limit Hook",
      vibeGates: "Manual Localhost Keystroke Check",
      seam: "Slow Prefix Overwriting Newer Query + DB Herd",
      mines: [
        { rx: 0.35, ry: 0.77, label: "Stale Response Overwrite" },
        { rx: 0.55, ry: 0.22, label: "DB Thundering Herd" },
        { rx: 0.76, ry: 0.75, label: "Unbounded LIKE Scan" }
      ]
    },
    sync: {
      vibe: '"Save notes offline in localStorage and sync when back online."',
      spec: '"Append-only op-log + Hybrid Logical Clock + commutative CRDT merge + idempotent replay."',
      gates: "HLC Timestamp Branded Type · Commutativity Property Test · Schema Migration Check",
      vibeGates: "Single-Tab Online Smoke Test",
      seam: "Last-Write-Wins Wipe & Wall-Clock Skew",
      mines: [
        { rx: 0.36, ry: 0.24, label: "Silent LWW Data Wipe" },
        { rx: 0.57, ry: 0.78, label: "Client Clock Skew Bug" },
        { rx: 0.75, ry: 0.26, label: "Split-Brain ID Collision" }
      ]
    }
  };

  var curTask = "wallet";
  var mode = "vibe"; // "vibe" | "spec"
  var canvas = document.getElementById("simCanvas");
  var ctx = canvas.getContext("2d");

  var agents = [];
  var ripples = [];
  var stats = { landed: 0, crashed: 0 };

  function syncPalette() {
    var cs = getComputedStyle(document.documentElement);
    return {
      bg: cs.getPropertyValue("--canvas-bg").trim() || "#070d19",
      fg: cs.getPropertyValue("--fg-main").trim() || "#f1f5f9",
      muted: cs.getPropertyValue("--fg-muted").trim() || "#94a3b8",
      grid: cs.getPropertyValue("--grid-col").trim() || "rgba(148,163,184,0.15)",
      vibe: cs.getPropertyValue("--vibe-col").trim() || "#fb7185",
      spec: cs.getPropertyValue("--spec-col").trim() || "#34d399",
      gate: cs.getPropertyValue("--gate-col").trim() || "#38bdf8"
    };
  }
  var pal = syncPalette();

  window.addEventListener("message", function(e) {
    if (e.data && e.data.type === "docs-host-theme") {
      setTimeout(function() { pal = syncPalette(); }, 20);
    }
  });
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function() {
      pal = syncPalette();
    });
  }

  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    if (rect.width < 10) return;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnAgent(delayFrames) {
    var h = canvas.getBoundingClientRect().height || 258;
    var cy = h / 2;
    var targetMineIdx = Math.random() < 0.78 ? Math.floor(Math.random() * 3) : -1;
    agents.push({
      x: 54,
      y: cy + (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.5) * 1.9,
      speed: 2.2 + Math.random() * 1.1,
      delay: delayFrames || 0,
      targetMine: targetMineIdx,
      trail: [],
      alive: true,
      deadFrames: 0
    });
  }

  function resetSimulation() {
    agents = [];
    ripples = [];
    stats = { landed: 0, crashed: 0 };
    for (var i = 0; i < 16; i++) {
      spawnAgent(i * 9);
    }
    updateHud();
  }

  function updateHud() {
    var t = TASKS[curTask];
    document.getElementById("vibeText").textContent = t.vibe;
    document.getElementById("specText").textContent = t.spec;
    document.getElementById("btnVibe").classList.toggle("selected", mode === "vibe");
    document.getElementById("btnSpec").classList.toggle("selected", mode === "spec");
    document.getElementById("vibeState").textContent = mode === "vibe" ? "ACTIVE" : "Click to Engage";
    document.getElementById("specState").textContent = mode === "spec" ? "ACTIVE" : "Click to Engage";

    var gatesEl = document.getElementById("hudGates");
    var rateEl = document.getElementById("hudRate");
    document.getElementById("hudSeam").textContent = t.seam;

    if (mode === "vibe") {
      gatesEl.textContent = t.vibeGates;
      gatesEl.style.color = "var(--vibe-col)";
    } else {
      gatesEl.textContent = t.gates;
      gatesEl.style.color = "var(--spec-col)";
    }

    var tot = stats.landed + stats.crashed;
    if (tot === 0) {
      rateEl.textContent = mode === "spec" ? "100% Guarded" : "Sampling...";
    } else {
      var pct = Math.round((stats.landed / tot) * 100);
      rateEl.textContent = pct + "% Safe (" + stats.crashed + " Landmines)";
    }
    rateEl.style.color = mode === "spec" ? "var(--spec-col)" : "var(--vibe-col)";
  }

  var gateLabels = ["Types", "Prop Tests", "AST Hooks"];
  var gateX = [0.28, 0.52, 0.74];

  function tick() {
    var rect = canvas.getBoundingClientRect();
    var W = rect.width || 720;
    var H = rect.height || 258;
    var cy = H / 2;
    var startX = 54;
    var endX = W - 64;
    var t = TASKS[curTask];

    ctx.clearRect(0, 0, W, H);

    // Subtle state-space coordinate grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (var gx = 60; gx < W; gx += 56) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = 32; gy < H; gy += 48) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // Draw cone or emerald manifold
    if (mode === "vibe") {
      ctx.fillStyle = "rgba(244, 63, 94, 0.055)";
      ctx.beginPath();
      ctx.moveTo(startX, cy - 10);
      ctx.lineTo(endX, 14);
      ctx.lineTo(endX, H - 14);
      ctx.lineTo(startX, cy + 10);
      ctx.closePath();
      ctx.fill();
    } else {
      var band = 20;
      ctx.fillStyle = "rgba(16, 185, 129, 0.11)";
      ctx.fillRect(startX, cy - band, endX - startX, band * 2);
      ctx.strokeStyle = pal.spec;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(startX, cy - band); ctx.lineTo(endX, cy - band);
      ctx.moveTo(startX, cy + band); ctx.lineTo(endX, cy + band);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw 3 deterministic guardrail gates
      gateX.forEach(function(rx, idx) {
        var x = startX + (endX - startX) * rx;
        ctx.strokeStyle = pal.gate;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, cy - band - 10);
        ctx.lineTo(x, cy - band + 4);
        ctx.moveTo(x, cy + band - 4);
        ctx.lineTo(x, cy + band + 10);
        ctx.stroke();
        ctx.fillStyle = pal.gate;
        ctx.font = "700 10px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(gateLabels[idx], x, cy - band - 14);
      });
    }

    // Draw red production landmines
    var mines = t.mines.map(function(m) {
      return { x: startX + (endX - startX) * m.rx, y: H * m.ry, label: m.label };
    });
    mines.forEach(function(m) {
      var dimmed = mode === "spec";
      ctx.save();
      ctx.globalAlpha = dimmed ? 0.42 : 0.95;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(244, 63, 94, 0.18)";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = pal.vibe;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.vibe;
      ctx.fill();

      ctx.font = "700 10.5px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = pal.fg;
      var ly = m.y < cy ? m.y - 18 : m.y + 25;
      ctx.fillText("✕ " + m.label, m.x, ly);
      ctx.restore();
    });

    // Update & draw agents
    for (var i = 0; i < agents.length; i++) {
      var a = agents[i];
      if (a.delay > 0) { a.delay--; continue; }

      if (a.alive) {
        a.x += a.speed;
        if (mode === "vibe") {
          if (a.targetMine >= 0) {
            var tm = mines[a.targetMine];
            if (a.x < tm.x + 8) {
              var dy = tm.y - a.y;
              a.vy += dy * 0.0045 + (Math.random() - 0.5) * 0.32;
            }
          } else {
            a.vy += (cy - a.y) * 0.002 + (Math.random() - 0.5) * 0.45;
          }
          a.vy *= 0.94;
          a.y += a.vy;
          a.y = Math.max(16, Math.min(H - 16, a.y));

          // Check landmine collision
          for (var k = 0; k < mines.length; k++) {
            var dx = a.x - mines[k].x;
            var dym = a.y - mines[k].y;
            if (dx * dx + dym * dym < 185) {
              a.alive = false;
              a.deadFrames = 16;
              stats.crashed++;
              ripples.push({ x: mines[k].x, y: mines[k].y, r: 5, maxR: 28, col: pal.vibe });
              updateHud();
              break;
            }
          }
        } else {
          // Guarded manifold: stochastic drift gets clamped & reflected by verification corridor
          a.vy += (Math.random() - 0.5) * 0.75;
          a.y += a.vy;
          var maxOff = 16;
          if (a.y < cy - maxOff) {
            a.y = cy - maxOff;
            a.vy = Math.abs(a.vy) * 0.65;
            ripples.push({ x: a.x, y: a.y, r: 2, maxR: 11, col: pal.gate });
          } else if (a.y > cy + maxOff) {
            a.y = cy + maxOff;
            a.vy = -Math.abs(a.vy) * 0.65;
            ripples.push({ x: a.x, y: a.y, r: 2, maxR: 11, col: pal.gate });
          }
          a.vy += (cy - a.y) * 0.035;
          a.vy *= 0.88;
        }

        a.trail.push({ x: a.x, y: a.y });
        if (a.trail.length > 28) a.trail.shift();

        if (a.alive && a.x >= endX) {
          a.alive = false;
          stats.landed++;
          ripples.push({ x: endX, y: a.y, r: 4, maxR: 20, col: pal.spec });
          updateHud();
          agents.splice(i, 1);
          spawnAgent(6);
          i--;
          continue;
        }
      } else {
        a.deadFrames--;
        if (a.deadFrames <= 0) {
          agents.splice(i, 1);
          spawnAgent(4);
          i--;
          continue;
        }
      }

      // Draw trail
      if (a.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(a.trail[0].x, a.trail[0].y);
        for (var p = 1; p < a.trail.length; p++) {
          ctx.lineTo(a.trail[p].x, a.trail[p].y);
        }
        ctx.strokeStyle = mode === "spec" ? pal.spec : pal.vibe;
        ctx.globalAlpha = a.alive ? 0.45 : 0.45 * (a.deadFrames / 16);
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (a.alive) {
        ctx.beginPath();
        ctx.arc(a.x, a.y, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = mode === "spec" ? pal.spec : pal.vibe;
        ctx.fill();
      }
    }

    // Draw shockwave / deflection ripples
    for (var r = ripples.length - 1; r >= 0; r--) {
      var rp = ripples[r];
      rp.r += 1.25;
      var alpha = Math.max(0, 1 - rp.r / rp.maxR);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = rp.col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (rp.r >= rp.maxR) ripples.splice(r, 1);
    }

    // Origin & Target anchors
    ctx.fillStyle = pal.gate;
    ctx.beginPath(); ctx.arc(startX, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = "700 10.5px -apple-system, sans-serif";
    ctx.fillStyle = pal.fg;
    ctx.textAlign = "left";
    ctx.fillText("Prompt", 12, cy - 13);
    ctx.fillText("Origin", 12, cy + 1);

    ctx.fillStyle = pal.spec;
    ctx.beginPath(); ctx.arc(endX, cy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.fg;
    ctx.textAlign = "right";
    ctx.fillText("Ship-Safe", W - 8, cy - 14);
    ctx.fillText("Manifold", W - 8, cy);

    requestAnimationFrame(tick);
  }

  document.getElementById("btnVibe").addEventListener("click", function() {
    mode = "vibe";
    resetSimulation();
  });
  document.getElementById("btnSpec").addEventListener("click", function() {
    mode = "spec";
    resetSimulation();
  });
  document.getElementById("burstBtn").addEventListener("click", function() {
    resetSimulation();
  });
  document.querySelectorAll("#taskTabs .task-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      document.querySelectorAll("#taskTabs .task-btn").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      curTask = btn.getAttribute("data-task");
      resetSimulation();
    });
  });

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  resetSimulation();
  requestAnimationFrame(tick);
})();
</script>
</body>
</html>
```

---

## 3. Code X-Ray: Mutable Balance Illusion vs. Reified Ledger Type

Prose instructions alone are a leaky abstraction under long-context drift; types and database constraints never forget. Contrast what an unconstrained prompt emits versus what happens when you bake conservation invariants into the domain boundary first:

<tabs>
  <tab title="Vibe Output (Mutable Float & Race Window)">

```typescript
// Compiles cleanly, passes a single-threaded mock test, and loses real money:
export async function withdraw(userId: string, amount: number) {
  const user = await db.users.findUnique({ where: { id: userId } });
  if (user.balance >= amount) { // <- TOCTOU race under concurrent requests!
    await db.users.update({ data: { balance: user.balance - amount } });
  }
}
```

  </tab>
  <tab title="Mental-Model Output (Illegal States Unrepresentable)">

```typescript
type MinorCents = bigint & { readonly __brand: "PositiveMinorCents" };
type IdempotencyKey = string & { readonly __brand: "IdempotencyKey" };

// Single source of truth: append-only zero-sum entry + row lock + dedupe key
export async function postWithdrawal(
  tx: SerializableTx, acctId: AccountId, cents: MinorCents, key: IdempotencyKey
): Promise<LedgerEntry> {
  await tx.lockAccountForUpdate(acctId);
  return tx.appendBalancedPosting({ debit: acctId, credit: HOUSE_VAULT, cents, key });
}
```

  </tab>
</tabs>

| Engineering Domain | Vibe Phrase (High Drift) | Mental-Model Vocabulary | Deterministic Harness Gate |
| :--- | :--- | :--- | :--- |
| **Money & Billing** | `"Track user wallet balance"` | **Double-entry immutable ledger**, integer minor units, idempotency key | Property test: $\sum \text{debits} - \sum \text{credits} \equiv 0$ across random interleavings |
| **Async Search & UI** | `"Fetch live results on input"` | **Monotonic sequence token**, `AbortSignal`, discriminated union state | Fuzz test: slow earlier promise never overwrites newer query state |
| **Distributed Retries** | `"Retry failed RPC calls"` | **Exponential backoff + full jitter**, retry budget, circuit breaker | Deterministic clock sim verifying zero metastable retry amplification |
| **Offline Local Sync** | `"Merge edits when online"` | **Hybrid Logical Clock**, append-only op-log, **commutative** CRDT | Property test: $f(a, b) = f(b, a)$ and $f(f(s, x), x) = f(s, x)$ |

---

## 4. The Four-Stage Closed-Loop Harness

Steering agents reliably in 2027 boils down to **inversion of control**: stop reviewing 800 lines of syntax by eye, and start authoring the narrow funnel that candidate diffs must survive.

<steps>
  <step title="Pin Your Coordinates on the Pareto Frontier">

State explicitly what you are trading away—whether synchronous quorum consistency or edge read speed from [Pareto Frontiers & Trade-Off Triangles](./03-FUNDAMENTAL-TRADEOFF-TRIANGLES-AND-PARETO-CURVES.md)—so the agent does not invent silent compromises under the hood.

  </step>
  <step title="Carve Deep Seams & Branded Domain Types">

Write the 20 lines of `.d.ts` interfaces, branded scalars, and discriminated unions *before* delegating implementation, applying the narrow-waist discipline from [Leaky Abstractions & Deep Modules](./02-LEAKY-ABSTRACTIONS-DEEP-MODULES-AND-SEAM-DESIGN.md).

  </step>
  <step title="Assert Conservation Laws with Property-Based Tests">

One twenty-line `fast-check` or `Hypothesis` invariant—commutativity, idempotence, or zero-sum balance conservation—catches edge cases across ten thousand adversarial schedules that example-based mocks paper over.

  </step>
  <step title="Close the Loop with Deterministic Hooks & AST Gates">

Wire typecheckers, custom lint rules (banning raw `number` currency or unbounded `Promise.all`), and chaos tests into pre-commit hooks so broken candidate diffs bounce back to the agent automatically.

  </step>
</steps>

> [!IMPORTANT]
> **The 2027 Division of Labor**: Let AI agents amortize the mechanical cost of syntax, framework adapters, and boilerplate migrations. Humans own **ontology, invariants, failure boundaries, and taste**—the irreducible mental models that keep software anchored to reality when everything else accelerates.

<cards cols="2">
  <card title="Previous: Pareto Frontiers & Trilemmas" icon="chart" badge="03 · Trade-Offs" href="./03-FUNDAMENTAL-TRADEOFF-TRIANGLES-AND-PARETO-CURVES.md">

Navigate PACELC, RUM storage engines, and Reversibility vs. Blast Radius before locking trade-off coordinates into your agent specification.

  </card>
  <card title="Feedback Loops & Metastable Storms" icon="bolt" badge="01 · Dynamics" href="./01-FEEDBACK-LOOPS-RETRY-STORMS-AND-METASTABLE-FAILURES.md">

Ensure AI-generated retry handlers, autoscalers, and caches never trigger runaway thundering herds under transient overload.

  </card>
  <card title="Leaky Abstractions & Deep Modules" icon="cpu" badge="02 · Boundaries" href="./02-LEAKY-ABSTRACTIONS-DEEP-MODULES-AND-SEAM-DESIGN.md">

Design narrow, high-leverage module seams that bound context window bloat and blast radius for both human teams and coding agents.

  </card>
  <card title="Auditing AI Diffs by Structural Lenses" icon="shield" badge="Code X-Ray" href="../ai-era-code-xray/04-AUDITING-AI-DIFFS-BY-STRUCTURAL-LENSES.md">

Pair proactive invariant harnesses with ninety-second structural pull-request X-ray reviews across state, time, and side-effect seams.

  </card>
</cards>
