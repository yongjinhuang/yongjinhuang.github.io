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

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> ActiveTransfer : FETCH [idempotencyKey valid]

    state ActiveTransfer {
        [*] --> Submitting
        Submitting --> BackoffWait : NETWORK_ERR [attempts < 3]
        BackoffWait --> Retrying : BACKOFF_ELAPSED
        Retrying --> BackoffWait : NETWORK_ERR [attempts < 3]
    }

    ActiveTransfer --> Settled : RESOLVE_200
    ActiveTransfer --> TerminalFailure : REJECT_FATAL [attempts >= 3]
    TerminalFailure --> ActiveTransfer : MANUAL_RETRY [reset attempts]
    Settled --> Idle : RESET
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
