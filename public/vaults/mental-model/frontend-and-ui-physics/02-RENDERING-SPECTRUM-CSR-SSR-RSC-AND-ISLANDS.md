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

```html preview title="The Serialization Firewall: 'use client' as a Network Seam"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Serialization Firewall: &#x27;use client&#x27; as a Network Seam</title>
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
      --motion-total: 1680ms;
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
    svg { display: block; width: 100%; min-width: 1000px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">RENDERING SPECTRUM · REACT SERVER COMPONENTS</p>
    <h1>The Serialization Firewall: &#x27;use client&#x27; as a Network Seam</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="rsc-serialization-firewall-title rsc-serialization-firewall-desc">
        <title id="rsc-serialization-firewall-title">The Serialization Firewall: &#x27;use client&#x27; as a Network Seam</title>
        <desc id="rsc-serialization-firewall-desc">Server Graph with zero client bundle weight separated by the JSON/Flight Wire serialization firewall from hydrated Client Islands and Donut children slots.</desc>
        <defs>
          <pattern id="rsc-serialization-firewall-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="rsc-serialization-firewall-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="rsc-serialization-firewall-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="rsc-serialization-firewall-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="rsc-serialization-firewall-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#rsc-serialization-firewall-dots)" opacity="0.55"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Trusted Server Graph with zero client bundle weight">
        <rect class="dd-zone" x="20" y="20" width="316" height="292" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="36" y="44" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.10em" fill="#4f5d75">SERVER GRAPH · f_server (0 KB)</text>
        <rect class="dd-mask" x="36" y="64" width="284" height="68" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="36" y="64" width="284" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.3"/>
        <rect class="dd-tag-muted" x="48" y="74" width="72" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.40)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="84.0" y="84" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">TRUSTED IO</text>
        <text class="dd-txt-ink" x="48" y="106" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Direct SQL, Private Keys &amp; FS</text>
        <text class="dd-txt-muted" x="48" y="122" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#4f5d75">Never shipped to browser bundle</text>
        <rect class="dd-mask" x="36" y="144" width="284" height="68" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="36" y="144" width="284" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.3"/>
        <rect class="dd-tag-ink" x="48" y="154" width="66" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="81.0" y="164" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">0 KB DEPS</text>
        <text class="dd-txt-ink" x="48" y="186" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Heavy AST Parsers</text>
        <text class="dd-txt-muted" x="48" y="202" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#4f5d75">Shiki · Marked · Intl formatters</text>
        <rect class="dd-mask" x="36" y="224" width="284" height="68" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="36" y="224" width="284" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.3"/>
        <rect class="dd-tag-ink" x="48" y="234" width="36" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="66.0" y="244" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">RSC</text>
        <text class="dd-txt-ink" x="48" y="266" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Async Server Components</text>
        <text class="dd-txt-muted" x="48" y="282" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#4f5d75">await db.query() on server</text>
      </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Serialization Firewall enforcing Flight Wire boundary">
        <line class="dd-line-accent" x1="500" y1="20" x2="500" y2="120" stroke="#bf4520" stroke-width="1.6" stroke-dasharray="6,4"/>
        <line class="dd-line-accent" x1="500" y1="232" x2="500" y2="312" stroke="#bf4520" stroke-width="1.6" stroke-dasharray="6,4"/>
        <line class="dd-line-accent" x1="336" y1="176" x2="410" y2="176" stroke="#bf4520" stroke-width="1.5" marker-end="url(#rsc-serialization-firewall-arrow-accent)"/>
        <line class="dd-line-accent" x1="588" y1="176" x2="662" y2="176" stroke="#bf4520" stroke-width="1.5" marker-end="url(#rsc-serialization-firewall-arrow-accent)"/>
        <rect class="dd-mask" x="346" y="152" width="56" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="374" y="162" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">RSC TREE</text>
        <rect class="dd-mask" x="600" y="152" width="52" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="626" y="162" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">FLIGHT</text>
        <rect class="dd-mask" x="412" y="120" width="176" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="412" y="120" width="176" height="112" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.3"/>
        <rect class="dd-tag-focal" x="424" y="130" width="84" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
        <text class="dd-txt-accent" x="466.0" y="140" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#bf4520">NETWORK SEAM</text>
        <text class="dd-txt-ink" x="424" y="162" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Serialization Firewall</text>
        <text class="dd-txt-muted" x="424" y="178" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#4f5d75">JSON / Flight Wire</text>
        <text class="dd-txt-accent" x="424" y="198" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" font-weight="600" fill="#bf4520">No closures or DOM refs</text>
      </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Hydrated Client Islands and Donut children slot">
        <rect class="dd-zone" x="664" y="20" width="316" height="292" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="680" y="44" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.10em" fill="#4f5d75">CLIENT ISLANDS · f_client (HYDRATED)</text>
        <rect class="dd-mask" x="680" y="64" width="284" height="68" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="680" y="64" width="284" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.3"/>
        <rect class="dd-tag-soft" x="692" y="74" width="72" height="14" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.9"/>
        <text class="dd-txt-soft" x="728.0" y="84" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#5a6580">USE CLIENT</text>
        <text class="dd-txt-ink" x="692" y="106" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">&#x27;use client&#x27; Entry &amp; Listeners</text>
        <text class="dd-txt-muted" x="692" y="122" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#4f5d75">Browser bundle boundary &amp; events</text>
        <rect class="dd-mask" x="680" y="144" width="284" height="68" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="680" y="144" width="284" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.3"/>
        <rect class="dd-tag-ink" x="692" y="154" width="42" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="713.0" y="164" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">STATE</text>
        <text class="dd-txt-ink" x="692" y="186" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Ephemeral UI State</text>
        <text class="dd-txt-muted" x="692" y="202" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#4f5d75">useState / fine-grained Signals</text>
        <rect class="dd-mask" x="680" y="224" width="284" height="68" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="680" y="224" width="284" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.3"/>
        <rect class="dd-tag-muted" x="692" y="234" width="72" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.40)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="728.0" y="244" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">DONUT SLOT</text>
        <text class="dd-txt-ink" x="692" y="266" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Children Slot (Donut Pattern)</text>
        <text class="dd-txt-muted" x="692" y="282" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#4f5d75">Receives pre-rendered Server JSX</text>
      </g>
        <line class="dd-rule" x1="20" y1="336" x2="980" y2="336" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="20" y="360" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-backend" x="92" y="350" width="16" height="12" rx="3" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="116" y="360" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Runtime layer</text>
        <rect class="dd-box-focal" x="220" y="350" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="244" y="360" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Serialization boundary</text>
        <rect class="dd-box-store" x="396" y="350" width="16" height="12" rx="3" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="420" y="360" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Server IO / Donut slot</text>
        <rect class="dd-box-input" x="572" y="350" width="16" height="12" rx="3" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="596" y="360" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Client entry point</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

## Streaming Out-of-Order Chunks Over One HTTP Response

Without streaming, a single slow downstream microservice creates head-of-line blocking—either delaying First Byte for everyone or triggering a thundering herd of client-side `useEffect` fetches. Streaming interleaves immediate shell HTML with deferred `<Suspense>` swaps over a single persistent HTTP connection:

```html preview title="Streaming Out-of-Order Chunks Over One HTTP Response"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Streaming Out-of-Order Chunks Over One HTTP Response</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Mental Model</p>
    <h1>Streaming Out-of-Order Chunks Over One HTTP Response</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 608" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-rendering-spectrum-csr-ssr-rsc-an-0-title 02-rendering-spectrum-csr-ssr-rsc-an-0-desc">
        <title id="02-rendering-spectrum-csr-ssr-rsc-an-0-title">Streaming Out-of-Order Chunks Over One HTTP Response</title>
        <desc id="02-rendering-spectrum-csr-ssr-rsc-an-0-desc">Sequence diagram for Streaming Out-of-Order Chunks Over One HTTP Response illustrating relationships across Browser Main Thread, Streaming Server, Origin SQL &amp; Slow AI Recs.</desc>
        <defs>
          <pattern id="02-rendering-spectrum-csr-ssr-rsc-an-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-rendering-spectrum-csr-ssr-rsc-an-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-rendering-spectrum-csr-ssr-rsc-an-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-rendering-spectrum-csr-ssr-rsc-an-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-rendering-spectrum-csr-ssr-rsc-an-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="244" y1="108" x2="244" y2="532" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="456" y1="108" x2="456" y2="532" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="670" y1="108" x2="670" y2="532" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="204" y="132" width="506" height="368" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="204" y="132" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="226" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">PAR</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Browser Main Thread to Streaming Server">
          <line class="dd-line-link" x1="244" y1="184" x2="456" y2="184" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow-link)"/>
          <rect class="dd-mask" x="302" y="165" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="350" y="174" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET /PRODUCT/42</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Streaming Server to Origin SQL &amp; Slow AI Recs">
          <line class="dd-line-muted" x1="456" y1="232" x2="670" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow)"/>
          <rect class="dd-mask" x="505" y="213" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="563" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAST PRODUCT QUERY…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Streaming Server to Origin SQL &amp; Slow AI Recs">
          <line class="dd-line-muted" x1="456" y1="280" x2="670" y2="280" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow)"/>
          <rect class="dd-mask" x="501" y="261" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="563" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SLOW PERSONALIZED R…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Origin SQL &amp; Slow AI Recs to Streaming Server">
          <line class="dd-line-muted" x1="670" y1="328" x2="456" y2="328" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow)"/>
          <rect class="dd-mask" x="501" y="309" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="563" y="318" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAST PRODUCT ROW RE…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Streaming Server to Browser Main Thread">
          <line class="dd-line-muted" x1="456" y1="376" x2="244" y2="376" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow)"/>
          <rect class="dd-mask" x="288" y="357" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="350" y="366" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHUNK 1 — HTML SHEL…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Origin SQL &amp; Slow AI Recs to Streaming Server">
          <line class="dd-line-muted" x1="670" y1="424" x2="456" y2="424" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow)"/>
          <rect class="dd-mask" x="505" y="405" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="563" y="414" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SLOW RECS RESOLVED…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Streaming Server to Browser Main Thread">
          <line class="dd-line-accent" x1="456" y1="472" x2="244" y2="472" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow-accent)"/>
          <rect class="dd-mask" x="288" y="453" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="350" y="462" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHUNK 2 — HIDDEN NO…</text>
        </g>
        <rect class="dd-mask" x="160" y="32" width="168" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="160" y="32" width="168" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="168" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="186" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="244" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser Main Thread</text>
        <rect class="dd-mask" x="384" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="384" y="32" width="144" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="392" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="410" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="456" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Streaming Server</text>
        <rect class="dd-mask" x="584" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="584" y="32" width="172" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="592" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="606" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="670" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Origin SQL &amp; Slow AI</text>
        <text class="dd-txt-ink" x="670" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Recs</text>
        <line class="dd-rule" x1="40" y1="556" x2="920" y2="556" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="572" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="588" x2="68" y2="588" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="591" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="588" x2="212" y2="588" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="591" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="588" x2="352" y2="588" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-rendering-spectrum-csr-ssr-rsc-an-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="591" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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
