# The 16.67ms Heartbeat: Event Loop, Microtasks & the Pixel Pipeline

> [!IMPORTANT] Mental Model Thesis
> Mutating a DOM property never paints pixels immediately; under the hood, a single-threaded **Event Loop** pops one macrotask per turn, drains the **Microtask Queue** to total exhaustion, and only crosses the **16.67ms VSync gate** into the 5-stage **Pixel Pipeline** when JavaScript finally yields.

Most UI jank masquerades as "slow framework code" when the real culprit is scheduling choreography. Once you peel back async syntax, every dropped frame boils down to starving the VSync gate or forcing synchronous geometry recalculations mid-turn.

---

## 1. Rotary Choreography: One Macrotask, All Microtasks, Then Render

A 60Hz display refreshes once every $16.67\,\text{ms}$ ($8.33\,\text{ms}$ at 120Hz ProMotion). Because JavaScript shares the main thread with style calculation, layout, and paint recording, the browser enforces a strict, deterministic turn order:

<steps>
<step title="Pop Exactly One Macrotask">

Dequeue a single task from the Macrotask Queue (`setTimeout`, `MessageChannel`, DOM click/input dispatch, or network callback) and run its call stack to completion.

</step>
<step title="Drain the Microtask Checkpoint to Zero">

Execute **every** queued microtask (`Promise.then`, `await` continuations, `queueMicrotask`, `MutationObserver`)—including new microtasks enqueued while draining! If microtasks recursively enqueue more microtasks, the render gate is starved indefinitely.

</step>
<step title="Cross the VSync Gate into the 5-Stage Pixel Pipeline">

Only when a $16.67\,\text{ms}$ hardware VSync pulse arrives—and the call stack plus microtask ring are empty—does the browser run `requestAnimationFrame` callbacks, compute **Style**, solve **Layout**, record **Paint** lists, and hand textures to **GPU Composite**.

</step>
</steps>

### Live 60fps Telemetry Lab: Event-Loop & VSync Rotary Wheel

Inject workloads into the live `<canvas>` engine below to watch how macrotask yielding, recursive `Promise` floods, layout thrashing, and GPU compositor bypasses reshape frame delivery.

```html preview title="60fps Browser Event-Loop & VSync Rotary Wheel"
<style>
  :root {
    --panel-bg: #f8fafc;
    --well-bg: rgba(15, 23, 42, 0.04);
    --line: rgba(100, 116, 139, 0.26);
    --ink: var(--docs-fg, #0f172a);
    --ink-head: var(--docs-heading, #020617);
    --ink-muted: var(--docs-muted, #475569);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --panel-bg: rgba(15, 23, 42, 0.72);
      --well-bg: rgba(2, 6, 23, 0.58);
      --line: rgba(148, 163, 184, 0.24);
    }
  }
  :root[data-theme="dark"], .dark {
    --panel-bg: rgba(15, 23, 42, 0.72);
    --well-bg: rgba(2, 6, 23, 0.58);
    --line: rgba(148, 163, 184, 0.24);
  }

  .wheel-lab {
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--panel-bg);
    padding: 13px 15px;
    user-select: none;
  }
  .hud-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
  }
  .hud-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    align-items: center;
  }
  .hud-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--well-bg);
    color: var(--ink-head);
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .strobe-pill {
    transition: background 0.08s ease, color 0.08s ease, border-color 0.08s ease;
  }
  .strobe-pill.flash {
    background: rgba(244, 63, 94, 0.22);
    border-color: #f43f5e;
    color: #f43f5e;
  }
  .canvas-wrap {
    border-radius: 11px;
    border: 1px solid var(--line);
    background: var(--well-bg);
    overflow: hidden;
  }
  canvas {
    display: block;
    width: 100%;
    height: 295px;
  }
  .btn-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 10px;
  }
  .act-btn {
    border: 1px solid var(--line);
    background: var(--well-bg);
    color: var(--ink-head);
    font-size: 11.5px;
    font-weight: 700;
    padding: 6px 10px;
    border-radius: 8px;
    cursor: pointer;
    transition: transform 0.1s ease, border-color 0.15s ease;
  }
  .act-btn:active { transform: scale(0.98); }
  .act-btn.macro { border-color: rgba(14, 165, 233, 0.5); color: #0ea5e9; }
  .act-btn.micro { border-color: rgba(244, 63, 94, 0.55); color: #f43f5e; background: rgba(244, 63, 94, 0.08); }
  .act-btn.thrash { border-color: rgba(245, 158, 11, 0.55); color: #f59e0b; }
  .act-btn.gpu { border-color: rgba(16, 185, 129, 0.55); color: #10b981; background: rgba(16, 185, 129, 0.08); }

  .trace-line {
    margin-top: 8px;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: var(--well-bg);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    color: var(--ink-muted);
  }
</style>

<div class="wheel-lab">
  <div class="hud-row">
    <div class="hud-badges">
      <span class="hud-pill" id="fpsPill" style="color:#10b981;border-color:rgba(16,185,129,0.45)">60 FPS · VSYNC LOCKED</span>
      <span class="hud-pill" id="budgetPill">Frame: 2.6ms / 16.67ms</span>
      <span class="hud-pill" id="queuePill">Macro: 1 · Micro: 0</span>
    </div>
    <span class="hud-pill strobe-pill" id="dropPill">Dropped Frames: 0</span>
  </div>

  <div class="canvas-wrap">
    <canvas id="loopCanvas"></canvas>
  </div>

  <div class="btn-strip">
    <button type="button" class="act-btn macro" id="btnMacro">+ Enqueue Macrotask</button>
    <button type="button" class="act-btn micro" id="btnMicro">Flood Promise Microtasks (Starve Render!)</button>
    <button type="button" class="act-btn thrash" id="btnThrash">Trigger Layout Thrashing</button>
    <button type="button" class="act-btn gpu" id="btnGpu">Run Compositor-Only Transform</button>
    <button type="button" class="act-btn" id="btnReset">Reset</button>
  </div>

  <div class="trace-line" id="traceBox">
    Idle 60Hz heartbeat: Event Loop yields cleanly every turn, opening the 16.67ms VSync gate on schedule.
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('loopCanvas');
  var ctx = canvas.getContext('2d');
  var fpsPill = document.getElementById('fpsPill');
  var budgetPill = document.getElementById('budgetPill');
  var queuePill = document.getElementById('queuePill');
  var dropPill = document.getElementById('dropPill');
  var traceBox = document.getElementById('traceBox');

  var W = 740, H = 295;
  function syncCanvasSize() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(320, Math.round(rect.width));
    H = Math.round(rect.height || 295);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  syncCanvasSize();
  window.addEventListener('resize', syncCanvasSize);

  var state = {
    outerAngle: 0,
    innerAngle: 0,
    macroOrbs: [0.4],
    microOrbs: [],
    starveTimer: 0,
    thrashTimer: 0,
    gpuTimer: 0,
    packets: [],
    dropped: 0,
    strobeFlash: 0,
    vsyncClock: 0
  };

  function isDarkTheme() {
    var root = document.documentElement;
    if (root.dataset.theme === 'dark' || root.classList.contains('dark')) return true;
    if (root.dataset.theme === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  document.getElementById('btnMacro').addEventListener('click', function() {
    for (var i = 0; i < 3; i++) {
      state.macroOrbs.push((Math.random() * Math.PI * 2));
    }
    traceBox.textContent = 'Enqueued 3 Macrotasks (setTimeout / MessageChannel): only ONE pops per turn, yielding to VSync between turns!';
  });

  document.getElementById('btnMicro').addEventListener('click', function() {
    state.starveTimer = 175;
    state.microOrbs = [];
    for (var i = 0; i < 14; i++) {
      state.microOrbs.push((i / 14) * Math.PI * 2);
    }
    traceBox.textContent = 'STARVATION: Promise.then recursively enqueues microtasks! Inner ring refuses to yield -> VSync gate LOCKED SHUT!';
  });

  document.getElementById('btnThrash').addEventListener('click', function() {
    state.thrashTimer = 165;
    state.gpuTimer = 0;
    traceBox.textContent = 'LAYOUT THRASHING: Reading offsetHeight after mutating style.width forces 8x synchronous Style <-> Layout reflows mid-frame!';
  });

  document.getElementById('btnGpu').addEventListener('click', function() {
    state.gpuTimer = 210;
    state.thrashTimer = 0;
    state.starveTimer = 0;
    state.microOrbs = [];
    traceBox.textContent = 'GPU FAST PATH: Animating transform & opacity skips Layout and Paint completely — silky 60fps on the Compositor thread!';
  });

  document.getElementById('btnReset').addEventListener('click', function() {
    state.macroOrbs = [0.5];
    state.microOrbs = [];
    state.starveTimer = 0;
    state.thrashTimer = 0;
    state.gpuTimer = 0;
    state.dropped = 0;
    dropPill.textContent = 'Dropped Frames: 0';
    dropPill.classList.remove('flash');
    traceBox.textContent = 'Reset to clean 60fps baseline: 1 macrotask turn -> empty microtask checkpoint -> smooth 16.67ms VSync commit.';
  });

  var STAGES = [
    { name: 'rAF', color: '#0ea5e9' },
    { name: 'Style', color: '#8b5cf6' },
    { name: 'Layout', color: '#f59e0b' },
    { name: 'Paint', color: '#ec4899' },
    { name: 'Composite', color: '#10b981' }
  ];

  function tick() {
    var dark = isDarkTheme();
    var ink = dark ? '#e2e8f0' : '#0f172a';
    var muted = dark ? '#94a3b8' : '#64748b';
    var trackStroke = dark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.25)';

    ctx.clearRect(0, 0, W, H);

    var starving = state.starveTimer > 0;
    var thrashing = !starving && state.thrashTimer > 0;
    var gpuFast = !starving && !thrashing && state.gpuTimer > 0;

    if (state.starveTimer > 0) {
      state.starveTimer--;
      if (state.starveTimer === 0) state.microOrbs = [];
    }
    if (state.thrashTimer > 0) state.thrashTimer--;
    if (state.gpuTimer > 0) state.gpuTimer--;
    if (state.strobeFlash > 0) state.strobeFlash--;

    // Advance rotary angles
    state.outerAngle += starving ? 0.004 : (thrashing ? 0.018 : 0.042);
    state.innerAngle -= starving ? 0.14 : 0.055;

    // VSync clock every ~28 render ticks in visual slow-motion so human eye tracks packets
    state.vsyncClock++;
    if (state.vsyncClock >= 26) {
      state.vsyncClock = 0;
      if (starving) {
        state.dropped += 3;
        state.strobeFlash = 14;
      } else if (thrashing) {
        state.dropped += 1;
        state.strobeFlash = 10;
        state.packets.push({ p: 0, fast: false, slow: true });
      } else {
        if (state.macroOrbs.length > 1) state.macroOrbs.pop();
        state.packets.push({ p: 0, fast: gpuFast, slow: false });
      }
    }

    // Update HUD
    var simFps = starving ? 0 : (thrashing ? 22 : 60);
    var simMs = starving ? '∞ BLOCKED' : (thrashing ? '38.4ms OVERRUN!' : (gpuFast ? '0.8ms GPU' : '2.7ms / 16.67ms'));
    fpsPill.textContent = simFps + ' FPS · ' + (starving ? 'RENDER STARVED!' : (thrashing ? 'JANK!' : (gpuFast ? 'GPU EXPRESS' : 'VSYNC LOCKED')));
    fpsPill.style.color = starving ? '#f43f5e' : (thrashing ? '#f59e0b' : '#10b981');
    fpsPill.style.borderColor = starving ? '#f43f5e' : (thrashing ? '#f59e0b' : 'rgba(16,185,129,0.45)');
    budgetPill.textContent = 'Frame: ' + simMs;
    queuePill.textContent = 'Macro: ' + state.macroOrbs.length + ' · Micro: ' + state.microOrbs.length;
    dropPill.textContent = 'Dropped Frames: ' + state.dropped;
    dropPill.classList.toggle('flash', state.strobeFlash > 0);

    // Geometry coordinates responsive to W
    var cx = Math.max(96, W * 0.19);
    var cy = H * 0.53;
    var rOuter = Math.min(76, W * 0.115);
    var rInner = rOuter * 0.56;
    var gateX = W * 0.38;

    // Strobe backdrop on dropped frame
    if (state.strobeFlash > 0) {
      ctx.fillStyle = 'rgba(244, 63, 94, ' + (state.strobeFlash * 0.008) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    // 1. Outer Macrotask Ring
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.strokeStyle = starving ? 'rgba(244,63,94,0.35)' : '#0ea5e9';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Rotating ticks on outer ring
    for (var t = 0; t < 8; t++) {
      var ang = state.outerAngle + (t * Math.PI / 4);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
    }

    // Macrotask Orbs
    state.macroOrbs.forEach(function(offset, idx) {
      var a = state.outerAngle + offset + idx * 0.9;
      var ox = cx + Math.cos(a) * rOuter;
      var oy = cy + Math.sin(a) * rOuter;
      ctx.beginPath();
      ctx.arc(ox, oy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#0ea5e9';
      ctx.fill();
    });

    // 2. Inner Microtask Ring
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.strokeStyle = starving ? '#f43f5e' : '#8b5cf6';
    ctx.lineWidth = starving ? 5 : 3.5;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    state.microOrbs.forEach(function(offset) {
      var a = state.innerAngle + offset;
      var mx = cx + Math.cos(a) * rInner;
      var my = cy + Math.sin(a) * rInner;
      ctx.beginPath();
      ctx.arc(mx, my, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = '#f43f5e';
      ctx.fill();
    });

    ctx.fillStyle = ink;
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EVENT LOOP', cx, 26);
    ctx.fillStyle = muted;
    ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('Outer: 1 Macro/turn', cx, H - 24);
    ctx.fillStyle = starving ? '#f43f5e' : '#8b5cf6';
    ctx.fillText(starving ? 'Inner: DRAINING ∞!' : 'Inner: All Microtasks', cx, H - 10);

    // Bridge from Wheel to VSync Gate
    ctx.beginPath();
    ctx.moveTo(cx + rOuter + 6, cy);
    ctx.lineTo(gateX - 10, cy);
    ctx.strokeStyle = starving ? '#f43f5e' : trackStroke;
    ctx.lineWidth = 3;
    ctx.stroke();

    // 3. 16.67ms VSync Gate
    var gateColor = starving ? '#f43f5e' : (thrashing ? '#f59e0b' : '#10b981');
    ctx.fillStyle = gateColor;
    var shutterGap = starving ? 0 : 22;
    ctx.fillRect(gateX - 4, cy - 58, 8, 58 - shutterGap);
    ctx.fillRect(gateX - 4, cy + shutterGap, 8, 58 - shutterGap);

    ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = gateColor;
    ctx.fillText('16.67ms VSync', gateX, 26);
    ctx.fillText(starving ? 'LOCKED!' : 'GATE OPEN', gateX, H - 14);

    // 4. 5-Stage Pixel Pipeline
    var pipeLeft = W * 0.46;
    var pipeRight = W - 38;
    var stepX = (pipeRight - pipeLeft) / (STAGES.length - 1);

    // Main track line
    ctx.beginPath();
    ctx.moveTo(gateX + 6, cy);
    ctx.lineTo(pipeRight, cy);
    ctx.strokeStyle = trackStroke;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Upper GPU Fast-Path Bypass Arc (rAF -> Composite)
    var xRaf = pipeLeft;
    var xComp = pipeRight;
    ctx.beginPath();
    ctx.moveTo(xRaf, cy - 18);
    ctx.quadraticCurveTo((xRaf + xComp) / 2, cy - 95, xComp, cy - 18);
    ctx.strokeStyle = gpuFast ? '#10b981' : (dark ? 'rgba(16,185,129,0.25)' : 'rgba(16,185,129,0.32)');
    ctx.lineWidth = gpuFast ? 3 : 1.6;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = gpuFast ? '#10b981' : muted;
    ctx.font = '700 10.5px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(
      W < 560 ? 'GPU Fast Path (transform / opacity)' : 'GPU Compositor Fast Path (transform / opacity)',
      (xRaf + xComp) / 2,
      cy - 64
    );

    // Lower Layout Thrashing Recoil Arc (Style <-> Layout)
    if (thrashing) {
      var xStyle = pipeLeft + stepX * 1;
      var xLayout = pipeLeft + stepX * 2;
      ctx.beginPath();
      ctx.moveTo(xLayout, cy + 20);
      ctx.quadraticCurveTo((xStyle + xLayout) / 2, cy + 74, xStyle, cy + 20);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.font = '700 10.5px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText('Forced Sync Reflow x8!', (xStyle + xLayout) / 2 + 8, cy + 66);
    }

    // Draw 5 Stage Nodes
    var boxW = Math.min(54, Math.max(38, stepX - 8));
    STAGES.forEach(function(st, i) {
      var sx = pipeLeft + stepX * i;
      var skipped = gpuFast && (i === 2 || i === 3);
      var hotThrash = thrashing && (i === 1 || i === 2);
      var label = (boxW < 48 && st.name === 'Composite') ? 'Comp' : st.name;
      ctx.beginPath();
      ctx.roundRect(sx - boxW / 2, cy - 17, boxW, 34, 8);
      ctx.fillStyle = hotThrash ? 'rgba(244,63,94,0.22)' : (skipped ? (dark ? 'rgba(30,41,59,0.4)' : 'rgba(226,232,240,0.6)') : (dark ? '#0f172a' : '#ffffff'));
      ctx.fill();
      ctx.strokeStyle = hotThrash ? '#f43f5e' : (skipped ? trackStroke : st.color);
      ctx.lineWidth = hotThrash ? 2.5 : 1.8;
      ctx.stroke();

      ctx.fillStyle = skipped ? muted : (hotThrash ? '#f43f5e' : ink);
      ctx.font = '700 10px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(label, sx, cy + 4);
    });

    // Advance & Draw Frame Packets
    state.packets = state.packets.filter(function(pkt) {
      pkt.p += pkt.slow ? 0.011 : (pkt.fast ? 0.032 : 0.024);
      if (pkt.p > 1) return false;
      var px, py;
      if (pkt.fast) {
        var t = pkt.p;
        var midX = (xRaf + xComp) / 2;
        var midY = cy - 95;
        px = (1 - t) * (1 - t) * xRaf + 2 * (1 - t) * t * midX + t * t * xComp;
        py = (1 - t) * (1 - t) * (cy - 18) + 2 * (1 - t) * t * midY + t * t * (cy - 18);
      } else {
        px = gateX + (pipeRight - gateX) * pkt.p;
        py = cy;
      }
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = pkt.fast ? '#10b981' : (pkt.slow ? '#f59e0b' : '#0ea5e9');
      ctx.fill();
      return true;
    });

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
</script>
```

---

## 2. Three Cost Tiers of the Pixel Pipeline

Not all CSS mutations pay the same tax. Depending on which property you touch, the browser either runs the full five-stage cascade or takes a hardware-accelerated shortcut straight to the GPU compositor:

```mermaid
flowchart LR
  JS["JS / CSS Mutation"] --> C{"Which Property Changed?"}
  C -->|"width, height, top, left, font-size"| L["Layout (Reflow Geometry)"]
  L --> P["Paint (Rasterize Display Lists)"]
  P --> COMP["GPU Composite (16.67ms VSync)"]
  C -->|"color, background-color, box-shadow"| P
  C -->|"transform, opacity (Promoted Layer)"| COMP
```

| Pipeline Path | Example Properties | Main-Thread Cost | Blast Radius Under Load |
| :--- | :--- | :--- | :--- |
| **Full Layout Cascade** | `width`, `height`, `margin`, `top`, `flex` | **High** (re-solves tree constraints) | Can cascade across siblings and ancestors; lethal inside 60fps drag loops |
| **Paint-Only Skip** | `background-color`, `color`, `outline` | **Medium** (skips geometry, re-rasterizes) | Repaints dirty layer tiles on CPU/GPU raster threads |
| **Compositor Fast Path** | `transform: translate3d()`, `opacity` | **Near Zero** (GPU matrix math only) | Stays smooth at 60/120fps even when JavaScript briefly stalls |

---

## 3. Two Classic Frame-Killers Under the Hood

### Microtask Starvation vs Macrotask Backpressure

Promises feel asynchronous, yet `Promise.resolve().then(...)` never yields to the renderer. Processing 50,000 streamed records via recursive microtasks forms a metastable loop that starves input and freezes painting; chunking via `MessageChannel` or `scheduler.yield()` restores natural backpressure so frames commute cleanly between batches.

### Synchronous Layout Thrashing

Browsers batch style writes lazily—until your JavaScript reads a geometric property (`offsetHeight`, `getBoundingClientRect()`, `scrollTop`) before the frame commits. That read punctures the lazy buffer, forcing an immediate synchronous **Style + Layout** pass right on the JS call stack.

<tabs>
<tab title="Surface Syntax Illusion (Interleaved Reflow Loop)">

```ts
// 100 iterations = 100 forced synchronous Style + Layout passes!
for (const card of cards) {
  const h = card.offsetHeight;          // READ forces immediate dirty reflow!
  card.style.height = `${h + 12}px`;    // WRITE invalidates layout again!
}
```

</tab>
<tab title="Underlying Invariant Reality (Batched + GPU Transform)">

```ts
// 1. Measure ALL canonical geometries in a single clean read pass
const deltas = cards.map((card) => card.offsetHeight * 0.05);
// 2. Commit transforms inside rAF -> 0 Layout passes, GPU-composited!
requestAnimationFrame(() => {
  cards.forEach((card, i) => {
    card.style.transform = `translateY(${deltas[i]}px)`;
  });
});
```

</tab>
</tabs>

> [!TIP] Amortize Reads First, Mutate on the Compositor
> Treat DOM geometry like a transactional database: batch all measurements before your first mutation, defer non-urgent bookkeeping behind `scheduler.yield()`, and animate motion exclusively via `transform` and `opacity` instead of trying to paper over main-thread stalls.

---

## 4. Connected Mental Models in This Folder

<cards cols="2">
<card title="One Equation: UI = f(State)" icon="sparkles" badge="00 · Foundation" href="./00-README.md">

See how Virtual DOM snapshots, fine-grained Signals, and Server Components decide how much JavaScript runs inside each 16.67ms turn.

</card>
<card title="Tree Diffing vs Reactive Signal Graphs" icon="cpu" badge="01 · Reactivity" href="./01-TREE-DIFFING-VS-FINE-GRAINED-REACTIVE-DAGS.md">

Understand why coarse subtree re-execution eats into your frame budget while fine-grained signal edges pinpoint exact text nodes in O(1).

</card>
<card title="CSR, SSR, Streaming RSC & Islands" icon="globe" badge="02 · Space-Time Continuum" href="./02-RENDERING-SPECTRUM-CSR-SSR-RSC-AND-ISLANDS.md">

Eliminate full-tree hydration stalls and thundering herd client waterfalls before they monopolize the main thread in the uncanny valley.

</card>
<card title="CSS Layout as Constraint Negotiation" icon="bolt" badge="03 · Layout Physics" href="./03-CSS-LAYOUT-AS-CONSTRAINT-NEGOTIATION.md">

Inspect the exact top-down extrinsic and bottom-up intrinsic solver that runs whenever your code triggers the Layout stage of the pipeline.

</card>
</cards>
