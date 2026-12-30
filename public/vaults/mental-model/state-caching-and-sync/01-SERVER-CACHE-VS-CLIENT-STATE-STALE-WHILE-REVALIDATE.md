# Server State Is a Borrowed Snapshot: SWR, Deduping & Optimistic Rollback

> [!IMPORTANT] Mental Model Thesis
> **JSON fetched over HTTP is not your state; it is an already-aging photograph of a remote database you do not own.** Stop copying remote payloads into client-state stores—govern them with an explicit **freshness lease (`staleTime`)**, **in-flight request deduplication**, and **snapshot-backed optimistic rollback**.

---

## 1. Why `useEffect + fetch` Grinds Applications to a Halt

Client UI state (whether a modal is open) is synchronous, owned exclusively by one browser tab, and always up to date. Server state violates every one of those invariants: it lives across an unreliable network, mutates behind your back when teammates click buttons, and goes stale the millisecond bytes leave the socket.

When engineers masquerade remote snapshots as local state inside `useEffect` + `useState` (or dump them into a global Redux slice), three failure modes surface under the hood:
- **Thundering-herd stampedes**: Five components mount on the same screen and fire five identical `GET /user` calls in unison instead of sharing one in-flight promise.
- **Out-of-order race overwrites**: Request A (`?q=re`, slow `600ms`) resolves *after* Request B (`?q=react`, fast `90ms`), silently clobbering fresh UI with an obsolete payload.
- **Metastable cache rot**: Without explicit freshness and garbage-collection leases, cached objects either linger forever out of lockstep with the backend or refetch on every tab switch until the API grinds to a halt.

<tabs>
<tab title="Surface Syntax Illusion (Hand-Rolled useEffect)">

```ts
// Race-prone, zero deduping, spinner flash on every remount
useEffect(() => {
  setLoading(true);
  fetch(`/api/posts/${id}`)
    .then((r) => r.json())
    .then((json) => setPost(json)); // Slow stale response overwrites newer id!
}, [id]);
```

</tab>
<tab title="Underlying Invariant Reality (Declarative Cache Lease)">

```ts
// Shared key coalesces 5 mounts -> 1 request; SWR swaps stale data silently
const { data } = useQuery({
  queryKey: ['post', id],
  queryFn: ({ signal }) => fetchPost(id, signal),
  staleTime: 4_000, // Trust snapshot for 4s (0 network calls)
  gcTime: 300_000,  // Keep inactive snapshot in RAM for 5m instant back-nav
});
```

</tab>
</tabs>

---

## 2. Live Lab: SWR Cache Lifecycle, Deduping & Optimistic Rollback

Trigger **`Mount 5 Components`** to watch five concurrent reads coalesce into a single wire packet, **`Stale Read (SWR)`** to witness `0ms` instant paint paired with silent background revalidation, or **`Optimistic Like (500 Error)`** to watch an instant UI flip roll back cleanly to its saved snapshot.

```html preview title="Interactive SWR Cache Lifecycle & Thundering-Herd Deduplicator"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-panel: #ffffff;
    --bg-subtle: #f1f5f9;
    --fg-main: #0f172a;
    --fg-muted: #64748b;
    --border: rgba(15, 23, 42, 0.12);
    --emerald: #10b981;
    --emerald-soft: rgba(16, 185, 129, 0.13);
    --amber: #f59e0b;
    --amber-soft: rgba(245, 158, 11, 0.14);
    --rose: #f43f5e;
    --rose-soft: rgba(244, 63, 94, 0.14);
    --cyan: #0ea5e9;
    --cyan-soft: rgba(14, 165, 233, 0.13);
    --violet: #8b5cf6;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0c111b;
      --bg-panel: #131b2a;
      --bg-subtle: #1b2538;
      --fg-main: #e2e8f0;
      --fg-muted: #94a3b8;
      --border: rgba(255, 255, 255, 0.11);
      --emerald-soft: rgba(16, 185, 129, 0.17);
      --amber-soft: rgba(245, 158, 11, 0.18);
      --rose-soft: rgba(244, 63, 94, 0.18);
      --cyan-soft: rgba(14, 165, 233, 0.17);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0c111b;
    --bg-panel: #131b2a;
    --bg-subtle: #1b2538;
    --fg-main: #e2e8f0;
    --fg-muted: #94a3b8;
    --border: rgba(255, 255, 255, 0.11);
    --emerald-soft: rgba(16, 185, 129, 0.17);
    --amber-soft: rgba(245, 158, 11, 0.18);
    --rose-soft: rgba(244, 63, 94, 0.18);
    --cyan-soft: rgba(14, 165, 233, 0.17);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 6px;
  }
  .shell {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 11px;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    align-items: center;
    justify-content: space-between;
  }
  .btn-group { display: flex; flex-wrap: wrap; gap: 6px; }
  button {
    font: inherit;
    font-size: 11.5px;
    font-weight: 600;
    padding: 6px 10px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--bg-panel);
    color: var(--fg-main);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  button:hover { border-color: var(--cyan); }
  .btn-primary { background: var(--cyan-soft); border-color: var(--cyan); color: var(--cyan); }
  .btn-amber { background: var(--amber-soft); border-color: var(--amber); color: var(--amber); }
  .btn-danger { background: var(--rose-soft); border-color: var(--rose); color: var(--rose); }
  .btn-ok { background: var(--emerald-soft); border-color: var(--emerald); color: var(--emerald); }

  /* Lease Timeline */
  .lease-box {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 12px;
  }
  .lease-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11.5px;
    margin-bottom: 7px;
    gap: 8px;
    flex-wrap: wrap;
  }
  .mono { font-family: ui-monospace, "JetBrains Mono", monospace; }
  .phase-pill {
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
  }
  .track {
    position: relative;
    height: 24px;
    border-radius: 7px;
    overflow: hidden;
    display: grid;
    grid-template-columns: 33.33% 41.67% 25%;
    border: 1px solid var(--border);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.03em;
  }
  .seg { display: flex; align-items: center; justify-content: center; }
  .seg-fresh { background: var(--emerald-soft); color: var(--emerald); }
  .seg-stale { background: var(--amber-soft); color: var(--amber); border-left: 1px dashed var(--border); border-right: 1px dashed var(--border); }
  .seg-gc { background: var(--rose-soft); color: var(--rose); }
  .needle {
    position: absolute;
    top: -2px;
    bottom: -2px;
    width: 3px;
    background: var(--fg-main);
    box-shadow: 0 0 8px rgba(14, 165, 233, 0.8);
    transition: left 0.1s linear;
  }

  /* Flight Arena */
  .arena {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .arena-svg { width: 100%; height: 220px; display: block; }
  .status-strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  @media (max-width: 660px) { .status-strip { grid-template-columns: 1fr 1fr; } }
  .stat-tile {
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 7px 9px;
  }
  .stat-k { font-size: 10px; font-weight: 700; text-transform: uppercase; color: var(--fg-muted); }
  .stat-v { font-size: 13px; font-weight: 800; margin-top: 2px; }
  .log-bar {
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 7px 10px;
    font-size: 11.5px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
</style>
</head>
<body>
<div class="shell">
  <div class="controls">
    <div class="btn-group">
      <button type="button" class="btn-primary" id="btnHerd">Mount 5 Components Simultaneously</button>
      <button type="button" class="btn-amber" id="btnSwr">Trigger Stale Read (SWR)</button>
      <button type="button" class="btn-danger" id="btnOptFail">Optimistic Like (500 Rollback)</button>
      <button type="button" class="btn-ok" id="btnOptOk">Optimistic Like (200 OK)</button>
    </div>
    <div class="btn-group">
      <button type="button" id="btnUnmount">Toggle 0 Subscribers (GC)</button>
      <button type="button" id="btnCold">Cold Evict</button>
    </div>
  </div>

  <div class="lease-box">
    <div class="lease-head">
      <span><strong>Cache Key:</strong> <code class="mono">['post', 42]</code> &nbsp;|&nbsp; Age: <strong class="mono" id="ageLabel">0.0s</strong> / 12.0s</span>
      <span class="phase-pill mono" id="phaseBadge">COLD (EMPTY)</span>
    </div>
    <div class="track">
      <div class="seg seg-fresh">FRESH (0–4s staleTime)</div>
      <div class="seg seg-stale">STALE-WHILE-REVALIDATE (4–9s)</div>
      <div class="seg seg-gc">INACTIVE GC (9–12s)</div>
      <div class="needle" id="leaseNeedle" style="left:0%"></div>
    </div>
  </div>

  <div class="arena">
    <svg class="arena-svg" id="arenaSvg" viewBox="0 0 700 220" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <!-- Left: 5 Component Subscribers -->
      <g id="compNodes"></g>
      <!-- Wires: Components -> Cache Gate -->
      <g id="leftWires"></g>
      <!-- Wire: Cache Gate -> Origin Server -->
      <line x1="420" y1="110" x2="548" y2="110" stroke="rgba(148,163,184,0.38)" stroke-width="2.2" stroke-dasharray="5 5"/>
      <text x="484" y="97" text-anchor="middle" font-size="10" fill="#94a3b8" font-family="monospace">HTTP Wire (580ms)</text>

      <!-- Center: Query Cache Multiplexer -->
      <rect id="cacheRect" x="250" y="34" width="170" height="152" rx="12" fill="rgba(14,165,233,0.09)" stroke="#0ea5e9" stroke-width="1.8"/>
      <text x="335" y="55" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0ea5e9">Query Cache Gate</text>
      <text id="cacheRevTxt" x="335" y="76" text-anchor="middle" font-size="11" font-family="monospace" fill="currentColor">data: null (COLD)</text>
      <text id="cacheLikesTxt" x="335" y="96" text-anchor="middle" font-size="13" font-weight="800" font-family="monospace" fill="#10b981">likes: --</text>
      <rect x="264" y="110" width="142" height="30" rx="6" fill="rgba(139,92,246,0.12)" stroke="#8b5cf6" stroke-width="1"/>
      <text id="inFlightTxt" x="335" y="129" text-anchor="middle" font-size="10" font-weight="700" font-family="monospace" fill="#8b5cf6">inFlight: idle</text>
      <rect x="264" y="147" width="142" height="30" rx="6" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="1"/>
      <text id="undoTxt" x="335" y="166" text-anchor="middle" font-size="10" font-weight="700" font-family="monospace" fill="#f59e0b">rollbackSlot: empty</text>

      <!-- Right: Origin DB Server -->
      <rect id="srvRect" x="550" y="56" width="136" height="108" rx="12" fill="rgba(16,185,129,0.08)" stroke="#10b981" stroke-width="1.6"/>
      <text x="618" y="80" text-anchor="middle" font-size="11.5" font-weight="700" fill="#10b981">Origin Server</text>
      <text id="srvTruthTxt" x="618" y="104" text-anchor="middle" font-size="11" font-family="monospace" fill="currentColor">DB rev: v1</text>
      <text id="srvLikesTxt" x="618" y="124" text-anchor="middle" font-size="12" font-weight="700" font-family="monospace" fill="currentColor">likes: 128</text>
      <text id="srvCodeTxt" x="618" y="147" text-anchor="middle" font-size="10.5" font-weight="700" font-family="monospace" fill="#10b981">IDLE (200 READY)</text>

      <!-- Dynamic Animated Packets Layer -->
      <g id="packetsLayer" filter="url(#glow)"></g>
    </svg>

    <div class="status-strip">
      <div class="stat-tile"><div class="stat-k">Component Reads</div><div class="stat-v mono" id="stReads">0</div></div>
      <div class="stat-tile"><div class="stat-k">Network Wire Calls</div><div class="stat-v mono" id="stNet" style="color:var(--cyan)">0</div></div>
      <div class="stat-tile"><div class="stat-k">Deduped Stampedes</div><div class="stat-v mono" id="stSaved" style="color:var(--emerald)">0 saved</div></div>
      <div class="stat-tile"><div class="stat-k">Active Observers</div><div class="stat-v mono" id="stSubs">5 mounted</div></div>
    </div>

    <div class="log-bar">
      <span id="eventLog">Ready — Click "Mount 5 Components Simultaneously" to see in-flight request deduplication.</span>
      <span class="mono" style="font-size:11px;color:var(--fg-muted)" id="latencyTag">UI Paint: --</span>
    </div>
  </div>
</div>

<script>
(function() {
  var COMPS = ['<NavAvatar/>', '<PostHero/>', '<LikeBtn/>', '<SideCard/>', '<FooterMeta/>'];
  var COMP_Y = [26, 68, 110, 152, 194];

  var state = {
    hasData: false,
    age: 0,
    subscribers: 5,
    cacheRev: 0,
    cacheLikes: 128,
    liked: false,
    dbRev: 1,
    dbLikes: 128,
    inFlight: false,
    rollbackSlot: null,
    totalReads: 0,
    netCalls: 0,
    dedupSaved: 0,
    srvStatus: 'IDLE (200 READY)',
    srvColor: '#10b981'
  };

  var packets = [];
  var compGroup = document.getElementById('compNodes');
  var wireGroup = document.getElementById('leftWires');
  var pktGroup = document.getElementById('packetsLayer');

  // Build static component boxes & wires
  COMPS.forEach(function(name, i) {
    var y = COMP_Y[i];
    var wire = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    wire.setAttribute('d', 'M126,' + y + ' C185,' + y + ' 195,110 250,110');
    wire.setAttribute('fill', 'none');
    wire.setAttribute('stroke', 'rgba(148,163,184,0.3)');
    wire.setAttribute('stroke-width', '1.5');
    wireGroup.appendChild(wire);

    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML =
      '<rect id="cbox' + i + '" x="10" y="' + (y - 14) + '" width="116" height="28" rx="6" fill="rgba(14,165,233,0.08)" stroke="rgba(148,163,184,0.4)" stroke-width="1.2"/>' +
      '<text x="68" y="' + (y + 4) + '" text-anchor="middle" font-size="10.5" font-family="monospace" font-weight="600" fill="currentColor">' + name + '</text>';
    compGroup.appendChild(g);
  });

  function spawnPacket(x1, y1, x2, y2, color, duration, onArrive) {
    packets.push({
      x1: x1, y1: y1, x2: x2, y2: y2,
      color: color,
      start: performance.now(),
      duration: duration,
      onArrive: onArrive
    });
  }

  function setLog(msg, paintText) {
    document.getElementById('eventLog').textContent = msg;
    if (paintText) document.getElementById('latencyTag').textContent = paintText;
  }

  function getPhase() {
    if (!state.hasData) return 'COLD';
    if (state.age < 4.0) return 'FRESH';
    if (state.subscribers === 0 && state.age >= 9.0) return 'GC_SWEEP';
    return 'STALE';
  }

  function fanOutToComponents(color) {
    for (var i = 0; i < 5; i++) {
      spawnPacket(250, 110, 126, COMP_Y[i], color, 240);
    }
  }

  function triggerWireRevalidate(reason) {
    if (state.inFlight) return;
    state.inFlight = true;
    state.netCalls += 1;
    state.srvStatus = 'FETCHING GET...';
    state.srvColor = '#0ea5e9';
    renderUI();

    spawnPacket(420, 110, 550, 110, '#0ea5e9', 300, function() {
      state.srvStatus = '200 OK (rev v' + state.dbRev + ')';
      state.srvColor = '#10b981';
      renderUI();
      spawnPacket(550, 110, 420, 110, '#10b981', 300, function() {
        state.inFlight = false;
        state.hasData = true;
        state.age = 0;
        state.cacheRev = state.dbRev;
        state.cacheLikes = state.dbLikes;
        fanOutToComponents('#10b981');
        setLog(reason + ' -> Single wire response hydrated all 5 subscribers & reset Fresh lease!', 'UI Paint: 0ms + 600ms bg');
        renderUI();
      });
    });
  }

  document.getElementById('btnHerd').onclick = function() {
    state.subscribers = 5;
    state.totalReads += 5;
    var phase = getPhase();

    for (var i = 0; i < 5; i++) {
      (function(idx) {
        spawnPacket(126, COMP_Y[idx], 250, 110, '#0ea5e9', 240, function() {
          if (idx === 0) {
            if (phase === 'FRESH') {
              state.dedupSaved += 5;
              fanOutToComponents('#10b981');
              setLog('FRESH CACHE HIT (age < 4s): Served all 5 components in 0ms with ZERO network traffic!', 'UI Paint: 0ms (0 HTTP)');
            } else {
              state.dedupSaved += state.inFlight ? 5 : 4;
              if (phase === 'STALE') {
                fanOutToComponents('#f59e0b');
                setLog('SWR + DEDUPING: Painted stale v' + state.cacheRev + ' in 0ms & coalesced 5 mounts into 1 background GET!', 'UI Paint: 0ms (5->1 HTTP)');
              } else {
                setLog('THUNDERING HERD DEDUPED: 5 concurrent cold mounts merged into 1 shared in-flight Promise!', 'Wire: 5->1 Coalesced');
              }
              triggerWireRevalidate('Deduped GET /posts/42');
            }
            renderUI();
          }
        });
      })(i);
    }
    renderUI();
  };

  document.getElementById('btnSwr').onclick = function() {
    if (state.inFlight) return;
    state.subscribers = 5;
    if (!state.hasData) {
      state.hasData = true;
      state.cacheRev = state.dbRev;
    }
    state.dbRev += 1;
    state.age = 5.2; // Jump into STALE window
    state.totalReads += 1;
    fanOutToComponents('#f59e0b');
    setLog('STALE-WHILE-REVALIDATE: Returned cached v' + state.cacheRev + ' instantly (0ms), fetching fresh v' + state.dbRev + ' silently...', 'UI Paint: 0ms instant');
    triggerWireRevalidate('SWR Background Sync');
    renderUI();
  };

  function runOptimistic(shouldFail) {
    if (state.inFlight) return;
    state.subscribers = 5;
    state.hasData = true;
    if (state.cacheRev === 0) state.cacheRev = state.dbRev;

    // 1. Save rollback snapshot & apply optimistic update in 0ms
    state.rollbackSlot = { likes: state.cacheLikes, liked: state.liked };
    state.cacheLikes += 1;
    state.liked = true;
    state.inFlight = true;
    state.netCalls += 1;
    fanOutToComponents('#f59e0b');
    setLog('0ms OPTIMISTIC FLIP: UI jumped to ' + state.cacheLikes + ' likes immediately; saved rollback snapshot ' + state.rollbackSlot.likes + '.', 'Optimistic: 0ms');
    renderUI();

    spawnPacket(420, 110, 550, 110, '#f59e0b', 330, function() {
      if (shouldFail) {
        state.srvStatus = '500 SERVER ERROR!';
        state.srvColor = '#f43f5e';
        renderUI();
        spawnPacket(550, 110, 420, 110, '#f43f5e', 330, function() {
          state.inFlight = false;
          state.cacheLikes = state.rollbackSlot.likes;
          state.liked = state.rollbackSlot.liked;
          state.rollbackSlot = null;
          fanOutToComponents('#f43f5e');
          setLog('500 ROLLBACK COMPLETE: Restored exact snapshot (likes=' + state.cacheLikes + ') & invalidated query cleanly!', 'Rolled back cleanly');
          renderUI();
        });
      } else {
        state.dbLikes = state.cacheLikes;
        state.dbRev += 1;
        state.srvStatus = '200 MUTATION OK';
        state.srvColor = '#10b981';
        renderUI();
        spawnPacket(550, 110, 420, 110, '#10b981', 310, function() {
          state.inFlight = false;
          state.cacheRev = state.dbRev;
          state.age = 0;
          state.rollbackSlot = null;
          fanOutToComponents('#10b981');
          setLog('200 COMMITTED: Optimistic state confirmed by server (v' + state.dbRev + ', likes=' + state.dbLikes + '), snapshot cleared!', 'Confirmed: 0ms perceived');
          renderUI();
        });
      }
    });
  }

  document.getElementById('btnOptFail').onclick = function() { runOptimistic(true); };
  document.getElementById('btnOptOk').onclick = function() { runOptimistic(false); };

  document.getElementById('btnUnmount').onclick = function() {
    state.subscribers = state.subscribers > 0 ? 0 : 5;
    if (state.subscribers === 0 && state.hasData && state.age < 9.0) {
      state.age = 9.1;
      setLog('0 active subscribers: Query entered inactive gcTime countdown (9s -> 12s)...', 'Inactive GC timer');
    } else if (state.subscribers === 5) {
      setLog('5 subscribers remounted before gcTime expired -> Instant memory rescue!', 'Rescued from RAM');
    }
    renderUI();
  };

  document.getElementById('btnCold').onclick = function() {
    if (state.inFlight) return;
    state.hasData = false;
    state.age = 0;
    state.cacheRev = 0;
    state.rollbackSlot = null;
    state.srvStatus = 'IDLE (200 READY)';
    state.srvColor = '#10b981';
    setLog('Cache evicted to COLD state — next mount will require a network fetch.', 'UI Paint: --');
    renderUI();
  };

  function renderUI() {
    var phase = getPhase();
    var pct = state.hasData ? Math.min(100, (state.age / 12.0) * 100) : 0;
    document.getElementById('leaseNeedle').style.left = pct.toFixed(1) + '%';
    document.getElementById('ageLabel').textContent = state.age.toFixed(1) + 's';

    var badge = document.getElementById('phaseBadge');
    if (phase === 'COLD') {
      badge.textContent = 'COLD (CACHE EMPTY)';
      badge.style.background = 'rgba(148,163,184,0.18)';
      badge.style.color = 'var(--fg-muted)';
    } else if (phase === 'FRESH') {
      badge.textContent = 'FRESH LEASE (0 HTTP)';
      badge.style.background = 'var(--emerald-soft)';
      badge.style.color = 'var(--emerald)';
    } else if (phase === 'STALE') {
      badge.textContent = 'STALE (INSTANT + BG REVALIDATE)';
      badge.style.background = 'var(--amber-soft)';
      badge.style.color = 'var(--amber)';
    } else {
      badge.textContent = 'INACTIVE GC COUNTDOWN';
      badge.style.background = 'var(--rose-soft)';
      badge.style.color = 'var(--rose)';
    }

    document.getElementById('cacheRevTxt').textContent = state.hasData
      ? 'data: rev v' + state.cacheRev + ' (' + phase + ')'
      : 'data: null (COLD)';
    document.getElementById('cacheLikesTxt').textContent = state.hasData
      ? 'likes: ' + state.cacheLikes + (state.rollbackSlot ? ' (opt*)' : '')
      : 'likes: --';
    document.getElementById('inFlightTxt').textContent = state.inFlight
      ? 'inFlight: 1 Promise (dedup)'
      : 'inFlight: idle';
    document.getElementById('undoTxt').textContent = state.rollbackSlot
      ? 'rollback: {likes:' + state.rollbackSlot.likes + '}'
      : 'rollbackSlot: empty';

    document.getElementById('srvTruthTxt').textContent = 'DB rev: v' + state.dbRev;
    document.getElementById('srvLikesTxt').textContent = 'likes: ' + state.dbLikes;
    var srvCode = document.getElementById('srvCodeTxt');
    srvCode.textContent = state.srvStatus;
    srvCode.setAttribute('fill', state.srvColor);
    document.getElementById('srvRect').setAttribute('stroke', state.srvColor);

    document.getElementById('stReads').textContent = String(state.totalReads);
    document.getElementById('stNet').textContent = String(state.netCalls);
    document.getElementById('stSaved').textContent = state.dedupSaved + ' saved';
    document.getElementById('stSubs').textContent = state.subscribers + ' mounted';

    for (var i = 0; i < 5; i++) {
      var box = document.getElementById('cbox' + i);
      if (box) box.setAttribute('opacity', state.subscribers === 0 ? '0.35' : '1');
    }
  }

  var lastTick = performance.now();
  function frame(now) {
    var dt = (now - lastTick) / 1000;
    lastTick = now;

    if (state.hasData && !state.inFlight) {
      var maxAge = state.subscribers === 0 ? 12.0 : 8.8;
      if (state.age < maxAge) {
        state.age = Math.min(maxAge, state.age + dt * 0.75);
        if (state.subscribers === 0 && state.age >= 12.0) {
          state.hasData = false;
          state.age = 0;
          setLog('gcTime EXPIRED (12.0s with 0 subscribers): Cache entry garbage-collected from RAM.', 'GC Evicted');
        }
        renderUI();
      }
    }

    // Animate packets
    pktGroup.innerHTML = '';
    var keep = [];
    for (var i = 0; i < packets.length; i++) {
      var p = packets[i];
      var t = Math.min(1, (now - p.start) / p.duration);
      var ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      var cx = p.x1 + (p.x2 - p.x1) * ease;
      var cy = p.y1 + (p.y2 - p.y1) * ease;
      var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', cx.toFixed(1));
      c.setAttribute('cy', cy.toFixed(1));
      c.setAttribute('r', '5.5');
      c.setAttribute('fill', p.color);
      pktGroup.appendChild(c);
      if (t < 1) {
        keep.push(p);
      } else if (p.onArrive) {
        p.onArrive();
      }
    }
    packets = keep;
    requestAnimationFrame(frame);
  }

  renderUI();
  requestAnimationFrame(frame);
})();
</script>
</body>
</html>
```

---

## 3. Protocol Sequence: Stale-While-Revalidate (RFC 5861 in RAM)

Notice how SWR decouples **perceived latency** (`0ms` synchronous read from RAM) from **consistency convergence** (asynchronous background revalidation):

```html preview title="Protocol Sequence: Stale-While-Revalidate"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Protocol Sequence: Stale-While-Revalidate</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Mental Model</p>
    <h1>Protocol Sequence: Stale-While-Revalidate</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 468" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-server-cache-vs-client-state-stal-0-title 01-server-cache-vs-client-state-stal-0-desc">
        <title id="01-server-cache-vs-client-state-stal-0-title">Protocol Sequence: Stale-While-Revalidate</title>
        <desc id="01-server-cache-vs-client-state-stal-0-desc">Sequence diagram for 3. Protocol Sequence: Stale-While-Revalidate (RFC 5861 in illustrating relationships across Mounted Components (x5), Query Cache Key [post, 42], Origin Server. Key terms: Structural sharing.</desc>
        <defs>
          <pattern id="01-server-cache-vs-client-state-stal-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-server-cache-vs-client-state-stal-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-server-cache-vs-client-state-stal-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-server-cache-vs-client-state-stal-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-server-cache-vs-client-state-stal-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-server-cache-vs-client-state-stal-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="260" y1="108" x2="260" y2="392" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="466" y1="108" x2="466" y2="392" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="662" y1="108" x2="662" y2="392" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Mounted Components to Query Cache Key [post, 42]">
          <line class="dd-line-link" x1="260" y1="152" x2="466" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-server-cache-vs-client-state-stal-0-arrow-link)"/>
          <rect class="dd-mask" x="301" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="363" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUBSCRIBE &amp; READ [&#x27;…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Query Cache Key [post, 42] to Mounted Components">
          <line class="dd-line-muted" x1="466" y1="200" x2="260" y2="200" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-server-cache-vs-client-state-stal-0-arrow)"/>
          <rect class="dd-mask" x="305" y="181" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="363" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">0MS INSTANT RETURN…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Query Cache Key [post, 42] to Origin Server">
          <line class="dd-line-muted" x1="466" y1="248" x2="662" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-server-cache-vs-client-state-stal-0-arrow)"/>
          <rect class="dd-mask" x="502" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="564" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET /API/POSTS/42 (…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Origin Server to Query Cache Key [post, 42]">
          <line class="dd-line-muted" x1="662" y1="296" x2="466" y2="296" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-server-cache-vs-client-state-stal-0-arrow)"/>
          <rect class="dd-mask" x="502" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="564" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK (FRESH PAYLO…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Query Cache Key [post, 42] to Mounted Components">
          <line class="dd-line-accent" x1="466" y1="344" x2="260" y2="344" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-server-cache-vs-client-state-stal-0-arrow-accent)"/>
          <rect class="dd-mask" x="305" y="325" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="363" y="334" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUSH REACTIVE DIFF…</text>
        </g>
        <rect class="dd-mask" x="180" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="180" y="32" width="160" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="188" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="206" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="260" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mounted Components</text>
        <text class="dd-txt-muted" x="260" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">x5</text>
        <rect class="dd-mask" x="396" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="396" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="404" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="422" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
        <text class="dd-txt-ink" x="466" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Cache Key</text>
        <text class="dd-txt-ink" x="466" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">[post, 42]</text>
        <rect class="dd-mask" x="592" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="592" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="600" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="614" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="662" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin Server</text>
        <line class="dd-rule" x1="40" y1="416" x2="920" y2="416" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="432" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="448" x2="68" y2="448" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-server-cache-vs-client-state-stal-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="448" x2="212" y2="448" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-server-cache-vs-client-state-stal-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="448" x2="352" y2="448" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-server-cache-vs-client-state-stal-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

---

## 4. The Two Orthogonal Clocks: `staleTime` vs. `gcTime`

Engineers routinely conflate **freshness** with **memory retention**. Peel back the configuration names and they govern completely independent lifecycles:

| Dimension | `staleTime` (Freshness Lease) | `gcTime` (Memory Garbage Collection) |
| :--- | :--- | :--- |
| **Core Question** | *"Can I trust this snapshot without asking the network?"* | *"How long should an unused snapshot stay in RAM after unmount?"* |
| **When Timer Ticks** | Starts ticking **immediately** when data is written to cache | Starts ticking **only when subscriber count drops to `0`** |
| **What Happens at `0`** | Entry becomes **Stale** (still served instantly, triggers background refetch) | Entry is **Deleted from RAM** (next mount suffers a cold loading spinner) |
| **Mental Model Analogy** | Milk expiration date—you still have the carton, you just double-check it | Throwing an empty carton into the recycling bin after everyone leaves |

---

## 5. The 4-Step Optimistic Rollback Protocol

Never leave an optimistic mutation without an escape hatch. Every sub-millisecond optimistic UI update must execute four deterministic phases:

<steps>
<step title="Cancel In-Flight Queries First">

Call `cancelQueries({ queryKey })` before touching the cache so an already-running background `GET` cannot arrive `20ms` later and clobber your optimistic edit.

</step>
<step title="Snapshot Canonical Cache into an Undo Slot">

Read `previous = getQueryData(queryKey)` and return `{ previous }` as mutation context—your immutable liferaft if the network rejects the write.

</step>
<step title="Project the Optimistic Delta Immediately">

Apply the expected change synchronously via `setQueryData` so the user experiences physical `0ms` feedback while the HTTP request is still in flight.

</step>
<step title="Roll Back on Error, Always Revalidate on Settled">

In `onError`, restore `setQueryData(queryKey, context.previous)`. In `onSettled`, trigger `invalidateQueries(queryKey)` so client memory converges with the server's canonical ledger.

</step>
</steps>

> [!TIP] Cross-Chapter Connection
> Once you stop copying server snapshots into client stores, [Normalized Truth & Derived Projections](./00-README.md) keeps your client selectors drift-free—while on the backend itself, [Immutable Append Logs & MVCC Time-Travel](./02-IMMUTABLE-APPEND-LOGS-AND-MVCC-TIME-TRAVEL.md) explains how the origin database serves consistent snapshots without locking concurrent writers.
