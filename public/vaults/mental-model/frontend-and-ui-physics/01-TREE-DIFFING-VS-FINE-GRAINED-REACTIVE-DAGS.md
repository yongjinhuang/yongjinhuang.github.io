# Coarse Tree Diffing vs Fine-Grained Push-Pull Signal Graphs

> [!TIP] Mental Model Thesis
> Virtual DOM re-executes an entire component subtree to discover *what stayed the same*; fine-grained signals invert control so the runtime only visits *what actually changed*. Update cost shifts from $O(\text{Subtree})$ top-down reconciliation to $O(\Delta \text{Subscribers})$ topological propagation.

---

## Subtree Flood vs Topological Laser

When state mutates inside a pull-based Virtual DOM runtime, the engine cannot know a priori which descendant JSX expressions depend on that variable. To preserve determinism, it cascades down every child component function, allocates fresh ephemeral VDOM descriptors, and diffs old against new—unless you manually erect `memo` dams to contain the blast radius.

Fine-grained reactive runtimes (Solid, Svelte 5 Runes, Vue Vapor, Preact Signals) reify an explicit Directed Acyclic Graph (DAG) at read time. Components execute **once** to wire signal-to-DOM subscriptions, then step out of the frame budget forever.

```html preview title="VDOM Subtree Flood vs Signal Laser DAG Race"
<style>
  :root {
    --panel: rgba(248, 250, 252, 0.94);
    --canvas: rgba(241, 245, 249, 0.92);
    --ink: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, rgba(148, 163, 184, 0.35));
    --accent: var(--docs-accent, #0ea5e9);
    --amber: #f59e0b;
    --emerald: #10b981;
    --violet: #8b5cf6;
    --rose: #f43f5e;
    --sky: #0ea5e9;
    --node-idle: rgba(148, 163, 184, 0.16);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --panel: rgba(15, 23, 42, 0.8);
      --canvas: rgba(2, 6, 23, 0.65);
      --node-idle: rgba(30, 41, 59, 0.88);
    }
  }
  :root[data-theme="dark"], .dark {
    --panel: rgba(15, 23, 42, 0.8);
    --canvas: rgba(2, 6, 23, 0.65);
    --node-idle: rgba(30, 41, 59, 0.88);
  }

  .race-root {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    color: var(--ink);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--panel);
  }
  .btn-group {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .act-btn {
    cursor: pointer;
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--canvas);
    color: var(--head);
    font-size: 11.5px;
    font-weight: 650;
    transition: all 0.14s ease;
  }
  .act-btn:hover {
    border-color: var(--accent);
  }
  .act-btn.sig-a {
    background: rgba(16, 185, 129, 0.14);
    border-color: rgba(16, 185, 129, 0.5);
    color: var(--emerald);
  }
  .act-btn.ctx {
    background: rgba(139, 92, 246, 0.14);
    border-color: rgba(139, 92, 246, 0.5);
    color: var(--violet);
  }
  .act-btn.toggle-on {
    background: rgba(14, 165, 233, 0.16);
    border-color: var(--sky);
    color: var(--sky);
  }
  .act-btn.glitch-mode {
    background: rgba(244, 63, 94, 0.15);
    border-color: var(--rose);
    color: var(--rose);
  }

  .trees-wrap {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  @media (max-width: 640px) {
    .trees-wrap {
      grid-template-columns: 1fr;
    }
  }
  .tree-card {
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--panel);
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tc-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .tc-title {
    font-size: 12.5px;
    font-weight: 750;
    color: var(--head);
  }
  .tc-badge {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid var(--border);
    color: var(--muted);
  }

  .svg-stage {
    background: var(--canvas);
    border: 1px solid var(--border);
    border-radius: 9px;
    width: 100%;
    height: 252px;
    display: block;
  }

  .tree-edge {
    stroke: rgba(148, 163, 184, 0.34);
    stroke-width: 1.5;
    fill: none;
  }
  .t-node rect {
    fill: var(--node-idle);
    stroke: rgba(148, 163, 184, 0.45);
    stroke-width: 1.3;
    transition: fill 0.2s ease, stroke 0.2s ease;
  }
  .t-node text {
    fill: var(--head);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 9.5px;
    font-weight: 650;
    pointer-events: none;
  }
  .t-node.flood rect {
    fill: rgba(245, 158, 11, 0.28);
    stroke: var(--amber);
    stroke-width: 2;
  }
  .t-node.commit rect {
    fill: rgba(16, 185, 129, 0.3);
    stroke: var(--emerald);
    stroke-width: 2.2;
  }
  .t-node.shielded rect {
    fill: rgba(14, 165, 233, 0.2);
    stroke: var(--sky);
    stroke-dasharray: 3 2;
    stroke-width: 2;
  }
  .t-node.dirty-mark rect {
    fill: rgba(139, 92, 246, 0.26);
    stroke: var(--violet);
    stroke-width: 2;
  }
  .t-node.glitch-hit rect {
    fill: rgba(244, 63, 94, 0.32);
    stroke: var(--rose);
    stroke-width: 2.3;
  }

  @keyframes laserShoot {
    0% { stroke-dashoffset: 260; opacity: 1; }
    65% { stroke-dashoffset: 0; opacity: 1; }
    100% { stroke-dashoffset: 0; opacity: 0.18; }
  }
  .laser-beam {
    fill: none;
    stroke: var(--emerald);
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-dasharray: 260;
    stroke-dashoffset: 260;
    opacity: 0;
  }
  .laser-beam.fire {
    animation: laserShoot 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
  .laser-beam.dirty-wire {
    stroke: var(--violet);
    stroke-width: 2;
  }
  .laser-beam.glitch-wire {
    stroke: var(--rose);
    stroke-width: 2.4;
  }

  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding-top: 4px;
    border-top: 1px dashed var(--border);
    color: var(--muted);
  }
  .kpi-strip strong {
    color: var(--head);
    display: block;
    font-size: 12px;
  }
  .status-banner {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    padding: 7px 11px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--canvas);
    color: var(--muted);
    display: flex;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
</style>

<div class="race-root">
  <div class="toolbar">
    <div class="btn-group">
      <button type="button" class="act-btn sig-a" id="btn-sig-a">Mutate Signal A (#10)</button>
      <button type="button" class="act-btn ctx" id="btn-ctx">Mutate Context (#8 &amp; #12)</button>
      <button type="button" class="act-btn" id="btn-diamond">Run Diamond Glitch Test</button>
    </div>
    <div class="btn-group">
      <button type="button" class="act-btn" id="btn-memo">memo(#3): OFF</button>
      <button type="button" class="act-btn" id="btn-alg">Diamond Mode: Push-Pull (0 Glitch)</button>
    </div>
  </div>

  <div class="trees-wrap">
    <!-- LEFT: VDOM 12-Node Tree -->
    <div class="tree-card">
      <div class="tc-header">
        <span class="tc-title">Coarse Pull VDOM (12 Nodes)</span>
        <span class="tc-badge" id="vd-complex">O(Subtree) Sweep</span>
      </div>
      <svg class="svg-stage" id="svg-vdom" viewBox="0 0 320 236"></svg>
      <div class="kpi-strip">
        <div>Fn Calls<strong id="k-vd-calls">0</strong></div>
        <div>Diffed Nodes<strong id="k-vd-diff">0</strong></div>
        <div>DOM Patches<strong id="k-vd-dom" style="color:var(--emerald)">0</strong></div>
      </div>
    </div>

    <!-- RIGHT: Fine-Grained Push-Pull DAG -->
    <div class="tree-card">
      <div class="tc-header">
        <span class="tc-title">Push-Pull Signal DAG (12 Nodes)</span>
        <span class="tc-badge" id="sg-complex">O(Δ Subscribers)</span>
      </div>
      <svg class="svg-stage" id="svg-sig" viewBox="0 0 320 236"></svg>
      <div class="kpi-strip">
        <div>Component Runs<strong id="k-sg-calls" style="color:var(--emerald)">0</strong></div>
        <div>DOM / Effect Runs<strong id="k-sg-dom" style="color:var(--emerald)">0</strong></div>
        <div>Torn Glitches<strong id="k-sg-glitch">0</strong></div>
      </div>
    </div>
  </div>

  <div class="status-banner">
    <span id="race-log">Click "Mutate Signal A" to race top-down subtree diffing against direct signal laser propagation.</span>
  </div>
</div>

<script>
  (function () {
    // 12-node component tree coordinates & parent links
    var NODES = [
      { id: 1, label: '#1 App', x: 160, y: 24, depth: 0, p: null, branch3: false },
      { id: 2, label: '#2 Shell', x: 92, y: 72, depth: 1, p: 1, branch3: false },
      { id: 3, label: '#3 Side', x: 228, y: 72, depth: 1, p: 1, branch3: true },
      { id: 4, label: '#4 Nav', x: 52, y: 124, depth: 2, p: 2, branch3: false },
      { id: 5, label: '#5 Feed', x: 132, y: 124, depth: 2, p: 2, branch3: false },
      { id: 6, label: '#6 Menu', x: 196, y: 124, depth: 2, p: 3, branch3: true },
      { id: 7, label: '#7 Ads', x: 268, y: 124, depth: 2, p: 3, branch3: true },
      { id: 8, label: '#8 Theme', x: 34, y: 184, depth: 3, p: 4, branch3: false },
      { id: 9, label: '#9 Card', x: 94, y: 184, depth: 3, p: 5, branch3: false },
      { id: 10, label: '#10 SigA', x: 154, y: 184, depth: 3, p: 5, branch3: false },
      { id: 11, label: '#11 Item', x: 214, y: 184, depth: 3, p: 6, branch3: true },
      { id: 12, label: '#12 CtxB', x: 278, y: 184, depth: 3, p: 7, branch3: true }
    ];

    var byId = {};
    NODES.forEach(function (n) { byId[n.id] = n; });

    var memoOn = false;
    var naivePush = false;
    var timers = [];

    function clearTimers() {
      while (timers.length) clearTimeout(timers.pop());
    }

    function buildTreeSvg(svgId, prefix, withLasers) {
      var svg = document.getElementById(svgId);
      var ns = 'http://www.w3.org/2000/svg';
      svg.innerHTML = '';

      NODES.forEach(function (n) {
        if (!n.p) return;
        var p = byId[n.p];
        var line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', String(p.x));
        line.setAttribute('y1', String(p.y + 12));
        line.setAttribute('x2', String(n.x));
        line.setAttribute('y2', String(n.y - 12));
        line.setAttribute('class', 'tree-edge');
        svg.appendChild(line);
      });

      if (withLasers) {
        var laserLayer = document.createElementNS(ns, 'g');
        laserLayer.setAttribute('id', 'laser-layer');
        svg.appendChild(laserLayer);
      }

      NODES.forEach(function (n) {
        var g = document.createElementNS(ns, 'g');
        g.setAttribute('class', 't-node');
        g.setAttribute('id', prefix + '-' + n.id);
        var rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String(n.x - 27));
        rect.setAttribute('y', String(n.y - 12));
        rect.setAttribute('width', '54');
        rect.setAttribute('height', '24');
        rect.setAttribute('rx', '6');
        var txt = document.createElementNS(ns, 'text');
        txt.setAttribute('x', String(n.x));
        txt.setAttribute('y', String(n.y + 3.5));
        txt.setAttribute('text-anchor', 'middle');
        txt.textContent = n.label;
        g.appendChild(rect);
        g.appendChild(txt);
        svg.appendChild(g);
      });
    }

    buildTreeSvg('svg-vdom', 'vdn', false);
    buildTreeSvg('svg-sig', 'sgn', true);

    function resetVisuals() {
      clearTimers();
      NODES.forEach(function (n) {
        var v = document.getElementById('vdn-' + n.id);
        var s = document.getElementById('sgn-' + n.id);
        if (v) v.setAttribute('class', memoOn && n.id === 3 ? 't-node shielded' : 't-node');
        if (s) s.setAttribute('class', 't-node');
      });
      var ll = document.getElementById('laser-layer');
      if (ll) ll.innerHTML = '';
    }

    function shootLaser(x1, y1, x2, y2, extraClass) {
      var ll = document.getElementById('laser-layer');
      if (!ll) return;
      var ns = 'http://www.w3.org/2000/svg';
      var path = document.createElementNS(ns, 'path');
      var cx = (x1 + x2) / 2;
      var cy = Math.min(y1, y2) - 14;
      path.setAttribute('d', 'M ' + x1 + ' ' + y1 + ' Q ' + cx + ' ' + cy + ' ' + x2 + ' ' + y2);
      path.setAttribute('class', 'laser-beam ' + (extraClass || ''));
      ll.appendChild(path);
      void path.getBoundingClientRect();
      path.classList.add('fire');
    }

    document.getElementById('btn-memo').addEventListener('click', function () {
      memoOn = !memoOn;
      var btn = document.getElementById('btn-memo');
      btn.textContent = memoOn ? 'memo(#3): ON (Shield)' : 'memo(#3): OFF';
      btn.classList.toggle('toggle-on', memoOn);
      resetVisuals();
      document.getElementById('race-log').textContent = memoOn
        ? 'React.memo(#3) armed: VDOM subtree #3/#6/#7/#11/#12 is shielded unless Context pierces it.'
        : 'React.memo(#3) removed: top-level state changes flood all 12 VDOM component functions.';
    });

    document.getElementById('btn-alg').addEventListener('click', function () {
      naivePush = !naivePush;
      var btn = document.getElementById('btn-alg');
      btn.textContent = naivePush
        ? 'Diamond Mode: Naive Push (Glitches!)'
        : 'Diamond Mode: Push-Pull (0 Glitch)';
      btn.classList.toggle('glitch-mode', naivePush);
    });

    document.getElementById('btn-sig-a').addEventListener('click', function () {
      resetVisuals();
      var visited = 0;
      NODES.forEach(function (n) {
        if (memoOn && n.branch3) {
          if (n.id === 3) {
            document.getElementById('vdn-3').setAttribute('class', 't-node shielded');
          }
          return;
        }
        visited += 1;
        timers.push(setTimeout(function () {
          var el = document.getElementById('vdn-' + n.id);
          if (el) el.setAttribute('class', n.id === 10 ? 't-node commit' : 't-node flood');
        }, n.depth * 115));
      });

      // Right side: direct signal laser from root signal atom straight to #10!
      shootLaser(160, 24, byId[10].x, byId[10].y, '');
      timers.push(setTimeout(function () {
        document.getElementById('sgn-10').setAttribute('class', 't-node commit');
      }, 150));

      document.getElementById('k-vd-calls').textContent = String(visited);
      document.getElementById('k-vd-diff').textContent = String(visited);
      document.getElementById('k-vd-dom').textContent = '1';
      document.getElementById('k-sg-calls').textContent = '0';
      document.getElementById('k-sg-dom').textContent = '1';
      document.getElementById('k-sg-glitch').textContent = '0';
      document.getElementById('race-log').textContent =
        'Mutate Signal A: VDOM ran ' + visited + ' component fns to find #10; Signal DAG fired 1 emerald laser directly to #10 (0 component re-runs).';
    });

    document.getElementById('btn-ctx').addEventListener('click', function () {
      resetVisuals();
      // Context pierces React.memo on consumers, while parent tree floods!
      NODES.forEach(function (n) {
        if (memoOn && n.branch3 && n.id !== 12) {
          if (n.id === 3) document.getElementById('vdn-3').setAttribute('class', 't-node shielded');
          return;
        }
        timers.push(setTimeout(function () {
          var isTarget = n.id === 8 || n.id === 12;
          document.getElementById('vdn-' + n.id).setAttribute('class', isTarget ? 't-node commit' : 't-node flood');
        }, n.depth * 115));
      });

      var vdCount = memoOn ? 8 : 12;
      shootLaser(160, 24, byId[8].x, byId[8].y, '');
      shootLaser(160, 24, byId[12].x, byId[12].y, '');
      timers.push(setTimeout(function () {
        document.getElementById('sgn-8').setAttribute('class', 't-node commit');
        document.getElementById('sgn-12').setAttribute('class', 't-node commit');
      }, 160));

      document.getElementById('k-vd-calls').textContent = String(vdCount);
      document.getElementById('k-vd-diff').textContent = String(vdCount);
      document.getElementById('k-vd-dom').textContent = '2';
      document.getElementById('k-sg-calls').textContent = '0';
      document.getElementById('k-sg-dom').textContent = '2';
      document.getElementById('k-sg-glitch').textContent = '0';
      document.getElementById('race-log').textContent =
        'Mutate Context: VDOM cascaded across ' + vdCount + ' nodes; Signal DAG jumped straight to subscribers #8 & #12.';
    });

    document.getElementById('btn-diamond').addEventListener('click', function () {
      resetVisuals();
      document.getElementById('k-vd-calls').textContent = '—';
      document.getElementById('k-vd-diff').textContent = '—';
      document.getElementById('k-vd-dom').textContent = '—';
      // Diamond: #2 (Source S) -> #4 (Memo B) & #5 (Memo C) -> #9 (Effect D = B + C)
      var s = byId[2], b = byId[4], c = byId[5], d = byId[9];
      document.getElementById('sgn-2').setAttribute('class', 't-node dirty-mark');

      if (naivePush) {
        // Glitchy eager push: S -> B -> D (runs with stale C!), then S -> C -> D (runs 2nd time!)
        shootLaser(s.x, s.y, b.x, b.y, 'glitch-wire');
        timers.push(setTimeout(function () {
          document.getElementById('sgn-4').setAttribute('class', 't-node flood');
          shootLaser(b.x, b.y, d.x, d.y, 'glitch-wire');
          document.getElementById('sgn-9').setAttribute('class', 't-node glitch-hit');
        }, 160));
        timers.push(setTimeout(function () {
          shootLaser(s.x, s.y, c.x, c.y, 'dirty-wire');
          document.getElementById('sgn-5').setAttribute('class', 't-node flood');
          shootLaser(c.x, c.y, d.x, d.y, '');
        }, 380));
        timers.push(setTimeout(function () {
          document.getElementById('sgn-9').setAttribute('class', 't-node commit');
        }, 560));

        document.getElementById('k-sg-calls').textContent = '0';
        document.getElementById('k-sg-dom').textContent = '2 (Double!)';
        document.getElementById('k-sg-glitch').textContent = '1 TORN READ';
        document.getElementById('race-log').textContent =
          'GLITCH DETECTED (Naive Push): #9 evaluated B_new + C_stale first, flashing an impossible torn state before C caught up!';
      } else {
        // Two-phase Push-Pull: Phase 1 marks #4, #5, #9 DIRTY; Phase 2 pulls #9 ONCE glitch-free!
        shootLaser(s.x, s.y, b.x, b.y, 'dirty-wire');
        shootLaser(s.x, s.y, c.x, c.y, 'dirty-wire');
        timers.push(setTimeout(function () {
          document.getElementById('sgn-4').setAttribute('class', 't-node dirty-mark');
          document.getElementById('sgn-5').setAttribute('class', 't-node dirty-mark');
          document.getElementById('sgn-9').setAttribute('class', 't-node dirty-mark');
        }, 140));
        timers.push(setTimeout(function () {
          shootLaser(b.x, b.y, d.x, d.y, '');
          shootLaser(c.x, c.y, d.x, d.y, '');
          document.getElementById('sgn-9').setAttribute('class', 't-node commit');
        }, 340));

        document.getElementById('k-sg-calls').textContent = '0';
        document.getElementById('k-sg-dom').textContent = '1 (Exact)';
        document.getElementById('k-sg-glitch').textContent = '0 (Glitch-Free)';
        document.getElementById('race-log').textContent =
          'TWO-PHASE PUSH-PULL: Phase 1 pushed DIRTY flags across #4 & #5; Phase 2 lazily pulled #9 ONCE with consistent B_new + C_new!';
      }
    });
  })();
</script>
```

---

## Why Naive Push Fails: The Two-Phase Push-Pull Algorithm

Early observable libraries (classic `EventEmitter` chains and synchronous stream pipes) suffered from **metastable glitches** whenever two derived computations converged in a diamond (`Signal S -> Memo B & Memo C -> Effect D`). If `S` eagerly pushes values down the left branch first, `Effect D` momentarily observes `B_new` paired with `C_old`—rendering an impossible intermediate state out of lockstep with reality.

Modern signal engines (Solid, Vue 3.4+, Preact Signals, Angular Signals, Svelte 5) eliminate glitches by splitting propagation into two cheap, deterministic phases:

```mermaid
flowchart TB
    S["Signal.set(nextValue)"] --> EQ{"Object.is(prev, next)?"}
    EQ -- "Equal (Idempotent)" --> NOOP["Abort: 0 Work Scheduled"]
    EQ -- "Changed" --> P1["Phase 1 (PUSH): Walk Subscriber Edges"]
    P1 --> MARK["Mark Direct Memos DIRTY & Downstream Effects MAYBE_DIRTY"]
    MARK --> Q["Enqueue Root Render Effects in Scheduler Queue"]
    Q --> P2["Phase 2 (PULL): Effect Lazily Reads Upstream Memos"]
    P2 --> TOPO["Evaluate Upstream B and C in Topological Order"]
    TOPO --> CHANGED{"Did Memo Output Actually Change?"}
    CHANGED -- "No (Absorbed)" --> SHORT["Short-Circuit: Clear MAYBE_DIRTY Flag"]
    CHANGED -- "Yes" --> DOM["Commit Single Glitch-Free DOM Patch"]
```

<steps>
<step title="Phase 1 — Eager Push of Lightweight Dirty Flags (Zero Math)">

When `count.set(2)` fires, the runtime performs **zero** derived user calculations. It walks downstream subscriber pointers and flips 2-bit integer flags (`CLEAN -> DIRTY` on direct children, `MAYBE_DIRTY` on transitive leaves), queueing terminal DOM effects once.

</step>
<step title="Phase 2 — Lazy Topological Pull & Early Cutoff">

When the scheduled DOM effect finally pulls its dependencies, it recursively validates upstream memos first. Both branches of any diamond settle before the join node executes—and if an upstream memo like `isEven = count() % 2 === 0` recomputes to the same boolean, propagation short-circuits before touching the DOM.

</step>
</steps>

---

## Surface Syntax vs Runtime Wiring: Why Compilers Exist

Peel back React Compiler (`useMemoCache`) versus Signals to see what each abstraction papers over under the hood:

<tabs>
<tab title="Compiler-Memoized VDOM (React 19+)">

```tsx
// Surface looks plain, but compiler injects a slot array $[0..N]
// to cache JSX subtrees whenever 'items' reference stays identical.
function PriceSummary({ items, theme }) {
  const total = items.reduce((sum, x) => sum + x.price, 0);
  return <aside className={theme}>{total}</aside>;
}
```

**Trade-off**: Compiler memoization amortizes wasted subtree diffs without changing React's mental model, yet the runtime still walks component fibers top-down and trips whenever unstable object literals break referential equality.

</tab>
<tab title="Auto-Tracked Signal Stack (Solid / Svelte 5)">

```ts
// Under the hood: a 12-line global observer stack reifies the DAG!
let activeEffect = null;
export function signal(val) {
  const subs = new Set();
  return {
    get: () => (activeEffect && subs.add(activeEffect), val),
    set: (next) => { val = next; subs.forEach((fn) => schedule(fn)); }
  };
}
```

**Trade-off**: `signal.get()` performs inversion of control at runtime—whoever is currently on top of `activeEffect` automatically subscribes. Beware the leaky abstraction: reading a signal *after* an `await` boundary misses the tracking frame unless explicitly wrapped.

</tab>
</tabs>

---

## Architectural Trade-Off Matrix

| Dimension | Un-Memoized VDOM | Compiler-Memoized VDOM | Fine-Grained Push-Pull DAG |
| :--- | :--- | :--- | :--- |
| **Mental Model Primitive** | Pure snapshot function per render | Auto-cached snapshot slots | Persistent live value cells |
| **Component Function Calls** | Every state update in ancestor | Skipped only when props `Object.is` match | **Exactly once** on mount |
| **Stale Closure Vulnerability** | High (old render lexical scopes linger) | Medium (compiler flags mutability) | Zero (signals box live current value) |
| **Async / Concurrent Tearing** | Native Fiber time-slicing & transitions | Native Fiber transitions | Requires explicit forked reactive transactions |
| **Worst-Case Bottleneck** | High-frequency 60fps pointer/tick state | Object identity churn defeating cache | Massive dynamic graph creation/disposal |

---

## Continue Exploring

<cards cols="2">
<card title="One Equation: UI = f(State)" icon="sparkles" badge="00 · Overview" href="./00-README.md">

Return to the four-paradigm Rosetta Stone comparing imperative DOM surgery, VDOM snapshots, signals, and server streams.

</card>
<card title="CSR, SSR, Streaming RSC & Islands" icon="globe" badge="02 · Next Chapter" href="./02-RENDERING-SPECTRUM-CSR-SSR-RSC-AND-ISLANDS.md">

Zoom out from single-tab memory graphs to the network wire: where and when components execute across DB, Edge, and Browser.

</card>
</cards>
