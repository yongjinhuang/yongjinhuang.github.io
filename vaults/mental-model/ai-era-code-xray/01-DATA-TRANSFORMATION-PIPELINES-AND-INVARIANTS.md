# Every Program Is a Data Pipeline Guarded by Invariants

> [!IMPORTANT]
> **Mental Model Thesis**: Strip away classes, controllers, and dependency injection, and every program boils down to a pipeline of data transformations—your architecture stands or falls on whether invariants are reified once at the perimeter or re-checked anxiously inside every function.

---

## 1. Imperative Shell, Functional Core

Beginners read code as a tangle of objects messaging each other. Experienced engineers peel back those nouns and see a **refinery**: raw, hostile bytes enter at the edge, narrow into canonical domain values, flow through pure deterministic functions, and emit effects at the exit seam.

When AI agents generate feature code without guidance, they routinely produce **shotgun validation**—scattering `if (!user?.id) return null` and broad `try/catch` blocks across six layers. Those defensive checks masquerade as safety while actually papering over a fatal flaw: downstream functions still cannot trust their inputs, so `null`, `NaN`, and negative quantities leak deeper until calculations silently corrupt or grind to a halt.

<figure>
  <svg viewBox="0 0 820 310" width="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <polygon points="0,1 10,5 0,9" fill="#f43f5e" />
      </marker>
      <marker id="arr-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <polygon points="0,1 10,5 0,9" fill="#0ea5e9" />
      </marker>
      <marker id="arr-em" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <polygon points="0,1 10,5 0,9" fill="#10b981" />
      </marker>
    </defs>

    <rect x="12" y="14" width="796" height="126" rx="12" fill="rgba(244,63,94,0.06)" stroke="#f43f5e" stroke-width="1.5" />
    <text x="28" y="38" font-size="12.5" font-weight="700" fill="#f43f5e">ANTI-PATTERN · SHOTGUN VALIDATION SCATTERED ACROSS 6 FUNCTIONS</text>

    <rect x="28" y="56" width="102" height="54" rx="8" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="79" y="79" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">Raw JSON</text>
    <text x="79" y="96" font-size="9.5" text-anchor="middle" fill="#f43f5e">any | undefined</text>

    <line x1="130" y1="83" x2="152" y2="83" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arr-red)" />

    <rect x="154" y="56" width="98" height="54" rx="8" fill="rgba(244,63,94,0.09)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="203" y="78" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">fn1: ctrl()</text>
    <text x="203" y="95" font-size="9.5" text-anchor="middle" fill="#f43f5e">if (!x) ??</text>

    <line x1="252" y1="83" x2="274" y2="83" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arr-red)" />

    <rect x="276" y="56" width="98" height="54" rx="8" fill="rgba(244,63,94,0.09)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="325" y="78" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">fn2: auth()</text>
    <text x="325" y="95" font-size="9.5" text-anchor="middle" fill="#f43f5e">try / catch</text>

    <line x1="374" y1="83" x2="396" y2="83" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arr-red)" />

    <rect x="398" y="56" width="98" height="54" rx="8" fill="rgba(244,63,94,0.09)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="447" y="78" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">fn3: price()</text>
    <text x="447" y="95" font-size="9.5" text-anchor="middle" fill="#f43f5e">amt || 0</text>

    <line x1="496" y1="83" x2="518" y2="83" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arr-red)" />

    <rect x="520" y="56" width="98" height="54" rx="8" fill="rgba(244,63,94,0.09)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="569" y="78" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">fn4: tax()</text>
    <text x="569" y="95" font-size="9.5" text-anchor="middle" fill="#f43f5e">isNaN(x)?</text>

    <line x1="618" y1="83" x2="640" y2="83" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arr-red)" />

    <rect x="642" y="56" width="146" height="54" rx="8" fill="rgba(244,63,94,0.16)" stroke="#f43f5e" stroke-width="1.4" />
    <text x="715" y="78" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">fn5..6: Silent Drift</text>
    <text x="715" y="95" font-size="9.5" text-anchor="middle" fill="#f43f5e">Unverified DB Write</text>

    <rect x="12" y="160" width="796" height="136" rx="12" fill="rgba(16,185,129,0.06)" stroke="#10b981" stroke-width="1.5" />
    <text x="28" y="184" font-size="12.5" font-weight="700" fill="#10b981">INVARIANT ARCHITECTURE · PARSE, DON'T VALIDATE (HARD PERIMETER + PURE CORE)</text>

    <rect x="28" y="204" width="102" height="58" rx="8" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="1.3" />
    <text x="79" y="229" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">Untrusted</text>
    <text x="79" y="246" font-size="9.5" text-anchor="middle" fill="#f59e0b">unknown bytes</text>

    <line x1="130" y1="233" x2="162" y2="233" stroke="#0ea5e9" stroke-width="2" marker-end="url(#arr-sky)" />

    <rect x="164" y="196" width="128" height="74" rx="10" fill="rgba(14,165,233,0.16)" stroke="#0ea5e9" stroke-width="2.2" />
    <text x="228" y="222" font-size="11.5" font-weight="700" text-anchor="middle" fill="#0ea5e9">PERIMETER GATE</text>
    <text x="228" y="239" font-size="10" font-weight="700" text-anchor="middle" fill="currentColor">parse(raw)</text>
    <text x="228" y="256" font-size="9.5" text-anchor="middle" fill="#f43f5e">Reject 422 Early</text>

    <line x1="292" y1="233" x2="328" y2="233" stroke="#10b981" stroke-width="2.2" marker-end="url(#arr-em)" />

    <rect x="330" y="198" width="458" height="70" rx="10" fill="rgba(16,185,129,0.10)" stroke="#10b981" stroke-width="1.5" />
    <text x="559" y="216" font-size="10" font-weight="700" text-anchor="middle" fill="#10b981">PURE DETERMINISTIC CORE (ZERO DEFENSIVE BRANCHES)</text>

    <rect x="346" y="226" width="126" height="32" rx="6" fill="rgba(139,92,246,0.16)" stroke="#8b5cf6" stroke-width="1.2" />
    <text x="409" y="246" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">enrich(ValidCmd)</text>

    <line x1="472" y1="242" x2="496" y2="242" stroke="#10b981" stroke-width="1.8" marker-end="url(#arr-em)" />

    <rect x="498" y="226" width="126" height="32" rx="6" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="1.2" />
    <text x="561" y="246" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">compute(Priced)</text>

    <line x1="624" y1="242" x2="648" y2="242" stroke="#10b981" stroke-width="1.8" marker-end="url(#arr-em)" />

    <rect x="650" y="226" width="122" height="32" rx="6" fill="rgba(14,165,233,0.18)" stroke="#0ea5e9" stroke-width="1.2" />
    <text x="711" y="246" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">serialize(Event)</text>
  </svg>
  <figcaption>Blueprint 1.1 — Shotgun validation repeats partial checks everywhere and guarantees nothing; Parse, Don't Validate concentrates rejection at a narrow perimeter gate so the functional core operates on total, invariant-preserving types.</figcaption>
</figure>

---

## 2. Live Refinery: Parse-Don't-Validate Conveyor

Watch jagged, untrusted JSON payloads stream toward the `parse()` perimeter gate. While the **Boundary Gate is ON**, valid payloads crystallize into crisp hexagons that glide smoothly through `parse -> enrich -> compute -> serialize`, while malformed payloads deflect off the shield in a burst of sparks. Toggle **Boundary Gate OFF** to watch defensive `try/catch` slop let corrupted shapes poison downstream stages.

```html preview title="Animated Conveyor & Type-Narrowing Refinery"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-panel: #f8fafc;
    --bg-bar: #f1f5f9;
    --fg-primary: #0f172a;
    --fg-dim: #64748b;
    --border: #cbd5e1;
    --emerald: #059669;
    --emerald-bg: rgba(16, 185, 129, 0.14);
    --rose: #e11d48;
    --rose-bg: rgba(244, 63, 94, 0.14);
    --cyan: #0284c7;
    --amber: #d97706;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-panel: #0b1120;
      --bg-bar: #070d19;
      --fg-primary: #f1f5f9;
      --fg-dim: #94a3b8;
      --border: #1e293b;
      --emerald: #34d399;
      --emerald-bg: rgba(52, 211, 153, 0.16);
      --rose: #fb7185;
      --rose-bg: rgba(251, 113, 133, 0.16);
      --cyan: #38bdf8;
      --amber: #fbbf24;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-panel: #0b1120;
    --bg-bar: #070d19;
    --fg-primary: #f1f5f9;
    --fg-dim: #94a3b8;
    --border: #1e293b;
    --emerald: #34d399;
    --emerald-bg: rgba(52, 211, 153, 0.16);
    --rose: #fb7185;
    --rose-bg: rgba(251, 113, 133, 0.16);
    --cyan: #38bdf8;
    --amber: #fbbf24;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-primary);
    padding: 4px;
  }

  .refinery {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 14px;
    overflow: hidden;
  }

  .top-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 14px;
    background: var(--bg-bar);
    border-bottom: 1px solid var(--border);
  }

  .gate-toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 13px;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    border: 1.5px solid var(--emerald);
    background: var(--emerald-bg);
    color: var(--emerald);
    transition: all 0.18s ease;
  }
  .gate-toggle.off {
    border-color: var(--rose);
    background: var(--rose-bg);
    color: var(--rose);
  }

  .dot-ind {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .right-btns {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .action-btn {
    border: 1px solid var(--border);
    background: var(--bg-panel);
    color: var(--fg-primary);
    font-size: 11.5px;
    font-weight: 600;
    padding: 6px 10px;
    border-radius: 8px;
    cursor: pointer;
    transition: border-color 0.15s ease;
  }
  .action-btn:hover { border-color: var(--cyan); }
  .action-btn.burst {
    border-color: var(--amber);
    color: var(--amber);
  }

  .canvas-wrap {
    position: relative;
    width: 100%;
    height: 290px;
    display: block;
  }

  canvas {
    width: 100%;
    height: 100%;
    display: block;
  }

  .telemetry {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    padding: 10px 14px;
    border-top: 1px solid var(--border);
    background: var(--bg-bar);
    font-size: 12px;
  }
  .stat-pill {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5px 10px;
    border-radius: 8px;
    background: var(--bg-panel);
    border: 1px solid var(--border);
  }
  .stat-pill span { color: var(--fg-dim); font-size: 11px; font-weight: 600; }
  .stat-pill strong {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
  }
</style>
</head>
<body>
<div class="refinery">
  <div class="top-controls">
    <button type="button" class="gate-toggle" id="gateBtn">
      <span class="dot-ind"></span>
      <span id="gateLabel">Boundary Gate: ON (Parse, Don't Validate)</span>
    </button>
    <div class="right-btns">
      <button type="button" class="action-btn" id="rateBtn">Hostile Noise: 35%</button>
      <button type="button" class="action-btn burst" id="burstBtn">⚡ Inject Malformed Burst</button>
    </div>
  </div>

  <div class="canvas-wrap">
    <canvas id="refineryCanvas"></canvas>
  </div>

  <div class="telemetry">
    <div class="stat-pill">
      <span>Refined Clean</span>
      <strong id="cleanCnt" style="color:var(--emerald)">0</strong>
    </div>
    <div class="stat-pill">
      <span>Deflected at Gate (422)</span>
      <strong id="deflectCnt" style="color:var(--cyan)">0</strong>
    </div>
    <div class="stat-pill">
      <span>Downstream Poisoned</span>
      <strong id="poisonCnt" style="color:var(--rose)">0</strong>
    </div>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById("refineryCanvas");
  var ctx = canvas.getContext("2d");

  var gateOn = true;
  var corruptRate = 0.35;
  var cleanCount = 0;
  var deflectCount = 0;
  var poisonCount = 0;

  var items = [];
  var sparks = [];
  var stagePoisonFlash = [0, 0, 0, 0];
  var spawnTick = 0;

  var GOOD_LABELS = ['{qty:3}', '{cents:950}', '{sku:"A9"}', '{cur:"USD"}'];
  var BAD_LABELS  = ['{amt:"-5"}', '{uid:null}', '{qty:NaN}', '{cents:0.1}'];

  function isDarkTheme() {
    var root = document.documentElement;
    if (root.dataset.theme === "dark" || root.classList.contains("dark")) return true;
    if (root.dataset.theme === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function resize() {
    var rect = canvas.parentElement.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(320, rect.width) * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("message", function() { resize(); });
  resize();

  function spawnPayload(forceBad) {
    var bad = forceBad ? true : Math.random() < corruptRate;
    var jitter = [];
    for (var i = 0; i < 6; i++) {
      jitter.push(bad ? (0.52 + Math.random() * 0.82) : (0.72 + Math.random() * 0.45));
    }
    items.push({
      x: -24,
      y: 145 + (Math.random() - 0.5) * 14,
      vx: 2.05 + Math.random() * 0.35,
      vy: 0,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.05,
      bad: bad,
      crystallized: 0,
      deflected: false,
      alpha: 1,
      jitter: jitter,
      label: bad ? BAD_LABELS[Math.floor(Math.random() * BAD_LABELS.length)]
                 : GOOD_LABELS[Math.floor(Math.random() * GOOD_LABELS.length)],
      stageHit: [false, false, false, false]
    });
  }

  function emitSparks(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      var ang = -Math.PI * 0.85 + Math.random() * Math.PI * 1.7;
      var spd = 1.8 + Math.random() * 4.2;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd - 1.2,
        vy: Math.sin(ang) * spd,
        life: 1,
        color: color
      });
    }
  }

  function drawShape(it, stageIdx, dark) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rot);
    ctx.globalAlpha = Math.max(0, it.alpha);

    var r = 16;
    var c = it.crystallized;
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var ang = (Math.PI * 2 * i) / 6;
      var rawMult = it.jitter[i];
      var mult = rawMult * (1 - c) + 1.0 * c;
      var px = Math.cos(ang) * r * mult;
      var py = Math.sin(ang) * r * mult;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    var strokeCol = "#f59e0b";
    var fillCol = "rgba(245, 158, 11, 0.20)";
    if (it.bad && (it.deflected || !gateOn)) {
      strokeCol = "#f43f5e";
      fillCol = "rgba(244, 63, 94, 0.25)";
    } else if (c > 0.4) {
      var palette = ["#0ea5e9", "#8b5cf6", "#10b981", "#eab308"];
      strokeCol = palette[Math.min(3, Math.max(0, stageIdx))];
      fillCol = strokeCol + "2b";
    }

    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = Math.max(0, it.alpha * 0.9);
    ctx.font = "600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = it.bad ? "#f43f5e" : (dark ? "#cbd5e1" : "#334155");
    ctx.fillText(it.label, it.x, it.y + 29);
    ctx.restore();
  }

  function updateUI() {
    document.getElementById("cleanCnt").textContent = String(cleanCount);
    document.getElementById("deflectCnt").textContent = String(deflectCount);
    document.getElementById("poisonCnt").textContent = String(poisonCount);
  }

  function frame() {
    var w = canvas.clientWidth || 680;
    var h = canvas.clientHeight || 290;
    var dark = isDarkTheme();

    ctx.clearRect(0, 0, w, h);

    var gateX = Math.round(w * 0.23);
    var stages = [
      { name: "parse()", sub: "ValidCmd", x: gateX, col: "#0ea5e9" },
      { name: "enrich()", sub: "PricedOrder", x: Math.round(w * 0.45), col: "#8b5cf6" },
      { name: "compute()", sub: "LedgerEntry", x: Math.round(w * 0.67), col: "#10b981" },
      { name: "serialize()", sub: "DomainEvent", x: Math.round(w * 0.87), col: "#eab308" }
    ];

    // Conveyor rail
    ctx.strokeStyle = dark ? "#1e293b" : "#cbd5e1";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(12, 145);
    ctx.lineTo(w - 14, 145);
    ctx.stroke();

    ctx.strokeStyle = gateOn ? "rgba(16,185,129,0.32)" : "rgba(244,63,94,0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -(Date.now() / 28) % 16;
    ctx.beginPath();
    ctx.moveTo(12, 145);
    ctx.lineTo(w - 14, 145);
    ctx.stroke();
    ctx.setLineDash([]);

    // Untrusted zone label
    ctx.font = "700 10px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillStyle = dark ? "#94a3b8" : "#64748b";
    ctx.textAlign = "left";
    ctx.fillText("UNTRUSTED INPUT STREAM", 14, 26);

    ctx.textAlign = "right";
    ctx.fillStyle = gateOn ? "#10b981" : "#f43f5e";
    ctx.fillText(gateOn ? "PURE CORE · INVARIANTS GUARANTEED" : "UNPROTECTED CORE · DEFENSIVE SLOP", w - 14, 26);

    // Draw stage gates & nodes
    for (var s = 0; s < stages.length; s++) {
      var st = stages[s];
      var flash = stagePoisonFlash[s];
      if (flash > 0) stagePoisonFlash[s] = Math.max(0, flash - 0.03);

      var boxW = Math.min(104, Math.max(76, w * 0.14));
      var boxH = 128;
      var bx = st.x - boxW / 2;
      var by = 81;

      if (s === 0) {
        // Perimeter Laser Shield
        ctx.save();
        ctx.strokeStyle = gateOn ? "#0ea5e9" : "rgba(244,63,94,0.35)";
        ctx.lineWidth = gateOn ? 3 : 1.5;
        if (!gateOn) ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(gateX, 46);
        ctx.lineTo(gateX, 246);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = flash > 0.05
        ? "rgba(244, 63, 94, " + (0.12 + flash * 0.28).toFixed(2) + ")"
        : (dark ? "rgba(15, 23, 42, 0.78)" : "rgba(255, 255, 255, 0.82)");
      ctx.strokeStyle = flash > 0.05 ? "#f43f5e" : (s === 0 && !gateOn ? "#f43f5e" : st.col);
      ctx.lineWidth = s === 0 && gateOn ? 2.2 : 1.4;

      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = flash > 0.05 ? "#f43f5e" : st.col;
      ctx.fillText(st.name, st.x, by + 22);

      ctx.font = "600 9.5px -apple-system, sans-serif";
      ctx.fillStyle = dark ? "#94a3b8" : "#64748b";
      ctx.fillText(flash > 0.15 ? "POISONED!" : st.sub, st.x, by + boxH - 12);
    }

    // Quarantine bin label
    ctx.textAlign = "center";
    ctx.font = "700 9.5px ui-monospace, monospace";
    ctx.fillStyle = gateOn ? "#0ea5e9" : (dark ? "#475569" : "#94a3b8");
    ctx.fillText(gateOn ? "▼ 422 QUARANTINE CHUTE" : "▼ GATE BYPASSED", gateX, 268);

    // Spawn cadence
    spawnTick++;
    if (spawnTick >= 46) {
      spawnTick = 0;
      spawnPayload(false);
    }

    // Update & render payloads
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.x += it.vx;
      it.y += it.vy;
      it.rot += it.vrot;

      if (!it.deflected && it.x >= gateX - 10 && !it.stageHit[0]) {
        it.stageHit[0] = true;
        if (it.bad && gateOn) {
          it.deflected = true;
          it.vx = -1.3 - Math.random() * 0.8;
          it.vy = 2.6 + Math.random() * 1.2;
          it.vrot = 0.14;
          deflectCount++;
          updateUI();
          emitSparks(gateX - 6, it.y, "#f43f5e", 13);
        } else if (it.bad && !gateOn) {
          stagePoisonFlash[0] = 1;
          emitSparks(gateX, it.y, "#f43f5e", 7);
        } else {
          emitSparks(gateX, it.y, "#0ea5e9", 6);
        }
      }

      if (!it.deflected && !it.bad && it.x > gateX - 8) {
        it.crystallized = Math.min(1, it.crystallized + 0.08);
        it.vrot *= 0.9;
        it.y += (145 - it.y) * 0.12;
      }

      // Downstream stage interactions
      var curStage = 0;
      for (var k = 1; k < stages.length; k++) {
        if (it.x >= stages[k].x) {
          curStage = k;
          if (!it.stageHit[k] && !it.deflected) {
            it.stageHit[k] = true;
            if (it.bad) {
              stagePoisonFlash[k] = 1;
              emitSparks(stages[k].x, it.y, "#f43f5e", 9);
              if (k === 2) {
                poisonCount++;
                updateUI();
              }
            }
          }
        }
      }

      if (it.deflected) {
        it.vy += 0.12;
        if (it.y > 235) it.alpha -= 0.06;
      } else if (it.x > w + 22) {
        if (!it.bad) {
          cleanCount++;
          updateUI();
        }
        it.alpha = 0;
      }

      drawShape(it, curStage, dark);
      if (it.alpha <= 0 || it.y > h + 40) {
        items.splice(i, 1);
      }
    }

    // Sparks
    for (var p = sparks.length - 1; p >= 0; p--) {
      var sp = sparks[p];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life -= 0.045;
      if (sp.life <= 0) {
        sparks.splice(p, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = sp.life;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  var gateBtn = document.getElementById("gateBtn");
  var gateLabel = document.getElementById("gateLabel");
  gateBtn.addEventListener("click", function() {
    gateOn = !gateOn;
    gateBtn.classList.toggle("off", !gateOn);
    gateLabel.textContent = gateOn
      ? "Boundary Gate: ON (Parse, Don't Validate)"
      : "Boundary Gate: OFF (Defensive Try/Catch Slop)";
  });

  var rateBtn = document.getElementById("rateBtn");
  rateBtn.addEventListener("click", function() {
    corruptRate = corruptRate < 0.4 ? 0.65 : 0.35;
    rateBtn.textContent = "Hostile Noise: " + Math.round(corruptRate * 100) + "%";
  });

  document.getElementById("burstBtn").addEventListener("click", function() {
    for (var b = 0; b < 4; b++) {
      setTimeout(function() { spawnPayload(true); }, b * 140);
    }
  });

  spawnPayload(false);
  requestAnimationFrame(frame);
})();
</script>
</body>
</html>
```

---

## 3. Domain Type Refinement: Narrowing the Witness

What separates `validate(x): void` from `parse(x): ValidatedCommand`? Validation checks a predicate and **throws away the proof**, forcing every caller down the call stack to take it on faith. Parsing narrows an untrusted input into a tighter type that **carries its own invariant witness** forward.

```mermaid
flowchart LR
  Raw["RawPayload (unknown JSON)"] --> Gate{"Perimeter parse()"}
  Gate -->|"Malformed / Out of Range"| Err["ValidationFailure (422 Typed Error)"]
  Gate -->|"Narrowed Proof"| Cmd["ValidatedCommand (PositiveCents, AccountId)"]
  Cmd -->|"Pure Domain Rule"| Evt["DomainEvent (TransferSettled)"]
  Evt -->|"Idempotent Fold"| View["ViewProjection (Read DTO)"]
```

<tabs>
  <tab title="Surface Syntax Illusion (Defensive Slop)">

```ts
// Every layer distrusts its caller and papers over corruption with fallbacks
export function settleOrder(raw: any) {
  const cents = Number(raw?.amountCents) || 0; // "-50" or NaN silently mutates!
  if (!raw?.accountId) return null;            // forces nullable checks upstream
  const fee = Math.round(cents * 0.029);
  return cents > 0 ? { net: cents - fee } : { net: 0 };
}
```

  </tab>
  <tab title="Underlying Invariant Reality (Parse at Perimeter)">

```ts
// Branded domain type reifies the invariant once at the boundary airlock
type PositiveCents = number & { readonly __brand: 'PositiveCents' };

export function parseCents(raw: unknown): PositiveCents {
  if (typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw <= 0) {
    throw new DomainParseError('Expected positive integer cents');
  }
  return raw as PositiveCents;
}

// Pure core: total function, zero null checks, deterministic under all inputs
export const computeNet = (gross: PositiveCents): number =>
  gross - Math.round(gross * 0.029);
```

  </tab>
</tabs>

---

## 4. Three Laws of Invariant-Driven Pipelines

| Pipeline Law | What Breaks Without It | Structural Guarantee Under the Hood |
| :--- | :--- | :--- |
| **1. Narrow at the Perimeter** | Nullable fields and stringly-typed numbers infect every helper | Invalid payloads never instantiate canonical domain types |
| **2. Keep Interior Stages Total** | Mid-pipeline exceptions leave half-mutated objects in memory | Every valid input maps deterministically to a valid output |
| **3. Push Side Effects to the Edges** | Interleaved `fetch` and business math defy replay and unit tests | Pure stages commute cleanly and test in microseconds without mocks |

> [!TIP]
> **X-Ray Litmus Test**: Open any core domain module in your repository. If more than two lines inside a business calculation check for `null`, `undefined`, or `typeof === 'string'`, your perimeter airlock has a leaky abstraction—move the narrowing upstream until the core becomes an irreducible algebraic pipeline.

---

## 5. Where Pipelines Meet State Topology

Narrowing data in motion solves half of accidental complexity. The other half erupts when data **at rest** is modeled as loose boolean flags that drift out of lockstep—next, see how to collapse impossible flag combinations in [Collapsing Boolean Soup into Finite State Machines](./02-STATE-SPACE-EXPLOSION-AND-IMPOSSIBLE-STATES.md), or step back to [Syntax Dies, Mental Models Compound](./00-README.md) and [Reading Code Across Time: Async Seams & Idempotency](./03-TIME-ORDERING-AND-FAILURE-AT-EVERY-SEAM.md).
