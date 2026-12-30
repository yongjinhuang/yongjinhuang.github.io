# Learn Four Skeletons, X-Ray Four Thousand Libraries

> [!IMPORTANT] Mental Model Thesis
> Package registries host millions of libraries, yet almost every runtime tool in modern software **boils down to** one of four **irreducible** control-flow skeletons. Stop memorizing **ephemeral** API syntax—once you **peel back** the marketing skin and spot which skeleton sits **under the hood**, an unfamiliar 50,000-line dependency collapses into a ten-line **invariant** you already own.

## Why Framework Churn Exhausts Syntax-First Engineers

Every quarter, a new web router, ORM, bundler, or AI orchestration SDK trends on GitHub. To an engineer who learns libraries from the outside in—memorizing option flags, helper names, and configuration recipes—the ecosystem feels like an endless **combinatorial explosion**.

To a systems thinker, new libraries rarely invent new physics. Instead, they **masquerade as** novel paradigms while re-implementing one of four **canonical** skeletons with fresher ergonomics or stricter types. When a production bug strikes or an abstraction leaks, documentation stops helping; only your mental model of the underlying execution topology tells you where state lives, who owns the call stack, and where the **escape hatch** hides.

---

## Interactive X-Ray: 12 Popular Libraries, 4 Canonical Skeletons

Click any library pill below to fire the X-ray scanner. Watch 50,000 lines of package machinery snap into its **isomorphic** archetype and inspect the exact 10-line micro-implementation driving it **under the hood**.

```html preview title="The Library X-Ray Matcher — Interactive Archetype Classifier"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-panel: #ffffff;
    --bg-code: #0f172a;
    --fg-main: var(--docs-fg, #1e293b);
    --fg-head: var(--docs-heading, #0f172a);
    --fg-muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, rgba(15, 23, 42, 0.12));
    --accent: var(--docs-accent, #0ea5e9);
    --pill-bg: #f1f5f9;
    --pill-hover: #e2e8f0;
    --c-onion: #0ea5e9;
    --c-kernel: #10b981;
    --c-ast: #8b5cf6;
    --c-stream: #f59e0b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #131722;
      --bg-panel: #191f2e;
      --bg-code: #0b0f17;
      --fg-main: var(--docs-fg, #d7dbe6);
      --fg-head: var(--docs-heading, #f3f4f8);
      --fg-muted: var(--docs-muted, #949db0);
      --line: var(--docs-border, rgba(255, 255, 255, 0.11));
      --pill-bg: #1e2638;
      --pill-hover: #28324a;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #131722;
    --bg-panel: #191f2e;
    --bg-code: #0b0f17;
    --fg-main: var(--docs-fg, #d7dbe6);
    --fg-head: var(--docs-heading, #f3f4f8);
    --fg-muted: var(--docs-muted, #949db0);
    --line: var(--docs-border, rgba(255, 255, 255, 0.11));
    --pill-bg: #1e2638;
    --pill-hover: #28324a;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 8px;
  }

  .xray-shell {
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--bg-card);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .top-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .top-title {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--fg-muted);
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .scan-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--c-onion);
    box-shadow: 0 0 10px var(--c-onion);
    animation: pulseDot 1.8s infinite ease-in-out;
  }
  @keyframes pulseDot {
    0%, 100% { transform: scale(0.9); opacity: 0.7; }
    50% { transform: scale(1.25); opacity: 1; }
  }

  .pill-rack {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
  }
  @media (max-width: 680px) {
    .pill-rack { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  .lib-pill {
    appearance: none;
    border: 1px solid var(--line);
    background: var(--pill-bg);
    color: var(--fg-main);
    border-radius: 8px;
    padding: 6px 8px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.16s ease;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .lib-pill:hover {
    background: var(--pill-hover);
    transform: translateY(-1px);
  }
  .lib-pill.active {
    color: #fff;
    border-color: transparent;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
  }

  .skeleton-row {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  @media (max-width: 680px) {
    .skeleton-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .skel-card {
    border: 1px solid var(--line);
    background: var(--bg-panel);
    border-radius: 10px;
    padding: 9px 10px;
    position: relative;
    transition: all 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    opacity: 0.52;
  }
  .skel-card.matched {
    opacity: 1;
    transform: translateY(-2px);
  }
  .skel-num {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", monospace;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 3px;
  }
  .skel-name {
    font-size: 12.5px;
    font-weight: 700;
    color: var(--fg-head);
    line-height: 1.25;
  }
  .skel-sub {
    font-size: 11px;
    color: var(--fg-muted);
    margin-top: 3px;
  }

  .inspector {
    display: grid;
    grid-template-columns: 230px minmax(0, 1fr);
    gap: 10px;
    align-items: stretch;
  }
  @media (max-width: 680px) {
    .inspector { grid-template-columns: 1fr; }
  }

  .viz-box {
    border: 1px solid var(--line);
    background: var(--bg-panel);
    border-radius: 10px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    position: relative;
    overflow: hidden;
  }
  .viz-scanline {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, transparent 0%, rgba(56, 189, 248, 0.13) 50%, transparent 100%);
    height: 45%;
    pointer-events: none;
    animation: scanSweep 2.4s linear infinite;
  }
  @keyframes scanSweep {
    0% { transform: translateY(-100%); }
    100% { transform: translateY(240%); }
  }
  .viz-svg {
    width: 100%;
    height: 128px;
    display: block;
  }
  .stat-strip {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 11.5px;
    border-top: 1px dashed var(--line);
    padding-top: 7px;
  }
  .stat-row {
    display: flex;
    justify-content: space-between;
    gap: 6px;
  }
  .stat-k { color: var(--fg-muted); }
  .stat-v {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-weight: 700;
    color: var(--fg-head);
    font-size: 11px;
  }

  .code-box {
    border-radius: 10px;
    background: var(--bg-code);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #e2e8f0;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    overflow: hidden;
  }
  .code-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.09);
    padding-bottom: 6px;
  }
  .code-title {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 11.5px;
    font-weight: 700;
    color: #f8fafc;
  }
  .loc-badge {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 10.5px;
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.09);
    color: #93c5fd;
  }
  pre {
    margin: 0;
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    font-size: 11.5px;
    line-height: 1.48;
    overflow-x: auto;
    color: #cbd5e1;
  }
  .kw { color: #c084fc; }
  .fn { color: #38bdf8; }
  .cm { color: #64748b; font-style: italic; }
  .st { color: #34d399; }

  .xray-note {
    font-size: 11.5px;
    line-height: 1.45;
    color: #94a3b8;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    padding-top: 6px;
  }
  .xray-note strong { color: #f1f5f9; }

  @keyframes dashFlow {
    to { stroke-dashoffset: -24; }
  }
  .flow-anim {
    stroke-dasharray: 5 3;
    animation: dashFlow 0.9s linear infinite;
  }
  @keyframes ringPulse {
    0%, 100% { stroke-opacity: 0.45; }
    50% { stroke-opacity: 1; }
  }
  .ring-anim { animation: ringPulse 1.6s ease-in-out infinite; }
</style>
</head>
<body>
<div class="xray-shell">
  <div class="top-header">
    <div class="top-title">
      <span class="scan-dot" id="scanDot"></span>
      <span>Select any NPM / Python package to X-ray its irreducible skeleton</span>
    </div>
    <span style="font-size:11px;color:var(--fg-muted);font-family:ui-monospace,monospace;" id="matchTag">SKELETON #1 // ONION</span>
  </div>

  <div class="pill-rack" id="pillRack"></div>

  <div class="skeleton-row" id="skelRow">
    <div class="skel-card" data-skel="onion">
      <div class="skel-num" style="color:var(--c-onion)">Skeleton 01</div>
      <div class="skel-name">Onion Continuation</div>
      <div class="skel-sub">Inbound &amp; unwind <code>next()</code> stack</div>
    </div>
    <div class="skel-card" data-skel="kernel">
      <div class="skel-num" style="color:var(--c-kernel)">Skeleton 02</div>
      <div class="skel-name">Microkernel + Hooks</div>
      <div class="skel-sub">Frozen bus + tapped IoC plugins</div>
    </div>
    <div class="skel-card" data-skel="ast">
      <div class="skel-num" style="color:var(--c-ast)">Skeleton 03</div>
      <div class="skel-name">Schema / AST Compiler</div>
      <div class="skel-sub">Declarative IR lowered to target</div>
    </div>
    <div class="skel-card" data-skel="stream">
      <div class="skel-num" style="color:var(--c-stream)">Skeleton 04</div>
      <div class="skel-name">Push / Pull Stream Pipe</div>
      <div class="skel-sub">Chunked operators + backpressure</div>
    </div>
  </div>

  <div class="inspector">
    <div class="viz-box">
      <div class="viz-scanline" id="scanBeam"></div>
      <svg class="viz-svg" viewBox="0 0 210 124" id="vizSvg" aria-label="Archetype topology diagram"></svg>
      <div class="stat-strip">
        <div class="stat-row"><span class="stat-k">Package Skin</span><span class="stat-v" id="statSkin">~18k LOC</span></div>
        <div class="stat-row"><span class="stat-k">Core Noun</span><span class="stat-v" id="statNoun">ctx + next()</span></div>
        <div class="stat-row"><span class="stat-k">Control Owner</span><span class="stat-v" id="statOwner">Nested Stack</span></div>
      </div>
    </div>

    <div class="code-box">
      <div class="code-head">
        <span class="code-title" id="codeTitle">Express / Koa — 10-Line Core</span>
        <span class="loc-badge" id="locBadge">50,000 LOC → 9 LOC</span>
      </div>
      <pre id="codePre"></pre>
      <div class="xray-note" id="xrayNote"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var COLORS = {
    onion: '#0ea5e9',
    kernel: '#10b981',
    ast: '#8b5cf6',
    stream: '#f59e0b'
  };

  var LIBS = [
    {
      name: 'Express/Koa',
      skel: 'onion',
      skin: '~14k LOC + ecosystem',
      noun: '(ctx, next) => Promise',
      owner: 'Continuation Stack',
      ratio: '14,000 LOC → 8 LOC',
      code: [
        '<span class="kw">const</span> <span class="fn">compose</span> = (mws) =&gt; (ctx) =&gt; {',
        '  <span class="kw">const</span> <span class="fn">dispatch</span> = (i) =&gt; mws[i]',
        '    ? mws[i](ctx, () =&gt; <span class="fn">dispatch</span>(i + 1))',
        '    : Promise.<span class="fn">resolve</span>();',
        '  <span class="kw">return</span> <span class="fn">dispatch</span>(0);',
        '};',
        '<span class="cm">// Every .use(auth), .use(cors), .use(timer)</span>',
        '<span class="cm">// is just one ring around await next()!</span>'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> Missing <code>await</code> before <code>next()</code> unwinds outer rings prematurely while inner DB queries are still in flight.'
    },
    {
      name: 'FastAPI',
      skel: 'onion',
      skin: '~38k LOC (Starlette+DI)',
      noun: 'ASGI scope + yield dep',
      owner: 'Generator Unwind',
      ratio: '38,000 LOC → 9 LOC',
      code: [
        '<span class="kw">async def</span> <span class="fn">run_dep</span>(dep_gen, req, handler):',
        '    resource = <span class="kw">await</span> <span class="fn">anext</span>(dep_gen)  <span class="cm"># pre-yield</span>',
        '    <span class="kw">try</span>:',
        '        <span class="kw">return await</span> <span class="fn">handler</span>(req, resource)',
        '    <span class="kw">finally</span>:',
        '        <span class="kw">await</span> dep_gen.<span class="fn">aclose</span>()       <span class="cm"># post-yield</span>',
        '<span class="cm"># Depends(get_db) with yield IS an onion ring!</span>'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> FastAPI <code>Depends()</code> with <code>yield</code> and Starlette ASGI middleware are isomorphic Russian-doll continuations.'
    },
    {
      name: 'Axios',
      skel: 'onion',
      skin: '~11k LOC HTTP client',
      noun: 'Promise [req, dispatch, res]',
      owner: 'Interceptor Chain',
      ratio: '11,000 LOC → 8 LOC',
      code: [
        '<span class="kw">const</span> chain = [...reqFns, <span class="fn">fetchAdapter</span>, ...resFns];',
        '<span class="kw">let</span> p = Promise.<span class="fn">resolve</span>(initialConfig);',
        '<span class="kw">for</span> (<span class="kw">const</span> [onOk, onErr] <span class="kw">of</span> chain) {',
        '  p = p.<span class="fn">then</span>(onOk, onErr);',
        '}',
        '<span class="kw">return</span> p; <span class="cm">// Request peel-in → HTTP → Response unwind</span>'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> Request interceptors prepend to the front of the chain; response interceptors append to the back around the transport call.'
    },
    {
      name: 'Vite',
      skel: 'kernel',
      skin: '~46k LOC + Rollup bus',
      noun: 'Hook Bus (id → code)',
      owner: 'IoC Plugin Container',
      ratio: '46,000 LOC → 10 LOC',
      code: [
        '<span class="kw">class</span> <span class="fn">PluginContainer</span> {',
        '  <span class="fn">resolveId</span>(id) { <span class="kw">return</span> <span class="fn">firstNonNull</span>(plugins, <span class="st">"resolveId"</span>, id); }',
        '  <span class="fn">load</span>(id)      { <span class="kw">return</span> <span class="fn">firstNonNull</span>(plugins, <span class="st">"load"</span>, id); }',
        '  <span class="fn">transform</span>(code, id) {',
        '    <span class="kw">return</span> plugins.<span class="fn">reduce</span>((c, p) =&gt; p.<span class="fn">transform</span>?.(c, id) ?? c, code);',
        '  }',
        '}'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> Vite core knows zero Vue, React, or MDX syntax—it freezes 4 lifecycle milestones and lets plugins supply all semantics.'
    },
    {
      name: 'Webpack',
      skel: 'kernel',
      skin: '~95k LOC + Tapable',
      noun: 'Compiler.hooks.tap()',
      owner: 'Tapable Lifecycle',
      ratio: '95,000 LOC → 9 LOC',
      code: [
        '<span class="kw">const</span> hooks = { make: [], seal: [], emit: [] };',
        '<span class="kw">const</span> <span class="fn">tap</span>  = (stage, fn) =&gt; hooks[stage].<span class="fn">push</span>(fn);',
        '<span class="kw">const</span> <span class="fn">call</span> = <span class="kw">async</span> (stage, compilation) =&gt; {',
        '  <span class="kw">for</span> (<span class="kw">const</span> fn <span class="kw">of</span> hooks[stage]) <span class="kw">await</span> <span class="fn">fn</span>(compilation);',
        '};',
        '<span class="cm">// Webpack itself is 80% internal plugins on its own bus!</span>'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> Even Webpack’s built-in entry and chunk graph logic are registered as Tapable plugins on the same microkernel.'
    },
    {
      name: 'TipTap',
      skel: 'kernel',
      skin: '~52k LOC (ProseMirror)',
      noun: 'Transaction → EditorState',
      owner: 'Extension Hook Loop',
      ratio: '52,000 LOC → 9 LOC',
      code: [
        '<span class="kw">function</span> <span class="fn">dispatch</span>(tr) {',
        '  <span class="kw">if</span> (plugins.<span class="fn">some</span>(p =&gt; p.<span class="fn">filterTransaction</span>?.(tr) === <span class="kw">false</span>)) <span class="kw">return</span>;',
        '  state = state.<span class="fn">apply</span>(tr);',
        '  plugins.<span class="fn">forEach</span>(p =&gt; p.<span class="fn">appendTransaction</span>?.(tr, state));',
        '  view.<span class="fn">updateState</span>(state);',
        '}'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> Bold, tables, slash menus, and Yjs CRDT sync never touch editor core—they tap transaction and decoration hooks.'
    },
    {
      name: 'Zod',
      skel: 'ast',
      skin: '~24k LOC schema lib',
      noun: 'ZodDef AST Node',
      owner: 'Recursive AST Evaluator',
      ratio: '24,000 LOC → 9 LOC',
      code: [
        '<span class="kw">const</span> zObj = (shape) =&gt; ({ kind: <span class="st">"object"</span>, shape });',
        '<span class="kw">function</span> <span class="fn">parse</span>(ast, val, path = []) {',
        '  <span class="kw">if</span> (ast.kind === <span class="st">"string"</span>) <span class="kw">return typeof</span> val === <span class="st">"string"</span>;',
        '  <span class="kw">return</span> Object.<span class="fn">entries</span>(ast.shape)',
        '    .<span class="fn">every</span>(([k, child]) =&gt; <span class="fn">parse</span>(child, val?.[k], [...path, k]));',
        '} <span class="cm">// One AST → validator + TS type + JSON Schema!</span>'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> <code>z.object()</code> does zero validation when defined—it builds an immutable AST node later walked by parsers or OpenAPI emitters.'
    },
    {
      name: 'Prisma',
      skel: 'ast',
      skin: '~180k LOC Rust+TS ORM',
      noun: 'DMMF Schema + Query AST',
      owner: 'IR → SQL Lowering Pass',
      ratio: '180,000 LOC → 9 LOC',
      code: [
        '<span class="cm">// 1. Build-time: schema.prisma → DMMF AST → .d.ts types</span>',
        '<span class="cm">// 2. Runtime: nested JSON query → SQL AST → parameterized SQL</span>',
        '<span class="kw">function</span> <span class="fn">lowerSelect</span>(ir) {',
        '  <span class="kw">const</span> cols = Object.<span class="fn">keys</span>(ir.select).<span class="fn">join</span>(<span class="st">", "</span>);',
        '  <span class="kw">return</span> { sql: <span class="st">`SELECT ${cols} FROM ${ir.model} WHERE id = $1`</span> };',
        '}'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> ORMs leak when complex joins outgrow the Query IR; always keep a raw parameterized SQL escape hatch.'
    },
    {
      name: 'Tailwind',
      skel: 'ast',
      skin: '~32k LOC Oxide/Rust+CSS',
      noun: 'Token Candidate → CSS AST',
      owner: 'Scanner + AST Emitter',
      ratio: '32,000 LOC → 9 LOC',
      code: [
        '<span class="kw">function</span> <span class="fn">compileClasses</span>(sourceFiles, themeMap) {',
        '  <span class="kw">const</span> tokens = <span class="fn">scanClassCandidates</span>(sourceFiles);',
        '  <span class="kw">return</span> tokens.<span class="fn">flatMap</span>(tok =&gt; {',
        '    <span class="kw">const</span> [variant, util] = <span class="fn">parseToken</span>(tok);',
        '    <span class="kw">return</span> <span class="fn">emitCssAstRule</span>(variant, themeMap[util]);',
        '  });',
        '}'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> Tailwind is not a giant stylesheet—it is an on-demand compiler lowering scanned utility tokens into minimal CSS AST rules.'
    },
    {
      name: 'RxJS',
      skel: 'stream',
      skin: '~42k LOC reactive lib',
      noun: 'Observer { next, error, complete }',
      owner: 'Push Subscription Pipe',
      ratio: '42,000 LOC → 9 LOC',
      code: [
        '<span class="kw">const</span> <span class="fn">Observable</span> = (subscribe) =&gt; ({',
        '  subscribe,',
        '  <span class="fn">pipe</span>(...ops) { <span class="kw">return</span> ops.<span class="fn">reduce</span>((src, op) =&gt; <span class="fn">op</span>(src), <span class="kw">this</span>); }',
        '});',
        '<span class="kw">const</span> <span class="fn">map</span> = (fn) =&gt; (src) =&gt; <span class="fn">Observable</span>(obs =&gt;',
        '  src.<span class="fn">subscribe</span>({ ...obs, <span class="fn">next</span>: x =&gt; obs.<span class="fn">next</span>(<span class="fn">fn</span>(x)) })',
        ');'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> An Observable is just a lazy function that takes an Observer and returns a teardown closure—nothing runs until <code>subscribe()</code>.'
    },
    {
      name: 'Node Streams',
      skel: 'stream',
      skin: '~22k LOC C++/JS runtime',
      noun: 'Uint8Array + highWaterMark',
      owner: 'Backpressure Signal',
      ratio: '22,000 LOC → 9 LOC',
      code: [
        '<span class="kw">async function</span> <span class="fn">pipeWithBackpressure</span>(src, dest) {',
        '  <span class="kw">for await</span> (<span class="kw">const</span> chunk <span class="kw">of</span> src) {',
        '    <span class="kw">const</span> canContinue = dest.<span class="fn">write</span>(chunk);',
        '    <span class="kw">if</span> (!canContinue) <span class="kw">await</span> <span class="fn">once</span>(dest, <span class="st">"drain"</span>);',
        '  }',
        '  dest.<span class="fn">end</span>();',
        '}'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> Ignoring <code>write() === false</code> breaks backpressure, buffering gigabytes in heap until RSS explodes with OOM.'
    },
    {
      name: 'LangChain',
      skel: 'stream',
      skin: '~160k LOC LCEL SDK',
      noun: 'Runnable<In, AsyncIter<Out>>',
      owner: 'AsyncGenerator Pipe',
      ratio: '160,000 LOC → 8 LOC',
      code: [
        '<span class="kw">const</span> <span class="fn">pipeRunnable</span> = (a, b) =&gt; ({',
        '  <span class="kw">async</span> *<span class="fn">stream</span>(input, cfg) {',
        '    <span class="kw">for await</span> (<span class="kw">const</span> tok <span class="kw">of</span> a.<span class="fn">stream</span>(input, cfg)) {',
        '      <span class="kw">yield</span>* b.<span class="fn">stream</span>(tok, cfg);',
        '    }',
        '  }',
        '});'
      ],
      note: '<strong>X-Ray Diagnosis:</strong> Strip away 500 wrapper classes and <code>prompt | llm | parser</code> is just composed async generators streaming token chunks.'
    }
  ];

  var SVGS = {
    onion: function(c) {
      return '<circle cx="105" cy="62" r="52" fill="none" stroke="' + c + '" stroke-width="2" class="ring-anim"/>' +
        '<circle cx="105" cy="62" r="36" fill="none" stroke="' + c + '" stroke-width="2" stroke-opacity="0.75"/>' +
        '<circle cx="105" cy="62" r="19" fill="' + c + '" fill-opacity="0.18" stroke="' + c + '" stroke-width="2"/>' +
        '<path d="M 16 48 L 88 57" stroke="' + c + '" stroke-width="2.2" class="flow-anim"/>' +
        '<path d="M 88 67 L 16 76" stroke="#38bdf8" stroke-width="2.2" class="flow-anim"/>' +
        '<text x="105" y="65" text-anchor="middle" font-size="9.5" font-weight="700" fill="currentColor">CORE</text>' +
        '<text x="20" y="41" font-size="8.5" fill="currentColor" opacity="0.75">in →</text>' +
        '<text x="20" y="89" font-size="8.5" fill="currentColor" opacity="0.75">← out</text>';
    },
    kernel: function(c) {
      return '<rect x="20" y="50" width="170" height="24" rx="6" fill="' + c + '" fill-opacity="0.16" stroke="' + c + '" stroke-width="2"/>' +
        '<text x="105" y="65" text-anchor="middle" font-size="9.5" font-weight="700" fill="currentColor">FROZEN KERNEL BUS</text>' +
        '<rect x="26" y="12" width="44" height="22" rx="5" fill="none" stroke="' + c + '" stroke-width="1.6"/>' +
        '<rect x="83" y="12" width="44" height="22" rx="5" fill="none" stroke="' + c + '" stroke-width="1.6"/>' +
        '<rect x="140" y="12" width="44" height="22" rx="5" fill="none" stroke="' + c + '" stroke-width="1.6"/>' +
        '<line x1="48" y1="34" x2="48" y2="50" stroke="' + c + '" stroke-width="2" class="flow-anim"/>' +
        '<line x1="105" y1="34" x2="105" y2="50" stroke="' + c + '" stroke-width="2" class="flow-anim"/>' +
        '<line x1="162" y1="34" x2="162" y2="50" stroke="' + c + '" stroke-width="2" class="flow-anim"/>' +
        '<text x="48" y="26" text-anchor="middle" font-size="8" fill="currentColor">Plugin A</text>' +
        '<text x="105" y="26" text-anchor="middle" font-size="8" fill="currentColor">Plugin B</text>' +
        '<text x="162" y="26" text-anchor="middle" font-size="8" fill="currentColor">Plugin C</text>' +
        '<text x="105" y="98" text-anchor="middle" font-size="8.5" fill="currentColor" opacity="0.75">Kernel calls hooks (IoC)</text>';
    },
    ast: function(c) {
      return '<rect x="14" y="45" width="48" height="32" rx="6" fill="none" stroke="' + c + '" stroke-width="1.8"/>' +
        '<text x="38" y="64" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor">Schema</text>' +
        '<circle cx="105" cy="36" r="11" fill="' + c + '" fill-opacity="0.2" stroke="' + c + '" stroke-width="1.8"/>' +
        '<circle cx="85" cy="78" r="10" fill="none" stroke="' + c + '" stroke-width="1.6"/>' +
        '<circle cx="125" cy="78" r="10" fill="none" stroke="' + c + '" stroke-width="1.6"/>' +
        '<line x1="99" y1="46" x2="89" y2="68" stroke="' + c + '" stroke-width="1.6"/>' +
        '<line x1="111" y1="46" x2="121" y2="68" stroke="' + c + '" stroke-width="1.6"/>' +
        '<line x1="62" y1="61" x2="90" y2="42" stroke="' + c + '" stroke-width="1.8" class="flow-anim"/>' +
        '<line x1="136" y1="74" x2="156" y2="56" stroke="' + c + '" stroke-width="1.8" class="flow-anim"/>' +
        '<rect x="156" y="45" width="42" height="32" rx="6" fill="' + c + '" fill-opacity="0.16" stroke="' + c + '" stroke-width="1.8"/>' +
        '<text x="177" y="64" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor">SQL/JS</text>' +
        '<text x="105" y="39" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor">AST</text>';
    },
    stream: function(c) {
      return '<rect x="14" y="48" width="40" height="28" rx="6" fill="none" stroke="' + c + '" stroke-width="1.8"/>' +
        '<rect x="85" y="48" width="40" height="28" rx="6" fill="' + c + '" fill-opacity="0.18" stroke="' + c + '" stroke-width="1.8"/>' +
        '<rect x="156" y="48" width="40" height="28" rx="6" fill="none" stroke="' + c + '" stroke-width="1.8"/>' +
        '<line x1="54" y1="58" x2="85" y2="58" stroke="' + c + '" stroke-width="2.2" class="flow-anim"/>' +
        '<line x1="125" y1="58" x2="156" y2="58" stroke="' + c + '" stroke-width="2.2" class="flow-anim"/>' +
        '<line x1="156" y1="68" x2="54" y2="68" stroke="#f43f5e" stroke-width="1.4" stroke-dasharray="3 3"/>' +
        '<text x="34" y="65" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor">Source</text>' +
        '<text x="105" y="65" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor">map()</text>' +
        '<text x="176" y="65" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor">Sink</text>' +
        '<text x="105" y="94" text-anchor="middle" font-size="8" fill="#f43f5e">← backpressure / drain</text>';
    }
  };

  var rack = document.getElementById('pillRack');
  var skelCards = document.querySelectorAll('.skel-card');
  var vizSvg = document.getElementById('vizSvg');
  var statSkin = document.getElementById('statSkin');
  var statNoun = document.getElementById('statNoun');
  var statOwner = document.getElementById('statOwner');
  var codeTitle = document.getElementById('codeTitle');
  var locBadge = document.getElementById('locBadge');
  var codePre = document.getElementById('codePre');
  var xrayNote = document.getElementById('xrayNote');
  var scanDot = document.getElementById('scanDot');
  var matchTag = document.getElementById('matchTag');

  var SKEL_LABELS = {
    onion: 'SKELETON #1 // ONION CONTINUATION',
    kernel: 'SKELETON #2 // MICROKERNEL + HOOKS',
    ast: 'SKELETON #3 // SCHEMA / AST COMPILER',
    stream: 'SKELETON #4 // STREAM PIPE'
  };

  function selectLib(idx) {
    var item = LIBS[idx];
    var col = COLORS[item.skel];
    var pills = rack.querySelectorAll('.lib-pill');
    pills.forEach(function(btn, i) {
      if (i === idx) {
        btn.classList.add('active');
        btn.style.background = col;
      } else {
        btn.classList.remove('active');
        btn.style.background = '';
      }
    });

    skelCards.forEach(function(card) {
      var matched = card.getAttribute('data-skel') === item.skel;
      card.classList.toggle('matched', matched);
      card.style.borderColor = matched ? col : '';
      card.style.boxShadow = matched ? '0 0 0 1px ' + col + ' inset' : '';
    });

    scanDot.style.background = col;
    scanDot.style.boxShadow = '0 0 10px ' + col;
    matchTag.textContent = SKEL_LABELS[item.skel];
    matchTag.style.color = col;

    vizSvg.innerHTML = SVGS[item.skel](col);
    statSkin.textContent = item.skin;
    statNoun.textContent = item.noun;
    statOwner.textContent = item.owner;
    codeTitle.textContent = item.name + ' — Canonical Core';
    locBadge.textContent = item.ratio;
    codePre.innerHTML = item.code.join('\n');
    xrayNote.innerHTML = item.note;
  }

  LIBS.forEach(function(lib, idx) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'lib-pill';
    b.textContent = lib.name;
    b.addEventListener('click', function() { selectLib(idx); });
    rack.appendChild(b);
  });

  selectLib(0);
})();
</script>
</body>
</html>
```

---

## Mapping the Landscape: Control Direction vs. Execution Phase

Two **orthogonal** questions classify almost any library in ten seconds:

1. **Who holds the steering wheel?** Do *you* invoke library functions directly, or do you register callbacks and surrender control to an **inversion of control** host?
2. **When does the work happen?** Does the library **amortize** work up front by lowering a declarative schema/AST at build time, or does it route live packets and chunks at runtime?

```html preview title="Library Skeletons by Control Direction and Execution Phase"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Library Skeletons by Control Direction and Execution Phase</title>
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
    svg { width: 100%; min-width: 960px; display: block; }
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
    <p class="eyebrow">Quadrant · Mental Model</p>
    <h1>Library Skeletons by Control Direction and Execution Phase</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Library Skeletons by Control Direction and Execution Phase</title>
        <desc id="00-readme-0-0-desc">Quadrant diagram for Library Skeletons by Control Direction and Execution Phase illustrating relationships across Vite, Webpack, Tailwind, Zod and 8 related components.</desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="160" y="76" width="640" height="408" rx="6" fill="rgba(45,49,66,0.015)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <line class="dd-line-muted" x1="160" y1="280" x2="800" y2="280" stroke="#2d3142" stroke-width="1" marker-end="url(#00-readme-0-0-arrow)"/>
        <line class="dd-line-muted" x1="480" y1="484" x2="480" y2="76" stroke="#2d3142" stroke-width="1" marker-end="url(#00-readme-0-0-arrow)"/>
        <text class="dd-txt-ink" x="480" y="62" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.18em">TIME</text>
        <text class="dd-txt-ink" x="480" y="506" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.18em">FLOW</text>
        <text class="dd-txt-ink" x="146" y="284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.18em">LEFT</text>
        <text class="dd-txt-ink" x="814" y="284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.18em">DRIVEN</text>
        <text class="dd-txt-soft" x="786" y="96" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.14em">COMPILER MICROKERNELS</text>
        <text class="dd-txt-soft" x="174" y="96" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.14em">SCHEMA AND AST COMPIL…</text>
        <text class="dd-txt-soft" x="174" y="472" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.14em">STREAM AND PIPE ENGIN…</text>
        <text class="dd-txt-soft" x="786" y="472" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.14em">ONION CONTINUATIONS</text>
        <circle class="dd-txt-accent" cx="679" cy="167" r="6" fill="#bf4520"/>
        <rect class="dd-mask" x="685" y="160" width="36" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="689" y="171" fill="#bf4520" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Vite</text>
        <circle class="dd-filled-dia" cx="702" cy="188" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="708" y="181" width="56" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="712" y="192" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Webpack</text>
        <circle class="dd-filled-dia" cx="562" cy="146" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="568" y="139" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="572" y="150" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Tailwind</text>
        <circle class="dd-filled-dia" cx="316" cy="181" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="322" y="174" width="28" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="326" y="185" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Zod</text>
        <circle class="dd-filled-dia" cx="363" cy="153" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="369" y="146" width="48" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="373" y="157" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Prisma</text>
        <circle class="dd-filled-dia" cx="632" cy="329" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="638" y="322" width="48" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="642" y="333" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">TipTap</text>
        <circle class="dd-filled-dia" cx="644" cy="379" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="650" y="372" width="104" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="654" y="383" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Express and Koa</text>
        <circle class="dd-filled-dia" cx="608" cy="350" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="614" y="343" width="56" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="618" y="354" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">FastAPI</text>
        <circle class="dd-filled-dia" cx="527" cy="393" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="533" y="386" width="40" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="537" y="397" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Axios</text>
        <circle class="dd-filled-dia" cx="340" cy="372" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="346" y="365" width="36" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="350" y="376" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">RxJS</text>
        <circle class="dd-filled-dia" cx="293" cy="400" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="299" y="393" width="84" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="303" y="404" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Node Streams</text>
        <circle class="dd-filled-dia" cx="392" cy="357" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="398" y="350" width="68" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="402" y="361" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">LangChain</text>
        <line class="dd-rule" x1="40" y1="540" x2="920" y2="540" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="556" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-txt-accent" cx="46" cy="574" r="5" fill="#bf4520"/>
        <text class="dd-txt-muted" x="58" y="578" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline priority</text>
        <circle class="dd-filled-dia" cx="186" cy="574" r="4.5" fill="#2d3142"/>
        <text class="dd-txt-muted" x="198" y="578" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Evaluated option</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Side-by-Side: The Four Canonical Skeletons

| Skeleton | Core Data Unit | Control-Flow Invariant | Where Bugs Hide |
| :--- | :--- | :--- | :--- |
| **1. Onion Continuation** | Mutable `ctx` or `(req, res)` | Nested `await next()` dives in FIFO and unwinds LIFO on the call stack | Un-awaited `next()`, double `next()`, swallowed exceptions |
| **2. Microkernel + Hooks** | Lifecycle event / module graph | Frozen host bus invokes tapped plugins (`bail`, `waterfall`, `parallel`) | Implicit plugin order coupling and shared mutable hook state |
| **3. Schema / AST Compiler** | Declarative tree (`AST` / `IR`) | **Reify** intent as data once; walk the tree to validate, type, or emit code | **Leaky abstraction** when target queries exceed IR expressiveness |
| **4. Push / Pull Stream** | Bounded chunk + `Observer` / iterator | Lazy operator chain paced by downstream demand and **backpressure** | Unbounded buffering when fast producers overwhelm slow sinks |

---

## Deep-Dive Modules in This Folder

<cards cols="2">
<card title="01. The Concentric Onion" icon="sparkles" badge="Skeleton 01" href="./01-THE-ONION-MIDDLEWARE-AND-INTERCEPTOR-CONTINUATIONS.md">

How Koa middleware, FastAPI `yield` dependencies, Axios interceptors, and `@decorators` **boil down to** suspended Russian-doll continuations around `await next()`.

</card>
<card title="02. Microkernels & Tapable Hooks" icon="cpu" badge="Skeleton 02" href="./02-PLUGIN-MICROKERNELS-HOOKS-AND-INVERSION-OF-CONTROL.md">

How Vite, Rollup, Webpack, and ProseMirror freeze a 15-line lifecycle bus and scale indefinitely through **inversion of control** without touching kernel source.

</card>
<card title="03. Schema & AST Compilers" icon="code" badge="Skeleton 03" href="./03-DECLARATIVE-SCHEMAS-ASTS-AND-COMPILERS-IN-DISGUISE.md">

Why Zod, Prisma, GraphQL, and Tailwind **reify** rules into an inspectable intermediate representation (`IR`) that becomes a **single source of truth** across runtimes.

</card>
<card title="04. Push / Pull Streams & Backpressure" icon="bolt" badge="Skeleton 04" href="./04-PUBSUB-OBSERVABLES-STREAMS-AND-BACKPRESSURE.md">

Why Node Streams, RxJS, Web Streams, and LLM token pipes exist to keep memory **deterministic** so high-throughput pipelines never **grind to a halt**.

</card>
</cards>

---

## The 60-Second Library X-Ray Protocol

Next time an AI agent drops an unfamiliar dependency into your pull request, skip the 40-page docs site and run three surgical checks:

<steps>
<step title="Find the Reified Core Noun">

Ignore helper sugar and locate the single data structure everything revolves around: a request context (`ctx`), a hookable `Compiler`, an AST definition (`_def`), or an async chunk iterator.

</step>
<step title="Trace Who Owns the Call Stack">

Check whether your code calls the library linearly, wraps continuations around `next()` ([The Concentric Onion](./01-THE-ONION-MIDDLEWARE-AND-INTERCEPTOR-CONTINUATIONS.md)), or registers passive hooks invoked by a host loop ([Microkernels & IoC](./02-PLUGIN-MICROKERNELS-HOOKS-AND-INVERSION-OF-CONTROL.md)).

</step>
<step title="Verify the Escape Hatch Before Adopting">

Every high-level wrapper eventually hits an edge case it cannot express cleanly. Confirm you can drop down one layer—raw HTTP `Request`, raw SQL parameters, raw AST node, or raw `ReadableStream`—without rewriting your application.

</step>
</steps>
