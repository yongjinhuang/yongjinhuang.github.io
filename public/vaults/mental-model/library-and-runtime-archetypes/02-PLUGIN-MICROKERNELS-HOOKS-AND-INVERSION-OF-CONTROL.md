# Don’t Call Us, We’ll Call You: Microkernels, Tapable Hooks & IoC

> [!TIP] Mental Model Thesis
> Monoliths rot because every new feature edits the core; microkernels endure because their core knows **when** milestones happen, never **what** happens inside them. Freeze a tiny lifecycle bus, surrender policy to tapped hooks via **inversion of control**, and ten years of unforeseeable features snap in with **zero diffs** to the kernel.

## The Hollywood Principle: Inverting Who Owns the Loop

When you use a utility library like `lodash` or `date-fns`, **your code** owns the control loop and calls helpers on demand. When you build on Vite, Rollup, Webpack (`Tapable`), ProseMirror/TipTap, Babel, or `pytest` (`pluggy`), the arrow flips upside down.

<figure>
<svg viewBox="0 0 760 244" width="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="ioc-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 9 5 L 0 9 z" fill="#0ea5e9" />
    </marker>
    <marker id="ioc-em" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 9 5 L 0 9 z" fill="#10b981" />
    </marker>
    <marker id="ioc-amb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 9 5 L 0 9 z" fill="#f59e0b" />
    </marker>
  </defs>

  <rect x="12" y="12" width="348" height="220" rx="14" fill="rgba(14,165,233,0.06)" stroke="#0ea5e9" stroke-width="1.5" />
  <text x="186" y="38" font-size="13" font-weight="700" text-anchor="middle" fill="#0ea5e9">CALLER-DRIVEN LIBRARY (You Call It)</text>

  <rect x="76" y="58" width="220" height="52" rx="9" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.8" />
  <text x="186" y="81" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">Your Application Loop</text>
  <text x="186" y="98" font-size="10.5" text-anchor="middle" fill="currentColor">Owns scheduling, state &amp; branching</text>

  <line x1="126" y1="110" x2="104" y2="154" stroke="#0ea5e9" stroke-width="2" marker-end="url(#ioc-sky)" />
  <line x1="246" y1="110" x2="268" y2="154" stroke="#0ea5e9" stroke-width="2" marker-end="url(#ioc-sky)" />

  <rect x="42" y="160" width="124" height="48" rx="8" fill="none" stroke="currentColor" stroke-width="1.4" />
  <text x="104" y="182" font-size="11.5" font-weight="700" text-anchor="middle" fill="currentColor">parseUrl()</text>
  <text x="104" y="197" font-size="10" text-anchor="middle" fill="currentColor">Stateless helper</text>

  <rect x="206" y="160" width="124" height="48" rx="8" fill="none" stroke="currentColor" stroke-width="1.4" />
  <text x="268" y="182" font-size="11.5" font-weight="700" text-anchor="middle" fill="currentColor">formatBytes()</text>
  <text x="268" y="197" font-size="10" text-anchor="middle" fill="currentColor">Stateless helper</text>

  <rect x="396" y="12" width="352" height="220" rx="14" fill="rgba(16,185,129,0.06)" stroke="#10b981" stroke-width="1.5" />
  <text x="572" y="38" font-size="13" font-weight="700" text-anchor="middle" fill="#10b981">IoC MICROKERNEL (It Calls Your Hooks)</text>

  <rect x="434" y="58" width="276" height="52" rx="9" fill="rgba(16,185,129,0.15)" stroke="#10b981" stroke-width="1.8" />
  <text x="572" y="81" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">Immutable Kernel Lifecycle Bus</text>
  <text x="572" y="98" font-size="10.5" text-anchor="middle" fill="currentColor">resolveId → load → transform → emit</text>

  <line x1="480" y1="110" x2="466" y2="154" stroke="#10b981" stroke-width="2" marker-end="url(#ioc-em)" />
  <line x1="572" y1="110" x2="572" y2="154" stroke="#10b981" stroke-width="2" marker-end="url(#ioc-em)" />
  <line x1="664" y1="110" x2="678" y2="154" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#ioc-amb)" />

  <rect x="416" y="160" width="96" height="48" rx="8" fill="none" stroke="#10b981" stroke-width="1.5" />
  <text x="464" y="182" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">MDX Plugin</text>
  <text x="464" y="197" font-size="9.5" text-anchor="middle" fill="currentColor">on load()</text>

  <rect x="524" y="160" width="96" height="48" rx="8" fill="none" stroke="#10b981" stroke-width="1.5" />
  <text x="572" y="182" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">TS Stripper</text>
  <text x="572" y="197" font-size="9.5" text-anchor="middle" fill="currentColor">on transform()</text>

  <rect x="632" y="160" width="96" height="48" rx="8" fill="none" stroke="#f59e0b" stroke-width="1.5" />
  <text x="680" y="182" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">Your Plugin</text>
  <text x="680" y="197" font-size="9.5" text-anchor="middle" fill="currentColor">on emit()</text>
</svg>
<figcaption>Control-Flow Inversion: A library obeys your loop; an IoC microkernel owns the lifecycle clock and invokes passive plugin hooks at strict milestones.</figcaption>
</figure>

Unlike [The Concentric Onion](./01-THE-ONION-MIDDLEWARE-AND-INTERCEPTOR-CONTINUATIONS.md)—which wraps one linear corridor around `await next()`—a microkernel **reifies** distinct lifecycle phases (`resolveId`, `load`, `transform`, `renderChunk`). That **orthogonality** lets Vite compile Vue, Svelte, MDX, and WebAssembly despite its core containing zero syntax rules for any of them.

---

## Interactive Patchbay: Snap Plugins Into a Frozen 4-Hook Bus

Toggle the four hardware patch modules ON or OFF below. Watch patch cables snap into the **frozen 14-line kernel bus** while a virtual `@/guide.mdx` module travels across all four stages—completely transforming behavior with `0` edits to kernel source!

```html preview title="Interactive Microkernel Patchbay — 4-Hook Immutable Bus & Snap-In Plugins"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-shell: #f8fafc;
    --bg-panel: #ffffff;
    --bg-slot: #f1f5f9;
    --fg-main: var(--docs-fg, #1e293b);
    --fg-head: var(--docs-heading, #0f172a);
    --fg-muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, rgba(15, 23, 42, 0.12));
    --p1: #0ea5e9;
    --p2: #8b5cf6;
    --p3: #10b981;
    --p4: #f59e0b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-shell: #121621;
      --bg-panel: #181e2c;
      --bg-slot: #1f273a;
      --fg-main: var(--docs-fg, #d7dbe6);
      --fg-head: var(--docs-heading, #f3f4f8);
      --fg-muted: var(--docs-muted, #949db0);
      --line: var(--docs-border, rgba(255, 255, 255, 0.11));
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-shell: #121621;
    --bg-panel: #181e2c;
    --bg-slot: #1f273a;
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

  .patchbay {
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--bg-shell);
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .hdr-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .kernel-lock {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 5px 10px;
    border-radius: 999px;
    background: rgba(16, 185, 129, 0.13);
    color: #10b981;
    border: 1px solid rgba(16, 185, 129, 0.35);
  }
  .led {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #10b981;
    box-shadow: 0 0 8px #10b981;
  }
  .pulse-btn {
    appearance: none;
    border: 1px solid var(--line);
    background: var(--bg-panel);
    color: var(--fg-head);
    padding: 5px 11px;
    border-radius: 8px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .pulse-btn:hover { border-color: #10b981; transform: translateY(-1px); }

  .plugin-rack {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 7px;
  }
  @media (max-width: 660px) {
    .plugin-rack { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .plug-btn {
    appearance: none;
    text-align: left;
    border: 1px solid var(--line);
    background: var(--bg-panel);
    border-radius: 10px;
    padding: 8px 9px;
    cursor: pointer;
    transition: all 0.16s ease;
    position: relative;
  }
  .plug-btn.off { opacity: 0.48; }
  .plug-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    margin-bottom: 3px;
  }
  .plug-name {
    font-size: 12px;
    font-weight: 700;
    color: var(--fg-head);
  }
  .plug-state {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 9.5px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
  }
  .plug-hook {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 10px;
    color: var(--fg-muted);
  }

  .bus-box {
    background: var(--bg-panel);
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 6px 8px;
  }
  .bus-svg {
    width: 100%;
    height: 128px;
    display: block;
  }

  .out-grid {
    display: grid;
    grid-template-columns: 1fr 1.15fr;
    gap: 9px;
  }
  @media (max-width: 660px) {
    .out-grid { grid-template-columns: 1fr; }
  }
  .log-box, .artifact-box {
    border-radius: 10px;
    padding: 9px 11px;
    background: #0d131f;
    border: 1px solid rgba(255, 255, 255, 0.09);
    color: #cbd5e1;
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 11px;
    line-height: 1.48;
  }
  .box-label {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #94a3b8;
    margin-bottom: 5px;
    display: flex;
    justify-content: space-between;
  }
  .log-line { margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ok { color: #34d399; }
  .warn { color: #fbbf24; }
  .dim { color: #64748b; }
  pre.art-pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
    color: #e2e8f0;
    font-family: inherit;
    font-size: 11px;
  }
</style>
</head>
<body>
<div class="patchbay">
  <div class="hdr-bar">
    <div class="kernel-lock">
      <span class="led"></span>
      <span>KERNEL BUS: 14 LOC FROZEN (0 DIFFS)</span>
    </div>
    <button type="button" class="pulse-btn" id="replayBtn">Send @/guide.mdx Across Bus</button>
  </div>

  <div class="plugin-rack" id="pluginRack"></div>

  <div class="bus-box">
    <svg class="bus-svg" viewBox="0 0 680 128" id="busSvg" aria-label="4-Hook Microkernel Patchbay Bus">
      <!-- Patch cables from top plugin slots into hook stations -->
      <path id="cab-alias" d="M 85 6 C 85 38, 105 38, 105 64" fill="none" stroke="#0ea5e9" stroke-width="2.4" />
      <path id="cab-mdx1"  d="M 255 6 C 255 38, 265 38, 265 64" fill="none" stroke="#8b5cf6" stroke-width="2.4" />
      <path id="cab-mdx2"  d="M 265 6 C 265 34, 425 34, 425 64" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-dasharray="4 3" />
      <path id="cab-ts"    d="M 425 6 C 425 36, 442 36, 442 64" fill="none" stroke="#10b981" stroke-width="2.4" />
      <path id="cab-min"   d="M 595 6 C 595 38, 590 38, 590 64" fill="none" stroke="#f59e0b" stroke-width="2.4" />

      <!-- Main Bus Rail -->
      <line x1="32" y1="84" x2="648" y2="84" stroke="currentColor" stroke-opacity="0.28" stroke-width="4" stroke-linecap="round" />

      <!-- 4 Hook Stations -->
      <g id="st-0">
        <rect x="48" y="64" width="118" height="40" rx="8" fill="var(--bg-slot)" stroke="#0ea5e9" stroke-width="1.8" />
        <text x="107" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">1. resolveId</text>
        <text x="107" y="95" text-anchor="middle" font-size="8.5" fill="#0ea5e9">bail (first hit)</text>
      </g>
      <g id="st-1">
        <rect x="208" y="64" width="118" height="40" rx="8" fill="var(--bg-slot)" stroke="#8b5cf6" stroke-width="1.8" />
        <text x="267" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">2. load</text>
        <text x="267" y="95" text-anchor="middle" font-size="8.5" fill="#8b5cf6">bail (virtual/fs)</text>
      </g>
      <g id="st-2">
        <rect x="368" y="64" width="130" height="40" rx="8" fill="var(--bg-slot)" stroke="#10b981" stroke-width="1.8" />
        <text x="433" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">3. transform</text>
        <text x="433" y="95" text-anchor="middle" font-size="8.5" fill="#10b981">waterfall pipe</text>
      </g>
      <g id="st-3">
        <rect x="530" y="64" width="122" height="40" rx="8" fill="var(--bg-slot)" stroke="#f59e0b" stroke-width="1.8" />
        <text x="591" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">4. renderChunk</text>
        <text x="591" y="95" text-anchor="middle" font-size="8.5" fill="#f59e0b">waterfall pipe</text>
      </g>

      <!-- Traveling Module Packet -->
      <circle id="modPacket" cx="32" cy="84" r="7" fill="#10b981" />
    </svg>
  </div>

  <div class="out-grid">
    <div class="log-box">
      <div class="box-label"><span>IoC Hook Dispatch Trace</span><span id="activeCount">4/4 tapped</span></div>
      <div id="logLines"></div>
    </div>
    <div class="artifact-box">
      <div class="box-label"><span>Output Chunk Artifact</span><span id="byteBadge">74 B</span></div>
      <pre class="art-pre" id="artPre"></pre>
    </div>
  </div>
</div>

<script>
(function() {
  var PLUGINS = [
    { id: 'alias', name: 'Alias Resolver', hook: 'tap: resolveId', color: '#0ea5e9', on: true },
    { id: 'mdx',   name: 'MDX Loader',     hook: 'tap: load+transform', color: '#8b5cf6', on: true },
    { id: 'ts',    name: 'TS Stripper',    hook: 'tap: transform', color: '#10b981', on: true },
    { id: 'min',   name: 'Terser Minify',  hook: 'tap: renderChunk', color: '#f59e0b', on: true }
  ];

  var rack = document.getElementById('pluginRack');
  var logLines = document.getElementById('logLines');
  var artPre = document.getElementById('artPre');
  var byteBadge = document.getElementById('byteBadge');
  var activeCount = document.getElementById('activeCount');
  var packet = document.getElementById('modPacket');
  var animId = 0;

  function isOn(id) {
    for (var i = 0; i < PLUGINS.length; i++) if (PLUGINS[i].id === id) return PLUGINS[i].on;
    return false;
  }

  function renderRack() {
    rack.innerHTML = '';
    var enabled = 0;
    PLUGINS.forEach(function(p) {
      if (p.on) enabled++;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'plug-btn' + (p.on ? '' : ' off');
      btn.style.borderColor = p.on ? p.color : '';
      btn.innerHTML =
        '<div class="plug-top">' +
          '<span class="plug-name">' + p.name + '</span>' +
          '<span class="plug-state" style="background:' + (p.on ? p.color : 'rgba(148,163,184,0.2)') + ';color:' + (p.on ? '#fff' : 'inherit') + '">' + (p.on ? 'ON' : 'OFF') + '</span>' +
        '</div>' +
        '<div class="plug-hook">' + p.hook + '</div>';
      btn.addEventListener('click', function() {
        p.on = !p.on;
        updateAll(true);
      });
      rack.appendChild(btn);
    });
    activeCount.textContent = enabled + '/4 plugins tapped';
  }

  function setCable(id, active) {
    var el = document.getElementById(id);
    el.setAttribute('stroke-opacity', active ? '0.95' : '0.12');
  }

  function runPipeline() {
    var logs = [];
    var id = '@/guide.mdx';

    if (isOn('alias')) {
      id = '/src/guide.mdx';
      logs.push('<div class="log-line"><span class="ok">[resolveId]</span> Alias → <code>/src/guide.mdx</code> (bail)</div>');
    } else {
      logs.push('<div class="log-line"><span class="warn">[resolveId]</span> No alias plugin; raw <code>@/guide.mdx</code></div>');
    }

    var code;
    if (isOn('mdx')) {
      code = 'export function Guide(props: { title: string }) {\n  return <h1>{props.title ?? "Hello IoC"}</h1>;\n}';
      logs.push('<div class="log-line"><span class="ok">[load]</span> MDX compiled markdown → typed TSX</div>');
    } else {
      code = '# Hello IoC\n\n<!-- Unparsed raw MDX: enable MDX Loader! -->';
      logs.push('<div class="log-line"><span class="warn">[load]</span> Fallback fs.readFile (raw markdown)</div>');
    }

    if (isOn('mdx') && isOn('ts')) {
      code = 'export function Guide(props) {\n  return h("h1", null, props.title ?? "Hello IoC");\n}';
      logs.push('<div class="log-line"><span class="ok">[transform]</span> Waterfall: JSX lowered → TS types stripped</div>');
    } else if (isOn('mdx') && !isOn('ts')) {
      logs.push('<div class="log-line"><span class="warn">[transform]</span> TS Stripper OFF: `: { title: string }` left in JS!</div>');
    } else {
      logs.push('<div class="log-line"><span class="dim">[transform]</span> 0 matching AST transforms ran</div>');
    }

    if (isOn('min') && isOn('mdx') && isOn('ts')) {
      code = 'export const Guide=p=>h("h1",0,p.title??"Hello IoC");';
      logs.push('<div class="log-line"><span class="ok">[renderChunk]</span> Terser compressed ESM chunk (-38%)</div>');
    } else if (isOn('min')) {
      code = code.replace(/\s+/g, ' ').trim();
      logs.push('<div class="log-line"><span class="warn">[renderChunk]</span> Whitespace collapsed on uncompiled source</div>');
    } else {
      logs.push('<div class="log-line"><span class="dim">[renderChunk]</span> Identity pass (unminified output)</div>');
    }

    logLines.innerHTML = logs.join('');
    artPre.textContent = code;
    byteBadge.textContent = code.length + ' B';
  }

  function animatePacket() {
    if (animId) cancelAnimationFrame(animId);
    var t0 = performance.now();
    var dur = 950;
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 2.4);
      var x = 32 + (646 - 32) * e;
      packet.setAttribute('cx', x.toFixed(1));
      var col = x < 185 ? '#0ea5e9' : x < 345 ? '#8b5cf6' : x < 515 ? '#10b981' : '#f59e0b';
      packet.setAttribute('fill', col);
      if (p < 1) animId = requestAnimationFrame(step);
    }
    animId = requestAnimationFrame(step);
  }

  function updateAll(animate) {
    renderRack();
    setCable('cab-alias', isOn('alias'));
    setCable('cab-mdx1', isOn('mdx'));
    setCable('cab-mdx2', isOn('mdx'));
    setCable('cab-ts', isOn('ts'));
    setCable('cab-min', isOn('min'));
    runPipeline();
    if (animate) animatePacket();
  }

  document.getElementById('replayBtn').addEventListener('click', function() {
    animatePacket();
  });

  updateAll(true);
})();
</script>
</body>
</html>
```

---

## Three Canonical Hook Dispatch Laws

Every microkernel—whether Webpack's `Tapable`, Rollup's `PluginDriver`, or `pytest`'s `pluggy`—routes plugin return values through three **irreducible** dispatch topologies:

<cards cols="3">
<card title="1. First (Bailout)" icon="bolt" badge="resolveId / load">

Plugins run in order until **one returns a non-null answer**, immediately claiming the module. Ideal for virtual files, path aliases, and cache hits.

</card>
<card title="2. Waterfall (Sequential Pipe)" icon="code" badge="transform / renderChunk">

Plugin $k$'s output becomes Plugin $k+1$'s input (`code₀ → code₁ → code₂`). Order is destiny: MDX must emit JSX before TypeScript strips types.

</card>
<card title="3. Parallel (Broadcast Fan-Out)" icon="globe" badge="buildStart / closeBundle">

Every registered plugin fires concurrently via `Promise.all()`. Return values are ignored; used for telemetry, asset copying, and warm-up caches.

</card>
</cards>

```mermaid
stateDiagram-v2
    direction LR
    [*] --> FirstBail: resolveId importee
    FirstBail --> WaterfallPipe: First non-null ID wins
    WaterfallPipe --> ParallelFanOut: Reduce code across transform hooks
    ParallelFanOut --> [*]: Promise.all closeBundle
```

---

## Under the Hood: A Complete Rollup / Tapable Kernel in 12 Lines

Strip away caching, source-map merging, and worker pools, and the **canonical** plugin microkernel **boils down to** three tiny loops:

<tabs>
<tab title="12-Line Microkernel">

```ts
export interface Plugin {
  name: string;
  resolveId?: (id: string) => string | null;
  transform?: (code: string, id: string) => string | null;
  buildEnd?: () => Promise<void>;
}

export const createKernel = (plugins: Plugin[]) => ({
  resolveFirst: (id: string) =>
    plugins.map((p) => p.resolveId?.(id)).find(Boolean) ?? id,
  runWaterfall: (code: string, id: string) =>
    plugins.reduce((acc, p) => p.transform?.(acc, id) ?? acc, code),
  runParallel: () => Promise.all(plugins.map((p) => p.buildEnd?.())),
});
```

</tab>
<tab title="Vite / Rollup Plugin">

```ts
export function virtualEnvPlugin(env: Record<string, string>): Plugin {
  const VIRTUAL_ID = '\0virtual:env';
  return {
    name: 'virtual-env',
    resolveId: (id) => (id === 'virtual:env' ? VIRTUAL_ID : null), // Bailout!
    transform: (code, id) =>
      id === VIRTUAL_ID ? `export default ${JSON.stringify(env)};` : null,
  };
}
```

</tab>
<tab title="ProseMirror / TipTap Plugin">

```ts
// Rich-text editors use the exact same microkernel!
const readOnlyGuard = new Plugin({
  filterTransaction(tr, state) {
    // Bailout hook: veto any document mutation while locked
    return isLocked(state) && tr.docChanged ? false : true;
  },
});
```

</tab>
</tabs>

---

## Where Microkernels Break in Production

**Inversion of control** buys radical extensibility, but three architectural failure modes can still make builds and editors **grind to a halt**:

- **Hidden Ordering Coupling**: Two plugins claiming to be independent secretly depend on running before one another (`enforce: 'pre' | 'post'`), sparking a **combinatorial explosion** of fragile config orderings.
- **Shared Mutable Context**: When plugins mutate shared AST metadata **out of lockstep** instead of returning fresh values down a waterfall, caching breaks **determinism** and incremental rebuilds go stale.
- **Over-Granular Hook Chat**: Firing JavaScript hooks per AST token across millions of nodes destroys native Rust/Go bundler speed (`Rolldown`, `esbuild`), which is why modern Rust-core kernels expose declarative regex filters (`filter: { id: /\.mdx$/ }`) so the host skips cross-FFI calls unless a plugin truly matches.

Return to [Learn Four Skeletons, X-Ray Four Thousand Libraries](./00-README.md) or continue to [Declarative Schemas, ASTs & Compilers in Disguise](./03-DECLARATIVE-SCHEMAS-ASTS-AND-COMPILERS-IN-DISGUISE.md) and [Pub/Sub, Observables, Streams & Backpressure](./04-PUBSUB-OBSERVABLES-STREAMS-AND-BACKPRESSURE.md).
