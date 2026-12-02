# Truth Lives in One Place; Everything Else Is a Derived Projection

> [!IMPORTANT] Mental Model Thesis
> **Every duplicated piece of state is an unscheduled synchronization bug waiting to detonate.** Store the irreducible **single source of truth** once in normalized form, and let pure, deterministic selectors project every UI view on demand.

---

## 1. The Split-Brain Pathology of Mirrored State

Most frontend and distributed state bugs boil down to a single architectural sin: storing a derived answer alongside the raw facts that produced it. When an engineer keeps `items[]`, a copied `selectedItem` object, and a manual `unreadCount` integer in separate mutable slots, those silos inevitably drift out of lockstep.

To paper over the rift, teams add imperative `useEffect` listeners and ad-hoc setter patches. Under the hood, every new mutation path triggers a combinatorial explosion of bookkeeping, widening the blast radius until a routine delete leaves a zombie pointer masquerading as live data.

<tabs>
<tab title="Surface Syntax Illusion (Mirrored Silos)">

```ts
// 3 mutable authorities: deleting an item orphans selectedItem & unreadCount!
const [items, setItems] = useState<Mail[]>(seed);
const [selectedItem, setSelectedItem] = useState<Mail | null>(seed[0]);
const [unreadCount, setUnreadCount] = useState(2);

const deleteMail = (id: string) =>
  setItems((prev) => prev.filter((m) => m.id !== id)); // Oops: ghost pointer!
```

</tab>
<tab title="Underlying Invariant Reality (Normalized Truth)">

```ts
// Irreducible minimal state: facts stored once, views projected purely
const [byId, setById] = useState<Record<string, Mail>>(seedById);
const [selectedId, setSelectedId] = useState<string | null>('m1');

const selectedItem = selectedId ? (byId[selectedId] ?? null) : null;
const unreadCount = Object.values(byId).filter((m) => m.unread).length;
```

</tab>
</tabs>

---

## 2. Live Lab: The State Desync Trap vs. Derived Projection Graph

Click **`Delete Active`** or **`Rename Active`** below to watch mirrored state fracture into zombie pointers on the left while normalized selectors project canonical truth automatically on the right—then inspect the **5 Flavors of Web State** beneath the graph.

```html preview title="The State Desync Trap vs Derived Projection Graph"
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
    --emerald-soft: rgba(16, 185, 129, 0.12);
    --rose: #f43f5e;
    --rose-soft: rgba(244, 63, 94, 0.13);
    --amber: #f59e0b;
    --cyan: #0ea5e9;
    --cyan-soft: rgba(14, 165, 233, 0.12);
    --violet: #8b5cf6;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0d121c;
      --bg-panel: #141b29;
      --bg-subtle: #1c2536;
      --fg-main: #e2e8f0;
      --fg-muted: #94a3b8;
      --border: rgba(255, 255, 255, 0.11);
      --emerald-soft: rgba(16, 185, 129, 0.16);
      --rose-soft: rgba(244, 63, 94, 0.18);
      --cyan-soft: rgba(14, 165, 233, 0.16);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0d121c;
    --bg-panel: #141b29;
    --bg-subtle: #1c2536;
    --fg-main: #e2e8f0;
    --fg-muted: #94a3b8;
    --border: rgba(255, 255, 255, 0.11);
    --emerald-soft: rgba(16, 185, 129, 0.16);
    --rose-soft: rgba(244, 63, 94, 0.18);
    --cyan-soft: rgba(14, 165, 233, 0.16);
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
    gap: 12px;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border);
  }
  .row-chips, .actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .label-sm { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--fg-muted); margin-right: 4px; }
  button {
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--bg-panel);
    color: var(--fg-main);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  button:hover { border-color: var(--cyan); }
  button.chip-active { background: var(--cyan-soft); border-color: var(--cyan); color: var(--cyan); }
  button.btn-danger { background: var(--rose-soft); border-color: var(--rose); color: var(--rose); }
  button.btn-danger:hover { filter: brightness(1.08); }
  .split {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  @media (max-width: 680px) { .split { grid-template-columns: 1fr; } }
  .pane {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    position: relative;
  }
  .pane-bad { border-top: 3px solid var(--rose); }
  .pane-good { border-top: 3px solid var(--emerald); }
  .pane-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
  .pane-title { font-size: 12.5px; font-weight: 700; }
  .badge {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
  }
  .badge-ok { background: var(--emerald-soft); color: var(--emerald); }
  .badge-err { background: var(--rose-soft); color: var(--rose); animation: pulseWarn 1.1s infinite; }
  @keyframes pulseWarn {
    0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(244, 63, 94, 0.35); }
    50% { transform: scale(1.03); box-shadow: 0 0 0 5px rgba(244, 63, 94, 0); }
  }
  .box {
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 8px 10px;
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 11.5px;
    line-height: 1.45;
  }
  .box-zombie {
    border: 1.5px dashed var(--rose);
    background: var(--rose-soft);
    animation: pulseWarn 1.4s infinite;
  }
  .box-derived {
    border: 1px solid rgba(16, 185, 129, 0.4);
    background: var(--emerald-soft);
  }
  .box-label {
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--fg-muted);
    margin-bottom: 3px;
    display: flex;
    justify-content: space-between;
  }
  .flow-svg { width: 100%; height: 38px; display: block; }
  .edge-anim {
    stroke-dasharray: 5 5;
    animation: dashFlow 0.9s linear infinite;
  }
  @keyframes dashFlow { to { stroke-dashoffset: -20; } }
  .subgrid { display: grid; grid-template-columns: 1.45fr 0.85fr; gap: 8px; }
  .flavors {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 11px 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .flavor-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
  .flavor-btn { font-size: 11.5px; padding: 4px 9px; }
  .flavor-btn.active { background: var(--emerald-soft); border-color: var(--emerald); color: var(--emerald); }
  .flavor-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  @media (max-width: 680px) { .flavor-grid { grid-template-columns: 1fr 1fr; } }
  .kv { background: var(--bg-subtle); border-radius: 7px; padding: 7px 9px; font-size: 11.5px; }
  .kv-k { font-size: 10px; font-weight: 700; text-transform: uppercase; color: var(--fg-muted); margin-bottom: 2px; }
  .kv-v { font-weight: 600; line-height: 1.35; }
  .trap-text { color: var(--rose); }
</style>
</head>
<body>
<div class="shell">
  <div class="toolbar">
    <div class="row-chips" id="itemChips"></div>
    <div class="actions">
      <button type="button" id="btnRead">Toggle Read</button>
      <button type="button" id="btnRename">Rename Active</button>
      <button type="button" class="btn-danger" id="btnDelete">Delete Active</button>
      <button type="button" id="btnAdd">+ Urgent Msg</button>
      <button type="button" id="btnReset">Reset</button>
    </div>
  </div>

  <div class="split">
    <div class="pane pane-bad">
      <div class="pane-head">
        <span class="pane-title">Mirrored State Anti-Pattern (3 Silos)</span>
        <span class="badge" id="badStatus">IN SYNC</span>
      </div>
      <div class="box" id="badItemsBox"></div>
      <svg class="flow-svg" viewBox="0 0 320 38">
        <line x1="85" y1="4" x2="85" y2="34" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="3 4"/>
        <line x1="245" y1="4" x2="245" y2="34" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="3 4"/>
        <text x="160" y="23" text-anchor="middle" fill="#f43f5e" font-size="10.5" font-weight="700">Manual Imperative Setters (Forgotten!)</text>
      </svg>
      <div class="subgrid">
        <div class="box" id="badSelectedBox"></div>
        <div class="box" id="badCountBox"></div>
      </div>
    </div>

    <div class="pane pane-good">
      <div class="pane-head">
        <span class="pane-title">Normalized Truth + Pure Selectors</span>
        <span class="badge badge-ok">INVARIANT LOCKED</span>
      </div>
      <div class="box" id="goodTruthBox"></div>
      <svg class="flow-svg" viewBox="0 0 320 38">
        <path class="edge-anim" d="M140,3 C140,20 85,18 85,35" fill="none" stroke="#10b981" stroke-width="2"/>
        <path class="edge-anim" d="M180,3 C180,20 245,18 245,35" fill="none" stroke="#10b981" stroke-width="2"/>
        <text x="54" y="22" fill="#10b981" font-size="10" font-weight="700">entities[id]</text>
        <text x="262" y="22" fill="#10b981" font-size="10" font-weight="700">count(!read)</text>
      </svg>
      <div class="subgrid">
        <div class="box box-derived" id="goodSelectedBox"></div>
        <div class="box box-derived" id="goodCountBox"></div>
      </div>
    </div>
  </div>

  <div class="flavors">
    <div class="pane-head">
      <span class="label-sm">The 5 Flavors of Web State — Click to Classify Canonical Home</span>
      <div class="flavor-tabs" id="flavorTabs"></div>
    </div>
    <div class="flavor-grid" id="flavorDetails"></div>
  </div>
</div>

<script>
(function() {
  var FLAVORS = [
    {
      name: '1. URL State',
      owner: 'Router Search Params (?q=wal&tab=2)',
      lifespan: 'Shareable link & browser Back/Forward stack',
      derived: 'Filtered list query key, active tab view',
      trap: 'Trapping filters in useState breaks deep-linking & reload!'
    },
    {
      name: '2. Server Cache',
      owner: 'TanStack Query / SWR Cache Lease',
      lifespan: 'Borrowed async snapshot (staleTime / gcTime)',
      derived: 'Loading badges, sorted rows, optimistic counts',
      trap: 'Copying fetch() JSON into Redux/Zustand drops invalidation!'
    },
    {
      name: '3. Ephemeral UI',
      owner: 'Lowest Common Ancestor useState',
      lifespan: 'Until component unmounts (popover, hover)',
      derived: 'aria-expanded, CSS transform, active highlight',
      trap: 'Hoisting dropdown booleans into global stores causes app-wide churn!'
    },
    {
      name: '4. Form Draft',
      owner: 'Local Form Controller / Reducer',
      lifespan: 'Uncommitted user keystrokes until Submit',
      derived: 'isDirty, schema errors, canSubmit boolean',
      trap: 'Mutating canonical server cache on every unvalidated keystroke!'
    },
    {
      name: '5. Local-First Sync',
      owner: 'IndexedDB / OPFS SQLite + Sync Log',
      lifespan: 'Durable across offline restarts & tabs',
      derived: 'Reactive SQL queries, conflict-free merged UI',
      trap: 'Using raw localStorage without schema versioning or tab sync!'
    }
  ];

  var seq = 4;
  var activeFlavor = 0;
  var badState, goodState;

  function resetAll() {
    seq = 4;
    var seed = [
      { id: 'm1', title: 'Deploy WAL replica', unread: true },
      { id: 'm2', title: 'Audit cache lease', unread: true },
      { id: 'm3', title: 'Prune Redux slice', unread: false }
    ];
    badState = {
      items: seed.map(function(x) { return Object.assign({}, x); }),
      selectedItem: Object.assign({}, seed[0]),
      unreadCount: 2
    };
    goodState = {
      byId: {
        m1: Object.assign({}, seed[0]),
        m2: Object.assign({}, seed[1]),
        m3: Object.assign({}, seed[2])
      },
      order: ['m1', 'm2', 'm3'],
      selectedId: 'm1'
    };
    render();
  }

  function selectId(id) {
    goodState.selectedId = id;
    var found = badState.items.find(function(x) { return x.id === id; });
    if (found) badState.selectedItem = Object.assign({}, found);
    render();
  }

  document.getElementById('btnDelete').onclick = function() {
    var id = goodState.selectedId;
    if ((!id || !goodState.byId[id]) && goodState.order.length > 0) {
      id = goodState.order[0];
      goodState.selectedId = id;
    }
    if (!id || !goodState.byId[id]) return;
    // Mirrored anti-pattern: deletes from items[], forgets selectedItem & unreadCount!
    badState.items = badState.items.filter(function(x) { return x.id !== id; });
    // Normalized truth: delete single entity; selectors recompute automatically
    delete goodState.byId[id];
    goodState.order = goodState.order.filter(function(k) { return k !== id; });
    render();
  };

  document.getElementById('btnRename').onclick = function() {
    var id = goodState.selectedId;
    if (!id || !goodState.byId[id]) return;
    var nextTitle = goodState.byId[id].title.replace(/ \(v\d+\)$/, '') + ' (v2)';
    goodState.byId[id].title = nextTitle;
    var b = badState.items.find(function(x) { return x.id === id; });
    if (b) b.title = nextTitle; // selectedItem copy stays stale!
    render();
  };

  document.getElementById('btnRead').onclick = function() {
    var id = goodState.selectedId;
    if (!id || !goodState.byId[id]) return;
    goodState.byId[id].unread = !goodState.byId[id].unread;
    var b = badState.items.find(function(x) { return x.id === id; });
    if (b) b.unread = !b.unread; // selectedItem & unreadCount drift!
    render();
  };

  document.getElementById('btnAdd').onclick = function() {
    if (goodState.order.length >= 4) return;
    var id = 'm' + seq++;
    var item = { id: id, title: 'Hotfix P0 #' + id, unread: true };
    badState.items.push(Object.assign({}, item));
    badState.unreadCount += 1;
    goodState.byId[id] = Object.assign({}, item);
    goodState.order.push(id);
    goodState.selectedId = id;
    badState.selectedItem = Object.assign({}, item);
    render();
  };

  document.getElementById('btnReset').onclick = resetAll;

  function render() {
    var chips = document.getElementById('itemChips');
    chips.innerHTML = '<span class="label-sm">Target:</span>';
    goodState.order.forEach(function(id) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = id + (goodState.byId[id].unread ? ' •' : '');
      if (goodState.selectedId === id) btn.className = 'chip-active';
      btn.onclick = function() { selectId(id); };
      chips.appendChild(btn);
    });

    var realUnread = badState.items.filter(function(x) { return x.unread; }).length;
    var liveMatch = badState.selectedItem
      ? badState.items.find(function(x) { return x.id === badState.selectedItem.id; })
      : null;
    var isZombie = Boolean(badState.selectedItem && !liveMatch);
    var isStaleCopy = Boolean(
      liveMatch &&
      (liveMatch.title !== badState.selectedItem.title ||
       liveMatch.unread !== badState.selectedItem.unread)
    );
    var countDesync = badState.unreadCount !== realUnread;
    var hasBug = isZombie || isStaleCopy || countDesync;

    var badBadge = document.getElementById('badStatus');
    badBadge.className = 'badge ' + (hasBug ? 'badge-err' : 'badge-ok');
    badBadge.textContent = isZombie
      ? 'ZOMBIE POINTER!'
      : hasBug
        ? 'STATE DESYNC!'
        : 'IN SYNC (FRAGILE)';

    document.getElementById('badItemsBox').innerHTML =
      '<div class="box-label"><span>State 1: items[]</span><span>len=' + badState.items.length + '</span></div>' +
      (badState.items.length
        ? badState.items.map(function(x) {
            return '<div>[' + x.id + '] "' + x.title + '" ' + (x.unread ? '(unread)' : '(read)') + '</div>';
          }).join('')
        : '<div>[] (empty array)</div>');

    var badSelBox = document.getElementById('badSelectedBox');
    badSelBox.className = 'box' + ((isZombie || isStaleCopy) ? ' box-zombie' : '');
    badSelBox.innerHTML =
      '<div class="box-label"><span>State 2: selectedItem</span><span>' +
      (isZombie ? 'GHOST!' : isStaleCopy ? 'STALE!' : 'copy') + '</span></div>' +
      (badState.selectedItem
        ? '<div>id: "' + badState.selectedItem.id + '"<br>title: "' + badState.selectedItem.title + '"<br>unread: ' + badState.selectedItem.unread + '</div>'
        : '<div>null</div>');

    var badCntBox = document.getElementById('badCountBox');
    badCntBox.className = 'box' + (countDesync ? ' box-zombie' : '');
    badCntBox.innerHTML =
      '<div class="box-label"><span>State 3: unread</span><span>' + (countDesync ? 'WRONG' : 'stored') + '</span></div>' +
      '<div style="font-size:18px;font-weight:800">' + badState.unreadCount +
      (countDesync ? ' <span style="font-size:11px;color:var(--rose)">(!=' + realUnread + ')</span>' : '') + '</div>';

    // Derived good side
    var derivedSel = goodState.selectedId ? (goodState.byId[goodState.selectedId] || null) : null;
    var derivedUnread = goodState.order.filter(function(k) { return goodState.byId[k].unread; }).length;

    document.getElementById('goodTruthBox').innerHTML =
      '<div class="box-label"><span>Canonical Root: byId + selectedId="' + (goodState.selectedId || 'null') + '"</span><span>SSOT</span></div>' +
      (goodState.order.length
        ? goodState.order.map(function(k) {
            var x = goodState.byId[k];
            return '<div>' + k + ': { "' + x.title + '", unread:' + x.unread + ' }</div>';
          }).join('')
        : '<div>{} (all entities deleted)</div>');

    document.getElementById('goodSelectedBox').innerHTML =
      '<div class="box-label"><span>Selector: selectedItem</span><span>f(S)</span></div>' +
      (derivedSel
        ? '<div>id: "' + derivedSel.id + '"<br>title: "' + derivedSel.title + '"<br>unread: ' + derivedSel.unread + '</div>'
        : '<div>null (Clean Empty State)</div>');

    document.getElementById('goodCountBox').innerHTML =
      '<div class="box-label"><span>Selector: unread</span><span>f(S)</span></div>' +
      '<div style="font-size:18px;font-weight:800;color:var(--emerald)">' + derivedUnread + '</div>';

    // Flavors strip
    var fTabs = document.getElementById('flavorTabs');
    fTabs.innerHTML = '';
    FLAVORS.forEach(function(f, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'flavor-btn' + (idx === activeFlavor ? ' active' : '');
      b.textContent = f.name;
      b.onclick = function() { activeFlavor = idx; render(); };
      fTabs.appendChild(b);
    });
    var cur = FLAVORS[activeFlavor];
    document.getElementById('flavorDetails').innerHTML =
      '<div class="kv"><div class="kv-k">Canonical Owner</div><div class="kv-v">' + cur.owner + '</div></div>' +
      '<div class="kv"><div class="kv-k">Lifespan & Horizon</div><div class="kv-v">' + cur.lifespan + '</div></div>' +
      '<div class="kv"><div class="kv-k">Pure Projections</div><div class="kv-v">' + cur.derived + '</div></div>' +
      '<div class="kv"><div class="kv-k">Misplacement Trap</div><div class="kv-v trap-text">' + cur.trap + '</div></div>';
  }

  resetAll();
})();
</script>
</body>
</html>
```

---

## 3. Topology X-Ray: $O(N^2)$ Sync Mesh vs. $O(N)$ Projection Star

Whenever you reify a computed value into mutable storage, every write must remember to update $N$ peers. Normalizing state collapses an $O(N^2)$ synchronization mesh into a deterministic star topology:

<figure>
<svg viewBox="0 0 760 210" width="100%" height="210" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="arrRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <polygon points="0,1 10,5 0,9" fill="#f43f5e" />
    </marker>
    <marker id="arrGreen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <polygon points="0,1 10,5 0,9" fill="#10b981" />
    </marker>
  </defs>
  <rect x="12" y="12" width="348" height="186" rx="12" fill="rgba(244,63,94,0.06)" stroke="#f43f5e" stroke-width="1.5" />
  <text x="186" y="36" text-anchor="middle" font-size="13" font-weight="700" fill="#f43f5e">Mirrored Silos: O(N²) Imperative Sync</text>
  <rect x="38" y="62" width="110" height="38" rx="8" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
  <text x="93" y="85" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor">items[]</text>
  <rect x="222" y="62" width="114" height="38" rx="8" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
  <text x="279" y="85" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor">selectedItem</text>
  <rect x="130" y="142" width="114" height="38" rx="8" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.2" />
  <text x="187" y="165" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor">unreadCount</text>
  <line x1="152" y1="81" x2="216" y2="81" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arrRed)" />
  <line x1="108" y1="104" x2="156" y2="138" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arrRed)" />
  <line x1="264" y1="104" x2="216" y2="138" stroke="#f43f5e" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arrRed)" />
  <rect x="396" y="12" width="352" height="186" rx="12" fill="rgba(16,185,129,0.06)" stroke="#10b981" stroke-width="1.5" />
  <text x="572" y="36" text-anchor="middle" font-size="13" font-weight="700" fill="#10b981">Normalized Root: O(N) Pure Projections</text>
  <rect x="494" y="54" width="156" height="42" rx="8" fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" stroke-width="1.6" />
  <text x="572" y="79" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">byId + selectedId</text>
  <rect x="418" y="142" width="136" height="38" rx="8" fill="rgba(16,185,129,0.13)" stroke="#10b981" stroke-width="1.2" />
  <text x="486" y="165" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor">byId[selectedId]</text>
  <rect x="588" y="142" width="140" height="38" rx="8" fill="rgba(16,185,129,0.13)" stroke="#10b981" stroke-width="1.2" />
  <text x="658" y="165" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor">count(unread)</text>
  <line x1="542" y1="98" x2="496" y2="137" stroke="#10b981" stroke-width="1.8" marker-end="url(#arrGreen)" />
  <line x1="602" y1="98" x2="648" y2="137" stroke="#10b981" stroke-width="1.8" marker-end="url(#arrGreen)" />
</svg>
<figcaption>Left: Mutating any mirrored variable demands manual updates across every peer. Right: Mutations touch only the canonical root; memoized selectors project views with zero drift.</figcaption>
</figure>

---

## 4. Taxonomy Mindmap: Where Every Piece of Web State Belongs

Before reaching for a global store, ask **who owns the lifecycle** of the fact. Placing state in the wrong home creates a leaky abstraction that fights the platform:

```mermaid
mindmap
  root((Web State Taxonomy))
    URL Location State
      Search and Filter Params
      Active Tab or Pagination
      Deep Linkable History
    Remote Server Cache
      TanStack Query or SWR
      Stale Time Lease
      In Flight Deduping
    Ephemeral UI State
      Component Local useState
      Popover Open or Hover
      Zero Global Churn
    Uncommitted Form Draft
      Dirty Input Buffer
      Schema Validation Errors
      Discarded or Committed
    Local First Durable State
      IndexedDB or OPFS SQLite
      Append Only Sync Log
      Offline Capable Truth
```

| State Archetype | Canonical Authority | Determinism Guarantee | Classic Smell When Misplaced |
| :--- | :--- | :--- | :--- |
| **URL State** | Browser URL (`?q=&sort=`) | Reloading or sharing the link reproduces the exact view | Copying URL params into `useState` so the Back button stops working |
| **Server Cache** | Async Query Cache (`TanStack Query`) | Explicit freshness lease + background revalidation | Dumping `fetch()` payloads into Redux and losing cache invalidation |
| **Ephemeral UI** | Local Component (`useState`) | Garbage-collected automatically on unmount | Hoisting modal/tooltip booleans into a global singleton store |
| **Form Draft** | Local Form Reducer (`react-hook-form`) | Isolated sandbox until atomic submit | Writing half-typed invalid strings directly into canonical entities |
| **Local-First** | Embedded DB (`SQLite` / `IndexedDB` / `CRDT`) | Survives offline restarts; merges deterministically | Rolling unversioned `JSON.parse(localStorage)` blobs across tabs |

> [!TIP] The Litmus Test Before Creating `useState`
> Ask three questions in order: **Can I compute this from props or existing state during render?** **Does it belong in the URL so a teammate can open this exact view?** **Is it actually a borrowed snapshot of a server database?** Only if all three answers are *no* have you found genuine local UI state.

---

## 5. Deep-Dive Chapters in This Folder

<cards cols="2">
<card title="Server Cache vs. Client State (SWR)" icon="bolt" badge="Chapter 01" href="./01-SERVER-CACHE-VS-CLIENT-STATE-STALE-WHILE-REVALIDATE.md">

Why remote JSON is an aging photograph rather than owned memory—mastering `staleTime` vs. `gcTime`, thundering-herd request deduplication, and optimistic rollback.

</card>
<card title="Immutable Append Logs & MVCC Time-Travel" icon="clock" badge="Chapter 02" href="./02-IMMUTABLE-APPEND-LOGS-AND-MVCC-TIME-TRAVEL.md">

How PostgreSQL WAL, Git commit DAGs, Event Sourcing, and Redux reducers reify the exact same equation: $\text{State}(t) = \text{fold}(\text{Log}[0..t])$.

</card>
<card title="Local-First Sync & CRDT Convergence" icon="globe" badge="Chapter 03" href="./03-LOCAL-FIRST-OPTIMISTIC-UI-AND-CRDT-CONVERGENCE.md">

How commutative, associative, and idempotent join-semilattices allow offline devices to diverge freely and converge deterministically without central coordination.

</card>
<card title="Contention, Queues & Little's Law" icon="chart" badge="Chapter 04" href="./04-CONCURRENCY-CONTENTION-QUEUES-AND-LITTLES-LAW.md">

Why tail latency explodes exponentially past 80% utilization ($L = \lambda W$), Kingman's hockey-stick curve, and backpressure load shedding.

</card>
</cards>
