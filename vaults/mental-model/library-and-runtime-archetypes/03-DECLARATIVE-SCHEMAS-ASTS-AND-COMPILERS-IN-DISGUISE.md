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

```mermaid
flowchart LR
    SRC["Declarative Surface<br/>(Zod, JSX, Prisma, Tailwind)"] --> FE["1. Frontend Parser<br/>(Lex, Normalize & Check)"]
    FE --> IR["2. Canonical AST / IR<br/>(Inspectable Tree of Invariants)"]
    IR --> B1["Runtime Interpreter<br/>(Fast Boundary Guard)"]
    IR --> B2["Static Type Projection<br/>(TypeScript Inference)"]
    IR --> B3["Storage & Wire Codegen<br/>(SQL DDL & OpenAPI)"]
    IR --> B4["Optimizer Pass<br/>(Dead-Code Pruning & Memo)"]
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

<figure>
<svg viewBox="0 0 760 220" width="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="arrRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <polygon points="0,1 10,5 0,9" fill="#f43f5e" />
    </marker>
    <marker id="arrCyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <polygon points="0,1 10,5 0,9" fill="#0ea5e9" />
    </marker>
    <marker id="arrGrn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <polygon points="0,1 10,5 0,9" fill="#10b981" />
    </marker>
  </defs>

  <rect x="12" y="12" width="340" height="196" rx="12" fill="rgba(244,63,94,0.06)" stroke="#f43f5e" stroke-width="1.2" />
  <text x="182" y="34" font-size="12" font-weight="700" text-anchor="middle" fill="#f43f5e">Ad-Hoc Imperative Glue: M x N = 16 Fragile Bridges</text>

  <rect x="28" y="52" width="86" height="26" rx="6" fill="rgba(244,63,94,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="71" y="69" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">REST Payload</text>
  <rect x="28" y="88" width="86" height="26" rx="6" fill="rgba(244,63,94,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="71" y="105" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">CSV Import</text>
  <rect x="28" y="124" width="86" height="26" rx="6" fill="rgba(244,63,94,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="71" y="141" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">Webhook JSON</text>
  <rect x="28" y="160" width="86" height="26" rx="6" fill="rgba(244,63,94,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="71" y="177" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">AI Tool Args</text>

  <rect x="248" y="52" width="88" height="26" rx="6" fill="rgba(244,63,94,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="292" y="69" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">JS Checks</text>
  <rect x="248" y="88" width="88" height="26" rx="6" fill="rgba(244,63,94,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="292" y="105" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">TS Interfaces</text>
  <rect x="248" y="124" width="88" height="26" rx="6" fill="rgba(244,63,94,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="292" y="141" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">SQL Schema</text>
  <rect x="248" y="160" width="88" height="26" rx="6" fill="rgba(244,63,94,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="292" y="177" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">UI Forms</text>

  <line x1="114" y1="65" x2="244" y2="65" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="65" x2="244" y2="101" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="65" x2="244" y2="137" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="65" x2="244" y2="173" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="101" x2="244" y2="65" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="101" x2="244" y2="101" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="101" x2="244" y2="137" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="101" x2="244" y2="173" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="137" x2="244" y2="65" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="137" x2="244" y2="101" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="137" x2="244" y2="137" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="137" x2="244" y2="173" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="173" x2="244" y2="65" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="173" x2="244" y2="101" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="173" x2="244" y2="137" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />
  <line x1="114" y1="173" x2="244" y2="173" stroke="#f43f5e" stroke-width="1.1" marker-end="url(#arrRed)" />

  <rect x="376" y="12" width="372" height="196" rx="12" fill="rgba(16,185,129,0.06)" stroke="#10b981" stroke-width="1.2" />
  <text x="562" y="34" font-size="12" font-weight="700" text-anchor="middle" fill="#10b981">Canonical AST Hub: M + N = 8 Orthogonal Passes</text>

  <rect x="390" y="52" width="76" height="26" rx="6" fill="rgba(14,165,233,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="428" y="69" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">REST</text>
  <rect x="390" y="88" width="76" height="26" rx="6" fill="rgba(14,165,233,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="428" y="105" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">CSV</text>
  <rect x="390" y="124" width="76" height="26" rx="6" fill="rgba(14,165,233,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="428" y="141" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">Webhook</text>
  <rect x="390" y="160" width="76" height="26" rx="6" fill="rgba(14,165,233,0.12)" stroke="currentColor" stroke-width="1" />
  <text x="428" y="177" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">AI Tool</text>

  <rect x="516" y="84" width="92" height="68" rx="10" fill="rgba(139,92,246,0.16)" stroke="#8b5cf6" stroke-width="1.8" />
  <text x="562" y="114" font-size="11.5" font-weight="700" text-anchor="middle" fill="currentColor">Canonical</text>
  <text x="562" y="131" font-size="11.5" font-weight="700" text-anchor="middle" fill="#8b5cf6">AST / IR</text>

  <rect x="656" y="52" width="78" height="26" rx="6" fill="rgba(16,185,129,0.14)" stroke="currentColor" stroke-width="1" />
  <text x="695" y="69" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">Validator</text>
  <rect x="656" y="88" width="78" height="26" rx="6" fill="rgba(16,185,129,0.14)" stroke="currentColor" stroke-width="1" />
  <text x="695" y="105" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">TS Type</text>
  <rect x="656" y="124" width="78" height="26" rx="6" fill="rgba(16,185,129,0.14)" stroke="currentColor" stroke-width="1" />
  <text x="695" y="141" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">SQL DDL</text>
  <rect x="656" y="160" width="78" height="26" rx="6" fill="rgba(16,185,129,0.14)" stroke="currentColor" stroke-width="1" />
  <text x="695" y="177" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">UI Form</text>

  <line x1="466" y1="65" x2="512" y2="104" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arrCyan)" />
  <line x1="466" y1="101" x2="512" y2="114" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arrCyan)" />
  <line x1="466" y1="137" x2="512" y2="124" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arrCyan)" />
  <line x1="466" y1="173" x2="512" y2="134" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arrCyan)" />

  <line x1="608" y1="104" x2="652" y2="65" stroke="#10b981" stroke-width="1.5" marker-end="url(#arrGrn)" />
  <line x1="608" y1="114" x2="652" y2="101" stroke="#10b981" stroke-width="1.5" marker-end="url(#arrGrn)" />
  <line x1="608" y1="124" x2="652" y2="137" stroke="#10b981" stroke-width="1.5" marker-end="url(#arrGrn)" />
  <line x1="608" y1="134" x2="652" y2="173" stroke="#10b981" stroke-width="1.5" marker-end="url(#arrGrn)" />
</svg>
<figcaption>Reifying a canonical AST turns an O(M × N) drift mesh into O(M + N) composable frontends and backends.</figcaption>
</figure>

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
