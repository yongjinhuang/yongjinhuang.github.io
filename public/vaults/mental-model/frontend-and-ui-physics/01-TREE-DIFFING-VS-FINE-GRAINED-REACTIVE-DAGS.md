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

```html preview title="Why Naive Push Fails: The Two-Phase Push-Pull Algorithm"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Naive Push Fails: The Two-Phase Push-Pull Algorithm</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Mental Model</p>
    <h1>Why Naive Push Fails: The Two-Phase Push-Pull Algorithm</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1212" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-tree-diffing-vs-fine-grained-reac-0-title 01-tree-diffing-vs-fine-grained-reac-0-desc">
        <title id="01-tree-diffing-vs-fine-grained-reac-0-title">Why Naive Push Fails: The Two-Phase Push-Pull Algorithm</title>
        <desc id="01-tree-diffing-vs-fine-grained-reac-0-desc">Architecture diagram for Why Naive Push Fails: The Two-Phase Push-Pull Algorithm illustrating relationships across Signal.set(nextValue), Object.is(prev, next)?, Abort: 0 Work Scheduled, Phase 1 (PUSH): Walk Subscriber E</desc>
        <defs>
          <pattern id="01-tree-diffing-vs-fine-grained-reac-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-tree-diffing-vs-fine-grained-reac-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-tree-diffing-vs-fine-grained-reac-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-tree-diffing-vs-fine-grained-reac-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-tree-diffing-vs-fine-grained-reac-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-tree-diffing-vs-fine-grained-reac-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 478,104 V 124 H 482 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 451,232 V 244 Q 451,252 443,252 H 388 Q 380,252 380,260 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path class="dd-line-muted" d="M 513,232 V 260 Q 513,268 521,268 H 558 Q 566,268 566,276 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path class="dd-line-muted" d="M 570,372 V 384 Q 570,392 562,392 H 496 Q 488,392 488,400 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,492 V 504 Q 472,512 480,512 H 484 Q 492,512 492,520 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,612 V 624 Q 468,632 476,632 H 477 Q 485,632 485,640 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path class="dd-line-muted" d="M 475,736 V 756 H 480 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,856 V 876 H 482 V 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path class="dd-line-muted" d="M 457,988 V 1000 Q 457,1008 449,1008 H 360 Q 352,1008 352,1016 V 1068" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path class="dd-line-muted" d="M 523,988 V 1016 Q 523,1024 531,1024 H 572 Q 580,1024 580,1032 V 1068" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-tree-diffing-vs-fine-grained-reac-0-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 478,104 V 124 H 482 V 168"/>
        <rect class="dd-mask" x="366" y="259" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="268" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EQUAL (IDEMPOTE…</text>
        <rect class="dd-mask" x="514" y="249" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="540" y="258" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHANGED</text>
        <rect class="dd-mask" x="362" y="1015" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="1024" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (ABSORBED)</text>
        <rect class="dd-mask" x="536" y="1005" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="1014" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Signal.set(nextValue), Object.is(prev, next)?">
          <rect class="dd-mask" x="384" y="48" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="48" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Signal.set(nextValue)</text>
          <rect class="dd-mask" x="384" y="168" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="168" width="196" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="412" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="482" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Object.is(prev, next)?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Abort, Phase 1 (PUSH)">
          <rect class="dd-mask" x="312" y="312" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="312" width="136" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="380" y="338" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Abort</text>
          <text class="dd-txt-muted" x="380" y="356" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">0 Work Scheduled</text>
          <rect class="dd-mask" x="488" y="312" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="488" y="312" width="156" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="566" y="338" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 1 (PUSH)</text>
          <text class="dd-txt-muted" x="566" y="356" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Walk Subscriber Edges</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Mark Direct Memos DIRTY &amp; Downstream Effects MAYBE_DI…">
          <rect class="dd-mask" x="364" y="436" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="436" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="461" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mark Direct Memos DIRTY &amp;</text>
          <text class="dd-txt-ink" x="480" y="476" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Downstream Effects MAYBE_DI…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Enqueue Root Render Effects in Scheduler Queue">
          <rect class="dd-mask" x="364" y="556" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="556" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="581" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Enqueue Root Render Effects</text>
          <text class="dd-txt-ink" x="480" y="596" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">in Scheduler Queue</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Phase 2 (PULL)">
          <rect class="dd-mask" x="368" y="676" width="228" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="676" width="228" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="702" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 2 (PULL)</text>
          <text class="dd-txt-muted" x="482" y="720" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Effect Lazily Reads Upstream Memos</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Evaluate Upstream B and C in Topological Order">
          <rect class="dd-mask" x="372" y="800" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="800" width="216" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="825" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evaluate Upstream B and C</text>
          <text class="dd-txt-ink" x="480" y="840" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">in Topological Order</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Did Memo Output Actually Change?">
          <rect class="dd-mask" x="376" y="920" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="920" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="926" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="404" y="935" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="482" y="958" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Did Memo Output Actually</text>
          <text class="dd-txt-ink" x="482" y="973" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Change?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Short-Circuit, Commit Single Glitch-Free DOM Patch">
          <rect class="dd-mask" x="272" y="1068" width="160" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="1068" width="160" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="352" y="1094" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Short-Circuit</text>
          <text class="dd-txt-muted" x="352" y="1112" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Clear MAYBE_DIRTY Flag</text>
          <rect class="dd-mask" x="472" y="1068" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="1068" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="580" y="1093" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Commit Single Glitch-Free</text>
          <text class="dd-txt-ink" x="580" y="1108" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DOM Patch</text>
        </g>
        <line class="dd-rule" x1="40" y1="1160" x2="920" y2="1160" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1176" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1188" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1196" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1188" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1196" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1188" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1196" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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
