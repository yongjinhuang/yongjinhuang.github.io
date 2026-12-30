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

```html preview title="Three Cost Tiers of the Pixel Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Three Cost Tiers of the Pixel Pipeline</title>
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
      --motion-total: 2800ms;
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
      max-width: 1464px;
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
    svg { display: block; width: 100%; min-width: 1464px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Mental Model</p>
    <h1>Three Cost Tiers of the Pixel Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1464 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-browser-frame-budget-and-event-lo-0-title 04-browser-frame-budget-and-event-lo-0-desc">
        <title id="04-browser-frame-budget-and-event-lo-0-title">Three Cost Tiers of the Pixel Pipeline</title>
        <desc id="04-browser-frame-budget-and-event-lo-0-desc">Architecture diagram for 2. Three Cost Tiers of the Pixel Pipeline illustrating relationships across JS / CSS Mutation, Which Property Changed?, Layout (Reflow Geometry), Paint (Rasterize Display Lists) and 1 related com</desc>
        <defs>
          <pattern id="04-browser-frame-budget-and-event-lo-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-browser-frame-budget-and-event-lo-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-browser-frame-budget-and-event-lo-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-browser-frame-budget-and-event-lo-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-browser-frame-budget-and-event-lo-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-browser-frame-budget-and-event-lo-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 208,148 H 228 V 152 H 300" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-browser-frame-budget-and-event-lo-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 504,123 H 516 Q 524,123 524,131 V 148 Q 524,156 532,156 H 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-browser-frame-budget-and-event-lo-0-arrow)"/>
        <path class="dd-line-muted" d="M 816,140 H 836 V 137 H 908" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-browser-frame-budget-and-event-lo-0-arrow)"/>
        <path class="dd-line-muted" d="M 1120,162 H 1132 Q 1140,162 1140,154 V 147 Q 1140,139 1148,139 H 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-browser-frame-budget-and-event-lo-0-arrow)"/>
        <path class="dd-line-muted" d="M 504,144 H 532 Q 540,144 540,152 V 208 Q 540,216 548,216 H 844 Q 852,216 852,208 V 167 Q 852,159 860,159 H 908" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-browser-frame-budget-and-event-lo-0-arrow)"/>
        <path class="dd-line-muted" d="M 504,165 H 548 Q 556,165 556,173 V 224 Q 556,232 564,232 H 1148 Q 1156,232 1156,224 V 169 Q 1156,161 1164,161 H 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-browser-frame-budget-and-event-lo-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 208,148 H 228 V 152 H 300"/>
        <rect class="dd-mask" x="646" y="197" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="696" y="206" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COLOR, BACKGROU…</text>
        <rect class="dd-mask" x="806" y="213" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="856" y="222" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRANSFORM, OPAC…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: JS / CSS Mutation">
          <rect class="dd-mask" x="48" y="120" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="160" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="128" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">JS / CSS Mutation</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Which Property Changed?">
          <rect class="dd-mask" x="300" y="100" width="204" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="300" y="100" width="204" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="308" y="106" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="328" y="115" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="402" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Which Property Changed?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Layout (Reflow Geometry)">
          <rect class="dd-mask" x="604" y="120" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="604" y="120" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="710" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layout (Reflow Geometry)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Paint (Rasterize Display Lists)">
          <rect class="dd-mask" x="908" y="112" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="908" y="112" width="212" height="76" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="1014" y="147" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Paint (Rasterize Display</text>
          <text class="dd-txt-ink" x="1014" y="162" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lists)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: GPU Composite (16.67ms VSync)">
          <rect class="dd-mask" x="1212" y="112" width="196" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1212" y="112" width="196" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1310" y="147" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GPU Composite (16.67ms</text>
          <text class="dd-txt-ink" x="1310" y="162" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VSync)</text>
        </g>
        <line class="dd-rule" x1="40" y1="348" x2="1424" y2="348" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="364" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="376" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="376" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="275" y="376" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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
