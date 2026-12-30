# Collapsing Boolean Soup into Finite State Machines

> [!IMPORTANT]
> **Mental Model Thesis**: Every independent boolean flag doubles your state space ($2^n$), silently manufacturing impossible states where async callbacks drift out of lockstep; reifying workflows as explicit finite state machines collapses multiplicative chaos into additive determinism.

---

## 1. The Cardinality Trap: Product Types vs. Sum Types

Ask an AI assistant—or a hurried engineer—to add retry handling to a data fetcher, and it almost reflexively appends `const [isRetrying, setIsRetrying] = useState(false)` alongside `isLoading`, `isError`, and `isSuccess`.

Under the hood, four booleans form a **Cartesian product** ($2 \times 2 \times 2 \times 2 = 16$ combinations), yet the real domain workflow possesses only **five** legal states. Those eleven surplus combinations do not vanish just because you ignore them; they lurk as **metastable bug traps** waiting for a cancelled timeout, a double-clicked submit button, or an out-of-order network response to light up `isLoading && isSuccess` simultaneously.

| Algebraic Representation | State Cardinality Math | Failure Mode Under Concurrency |
| :--- | :--- | :--- |
| **Boolean Soup (Product Type `&&`)** | $2^4 = \mathbf{16}$ states ($68.7\%$ illegal) | Setters fire independently; flags drift out of lockstep |
| **Discriminated Union (Sum Type `\|`)** | $1 + 1 + 1 + 1 + 1 = \mathbf{5}$ states ($0\%$ illegal) | Atomic `transition(state, event)` makes illegal states unrepresentable |

---

## 2. Live Playground: $2^4 = 16$ Boolean Soup vs. Deterministic Automaton

Flip the four boolean switches on the left—or click **Mutate Async Race**—to see how **11 of the 16 cells** pulse crimson as impossible UI bug states. Then fire the exact same events (`FETCH`, `RESOLVE`, `REJECT`, `RETRY`) against the **Finite State Automaton** on the right: legal transitions glide cleanly along directed arcs, while illegal events harmlessly ricochet off the active state's perimeter shield.

```html preview title="2^4 = 16 Boolean Soup Grid vs Deterministic State Machine Playground"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-sub: #f1f5f9;
    --bg-cell: #ffffff;
    --fg-main: #0f172a;
    --fg-muted: #64748b;
    --border: #cbd5e1;
    --emerald: #059669;
    --emerald-soft: rgba(16, 185, 129, 0.14);
    --crimson: #e11d48;
    --crimson-soft: rgba(225, 29, 72, 0.12);
    --cyan: #0284c7;
    --amber: #d97706;
    --violet: #7c3aed;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0b1120;
      --bg-sub: #070d19;
      --bg-cell: #111827;
      --fg-main: #f1f5f9;
      --fg-muted: #94a3b8;
      --border: #1e293b;
      --emerald: #34d399;
      --emerald-soft: rgba(52, 211, 153, 0.16);
      --crimson: #fb7185;
      --crimson-soft: rgba(251, 113, 133, 0.14);
      --cyan: #38bdf8;
      --amber: #fbbf24;
      --violet: #a78bfa;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0b1120;
    --bg-sub: #070d19;
    --bg-cell: #111827;
    --fg-main: #f1f5f9;
    --fg-muted: #94a3b8;
    --border: #1e293b;
    --emerald: #34d399;
    --emerald-soft: rgba(52, 211, 153, 0.16);
    --crimson: #fb7185;
    --crimson-soft: rgba(251, 113, 133, 0.14);
    --cyan: #38bdf8;
    --amber: #fbbf24;
    --violet: #a78bfa;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 4px;
  }

  .workbench {
    display: grid;
    grid-template-columns: 1fr 1.08fr;
    gap: 12px;
  }
  @media (max-width: 680px) {
    .workbench { grid-template-columns: 1fr; }
  }

  .pane {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 14px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .pane-hdr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 13px;
    background: var(--bg-sub);
    border-bottom: 1px solid var(--border);
  }
  .pane-title {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }
  .mini-btn {
    font-size: 11px;
    font-weight: 700;
    padding: 4px 9px;
    border-radius: 7px;
    border: 1px solid var(--crimson);
    background: var(--crimson-soft);
    color: var(--crimson);
    cursor: pointer;
  }
  .mini-btn.reset {
    border-color: var(--border);
    background: var(--bg-card);
    color: var(--fg-muted);
  }

  .switches {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
    padding: 10px 12px 6px;
  }
  .sw-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 9px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg-cell);
    color: var(--fg-main);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .sw-btn.on {
    border-color: var(--cyan);
    background: rgba(14, 165, 233, 0.12);
  }
  .sw-pill {
    width: 28px;
    height: 15px;
    border-radius: 999px;
    background: var(--border);
    position: relative;
    transition: background 0.15s ease;
  }
  .sw-pill::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.15s ease;
  }
  .sw-btn.on .sw-pill { background: var(--cyan); }
  .sw-btn.on .sw-pill::after { transform: translateX(13px); }

  @keyframes crimsonPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(225, 29, 72, 0.45); transform: scale(1); }
    50% { box-shadow: 0 0 14px 3px rgba(225, 29, 72, 0.45); transform: scale(1.03); }
  }

  .matrix {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 5px;
    padding: 6px 12px 10px;
    flex: 1;
  }
  .cell {
    border-radius: 7px;
    padding: 6px 4px;
    text-align: center;
    border: 1px solid var(--border);
    cursor: pointer;
    transition: transform 0.12s ease, border-color 0.15s ease;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
  }
  .cell.valid {
    background: rgba(16, 185, 129, 0.07);
    border-color: rgba(16, 185, 129, 0.35);
  }
  .cell.bug {
    background: rgba(225, 29, 72, 0.06);
    border-color: rgba(225, 29, 72, 0.28);
  }
  .cell.active.valid {
    background: var(--emerald-soft);
    border: 2px solid var(--emerald);
  }
  .cell.active.bug {
    background: var(--crimson-soft);
    border: 2px solid var(--crimson);
    animation: crimsonPulse 1.3s ease-in-out infinite;
  }
  .bits {
    font-family: ui-monospace, monospace;
    font-size: 10.5px;
    font-weight: 700;
    color: var(--fg-muted);
  }
  .cell-tag {
    font-size: 9.5px;
    font-weight: 800;
    line-height: 1.1;
  }
  .cell.valid .cell-tag { color: var(--emerald); }
  .cell.bug .cell-tag { color: var(--crimson); }

  .status-box {
    padding: 9px 12px;
    border-top: 1px solid var(--border);
    background: var(--bg-sub);
    font-size: 11.5px;
    line-height: 1.4;
    min-height: 52px;
  }

  /* Right FSM Panel */
  .evt-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 12px 4px;
  }
  .evt-btn {
    flex: 1;
    min-width: 68px;
    padding: 6px 8px;
    border-radius: 8px;
    border: 1.5px solid var(--border);
    background: var(--bg-cell);
    color: var(--fg-main);
    font-family: ui-monospace, monospace;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .evt-btn.legal {
    border-color: var(--emerald);
    color: var(--emerald);
    background: var(--emerald-soft);
  }
  .evt-btn.illegal {
    opacity: 0.72;
  }
  .evt-btn:hover { transform: translateY(-1px); }

  .fsm-stage {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px 8px;
    min-height: 235px;
  }
  .fsm-svg {
    width: 100%;
    height: 232px;
    overflow: visible;
  }
</style>
</head>
<body>
<div class="workbench">
  <!-- LEFT: 2^4 BOOLEAN SOUP -->
  <div class="pane">
    <div class="pane-hdr">
      <span class="pane-title" style="color:var(--crimson)">Boolean Soup (2⁴ = 16 States)</span>
      <button type="button" class="mini-btn" id="raceBtn">⚡ Mutate Async Race</button>
    </div>

    <div class="switches" id="switchGroup">
      <button type="button" class="sw-btn" data-bit="3"><span>isLoading</span><span class="sw-pill"></span></button>
      <button type="button" class="sw-btn" data-bit="2"><span>isError</span><span class="sw-pill"></span></button>
      <button type="button" class="sw-btn" data-bit="1"><span>isSuccess</span><span class="sw-pill"></span></button>
      <button type="button" class="sw-btn" data-bit="0"><span>isRetrying</span><span class="sw-pill"></span></button>
    </div>

    <div class="matrix" id="matrixGrid"></div>
    <div class="status-box" id="soupStatus"></div>
  </div>

  <!-- RIGHT: DETERMINISTIC FSM -->
  <div class="pane">
    <div class="pane-hdr">
      <span class="pane-title" style="color:var(--emerald)">Finite State Machine (5 States)</span>
      <button type="button" class="mini-btn reset" id="fsmResetBtn">↺ Reset Idle</button>
    </div>

    <div class="evt-bar" id="evtBar">
      <button type="button" class="evt-btn" data-evt="FETCH">FETCH</button>
      <button type="button" class="evt-btn" data-evt="RESOLVE">RESOLVE</button>
      <button type="button" class="evt-btn" data-evt="REJECT">REJECT</button>
      <button type="button" class="evt-btn" data-evt="RETRY">RETRY</button>
    </div>

    <div class="fsm-stage">
      <svg class="fsm-svg" viewBox="0 0 380 226" id="fsmSvg">
        <defs>
          <marker id="fsm-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <polygon points="0,1 10,5 0,9" fill="#64748b" />
          </marker>
        </defs>
        <!-- Directed Transitions -->
        <path id="edge-Idle-Loading" d="M 86 112 L 154 112" fill="none" stroke="var(--border)" stroke-width="1.8" marker-end="url(#fsm-arr)" />
        <path id="edge-Loading-Success" d="M 212 94 Q 258 52 302 56" fill="none" stroke="var(--border)" stroke-width="1.8" marker-end="url(#fsm-arr)" />
        <path id="edge-Loading-Failed" d="M 212 130 Q 258 172 302 168" fill="none" stroke="var(--border)" stroke-width="1.8" marker-end="url(#fsm-arr)" />
        <path id="edge-Failed-Retrying" d="M 304 182 Q 238 216 175 196" fill="none" stroke="var(--border)" stroke-width="1.8" marker-end="url(#fsm-arr)" />
        <path id="edge-Retrying-Success" d="M 178 174 Q 245 120 302 66" fill="none" stroke="var(--border)" stroke-width="1.8" marker-end="url(#fsm-arr)" />
        <path id="edge-Retrying-Failed" d="M 182 184 Q 246 184 300 174" fill="none" stroke="var(--border)" stroke-width="1.8" marker-end="url(#fsm-arr)" />

        <g id="fsmNodes"></g>
        <circle id="shieldRing" cx="54" cy="112" r="28" fill="none" stroke="var(--amber)" stroke-width="2.5" opacity="0" />
        <circle id="orb" cx="54" cy="112" r="6" fill="var(--emerald)" opacity="0" />
      </svg>
    </div>

    <div class="status-box" id="fsmStatus"></div>
  </div>
</div>

<script>
(function() {
  // Mask = (L<<3) | (E<<2) | (S<<1) | R
  var VALID_MAP = {
    0: { name: "Idle", desc: "Clean resting state: awaiting user command." },
    8: { name: "Loading", desc: "Initial request in flight; spinner visible." },
    2: { name: "Success", desc: "Data settled cleanly; receipt rendered." },
    4: { name: "Failed", desc: "Request rejected; actionable retry banner shown." },
    1: { name: "Retrying", desc: "Backoff retry in flight; attempt counter incremented." }
  };

  var BUG_REASONS = {
    3: "isSuccess && isRetrying: Retrying an already succeeded order risks double-charging!",
    5: "isError && isRetrying: Stale fatal error banner overlaps active retry spinner.",
    6: "isError && isSuccess: Schrodinger UI—red failure toast stacked on green checkmark.",
    7: "E && S && R: Three mutually exclusive lifecycle phases active at once.",
    9: "isLoading && isRetrying: Dual concurrent spinners fighting over abort controller.",
    10: "isLoading && isSuccess: Classic race bug—spinner never stops over stale data.",
    11: "L && S && R: Duplicate fetch + retry racing over already settled view.",
    12: "isLoading && isError: Uncleared error flag makes fresh request look broken.",
    13: "L && E && R: Retry callback forgot to clear both initial loading and error flags.",
    14: "L && E && S: Three conflicting render branches firing simultaneously.",
    15: "1111 Total Chaos: Every boolean true—complete UI state schizophrenia."
  };

  var mask = 10; // Start on classic bug 1010 (isLoading && isSuccess) so impact is immediate!

  var matrixEl = document.getElementById("matrixGrid");
  var soupStatusEl = document.getElementById("soupStatus");

  function toBits(m) {
    return ((m >> 3) & 1) + "" + ((m >> 2) & 1) + "" + ((m >> 1) & 1) + "" + (m & 1);
  }

  function renderSoup() {
    document.querySelectorAll("#switchGroup .sw-btn").forEach(function(btn) {
      var b = parseInt(btn.dataset.bit, 10);
      btn.classList.toggle("on", Boolean((mask >> b) & 1));
    });

    matrixEl.innerHTML = "";
    for (var i = 0; i < 16; i++) {
      var v = VALID_MAP[i];
      var div = document.createElement("button");
      div.type = "button";
      div.className = "cell " + (v ? "valid" : "bug") + (i === mask ? " active" : "");
      div.innerHTML = "<span class='bits'>" + toBits(i) + "</span>" +
        "<span class='cell-tag'>" + (v ? v.name : "BUG") + "</span>";
      (function(idx) {
        div.addEventListener("click", function() {
          mask = idx;
          renderSoup();
        });
      })(i);
      matrixEl.appendChild(div);
    }

    if (VALID_MAP[mask]) {
      soupStatusEl.innerHTML = "<strong style='color:var(--emerald)'>✓ Valid State (" + toBits(mask) + " · " +
        VALID_MAP[mask].name + "):</strong> " + VALID_MAP[mask].desc;
    } else {
      soupStatusEl.innerHTML = "<strong style='color:var(--crimson)'>✗ Impossible Bug State (" + toBits(mask) + "):</strong> " +
        BUG_REASONS[mask];
    }
  }

  document.querySelectorAll("#switchGroup .sw-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      var b = parseInt(btn.dataset.bit, 10);
      mask ^= (1 << b);
      renderSoup();
    });
  });

  var BUG_MASKS = [3, 5, 6, 9, 10, 12, 14, 15];
  document.getElementById("raceBtn").addEventListener("click", function() {
    var next = BUG_MASKS[Math.floor(Math.random() * BUG_MASKS.length)];
    if (next === mask) next = 6;
    mask = next;
    renderSoup();
  });

  // --- RIGHT PANEL: DETERMINISTIC FSM ---
  var NODES = {
    Idle:     { x: 54,  y: 112, col: "#0ea5e9" },
    Loading:  { x: 185, y: 112, col: "#8b5cf6" },
    Success:  { x: 332, y: 54,  col: "#10b981" },
    Failed:   { x: 332, y: 168, col: "#f43f5e" },
    Retrying: { x: 152, y: 188, col: "#f59e0b" }
  };

  var TRANSITIONS = {
    Idle:     { FETCH: "Loading" },
    Loading:  { RESOLVE: "Success", REJECT: "Failed" },
    Failed:   { RETRY: "Retrying" },
    Retrying: { RESOLVE: "Success", REJECT: "Failed" },
    Success:  {}
  };

  var curState = "Idle";
  var animating = false;
  var nodesGroup = document.getElementById("fsmNodes");
  var orb = document.getElementById("orb");
  var shieldRing = document.getElementById("shieldRing");
  var fsmStatusEl = document.getElementById("fsmStatus");

  function renderFsm(noteHtml) {
    nodesGroup.innerHTML = "";
    Object.keys(NODES).forEach(function(name) {
      var n = NODES[name];
      var active = name === curState;
      var g = document.createElementNS("http://www.w3.org/2000/svg", "g");

      if (active) {
        var halo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        halo.setAttribute("cx", n.x);
        halo.setAttribute("cy", n.y);
        halo.setAttribute("r", "34");
        halo.setAttribute("fill", n.col + "24");
        g.appendChild(halo);
      }

      var c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", n.x);
      c.setAttribute("cy", n.y);
      c.setAttribute("r", "26");
      c.setAttribute("fill", active ? n.col + "2e" : "var(--bg-cell)");
      c.setAttribute("stroke", active ? n.col : "var(--border)");
      c.setAttribute("stroke-width", active ? "2.6" : "1.5");
      g.appendChild(c);

      var txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
      txt.setAttribute("x", n.x);
      txt.setAttribute("y", n.y + 4);
      txt.setAttribute("text-anchor", "middle");
      txt.setAttribute("font-size", "10.5");
      txt.setAttribute("font-weight", "700");
      txt.setAttribute("fill", active ? n.col : "var(--fg-main)");
      txt.textContent = name;
      g.appendChild(txt);

      nodesGroup.appendChild(g);
    });

    var legalMap = TRANSITIONS[curState] || {};
    document.querySelectorAll("#evtBar .evt-btn").forEach(function(b) {
      var ev = b.dataset.evt;
      var isLegal = Boolean(legalMap[ev]);
      b.classList.toggle("legal", isLegal);
      b.classList.toggle("illegal", !isLegal);
    });

    fsmStatusEl.innerHTML = noteHtml || (
      "<strong style='color:var(--emerald)'>State = " + curState + ":</strong> " +
      "Legal events highlighted in green; all other events are no-ops by construction."
    );
  }

  function animateLegalEdge(fromState, toState, evtName) {
    var pathEl = document.getElementById("edge-" + fromState + "-" + toState);
    if (!pathEl) {
      curState = toState;
      renderFsm();
      return;
    }
    animating = true;
    var total = pathEl.getTotalLength();
    var start = performance.now();
    var dur = 380;
    pathEl.setAttribute("stroke", "var(--emerald)");
    pathEl.setAttribute("stroke-width", "2.6");
    orb.setAttribute("fill", "var(--emerald)");
    orb.setAttribute("opacity", "1");

    function step(now) {
      var t = Math.min(1, (now - start) / dur);
      var ease = 1 - Math.pow(1 - t, 3);
      var pt = pathEl.getPointAtLength(ease * total);
      orb.setAttribute("cx", pt.x);
      orb.setAttribute("cy", pt.y);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        orb.setAttribute("opacity", "0");
        pathEl.setAttribute("stroke", "var(--border)");
        pathEl.setAttribute("stroke-width", "1.8");
        curState = toState;
        animating = false;
        renderFsm("<strong style='color:var(--emerald)'>Transitioned:</strong> <code>" +
          fromState + " --[" + evtName + "]--&gt; " + toState + "</code> (atomic &amp; deterministic).");
      }
    }
    requestAnimationFrame(step);
  }

  function animateBounce(stateName, evtName) {
    var n = NODES[stateName];
    animating = true;
    var startX = n.x - 48;
    var startY = n.y - 38;
    var shieldX = n.x - 24;
    var shieldY = n.y - 18;
    var start = performance.now();
    var dur = 420;

    orb.setAttribute("fill", "var(--amber)");
    orb.setAttribute("opacity", "1");
    shieldRing.setAttribute("cx", n.x);
    shieldRing.setAttribute("cy", n.y);

    function step(now) {
      var t = Math.min(1, (now - start) / dur);
      var px, py;
      if (t < 0.45) {
        var u = t / 0.45;
        px = startX + (shieldX - startX) * u;
        py = startY + (shieldY - startY) * u;
      } else {
        var v = (t - 0.45) / 0.55;
        px = shieldX - 36 * v;
        py = shieldY - 18 * v + 28 * v * v;
        shieldRing.setAttribute("r", String(28 + v * 14));
        shieldRing.setAttribute("opacity", String((1 - v) * 0.9));
      }
      orb.setAttribute("cx", px);
      orb.setAttribute("cy", py);

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        orb.setAttribute("opacity", "0");
        shieldRing.setAttribute("opacity", "0");
        animating = false;
        renderFsm("<strong style='color:var(--amber)'>Shield Deflected <code>" + evtName +
          "</code>:</strong> No transition from <code>" + stateName + "</code>—duplicate/out-of-order event safely ignored!");
      }
    }
    requestAnimationFrame(step);
  }

  document.querySelectorAll("#evtBar .evt-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      if (animating) return;
      var ev = btn.dataset.evt;
      var target = (TRANSITIONS[curState] || {})[ev];
      if (target) animateLegalEdge(curState, target, ev);
      else animateBounce(curState, ev);
    });
  });

  document.getElementById("fsmResetBtn").addEventListener("click", function() {
    if (animating) return;
    curState = "Idle";
    renderFsm();
  });

  renderSoup();
  renderFsm();
})();
</script>
</body>
</html>
```

---

## 3. Hierarchical States & Guard Conditions

Real production workflows—payment captures, WebSocket reconnections, multi-step onboarding—rarely stay flat. Instead of adding a fifth or sixth boolean escape hatch, **hierarchical statecharts** nest sub-states inside a composite parent so shared transitions (such as `CANCEL` or fatal timeout) are declared in one canonical place rather than duplicated across every node.

```html preview title="Hierarchical States & Guard Conditions"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Hierarchical States &amp; Guard Conditions</title>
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
      --motion-total: 2240ms;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">State Machine · Mental Model</p>
    <h1>Hierarchical States &amp; Guard Conditions</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 792" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-state-space-explosion-and-impossi-0-title 02-state-space-explosion-and-impossi-0-desc">
        <title id="02-state-space-explosion-and-impossi-0-title">Hierarchical States &amp; Guard Conditions</title>
        <desc id="02-state-space-explosion-and-impossi-0-desc">State Machine diagram for 3. Hierarchical States &amp; Guard Conditions illustrating relationships across [start], Idle, [start], Submitting and 4 related components.</desc>
        <defs>
          <pattern id="02-state-space-explosion-and-impossi-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-state-space-explosion-and-impossi-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-state-space-explosion-and-impossi-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-state-space-explosion-and-impossi-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-state-space-explosion-and-impossi-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-state-space-explosion-and-impossi-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 252,116 V 168 Q 252,176 260,176 H 357 Q 365,176 365,184 V 276" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-state-space-explosion-and-impossi-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 728,116 V 184 Q 728,192 720,192 H 600 Q 592,192 592,200 V 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-state-space-explosion-and-impossi-0-arrow)"/>
        <path class="dd-line-muted" d="M 596,340 V 368 Q 596,376 588,376 H 519 Q 511,376 511,384 V 460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-state-space-explosion-and-impossi-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,524 V 552 Q 488,560 496,560 H 507 Q 515,560 515,568 V 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-state-space-explosion-and-impossi-0-arrow)"/>
        <path class="dd-line-muted" d="M 469,644 V 584 Q 469,576 461,576 H 232 Q 224,576 224,568 V 400 Q 224,392 232,392 H 457 Q 465,392 465,400 V 460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-state-space-explosion-and-impossi-0-arrow)"/>
        <path class="dd-line-muted" d="M 388,140 V 200 Q 388,208 396,208 H 403 Q 411,208 411,216 V 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-state-space-explosion-and-impossi-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 252,116 V 168 Q 252,176 260,176 H 357 Q 365,176 365,184 V 276"/>
        <rect class="dd-mask" x="504" y="357" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="366" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NETWORK_ERR [AT…</text>
        <rect class="dd-mask" x="523" y="596" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="571" y="605" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BACKOFF_ELAPSED</text>
        <rect class="dd-mask" x="296" y="557" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="346" y="566" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NETWORK_ERR [AT…</text>
        <rect class="dd-mask" x="396" y="168" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="177" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESET</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Settled, TerminalFailure">
          <circle class="dd-filled-dia" cx="252" cy="108" r="6" fill="#2d3142"/>
          <circle class="dd-filled-dia" cx="728" cy="108" r="6" fill="#2d3142"/>
          <rect class="dd-mask" x="312" y="76" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="76" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="320" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="338" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="388" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Settled</text>
          <rect class="dd-mask" x="516" y="76" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="76" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="592" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TerminalFailure</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Idle, Submitting">
          <rect class="dd-mask" x="312" y="276" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="312" y="276" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="320" y="282" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="338" y="291" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="388" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Idle</text>
          <text class="dd-wm-accent" x="456" y="334" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="516" y="276" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="276" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="282" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="291" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="592" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Submitting</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: BackoffWait">
          <rect class="dd-mask" x="412" y="460" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="460" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="466" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="475" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="503" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BackoffWait</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Retrying">
          <rect class="dd-mask" x="412" y="644" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="644" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="650" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="438" y="659" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="488" y="687" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retrying</text>
        </g>
        <line class="dd-rule" x1="40" y1="740" x2="920" y2="740" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="756" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="768" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="776" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="768" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="776" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

<tabs>
  <tab title="Surface Syntax Illusion (Boolean Soup)">

```ts
// 4 independent setters: 16 states, data nullable even when isSuccess === true!
type TransferView = {
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  isRetrying: boolean;
  receipt: Receipt | null; // forces `receipt!` non-null assertions in UI
  error: string | null;
};
```

  </tab>
  <tab title="Underlying Invariant Reality (Tagged Sum Type + Pure Reducer)">

```ts
// 5 irreducible states: payload data exists ONLY inside the state that owns it
type TransferState =
  | { tag: 'Idle' }
  | { tag: 'Loading'; attempt: 1 }
  | { tag: 'Retrying'; attempt: number }
  | { tag: 'Success'; receipt: Receipt }
  | { tag: 'Failed'; reason: string };

export function transition(s: TransferState, e: TransferEvent): TransferState {
  if (s.tag === 'Idle' && e.type === 'FETCH') return { tag: 'Loading', attempt: 1 };
  if ((s.tag === 'Loading' || s.tag === 'Retrying') && e.type === 'RESOLVE')
    return { tag: 'Success', receipt: e.receipt };
  return s; // illegal or duplicate events become idempotent no-ops
}
```

  </tab>
</tabs>

---

## 4. Three-Step Protocol to Collapse Boolean Soup

Whenever you audit an AI pull request or legacy component that smells of defensive `if (isLoading && !isError)` conditionals, run this mechanical refactor:

<steps>
  <step title="Enumerate Only Legal Lifecycle Phases">

Write down the mutually exclusive modes a user or domain entity can genuinely inhabit (`Idle`, `Loading`, `Success`, `Failed`). Notice how `data: Receipt` belongs exclusively inside `Success`, eliminating nullable `Receipt | null` checks everywhere else.

  </step>
  <step title="Invert Setters into Domain Events">

Replace imperative flag mutations (`setLoading(false); setSuccess(true)`) with past-tense facts (`RESOLVE`, `REJECT`, `BACKOFF_ELAPSED`). Callers announce *what happened*, never *which flags to flip*.

  </step>
  <step title="Make Illegal Transitions Idempotent No-Ops">

Centralize `(state, event) => nextState` inside one pure function. Double-clicks during `Loading` or late network responses arriving after `CANCEL` hit unmapped `(state, event)` pairs and bounce off harmlessly without papering over race conditions.

  </step>
</steps>

> [!TIP]
> **The Two-Boolean Rule of Thumb**: One boolean (`isOpen`) has $2^1 = 2$ states and is usually fine. The moment a second boolean (`isClosing` or `hasError`) touches the same lifecycle, ask whether all four combinations are valid—if even one cell is nonsensical, collapse both into a single source of truth sum type immediately.

---

## 5. Next in the Code X-Ray Series

You have seen how [Data Transformation Pipelines](./01-DATA-TRANSFORMATION-PIPELINES-AND-INVARIANTS.md) guard data in motion and how **Finite State Machines** eliminate impossible states at rest. Return to [Syntax Dies, Mental Models Compound](./00-README.md), or continue to [Reading Code Across Time: Async Seams & Idempotency](./03-TIME-ORDERING-AND-FAILURE-AT-EVERY-SEAM.md) and [Auditing AI Diffs by Structural Lenses](./04-AUDITING-AI-DIFFS-BY-STRUCTURAL-LENSES.md) to complete your post-syntax X-ray toolkit.
