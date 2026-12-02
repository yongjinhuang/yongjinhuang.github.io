# Where and When Compute Runs: CSR, SSR, Streaming RSC & Islands

> [!IMPORTANT] Mental Model Thesis
> CSR, SSG, SSR, Islands, and React Server Components are not rival ideologies—they are coordinates on a two-axis physics continuum: **When** a component computes and **Where** its state boundary lives. Hydration is simply the serialization tax you pay to resurrect server-painted HTML inside a client JavaScript heap.

---

## Decomposing the Equation Across Network Space-Time

Once you peel back framework marketing, distributed rendering boils down to factoring $\text{UI} = f(\text{State})$ into two composed functions across a network wire:

$$\text{UI} = f_{\text{client}}\!\left(f_{\text{server}}(\text{Database}, \text{Request})\right)$$

Every rendering architecture merely slides the partition line between $f_{\text{server}}$ and $f_{\text{client}}$. Push everything to $f_{\text{client}}$ (Pure CSR) and users stare at a blank spinner while client waterfalls round-trip to your API; replay everything in both places (Classic SSR) and the browser main thread grinds to a halt re-executing code whose HTML is already on screen.

```html preview title="Interactive Space-Time Rendering Continuum & Hydration Heatmap"
<style>
  :root {
    --card: rgba(248, 250, 252, 0.95);
    --well: rgba(241, 245, 249, 0.92);
    --ink: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, rgba(148, 163, 184, 0.35));
    --accent: var(--docs-accent, #0ea5e9);
    --cyan: #06b6d4;
    --slate-zone: rgba(100, 116, 139, 0.16);
    --amber: #f59e0b;
    --rose: #f43f5e;
    --emerald: #10b981;
    --violet: #8b5cf6;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --card: rgba(15, 23, 42, 0.82);
      --well: rgba(2, 6, 23, 0.66);
      --slate-zone: rgba(51, 65, 85, 0.42);
    }
  }
  :root[data-theme="dark"], .dark {
    --card: rgba(15, 23, 42, 0.82);
    --well: rgba(2, 6, 23, 0.66);
    --slate-zone: rgba(51, 65, 85, 0.42);
  }

  .continuum {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    color: var(--ink);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .mode-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    justify-content: space-between;
    padding: 9px 11px;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--card);
  }
  .tabs-group {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .m-btn {
    cursor: pointer;
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--well);
    color: var(--muted);
    font-size: 11.5px;
    font-weight: 650;
    transition: all 0.15s ease;
  }
  .m-btn:hover {
    color: var(--head);
    border-color: var(--accent);
  }
  .m-btn.active {
    background: rgba(6, 182, 212, 0.16);
    border-color: var(--cyan);
    color: var(--head);
  }
  .replay-btn {
    cursor: pointer;
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid rgba(16, 185, 129, 0.45);
    background: rgba(16, 185, 129, 0.13);
    color: var(--emerald);
    font-size: 11.5px;
    font-weight: 700;
  }

  /* Network Pipe */
  .pipe-box {
    border-radius: 11px;
    border: 1px solid var(--border);
    background: var(--card);
    padding: 10px 12px;
    position: relative;
    overflow: hidden;
  }
  .stations {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
    position: relative;
    z-index: 2;
  }
  .station {
    text-align: center;
    padding: 5px 4px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--well);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    font-weight: 650;
    color: var(--head);
  }
  .station small {
    display: block;
    font-size: 9.5px;
    color: var(--muted);
    font-weight: 500;
  }
  .track {
    margin-top: 8px;
    height: 22px;
    border-radius: 999px;
    background: var(--well);
    border: 1px solid var(--border);
    position: relative;
    overflow: hidden;
  }
  @keyframes flyPacket {
    0% { left: -18%; opacity: 0.95; }
    88% { left: 84%; opacity: 0.95; }
    100% { left: 96%; opacity: 0; }
  }
  .pkt {
    position: absolute;
    top: 2px;
    padding: 1px 8px;
    border-radius: 999px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    color: #fff;
    white-space: nowrap;
    animation: flyPacket 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  /* Main Split: Mock Page + Telemetry */
  .main-grid {
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 10px;
  }
  @media (max-width: 640px) {
    .main-grid {
      grid-template-columns: 1fr;
    }
  }
  .viewport-card, .telemetry-card {
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--card);
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .vp-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11.5px;
    font-weight: 750;
    color: var(--head);
  }
  .legend-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 10px;
    color: var(--muted);
  }
  .lg-dot {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 2px;
    margin-right: 3px;
    vertical-align: middle;
  }

  .mock-page {
    background: var(--well);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .zone {
    border-radius: 7px;
    padding: 7px 9px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    border: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    transition: all 0.25s ease;
  }
  @keyframes skelPulse {
    0%, 100% { opacity: 0.45; }
    50% { opacity: 0.85; }
  }
  .zone.skeleton {
    background: rgba(148, 163, 184, 0.14);
    border-style: dashed;
    color: var(--muted);
    animation: skelPulse 1s ease-in-out infinite;
  }
  .zone.static-slate {
    background: var(--slate-zone);
    border-color: rgba(100, 116, 139, 0.45);
    color: var(--head);
  }
  .zone.uncanny {
    background: rgba(245, 158, 11, 0.16);
    border-color: var(--amber);
    color: var(--head);
  }
  .zone.hydrated-cyan {
    background: rgba(6, 182, 212, 0.16);
    border-color: var(--cyan);
    color: var(--head);
    box-shadow: 0 0 10px rgba(6, 182, 212, 0.22);
  }
  .cart-test-btn {
    cursor: pointer;
    padding: 2px 7px;
    border-radius: 5px;
    border: 1px solid currentColor;
    background: transparent;
    color: inherit;
    font-family: inherit;
    font-size: 10px;
    font-weight: 700;
  }

  .bar-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 2px;
  }
  .bar-item {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
  }
  .bar-top {
    display: flex;
    justify-content: space-between;
    color: var(--muted);
  }
  .bar-top strong {
    color: var(--head);
  }
  .bar-rail {
    height: 8px;
    border-radius: 999px;
    background: var(--well);
    border: 1px solid var(--border);
    overflow: hidden;
  }
  .bar-fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.45s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .insight-note {
    margin-top: auto;
    padding: 7px 9px;
    border-radius: 8px;
    background: var(--well);
    border: 1px solid var(--border);
    font-size: 11px;
    line-height: 1.42;
    color: var(--muted);
  }
</style>

<div class="continuum">
  <div class="mode-bar">
    <div class="tabs-group">
      <button type="button" class="m-btn" data-mode="csr">Pure CSR</button>
      <button type="button" class="m-btn" data-mode="ssr">Classic SSR + Full Hydration</button>
      <button type="button" class="m-btn" data-mode="islands">Astro Islands</button>
      <button type="button" class="m-btn active" data-mode="rsc">Streaming RSC + Suspense</button>
    </div>
    <button type="button" class="replay-btn" id="btn-replay">Replay Stream</button>
  </div>

  <div class="pipe-box">
    <div class="stations">
      <div class="station">1. DB / Build<small id="st-1">SQL + CMS</small></div>
      <div class="station">2. Server<small id="st-2">RSC Tree</small></div>
      <div class="station">3. Edge CDN<small id="st-3">Chunked HTTP</small></div>
      <div class="station">4. Browser<small id="st-4">Selective Hydrate</small></div>
    </div>
    <div class="track" id="pkt-track"></div>
  </div>

  <div class="main-grid">
    <div class="viewport-card">
      <div class="vp-title">
        <span>Live Hydration Heatmap</span>
        <span class="legend-row">
          <span><i class="lg-dot" style="background:#64748b"></i>0KB Server HTML</span>
          <span><i class="lg-dot" style="background:#f59e0b"></i>Uncanny Dead-Click</span>
          <span><i class="lg-dot" style="background:#06b6d4"></i>Hydrated Island</span>
        </span>
      </div>

      <div class="mock-page">
        <div class="zone" id="z-nav">
          <span>&lt;TopNav&gt; + Markdown Docs</span>
          <span id="z-nav-tag">...</span>
        </div>
        <div class="zone" id="z-hero">
          <span>&lt;ProductHero&gt; (Heavy Formatter)</span>
          <span id="z-hero-tag">...</span>
        </div>
        <div class="zone" id="z-cart">
          <span>&lt;AddToCartIsland&gt;</span>
          <button type="button" class="cart-test-btn" id="btn-cart-test">Click Test (0)</button>
        </div>
        <div class="zone" id="z-recs">
          <span>&lt;SlowRecommendations&gt; (DB 900ms)</span>
          <span id="z-recs-tag">...</span>
        </div>
      </div>
    </div>

    <div class="telemetry-card">
      <div class="vp-title"><span>Bundle &amp; Latency Physics</span></div>
      <div class="bar-group">
        <div class="bar-item">
          <div class="bar-top"><span>Client JS Bundle</span><strong id="v-js">24 KB</strong></div>
          <div class="bar-rail"><div class="bar-fill" id="b-js" style="width:10%;background:var(--cyan)"></div></div>
        </div>
        <div class="bar-item">
          <div class="bar-top"><span>First Contentful Paint (FCP)</span><strong id="v-fcp">180 ms</strong></div>
          <div class="bar-rail"><div class="bar-fill" id="b-fcp" style="width:16%;background:var(--emerald)"></div></div>
        </div>
        <div class="bar-item">
          <div class="bar-top"><span>Time to Interactive (TTI)</span><strong id="v-tti">320 ms</strong></div>
          <div class="bar-rail"><div class="bar-fill" id="b-tti" style="width:26%;background:var(--violet)"></div></div>
        </div>
      </div>
      <div class="insight-note" id="mode-insight"></div>
    </div>
  </div>
</div>

<script>
  (function () {
    var currentMode = 'rsc';
    var timers = [];
    var cartClicks = 0;
    var deadClicks = 0;
    var cartInteractive = false;

    var MODES = {
      csr: {
        st: ['Idle until JS loads', 'Static empty <div>', '285 KB bundle.js', 'Client fetch waterfall'],
        js: '285 KB', jsPct: '96%',
        fcp: '1,350 ms', fcpPct: '88%',
        tti: '1,420 ms', ttiPct: '92%',
        insight: 'Pure CSR ships an empty <div id="root">, downloads 285 KB of JS, then starts a sequential API waterfall. Zero HTML until the entire bundle parses.'
      },
      ssr: {
        st: ['Blocking 900ms SQL', 'Render full HTML + JSON', 'HTML + 260 KB JS', 'Full-tree re-execution'],
        js: '260 KB', jsPct: '86%',
        fcp: '980 ms', fcpPct: '62%',
        tti: '1,680 ms (700ms Gap!)', ttiPct: '98%',
        insight: 'Classic SSR blocks on the slowest query, paints HTML, then freezes in the amber Uncanny Valley (try clicking the button!) while hydrating every static node.'
      },
      islands: {
        st: ['Edge/Build HTML', 'Zero-JS Astro Shell', 'HTML + 14 KB Island', 'Idle/Visible Hydrate'],
        js: '14 KB', jsPct: '7%',
        fcp: '140 ms', fcpPct: '12%',
        tti: '260 ms', ttiPct: '20%',
        insight: 'Astro Islands strip 95% of JavaScript: static regions stay pure HTML forever (calm slate) while <AddToCartIsland> hydrates independently in 14 KB.'
      },
      rsc: {
        st: ['Parallel fast + slow SQL', 'Stream Shell + Suspense', 'Chunked Flight Stream', 'Selective Hydrate + Swap'],
        js: '24 KB', jsPct: '11%',
        fcp: '170 ms', fcpPct: '15%',
        tti: '310 ms', ttiPct: '24%',
        insight: 'Streaming RSC flushes the shell immediately, hydrates <AddToCartIsland> early, and streams <SlowRecommendations> over the same HTTP pipe with 0 KB catalog JS.'
      }
    };

    function clearAll() {
      while (timers.length) clearTimeout(timers.pop());
      document.getElementById('pkt-track').innerHTML = '';
    }

    function spawnPacket(label, color, delayMs) {
      timers.push(setTimeout(function () {
        var el = document.createElement('span');
        el.className = 'pkt';
        el.style.background = color;
        el.textContent = label;
        document.getElementById('pkt-track').appendChild(el);
      }, delayMs));
    }

    function setZone(id, stateCls, tagText) {
      var z = document.getElementById(id);
      z.className = 'zone ' + stateCls;
      var t = document.getElementById(id + '-tag');
      if (t && tagText !== undefined) t.textContent = tagText;
    }

    function syncCartBtnLabel() {
      var btn = document.getElementById('btn-cart-test');
      if (cartInteractive) {
        btn.textContent = 'Interactive! (' + cartClicks + ')';
      } else {
        btn.textContent = deadClicks > 0 ? 'Dead Clicks (' + deadClicks + ')!' : 'Locked (Un-hydrated)';
      }
    }

    function playMode(mode) {
      currentMode = mode;
      clearAll();
      cartClicks = 0;
      deadClicks = 0;
      cartInteractive = false;

      var cfg = MODES[mode];
      document.getElementById('st-1').textContent = cfg.st[0];
      document.getElementById('st-2').textContent = cfg.st[1];
      document.getElementById('st-3').textContent = cfg.st[2];
      document.getElementById('st-4').textContent = cfg.st[3];

      document.getElementById('v-js').textContent = cfg.js;
      document.getElementById('b-js').style.width = cfg.jsPct;
      document.getElementById('v-fcp').textContent = cfg.fcp;
      document.getElementById('b-fcp').style.width = cfg.fcpPct;
      document.getElementById('v-tti').textContent = cfg.tti;
      document.getElementById('b-tti').style.width = cfg.ttiPct;
      document.getElementById('mode-insight').textContent = cfg.insight;

      setZone('z-nav', 'skeleton', 'loading...');
      setZone('z-hero', 'skeleton', 'loading...');
      setZone('z-cart', 'skeleton');
      setZone('z-recs', 'skeleton', 'loading...');
      syncCartBtnLabel();

      if (mode === 'csr') {
        spawnPacket('empty index.html (2KB)', '#64748b', 40);
        spawnPacket('bundle.js (285KB)', '#f59e0b', 260);
        spawnPacket('GET /api/product + /recs', '#8b5cf6', 780);
        timers.push(setTimeout(function () {
          setZone('z-nav', 'hydrated-cyan', 'Hydrated (JS)');
          setZone('z-hero', 'hydrated-cyan', 'Hydrated (JS)');
          setZone('z-cart', 'hydrated-cyan');
          cartInteractive = true;
          syncCartBtnLabel();
        }, 1050));
        timers.push(setTimeout(function () {
          setZone('z-recs', 'hydrated-cyan', 'Client Waterfall Done');
        }, 1450));
      } else if (mode === 'ssr') {
        // Blocked by slow DB first, then uncanny valley, then full hydration
        spawnPacket('Wait 900ms SQL...', '#f43f5e', 60);
        spawnPacket('Full HTML + __DATA__', '#f59e0b', 520);
        timers.push(setTimeout(function () {
          setZone('z-nav', 'uncanny', 'Painted · Not Hydrated');
          setZone('z-hero', 'uncanny', 'Painted · Not Hydrated');
          setZone('z-cart', 'uncanny');
          setZone('z-recs', 'uncanny', 'Painted · Not Hydrated');
          syncCartBtnLabel();
        }, 680));
        spawnPacket('app-bundle.js (260KB)', '#06b6d4', 920);
        timers.push(setTimeout(function () {
          setZone('z-nav', 'hydrated-cyan', 'Hydrated (Tax Paid)');
          setZone('z-hero', 'hydrated-cyan', 'Hydrated (Tax Paid)');
          setZone('z-cart', 'hydrated-cyan');
          setZone('z-recs', 'hydrated-cyan', 'Hydrated (Tax Paid)');
          cartInteractive = true;
          syncCartBtnLabel();
        }, 1580));
      } else if (mode === 'islands') {
        spawnPacket('Static HTML Shell', '#10b981', 40);
        spawnPacket('cart.island.js (14KB)', '#06b6d4', 220);
        timers.push(setTimeout(function () {
          setZone('z-nav', 'static-slate', '0 KB Static HTML');
          setZone('z-hero', 'static-slate', '0 KB Static HTML');
          setZone('z-recs', 'static-slate', '0 KB Edge Cached');
          setZone('z-cart', 'uncanny');
          syncCartBtnLabel();
        }, 220));
        timers.push(setTimeout(function () {
          setZone('z-cart', 'hydrated-cyan');
          cartInteractive = true;
          syncCartBtnLabel();
        }, 460));
      } else {
        // Streaming RSC + Suspense
        spawnPacket('HTML Shell + Suspense', '#10b981', 30);
        spawnPacket('cart-client.js (24KB)', '#06b6d4', 200);
        timers.push(setTimeout(function () {
          setZone('z-nav', 'static-slate', '0 KB Server Comp');
          setZone('z-hero', 'static-slate', '0 KB Server Comp');
          setZone('z-cart', 'hydrated-cyan');
          setZone('z-recs', 'skeleton', '<Suspense> Fallback...');
          cartInteractive = true;
          syncCartBtnLabel();
        }, 340));
        spawnPacket('RSC Flight $RC("B:0")', '#8b5cf6', 860);
        timers.push(setTimeout(function () {
          setZone('z-recs', 'static-slate', 'Streamed 0 KB Swap!');
        }, 1180));
      }
    }

    document.getElementById('btn-cart-test').addEventListener('click', function () {
      if (cartInteractive) {
        cartClicks += 1;
      } else {
        deadClicks += 1;
      }
      syncCartBtnLabel();
    });

    document.querySelectorAll('.m-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.m-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        playMode(btn.getAttribute('data-mode'));
      });
    });

    document.getElementById('btn-replay').addEventListener('click', function () {
      playMode(currentMode);
    });

    playMode('rsc');
  })();
</script>
```

---

## The Serialization Firewall (`'use client'` Is a Network Seam)

Engineers misread `'use client'` as a stylistic hint, when in reality it declares a **network serialization boundary** inside a single module graph. Everything above that directive runs exclusively in a trusted server environment with zero bundle blast radius; everything below crosses an HTTP wire where closures, DOM nodes, and unserializable class instances cannot pass.

<figure>
  <svg viewBox="0 0 760 220" width="100%" height="220" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="arr-violet" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#8b5cf6" />
      </marker>
    </defs>
    <rect x="12" y="14" width="290" height="192" rx="12" fill="rgba(148,163,184,0.08)" stroke="rgba(148,163,184,0.4)" stroke-width="1.5" />
    <text x="157" y="38" font-size="12.5" font-weight="700" text-anchor="middle" fill="currentColor">SERVER GRAPH: f_server (0 KB BUNDLE)</text>
    <rect x="30" y="54" width="254" height="34" rx="7" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.2" />
    <text x="157" y="75" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">Direct SQL / Private API Keys / FS</text>
    <rect x="30" y="100" width="254" height="34" rx="7" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.2" />
    <text x="157" y="121" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">Heavy AST Parsers (Shiki, Marked, Intl)</text>
    <rect x="30" y="146" width="254" height="34" rx="7" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.2" />
    <text x="157" y="167" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">Async Server Components (await db.query)</text>

    <line x1="380" y1="12" x2="380" y2="76" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4" />
    <line x1="380" y1="144" x2="380" y2="208" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4" />
    <rect x="322" y="78" width="116" height="64" rx="8" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="1.5" />
    <text x="380" y="100" font-size="10.5" font-weight="700" text-anchor="middle" fill="#f59e0b">SERIALIZATION</text>
    <text x="380" y="115" font-size="10" text-anchor="middle" fill="currentColor">JSON / Flight Wire</text>
    <text x="380" y="131" font-size="9.5" text-anchor="middle" fill="#f43f5e">No Closures!</text>

    <rect x="458" y="14" width="290" height="192" rx="12" fill="rgba(14,165,233,0.08)" stroke="rgba(14,165,233,0.42)" stroke-width="1.5" />
    <text x="603" y="38" font-size="12.5" font-weight="700" text-anchor="middle" fill="#0ea5e9">CLIENT ISLANDS: f_client (HYDRATED)</text>
    <rect x="476" y="54" width="254" height="34" rx="7" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.2" />
    <text x="603" y="75" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">'use client' Entry + Event Listeners</text>
    <rect x="476" y="100" width="254" height="34" rx="7" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.2" />
    <text x="603" y="121" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">Ephemeral UI State (useState / Signals)</text>
    <rect x="476" y="146" width="254" height="34" rx="7" fill="rgba(139,92,246,0.14)" stroke="#8b5cf6" stroke-width="1.2" />
    <text x="603" y="167" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">Children Slot: Accepts Server JSX Donut!</text>

    <line x1="302" y1="110" x2="318" y2="110" stroke="#8b5cf6" stroke-width="1.8" marker-end="url(#arr-violet)" />
    <line x1="438" y1="110" x2="454" y2="110" stroke="#8b5cf6" stroke-width="1.8" marker-end="url(#arr-violet)" />
  </svg>
  <figcaption>The Donut Pattern: pass pre-rendered Server Components as serializable children slots through a thin interactive Client Island without pulling server dependencies into the client bundle.</figcaption>
</figure>

---

## Streaming Out-of-Order Chunks Over One HTTP Response

Without streaming, a single slow downstream microservice creates head-of-line blocking—either delaying First Byte for everyone or triggering a thundering herd of client-side `useEffect` fetches. Streaming interleaves immediate shell HTML with deferred `<Suspense>` swaps over a single persistent HTTP connection:

```mermaid
sequenceDiagram
    participant B as Browser Main Thread
    participant E as Streaming Server
    participant DB as Origin SQL & Slow AI Recs

    B->>E: GET /product/42
    par Parallel Data Kickoff
        E->>DB: Fast Product Query (25ms)
        E->>DB: Slow Personalized Recs (850ms)
    end
    DB-->>E: Fast Product Row Ready
    E-->>B: Chunk 1 — HTML Shell + Fallback Skeleton (B0) + CartIsland Ref
    Note over B: Instant FCP! Hydrates CartIsland selectively
    DB-->>E: Slow Recs Resolved (850ms)
    E-->>B: Chunk 2 — Hidden Node S0 + Flight Row + $RC(B0, S0)
    Note over B: Atomic DOM swap replaces skeleton without tearing island state!
```

<tabs>
<tab title="Classic SSR Triple-Payload Tax">

Classic SSR ships the **exact same data three times** over the wire:

1. **Rendered HTML** so pixels paint quickly.
2. **Inline JSON (`__NEXT_DATA__`)** repeating every prop in the HTML so client functions can reconstruct the initial VDOM snapshot without mismatching.
3. **Compiled JavaScript Components** for every static header, footer, and markdown block just to attach zero event listeners.

Until all three converge on a budget mobile CPU, the screen masquerades as interactive while dropping or stalling taps in an uncanny valley.

</tab>
<tab title="Client Waterfall vs Server Co-Location">

```tsx
// ANTI-PATTERN: Client Waterfall (ships parser + waits for bundle before fetching)
export function ReviewsClient({ id }: { id: string }) {
  const [html, setHtml] = useState('');
  useEffect(() => { fetch(`/api/reviews/${id}`).then(/* ... */); }, [id]);
  return <section dangerouslySetInnerHTML={{ __html: html }} />;
}

// INVARIANT WIN: Async Server Component (0 KB bundle, zero client round-trip)
export async function ReviewsServer({ id }: { id: string }) {
  const md = await db.reviews.findByProduct(id);
  return <section>{renderMarkdownOnServer(md)}</section>;
}
```

</tab>
</tabs>

---

## Coordinate Selection Matrix

Choose your rendering coordinate per subtree—never as a dogmatic monolith across an entire application:

| Subtree Workload | Optimal Coordinate | Client JS Cost | CDN Cacheability | Canonical Pitfall |
| :--- | :--- | :--- | :--- | :--- |
| **Figma / Canvas / Local-First IDE** | Pure CSR + Service Worker | High (amortized over long session) | 100% immutable static assets | Slow cold-start first paint |
| **Docs, Marketing & Blogs** | SSG / Astro Static + Islands | Near `0 KB` (`< 15 KB` islands) | 100% global edge cache | Build-time combinatorics at $10^6$ pages |
| **E-Commerce & Personalized Feeds** | Streaming RSC + Suspense | Small (`Only interactive leaves`) | Partial Prerendering (static shell + dynamic hole) | Accidental `'use client'` at root pulling giant tree into bundle |
| **Authenticated CRUD Dashboards** | Edge Shell + Client Query Cache | Moderate (`TanStack Query` / Sync) | App shell cached; data private | Server/client state caches drifting out of lockstep |

---

## Continue Through Frontend Physics

<cards cols="3">
<card title="One Equation: UI = f(State)" icon="sparkles" badge="00 · Foundation" href="./00-README.md">

Revisit the Rosetta Stone live compiler contrasting Imperative DOM, VDOM, Signals, and Server Streams.

</card>
<card title="Tree Diffing vs Signal Graphs" icon="bolt" badge="01 · Reactivity" href="./01-TREE-DIFFING-VS-FINE-GRAINED-REACTIVE-DAGS.md">

Explore why VDOM cascades top-down while two-phase Push-Pull signal graphs propagate glitch-free in O(1).

</card>
<card title="CSS Layout as Constraint Negotiation" icon="cpu" badge="03 · Layout Engine" href="./03-CSS-LAYOUT-AS-CONSTRAINT-NEGOTIATION.md">

Follow the browser pipeline past DOM commits into constraint solving, intrinsic sizing passes, and layout thrashing.

</card>
</cards>
