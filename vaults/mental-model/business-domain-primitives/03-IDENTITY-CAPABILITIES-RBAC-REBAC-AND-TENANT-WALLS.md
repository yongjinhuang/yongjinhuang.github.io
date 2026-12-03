# Who Can Touch What: Capabilities, Zanzibar Graphs & Tenant Firewalls

> [!IMPORTANT] Mental Model Thesis
> Peel back every framework decorator and authorization boils down to two orthogonal invariants: **graph reachability** from a principal (or an **attenuated capability token**) to a resource along canonical relation tuples, bounded **under the hood** by an unforgiving **storage-layer tenant firewall**.

---

## 1. Beyond `isAdmin`: Why Flat Roles Fracture at Scale

Scattered `if (user.role === 'admin')` checks masquerade as security in early prototypes, yet they paper over structural hierarchy. Once nested workspaces, cross-team document sharing, and autonomous AI agents arrive, flat roles suffer a combinatorial explosion—spawning hundreds of ad-hoc labels like `q4_finance_eu_contractor_readonly` whose blast radius nobody can audit.

Mature authorization separates **who you are** (Identity), **how relationships connect objects** (ReBAC / Google Zanzibar), **what narrowed authority you delegate** (Capabilities), and **which organization owns the bytes** (Tenant Isolation).

<figure>
<svg viewBox="0 0 900 284" width="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
    </marker>
    <marker id="arr-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
    </marker>
    <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
    </marker>
    <marker id="arr-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0ea5e9" />
    </marker>
    <marker id="arr-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
    </marker>
  </defs>
  <rect x="8" y="10" width="280" height="264" rx="14" fill="rgba(244,63,94,0.06)" stroke="#f43f5e" stroke-width="1.4" />
  <text x="148" y="34" font-size="13" font-weight="700" text-anchor="middle" fill="currentColor">1. Direct ACL Matrix</text>
  <text x="148" y="51" font-size="10.5" font-weight="500" text-anchor="middle" fill="#f43f5e">O(Users x Resources) Edge Sprawl</text>
  <rect x="26" y="74" width="76" height="28" rx="7" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
  <text x="64" y="92" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">user:alice</text>
  <rect x="26" y="124" width="76" height="28" rx="7" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
  <text x="64" y="142" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">user:chen</text>
  <rect x="26" y="174" width="76" height="28" rx="7" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
  <text x="64" y="192" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">agent:bot</text>
  <rect x="190" y="74" width="80" height="28" rx="7" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.2" />
  <text x="230" y="92" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">doc:q4-plan</text>
  <rect x="190" y="124" width="80" height="28" rx="7" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.2" />
  <text x="230" y="142" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">doc:spec</text>
  <rect x="190" y="174" width="80" height="28" rx="7" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.2" />
  <text x="230" y="192" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor">doc:budget</text>
  <line x1="102" y1="88" x2="186" y2="88" stroke="#f43f5e" stroke-width="1.3" marker-end="url(#arr-rose)" />
  <line x1="102" y1="92" x2="186" y2="134" stroke="#f43f5e" stroke-width="1.3" marker-end="url(#arr-rose)" />
  <line x1="102" y1="95" x2="186" y2="182" stroke="#f43f5e" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arr-rose)" />
  <line x1="102" y1="138" x2="186" y2="92" stroke="#64748b" stroke-width="1.2" marker-end="url(#arr-muted)" />
  <line x1="102" y1="140" x2="186" y2="186" stroke="#64748b" stroke-width="1.2" marker-end="url(#arr-muted)" />
  <line x1="102" y1="188" x2="186" y2="140" stroke="#f43f5e" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arr-rose)" />
  <rect x="24" y="224" width="248" height="34" rx="8" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1" />
  <text x="148" y="245" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">Zero inheritance • Orphaned stale grants</text>
  <rect x="306" y="10" width="280" height="264" rx="14" fill="rgba(245,158,11,0.06)" stroke="#f59e0b" stroke-width="1.4" />
  <text x="446" y="34" font-size="13" font-weight="700" text-anchor="middle" fill="currentColor">2. RBAC Role Funnel</text>
  <text x="446" y="51" font-size="10.5" font-weight="500" text-anchor="middle" fill="#f59e0b">Coarse Buckets Spawn Role Explosion</text>
  <rect x="320" y="88" width="68" height="26" rx="6" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.1" />
  <text x="354" y="105" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">Alice</text>
  <rect x="320" y="156" width="68" height="26" rx="6" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.1" />
  <text x="354" y="173" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">Contractor</text>
  <rect x="408" y="72" width="84" height="26" rx="6" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="1.2" />
  <text x="450" y="89" font-size="10" font-weight="700" text-anchor="middle" fill="currentColor">role:editor</text>
  <rect x="408" y="118" width="84" height="26" rx="6" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="1.2" />
  <text x="450" y="135" font-size="10" font-weight="700" text-anchor="middle" fill="currentColor">role:q4_guest</text>
  <rect x="408" y="164" width="84" height="26" rx="6" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="1.2" />
  <text x="450" y="181" font-size="10" font-weight="700" text-anchor="middle" fill="currentColor">role:eu_ro_v2</text>
  <rect x="512" y="96" width="62" height="26" rx="6" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.1" />
  <text x="543" y="113" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">All Docs</text>
  <rect x="512" y="150" width="62" height="26" rx="6" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.1" />
  <text x="543" y="167" font-size="10" font-weight="600" text-anchor="middle" fill="currentColor">Q4 Docs</text>
  <line x1="388" y1="101" x2="405" y2="87" stroke="#f59e0b" stroke-width="1.3" marker-end="url(#arr-amber)" />
  <line x1="388" y1="169" x2="405" y2="134" stroke="#f59e0b" stroke-width="1.3" marker-end="url(#arr-amber)" />
  <line x1="388" y1="171" x2="405" y2="177" stroke="#f59e0b" stroke-width="1.3" stroke-dasharray="3 3" marker-end="url(#arr-amber)" />
  <line x1="492" y1="85" x2="509" y2="105" stroke="#f59e0b" stroke-width="1.3" marker-end="url(#arr-amber)" />
  <line x1="492" y1="131" x2="509" y2="158" stroke="#f59e0b" stroke-width="1.3" marker-end="url(#arr-amber)" />
  <line x1="492" y1="177" x2="509" y2="166" stroke="#f59e0b" stroke-width="1.3" marker-end="url(#arr-amber)" />
  <rect x="322" y="224" width="248" height="34" rx="8" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="1" />
  <text x="446" y="245" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">No per-folder hierarchy • Over-broad blast radius</text>
  <rect x="604" y="10" width="288" height="264" rx="14" fill="rgba(14,165,233,0.07)" stroke="#0ea5e9" stroke-width="1.5" />
  <text x="748" y="34" font-size="13" font-weight="700" text-anchor="middle" fill="currentColor">3. ReBAC Graph + Capability</text>
  <text x="748" y="51" font-size="10.5" font-weight="600" text-anchor="middle" fill="#0ea5e9">Zanzibar Tuples + Attenuated Token</text>
  <rect x="618" y="74" width="74" height="26" rx="7" fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" stroke-width="1.3" />
  <text x="655" y="91" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">user:alice</text>
  <rect x="714" y="74" width="80" height="26" rx="7" fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" stroke-width="1.3" />
  <text x="754" y="91" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">acme#eng</text>
  <rect x="814" y="74" width="66" height="26" rx="7" fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" stroke-width="1.3" />
  <text x="847" y="91" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">folder:q4</text>
  <line x1="692" y1="87" x2="710" y2="87" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arr-sky)" />
  <line x1="794" y1="87" x2="810" y2="87" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arr-sky)" />
  <rect x="798" y="148" width="82" height="32" rx="8" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="1.5" />
  <text x="839" y="168" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">doc:spec</text>
  <line x1="845" y1="100" x2="841" y2="144" stroke="#0ea5e9" stroke-width="1.5" marker-end="url(#arr-sky)" />
  <rect x="618" y="146" width="146" height="36" rx="8" fill="rgba(16,185,129,0.14)" stroke="#10b981" stroke-width="1.3" />
  <text x="691" y="162" font-size="10" font-weight="700" text-anchor="middle" fill="currentColor">agent:bot [Macaroon]</text>
  <text x="691" y="175" font-size="9.5" font-weight="600" text-anchor="middle" fill="#10b981">caveat: op=view, ttl=5m</text>
  <line x1="764" y1="164" x2="794" y2="164" stroke="#10b981" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#arr-emerald)" />
  <rect x="620" y="224" width="256" height="34" rx="8" fill="rgba(16,185,129,0.13)" stroke="#10b981" stroke-width="1" />
  <text x="748" y="245" font-size="10.5" font-weight="600" text-anchor="middle" fill="currentColor">Natural hierarchy • Narrowed agent delegation</text>
</svg>
<figcaption>Figure 1 — Architectural progression from flat O(U x R) ACL edges and bloated RBAC buckets to Zanzibar relation graphs paired with attenuated capability tokens.</figcaption>
</figure>

---

## 2. Live Zanzibar Graph & Tenant Firewall Visualizer

Google Zanzibar reifies every permission into a uniform relation tuple: `object#relation@subject` (for example, `doc:spec#parent@folder:q4` and `folder:q4#viewer@group:acme#eng`). Checking access becomes a breadth-first graph traversal—yet before a single tuple is walked, an orthogonal **Tenant Firewall** verifies `tenant_id` congruence so cross-tenant bugs hit an impenetrable wall.

Click any scenario preset—or combine **Principal**, **Action**, and **Resource** below (or click nodes on the canvas)—to watch the permission pulse traverse relation tuples or slam into the Tenant Isolation Firewall:

```html preview title="Interactive Relationship Graph (ReBAC / Zanzibar) & Tenant Wall Visualizer"
<style>
  :root {
    --card-bg: rgba(248, 250, 252, 0.92);
    --panel-bg: #ffffff;
    --node-bg: #f8fafc;
    --ink: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, #e2e8f0);
    --accent: var(--docs-accent, #0ea5e9);
    --acme-zone: rgba(14, 165, 233, 0.055);
    --globex-zone: rgba(244, 63, 94, 0.05);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --card-bg: rgba(15, 23, 42, 0.78);
      --panel-bg: #0b1120;
      --node-bg: #111827;
      --acme-zone: rgba(14, 165, 233, 0.08);
      --globex-zone: rgba(244, 63, 94, 0.075);
    }
  }
  :root[data-theme="dark"], .dark {
    --card-bg: rgba(15, 23, 42, 0.78);
    --panel-bg: #0b1120;
    --node-bg: #111827;
    --acme-zone: rgba(14, 165, 233, 0.08);
    --globex-zone: rgba(244, 63, 94, 0.075);
  }
  .rebac-wrap {
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--card-bg);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .preset-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .preset-btn {
    border: 1px solid var(--line);
    background: var(--panel-bg);
    color: var(--ink);
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .preset-btn:hover {
    border-color: var(--accent);
  }
  .preset-btn.active {
    background: rgba(14, 165, 233, 0.15);
    border-color: #0ea5e9;
    color: #0ea5e9;
  }
  .preset-btn.danger.active {
    background: rgba(244, 63, 94, 0.16);
    border-color: #f43f5e;
    color: #f43f5e;
  }
  .query-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    background: var(--panel-bg);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 8px 10px;
  }
  @media (max-width: 620px) {
    .query-strip { grid-template-columns: 1fr; }
  }
  .q-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .q-label {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .chip {
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    font-size: 11px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    padding: 3px 7px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .chip.sel {
    border-color: #0ea5e9;
    background: rgba(14, 165, 233, 0.16);
    color: var(--head);
    font-weight: 700;
  }
  .stage-box {
    border: 1px solid var(--line);
    border-radius: 11px;
    background: var(--panel-bg);
    overflow: hidden;
    position: relative;
  }
  svg.graph-svg {
    display: block;
    width: 100%;
    height: 276px;
    user-select: none;
  }
  .g-node {
    cursor: pointer;
    transition: transform 0.18s ease;
  }
  .edge-base {
    stroke: var(--muted);
    stroke-opacity: 0.35;
    stroke-width: 1.7;
    fill: none;
  }
  .edge-active {
    stroke: #0ea5e9;
    stroke-width: 3;
    fill: none;
    stroke-dasharray: 8 5;
    animation: dashFlow 0.65s linear infinite;
  }
  .edge-cap {
    stroke: #10b981;
    stroke-width: 3;
    fill: none;
    stroke-dasharray: 7 4;
    animation: dashFlow 0.6s linear infinite;
  }
  .edge-blocked {
    stroke: #f43f5e;
    stroke-width: 3.2;
    fill: none;
  }
  @keyframes dashFlow {
    to { stroke-dashoffset: -26; }
  }
  .wall-line {
    stroke: #f43f5e;
    stroke-width: 2.2;
    stroke-dasharray: 6 4;
    transition: stroke-width 0.2s ease, filter 0.2s ease;
  }
  .wall-line.slam {
    stroke-width: 5;
    stroke-dasharray: none;
    filter: drop-shadow(0 0 10px #f43f5e);
  }
  .trace-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--panel-bg);
    padding: 8px 11px;
    min-height: 44px;
  }
  .hops-list {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
  }
  .hop-pill {
    padding: 2px 7px;
    border-radius: 5px;
    background: rgba(14, 165, 233, 0.12);
    border: 1px solid rgba(14, 165, 233, 0.35);
    color: var(--head);
  }
  .hop-pill.err {
    background: rgba(244, 63, 94, 0.14);
    border-color: rgba(244, 63, 94, 0.45);
    color: #f43f5e;
  }
  .hop-pill.warn {
    background: rgba(245, 158, 11, 0.15);
    border-color: rgba(245, 158, 11, 0.45);
    color: #d97706;
  }
  .verdict-badge {
    font-size: 11.5px;
    font-weight: 800;
    letter-spacing: 0.04em;
    padding: 4px 10px;
    border-radius: 999px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .verdict-allow {
    background: rgba(16, 185, 129, 0.16);
    color: #10b981;
    border: 1px solid rgba(16, 185, 129, 0.45);
  }
  .verdict-deny {
    background: rgba(245, 158, 11, 0.16);
    color: #f59e0b;
    border: 1px solid rgba(245, 158, 11, 0.45);
  }
  .verdict-wall {
    background: rgba(244, 63, 94, 0.18);
    color: #f43f5e;
    border: 1px solid rgba(244, 63, 94, 0.55);
  }
</style>

<div class="rebac-wrap">
  <div class="preset-bar" id="presets">
    <button type="button" class="preset-btn active" data-p="alice" data-a="view" data-r="doc:spec">1. Zanzibar 3-Hop Allow (Alice -> Doc:Spec)</button>
    <button type="button" class="preset-btn" data-p="bot" data-a="delete" data-r="doc:spec">2. Capability Caveat Deny (Agent-Bot -> delete)</button>
    <button type="button" class="preset-btn" data-p="bot" data-a="view" data-r="doc:spec">3. Scoped Capability Allow (Agent-Bot -> view)</button>
    <button type="button" class="preset-btn danger" data-p="bob" data-a="view" data-r="doc:spec">4. Tenant Firewall Breach! (Bob -> Doc:Spec)</button>
  </div>

  <div class="query-strip">
    <div class="q-group">
      <span class="q-label">Principal (Click node or chip)</span>
      <div class="chip-row" id="principal-chips">
        <button type="button" class="chip sel" data-val="alice">user:alice</button>
        <button type="button" class="chip" data-val="bot">agent:bot</button>
        <button type="button" class="chip" data-val="bob">user:bob</button>
      </div>
    </div>
    <div class="q-group">
      <span class="q-label">Action</span>
      <div class="chip-row" id="action-chips">
        <button type="button" class="chip sel" data-val="view">view</button>
        <button type="button" class="chip" data-val="edit">edit</button>
        <button type="button" class="chip" data-val="delete">delete</button>
      </div>
    </div>
    <div class="q-group">
      <span class="q-label">Target Resource</span>
      <div class="chip-row" id="resource-chips">
        <button type="button" class="chip sel" data-val="doc:spec">doc:spec</button>
        <button type="button" class="chip" data-val="folder:q4">folder:q4</button>
        <button type="button" class="chip" data-val="doc:globex">doc:globex</button>
      </div>
    </div>
  </div>

  <div class="stage-box">
    <svg class="graph-svg" viewBox="0 0 780 276" id="zanzibar-svg">
      <defs>
        <filter id="glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-red" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <!-- Tenant Zones -->
      <rect x="8" y="8" width="548" height="260" rx="10" fill="var(--acme-zone)" stroke="rgba(14,165,233,0.25)" stroke-width="1" />
      <text x="22" y="27" font-size="10.5" font-weight="800" fill="#0ea5e9" letter-spacing="0.06em">TENANT A — ORG:ACME (tenant_id = t_acme)</text>

      <rect x="580" y="8" width="192" height="260" rx="10" fill="var(--globex-zone)" stroke="rgba(244,63,94,0.25)" stroke-width="1" />
      <text x="594" y="27" font-size="10.5" font-weight="800" fill="#f43f5e" letter-spacing="0.06em">TENANT B — ORG:GLOBEX</text>

      <!-- Tenant Isolation Firewall -->
      <rect x="560" y="8" width="16" height="260" rx="4" fill="rgba(244,63,94,0.10)" id="wall-band" />
      <line x1="568" y1="12" x2="568" y2="264" class="wall-line" id="wall-line" />
      <text x="568" y="142" font-size="9" font-weight="800" fill="#f43f5e" text-anchor="middle" transform="rotate(-90 568 142)" letter-spacing="0.1em">POSTGRES RLS TENANT FIREWALL</text>

      <!-- Base Tuple Edges -->
      <path id="e-alice-eng" class="edge-base" d="M 128 84 L 222 84" />
      <text x="175" y="76" font-size="9.5" fill="var(--muted)" text-anchor="middle" font-family="monospace">#member</text>

      <path id="e-eng-folder" class="edge-base" d="M 340 84 L 418 84" />
      <text x="379" y="76" font-size="9.5" fill="var(--muted)" text-anchor="middle" font-family="monospace">#editor</text>

      <path id="e-folder-doc" class="edge-base" d="M 476 110 L 476 178" />
      <text x="512" y="147" font-size="9.5" fill="var(--muted)" text-anchor="middle" font-family="monospace">#parent_folder</text>

      <path id="e-bot-doc" class="edge-base" d="M 148 204 L 414 204" />
      <text x="280" y="195" font-size="9.5" fill="#10b981" text-anchor="middle" font-family="monospace">Macaroon caveat: op IN [view]</text>

      <path id="e-bob-globex" class="edge-base" d="M 676 110 L 676 178" />
      <text x="712" y="147" font-size="9.5" fill="var(--muted)" text-anchor="middle" font-family="monospace">#owner</text>

      <!-- Dynamic Active Overlay Layer -->
      <g id="active-edges"></g>
      <g id="fx-layer"></g>

      <!-- Nodes -->
      <g class="g-node" data-kind="p" data-id="alice">
        <rect x="24" y="58" width="104" height="50" rx="10" fill="var(--node-bg)" stroke="#0ea5e9" stroke-width="1.8" id="node-alice" />
        <text x="76" y="80" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">user:alice</text>
        <text x="76" y="96" font-size="9.5" fill="var(--muted)" text-anchor="middle">Principal • Acme</text>
      </g>

      <g class="g-node" data-kind="g" data-id="eng">
        <rect x="222" y="58" width="118" height="50" rx="10" fill="var(--node-bg)" stroke="var(--line)" stroke-width="1.6" id="node-eng" />
        <text x="281" y="80" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Org:Acme#eng</text>
        <text x="281" y="96" font-size="9.5" fill="var(--muted)" text-anchor="middle">Group Tuple Set</text>
      </g>

      <g class="g-node" data-kind="r" data-id="folder:q4">
        <rect x="418" y="58" width="116" height="50" rx="10" fill="var(--node-bg)" stroke="var(--line)" stroke-width="1.6" id="node-folder:q4" />
        <text x="476" y="80" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Folder:Q4</text>
        <text x="476" y="96" font-size="9.5" fill="var(--muted)" text-anchor="middle">Resource • Acme</text>
      </g>

      <g class="g-node" data-kind="p" data-id="bot">
        <rect x="24" y="178" width="124" height="52" rx="10" fill="var(--node-bg)" stroke="#10b981" stroke-width="1.8" id="node-bot" />
        <text x="86" y="200" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Agent-Bot</text>
        <text x="86" y="216" font-size="9.5" fill="#10b981" text-anchor="middle">Capability: view-only</text>
      </g>

      <g class="g-node" data-kind="r" data-id="doc:spec">
        <rect x="414" y="178" width="124" height="52" rx="10" fill="var(--node-bg)" stroke="#0ea5e9" stroke-width="1.8" id="node-doc:spec" />
        <text x="476" y="200" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Doc:Spec</text>
        <text x="476" y="216" font-size="9.5" fill="var(--muted)" text-anchor="middle">Resource • Acme</text>
      </g>

      <g class="g-node" data-kind="p" data-id="bob">
        <rect x="618" y="58" width="116" height="50" rx="10" fill="var(--node-bg)" stroke="#f43f5e" stroke-width="1.8" id="node-bob" />
        <text x="676" y="80" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">user:bob</text>
        <text x="676" y="96" font-size="9.5" fill="#f43f5e" text-anchor="middle">Principal • Globex</text>
      </g>

      <g class="g-node" data-kind="r" data-id="doc:globex">
        <rect x="618" y="178" width="116" height="52" rx="10" fill="var(--node-bg)" stroke="var(--line)" stroke-width="1.6" id="node-doc:globex" />
        <text x="676" y="200" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Doc:Globex</text>
        <text x="676" y="216" font-size="9.5" fill="var(--muted)" text-anchor="middle">Resource • Globex</text>
      </g>
    </svg>
  </div>

  <div class="trace-bar">
    <div class="hops-list" id="hops-list"></div>
    <span class="verdict-badge verdict-allow" id="verdict-badge">EVALUATING...</span>
  </div>
</div>

<script>
(function () {
  var state = { p: 'alice', a: 'view', r: 'doc:spec' };
  var animFrame = 0;
  var loopTimer = 0;

  var TENANT_OF = {
    'alice': 't_acme',
    'bot': 't_acme',
    'bob': 't_globex',
    'folder:q4': 't_acme',
    'doc:spec': 't_acme',
    'doc:globex': 't_globex'
  };

  var COORDS = {
    'alice': [76, 83],
    'eng': [281, 83],
    'folder:q4': [476, 83],
    'bot': [86, 204],
    'doc:spec': [476, 204],
    'bob': [676, 83],
    'doc:globex': [676, 204],
    'wall_top': [568, 120],
    'wall_mid': [568, 155]
  };

  var activeEdges = document.getElementById('active-edges');
  var fxLayer = document.getElementById('fx-layer');
  var wallLine = document.getElementById('wall-line');
  var hopsList = document.getElementById('hops-list');
  var verdictBadge = document.getElementById('verdict-badge');

  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) el.setAttribute(k, String(attrs[k]));
    return el;
  }

  function evaluateCheck(p, a, r) {
    var pTenant = TENANT_OF[p];
    var rTenant = TENANT_OF[r];

    if (pTenant !== rTenant) {
      var startPt = COORDS[p];
      var impactY = Math.round((startPt[1] + COORDS[r][1]) * 0.5);
      return {
        kind: 'wall',
        verdict: 'HARD BLOCK • TENANT FIREWALL',
        points: [startPt, [568, impactY]],
        hops: [
          { text: 'RLS check: ' + pTenant + ' != ' + rTenant, cls: 'err' },
          { text: '0 Zanzibar tuples scanned (halted at boundary)', cls: 'err' }
        ]
      };
    }

    if (p === 'bot') {
      if (r === 'doc:spec' && a === 'view') {
        return {
          kind: 'cap-allow',
          verdict: 'ALLOW • CAPABILITY CAVEAT OK (0.5ms)',
          points: [COORDS['bot'], COORDS['doc:spec']],
          hops: [
            { text: 'HMAC sig: valid', cls: '' },
            { text: 'caveat(op=view): PASS', cls: '' },
            { text: 'target(doc:spec): ALLOW', cls: '' }
          ]
        };
      }
      if (r === 'doc:spec' && a !== 'view') {
        return {
          kind: 'deny',
          verdict: 'DENY • CAVEAT ATTENUATION',
          points: [COORDS['bot'], [280, 204]],
          hops: [
            { text: 'Macaroon target: doc:spec', cls: '' },
            { text: 'caveat(op IN [view]) != ' + a, cls: 'warn' }
          ]
        };
      }
      return {
        kind: 'deny',
        verdict: 'DENY • UNREACHABLE RESOURCE',
        points: [COORDS['bot'], [235, 145]],
        hops: [
          { text: 'Capability scoped strictly to doc:spec', cls: 'warn' },
          { text: 'No tuple path to ' + r, cls: 'warn' }
        ]
      };
    }

    if (p === 'alice') {
      if (a === 'delete') {
        var ptsDel = r === 'folder:q4'
          ? [COORDS['alice'], COORDS['eng'], COORDS['folder:q4']]
          : [COORDS['alice'], COORDS['eng'], COORDS['folder:q4'], COORDS['doc:spec']];
        return {
          kind: 'deny',
          verdict: 'DENY • RELATION #owner MISSING',
          points: ptsDel,
          hops: [
            { text: 'user:alice -> #member -> acme#eng', cls: '' },
            { text: 'acme#eng -> #editor (not #owner)', cls: 'warn' }
          ]
        };
      }
      if (r === 'folder:q4') {
        return {
          kind: 'allow',
          verdict: 'ALLOW • 2-HOP BFS (0.9ms)',
          points: [COORDS['alice'], COORDS['eng'], COORDS['folder:q4']],
          hops: [
            { text: 'alice@acme#eng#member', cls: '' },
            { text: 'acme#eng@folder:q4#editor (>= ' + a + ')', cls: '' }
          ]
        };
      }
      return {
        kind: 'allow',
        verdict: 'ALLOW • 3-HOP BFS (1.4ms)',
        points: [COORDS['alice'], COORDS['eng'], COORDS['folder:q4'], COORDS['doc:spec']],
        hops: [
          { text: 'alice -> acme#eng#member', cls: '' },
          { text: 'acme#eng -> folder:q4#editor', cls: '' },
          { text: 'folder:q4 -> doc:spec#parent', cls: '' }
        ]
      };
    }

    // bob inside t_globex -> doc:globex
    return {
      kind: 'allow',
      verdict: 'ALLOW • DIRECT OWNER (0.4ms)',
      points: [COORDS['bob'], COORDS['doc:globex']],
      hops: [
        { text: 'RLS: t_globex == t_globex', cls: '' },
        { text: 'user:bob -> #owner -> doc:globex', cls: '' }
      ]
    };
  }

  function syncButtons() {
    document.querySelectorAll('#principal-chips .chip').forEach(function (b) {
      b.classList.toggle('sel', b.getAttribute('data-val') === state.p);
    });
    document.querySelectorAll('#action-chips .chip').forEach(function (b) {
      b.classList.toggle('sel', b.getAttribute('data-val') === state.a);
    });
    document.querySelectorAll('#resource-chips .chip').forEach(function (b) {
      b.classList.toggle('sel', b.getAttribute('data-val') === state.r);
    });
    document.querySelectorAll('#presets .preset-btn').forEach(function (b) {
      var match = b.getAttribute('data-p') === state.p &&
                  b.getAttribute('data-a') === state.a &&
                  b.getAttribute('data-r') === state.r;
      b.classList.toggle('active', match);
    });
  }

  function runSimulation() {
    if (animFrame) cancelAnimationFrame(animFrame);
    if (loopTimer) { clearTimeout(loopTimer); loopTimer = 0; }
    activeEdges.innerHTML = '';
    fxLayer.innerHTML = '';
    wallLine.classList.remove('slam');

    var res = evaluateCheck(state.p, state.a, state.r);

    hopsList.innerHTML = '';
    res.hops.forEach(function (h) {
      var s = document.createElement('span');
      s.className = 'hop-pill' + (h.cls ? ' ' + h.cls : '');
      s.textContent = h.text;
      hopsList.appendChild(s);
    });

    verdictBadge.textContent = res.verdict;
    verdictBadge.className = 'verdict-badge ' + (
      res.kind === 'wall' ? 'verdict-wall' :
      res.kind === 'deny' ? 'verdict-deny' : 'verdict-allow'
    );

    var pts = res.points;
    var dStr = 'M ' + pts.map(function (pt) { return pt[0] + ' ' + pt[1]; }).join(' L ');
    var edgeCls = res.kind === 'wall' ? 'edge-blocked' :
                  res.kind === 'cap-allow' ? 'edge-cap' :
                  res.kind === 'deny' ? 'edge-blocked' : 'edge-active';
    var pathEl = svgEl('path', { d: dStr, 'class': edgeCls });
    activeEdges.appendChild(pathEl);

    var orbColor = res.kind === 'wall' ? '#f43f5e' :
                   res.kind === 'deny' ? '#f59e0b' :
                   res.kind === 'cap-allow' ? '#10b981' : '#0ea5e9';
    var orb = svgEl('circle', {
      cx: pts[0][0],
      cy: pts[0][1],
      r: 6.5,
      fill: orbColor,
      filter: res.kind === 'wall' ? 'url(#glow-red)' : 'url(#glow-cyan)'
    });
    fxLayer.appendChild(orb);

    var segs = [];
    var totalLen = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var dx = pts[i + 1][0] - pts[i][0];
      var dy = pts[i + 1][1] - pts[i][1];
      var l = Math.hypot(dx, dy);
      segs.push({ a: pts[i], b: pts[i + 1], len: l, start: totalLen });
      totalLen += l;
    }

    var duration = res.kind === 'wall' ? 430 : Math.max(480, segs.length * 290);
    var t0 = performance.now();
    var slammed = false;

    function tick(now) {
      var u = Math.min(1, (now - t0) / duration);
      var eased = 1 - Math.pow(1 - u, 2.2);
      var dist = eased * totalLen;
      var cx = pts[pts.length - 1][0];
      var cy = pts[pts.length - 1][1];

      for (var j = 0; j < segs.length; j++) {
        var sg = segs[j];
        if (dist <= sg.start + sg.len || j === segs.length - 1) {
          var f = sg.len > 0 ? Math.min(1, (dist - sg.start) / sg.len) : 1;
          cx = sg.a[0] + (sg.b[0] - sg.a[0]) * f;
          cy = sg.a[1] + (sg.b[1] - sg.a[1]) * f;
          break;
        }
      }
      orb.setAttribute('cx', cx.toFixed(1));
      orb.setAttribute('cy', cy.toFixed(1));

      if (u >= 1 && res.kind === 'wall' && !slammed) {
        slammed = true;
        wallLine.classList.add('slam');
        spawnShockwave(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        return;
      }
      if (u < 1) {
        animFrame = requestAnimationFrame(tick);
      } else {
        loopTimer = setTimeout(function () {
          loopTimer = 0;
          if (res.kind !== 'wall') runPulseLoop(pts, segs, totalLen, orbColor);
        }, 350);
      }
    }
    animFrame = requestAnimationFrame(tick);
  }

  function spawnShockwave(x, y) {
    var ring1 = svgEl('circle', { cx: x, cy: y, r: 6, fill: 'none', stroke: '#f43f5e', 'stroke-width': 3 });
    var ring2 = svgEl('circle', { cx: x, cy: y, r: 4, fill: 'rgba(244,63,94,0.35)', stroke: '#fb7185', 'stroke-width': 1.5 });
    fxLayer.appendChild(ring1);
    fxLayer.appendChild(ring2);
    var start = performance.now();
    function expand(now) {
      var p = Math.min(1, (now - start) / 620);
      ring1.setAttribute('r', (6 + p * 38).toFixed(1));
      ring1.setAttribute('stroke-opacity', (1 - p).toFixed(2));
      ring2.setAttribute('r', (4 + p * 22).toFixed(1));
      ring2.setAttribute('fill-opacity', ((1 - p) * 0.45).toFixed(2));
      ring2.setAttribute('stroke-opacity', (1 - p).toFixed(2));
      if (p < 1) animFrame = requestAnimationFrame(expand);
    }
    animFrame = requestAnimationFrame(expand);
  }

  function runPulseLoop(pts, segs, totalLen, color) {
    var pulse = svgEl('circle', { cx: pts[0][0], cy: pts[0][1], r: 4.5, fill: color, opacity: '0.85' });
    fxLayer.appendChild(pulse);
    var start = performance.now();
    var dur = Math.max(900, segs.length * 420);
    function step(now) {
      var u = ((now - start) % dur) / dur;
      var dist = u * totalLen;
      for (var j = 0; j < segs.length; j++) {
        var sg = segs[j];
        if (dist <= sg.start + sg.len || j === segs.length - 1) {
          var f = sg.len > 0 ? Math.min(1, (dist - sg.start) / sg.len) : 1;
          pulse.setAttribute('cx', (sg.a[0] + (sg.b[0] - sg.a[0]) * f).toFixed(1));
          pulse.setAttribute('cy', (sg.a[1] + (sg.b[1] - sg.a[1]) * f).toFixed(1));
          break;
        }
      }
      animFrame = requestAnimationFrame(step);
    }
    animFrame = requestAnimationFrame(step);
  }

  document.getElementById('presets').addEventListener('click', function (e) {
    var btn = e.target.closest('.preset-btn');
    if (!btn) return;
    state.p = btn.getAttribute('data-p');
    state.a = btn.getAttribute('data-a');
    state.r = btn.getAttribute('data-r');
    syncButtons();
    runSimulation();
  });

  ['principal', 'action', 'resource'].forEach(function (kind) {
    var key = kind.charAt(0);
    document.getElementById(kind + '-chips').addEventListener('click', function (e) {
      var c = e.target.closest('.chip');
      if (!c) return;
      state[key] = c.getAttribute('data-val');
      syncButtons();
      runSimulation();
    });
  });

  document.getElementById('zanzibar-svg').addEventListener('click', function (e) {
    var g = e.target.closest('.g-node');
    if (!g) return;
    var kind = g.getAttribute('data-kind');
    var id = g.getAttribute('data-id');
    if (kind === 'p') state.p = id;
    if (kind === 'r') state.r = id;
    syncButtons();
    runSimulation();
  });

  syncButtons();
  runSimulation();
})();
</script>
```

---

## 3. Surface Syntax Illusion vs. Underlying Invariant Reality

Ad-hoc controller booleans turn every endpoint into a potential **Confused Deputy**—especially when an AI agent inherits a user's ambient session cookie without narrowing scope, or an ORM query omits `WHERE tenant_id = ?`.

<tabs>
<tab title="Surface Syntax Illusion (Scattered Identity Checks)">

Controller-level role checks scatter policy across dozens of handlers and leave database queries vulnerable whenever a single join forgets the tenant filter:

```typescript
// ANTI-PATTERN: Ambient authority + missing storage-layer tenant wall
app.delete('/api/docs/:id', async (req, res) => {
  const doc = await db.query('SELECT * FROM docs WHERE id = $1', [req.params.id]);
  if (!req.user.isAdmin && doc.ownerId !== req.user.id) {
    return res.status(403).end(); // Ignores folder inheritance & tenant_id!
  }
  await db.query('DELETE FROM docs WHERE id = $1', [req.params.id]);
});
```

</tab>
<tab title="Underlying Invariant Reality (Capability + Zanzibar + RLS)">

Centralize policy in a single source of truth: verify attenuated capability caveats first, check Zanzibar tuple reachability at a causal consistency watermark, and pin `app.tenant_id` inside PostgreSQL Row-Level Security:

```typescript
// INVARIANT: 1) Caveat attenuation -> 2) Tuple graph -> 3) Storage RLS wall
await db.transaction(async (tx) => {
  verifyMacaroonCaveats(req.token, { op: 'delete', resource: `doc:${id}` });
  await authz.check(`principal:${req.sub}`, 'owner', `doc:${id}`, { atLeastAsFresh: zookie });
  await tx.exec(`SET LOCAL app.tenant_id = $1`, [req.tenantId]); // Enforces RLS on every row
  await tx.exec(`DELETE FROM docs WHERE id = $1`, [id]);
});
```

</tab>
</tabs>

---

## 4. Defense-in-Depth Pipeline & Paradigm Trade-Offs

```mermaid
flowchart LR
    Req["Incoming Request + Token"] --> Cap["1. Edge Capability Check (Macaroon HMAC caveats)"]
    Cap --> Zan["2. Zanzibar Graph Check (Tuple BFS + Zookie watermark)"]
    Zan --> RLS["3. Postgres RLS Firewall (SET LOCAL app.tenant_id)"]
    RLS --> Dom["Canonical Domain Mutation"]
```

| Dimension | RBAC (Static Roles) | ReBAC (Zanzibar Tuples) | Object Capabilities (Macaroons / UCAN) |
| :--- | :--- | :--- | :--- |
| **Canonical Unit** | `user -> role -> permission` | `(object#relation@subject)` tuple | Cryptographically signed token + caveats |
| **Nested Hierarchy** | Brittle; forces role explosion | Native `parent_folder` graph reachability | Scoped per resource URI prefix |
| **AI Agent Delegation** | Unsafe ambient user credentials | Ephemeral service-principal tuples | Offline monotonic attenuation (`op=view, ttl=5m`) |
| **Revocation & Freshness** | Session cache TTL drift | Causal **Zookie** token prevents stale reads | Short TTL or revocation bloom filter |

<cards cols="2">
<card title="Defeating the Confused Deputy" icon="shield" badge="Capabilities">

Never hand an autonomous agent your raw session cookie. Mint an ephemeral **Macaroon** whose HMAC-chained caveats monotonically narrow authority (`op = view`, `doc = spec`, `ttl = 300s`) so prompt injection cannot widen its blast radius.

</card>
<card title="Solving the New Enemy Anomaly" icon="clock" badge="Zookies">

If Alice revokes Bob from `Folder:Q4` and immediately posts sensitive acquisition terms in `Doc:Spec`, an out-of-lockstep replica must never grant Bob one final read. Store a causal **Zookie** watermark alongside every mutation to force fresh tuple evaluation.

</card>
<card title="Irreducible Tenant Walls via RLS" icon="bolt" badge="Zero-Trust DB">

Application `WHERE tenant_id = ?` filters are a leaky abstraction. Binding `SET LOCAL app.tenant_id` per transaction activates PostgreSQL Row-Level Security (`USING (tenant_id = current_setting('app.tenant_id'))`), turning the database into an orthogonal bulkhead.

</card>
<card title="Audited Break-Glass & Domain Gates" icon="check" badge="Cross-Domain" href="./04-TIME-ZONES-BILLING-PRORATION-AND-ENTITLEMENT-GATES.md">

Production support escape hatches should issue short-lived, dual-approved impersonation capabilities tied to [Finite State Machines](../ai-era-code-xray/02-STATE-SPACE-EXPLOSION-AND-IMPOSSIBLE-STATES.md) and runtime [Subscription Entitlement Gates](./04-TIME-ZONES-BILLING-PRORATION-AND-ENTITLEMENT-GATES.md).

</card>
</cards>
