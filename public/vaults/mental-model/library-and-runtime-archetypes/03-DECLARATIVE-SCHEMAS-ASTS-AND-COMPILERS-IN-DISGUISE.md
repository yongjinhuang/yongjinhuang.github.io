# Data as Code: Schemas, ASTs & Compilers Hiding in Plain Sight

> [!IMPORTANT] Mental Model Thesis
> Imperative code traps domain rules inside opaque closures that only a CPU can execute; declarative data **reifies** your intent into an inspectable tree that ten backends can validate, type-check, optimize, and render in lockstep. Peel back any high-leverage modern library—from Zod and Prisma to JSX and Tailwind—and you will find a **three-stage compiler** hiding in plain sight.

---

## 1. The Reification Shift: Opaque Closures vs Inspectable Trees

An imperative validation function (`if (u.quota < 0) throw ...`) is an execution black box. You can call it with one input at runtime, and nothing else: you cannot ask that closure which fields it expects, derive a PostgreSQL `CHECK` constraint from it, or generate an OpenAPI client without duplicating the logic by hand.

The moment duplicate definitions exist across API handlers, database migrations, and frontend forms, they inevitably drift **out of lockstep**. Mature library authors escape this trap through **reification**—turning ephemeral control flow into a **canonical** data structure (an Abstract Syntax Tree) that serves as an **irreducible** **single source of truth**.

<tabs>
<tab title="Surface Syntax Illusion (Opaque Closure)">

```ts
// Trap: Logic is locked inside a CPU-only closure.
// Zero introspection -> manual TypeScript type, manual SQL DDL, manual docs.
export function assertCreateSeat(raw: unknown) {
  const u = raw as Record<string, unknown>;
  if (typeof u.email !== 'string' || !u.email.includes('@')) throw new Error('Bad email');
  if (typeof u.seats !== 'number' || u.seats < 1 || u.seats > 500) throw new Error('Bad seats');
  return { email: u.email, seats: u.seats };
}
```

</tab>
<tab title="Underlying Invariant Reality (Reified AST)">

```ts
// Reality: Builder calls construct a plain, traversable AST in memory.
// One canonical tree -> validator + TS type + SQL CHECK + OpenAPI form!
export const CreateSeatAST = z.object({
  email: z.string().email(),
  seats: z.number().int().min(1).max(500),
});
// CreateSeatAST._def => { typeName: "ZodObject", shape: { email: ..., seats: ... } }
```

</tab>
</tabs>

---

## 2. Live Explorer: One Declarative Tree, Four Simultaneous Projections

Pick a declarative artifact below, step through **Source -> AST -> Multi-Target Fan-Out**, and **hover or click any AST node** to watch how a single reified node illuminates its exact origin span on the left and projects simultaneously into four orthogonal backends on the right.

```html preview title="Interactive AST & Schema Multi-Target Morphing Explorer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc;
    --card: #ffffff;
    --card-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: #cbd5e1;
    --accent: #0284c7;
    --accent-soft: rgba(2, 132, 199, 0.12);
    --emerald: #059669;
    --emerald-soft: rgba(5, 150, 105, 0.12);
    --violet: #7c3aed;
    --violet-soft: rgba(124, 58, 237, 0.12);
    --amber: #d97706;
    --amber-soft: rgba(217, 119, 6, 0.13);
    --rose: #e11d48;
    --code-bg: #f1f5f9;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120;
      --card: #111827;
      --card-alt: #1e293b;
      --ink: #f1f5f9;
      --muted: #94a3b8;
      --border: #334155;
      --accent: #38bdf8;
      --accent-soft: rgba(56, 189, 248, 0.15);
      --emerald: #34d399;
      --emerald-soft: rgba(52, 211, 153, 0.15);
      --violet: #a78bfa;
      --violet-soft: rgba(167, 139, 250, 0.16);
      --amber: #fbbf24;
      --amber-soft: rgba(251, 191, 36, 0.15);
      --rose: #fb7185;
      --code-bg: #0f172a;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120;
    --card: #111827;
    --card-alt: #1e293b;
    --ink: #f1f5f9;
    --muted: #94a3b8;
    --border: #334155;
    --accent: #38bdf8;
    --accent-soft: rgba(56, 189, 248, 0.15);
    --emerald: #34d399;
    --emerald-soft: rgba(52, 211, 153, 0.15);
    --violet: #a78bfa;
    --violet-soft: rgba(167, 139, 250, 0.16);
    --amber: #fbbf24;
    --amber-soft: rgba(251, 191, 36, 0.15);
    --rose: #fb7185;
    --code-bg: #0f172a;
  }

  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 8px;
    background: transparent;
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
    font-size: 12.5px;
    line-height: 1.45;
  }

  .shell {
    border: 1px solid var(--border);
    border-radius: 14px;
    background: var(--card);
    padding: 12px;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);
  }

  .topbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border);
  }

  .preset-group, .stage-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
  }

  .btn {
    border: 1px solid var(--border);
    background: var(--card-alt);
    color: var(--muted);
    padding: 5px 10px;
    border-radius: 8px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .btn:hover {
    color: var(--ink);
    border-color: var(--accent);
  }
  .btn.active {
    background: var(--accent-soft);
    color: var(--accent);
    border-color: var(--accent);
  }
  .btn-replay {
    background: var(--violet-soft);
    color: var(--violet);
    border-color: var(--violet);
  }
  .btn-replay:hover {
    filter: brightness(1.08);
  }

  .stage-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    border: 1px solid var(--border);
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .stage-pill.on {
    border-color: var(--emerald);
    background: var(--emerald-soft);
    color: var(--emerald);
  }

  .workbench {
    position: relative;
    display: grid;
    grid-template-columns: 1fr 1.12fr 1.35fr;
    gap: 18px;
    margin-top: 12px;
    align-items: stretch;
  }

  @media (max-width: 720px) {
    .workbench {
      grid-template-columns: 1fr;
      gap: 10px;
    }
    .wire-svg { display: none; }
  }

  .wire-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 2;
    overflow: visible;
  }

  @keyframes dashPulse {
    to { stroke-dashoffset: -28; }
  }
  .beam {
    fill: none;
    stroke-linecap: round;
    transition: opacity 0.22s ease, stroke-width 0.2s ease;
  }
  .beam.flow {
    stroke-dasharray: 5 5;
    animation: dashPulse 0.9s linear infinite;
  }

  .col {
    position: relative;
    z-index: 3;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--card-alt);
    padding: 10px;
    display: flex;
    flex-direction: column;
    transition: opacity 0.25s ease, transform 0.25s ease, border-color 0.25s ease;
  }
  .col.dimmed {
    opacity: 0.32;
    transform: scale(0.985);
  }
  .col.spotlight {
    border-color: var(--accent);
  }

  .col-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--muted);
    margin-bottom: 8px;
  }
  .col-badge {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 99px;
    background: var(--card);
    border: 1px solid var(--border);
    color: var(--ink);
    text-transform: none;
    letter-spacing: 0;
  }

  .src-box {
    background: var(--code-bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 10px;
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    line-height: 1.65;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 3px;
  }
  .src-line {
    padding: 2px 6px;
    border-radius: 5px;
    border-left: 2px solid transparent;
    transition: all 0.16s ease;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .src-line.hl {
    background: var(--accent-soft);
    border-left-color: var(--accent);
    color: var(--ink);
    font-weight: 600;
  }

  .ast-tree {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
    justify-content: center;
  }
  .ast-node {
    background: var(--card);
    border: 1.5px solid var(--border);
    border-radius: 8px;
    padding: 6px 9px;
    cursor: pointer;
    transition: all 0.16s ease;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .ast-node.child {
    margin-left: 14px;
    position: relative;
  }
  .ast-node.child::before {
    content: '';
    position: absolute;
    left: -10px;
    top: 50%;
    width: 8px;
    height: 1.5px;
    background: var(--border);
  }
  .ast-node:hover, .ast-node.selected {
    border-color: var(--accent);
    background: var(--accent-soft);
    transform: translateX(2px);
  }
  .ast-kind {
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-weight: 700;
    font-size: 11.5px;
    color: var(--ink);
  }
  .ast-meta {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 5px;
    background: var(--amber-soft);
    color: var(--amber);
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-weight: 600;
    white-space: nowrap;
  }

  .targets {
    display: grid;
    grid-template-columns: 1fr;
    gap: 6px;
    flex: 1;
  }
  .target-card {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 6px 8px;
    transition: all 0.18s ease;
  }
  .target-card.lit {
    border-color: var(--emerald);
    box-shadow: 0 0 0 1px var(--emerald-soft);
  }
  .target-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10.5px;
    font-weight: 700;
    margin-bottom: 3px;
    color: var(--emerald);
  }
  .target-tag {
    font-size: 9.5px;
    color: var(--muted);
    font-weight: 600;
  }
  .target-code {
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: var(--ink);
    background: var(--code-bg);
    padding: 4px 6px;
    border-radius: 5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .target-card.lit .target-code {
    background: var(--emerald-soft);
    font-weight: 600;
  }

  .inspector {
    margin-top: 10px;
    padding: 8px 11px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--code-bg);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11.5px;
  }
  .ins-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .ins-chip {
    padding: 2px 7px;
    border-radius: 6px;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-weight: 700;
    font-size: 11px;
    background: var(--violet-soft);
    color: var(--violet);
    white-space: nowrap;
  }
  .ins-desc {
    color: var(--ink);
  }
  .ins-hint {
    font-size: 10.5px;
    color: var(--muted);
  }
</style>
</head>
<body>
<div class="shell">
  <div class="topbar">
    <div class="preset-group" id="presetGroup">
      <button type="button" class="btn active" data-preset="zod">1. Zod Schema</button>
      <button type="button" class="btn" data-preset="jsx">2. JSX Element</button>
      <button type="button" class="btn" data-preset="tw">3. Tailwind Utility</button>
    </div>
    <div class="stage-group">
      <button type="button" class="stage-pill on" data-stage="1">1. Source</button>
      <button type="button" class="stage-pill on" data-stage="2">2. AST Tree</button>
      <button type="button" class="stage-pill on" data-stage="3">3. Multi-Target</button>
      <button type="button" class="btn btn-replay" id="replayBtn">Replay 1 &rarr; 2 &rarr; 3</button>
    </div>
  </div>

  <div class="workbench" id="workbench">
    <svg class="wire-svg" id="wireSvg" aria-hidden="true"></svg>

    <div class="col" id="col1">
      <div class="col-head">
        <span>1. Declarative Input</span>
        <span class="col-badge" id="srcBadge">Surface DSL</span>
      </div>
      <div class="src-box" id="srcBox"></div>
    </div>

    <div class="col" id="col2">
      <div class="col-head">
        <span>2. Canonical AST</span>
        <span class="col-badge">Hover / Click Nodes</span>
      </div>
      <div class="ast-tree" id="astTree"></div>
    </div>

    <div class="col" id="col3">
      <div class="col-head">
        <span>3. Multi-Target Fan-Out</span>
        <span class="col-badge">4 Backends</span>
      </div>
      <div class="targets" id="targetsBox"></div>
    </div>
  </div>

  <div class="inspector">
    <div class="ins-left">
      <span class="ins-chip" id="insChip">Root AST</span>
      <span class="ins-desc" id="insDesc">Select or hover any AST node to inspect how one reified invariant fans out across backends.</span>
    </div>
    <span class="ins-hint" id="insHint">Complexity: M + N passes (zero drift)</span>
  </div>
</div>

<script>
(function() {
  var PRESETS = {
    zod: {
      badge: 'Zod Builder',
      lines: [
        { id: 'root', text: 'const Invoice = z.object({' },
        { id: 'id',   text: '  id: z.string().uuid(),' },
        { id: 'amt',  text: '  cents: z.number().int().min(50),' },
        { id: 'tier', text: '  plan: z.enum(["starter", "scale"]),' },
        { id: 'root_end', text: '});' }
      ],
      nodes: [
        { id: 'root', root: true, kind: 'ObjectSchema', meta: '3 keys | strict', desc: 'Root container node: coordinates key presence, unknown-key stripping, and structural shape across all 4 targets.', targets: [0, 1, 2, 3], lines: ['root', 'root_end'] },
        { id: 'id',   root: false, kind: 'StringNode(id)', meta: 'format: uuid', desc: 'Reifies RFC-4122 UUID invariant once: regex check in JS, branded string in TS, UUID column in Postgres, format:"uuid" in OpenAPI.', targets: [0, 1, 2, 3], lines: ['id'] },
        { id: 'amt',  root: false, kind: 'IntNode(cents)', meta: 'min: 50', desc: 'Reifies lower-bound integer constraint: Number.isInteger && >= 50 guard, number type, SQL CHECK (cents >= 50), and <input min="50">.', targets: [0, 2, 3], lines: ['amt'] },
        { id: 'tier', root: false, kind: 'EnumNode(plan)', meta: '2 literals', desc: 'Closed set ["starter","scale"]: Set.has() runtime check, union literal type in TS, ENUM check in SQL, and <select> options.', targets: [0, 1, 2, 3], lines: ['tier'] }
      ],
      targets: [
        { name: 'Runtime Validator', tag: 'JS Guard', byNode: {
          root: 'if (typeof v !== "object" || !v) return Err;',
          id:   'UUID_RE.test(v.id) || fail("Invalid UUID")',
          amt:  'Number.isInteger(v.cents) && v.cents >= 50',
          tier: 'v.plan === "starter" || v.plan === "scale"'
        }},
        { name: 'TypeScript Projection', tag: 'z.infer<T>', byNode: {
          root: 'type Invoice = { id: string; cents: number; ... }',
          id:   'readonly id: `${string}-${string}-${string}...`;',
          amt:  'readonly cents: number; // int invariant',
          tier: 'readonly plan: "starter" | "scale";'
        }},
        { name: 'PostgreSQL DDL', tag: 'Drizzle / SQL', byNode: {
          root: 'CREATE TABLE invoices ( ... ) STRICT;',
          id:   'id UUID PRIMARY KEY NOT NULL,',
          amt:  'cents INTEGER NOT NULL CHECK (cents >= 50),',
          tier: 'plan TEXT CHECK (plan IN (\'starter\',\'scale\'))'
        }},
        { name: 'OpenAPI 3.1 & Form', tag: 'JSON Schema', byNode: {
          root: '{"type":"object","required":["id","cents","plan"]}',
          id:   '{"type":"string","format":"uuid"}',
          amt:  '<input type="number" step="1" min="50" />',
          tier: '<select><option>starter</option>...</select>'
        }}
      ]
    },
    jsx: {
      badge: 'JSX Syntax',
      lines: [
        { id: 'el',    text: '<PayButton variant="primary" disabled={busy}>' },
        { id: 'expr',  text: '  {busy ? <Spinner /> : label}' },
        { id: 'el_end',text: '</PayButton>' }
      ],
      nodes: [
        { id: 'el',   root: true,  kind: 'JSXElement(PayButton)', meta: 'component', desc: 'Declarative UI descriptor—never mutates the DOM directly; hands an element tree to whichever renderer owns the host.', targets: [0, 1, 2, 3], lines: ['el', 'el_end'] },
        { id: 'prop', root: false, kind: 'JSXAttribute(disabled)', meta: 'binding: busy', desc: 'Static prop key + dynamic binding slot: compiler tracks exact reactivity dependency [busy] automatically.', targets: [0, 1, 2, 3], lines: ['el'] },
        { id: 'expr', root: false, kind: 'ConditionalExpr', meta: 'branch: 2', desc: 'Reified ternary child branch: client reconciler swaps Fiber key; SSR streams HTML chunk; linter audits accessible label.', targets: [0, 1, 2, 3], lines: ['expr'] }
      ],
      targets: [
        { name: 'Client Fiber VDOM', tag: 'react-dom', byNode: {
          el:   '_jsx(PayButton, { variant: "primary", ... })',
          prop: 'fiber.memoizedProps.disabled = busy;',
          expr: 'reconcileChildFibers(busy ? Spinner : label)'
        }},
        { name: 'SSR HTML Stream', tag: 'Edge Stream', byNode: {
          el:   '<button class="btn-primary" ...>',
          prop: 'busy ? " disabled aria-busy=\\"true\\"" : ""',
          expr: 'pushChunk(busy ? "<svg class=spin>..." : esc(label))'
        }},
        { name: 'React Compiler IR', tag: 'Auto-Memo', byNode: {
          el:   'if ($[0] !== busy || $[1] !== label) { ... }',
          prop: 'deps: [busy] -> hoist static variant="primary"',
          expr: '$[2] = busy ? _jsx(Spinner, {}) : label;'
        }},
        { name: 'Static A11y AST Lint', tag: 'oxlint / eslint', byNode: {
          el:   'Check interactive role & keyboard handler',
          prop: 'Verify disabled state exposes aria-busy',
          expr: 'Warn if <Spinner /> branch lacks sr-only text'
        }}
      ]
    },
    tw: {
      badge: 'Utility Tokens',
      lines: [
        { id: 'full', text: 'className="md:hover:bg-sky-500/20 px-4"' }
      ],
      nodes: [
        { id: 'rule', root: true,  kind: 'CandidateAST', meta: '2 utilities', desc: 'Rust/Oxide scanner extracts candidate tokens from source bytes without executing your app.', targets: [0, 1, 2, 3], lines: ['full'] },
        { id: 'var',  root: false, kind: 'VariantChain(md:hover)', meta: '2 wrappers', desc: 'Composable AST wrappers: nests pseudo-selector :hover inside responsive @media (width >= 48rem).', targets: [0, 2, 3], lines: ['full'] },
        { id: 'bg',   root: false, kind: 'ThemeUtility(bg-sky-500/20)', meta: 'alpha: 20%', desc: 'Resolves design-token --color-sky-500 and compiles alpha modifier into modern oklab color-mix().', targets: [0, 1, 3], lines: ['full'] }
      ],
      targets: [
        { name: 'Scoped CSS Rule', tag: 'Tailwind v4', byNode: {
          rule: '.md\\:hover\\:bg-sky-500\\/20 { ... } .px-4 { ... }',
          var:  '@media (width >= 48rem) { &:hover { ... } }',
          bg:   'background-color: color-mix(in oklab, ...);'
        }},
        { name: 'OKLAB Token Math', tag: 'Design System', byNode: {
          rule: 'Reads :root { --spacing: 0.25rem; }',
          var:  'Breakpoint token: --breakpoint-md: 48rem',
          bg:   'color-mix(in oklab, var(--color-sky-500) 20%, transparent)'
        }},
        { name: 'Dead-CSS Tree Shaker', tag: 'Zero Unused', byNode: {
          rule: 'Emit 2 used rules; prune 14,000 unused tokens',
          var:  'Sort media queries deterministically by mobile-first order',
          bg:   'Deduplicate identical utility declarations globally'
        }},
        { name: 'LSP Hover Preview', tag: 'IDE Tooling', byNode: {
          rule: 'Preview computed specificity (0, 2, 0)',
          var:  '768px+ viewport && pointer hover state',
          bg:   'Swatch: rgba(14, 165, 233, 0.20)'
        }}
      ]
    }
  };

  var currentPreset = 'zod';
  var activeNodeId = 'root';
  var maxStage = 3;
  var replayTimer = null;

  var srcBadge = document.getElementById('srcBadge');
  var srcBox = document.getElementById('srcBox');
  var astTree = document.getElementById('astTree');
  var targetsBox = document.getElementById('targetsBox');
  var wireSvg = document.getElementById('wireSvg');
  var workbench = document.getElementById('workbench');
  var insChip = document.getElementById('insChip');
  var insDesc = document.getElementById('insDesc');
  var col1 = document.getElementById('col1');
  var col2 = document.getElementById('col2');
  var col3 = document.getElementById('col3');

  function getActiveNodeObj() {
    var p = PRESETS[currentPreset];
    for (var i = 0; i < p.nodes.length; i++) {
      if (p.nodes[i].id === activeNodeId) return p.nodes[i];
    }
    return p.nodes[0];
  }

  function renderAll() {
    var p = PRESETS[currentPreset];
    var node = getActiveNodeObj();
    srcBadge.textContent = p.badge;

    srcBox.innerHTML = '';
    p.lines.forEach(function(ln) {
      var div = document.createElement('div');
      div.className = 'src-line' + (node.lines.indexOf(ln.id) >= 0 ? ' hl' : '');
      div.dataset.lineId = ln.id;
      div.textContent = ln.text;
      srcBox.appendChild(div);
    });

    astTree.innerHTML = '';
    p.nodes.forEach(function(nd) {
      var el = document.createElement('div');
      el.className = 'ast-node' + (nd.root ? '' : ' child') + (nd.id === node.id ? ' selected' : '');
      el.dataset.nodeId = nd.id;
      el.innerHTML = '<span class="ast-kind">' + nd.kind + '</span><span class="ast-meta">' + nd.meta + '</span>';
      el.addEventListener('mouseenter', function() {
        activeNodeId = nd.id;
        renderAll();
      });
      el.addEventListener('click', function() {
        activeNodeId = nd.id;
        renderAll();
      });
      astTree.appendChild(el);
    });

    targetsBox.innerHTML = '';
    p.targets.forEach(function(tg, idx) {
      var isLit = maxStage >= 3 && node.targets.indexOf(idx) >= 0;
      var card = document.createElement('div');
      card.className = 'target-card' + (isLit ? ' lit' : '');
      card.dataset.targetIdx = String(idx);
      var snippet = tg.byNode[node.id] || tg.byNode[p.nodes[0].id];
      card.innerHTML =
        '<div class="target-title"><span>' + tg.name + '</span><span class="target-tag">' + tg.tag + '</span></div>' +
        '<div class="target-code">' + escapeHtml(snippet) + '</div>';
      targetsBox.appendChild(card);
    });

    col1.className = 'col' + (maxStage === 1 ? ' spotlight' : '');
    col2.className = 'col' + (maxStage < 2 ? ' dimmed' : (maxStage === 2 ? ' spotlight' : ''));
    col3.className = 'col' + (maxStage < 3 ? ' dimmed' : (maxStage === 3 ? ' spotlight' : ''));

    document.querySelectorAll('.stage-pill').forEach(function(pill) {
      var st = Number(pill.dataset.stage);
      pill.classList.toggle('on', st <= maxStage);
    });

    insChip.textContent = node.kind;
    insDesc.textContent = node.desc;

    requestAnimationFrame(drawWires);
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function drawWires() {
    var wbRect = workbench.getBoundingClientRect();
    if (wbRect.width < 700) {
      wireSvg.innerHTML = '';
      return;
    }
    var style = getComputedStyle(document.documentElement);
    var accent = style.getPropertyValue('--accent').trim() || '#38bdf8';
    var emerald = style.getPropertyValue('--emerald').trim() || '#34d399';
    var border = style.getPropertyValue('--border').trim() || '#334155';

    var paths = '';
    var nodeObj = getActiveNodeObj();
    var selectedAstEl = astTree.querySelector('[data-node-id="' + nodeObj.id + '"]');
    var hlLines = srcBox.querySelectorAll('.src-line.hl');

    if (maxStage >= 2 && selectedAstEl && hlLines.length > 0) {
      var firstLn = hlLines[0].getBoundingClientRect();
      var astRect = selectedAstEl.getBoundingClientRect();
      var x1 = firstLn.right - wbRect.left;
      var y1 = firstLn.top + firstLn.height / 2 - wbRect.top;
      var x2 = astRect.left - wbRect.left;
      var y2 = astRect.top + astRect.height / 2 - wbRect.top;
      var cx = (x1 + x2) / 2;
      paths += '<path class="beam flow" d="M ' + x1 + ' ' + y1 + ' C ' + cx + ' ' + y1 + ', ' + cx + ' ' + y2 + ', ' + x2 + ' ' + y2 + '" stroke="' + accent + '" stroke-width="2.2" opacity="0.9" />';
    }

    if (maxStage >= 3 && selectedAstEl) {
      var aRect = selectedAstEl.getBoundingClientRect();
      var sx = aRect.right - wbRect.left;
      var sy = aRect.top + aRect.height / 2 - wbRect.top;
      var targetCards = targetsBox.querySelectorAll('.target-card');
      targetCards.forEach(function(tc, idx) {
        var tRect = tc.getBoundingClientRect();
        var tx = tRect.left - wbRect.left;
        var ty = tRect.top + tRect.height / 2 - wbRect.top;
        var midX = sx + (tx - sx) * 0.52;
        var active = nodeObj.targets.indexOf(idx) >= 0;
        var color = active ? emerald : border;
        var width = active ? '2.2' : '1.1';
        var op = active ? '0.92' : '0.3';
        var cls = active ? 'beam flow' : 'beam';
        paths += '<path class="' + cls + '" d="M ' + sx + ' ' + sy + ' C ' + midX + ' ' + sy + ', ' + midX + ' ' + ty + ', ' + tx + ' ' + ty + '" stroke="' + color + '" stroke-width="' + width + '" opacity="' + op + '" />';
      });
    }

    wireSvg.innerHTML = paths;
  }

  document.getElementById('presetGroup').addEventListener('click', function(e) {
    var btn = e.target.closest('button[data-preset]');
    if (!btn) return;
    currentPreset = btn.dataset.preset;
    activeNodeId = PRESETS[currentPreset].nodes[0].id;
    document.querySelectorAll('#presetGroup .btn').forEach(function(b) {
      b.classList.toggle('active', b === btn);
    });
    renderAll();
  });

  document.querySelectorAll('.stage-pill').forEach(function(pill) {
    pill.addEventListener('click', function() {
      if (replayTimer) { clearInterval(replayTimer); replayTimer = null; }
      maxStage = Number(pill.dataset.stage);
      renderAll();
    });
  });

  document.getElementById('replayBtn').addEventListener('click', function() {
    if (replayTimer) clearInterval(replayTimer);
    maxStage = 1;
    renderAll();
    replayTimer = setInterval(function() {
      maxStage += 1;
      renderAll();
      if (maxStage >= 3) {
        clearInterval(replayTimer);
        replayTimer = null;
      }
    }, 680);
  });

  window.addEventListener('resize', drawWires);
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'docs-host-theme') {
      requestAnimationFrame(drawWires);
    }
  });
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(drawWires).observe(workbench);
  }

  renderAll();
})();
</script>
</body>
</html>
```

---

## 3. The Universal Three-Stage Pipeline Under the Hood

Many beloved developer tools **masquerade as** helper libraries when they actually **boil down to** domain-specific compilers. Separating *what a rule means* from *how it executes* splits every tool into three orthogonal stages:

```html preview title="The Universal Three-Stage Pipeline Under the Hood"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Universal Three-Stage Pipeline Under the Hood</title>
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
      max-width: 1460px;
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
    svg { display: block; width: 100%; min-width: 1460px; }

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
    <h1>The Universal Three-Stage Pipeline Under the Hood</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1460 460" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-declarative-schemas-asts-and-comp-0-title 03-declarative-schemas-asts-and-comp-0-desc">
        <title id="03-declarative-schemas-asts-and-comp-0-title">The Universal Three-Stage Pipeline Under the Hood</title>
        <desc id="03-declarative-schemas-asts-and-comp-0-desc">Architecture diagram for 3. The Universal Three-Stage Pipeline Under the Hood illustrating relationships across Declarative Surface (Zod, JSX, Prisma, Tailwind), 1. Frontend Parser (Lex, Normalize &amp; Check), 2. Canonical </desc>
        <defs>
          <pattern id="03-declarative-schemas-asts-and-comp-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-declarative-schemas-asts-and-comp-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-declarative-schemas-asts-and-comp-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-declarative-schemas-asts-and-comp-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-declarative-schemas-asts-and-comp-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-declarative-schemas-asts-and-comp-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 244,186 H 264 V 190 H 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-declarative-schemas-asts-and-comp-0-arrow)"/>
        <path class="dd-line-accent" d="M 508,182 H 522 Q 528,182 528,188 V 188 Q 528,194 534,194 H 600" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-declarative-schemas-asts-and-comp-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 816,158 H 828 Q 836,158 836,150 V 90 Q 836,82 844,82 H 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-declarative-schemas-asts-and-comp-0-arrow)"/>
        <path class="dd-line-muted" d="M 816,179 H 852 V 176 H 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-declarative-schemas-asts-and-comp-0-arrow)"/>
        <path class="dd-line-muted" d="M 816,199 H 860 Q 868,199 868,207 V 282 Q 868,290 876,290 H 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-declarative-schemas-asts-and-comp-0-arrow)"/>
        <path class="dd-line-muted" d="M 816,220 H 876 Q 884,220 884,228 V 336 Q 884,344 892,344 H 1140 Q 1148,344 1148,336 V 194 Q 1148,186 1156,186 H 1220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-declarative-schemas-asts-and-comp-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 508,182 H 522 Q 528,182 528,188 V 188 Q 528,194 534,194 H 600"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Declarative Surface">
          <rect class="dd-mask" x="48" y="152" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="152" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="146" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Declarative Surface</text>
          <text class="dd-txt-muted" x="146" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Zod, JSX, Prisma, Tailwind)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 1. Frontend Parser">
          <rect class="dd-mask" x="336" y="152" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="152" width="172" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="358" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="422" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Frontend Parser</text>
          <text class="dd-txt-muted" x="422" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Lex, Normalize &amp; Check)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 2. Canonical AST / IR">
          <rect class="dd-mask" x="600" y="128" width="216" height="116" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="600" y="128" width="216" height="116" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="608" y="134" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="624" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="708" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Canonical AST / IR</text>
          <text class="dd-txt-muted" x="708" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Inspectable Tree of Invariants)</text>
          <text class="dd-wm-accent" x="808" y="238" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Runtime Interpreter, Static Type Projection, Storage &amp; Wire Codegen">
          <rect class="dd-mask" x="940" y="48" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="940" y="48" width="176" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="948" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="962" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="1028" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Runtime Interpreter</text>
          <text class="dd-txt-muted" x="1028" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Fast Boundary Guard)</text>
          <rect class="dd-mask" x="932" y="152" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="932" y="152" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="940" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="954" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1030" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Static Type Projection</text>
          <text class="dd-txt-muted" x="1030" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(TypeScript Inference)</text>
          <rect class="dd-mask" x="932" y="256" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="932" y="256" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="940" y="262" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="954" y="271" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1030" y="293" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Storage &amp; Wire Codegen</text>
          <text class="dd-txt-muted" x="1030" y="311" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(SQL DDL &amp; OpenAPI)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Optimizer Pass">
          <rect class="dd-mask" x="1220" y="152" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1220" y="152" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1228" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1242" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1312" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Optimizer Pass</text>
          <text class="dd-txt-muted" x="1312" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dead-Code Pruning &amp; Memo)</text>
        </g>
        <line class="dd-rule" x1="40" y1="408" x2="1420" y2="408" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="424" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="436" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="444" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="436" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="444" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-security" x="275" y="436" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="295" y="444" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="405" y="436" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="444" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Six Everyday Libraries Unmasked as Compilers

| Library / Tool | Surface Skin | Canonical AST / IR Under the Hood | Backend Projections |
| :--- | :--- | :--- | :--- |
| **Zod / TypeBox / Valibot** | Fluent builder (`z.object(...)`) | Schema descriptor tree (`_def` / JSON Schema AST) | JS parser, `z.infer<T>` static type, OpenAPI 3.1, AI tool-call schema |
| **React JSX + Compiler** | HTML-like tags (`<Card />`) | Babel/SWC JSX AST $\to$ HIR control-flow blocks | Client VDOM Fiber, Edge SSR HTML stream, auto-memoized dependency slots |
| **Prisma / Drizzle ORM** | Declarative table & relation DSL | Relational schema graph & query AST | SQL migrations, parameterized prepared statements, typed TS query results |
| **Tailwind CSS v4** | Utility strings (`md:hover:bg-sky-500/20`) | Candidate variant + theme-token AST | Nested `@media` CSS, `oklab` color math, dead-class tree shaking |
| **GraphQL / tRPC** | Query selection set | Validated GraphQL Document AST | Resolver execution plan, normalized client cache keys, persisted query hashes |
| **RegExp / Glob Engines** | Compact pattern literal | Thompson NFA / DFA state graph | Linear-time byte matcher, SIMD prefix scanner |

---

## 4. Why Canonical IR Defeats Combinatorial Explosion

Without an intermediate tree, translating $M$ input surfaces into $N$ execution targets triggers a **combinatorial explosion** of $M \times N$ bespoke glue layers. Adding a single canonical AST in the center collapses the architecture to $M + N$ **isomorphic**, independently testable passes.

```html preview title="Canonical AST Collapses M×N Drift into M+N Passes"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Canonical AST Collapses M×N Drift into M+N Passes</title>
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
      --motion-total: 2240ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">COMPILER ARCHITECTURE · INTERMEDIATE REPRESENTATION</p>
    <h1>Canonical AST Collapses M×N Drift into M+N Passes</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="canonical-ast-vs-glue-title canonical-ast-vs-glue-desc">
        <title id="canonical-ast-vs-glue-title">Canonical AST Collapses M×N Drift into M+N Passes</title>
        <desc id="canonical-ast-vs-glue-desc">Side-by-side comparison showing 16 fragile pairwise adapters vs 8 orthogonal passes through a single Canonical AST / IR hub.</desc>
        <defs>
          <pattern id="canonical-ast-vs-glue-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="canonical-ast-vs-glue-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="canonical-ast-vs-glue-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="canonical-ast-vs-glue-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="canonical-ast-vs-glue-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#canonical-ast-vs-glue-dots)" opacity="0.55"/>
<rect class="dd-zone" x="24" y="20" width="432" height="280" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
<rect class="dd-mask" x="36" y="24" width="220" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-soft" x="146" y="33" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">AD-HOC IMPERATIVE GLUE · M×N = 16</text>
<rect class="dd-zone" x="480" y="20" width="456" height="280" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
<rect class="dd-mask" x="492" y="24" width="228" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-soft" x="606" y="33" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CANONICAL AST HUB · M+N = 8 PASSES</text>
<g data-motion-item data-step="1" aria-label="Step 1: Four input surfaces and four target schemas">
<rect class="dd-mask" x="40" y="64" width="116" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="40" y="64" width="116" height="40" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="98" y="88" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">REST Payload</text>
<rect class="dd-mask" x="40" y="120" width="116" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="40" y="120" width="116" height="40" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="98" y="144" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">CSV Import</text>
<rect class="dd-mask" x="40" y="176" width="116" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="40" y="176" width="116" height="40" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="98" y="200" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Webhook JSON</text>
<rect class="dd-mask" x="40" y="232" width="116" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="40" y="232" width="116" height="40" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="98" y="256" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">AI Tool Args</text>
<rect class="dd-mask" x="324" y="64" width="116" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="324" y="64" width="116" height="40" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="382" y="88" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">JS Checks</text>
<rect class="dd-mask" x="324" y="120" width="116" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="324" y="120" width="116" height="40" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="382" y="144" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">TS Interfaces</text>
<rect class="dd-mask" x="324" y="176" width="116" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="324" y="176" width="116" height="40" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="382" y="200" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">SQL Schema</text>
<rect class="dd-mask" x="324" y="232" width="116" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="324" y="232" width="116" height="40" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="382" y="256" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">UI Forms</text>
</g>
<g data-motion-item data-step="2" aria-label="Step 2: Sixteen fragile pairwise bridges">
<line class="dd-line-muted" x1="156" y1="84" x2="188" y2="84" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#canonical-ast-vs-glue-arrow)"/>
<line class="dd-line-muted" x1="288" y1="84" x2="320" y2="84" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#canonical-ast-vs-glue-arrow)"/>
<line class="dd-line-muted" x1="156" y1="140" x2="188" y2="140" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#canonical-ast-vs-glue-arrow)"/>
<line class="dd-line-muted" x1="288" y1="140" x2="320" y2="140" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#canonical-ast-vs-glue-arrow)"/>
<line class="dd-line-muted" x1="156" y1="196" x2="188" y2="196" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#canonical-ast-vs-glue-arrow)"/>
<line class="dd-line-muted" x1="288" y1="196" x2="320" y2="196" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#canonical-ast-vs-glue-arrow)"/>
<line class="dd-line-muted" x1="156" y1="252" x2="188" y2="252" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#canonical-ast-vs-glue-arrow)"/>
<line class="dd-line-muted" x1="288" y1="252" x2="320" y2="252" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#canonical-ast-vs-glue-arrow)"/>
<rect class="dd-mask" x="192" y="64" width="96" height="208" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-optional" x="192" y="64" width="96" height="208" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.2" stroke-dasharray="4,3"/>
<line class="dd-line-soft" x1="204" y1="84" x2="276" y2="84" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<line class="dd-line-soft" x1="204" y1="140" x2="276" y2="140" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<line class="dd-line-soft" x1="204" y1="196" x2="276" y2="196" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<line class="dd-line-soft" x1="204" y1="252" x2="276" y2="252" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<line class="dd-line-soft" x1="212" y1="76" x2="212" y2="260" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<line class="dd-line-soft" x1="232" y1="76" x2="232" y2="260" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<line class="dd-line-soft" x1="252" y1="76" x2="252" y2="260" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<line class="dd-line-soft" x1="272" y1="76" x2="272" y2="260" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<circle class="dd-marker-muted" cx="212" cy="84" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="212" cy="140" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="212" cy="196" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="212" cy="252" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="232" cy="84" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="232" cy="140" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="232" cy="196" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="232" cy="252" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="252" cy="84" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="252" cy="140" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="252" cy="196" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="252" cy="252" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="272" cy="84" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="272" cy="140" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="272" cy="196" r="3" fill="#4f5d75"/>
<circle class="dd-marker-muted" cx="272" cy="252" r="3" fill="#4f5d75"/>
<rect class="dd-mask" x="200" y="160" width="80" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-muted" x="240" y="169" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">16 BRIDGES</text>
</g>
<g data-motion-item data-step="3" aria-label="Step 3: Four frontends parse into one canonical AST">
<path class="dd-line-link" d="M 592,84 H 604 Q 612,84 612,92 V 112 Q 612,120 620,120 H 644" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#canonical-ast-vs-glue-arrow-link)"/>
<path class="dd-line-link" d="M 592,140 H 620 Q 628,140 628,148 Q 628,156 636,156 H 644" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#canonical-ast-vs-glue-arrow-link)"/>
<path class="dd-line-link" d="M 592,196 H 620 Q 628,196 628,188 Q 628,180 636,180 H 644" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#canonical-ast-vs-glue-arrow-link)"/>
<path class="dd-line-link" d="M 592,252 H 604 Q 612,252 612,244 V 224 Q 612,216 620,216 H 644" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#canonical-ast-vs-glue-arrow-link)"/>
<rect class="dd-mask" x="496" y="64" width="96" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="496" y="64" width="96" height="40" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="544" y="88" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">REST</text>
<rect class="dd-mask" x="496" y="120" width="96" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="496" y="120" width="96" height="40" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="544" y="144" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">CSV</text>
<rect class="dd-mask" x="496" y="176" width="96" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="496" y="176" width="96" height="40" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="544" y="200" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Webhook</text>
<rect class="dd-mask" x="496" y="232" width="96" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="496" y="232" width="96" height="40" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="544" y="256" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">AI Tool</text>
<rect class="dd-mask" x="648" y="104" width="120" height="128" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-focal" x="648" y="104" width="120" height="128" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
<rect class="dd-tag-focal" x="732" y="112" width="28" height="12" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
<text class="dd-txt-accent" x="746" y="121" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">IR</text>
<text class="dd-txt-ink" x="708" y="166" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Canonical</text>
<text class="dd-txt-muted" x="708" y="182" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">AST / IR</text>
</g>
<g data-motion-item data-step="4" aria-label="Step 4: Four composable backend emitters project targets">
<path class="dd-line-accent" d="M 768,120 H 796 Q 804,120 804,112 V 92 Q 804,84 812,84 H 820" fill="none" stroke="#bf4520" stroke-width="1.2" marker-end="url(#canonical-ast-vs-glue-arrow-accent)"/>
<path class="dd-line-accent" d="M 768,156 H 780 Q 788,156 788,148 Q 788,140 796,140 H 820" fill="none" stroke="#bf4520" stroke-width="1.2" marker-end="url(#canonical-ast-vs-glue-arrow-accent)"/>
<path class="dd-line-accent" d="M 768,180 H 780 Q 788,180 788,188 Q 788,196 796,196 H 820" fill="none" stroke="#bf4520" stroke-width="1.2" marker-end="url(#canonical-ast-vs-glue-arrow-accent)"/>
<path class="dd-line-accent" d="M 768,216 H 796 Q 804,216 804,224 V 244 Q 804,252 812,252 H 820" fill="none" stroke="#bf4520" stroke-width="1.2" marker-end="url(#canonical-ast-vs-glue-arrow-accent)"/>
<rect class="dd-mask" x="824" y="64" width="96" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="824" y="64" width="96" height="40" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="872" y="88" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Validator</text>
<rect class="dd-mask" x="824" y="120" width="96" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="824" y="120" width="96" height="40" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="872" y="144" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">TS Type</text>
<rect class="dd-mask" x="824" y="176" width="96" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="824" y="176" width="96" height="40" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="872" y="200" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">SQL DDL</text>
<rect class="dd-mask" x="824" y="232" width="96" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="824" y="232" width="96" height="40" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="872" y="256" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">UI Form</text>
</g>
<line class="dd-rule" x1="24" y1="320" x2="936" y2="320" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<text class="dd-txt-soft" x="24" y="340" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
<rect class="dd-box-input" x="92" y="332" width="16" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
<text class="dd-txt-muted" x="116" y="340" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Input surface (M=4)</text>
<rect class="dd-box-optional" x="248" y="332" width="16" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
<text class="dd-txt-muted" x="272" y="340" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">M×N pairwise coupling</text>
<rect class="dd-box-focal" x="424" y="332" width="16" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
<text class="dd-txt-muted" x="448" y="340" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Canonical AST / IR hub</text>
<rect class="dd-box-backend" x="596" y="332" width="16" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
<text class="dd-txt-muted" x="620" y="340" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Target projection (N=4)</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

## 5. Field Rules: Designing Declarative Systems Without Regret

<cards cols="2">
<card title="Parse, Do Not Validate" icon="shield" badge="Perimeter Law">

Convert untrusted bytes at your process boundary into narrow domain types once. Downstream functions then enjoy **determinism** and strong **invariant** guarantees without defensive `typeof` litter.

</card>
<card title="Defunctionalize Closures" icon="code" badge="Audit & Replay">

Whenever a rule must cross a network wire, survive a crash, or appear in a UI builder, replace opaque callbacks with **idempotent**, JSON-serializable AST nodes (`{ op: "gte", field: "seats", value: 1 }`).

</card>
<card title="Amortize Tree Traversal" icon="bolt" badge="Hot Path">

Walking nested schema objects per request wastes CPU cycles. Mature engines (`Ajv`, `TypeBox`, prepared SQL planners) **amortize** AST cost by compiling trees into flat boolean code once at startup.

</card>
<card title="Always Ship an Escape Hatch" icon="warning" badge="Anti-Dogma">

Every declarative DSL becomes a **leaky abstraction** at the 99th percentile. Preserve **orthogonality** by offering raw escape hatches (`sql.raw`, `z.custom`, `[grid-column:2/4]`) instead of inventing a Turing-complete config monster.

</card>
</cards>

> [!TIP] Continue Exploring Library Archetypes
> Step back to the master map in [Learn Four Skeletons, X-Ray Four Thousand Libraries](./00-README.md), compare runtime continuation rings in [The Concentric Onion](./01-THE-ONION-MIDDLEWARE-AND-INTERCEPTOR-CONTINUATIONS.md) and hook buses in [Microkernels & Tapable Hooks](./02-PLUGIN-MICROKERNELS-HOOKS-AND-INVERSION-OF-CONTROL.md), or see how systems govern data *in motion* in [Push vs Pull: Event Buses, Streams & the Physics of Backpressure](./04-PUBSUB-OBSERVABLES-STREAMS-AND-BACKPRESSURE.md).
