# One Equation Behind Twenty Frameworks: UI = f(State)

> [!IMPORTANT] Mental Model Thesis
> Every frontend framework of the past two decades is merely a compiler and scheduling strategy for one irreducible equation: $\text{UI} = f(\text{State})$. When you peel back the surface syntax of JSX, templates, runes, or server streams, every runtime boils down to how cheaply it keeps a mutable pixel tree in lockstep with a canonical state log.

---

## Why Syntax Changes Every Three Years While Physics Never Moves

Frameworks masquerade as competing philosophies, yet under the hood they wrestle with the exact same browser physics: mutating native DOM nodes is stateful and unforgiving, while tearing down and recreating the entire document on every keystroke grinds the main thread to a halt.

Without a single source of truth, imperative code succumbs to a combinatorial explosion of ad-hoc DOM mutations. With $N$ user events and $M$ visual regions, manual wiring demands $N \times M$ imperative pathways—miss a single edge and your badge, list, and checkout button drift out of lockstep.

<figure>
  <svg viewBox="0 0 760 230" width="100%" height="230" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="arr-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
      </marker>
      <marker id="arr-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#0ea5e9" />
      </marker>
      <marker id="arr-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
      </marker>
    </defs>
    <rect x="10" y="12" width="350" height="206" rx="12" fill="rgba(244,63,94,0.06)" stroke="rgba(244,63,94,0.35)" stroke-width="1.5" />
    <text x="185" y="36" font-size="12.5" font-weight="700" text-anchor="middle" fill="#f43f5e">IMPERATIVE ENTROPY: O(N x M) MUTATION WIRES</text>
    <rect x="28" y="56" width="96" height="30" rx="6" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="76" y="75" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">onAddClick()</text>
    <rect x="28" y="102" width="96" height="30" rx="6" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="76" y="121" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">onFilter()</text>
    <rect x="28" y="148" width="96" height="30" rx="6" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="76" y="167" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">onSyncWS()</text>
    <rect x="242" y="56" width="98" height="30" rx="6" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1" />
    <text x="291" y="75" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">#cart-badge</text>
    <rect x="242" y="102" width="98" height="30" rx="6" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1" />
    <text x="291" y="121" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">#item-list</text>
    <rect x="242" y="148" width="98" height="30" rx="6" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1" />
    <text x="291" y="167" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">#empty-cta</text>
    <line x1="124" y1="71" x2="236" y2="71" stroke="#f43f5e" stroke-width="1.4" marker-end="url(#arr-rose)" />
    <line x1="124" y1="71" x2="236" y2="115" stroke="#f43f5e" stroke-width="1.4" marker-end="url(#arr-rose)" />
    <line x1="124" y1="71" x2="236" y2="160" stroke="#f43f5e" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#arr-rose)" />
    <line x1="124" y1="117" x2="236" y2="73" stroke="#f43f5e" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#arr-rose)" />
    <line x1="124" y1="117" x2="236" y2="117" stroke="#f43f5e" stroke-width="1.4" marker-end="url(#arr-rose)" />
    <line x1="124" y1="117" x2="236" y2="162" stroke="#f43f5e" stroke-width="1.4" marker-end="url(#arr-rose)" />
    <line x1="124" y1="163" x2="236" y2="76" stroke="#f43f5e" stroke-width="1.4" marker-end="url(#arr-rose)" />
    <line x1="124" y1="163" x2="236" y2="120" stroke="#f43f5e" stroke-width="1.4" marker-end="url(#arr-rose)" />
    <text x="185" y="202" font-size="11" text-anchor="middle" fill="currentColor">1 forgotten dashed wire = phantom UI state bug</text>

    <rect x="386" y="12" width="364" height="206" rx="12" fill="rgba(16,185,129,0.06)" stroke="rgba(16,185,129,0.38)" stroke-width="1.5" />
    <text x="568" y="36" font-size="12.5" font-weight="700" text-anchor="middle" fill="#10b981">DECLARATIVE PROJECTION: UI = f(State)</text>
    <rect x="404" y="64" width="84" height="28" rx="6" fill="rgba(14,165,233,0.12)" stroke="#0ea5e9" stroke-width="1.2" />
    <text x="446" y="82" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">Events</text>
    <rect x="404" y="138" width="84" height="28" rx="6" fill="rgba(14,165,233,0.12)" stroke="#0ea5e9" stroke-width="1.2" />
    <text x="446" y="156" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">Network</text>
    <rect x="518" y="90" width="96" height="52" rx="10" fill="rgba(16,185,129,0.15)" stroke="#10b981" stroke-width="1.6" />
    <text x="566" y="113" font-size="12" font-weight="700" text-anchor="middle" fill="#10b981">State</text>
    <text x="566" y="130" font-size="10" text-anchor="middle" fill="currentColor">Canonical Truth</text>
    <rect x="646" y="62" width="86" height="108" rx="10" fill="rgba(139,92,246,0.12)" stroke="#8b5cf6" stroke-width="1.4" />
    <text x="689" y="94" font-size="11.5" font-weight="700" text-anchor="middle" fill="#8b5cf6">f(State)</text>
    <text x="689" y="115" font-size="10" text-anchor="middle" fill="currentColor">VDOM / DAG</text>
    <text x="689" y="133" font-size="10" text-anchor="middle" fill="currentColor">Islands / RSC</text>
    <text x="689" y="153" font-size="10" font-weight="600" text-anchor="middle" fill="#10b981">DOM In Sync</text>
    <line x1="488" y1="78" x2="514" y2="105" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arr-sky)" />
    <line x1="488" y1="152" x2="514" y2="126" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arr-sky)" />
    <line x1="614" y1="116" x2="641" y2="116" stroke="#10b981" stroke-width="1.8" marker-end="url(#arr-emerald)" />
    <text x="568" y="202" font-size="11" text-anchor="middle" fill="currentColor">O(N + M) decoupling: state transitions commute cleanly</text>
  </svg>
  <figcaption>Imperative handlers couple every event to every DOM selector; declarative runtimes funnel mutations into a canonical state atom and automate the projection.</figcaption>
</figure>

---

## Live Rosetta Stone: Four Compilers Executing One State Mutation

Mutate `cartCount` or switch `filter` below to inspect what actually executes under the hood across all four UI paradigms simultaneously. Click **Unrelated Parent Tick** to see which engines waste work re-evaluating untouched subtrees.

```html preview title="Rosetta Stone Live Compiler: Imperative jQuery vs VDOM Snapshot vs Reactive Signals vs Server Stream"
<style>
  :root {
    --bg-card: rgba(248, 250, 252, 0.92);
    --bg-well: rgba(241, 245, 249, 0.9);
    --ink: var(--docs-fg, #0f172a);
    --ink-head: var(--docs-heading, #020617);
    --ink-muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, rgba(148, 163, 184, 0.35));
    --accent: var(--docs-accent, #0ea5e9);
    --rose: #f43f5e;
    --sky: #0ea5e9;
    --emerald: #10b981;
    --violet: #8b5cf6;
    --amber: #f59e0b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: rgba(15, 23, 42, 0.78);
      --bg-well: rgba(2, 6, 23, 0.62);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: rgba(15, 23, 42, 0.78);
    --bg-well: rgba(2, 6, 23, 0.62);
  }

  .rosetta {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    color: var(--ink);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ctrl-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 11px 14px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--bg-card);
  }
  .state-readout {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
  }
  .pill-state {
    padding: 4px 9px;
    border-radius: 7px;
    background: var(--bg-well);
    border: 1px solid var(--line);
    color: var(--ink-head);
    font-weight: 600;
  }
  .pill-state span {
    color: var(--accent);
    font-weight: 800;
  }
  .btn-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .r-btn {
    cursor: pointer;
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid var(--line);
    background: var(--bg-well);
    color: var(--ink-head);
    font-size: 12px;
    font-weight: 600;
    transition: transform 0.1s ease, border-color 0.15s ease, background 0.15s ease;
  }
  .r-btn:hover {
    border-color: var(--accent);
  }
  .r-btn:active {
    transform: scale(0.97);
  }
  .r-btn.primary {
    background: rgba(16, 185, 129, 0.15);
    border-color: rgba(16, 185, 129, 0.5);
    color: var(--emerald);
  }
  .r-btn.warn {
    background: rgba(245, 158, 11, 0.14);
    border-color: rgba(245, 158, 11, 0.45);
    color: var(--amber);
  }

  .paradigm-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  @media (max-width: 640px) {
    .paradigm-grid {
      grid-template-columns: 1fr;
    }
  }
  .p-card {
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--bg-card);
    padding: 11px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    position: relative;
    overflow: hidden;
  }
  .p-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .p-title {
    font-size: 12.5px;
    font-weight: 750;
    color: var(--ink-head);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  }
  .p-tag {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 2px 6px;
    border-radius: 999px;
    border: 1px solid var(--line);
    color: var(--ink-muted);
  }

  .stage {
    background: var(--bg-well);
    border: 1px solid var(--line);
    border-radius: 9px;
    padding: 9px 10px;
    min-height: 112px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 7px;
  }
  .node-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
  }
  .u-node {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 3px 7px;
    border-radius: 6px;
    border: 1px solid var(--line);
    background: var(--bg-card);
    color: var(--ink-muted);
    transition: all 0.22s ease;
    position: relative;
  }
  .u-node.flash-rose {
    border-color: var(--rose);
    background: rgba(244, 63, 94, 0.2);
    color: var(--ink-head);
    box-shadow: 0 0 0 2px rgba(244, 63, 94, 0.22);
  }
  .u-node.flash-amber {
    border-color: var(--amber);
    background: rgba(245, 158, 11, 0.2);
    color: var(--ink-head);
  }
  .u-node.flash-emerald {
    border-color: var(--emerald);
    background: rgba(16, 185, 129, 0.22);
    color: var(--ink-head);
    box-shadow: 0 0 10px rgba(16, 185, 129, 0.35);
  }
  .u-node.flash-violet {
    border-color: var(--violet);
    background: rgba(139, 92, 246, 0.22);
    color: var(--ink-head);
  }
  .u-node.dormant {
    opacity: 0.58;
  }

  .op-trace {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    color: var(--ink-muted);
    line-height: 1.35;
    min-height: 28px;
  }
  .metrics {
    display: flex;
    justify-content: space-between;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    color: var(--ink-muted);
    border-top: 1px dashed var(--line);
    padding-top: 6px;
  }
  .metrics strong {
    color: var(--ink-head);
  }

  .wire-bar {
    height: 3px;
    border-radius: 999px;
    background: rgba(148, 163, 184, 0.18);
    overflow: hidden;
  }
  .wire-fill {
    height: 100%;
    width: 0%;
    border-radius: 999px;
    transition: width 0.28s ease;
  }
  @keyframes pulseSweep {
    0% { width: 0%; opacity: 1; }
    65% { width: 100%; opacity: 1; }
    100% { width: 100%; opacity: 0.25; }
  }
  .wire-fill.run {
    animation: pulseSweep 0.55s ease forwards;
  }

  .footer-log {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    padding: 7px 11px;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: var(--bg-well);
    color: var(--ink-muted);
    display: flex;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
</style>

<div class="rosetta">
  <div class="ctrl-bar">
    <div class="state-readout">
      <div class="pill-state">cartCount: <span id="st-cart">2</span></div>
      <div class="pill-state">filter: <span id="st-filter">"all"</span></div>
      <div class="pill-state">parentTick: <span id="st-tick">0</span></div>
    </div>
    <div class="btn-row">
      <button type="button" class="r-btn primary" id="btn-add">+ Add Item</button>
      <button type="button" class="r-btn" id="btn-filter">Cycle Filter</button>
      <button type="button" class="r-btn warn" id="btn-tick">Unrelated Parent Tick</button>
      <button type="button" class="r-btn" id="btn-reset">Reset</button>
    </div>
  </div>

  <div class="paradigm-grid">
    <!-- 1. Imperative -->
    <div class="p-card">
      <div class="p-head">
        <div class="p-title"><span class="dot" style="background:var(--rose)"></span>1. Imperative Surgery</div>
        <span class="p-tag">jQuery / Vanilla</span>
      </div>
      <div class="wire-bar"><div class="wire-fill" id="w-imp" style="background:var(--rose)"></div></div>
      <div class="stage">
        <div class="node-row">
          <span class="u-node" id="imp-sel">$('#badge').text()</span>
          <span class="u-node" id="imp-list">$('#list').empty()</span>
          <span class="u-node" id="imp-cta">$('#cta').toggleClass()</span>
        </div>
        <div class="op-trace" id="tr-imp">Ready: ad-hoc event handlers wired manually to selectors.</div>
      </div>
      <div class="metrics">
        <span>Selector Queries: <strong id="m-imp-q">0</strong></span>
        <span>Drift Risk: <strong id="m-imp-r" style="color:var(--rose)">O(N×M)</strong></span>
      </div>
    </div>

    <!-- 2. VDOM -->
    <div class="p-card">
      <div class="p-head">
        <div class="p-title"><span class="dot" style="background:var(--sky)"></span>2. Coarse VDOM Pull</div>
        <span class="p-tag">React Snapshot</span>
      </div>
      <div class="wire-bar"><div class="wire-fill" id="w-vdom" style="background:var(--amber)"></div></div>
      <div class="stage">
        <div class="node-row">
          <span class="u-node" id="vd-app">&lt;ShopApp&gt;</span>
          <span class="u-node" id="vd-hdr">&lt;Header&gt;</span>
          <span class="u-node" id="vd-bdg">&lt;Badge&gt;</span>
          <span class="u-node" id="vd-lst">&lt;ProductList&gt;</span>
          <span class="u-node" id="vd-ftr">&lt;Footer&gt;</span>
        </div>
        <div class="op-trace" id="tr-vdom">Mounted: 5 component fns called once to build initial VDOM.</div>
      </div>
      <div class="metrics">
        <span>Fn Re-runs: <strong id="m-vd-fn">5</strong></span>
        <span>DOM Commits: <strong id="m-vd-dom">1</strong></span>
      </div>
    </div>

    <!-- 3. Fine-Grained Signals -->
    <div class="p-card">
      <div class="p-head">
        <div class="p-title"><span class="dot" style="background:var(--emerald)"></span>3. Fine-Grained Signals</div>
        <span class="p-tag">Solid / Svelte 5</span>
      </div>
      <div class="wire-bar"><div class="wire-fill" id="w-sig" style="background:var(--emerald)"></div></div>
      <div class="stage">
        <div class="node-row">
          <span class="u-node dormant" id="sg-app">&lt;ShopApp&gt; (0×)</span>
          <span class="u-node" id="sg-cart">signal:cart</span>
          <span class="u-node" id="sg-flt">signal:filter</span>
          <span class="u-node" id="sg-txt">TextNode(#badge)</span>
          <span class="u-node" id="sg-rows">For(&lt;Row&gt;)</span>
        </div>
        <div class="op-trace" id="tr-sig">Mounted: components ran 1× and vanished; signal edges armed.</div>
      </div>
      <div class="metrics">
        <span>Component Re-runs: <strong id="m-sg-fn" style="color:var(--emerald)">0</strong></span>
        <span>DOM Patches: <strong id="m-sg-dom">0</strong></span>
      </div>
    </div>

    <!-- 4. RSC + Islands -->
    <div class="p-card">
      <div class="p-head">
        <div class="p-title"><span class="dot" style="background:var(--violet)"></span>4. Server Stream + Island</div>
        <span class="p-tag">RSC / Astro</span>
      </div>
      <div class="wire-bar"><div class="wire-fill" id="w-rsc" style="background:var(--violet)"></div></div>
      <div class="stage">
        <div class="node-row">
          <span class="u-node dormant" id="rs-srv">Server:&lt;Shell&gt; 0KB</span>
          <span class="u-node" id="rs-str">RSC Flight Stream</span>
          <span class="u-node" id="rs-isl">Island:&lt;CartBtn&gt; 4KB</span>
        </div>
        <div class="op-trace" id="tr-rsc">f_client(f_server(DB)): static shell never hydrated on browser.</div>
      </div>
      <div class="metrics">
        <span>Server Flights: <strong id="m-rs-srv">1</strong></span>
        <span>Island Updates: <strong id="m-rs-isl">0</strong></span>
      </div>
    </div>
  </div>

  <div class="footer-log">
    <span id="global-trace">Click "+ Add Item" or "Unrelated Parent Tick" to compare execution blast radius.</span>
    <span>UI = f(State) Telemetry</span>
  </div>
</div>

<script>
  (function () {
    var filters = ['all', 'in-stock', 'sale'];
    var state = { cart: 2, filterIdx: 0, tick: 0 };
    var stats = { impQ: 0, vdFn: 5, vdDom: 1, sgDom: 0, rsSrv: 1, rsIsl: 0 };

    var pendingTimer = 0;

    function $(id) { return document.getElementById(id); }

    function pulseWire(id) {
      var el = $(id);
      if (!el) return;
      el.classList.remove('run');
      void el.offsetWidth;
      el.classList.add('run');
    }

    function flashNodes(ids, cls, ms) {
      ids.forEach(function (id) {
        var el = $(id);
        if (!el) return;
        if (el._flashTimer) clearTimeout(el._flashTimer);
        el.classList.remove('flash-rose', 'flash-amber', 'flash-emerald', 'flash-violet');
        void el.offsetWidth;
        el.classList.add(cls);
        el._flashTimer = setTimeout(function () {
          el.classList.remove(cls);
          el._flashTimer = 0;
        }, ms || 520);
      });
    }

    function syncReadout() {
      $('st-cart').textContent = String(state.cart);
      $('st-filter').textContent = '"' + filters[state.filterIdx] + '"';
      $('st-tick').textContent = String(state.tick);
      $('m-imp-q').textContent = String(stats.impQ);
      $('m-vd-fn').textContent = String(stats.vdFn);
      $('m-vd-dom').textContent = String(stats.vdDom);
      $('m-sg-dom').textContent = String(stats.sgDom);
      $('m-rs-srv').textContent = String(stats.rsSrv);
      $('m-rs-isl').textContent = String(stats.rsIsl);
    }

    $('btn-add').addEventListener('click', function () {
      state.cart += 1;
      stats.impQ += 2;
      stats.vdFn += 5;
      stats.vdDom += 1;
      stats.sgDom += 1;
      stats.rsIsl += 1;

      pulseWire('w-imp');
      pulseWire('w-vdom');
      pulseWire('w-sig');
      pulseWire('w-rsc');

      if (pendingTimer) clearTimeout(pendingTimer);
      flashNodes(['imp-sel', 'imp-cta'], 'flash-rose', 550);
      flashNodes(['vd-app', 'vd-hdr', 'vd-lst', 'vd-ftr'], 'flash-amber', 480);
      pendingTimer = setTimeout(function () { flashNodes(['vd-bdg'], 'flash-emerald', 600); }, 140);
      flashNodes(['sg-cart', 'sg-txt'], 'flash-emerald', 620);
      flashNodes(['rs-isl'], 'flash-emerald', 620);

      $('tr-imp').textContent = 'Mutated #badge & #cta manually; hope nobody forgot #mini-drawer!';
      $('tr-vdom').textContent = 'Re-ran all 5 component fns (amber), diffed VDOM, committed 1 <Badge> text patch.';
      $('tr-sig').textContent = 'Direct O(1) jump: signal:cart -> TextNode.data = "' + state.cart + '". Zero fn calls.';
      $('tr-rsc').textContent = 'Hydrated 4KB <CartBtn> island updated locally; 0KB server shell untouched.';
      $('global-trace').textContent = 'Action [cartCount++]: VDOM re-executed 5 functions to patch 1 node; Signals patched 1 text node directly.';
      syncReadout();
    });

    $('btn-filter').addEventListener('click', function () {
      state.filterIdx = (state.filterIdx + 1) % filters.length;
      var fName = filters[state.filterIdx];
      stats.impQ += 3;
      stats.vdFn += 5;
      stats.vdDom += 3;
      stats.sgDom += 2;
      stats.rsSrv += 1;

      pulseWire('w-imp');
      pulseWire('w-vdom');
      pulseWire('w-sig');
      pulseWire('w-rsc');

      if (pendingTimer) clearTimeout(pendingTimer);
      flashNodes(['imp-list', 'imp-cta'], 'flash-rose', 550);
      flashNodes(['vd-app', 'vd-hdr', 'vd-bdg', 'vd-ftr'], 'flash-amber', 480);
      pendingTimer = setTimeout(function () { flashNodes(['vd-lst'], 'flash-emerald', 600); }, 140);
      flashNodes(['sg-flt', 'sg-rows'], 'flash-emerald', 620);
      flashNodes(['rs-srv', 'rs-str'], 'flash-violet', 650);

      $('tr-imp').textContent = 'Cleared #list innerHTML and rebuilt DOM nodes imperatively.';
      $('tr-vdom').textContent = 'Re-ran 5 component fns; keyed reconciler patched <ProductList> children.';
      $('tr-sig').textContent = 'signal:filter notified For(<Row>) subscriber directly; <Header> slept.';
      $('tr-rsc').textContent = 'Server queried DB for "' + fName + '" and streamed compact RSC Flight payload.';
      $('global-trace').textContent = 'Action [filter="' + fName + '"]: RSC streamed server-rendered rows with 0KB client catalog JS.';
      syncReadout();
    });

    $('btn-tick').addEventListener('click', function () {
      state.tick += 1;
      stats.vdFn += 5;

      pulseWire('w-vdom');
      flashNodes(['vd-app', 'vd-hdr', 'vd-bdg', 'vd-lst', 'vd-ftr'], 'flash-amber', 560);

      $('tr-imp').textContent = 'No selector wired to parentTick -> 0 DOM ops.';
      $('tr-vdom').textContent = 'WASTED SWEEP: <ShopApp> state changed -> all 5 child fns re-ran to produce 0 DOM diffs!';
      $('tr-sig').textContent = 'IMMUNE: No DOM text node subscribes to parentTick -> 0 work scheduled.';
      $('tr-rsc').textContent = 'IMMUNE: Server shell is static HTML; client island ignores unrelated state.';
      $('global-trace').textContent = 'Action [Unrelated Parent Tick]: Un-memoized VDOM cascaded across all 5 components for 0 pixel changes!';
      syncReadout();
    });

    $('btn-reset').addEventListener('click', function () {
      if (pendingTimer) clearTimeout(pendingTimer);
      state = { cart: 2, filterIdx: 0, tick: 0 };
      stats = { impQ: 0, vdFn: 5, vdDom: 1, sgDom: 0, rsSrv: 1, rsIsl: 0 };
      $('tr-imp').textContent = 'Ready: ad-hoc event handlers wired manually to selectors.';
      $('tr-vdom').textContent = 'Mounted: 5 component fns called once to build initial VDOM.';
      $('tr-sig').textContent = 'Mounted: components ran 1× and vanished; signal edges armed.';
      $('tr-rsc').textContent = 'f_client(f_server(DB)): static shell never hydrated on browser.';
      $('global-trace').textContent = 'Telemetry reset. Mutate state above to compare runtime invariants.';
      syncReadout();
    });
  })();
</script>
```

---

## Surface Syntax Illusion vs Underlying Invariant Reality

Frameworks look wildly divergent in marketing benchmarks, yet two isomorphic counters reveal that syntax is merely skin over **when** the function body re-executes:

<tabs>
<tab title="Coarse Re-Execution (React)">

```tsx
// The ENTIRE Counter() function re-runs on every state transition.
// Local variables are ephemeral snapshots recreated every render.
function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

**Invariant Reality**: Hooks rely on deterministic call-order slots because `Counter()` is invoked repeatedly as a pure snapshot generator. Any accidental closure over an old render's `count` creates a stale-closure bug.

</tab>
<tab title="Fine-Grained Subscription (Signals / Runes)">

```tsx
// Counter() executes ONCE as a setup constructor and never runs again.
// Only the tiny text-binding closure subscribes to count.get().
function Counter() {
  const [count, setCount] = createSignal(0);
  return <button onClick={() => setCount(count() + 1)}>{count()}</button>;
}
```

**Invariant Reality**: JSX compiles into direct DOM cloning plus an auto-tracked reactive effect `effect(() => textNode.data = count())`. Components reify topological wiring once and step out of the hot path.

</tab>
</tabs>

---

## Evolution of the Web UI Mental Model (1998–2027)

Each era solved the bottleneck of its predecessor while preserving the exact same mathematical goal—making view updates feel idempotent and predictable:

```mermaid
timeline
    title Evolution of Web UI Mental Models
    1998 : Multi-Page Document
         : Server prints fresh HTML per click
         : Zero client state drift but full-page flash
    2006 : Imperative DOM Surgery
         : AJAX and jQuery mutate live nodes in place
         : Fast partial updates but combinatorial spaghetti
    2013 : Virtual DOM Snapshots
         : React popularizes declarative UI as f of State
         : Simple mental model paid via subtree diffing
    2022 : Fine-Grained Signals and Islands
         : Solid Vue Vapor Svelte 5 Runes and Astro Islands
         : O of 1 surgical DOM updates and zero-JS static shells
    2027 : Agentic Generative Streams
         : Composable Server Functions plus ephemeral AI-synthesized UI islands
         : Schema-constrained state machines streamed over edge wires
```

---

## Four Questions That X-Ray Any Framework in Ten Seconds

Whenever a new UI library trends, ignore its template syntax and interrogate four orthogonal invariants:

| Architectural Axis | Imperative DOM | Virtual DOM (Pull) | Fine-Grained Signals (Push-Pull) | Streaming RSC & Islands |
| :--- | :--- | :--- | :--- | :--- |
| **Unit of Re-Execution** | Manual event callback | Component subtree | Individual reactive expression | Server route chunk + client island |
| **Update Complexity** | $O(\text{Hand-written ops})$ | $O(\text{Rendered Subtree})$ | $O(\Delta \text{Affected Subscribers})$ | $O(\text{Hydrated Islands})$ |
| **Memory & GC Pressure** | Minimal | Ephemeral VDOM object churn | Persistent subscriber graph edges | Near-zero client heap for static zones |
| **Primary Escape Hatch** | Raw `Element` APIs | `useRef` + `useEffect` + `memo` | `untrack()` + raw DOM ref | `'use client'` serialization seam |
| **Canonical Failure Mode** | Torn UI out of lockstep | Cascading wasted re-renders | Untracked signal read outside reactive scope | Prop serialization bloat across network |

---

## Navigate This Folder

<cards cols="2">
<card title="Tree Diffing vs Fine-Grained Signal Graphs" icon="bolt" badge="01 · Reactivity Physics" href="./01-TREE-DIFFING-VS-FINE-GRAINED-REACTIVE-DAGS.md">

Peel back coarse VDOM subtree reconciliation against two-phase Push-Pull reactive DAGs, diamond dependency glitches, and why compiler memoization exists.

</card>
<card title="CSR, SSR, Streaming RSC & Islands" icon="globe" badge="02 · Space-Time Continuum" href="./02-RENDERING-SPECTRUM-CSR-SSR-RSC-AND-ISLANDS.md">

Map every rendering acronym onto When compute runs and Where state lives—eliminating hydration waterfalls, double-data payloads, and the uncanny valley.

</card>
<card title="CSS Layout as Constraint Negotiation" icon="cpu" badge="03 · Layout Solver" href="./03-CSS-LAYOUT-AS-CONSTRAINT-NEGOTIATION.md">

See CSS not as magic properties, but as a bidirectional constraint protocol negotiating extrinsic parent bounds against intrinsic child min-content locks.

</card>
<card title="Browser Frame Budget & Event Loop" icon="clock" badge="04 · 16.67ms Physics" href="./04-BROWSER-FRAME-BUDGET-AND-EVENT-LOOP-CHOREOGRAPHY.md">

Trace tasks, microtasks, requestAnimationFrame, Style, Layout, Paint, and GPU Compositor threads across a single 60Hz/120Hz frame window.

</card>
</cards>
