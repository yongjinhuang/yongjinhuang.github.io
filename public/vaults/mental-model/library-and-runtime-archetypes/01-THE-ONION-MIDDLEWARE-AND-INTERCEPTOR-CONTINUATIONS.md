# The Concentric Onion: Middleware, Interceptors & Decorators

> [!IMPORTANT] Mental Model Thesis
> Middleware is not a flat assembly line; it is a **Russian doll of suspended continuations**. Every ring wraps the entire remainder of the request lifecycle inside a single `await next()` call—granting one ten-line function symmetric authority over both the **inbound** journey and the **outbound** unwind.

## One Continuation Topology, Six Everyday Disguises

Engineers routinely treat Express/Koa middleware, Axios interceptors, gRPC client wrappers, Python `@decorator` chains, FastAPI `yield` dependencies, and Next.js server-action wrappers as unrelated APIs. **Peel back** the host syntax and all six **boil down to** a single mathematical shape: higher-order function composition over an asynchronous continuation.

$$
\text{Onion}([f_1, f_2, f_3])(\text{ctx}) \;=\; f_1\!\Big(\text{ctx},\; () \Rightarrow f_2\!\big(\text{ctx},\; () \Rightarrow f_3(\text{ctx})\big)\Big)
$$

Because each outer function pauses on the call stack at `await next()`, local variables declared *before* `next()` remain alive in closure memory when control unwinds *after* `next()`. Start a stopwatch, open a database transaction, or acquire a concurrency lease on the way in; measure elapsed milliseconds, commit or roll back, and release the lease in `finally` on the way out—with zero global state.

---

## Interactive Simulation: Concentric Russian-Doll Onion & Call Stack

Trigger all three traffic scenarios below. Watch the request photon dive inward (`1 → 2 → 3 → 4`) before `await next()` and unwind outward (`4 → 3 → 2 → 1`) in strict LIFO lockstep with the live **Call-Stack Tower**—even when an inner ring short-circuits or throws!

```html preview title="Concentric Russian-Doll Onion Pulse Animator — Inbound & Unwind Stack"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-shell: #f8fafc;
    --bg-panel: #ffffff;
    --bg-frame: #f1f5f9;
    --fg-main: var(--docs-fg, #1e293b);
    --fg-head: var(--docs-heading, #0f172a);
    --fg-muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, rgba(15, 23, 42, 0.12));
    --r1: #0ea5e9;
    --r2: #10b981;
    --r3: #f59e0b;
    --r4: #8b5cf6;
    --err: #f43f5e;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-shell: #121621;
      --bg-panel: #181e2c;
      --bg-frame: #1f2738;
      --fg-main: var(--docs-fg, #d7dbe6);
      --fg-head: var(--docs-heading, #f3f4f8);
      --fg-muted: var(--docs-muted, #949db0);
      --line: var(--docs-border, rgba(255, 255, 255, 0.11));
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-shell: #121621;
    --bg-panel: #181e2c;
    --bg-frame: #1f2738;
    --fg-main: var(--docs-fg, #d7dbe6);
    --fg-head: var(--docs-heading, #f3f4f8);
    --fg-muted: var(--docs-muted, #949db0);
    --line: var(--docs-border, rgba(255, 255, 255, 0.11));
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 8px;
  }

  .onion-lab {
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--bg-shell);
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 11px;
  }

  .btn-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    align-items: center;
    justify-content: space-between;
  }
  .btn-group {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .act-btn {
    appearance: none;
    border: 1px solid var(--line);
    background: var(--bg-panel);
    color: var(--fg-head);
    padding: 7px 11px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .act-btn:hover { transform: translateY(-1px); border-color: var(--r1); }
  .act-btn.active-ok { background: #0ea5e9; color: #fff; border-color: #0ea5e9; }
  .act-btn.active-401 { background: #f59e0b; color: #fff; border-color: #f59e0b; }
  .act-btn.active-500 { background: #f43f5e; color: #fff; border-color: #f43f5e; }

  .telemetry-pills {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .tpill {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 11px;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--bg-panel);
    border: 1px solid var(--line);
    color: var(--fg-head);
  }

  .stage-grid {
    display: grid;
    grid-template-columns: minmax(250px, 1.08fr) minmax(230px, 0.92fr);
    gap: 11px;
    align-items: stretch;
  }
  @media (max-width: 660px) {
    .stage-grid { grid-template-columns: 1fr; }
  }

  .rings-panel {
    background: var(--bg-panel);
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .onion-svg {
    width: 100%;
    max-width: 340px;
    height: 286px;
    display: block;
  }

  .stack-panel {
    background: var(--bg-panel);
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 11px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
  }
  .stack-hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--fg-muted);
    border-bottom: 1px solid var(--line);
    padding-bottom: 6px;
  }

  .stack-tower {
    display: flex;
    flex-direction: column-reverse;
    gap: 6px;
    min-height: 178px;
    justify-content: flex-start;
    padding: 4px 0;
  }
  .frame-card {
    border-radius: 8px;
    padding: 7px 10px;
    background: var(--bg-frame);
    border-left: 4px solid var(--r1);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11.5px;
  }
  .frame-card.frame-top {
    animation: pushIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes pushIn {
    from { opacity: 0; transform: translateY(-8px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .frame-name { font-weight: 700; color: var(--fg-head); }
  .frame-phase {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 10.5px;
    padding: 2px 6px;
    border-radius: 4px;
    background: rgba(14, 165, 233, 0.14);
    color: var(--fg-head);
  }
  .empty-stack {
    margin: auto;
    font-size: 12px;
    color: var(--fg-muted);
    font-family: ui-monospace, "JetBrains Mono", monospace;
    text-align: center;
  }

  .event-banner {
    border-radius: 8px;
    background: #0f172a;
    color: #e2e8f0;
    padding: 8px 10px;
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 11px;
    line-height: 1.45;
    min-height: 48px;
    display: flex;
    align-items: center;
  }
</style>
</head>
<body>
<div class="onion-lab">
  <div class="btn-bar">
    <div class="btn-group">
      <button type="button" class="act-btn active-ok" id="btnNormal">Send Normal Request</button>
      <button type="button" class="act-btn" id="btnShort">Short-Circuit at Ring 2 (401)</button>
      <button type="button" class="act-btn" id="btnError">Throw Error in Core</button>
    </div>
    <div class="telemetry-pills">
      <span class="tpill" id="pillStatus">HTTP: 200 OK</span>
      <span class="tpill" id="pillTimer">Timer: 0.0 ms</span>
    </div>
  </div>

  <div class="stage-grid">
    <div class="rings-panel">
      <svg class="onion-svg" viewBox="0 0 340 286" aria-label="Concentric middleware rings">
        <defs>
          <filter id="glow" x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <!-- Ring 1..4 -->
        <circle id="ring1" cx="182" cy="143" r="122" fill="rgba(14,165,233,0.04)" stroke="#0ea5e9" stroke-width="2" stroke-opacity="0.45" />
        <circle id="ring2" cx="182" cy="143" r="91"  fill="rgba(16,185,129,0.04)" stroke="#10b981" stroke-width="2" stroke-opacity="0.45" />
        <circle id="ring3" cx="182" cy="143" r="60"  fill="rgba(245,158,11,0.05)" stroke="#f59e0b" stroke-width="2" stroke-opacity="0.45" />
        <circle id="ring4" cx="182" cy="143" r="29"  fill="rgba(139,92,246,0.14)" stroke="#8b5cf6" stroke-width="2.2" stroke-opacity="0.6" />

        <!-- Ring Labels -->
        <text x="182" y="34" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0ea5e9">R1: Trace Timer</text>
        <text x="182" y="65" text-anchor="middle" font-size="9.5" font-weight="700" fill="#10b981">R2: Auth Guard</text>
        <text x="182" y="96" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f59e0b">R3: Rate Limiter</text>
        <text x="182" y="140" text-anchor="middle" font-size="8.5" font-weight="800" fill="#8b5cf6">R4: CORE</text>
        <text x="182" y="151" text-anchor="middle" font-size="7.5" font-weight="600" fill="currentColor" opacity="0.75">Handler</text>

        <!-- Inbound & Outbound Guide Rails -->
        <line x1="14" y1="131" x2="153" y2="131" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="4 3" />
        <line x1="153" y1="155" x2="14" y2="155" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="4 3" />
        <text x="14" y="123" font-size="8.5" font-weight="700" fill="currentColor" opacity="0.65">INBOUND (pre-next) →</text>
        <text x="14" y="170" font-size="8.5" font-weight="700" fill="currentColor" opacity="0.65">← UNWIND (post-next)</text>

        <!-- Short-circuit / Error marker -->
        <circle id="burstMarker" cx="91" cy="143" r="9" fill="none" stroke="#f43f5e" stroke-width="2.2" opacity="0" />

        <!-- Photon -->
        <circle id="photon" cx="18" cy="131" r="6.5" fill="#0ea5e9" filter="url(#glow)" />
      </svg>
    </div>

    <div class="stack-panel">
      <div class="stack-hdr">
        <span>Live Call-Stack Tower (LIFO)</span>
        <span id="depthLabel">0 frames</span>
      </div>
      <div class="stack-tower" id="stackTower">
        <div class="empty-stack">Stack idle — trigger a request above</div>
      </div>
      <div class="event-banner" id="eventBanner">
        Ready: click a scenario to trace pre-next() dive and post-next() unwind.
      </div>
    </div>
  </div>
</div>

<script>
(function() {
  var RING_META = {
    1: { name: 'R1: Trace Timer', color: '#0ea5e9', x: 60 },
    2: { name: 'R2: Auth Guard',  color: '#10b981', x: 91 },
    3: { name: 'R3: Rate Limiter', color: '#f59e0b', x: 122 },
    4: { name: 'R4: Core Handler', color: '#8b5cf6', x: 182 }
  };

  var SCENARIOS = {
    normal: {
      btnId: 'btnNormal',
      cls: 'active-ok',
      steps: [
        { x: 60,  y: 131, ring: 1, stack: [{ r: 1, st: 't0 = now(); await next()' }], status: 'IN FLIGHT', timer: '0.4 ms', msg: '[In 1] Trace Timer starts stopwatch and pauses at await next().' },
        { x: 91,  y: 131, ring: 2, stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'JWT valid; await next()' }], status: 'IN FLIGHT', timer: '1.9 ms', msg: '[In 2] Auth Guard verifies bearer token and calls await next().' },
        { x: 122, y: 131, ring: 3, stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'paused' }, { r: 3, st: 'token-- ; await next()' }], status: 'IN FLIGHT', timer: '3.1 ms', msg: '[In 3] Rate Limiter acquires bucket permit and calls await next().' },
        { x: 182, y: 143, ring: 4, stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'paused' }, { r: 3, st: 'paused' }, { r: 4, st: 'SELECT * → 200 JSON' }], status: '200 OK', timer: '14.2 ms', msg: '[Core 4] Core Handler executes domain query and writes 200 payload.' },
        { x: 122, y: 155, ring: 3, stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'paused' }, { r: 3, st: 'post-next: set header' }], status: '200 OK', timer: '15.0 ms', msg: '[Out 3] Resumes after await next(): injects X-RateLimit-Remaining: 59.' },
        { x: 91,  y: 155, ring: 2, stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'post-next: audit ok' }], status: '200 OK', timer: '15.6 ms', msg: '[Out 2] Resumes after await next(): Auth Guard pops cleanly.' },
        { x: 60,  y: 155, ring: 1, stack: [{ r: 1, st: 'finally: log 16.4ms' }], status: '200 OK', timer: '16.4 ms', msg: '[Out 1] Trace Timer finally block logs 200 OK in 16.4 ms!' },
        { x: 18,  y: 155, ring: 0, stack: [], status: '200 OK', timer: '16.4 ms', msg: 'Done: all 4 frames pushed FIFO and unwound LIFO with zero leaked state.' }
      ]
    },
    short401: {
      btnId: 'btnShort',
      cls: 'active-401',
      steps: [
        { x: 60,  y: 131, ring: 1, stack: [{ r: 1, st: 't0 = now(); await next()' }], status: 'IN FLIGHT', timer: '0.4 ms', msg: '[In 1] Trace Timer starts stopwatch and pauses at await next().' },
        { x: 91,  y: 143, ring: 2, burst: '#f59e0b', stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'return 401 (NO next!)' }], status: '401 UNAUTH', timer: '2.1 ms', msg: '[Short-Circuit R2] Missing JWT! Auth Guard returns 401 WITHOUT calling next().' },
        { x: 60,  y: 155, ring: 1, photonCol: '#f59e0b', stack: [{ r: 1, st: 'finally: log 401 (2.9ms)' }], status: '401 UNAUTH', timer: '2.9 ms', msg: '[Out 1] Rings 3 & 4 never ran, yet Ring 1 still unwinds and measures 2.9 ms!' },
        { x: 18,  y: 155, ring: 0, photonCol: '#f59e0b', stack: [], status: '401 UNAUTH', timer: '2.9 ms', msg: 'Short-circuit complete: Core DB protected; outer telemetry 100% intact.' }
      ]
    },
    error500: {
      btnId: 'btnError',
      cls: 'active-500',
      steps: [
        { x: 60,  y: 131, ring: 1, stack: [{ r: 1, st: 'try { await next() }' }], status: 'IN FLIGHT', timer: '0.4 ms', msg: '[In 1] Trace Timer enters try/finally around await next().' },
        { x: 91,  y: 131, ring: 2, stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'JWT valid; await next()' }], status: 'IN FLIGHT', timer: '1.8 ms', msg: '[In 2] Auth Guard passes request inward.' },
        { x: 122, y: 131, ring: 3, stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'paused' }, { r: 3, st: 'lease++; try { next() }' }], status: 'IN FLIGHT', timer: '3.0 ms', msg: '[In 3] Rate Limiter acquires concurrency slot.' },
        { x: 182, y: 143, ring: 4, burst: '#f43f5e', photonCol: '#f43f5e', stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'paused' }, { r: 3, st: 'paused' }, { r: 4, st: 'THROW DeadlockError!' }], status: '500 ERROR', timer: '18.7 ms', msg: '[Core Boom] Core Handler throws DeadlockError! Stack begins exception unwind.' },
        { x: 122, y: 155, ring: 3, photonCol: '#f43f5e', stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'paused' }, { r: 3, st: 'finally: release lease!' }], status: '500 ERROR', timer: '19.3 ms', msg: '[Unwind 3] Rate Limiter finally{} still runs, preventing a leaked concurrency permit!' },
        { x: 91,  y: 155, ring: 2, photonCol: '#f43f5e', stack: [{ r: 1, st: 'paused' }, { r: 2, st: 'error bubbles outward' }], status: '500 ERROR', timer: '19.8 ms', msg: '[Unwind 2] Exception bubbles cleanly past Auth Guard toward Ring 1.' },
        { x: 60,  y: 155, ring: 1, photonCol: '#f43f5e', stack: [{ r: 1, st: 'catch(e) → 500 | 20.5ms' }], status: '500 ERROR', timer: '20.5 ms', msg: '[Catch R1] Outer ring catches error, formats JSON 500, and records 20.5 ms latency!' },
        { x: 18,  y: 155, ring: 0, photonCol: '#f43f5e', stack: [], status: '500 ERROR', timer: '20.5 ms', msg: 'Exception contained: leases freed in finally, latency recorded at outer boundary.' }
      ]
    }
  };

  var photon = document.getElementById('photon');
  var burstMarker = document.getElementById('burstMarker');
  var stackTower = document.getElementById('stackTower');
  var depthLabel = document.getElementById('depthLabel');
  var eventBanner = document.getElementById('eventBanner');
  var pillStatus = document.getElementById('pillStatus');
  var pillTimer = document.getElementById('pillTimer');
  var rings = [
    null,
    document.getElementById('ring1'),
    document.getElementById('ring2'),
    document.getElementById('ring3'),
    document.getElementById('ring4')
  ];

  var timerHandles = [];
  var animFrame = 0;
  var curPos = { x: 18, y: 131 };

  function clearRun() {
    timerHandles.forEach(clearTimeout);
    timerHandles = [];
    if (animFrame) cancelAnimationFrame(animFrame);
  }

  function tweenPhoton(tx, ty, dur) {
    if (animFrame) cancelAnimationFrame(animFrame);
    var sx = curPos.x, sy = curPos.y;
    var t0 = performance.now();
    function tick(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      curPos.x = sx + (tx - sx) * e;
      curPos.y = sy + (ty - sy) * e;
      photon.setAttribute('cx', curPos.x.toFixed(1));
      photon.setAttribute('cy', curPos.y.toFixed(1));
      if (p < 1) animFrame = requestAnimationFrame(tick);
    }
    animFrame = requestAnimationFrame(tick);
  }

  function renderStack(frames, isErr) {
    depthLabel.textContent = frames.length + (frames.length === 1 ? ' frame' : ' frames');
    if (!frames.length) {
      stackTower.innerHTML = '<div class="empty-stack">Call stack unwound (0 suspended continuations)</div>';
      return;
    }
    stackTower.innerHTML = frames.map(function(f, idx) {
      var meta = RING_META[f.r];
      var top = idx === frames.length - 1;
      var borderCol = (top && isErr) ? '#f43f5e' : meta.color;
      return '<div class="frame-card' + (top ? ' frame-top' : '') + '" style="border-left-color:' + borderCol + ';opacity:' + (top ? '1' : '0.72') + '">' +
        '<span class="frame-name">' + meta.name + '</span>' +
        '<span class="frame-phase">' + f.st + '</span>' +
      '</div>';
    }).join('');
  }

  function highlightRing(activeIdx) {
    for (var i = 1; i <= 4; i++) {
      var active = i === activeIdx;
      rings[i].setAttribute('stroke-width', active ? '3.6' : '2');
      rings[i].setAttribute('stroke-opacity', active ? '1' : '0.42');
    }
  }

  function playScenario(key) {
    clearRun();
    var sc = SCENARIOS[key];
    ['btnNormal', 'btnShort', 'btnError'].forEach(function(id) {
      var b = document.getElementById(id);
      b.className = 'act-btn' + (id === sc.btnId ? ' ' + sc.cls : '');
    });

    curPos = { x: 18, y: 131 };
    photon.setAttribute('cx', '18');
    photon.setAttribute('cy', '131');
    photon.setAttribute('fill', '#0ea5e9');
    burstMarker.setAttribute('opacity', '0');

    sc.steps.forEach(function(st, i) {
      var h = setTimeout(function() {
        tweenPhoton(st.x, st.y, 430);
        photon.setAttribute('fill', st.photonCol || (st.ring ? RING_META[st.ring].color : '#0ea5e9'));
        highlightRing(st.ring);
        if (st.burst) {
          burstMarker.setAttribute('cx', String(st.x));
          burstMarker.setAttribute('cy', String(st.y));
          burstMarker.setAttribute('stroke', st.burst);
          burstMarker.setAttribute('opacity', '1');
        } else {
          burstMarker.setAttribute('opacity', '0');
        }
        renderStack(st.stack, st.photonCol === '#f43f5e');
        eventBanner.textContent = st.msg;
        pillStatus.textContent = 'HTTP: ' + st.status;
        pillTimer.textContent = 'Timer: ' + st.timer;
      }, i * 680);
      timerHandles.push(h);
    });
  }

  document.getElementById('btnNormal').addEventListener('click', function() { playScenario('normal'); });
  document.getElementById('btnShort').addEventListener('click', function() { playScenario('short401'); });
  document.getElementById('btnError').addEventListener('click', function() { playScenario('error500'); });

  playScenario('normal');
})();
</script>
</body>
</html>
```

---

## Temporal Symmetry: Inbound Dive vs. Outbound Unwind

Notice how the execution order mirrors itself across `await next()`. An outer ring executes **first** on the way in and **last** on the way out—making it the natural home for cross-cutting concerns whose **blast radius** spans the entire transaction:

```html preview title="Temporal Symmetry: Inbound Dive vs. Outbound Unwind"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Temporal Symmetry: Inbound Dive vs. Outbound Unwind</title>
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
      max-width: 1044px;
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
    svg { display: block; width: 100%; min-width: 1044px; }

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
    <p class="eyebrow">Sequence · Mental Model</p>
    <h1>Temporal Symmetry: Inbound Dive vs. Outbound Unwind</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1044 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-the-onion-middleware-and-intercep-0-title 01-the-onion-middleware-and-intercep-0-desc">
        <title id="01-the-onion-middleware-and-intercep-0-title">Temporal Symmetry: Inbound Dive vs. Outbound Unwind</title>
        <desc id="01-the-onion-middleware-and-intercep-0-desc">Sequence diagram for Temporal Symmetry: Inbound Dive vs. Outbound Unwind illustrating relationships across Client, Ring 1 Trace Timer, Ring 2 Auth Guard, Ring 3 Rate Limiter and 1 related components.</desc>
        <defs>
          <pattern id="01-the-onion-middleware-and-intercep-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-the-onion-middleware-and-intercep-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-the-onion-middleware-and-intercep-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-the-onion-middleware-and-intercep-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-the-onion-middleware-and-intercep-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-the-onion-middleware-and-intercep-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="92" x2="110" y2="520" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="300" y1="92" x2="300" y2="520" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="496" y1="92" x2="496" y2="520" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="696" y1="92" x2="696" y2="520" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="904" y1="92" x2="904" y2="520" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to Ring 1 Trace Timer">
          <line class="dd-line-link" x1="110" y1="136" x2="300" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow-link)"/>
          <rect class="dd-mask" x="165" y="117" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="205" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP REQUEST</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Ring 1 Trace Timer to Ring 2 Auth Guard">
          <line class="dd-line-muted" x1="300" y1="184" x2="496" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow)"/>
          <rect class="dd-mask" x="358" y="165" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="398" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AWAIT NEXT()</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Ring 2 Auth Guard to Ring 3 Rate Limiter">
          <line class="dd-line-muted" x1="496" y1="232" x2="696" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow)"/>
          <rect class="dd-mask" x="556" y="213" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="596" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AWAIT NEXT()</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Ring 3 Rate Limiter to Ring 4 Core Handler">
          <line class="dd-line-muted" x1="696" y1="280" x2="904" y2="280" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow)"/>
          <rect class="dd-mask" x="760" y="261" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="800" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AWAIT NEXT()</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Ring 4 Core Handler to Ring 3 Rate Limiter">
          <line class="dd-line-muted" x1="904" y1="328" x2="696" y2="328" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow)"/>
          <rect class="dd-mask" x="752" y="309" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="800" y="318" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESOLVE PROMISE</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Ring 3 Rate Limiter to Ring 2 Auth Guard">
          <line class="dd-line-muted" x1="696" y1="376" x2="496" y2="376" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow)"/>
          <rect class="dd-mask" x="548" y="357" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="596" y="366" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESOLVE PROMISE</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Ring 2 Auth Guard to Ring 1 Trace Timer">
          <line class="dd-line-muted" x1="496" y1="424" x2="300" y2="424" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow)"/>
          <rect class="dd-mask" x="350" y="405" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="398" y="414" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESOLVE PROMISE</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Ring 1 Trace Timer to Client">
          <line class="dd-line-accent" x1="300" y1="472" x2="110" y2="472" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow-accent)"/>
          <rect class="dd-mask" x="147" y="453" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="205" y="462" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP RESP + SERVER…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <rect class="dd-mask" x="220" y="32" width="160" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="220" y="32" width="160" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="228" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="244" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="300" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ring 1 Trace Timer</text>
        <rect class="dd-mask" x="420" y="32" width="152" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="420" y="32" width="152" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1"/>
        <rect class="dd-tag-focal" x="428" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="444" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
        <text class="dd-txt-ink" x="496" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ring 2 Auth Guard</text>
        <rect class="dd-mask" x="612" y="32" width="168" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="612" y="32" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="620" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="634" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="696" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ring 3 Rate Limiter</text>
        <rect class="dd-mask" x="820" y="32" width="168" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="820" y="32" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="828" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="842" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="904" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ring 4 Core Handler</text>
        <line class="dd-rule" x1="40" y1="544" x2="1004" y2="544" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="560" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="576" x2="68" y2="576" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="579" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="576" x2="212" y2="576" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="579" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="576" x2="352" y2="576" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-the-onion-middleware-and-intercep-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="579" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

---

## Surface Syntax Disguises vs. The 10-Line Invariant

Compare how three radically different ecosystems spell the exact same **isomorphic** continuation wrapper:

<tabs>
<tab title="Canonical 10-Line Kernel">

```ts
type Middleware<T> = (ctx: T, next: () => Promise<void>) => Promise<void>;

export function compose<T>(rings: Middleware<T>[]) {
  return function runOnion(ctx: T): Promise<void> {
    let cursor = -1;
    const dispatch = async (i: number): Promise<void> => {
      if (i <= cursor) throw new Error('next() called multiple times');
      cursor = i;
      if (i < rings.length) await rings[i](ctx, () => dispatch(i + 1));
    };
    return dispatch(0);
  };
}
```

</tab>
<tab title="Koa / Hono Middleware">

```ts
app.use(async (ctx, next) => {
  const t0 = performance.now();          // Inbound (pre-next)
  try {
    await next();                        // Suspend & hand off inward
  } finally {
    ctx.set('X-Time', `${performance.now() - t0}ms`); // Outbound unwind
  }
});
```

</tab>
<tab title="Python FastAPI yield Dep">

```python
async def db_transaction() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:   # Inbound (pre-yield)
        try:
            yield session                   # Suspend while route handler runs
            await session.commit()          # Outbound success unwind
        except Exception:
            await session.rollback()        # Outbound exception unwind
            raise
```

</tab>
<tab title="Fetch / Axios Interceptor">

```ts
const withRetry = (transport: typeof fetch): typeof fetch =>
  async (req, init) => {
    const headers = new Headers(init?.headers);
    headers.set('Idempotency-Key', crypto.randomUUID()); // Inbound
    const res = await transport(req, { ...init, headers });
    return res.status === 503 ? transport(req, { ...init, headers }) : res; // Outbound
  };
```

</tab>
</tabs>

---

## Three Production Traps That Slip Past Code Review

Even veteran engineers get burned when continuations fall **out of lockstep** with asynchronous I/O:

<accordion title="1. Dropping await Before next() (Premature Unwind)" open="true">

If Ring 1 writes `next()` instead of `await next()`, its function body resumes on the very next microtask—**before** downstream database queries finish! Your outer logger records a bogus `0.2ms` `200 OK`, your database session closes mid-query, and the real response crashes into an already-flushed socket.

</accordion>

<accordion title="2. Calling next() Twice in Retry Rings (Non-Idempotent Mutation)">

Retrying `await next()` inside an inner ring re-runs downstream handlers against the **same** mutated `ctx` object. Unless downstream mutations are strictly **idempotent**—or `compose()` enforces the `i <= cursor` guard shown above—partial headers and duplicate ledger writes corrupt the response.

</accordion>

<accordion title="3. Papering Over Exceptions Before the Outer Telemetry Ring">

When an inner ring catches an error and swallows it instead of rethrowing (or setting a canonical error status on `ctx`), it **papers over** the failure. Outer tracing and circuit-breaker rings observe a clean promise resolution, blinding your alerting pipeline while users see broken payloads.

</accordion>

---

## When the Onion Stops Fitting

An onion excels when every request marches down **one linear corridor** (`Inbound → Core → Outbound`). The moment a library must branch across **multiple named lifecycle milestones**—resolving module graphs, transforming ASTs, and emitting bundles in parallel—a single `next()` corridor becomes a straitjacket.

That is where [Four Canonical Skeletons](./00-README.md) pivot from Skeleton 01 to Skeleton 02: **[Microkernels, Tapable Hooks & Inversion of Control](./02-PLUGIN-MICROKERNELS-HOOKS-AND-INVERSION-OF-CONTROL.md)**.
