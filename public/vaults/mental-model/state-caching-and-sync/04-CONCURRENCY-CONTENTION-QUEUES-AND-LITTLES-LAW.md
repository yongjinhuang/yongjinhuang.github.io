# Why Systems Cliff-Dive at 85% Utilization: Queues & Little’s Law

> [!IMPORTANT] Mental Model Thesis
> Latency never degrades linearly with traffic; it explodes hyperbolically as $\rho / (1 - \rho)$ the moment bursty arrivals collide with scarce workers. By **Little’s Law** ($L = \lambda W$), an unbounded queue never manufactures throughput—it only converts transient spikes into memory exhaustion and **metastable** failure unless **backpressure** sheds load at the gate.

---

## 1. The Math of the 85% Cliff: Little’s Law Meets Kingman

Engineers routinely assume that a service cruising at $65\%$ CPU with $8\,\text{ms}$ latency still has $35\%$ of headroom left. Peel back that intuition and two **irreducible** queueing laws govern every thread pool, database connection pool, and LLM GPU batcher under the hood:

1. **Little’s Conservation Law ($L = \lambda W$)**: Average in-flight concurrency $L$ equals arrival rate $\lambda$ times mean residence time $W$. Double $W$ under lock contention, and memory footprint $L$ doubles at the exact same traffic.
2. **Kingman’s Hockey-Stick Formula**: Waiting time $W_q$ scales with utilization $\rho = \lambda / \mu$ and arrival/service variance ($C_a^2, C_s^2$):

$$
W_q \approx \left(\frac{\rho}{1 - \rho}\right) \cdot \left(\frac{C_a^2 + C_s^2}{2}\right) \cdot \tau_{\text{service}}
$$

Watch the $\frac{\rho}{1 - \rho}$ amplifier detonate: **$1\times$** at $\rho = 0.50$, **$5.7\times$** at $\rho = 0.85$, **$19\times$** at $\rho = 0.95$, and **$99\times$** at $\rho = 0.99$. Micro-bursts arrive faster than workers drain them; past $85\%$ utilization, zero idle slack remains to amortize the backlog.

---

## 2. Live 60fps Simulator: 4-Worker DB Pool & Hockey-Stick Curve

Switch utilization from **65% Smooth** to **95% Queue Explosion**, or fire a **Thundering Herd** burst. Then flip ON **Load Shedding + Bounded Queue** to watch fast-fail `429` admission control collapse tail latency back to safety.

```html preview title="60fps Worker Pool & Kingman’s Hockey-Stick Latency Simulator"
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-elev: #ffffff;
    --bg-well: #f1f5f9;
    --ink: #0f172a;
    --ink-muted: #64748b;
    --line: #cbd5e1;
    --sky: #0ea5e9;
    --ok: #10b981;
    --warn: #f59e0b;
    --err: #f43f5e;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0f172a;
      --bg-elev: #1e293b;
      --bg-well: #090f1d;
      --ink: #f1f5f9;
      --ink-muted: #94a3b8;
      --line: #334155;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0f172a;
    --bg-elev: #1e293b;
    --bg-well: #090f1d;
    --ink: #f1f5f9;
    --ink-muted: #94a3b8;
    --line: #334155;
  }
  body { margin: 0; padding: 6px; background: transparent; }
  .sim-wrap {
    background: var(--bg-card);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 13px;
    color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    user-select: none;
  }
  .ctrl-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }
  .btn-row { display: flex; flex-wrap: wrap; gap: 6px; }
  .sbtn {
    border: 1px solid var(--line);
    background: var(--bg-elev);
    color: var(--ink);
    border-radius: 8px;
    padding: 5px 10px;
    font-size: 11.5px;
    font-weight: 650;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .sbtn:hover { border-color: var(--sky); }
  .sbtn.active-65 { background: rgba(16,185,129,0.16); border-color: var(--ok); color: var(--ok); }
  .sbtn.active-85 { background: rgba(245,158,11,0.16); border-color: var(--warn); color: var(--warn); }
  .sbtn.active-95 { background: rgba(244,63,94,0.16); border-color: var(--err); color: var(--err); }
  .sbtn.shed-on {
    background: rgba(14,165,233,0.18);
    border-color: var(--sky);
    color: var(--sky);
    box-shadow: 0 0 10px rgba(14,165,233,0.22);
  }
  .canvas-frame {
    background: var(--bg-well);
    border: 1px solid var(--line);
    border-radius: 10px;
    overflow: hidden;
    position: relative;
  }
  canvas { display: block; width: 100%; height: 280px; }
  .hud-strip {
    margin-top: 9px;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 7px;
  }
  @media (max-width: 620px) {
    .hud-strip { grid-template-columns: repeat(2, 1fr); }
  }
  .hud-cell {
    background: var(--bg-elev);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 6px 9px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .hud-lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--ink-muted); font-weight: 700; }
  .hud-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; font-weight: 750; }
</style>

<div class="sim-wrap">
  <div class="ctrl-bar">
    <div class="btn-row">
      <button type="button" class="sbtn active-65" id="btn65">65% Util (Smooth ~10ms)</button>
      <button type="button" class="sbtn" id="btn85">85% Knee (~32ms)</button>
      <button type="button" class="sbtn" id="btn95">95% Util (Queue Explosion!)</button>
      <button type="button" class="sbtn" id="btnBurst">+16 Herd Spike</button>
    </div>
    <div class="btn-row">
      <button type="button" class="sbtn" id="btnShed">Load Shedding + Bounded Queue: OFF</button>
    </div>
  </div>

  <div class="canvas-frame">
    <canvas id="poolCanvas"></canvas>
  </div>

  <div class="hud-strip">
    <div class="hud-cell">
      <span class="hud-lbl">Queue Depth (Lq)</span>
      <span class="hud-val" id="mQueue">0 reqs</span>
    </div>
    <div class="hud-cell">
      <span class="hud-lbl">p99 Latency (W)</span>
      <span class="hud-val" id="mLat" style="color:var(--ok)">9 ms</span>
    </div>
    <div class="hud-cell">
      <span class="hud-lbl">Little’s Law (L = λ·W)</span>
      <span class="hud-val" id="mLittle">2.6 in-flight</span>
    </div>
    <div class="hud-cell">
      <span class="hud-lbl">Fast-Fail 429 Shed</span>
      <span class="hud-val" id="mShed">0 /s</span>
    </div>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('poolCanvas');
  var ctx = canvas.getContext('2d');
  var targetRho = 0.65;
  var shedding = false;
  var QUEUE_CAP_BOUNDED = 8;
  var QUEUE_CAP_UNBOUNDED = 56;
  var TIMEOUT_SIM_MS = 38;
  var MEAN_SERVICE_MS = 8.0; // 4 workers => total capacity = 0.5 req / sim-ms

  var workers = [
    { busy: false, prog: 0, dur: 8, waitAge: 0 },
    { busy: false, prog: 0, dur: 8, waitAge: 0 },
    { busy: false, prog: 0, dur: 8, waitAge: 0 },
    { busy: false, prog: 0, dur: 8, waitAge: 0 }
  ];
  var queue = [];
  var incoming = [];
  var completions = [];
  var sparks = [];
  var recentLatencies = [9, 10, 9, 11];
  var shedWindow = 0;
  var smoothP99 = 10;
  var smoothInFlight = 2.6;
  var simClock = 0;
  var nextArrivalAt = 1;

  function sampleExp(mean) {
    var u = Math.max(0.0005, Math.random());
    return -Math.log(u) * mean;
  }

  function scheduleNextArrival() {
    var poolMu = 4 / MEAN_SERVICE_MS; // 0.5 req / sim-ms
    var lambda = targetRho * poolMu;
    // Add bursty hyper-exponential variance at high utilization
    var burstFactor = Math.random() < 0.22 ? 0.35 : 1.18;
    nextArrivalAt = simClock + sampleExp((1 / lambda) * burstFactor);
  }

  function emitShedSpark(x, y) {
    shedWindow += 1;
    sparks.push({
      x: x,
      y: y,
      vx: -1.4 - Math.random() * 1.4,
      vy: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 1.5),
      alpha: 1
    });
  }

  function admitOrShed() {
    var cap = shedding ? QUEUE_CAP_BOUNDED : QUEUE_CAP_UNBOUNDED;
    if (queue.length >= cap) {
      emitShedSpark(118, 150);
      return;
    }
    queue.push({ bornAt: simClock, wait: 0 });
  }

  function stepSim(dtSec) {
    var simDt = Math.min(dtSec, 0.05) * 115; // 1 real sec = 115 sim ms
    simClock += simDt;
    shedWindow = Math.max(0, shedWindow - dtSec * 8);

    while (simClock >= nextArrivalAt) {
      incoming.push({ x: 8, y: 144 + (Math.random() - 0.5) * 26 });
      admitOrShed();
      scheduleNextArrival();
    }

    // Age queued items & enforce CoDel/timeout shedding if enabled
    for (var i = queue.length - 1; i >= 0; i--) {
      queue[i].wait = simClock - queue[i].bornAt;
      if (shedding && queue[i].wait > TIMEOUT_SIM_MS) {
        queue.splice(i, 1);
        emitShedSpark(155, 130);
      }
    }

    // Step 4 DB connection workers
    for (var w = 0; w < 4; w++) {
      var wk = workers[w];
      if (wk.busy) {
        wk.prog += simDt;
        if (wk.prog >= wk.dur) {
          wk.busy = false;
          var totalW = wk.waitAge + wk.dur;
          recentLatencies.push(totalW);
          if (recentLatencies.length > 36) recentLatencies.shift();
          completions.push({ x: 318, y: 66 + w * 56, alpha: 1 });
        }
      }
      if (!wk.busy && queue.length > 0) {
        // LIFO under shedding keeps freshest requests fast; FIFO otherwise
        var item = shedding ? queue.pop() : queue.shift();
        wk.busy = true;
        wk.prog = 0;
        wk.waitAge = item.wait;
        wk.dur = Math.max(3.5, sampleExp(MEAN_SERVICE_MS * 0.55) + MEAN_SERVICE_MS * 0.45);
      }
    }

    // Animate visual particles
    for (var a = incoming.length - 1; a >= 0; a--) {
      incoming[a].x += dtSec * 320;
      if (incoming[a].x >= 50) incoming.splice(a, 1);
    }
    for (var c = completions.length - 1; c >= 0; c--) {
      completions[c].x += dtSec * 190;
      completions[c].alpha -= dtSec * 2.1;
      if (completions[c].alpha <= 0) completions.splice(c, 1);
    }
    for (var s = sparks.length - 1; s >= 0; s--) {
      sparks[s].x += sparks[s].vx;
      sparks[s].y += sparks[s].vy;
      sparks[s].alpha -= dtSec * 2.2;
      if (sparks[s].alpha <= 0) sparks.splice(s, 1);
    }

    // Compute p99 & Little's Law smoothing
    var sorted = recentLatencies.slice().sort(function(x, y) { return x - y; });
    var rawP99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.92))] || 10;
    if (queue.length > 0) {
      var oldestWait = queue[0].wait + MEAN_SERVICE_MS;
      if (oldestWait > rawP99) rawP99 = oldestWait;
    }
    smoothP99 += (rawP99 - smoothP99) * 0.14;
    var activeWorkers = workers.reduce(function(acc, k) { return acc + (k.busy ? 1 : 0); }, 0);
    smoothInFlight += ((queue.length + activeWorkers) - smoothInFlight) * 0.12;
  }

  function themeColors() {
    var dark = document.documentElement.classList.contains('dark') ||
      document.documentElement.dataset.theme === 'dark' ||
      (document.documentElement.dataset.theme !== 'light' &&
       window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    return {
      ink: dark ? '#f1f5f9' : '#0f172a',
      muted: dark ? '#94a3b8' : '#64748b',
      grid: dark ? 'rgba(148,163,184,0.16)' : 'rgba(100,116,139,0.18)',
      panel: dark ? '#131c31' : '#ffffff',
      sky: '#0ea5e9',
      ok: '#10b981',
      warn: '#f59e0b',
      err: '#f43f5e'
    };
  }

  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(320, rect.width);
    var h = 280;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h };
  }

  function draw() {
    var dim = resizeCanvas();
    var W = dim.w;
    var H = dim.h;
    var col = themeColors();
    ctx.clearRect(0, 0, W, H);

    var compact = W < 540;
    var splitX = Math.floor(W * 0.57);

    // Titles
    ctx.font = '700 10.5px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = col.muted;
    ctx.fillText(compact ? 'QUEUE → 4 DB WORKERS' : 'ARRIVALS → QUEUE → 4-WORKER DB POOL', 12, 20);
    ctx.fillText(compact ? 'W ∝ ρ / (1 - ρ)' : 'KINGMAN HOCKEY-STICK: W ∝ ρ / (1 - ρ)', splitX + 10, 20);

    // Divider
    ctx.strokeStyle = col.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(splitX, 10);
    ctx.lineTo(splitX, H - 10);
    ctx.stroke();

    // 1. Admission Gate & Queue Box
    var qX = compact ? 38 : 54;
    var qY = 40;
    var wkTargetW = compact ? 74 : 104;
    var qW = Math.max(66, splitX - qX - wkTargetW - 24);
    var qH = 198;
    ctx.fillStyle = col.panel;
    ctx.strokeStyle = shedding ? col.sky : (queue.length > 16 ? col.err : col.grid);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(qX, qY, qW, qH, 9);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.fillStyle = shedding ? col.sky : col.muted;
    ctx.fillText(shedding ? (qW < 95 ? 'CAP 8' : 'BOUNDED (CAP 8)') : (qW < 95 ? 'FIFO' : 'UNBOUNDED FIFO'), qX + 7, qY + 15);

    // Draw queued request dots inside queue box
    var cols = Math.max(3, Math.floor((qW - 14) / 14));
    for (var qi = 0; qi < Math.min(queue.length, 48); qi++) {
      var r = Math.floor(qi / cols);
      var c = qi % cols;
      var age = queue[qi].wait;
      ctx.fillStyle = age > 85 ? col.err : (age > 28 ? col.warn : col.sky);
      ctx.beginPath();
      ctx.arc(qX + 13 + c * 14, qY + 30 + r * 14, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Incoming particles & 429 sparks
    incoming.forEach(function(p) {
      ctx.fillStyle = col.sky;
      ctx.beginPath();
      ctx.arc(Math.min(qX - 4, p.x), p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    sparks.forEach(function(sp) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.alpha);
      ctx.fillStyle = col.err;
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillText('429', Math.max(4, qX - 24 + (sp.x - 118) * 0.4), sp.y);
      ctx.restore();
    });

    // 2. Four DB Connection Workers
    var wkX = qX + qW + 12;
    var wkW = Math.max(68, Math.min(108, splitX - wkX - 10));
    for (var w = 0; w < 4; w++) {
      var wy = 38 + w * 51;
      var wk = workers[w];
      ctx.fillStyle = col.panel;
      ctx.strokeStyle = wk.busy ? col.ok : col.grid;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(wkX, wy, wkW, 40, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col.ink;
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillText((wkW < 86 ? 'c-' : 'conn-') + (w + 1), wkX + 7, wy + 17);
      ctx.fillStyle = wk.busy ? col.ok : col.muted;
      ctx.font = '600 9px ui-monospace, monospace';
      ctx.fillText(wk.busy ? 'EXEC' : 'IDLE', wkX + 7, wy + 31);

      // Progress ring
      var cx = wkX + wkW - 15;
      var cy = wy + 20;
      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      if (wk.busy) {
        var frac = Math.min(1, wk.prog / wk.dur);
        ctx.strokeStyle = wk.waitAge > 60 ? col.warn : col.ok;
        ctx.beginPath();
        ctx.arc(cx, cy, 8.5, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
      }
    }

    completions.forEach(function(cp) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, cp.alpha);
      ctx.fillStyle = col.ok;
      ctx.beginPath();
      ctx.arc(Math.min(splitX - 8, wkX + wkW + (cp.x - 318) * 0.35), cp.y - 8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 3. Right Stage: Kingman Hockey-Stick Chart
    var gX = splitX + (compact ? 22 : 34);
    var gY = 40;
    var gW = Math.max(96, W - gX - 14);
    var gH = 198;

    // Danger zone > 85%
    var kneeX = gX + 0.85 * gW;
    ctx.fillStyle = 'rgba(244, 63, 94, 0.09)';
    ctx.fillRect(kneeX, gY, gX + gW - kneeX, gH);

    // Axes
    ctx.strokeStyle = col.grid;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gX, gY);
    ctx.lineTo(gX, gY + gH);
    ctx.lineTo(gX + gW, gY + gH);
    ctx.stroke();

    // 85% dashed line
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = col.warn;
    ctx.beginPath();
    ctx.moveTo(kneeX, gY);
    ctx.lineTo(kneeX, gY + gH);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = col.warn;
    ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.fillText('85% KNEE', kneeX - 24, gY + 12);

    // Hockey-stick curve: y maps 0..320ms
    ctx.strokeStyle = col.sky;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var s = 0; s <= 97; s++) {
      var rho = s / 100;
      var lat = MEAN_SERVICE_MS + (rho / Math.max(0.025, 1 - rho)) * 8.5;
      var px = gX + rho * gW;
      var py = gY + gH - Math.min(1, lat / 300) * gH;
      if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Live operating dot
    var effRho = shedding ? Math.min(targetRho, 0.82) : targetRho;
    var dotX = gX + effRho * gW;
    var dotY = gY + gH - Math.min(1, smoothP99 / 300) * gH;
    var dotCol = smoothP99 > 90 ? col.err : (smoothP99 > 35 ? col.warn : col.ok);

    ctx.fillStyle = dotCol;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = col.muted;
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillText('0%', gX, gY + gH + 15);
    ctx.fillText('100% ρ', gX + gW - 38, gY + gH + 15);

    // Update HUD DOM
    document.getElementById('mQueue').textContent = queue.length + (shedding ? ' / 8 cap' : ' reqs');
    var latEl = document.getElementById('mLat');
    latEl.textContent = Math.round(smoothP99) + ' ms';
    latEl.style.color = dotCol;
    document.getElementById('mLittle').textContent = smoothInFlight.toFixed(1) + ' in-flight';
    document.getElementById('mShed').textContent = Math.round(shedWindow * 6) + ' /s';
  }

  function setRegime(rho, activeId) {
    targetRho = rho;
    ['btn65', 'btn85', 'btn95'].forEach(function(id) {
      document.getElementById(id).className = 'sbtn';
    });
    var cls = rho < 0.75 ? 'active-65' : (rho < 0.9 ? 'active-85' : 'active-95');
    document.getElementById(activeId).className = 'sbtn ' + cls;
    scheduleNextArrival();
  }

  document.getElementById('btn65').addEventListener('click', function() { setRegime(0.65, 'btn65'); });
  document.getElementById('btn85').addEventListener('click', function() { setRegime(0.85, 'btn85'); });
  document.getElementById('btn95').addEventListener('click', function() { setRegime(0.96, 'btn95'); });
  document.getElementById('btnBurst').addEventListener('click', function() {
    for (var k = 0; k < 16; k++) {
      incoming.push({ x: 6 + (k % 4) * 9, y: 118 + (k % 5) * 12 });
      admitOrShed();
    }
  });
  document.getElementById('btnShed').addEventListener('click', function() {
    shedding = !shedding;
    var b = document.getElementById('btnShed');
    b.className = shedding ? 'sbtn shed-on' : 'sbtn';
    b.textContent = shedding
      ? 'Load Shedding + Bounded Queue: ON (429 + LIFO)'
      : 'Load Shedding + Bounded Queue: OFF';
    if (shedding && queue.length > QUEUE_CAP_BOUNDED) {
      var dropped = queue.length - QUEUE_CAP_BOUNDED;
      queue.splice(0, dropped);
      emitShedSpark(140, 145);
    }
  });

  var lastT = performance.now();
  function tick(now) {
    var dt = (now - lastT) / 1000;
    lastT = now;
    stepSim(dt);
    draw();
    requestAnimationFrame(tick);
  }
  window.addEventListener('message', function() { draw(); });
  scheduleNextArrival();
  requestAnimationFrame(tick);
})();
</script>
```

---

## 3. Why Larger Connection Pools Make Throughput Go Backwards

When a database slows down, instinct screams: *raise `max_connections` from `20` to `200`!* Under **Gunther’s Universal Scalability Law (USL)**, extra concurrency past physical core/lock parallelism does not merely plateau—coherency and lock thrashing ($\kappa N(N-1)$) drive throughput **retrograde**:

```html preview title="Why Larger Connection Pools Drive Throughput Retrograde"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Larger Connection Pools Drive Throughput Retrograde</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 920px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">CAPACITY &amp; QUEUING · UNIVERSAL SCALABILITY LAW</p>
    <h1>Why Larger Connection Pools Drive Throughput Retrograde</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 920 424" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="usl-throughput-curve-title usl-throughput-curve-desc">
        <title id="usl-throughput-curve-title">Why Larger Connection Pools Drive Throughput Retrograde</title>
        <desc id="usl-throughput-curve-desc">Gunther's Universal Scalability Law comparing linear ideal scaling, Amdahl's contention ceiling, and USL retrograde collapse past optimal pool size N*.</desc>
        <defs>
          <pattern id="usl-throughput-curve-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="usl-throughput-curve-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="usl-throughput-curve-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="usl-throughput-curve-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="usl-throughput-curve-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#usl-throughput-curve-dots)" opacity="0.55"/>
<rect class="dd-zone" x="88" y="28" width="796" height="276" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <rect x="344" y="28" width="540" height="276" rx="4" fill="rgba(191,69,32,0.05)" stroke="none"/>
        <rect class="dd-mask" x="356" y="36" width="164" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="362" y="45" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.10em" fill="#bf4520">RETROGRADE ZONE (N &gt; N*)</text>
        <line class="dd-rule" x1="88" y1="84" x2="884" y2="84" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="3,3"/>
        <text class="dd-txt-soft" x="80" y="87" text-anchor="end" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#5a6580">100%</text>
        <line class="dd-rule" x1="88" y1="140" x2="884" y2="140" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="3,3"/>
        <text class="dd-txt-soft" x="80" y="143" text-anchor="end" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#5a6580">75%</text>
        <line class="dd-rule" x1="88" y1="196" x2="884" y2="196" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="3,3"/>
        <text class="dd-txt-soft" x="80" y="199" text-anchor="end" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#5a6580">50%</text>
        <line class="dd-rule" x1="88" y1="252" x2="884" y2="252" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="3,3"/>
        <text class="dd-txt-soft" x="80" y="255" text-anchor="end" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#5a6580">25%</text>
        <text class="dd-txt-soft" x="80" y="307" text-anchor="end" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#5a6580">0</text>
        <text class="dd-txt-muted" x="40" y="162" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.08em" fill="#4f5d75">RPS</text>
        <text class="dd-txt-soft" x="40" y="176" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">throughput</text>
        <line class="dd-line-muted" x1="88" y1="304" x2="884" y2="304" stroke="#4f5d75" stroke-width="1.5"/>
        <line class="dd-line-muted" x1="88" y1="304" x2="88" y2="28" stroke="#4f5d75" stroke-width="1.5"/>
        <line class="dd-line-muted" x1="88" y1="304" x2="88" y2="310" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-soft" x="88" y="324" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="400" fill="#5a6580">1</text>
        <line class="dd-line-muted" x1="216" y1="304" x2="216" y2="310" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-soft" x="216" y="324" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="400" fill="#5a6580">N*/2</text>
        <line class="dd-line-muted" x1="344" y1="304" x2="344" y2="310" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-accent" x="344" y="324" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" fill="#bf4520">N*</text>
        <line class="dd-line-muted" x1="520" y1="304" x2="520" y2="310" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-soft" x="520" y="324" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="400" fill="#5a6580">2N*</text>
        <line class="dd-line-muted" x1="696" y1="304" x2="696" y2="310" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-soft" x="696" y="324" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="400" fill="#5a6580">4N*</text>
        <line class="dd-line-muted" x1="856" y1="304" x2="856" y2="310" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-soft" x="856" y="324" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="400" fill="#5a6580">8N*</text>
        <text class="dd-txt-ink" x="486" y="346" text-anchor="middle" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2d3142">Concurrent Connections / Worker Threads (N)</text>
        <path class="dd-line-link" d="M 88 304 L 272 40" fill="none" stroke="#2e5aa8" stroke-width="1.6" stroke-dasharray="6,4"/>
        <text class="dd-txt-link" x="260" y="48" text-anchor="end" font-family="'Geist', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#2e5aa8">Linear Ideal</text>
        <path class="dd-line-muted" d="M 88 304 C 160 152, 280 84, 860 76" fill="none" stroke="#4f5d75" stroke-width="2"/>
        <text class="dd-txt-muted" x="856" y="66" text-anchor="end" font-family="'Geist', system-ui, sans-serif" font-size="10.5" font-weight="600" fill="#4f5d75">Amdahl Ceiling (σ contention only)</text>
        <path class="dd-line-accent" d="M 88 304 C 168 196, 256 148, 344 148 C 452 148, 596 220, 860 272" fill="none" stroke="#bf4520" stroke-width="2.6"/>
        <line class="dd-line-accent" x1="344" y1="148" x2="344" y2="304" stroke="#bf4520" stroke-width="1.3" stroke-dasharray="4,3"/>
        <line class="dd-line-accent" x1="344" y1="252" x2="368" y2="252" stroke="#bf4520" stroke-width="1.2"/>
        <circle class="dd-bg" cx="344" cy="148" r="6" fill="#f5f5f5" stroke="#bf4520" stroke-width="2.2"/>
        <circle class="dd-marker-accent" cx="344" cy="148" r="2.5" fill="#bf4520"/>
        <rect class="dd-mask" x="368" y="228" width="188" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="228" width="188" height="48" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-accent" x="380" y="248" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#bf4520">Optimal Pool N*</text>
        <text class="dd-txt-muted" x="380" y="264" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">≈ 2 × physical CPU cores</text>
        <rect class="dd-mask" x="588" y="116" width="272" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="588" y="116" width="272" height="48" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
        <text class="dd-txt-accent" x="600" y="136" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#bf4520">USL Retrograde Collapse</text>
        <text class="dd-txt-muted" x="600" y="152" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">κN(N−1) spinlock &amp; L3 cache thrash</text>
        <line class="dd-rule" x1="24" y1="368" x2="896" y2="368" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="396" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.14em" fill="#5a6580">LEGEND</text>
        <line class="dd-line-link" x1="104" y1="392" x2="128" y2="392" stroke="#2e5aa8" stroke-width="1.6" stroke-dasharray="5,3"/>
        <text class="dd-txt-muted" x="136" y="396" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Linear Ideal</text>
        <line class="dd-line-muted" x1="256" y1="392" x2="280" y2="392" stroke="#4f5d75" stroke-width="2"/>
        <text class="dd-txt-muted" x="288" y="396" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Amdahl Ceiling (σ only)</text>
        <line class="dd-line-accent" x1="468" y1="392" x2="492" y2="392" stroke="#bf4520" stroke-width="2.6"/>
        <text class="dd-txt-muted" x="500" y="396" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">USL Throughput C(N) with κ coherency</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 4. Architecture of Backpressure & Fast-Fail Admission

To contain the **blast radius** of a downstream brownout, place a bounded admission gate *in front* of your scarce pool so excess arrivals fail in $<1\,\text{ms}$ instead of queueing until caller timeouts fire a **thundering herd** of retries:

```html preview title="Architecture of Backpressure & Fast-Fail Admission"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture of Backpressure &amp; Fast-Fail Admission</title>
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
      max-width: 1492px;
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
    svg { display: block; width: 100%; min-width: 1492px; }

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
    <h1>Architecture of Backpressure &amp; Fast-Fail Admission</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1492 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-concurrency-contention-queues-and-0-title 04-concurrency-contention-queues-and-0-desc">
        <title id="04-concurrency-contention-queues-and-0-title">Architecture of Backpressure &amp; Fast-Fail Admission</title>
        <desc id="04-concurrency-contention-queues-and-0-desc">Architecture diagram for 4. Architecture of Backpressure &amp; Fast-Fail Admission illustrating relationships across Incoming Burst (λ), Bounded Queue ≤ Cap B?, Fast-Fail 429 + Retry-After, LIFO / CoDel Queue (Sojourn ≤ 35ms</desc>
        <defs>
          <pattern id="04-concurrency-contention-queues-and-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-concurrency-contention-queues-and-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-concurrency-contention-queues-and-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-concurrency-contention-queues-and-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-concurrency-contention-queues-and-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-concurrency-contention-queues-and-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 216,148 H 233 Q 236,148 236,151 V 151 Q 236,154 239,154 H 308" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-concurrency-contention-queues-and-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 504,139 H 516 Q 524,139 524,131 V 100 Q 524,92 532,92 H 596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-concurrency-contention-queues-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 504,161 H 532 Q 540,161 540,169 V 186 Q 540,194 548,194 H 596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-concurrency-contention-queues-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 828,183 H 840 Q 848,183 848,175 V 108 Q 848,100 856,100 H 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-concurrency-contention-queues-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 828,205 H 856 Q 864,205 864,197 V 196 Q 864,188 872,188 H 928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-concurrency-contention-queues-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 1124,200 H 1144 Q 1152,200 1152,192 V 152 Q 1152,144 1160,144 H 1224" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-concurrency-contention-queues-and-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 216,148 H 233 Q 236,148 236,151 V 151 Q 236,154 239,154 H 308"/>
        <rect class="dd-mask" x="856" y="136" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="906" y="145" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DEADLINE EXPIRED</text>
        <rect class="dd-mask" x="854" y="169" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="888" y="178" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FRESH SLOT</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Incoming Burst (λ)">
          <rect class="dd-mask" x="48" y="120" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="132" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming Burst (λ)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Bounded Queue ≤ Cap B?">
          <rect class="dd-mask" x="308" y="112" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="308" y="112" width="196" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="316" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="336" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="406" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bounded Queue ≤ Cap B?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Fast-Fail 429 + Retry-After, LIFO / CoDel Queue (Sojourn ≤ 35ms)">
          <rect class="dd-mask" x="596" y="64" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="64" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="712" y="96" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fast-Fail 429 + Retry-After</text>
          <rect class="dd-mask" x="596" y="156" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="156" width="232" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="712" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LIFO / CoDel Queue (Sojourn</text>
          <text class="dd-txt-ink" x="712" y="206" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">≤ 35ms)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Drop Stale Item (Save DB CPU), Fixed DB Pool (N = 2 × Cores)">
          <rect class="dd-mask" x="920" y="72" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="920" y="72" width="212" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1026" y="97" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Drop Stale Item (Save DB</text>
          <text class="dd-txt-ink" x="1026" y="112" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CPU)</text>
          <rect class="dd-mask" x="928" y="164" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="928" y="164" width="196" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1026" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fixed DB Pool (N = 2 ×</text>
          <text class="dd-txt-ink" x="1026" y="204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cores)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 200 OK (Predictable p99)">
          <rect class="dd-mask" x="1224" y="120" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1224" y="120" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1330" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">200 OK (Predictable p99)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1452" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

<tabs>
  <tab title="Surface Syntax Illusion (Unbounded Fan-Out)">

```typescript
// ANTI-PATTERN: 5,000 items spawn 5,000 concurrent promises -> OOM & pool starvation
export async function enrichAllNaive(ids: string[]) {
  return Promise.all(ids.map((id) => db.query('SELECT * FROM orders WHERE id = $1', [id])));
}
```

  </tab>
  <tab title="Underlying Invariant Reality (Bounded Admission + Deadline)">

```typescript
// INVARIANT: Bound in-flight concurrency (L) AND shed stale waits before touching DB
export async function queryWithBackpressure(id: string, signal: AbortSignal) {
  if (gate.queuedCount >= MAX_QUEUE_DEPTH) throw new HttpError(429, 'Shedding excess load');
  return gate.acquire({ timeoutMs: 35, signal }, (conn) =>
    conn.query({ text: 'SELECT * FROM orders WHERE id = $1', values: [id], signal })
  );
}
```

  </tab>
</tabs>

---

## 5. Field Playbook: Defusing Metastable Retry Loops

A system becomes **metastable** when a temporary traffic spike triggers timeouts, callers retry on top of the still-draining backlog, and the service stays wedged at $0\%$ goodput long after external traffic returns to normal. Break the feedback loop in three steps:

<steps>
  <step title="Size Worker Pools to Hardware Parallelism, Never Caller Traffic">

Set PostgreSQL/MySQL pools near $\text{CPU cores} \times 2$ (via PgBouncer transaction pooling) so the kernel never thrashes context switches under surges.

  </step>
  <step title="Bound Every Queue and Switch Crisis Drain to LIFO + CoDel">

During overload, FIFO serves the oldest, most-likely-timed-out request first—wasting scarce DB cycles on dead sockets. **Adaptive LIFO** with a CoDel sojourn deadline serves fresh callers immediately and drops expired work.

  </step>
  <step title="Budget Retries with Token Buckets and Idempotency Keys">

Cap client retries at $10\%$ of normal request volume via a per-process token bucket, add full jitter, and pair mutations with **idempotent** keys so retries never corrupt state.

  </step>
</steps>

<cards cols="2">
  <card title="Eliminate Contention at the Root" icon="bolt" badge="Lock-Free Sync" href="./03-LOCAL-FIRST-OPTIMISTIC-UI-AND-CRDT-CONVERGENCE.md">

When domain rules commute, bypass central lock queues entirely using [Optimistic UI & Commutative CRDTs](./03-LOCAL-FIRST-OPTIMISTIC-UI-AND-CRDT-CONVERGENCE.md).

  </card>
  <card title="Decouple Reads via MVCC & Stale Leases" icon="clock" badge="Zero Read Locks" href="./02-IMMUTABLE-APPEND-LOGS-AND-MVCC-TIME-TRAVEL.md">

Keep readers off writer locks with [Immutable Append Logs & MVCC Time-Travel](./02-IMMUTABLE-APPEND-LOGS-AND-MVCC-TIME-TRAVEL.md), absorb thundering herds via [Server Cache & SWR Deduplication](./01-SERVER-CACHE-VS-CLIENT-STATE-STALE-WHILE-REVALIDATE.md), or revisit the [State, Caching & Sync Index](./00-README.md).

  </card>
</cards>
