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

```mermaid
sequenceDiagram
    participant C as Client
    participant R1 as Ring 1 Trace Timer
    participant R2 as Ring 2 Auth Guard
    participant R3 as Ring 3 Rate Limiter
    participant Core as Ring 4 Core Handler

    C->>R1: HTTP Request
    Note over R1: Record t0 (pre-next)
    R1->>R2: await next()
    Note over R2: Verify JWT claims (pre-next)
    R2->>R3: await next()
    Note over R3: Acquire permit (pre-next)
    R3->>Core: await next()
    Note over Core: Domain logic produces Response
    Core-->>R3: resolve Promise
    Note over R3: Inject rate-limit headers (post-next)
    R3-->>R2: resolve Promise
    Note over R2: Audit security context (post-next)
    R2-->>R1: resolve Promise
    Note over R1: Measure dt = now() - t0 in finally
    R1-->>C: HTTP Response + Server-Timing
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
