# When Recovery Code Kills Production: Retry Storms & Metastable Collapse

> [!IMPORTANT]
> **Mental Model Thesis:** Every retry is a disguised traffic multiplier. Without **full jitter**, retry budgets, and a circuit breaker, the very resilience code written to paper over transient blips creates a reinforcing feedback loop that locks production into **metastable collapse** long after the original root cause has healed.

---

## 1. Why Systems Stay Dead After the Root Cause Heals

In physics, a **metastable** system rests safely in a shallow valley until a brief shock kicks it over a ridge into a deeper canyon from which it cannot climb out on its own. Distributed systems exhibit the exact same phase transition:

<steps>
  <step title="Transient Trigger (2-Second Blip)">

A brief GC pause, BGP flap, or lock spike stalls downstream responses for two seconds. The underlying fault is **ephemeral** and heals automatically.

  </step>
  <step title="Synchronized Work Amplification">

Clients time out together and fire retries in lockstep. Across a 3-hop microservice chain where each hop retries 3 times, a single user click explodes into $3^3 = 27$ downstream calls — an instant **blast radius** multiplier.

  </step>
  <step title="Crossing the Goodput Cliff">

The server burns CPU parsing headers, allocating TLS state, and executing queries for callers that have already timed out. Useful **goodput** plunges even as CPU pins at `100%`.

  </step>
  <step title="Self-Sustaining Lock-In (Metastable State)">

The 2-second network blip is gone, yet the **thundering herd** of queued retries perpetuates the overload indefinitely. Only shedding load breaks the loop.

  </step>
</steps>

Watch a 2-second hiccup play out below. Notice how **Naive Synchronized Retries** stay trapped in collapse after `Root Cause: HEALED`, then flip directly to **Full Jitter + Circuit Breaker** mid-storm to watch the herd scatter into gentle rain and self-heal.

```html preview title="Metastable Retry Storm vs Jittered Circuit-Breaker Phase Simulator"
<style>
  :root {
    --ms-surface: rgba(15, 23, 42, 0.035);
    --ms-card: rgba(255, 255, 255, 0.88);
    --ms-border: var(--docs-border, rgba(15, 23, 42, 0.12));
    --ms-fg: var(--docs-fg, #1e293b);
    --ms-heading: var(--docs-heading, #0f172a);
    --ms-muted: var(--docs-muted, #64748b);
    --ms-accent: var(--docs-accent, #0ea5e9);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --ms-surface: rgba(255, 255, 255, 0.035);
      --ms-card: rgba(22, 26, 36, 0.9);
    }
  }
  :root[data-theme="dark"], .dark {
    --ms-surface: rgba(255, 255, 255, 0.035);
    --ms-card: rgba(22, 26, 36, 0.9);
  }

  .storm-sim {
    border: 1px solid var(--ms-border);
    border-radius: 14px;
    background: var(--ms-surface);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    user-select: none;
  }
  .sim-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
  }
  .mode-tabs, .action-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .mode-btn {
    padding: 6px 11px;
    border-radius: 8px;
    border: 1px solid var(--ms-border);
    background: var(--ms-card);
    color: var(--ms-fg);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .mode-btn:hover {
    border-color: var(--ms-accent);
  }
  .mode-btn.active[data-mode="naive"] {
    background: rgba(244, 63, 94, 0.15);
    color: #f43f5e;
    border-color: #f43f5e;
  }
  .mode-btn.active[data-mode="resilient"] {
    background: rgba(16, 185, 129, 0.16);
    color: #10b981;
    border-color: #10b981;
  }
  .hiccup-btn {
    padding: 6px 12px;
    border-radius: 8px;
    border: 1px solid #f59e0b;
    background: rgba(245, 158, 11, 0.16);
    color: #d97706;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: transform 0.1s ease, background 0.15s ease;
  }
  :root[data-theme="dark"] .hiccup-btn, .dark .hiccup-btn {
    color: #fbbf24;
  }
  .hiccup-btn:hover {
    background: rgba(245, 158, 11, 0.26);
  }
  .hiccup-btn:active {
    transform: scale(0.97);
  }
  .reset-btn {
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--ms-border);
    background: var(--ms-card);
    color: var(--ms-muted);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .reset-btn:hover {
    color: var(--ms-heading);
    border-color: var(--ms-accent);
  }
  .arena-wrap {
    position: relative;
    width: 100%;
    height: 306px;
    border-radius: 11px;
    border: 1px solid var(--ms-border);
    background: var(--ms-card);
    overflow: hidden;
  }
  canvas#stormCanvas {
    width: 100%;
    height: 100%;
    display: block;
  }
  .hud-strip {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  @media (max-width: 600px) {
    .hud-strip {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .hud-tile {
    border: 1px solid var(--ms-border);
    background: var(--ms-card);
    border-radius: 9px;
    padding: 7px 10px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .hud-label {
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--ms-muted);
    font-weight: 700;
  }
  .hud-val {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
    font-weight: 700;
    color: var(--ms-heading);
  }
</style>

<div class="storm-sim">
  <div class="sim-toolbar">
    <div class="mode-tabs">
      <button type="button" class="mode-btn active" data-mode="naive">Naive Synchronized Retries</button>
      <button type="button" class="mode-btn" data-mode="resilient">Exp Backoff + Full Jitter + Circuit Breaker</button>
    </div>
    <div class="action-btns">
      <button type="button" class="hiccup-btn" id="triggerBtn">⚡ Trigger 2.0s Downstream Hiccup</button>
      <button type="button" class="reset-btn" id="resetBtn">Reset</button>
    </div>
  </div>

  <div class="arena-wrap">
    <canvas id="stormCanvas"></canvas>
  </div>

  <div class="hud-strip">
    <div class="hud-tile">
      <span class="hud-label">Root Cause Fault</span>
      <span class="hud-val" id="hFault" style="color:#10b981">HEALED ✓</span>
    </div>
    <div class="hud-tile">
      <span class="hud-label">Circuit Breaker</span>
      <span class="hud-val" id="hBreaker" style="color:#94a3b8">NONE (Unprotected)</span>
    </div>
    <div class="hud-tile">
      <span class="hud-label">Offered Load</span>
      <span class="hud-val" id="hLoad">65%</span>
    </div>
    <div class="hud-tile">
      <span class="hud-label">Useful Goodput</span>
      <span class="hud-val" id="hGoodput" style="color:#10b981">100%</span>
    </div>
  </div>
</div>

<script>
(function() {
  const canvas = document.getElementById('stormCanvas');
  const ctx = canvas.getContext('2d');
  const hFault = document.getElementById('hFault');
  const hBreaker = document.getElementById('hBreaker');
  const hLoad = document.getElementById('hLoad');
  const hGoodput = document.getElementById('hGoodput');

  let mode = 'naive'; // 'naive' | 'resilient'
  let hiccupRemaining = 0;
  let hadHiccup = false;

  // Circuit breaker state: 'CLOSED' | 'OPEN' | 'HALF_OPEN'
  let cbState = 'CLOSED';
  let cbTimer = 0;
  let recentErrorRatio = 0;

  let serverQueue = 0.15; // 0..1.5
  let offeredLoadPct = 65;
  let goodputPct = 100;

  // Synchronized retry wave timer for naive mode
  let syncWavePhase = 0;
  let pendingSyncRetries = 0;
  let jitteredSchedule = []; // timestamps (ms) for scattered retries

  let packets = [];
  let sparks = [];
  let trace = []; // { load, goodput }
  const MAX_TRACE = 150;

  function isDark() {
    const r = document.documentElement;
    return r.dataset.theme === 'dark' || r.classList.contains('dark');
  }

  function triggerHiccup() {
    hiccupRemaining = 2.0;
    hadHiccup = true;
    if (mode === 'naive') {
      pendingSyncRetries = Math.max(pendingSyncRetries, 26);
      syncWavePhase = 0.55;
    }
  }

  function seedSteadyTraffic() {
    const w = canvas.clientWidth || 680;
    const h = canvas.clientHeight || 306;
    const arenaH = h - 74 - 8;
    const gateX = Math.round(w * 0.56);
    const spanStart = 84;
    const spanEnd = Math.max(180, w - 124);
    for (let i = 0; i < 12; i++) {
      const x = spanStart + ((i + Math.random() * 0.6) / 12) * (spanEnd - spanStart);
      packets.push({
        x,
        y: 34 + Math.random() * (arenaH - 64),
        vx: 225 + Math.random() * 25,
        isRetry: false,
        passedGate: x >= gateX
      });
    }
  }

  function resetAll() {
    hiccupRemaining = 0;
    hadHiccup = false;
    cbState = 'CLOSED';
    cbTimer = 0;
    recentErrorRatio = 0;
    serverQueue = 0.18;
    pendingSyncRetries = 0;
    jitteredSchedule = [];
    packets = [];
    sparks = [];
    seedSteadyTraffic();
  }

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.dataset.mode;
      if (mode === 'resilient' && pendingSyncRetries > 0) {
        // Scatter existing synchronized herd across exponential jitter window!
        const now = performance.now();
        const count = Math.min(28, pendingSyncRetries);
        for (let i = 0; i < count; i++) {
          const cap = 2800;
          const base = 180;
          const attempt = 1 + (i % 3);
          const delay = Math.random() * Math.min(cap, base * Math.pow(2, attempt));
          jitteredSchedule.push(now + delay);
        }
        pendingSyncRetries = 0;
      }
    });
  });

  document.getElementById('triggerBtn').addEventListener('click', triggerHiccup);
  document.getElementById('resetBtn').addEventListener('click', resetAll);

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'docs-host-theme') resize();
  });

  // Auto-trigger an initial 2s hiccup shortly after mount so the phase transition is immediately visible
  setTimeout(() => {
    if (!hadHiccup) triggerHiccup();
  }, 900);

  let sampleAcc = 0;
  let lastTs = performance.now();

  function spawnPacket(isRetry, w, arenaH) {
    const laneY = 34 + Math.random() * (arenaH - 64);
    packets.push({
      x: 68,
      y: laneY,
      vx: isRetry ? 245 + Math.random() * 35 : 225 + Math.random() * 25,
      isRetry,
      passedGate: false
    });
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) { requestAnimationFrame(tick); return; }

    const dark = isDark();
    const chartH = 74;
    const arenaH = h - chartH - 8;
    const gateX = Math.round(w * 0.56);
    const serverX = w - 82;
    const serverY = arenaH * 0.52;

    if (hiccupRemaining > 0) {
      hiccupRemaining = Math.max(0, hiccupRemaining - dt);
    }

    // 1. Spawn organic baseline traffic (~14 packets/sec visual)
    if (Math.random() < 13.5 * dt) {
      spawnPacket(false, w, arenaH);
    }

    // 2. Spawn retries depending on mode
    if (mode === 'naive') {
      cbState = 'CLOSED';
      if (pendingSyncRetries > 0) {
        syncWavePhase += dt;
        if (syncWavePhase >= 0.82) {
          syncWavePhase = 0;
          const burst = Math.min(26, pendingSyncRetries);
          pendingSyncRetries = Math.max(0, pendingSyncRetries - burst);
          for (let k = 0; k < burst; k++) {
            spawnPacket(true, w, arenaH);
          }
        }
      }
    } else {
      // Circuit breaker state transitions
      if (cbState === 'CLOSED' && recentErrorRatio > 0.38) {
        cbState = 'OPEN';
        cbTimer = 1.45;
      } else if (cbState === 'OPEN') {
        cbTimer -= dt;
        if (cbTimer <= 0) {
          cbState = 'HALF_OPEN';
          cbTimer = 0.75;
        }
      } else if (cbState === 'HALF_OPEN') {
        cbTimer -= dt;
        if (hiccupRemaining > 0 || serverQueue > 0.85) {
          cbState = 'OPEN';
          cbTimer = 1.3;
        } else if (cbTimer <= 0) {
          cbState = 'CLOSED';
          recentErrorRatio = 0.05;
        }
      }

      // Emit due jittered retries (only when breaker allows or with retry budget cap)
      for (let i = jitteredSchedule.length - 1; i >= 0; i--) {
        if (now >= jitteredSchedule[i]) {
          jitteredSchedule.splice(i, 1);
          if (cbState !== 'OPEN') {
            spawnPacket(true, w, arenaH);
          }
        }
      }
    }

    // 3. Server drain physics (Goodput cliff when serverQueue > 0.95!)
    const faultCapFactor = hiccupRemaining > 0 ? 0.08 : 1.0;
    const congestionCollapse = serverQueue > 0.92 ? 0.36 : 1.0;
    const drainRate = 0.82 * faultCapFactor * congestionCollapse;
    serverQueue = Math.max(0.08, serverQueue - drainRate * dt);

    let arrivalsThisFrame = 0;
    let failsThisFrame = 0;

    // 4. Advance packets
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      p.x += p.vx * dt;

      // Check circuit breaker gate
      if (!p.passedGate && p.x >= gateX) {
        p.passedGate = true;
        if (mode === 'resilient' && (cbState === 'OPEN' || (cbState === 'HALF_OPEN' && Math.random() < 0.78))) {
          // Deflected fast-fail! Server protected!
          sparks.push({ x: gateX - 4, y: p.y, color: '#a855f7', life: 0.32 });
          if (jitteredSchedule.length < 18 && Math.random() < 0.35) {
            jitteredSchedule.push(now + Math.random() * 2400 + 350);
          }
          packets.splice(i, 1);
          continue;
        }
      }

      // Reach server
      if (p.x >= serverX - 28) {
        arrivalsThisFrame++;
        serverQueue = Math.min(1.45, serverQueue + (p.isRetry ? 0.052 : 0.044));
        const overloaded = hiccupRemaining > 0 || serverQueue > 0.94;
        if (overloaded) {
          failsThisFrame++;
          sparks.push({ x: serverX - 24, y: p.y, color: '#f43f5e', life: 0.38 });
          if (mode === 'naive') {
            // Multiplicative retry amplification!
            pendingSyncRetries = Math.min(40, pendingSyncRetries + 2);
          } else if (jitteredSchedule.length < 16) {
            // Bounded retry token budget + full jitter
            jitteredSchedule.push(now + Math.random() * 2200 + 200);
          }
        } else {
          sparks.push({ x: serverX - 20, y: p.y, color: '#10b981', life: 0.25 });
        }
        packets.splice(i, 1);
      }
    }

    if (arrivalsThisFrame > 0) {
      const frameErr = failsThisFrame / arrivalsThisFrame;
      recentErrorRatio = recentErrorRatio * 0.84 + frameErr * 0.16;
    } else {
      recentErrorRatio *= 0.95;
    }

    // Compute smooth HUD numbers
    const targetLoad = mode === 'naive' && pendingSyncRetries > 8
      ? Math.min(340, Math.round(70 + serverQueue * 165 + pendingSyncRetries * 2.2))
      : Math.round(52 + serverQueue * 75);
    offeredLoadPct = Math.round(offeredLoadPct * 0.88 + targetLoad * 0.12);

    const rawGoodput = hiccupRemaining > 0
      ? 10
      : (serverQueue > 0.94 ? 18 : Math.min(100, Math.round(104 - Math.max(0, serverQueue - 0.55) * 70)));
    goodputPct = Math.round(goodputPct * 0.86 + rawGoodput * 0.14);

    sampleAcc += dt;
    if (sampleAcc >= 0.08) {
      sampleAcc = 0;
      trace.push({ load: offeredLoadPct, goodput: goodputPct });
      if (trace.length > MAX_TRACE) trace.shift();
    }

    // Update HUD DOM
    const isMetastable = hiccupRemaining <= 0 && serverQueue > 0.92 && mode === 'naive';
    if (hiccupRemaining > 0) {
      hFault.textContent = 'ACTIVE (' + hiccupRemaining.toFixed(1) + 's)';
      hFault.style.color = '#f59e0b';
    } else {
      hFault.textContent = 'HEALED ✓';
      hFault.style.color = '#10b981';
    }

    if (mode === 'naive') {
      hBreaker.textContent = 'NONE (Unprotected)';
      hBreaker.style.color = '#94a3b8';
    } else {
      hBreaker.textContent = cbState.replace('_', '-');
      hBreaker.style.color = cbState === 'OPEN' ? '#a855f7' : (cbState === 'HALF_OPEN' ? '#f59e0b' : '#10b981');
    }

    hLoad.textContent = offeredLoadPct + '%';
    hLoad.style.color = offeredLoadPct > 115 ? '#f43f5e' : (dark ? '#e2e8f0' : '#0f172a');
    hGoodput.textContent = goodputPct + '%';
    hGoodput.style.color = goodputPct < 55 ? '#f43f5e' : '#10b981';

    // === RENDER CANVAS ===
    ctx.clearRect(0, 0, w, h);

    // Client Fleet Column (Left)
    ctx.fillStyle = dark ? '#94a3b8' : '#475569';
    ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLIENT FLEET', 44, 18);

    for (let c = 0; c < 8; c++) {
      const cy = 36 + c * ((arenaH - 54) / 7);
      ctx.beginPath();
      ctx.arc(34, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = (mode === 'naive' && pendingSyncRetries > 8) ? '#f43f5e' : '#0ea5e9';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(52, cy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = dark ? 'rgba(56, 189, 248, 0.55)' : 'rgba(14, 165, 233, 0.55)';
      ctx.fill();
    }

    // Naive Synchronized Pulse Charge Indicator
    if (mode === 'naive' && pendingSyncRetries > 4) {
      const charge = Math.min(1, syncWavePhase / 0.82);
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, ' + (0.28 + charge * 0.65) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(68, 28);
      ctx.lineTo(68, arenaH - 14);
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.font = '700 10px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('SYNC RETRY WAVE (' + pendingSyncRetries + ' queued)', 76, 18);
      ctx.restore();
    } else if (mode === 'resilient' && jitteredSchedule.length > 0) {
      ctx.fillStyle = '#10b981';
      ctx.font = '700 10px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('FULL JITTER SCATTER (' + jitteredSchedule.length + ' decorrelated)', 76, 18);
    }

    // Circuit Breaker Gate (Middle)
    ctx.save();
    const gateColor = mode === 'naive'
      ? (dark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.22)')
      : (cbState === 'OPEN' ? '#a855f7' : (cbState === 'HALF_OPEN' ? '#f59e0b' : '#10b981'));
    ctx.strokeStyle = gateColor;
    ctx.lineWidth = (mode === 'resilient' && cbState === 'OPEN') ? 3.5 : 1.8;
    if (mode === 'naive' || cbState === 'CLOSED') {
      ctx.setLineDash([4, 5]);
    } else if (cbState === 'HALF_OPEN') {
      ctx.setLineDash([10, 8]);
    }
    ctx.beginPath();
    ctx.moveTo(gateX, 26);
    ctx.lineTo(gateX, arenaH - 10);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = mode === 'naive' ? (dark ? '#64748b' : '#94a3b8') : gateColor;
    ctx.font = '700 10px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(mode === 'naive' ? 'NO BREAKER' : 'BREAKER: ' + cbState.replace('_', '-'), gateX, 18);
    ctx.restore();

    // Render Packets
    for (let i = 0; i < packets.length; i++) {
      const p = packets[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.isRetry ? 4.3 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = p.isRetry ? '#f43f5e' : '#0ea5e9';
      ctx.fill();
    }

    // Render Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(s.x, s.y, (0.4 - s.life) * 26, 0, Math.PI * 2);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.life * 2.4);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Downstream Server Core (Right)
    const sat = Math.min(1, serverQueue);
    const coreColor = hiccupRemaining > 0 ? '#f59e0b' : (serverQueue > 0.92 ? '#f43f5e' : '#10b981');
    ctx.save();
    ctx.beginPath();
    ctx.arc(serverX, serverY, 32, 0, Math.PI * 2);
    ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(248, 250, 252, 0.95)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(100,116,139,0.28)';
    ctx.stroke();

    // Saturation ring
    ctx.beginPath();
    ctx.arc(serverX, serverY, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sat);
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.fillStyle = coreColor;
    ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(sat * 100) + '% Q', serverX, serverY + 4);

    ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('DB CORE', serverX, serverY - 40);
    ctx.restore();

    // Metastable Lock-in Warning Banner inside Arena
    if (isMetastable) {
      const msg = '☠ METASTABLE LOCK-IN: Root cause healed, yet retry waves keep DB dead!';
      ctx.save();
      ctx.font = '700 11.5px -apple-system, BlinkMacSystemFont, sans-serif';
      const bw = Math.min(w - 24, ctx.measureText(msg).width + 24);
      const bx = (w - bw) / 2;
      const by = arenaH - 32;
      ctx.fillStyle = dark ? 'rgba(69, 10, 20, 0.92)' : 'rgba(255, 241, 242, 0.96)';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 24, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.textAlign = 'center';
      ctx.fillText(msg, w / 2, by + 16);
      ctx.restore();
    }

    // === Bottom Phase Trace Strip ===
    const cy0 = arenaH + 6;
    const ch = chartH - 8;
    ctx.save();
    ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(241, 245, 249, 0.8)';
    ctx.strokeStyle = dark ? 'rgba(148,163,184,0.2)' : 'rgba(100,116,139,0.2)';
    ctx.beginPath();
    ctx.roundRect(12, cy0, w - 24, ch, 8);
    ctx.fill();
    ctx.stroke();

    // 100% Capacity Cliff dashed line
    const cliffY = cy0 + ch - (100 / 320) * (ch - 14) - 5;
    ctx.strokeStyle = dark ? 'rgba(148,163,184,0.4)' : 'rgba(100,116,139,0.45)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(18, cliffY);
    ctx.lineTo(w - 18, cliffY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (trace.length > 1) {
      const plotW = w - 36;
      // Offered Load trace (red)
      ctx.beginPath();
      trace.forEach((pt, idx) => {
        const px = 18 + (idx / (MAX_TRACE - 1)) * plotW;
        const py = cy0 + ch - (Math.min(310, pt.load) / 320) * (ch - 14) - 5;
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Goodput trace (green)
      ctx.beginPath();
      trace.forEach((pt, idx) => {
        const px = 18 + (idx / (MAX_TRACE - 1)) * plotW;
        const py = cy0 + ch - (pt.goodput / 320) * (ch - 14) - 5;
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.1;
      ctx.stroke();
    }

    ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f43f5e';
    ctx.fillText(w < 420 ? '— Offered Load' : '— Offered Load (Organic + Retries)', 22, cy0 + 14);
    ctx.fillStyle = '#10b981';
    ctx.fillText('— Useful Goodput', w < 420 ? 136 : 235, cy0 + 14);
    ctx.restore();

    requestAnimationFrame(tick);
  }

  resize();
  seedSteadyTraffic();
  requestAnimationFrame(tick);
})();
</script>
```

---

## 2. The Circuit Breaker Governor

A circuit breaker converts slow, resource-burning timeouts into sub-millisecond fast failures, giving a saturated downstream service the **backpressure** relief required to drain its backlog and climb out of the metastable canyon.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Closed
    Closed --> Open : Error ratio crosses trip threshold
    Open --> HalfOpen : Cooldown window elapses
    HalfOpen --> Closed : Canary probes succeed
    HalfOpen --> Open : Canary probe times out or 5xx

    state Closed {
        [*] --> Flowing
        Flowing : Traffic flows normally
        Flowing : Rolling ring buffer tracks failures
    }
    state Open {
        [*] --> FastFail
        FastFail : Reject calls in 0.1ms locally
        FastFail : Downstream drains queued backlog
    }
    state HalfOpen {
        [*] --> Canary
        Canary : Admit 1 bounded probe request
        Canary : Prevent synchronized floodgate reopen
    }
```

---

## 3. Breaking Temporal Correlation: Full Jitter + Retry Budgets

Plain exponential backoff (`1s, 2s, 4s`) still keeps a stalled cohort marching in lockstep — it merely spaces out the collisions. **Full jitter** multiplies the exponential ceiling by `Math.random()`, smearing spikes into uncorrelated uniform rain.

<tabs>
  <tab title="Surface Syntax Illusion (Herd Amplifier)">

```typescript
// Fixed or deterministic backoff keeps 10,000 stalled clients synchronized;
// worse, retrying non-idempotent writes without a key risks double-charging!
for (let attempt = 0; attempt < 4; attempt++) {
  try {
    return await paymentGateway.charge(order);
  } catch {
    await sleep(1000 * 2 ** attempt); // Synchronized waves at +1s, +2s, +4s!
  }
}
```

  </tab>
  <tab title="Underlying Invariant Reality (Full Jitter + Token Budget)">

```typescript
// 1. Idempotency-Key makes retries safe against duplicate side effects.
// 2. Retry token bucket caps total fleet retry amplification at <= 10%.
// 3. Full Jitter [0, min(cap, base * 2^attempt)] destroys wave correlation.
for (let attempt = 0; attempt < 3; attempt++) {
  if (attempt > 0 && !retryBucket.tryAcquire()) throw new RetryBudgetExhausted();
  try {
    return await paymentGateway.charge(order, { idempotencyKey: order.id, signal });
  } catch (err) {
    if (!isTransient(err) || signal.aborted) throw err;
    await sleep(Math.random() * Math.min(8_000, 200 * 2 ** attempt));
  }
}
```

  </tab>
</tabs>

| Strategy | Formula (`sleep_ms`) | Wave Correlation | Metastable Risk |
| :--- | :--- | :--- | :--- |
| **Fixed Interval** | `base` | **100% Lockstep** | Extreme — persistent echo waves |
| **Pure Exponential** | `min(cap, base * 2^attempt)` | **High** (cohort stays synchronized) | High — delayed synchronized hammers |
| **Equal Jitter** | `temp/2 + random(0, temp/2)` | **Moderate** | Medium — guaranteed minimum floor |
| **Full Jitter (AWS Canonical)** | `random(0, min(cap, base * 2^attempt))` | **Near Zero** | **Lowest** — maximum entropy spread |

---

## 4. Four Non-Negotiable Production Guardrails

<cards cols="2">
  <card title="Retry Only at One Layer" icon="shield" badge="Rule 1">

Never stack retries across API gateway, BFF, service SDK, and ORM. Retry exclusively at the **single topmost caller** that owns the user deadline; inner hops should fail fast.

  </card>
  <card title="Idempotency Before Any Retry" icon="check" badge="Rule 2">

A network timeout never proves a mutation failed. Every retried write must carry a client-generated **`Idempotency-Key`** so the receiver can **amortize** duplicates safely.

  </card>
  <card title="Client-Side Retry Budgets" icon="chart" badge="Rule 3">

Deposit `0.1` tokens per healthy request and spend `1.0` token per retry. When a downstream outage hits 100% of calls, the token bucket empties and **halts retries automatically**.

  </card>
  <card title="LIFO + Deadline Propagation" icon="clock" badge="Rule 4">

Propagate gRPC/HTTP deadlines across hops and drop already-expired work before touching the DB. During overload, **LIFO** queueing keeps fresh callers fast instead of timing out everyone.

  </card>
</cards>

> [!TIP]
> **Continue Exploring:** Zoom out to see how retry loops interact with queue bottlenecks in [Loops, Bottlenecks & Leverage Points](./00-README.md), or examine how hiding retry & protocol machinery behind a narrow interface creates resilient boundaries in [Deep Modules & Clean Seams](./02-LEAKY-ABSTRACTIONS-DEEP-MODULES-AND-SEAM-DESIGN.md).
