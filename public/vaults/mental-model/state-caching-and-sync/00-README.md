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

```html preview title="O(N²) Sync Mesh vs. O(N) Projection Star"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>O(N²) Sync Mesh vs. O(N) Projection Star</title>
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
    svg { display: block; width: 100%; min-width: 920px; }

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
    <p class="eyebrow">STATE TOPOLOGY · NORMALIZATION</p>
    <h1>O(N²) Sync Mesh vs. O(N) Projection Star</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 920 348" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="normalized-state-projection-title normalized-state-projection-desc">
        <title id="normalized-state-projection-title">O(N²) Sync Mesh vs. O(N) Projection Star</title>
        <desc id="normalized-state-projection-desc">Comparison of three mirrored mutable state silos requiring manual peer sync against a normalized canonical root projecting pure views.</desc>
        <defs>
          <pattern id="normalized-state-projection-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="normalized-state-projection-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="normalized-state-projection-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="normalized-state-projection-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="normalized-state-projection-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#normalized-state-projection-dots)" opacity="0.55"/>
<rect class="dd-zone" x="24" y="20" width="416" height="264" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
<rect class="dd-mask" x="36" y="24" width="244" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-soft" x="158" y="33" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">MIRRORED SILOS · O(N²) IMPERATIVE SYNC</text>
<rect class="dd-zone" x="464" y="20" width="432" height="264" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
<rect class="dd-mask" x="476" y="24" width="252" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-soft" x="602" y="33" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">NORMALIZED ROOT · O(N) PURE PROJECTIONS</text>
<g data-motion-item data-step="1" aria-label="Step 1: Three mirrored mutable state silos">
<rect class="dd-mask" x="44" y="64" width="144" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="44" y="64" width="144" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<rect class="dd-tag-muted" x="136" y="72" width="44" height="12" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
<text class="dd-txt-muted" x="158" y="81" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">STATE</text>
<text class="dd-txt-ink" x="116" y="96" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">items[]</text>
<text class="dd-txt-muted" x="116" y="111" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Mutable array</text>
<rect class="dd-mask" x="276" y="64" width="144" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="276" y="64" width="144" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<rect class="dd-tag-muted" x="368" y="72" width="44" height="12" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
<text class="dd-txt-muted" x="390" y="81" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">STATE</text>
<text class="dd-txt-ink" x="348" y="96" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">selectedItem</text>
<text class="dd-txt-muted" x="348" y="111" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Copied object</text>
<rect class="dd-mask" x="160" y="204" width="144" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="160" y="204" width="144" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<rect class="dd-tag-muted" x="252" y="212" width="44" height="12" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
<text class="dd-txt-muted" x="274" y="221" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">STATE</text>
<text class="dd-txt-ink" x="232" y="236" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">unreadCount</text>
<text class="dd-txt-muted" x="232" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cached integer</text>
</g>
<g data-motion-item data-step="2" aria-label="Step 2: Manual imperative sync across every peer">
<line class="dd-line-muted" x1="188" y1="92" x2="272" y2="92" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#normalized-state-projection-arrow)"/>
<path class="dd-line-muted" d="M 116,124 V 224 Q 116,232 124,232 H 156" fill="none" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#normalized-state-projection-arrow)"/>
<path class="dd-line-muted" d="M 348,124 V 224 Q 348,232 340,232 H 308" fill="none" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#normalized-state-projection-arrow)"/>
<rect class="dd-mask" x="208" y="72" width="48" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-muted" x="232" y="81" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SYNC</text>
<rect class="dd-mask" x="56" y="164" width="48" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-muted" x="80" y="173" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SYNC</text>
<rect class="dd-mask" x="360" y="164" width="48" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-muted" x="384" y="173" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SYNC</text>
</g>
<g data-motion-item data-step="3" aria-label="Step 3: Single canonical normalized root">
<rect class="dd-mask" x="548" y="64" width="264" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-focal" x="548" y="64" width="264" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
<rect class="dd-tag-focal" x="768" y="72" width="36" height="12" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
<text class="dd-txt-accent" x="786" y="81" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">ROOT</text>
<text class="dd-txt-ink" x="680" y="96" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">byId + selectedId</text>
<text class="dd-txt-muted" x="680" y="111" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Single canonical source of truth</text>
</g>
<g data-motion-item data-step="4" aria-label="Step 4: Memoized selectors project views with zero drift">
<line class="dd-line-accent" x1="576" y1="124" x2="576" y2="200" stroke="#bf4520" stroke-width="1.2" marker-end="url(#normalized-state-projection-arrow-accent)"/>
<line class="dd-line-accent" x1="784" y1="124" x2="784" y2="200" stroke="#bf4520" stroke-width="1.2" marker-end="url(#normalized-state-projection-arrow-accent)"/>
<rect class="dd-mask" x="588" y="156" width="56" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-accent" x="616" y="165" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DERIVE</text>
<rect class="dd-mask" x="716" y="156" width="56" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-accent" x="744" y="165" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DERIVE</text>
<rect class="dd-mask" x="488" y="204" width="176" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="488" y="204" width="176" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="620" y="212" width="36" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="638" y="221" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">VIEW</text>
<text class="dd-txt-ink" x="576" y="236" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">byId[selectedId]</text>
<text class="dd-txt-muted" x="576" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Memoized selector</text>
<rect class="dd-mask" x="696" y="204" width="176" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="696" y="204" width="176" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="828" y="212" width="36" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="846" y="221" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">VIEW</text>
<text class="dd-txt-ink" x="784" y="236" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">count(unread)</text>
<text class="dd-txt-muted" x="784" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Derived selector</text>
</g>
<line class="dd-rule" x1="24" y1="304" x2="896" y2="304" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<text class="dd-txt-soft" x="24" y="324" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
<rect class="dd-box-store" x="92" y="316" width="16" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
<text class="dd-txt-muted" x="116" y="324" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Mutable silo</text>
<line class="dd-line-muted" x1="208" y1="321" x2="224" y2="321" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="4,3"/>
<text class="dd-txt-muted" x="232" y="324" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Manual peer sync</text>
<rect class="dd-box-focal" x="356" y="316" width="16" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
<text class="dd-txt-muted" x="380" y="324" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Canonical root</text>
<rect class="dd-box-backend" x="488" y="316" width="16" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
<text class="dd-txt-muted" x="512" y="324" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Pure derived projection</text>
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

## 4. Taxonomy Mindmap: Where Every Piece of Web State Belongs

Before reaching for a global store, ask **who owns the lifecycle** of the fact. Placing state in the wrong home creates a leaky abstraction that fights the platform:

```html preview title="Web State Taxonomy by Lifecycle Ownership"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Web State Taxonomy by Lifecycle Ownership</title>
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
      max-width: 1056px;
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
    svg { width: 100%; min-width: 1056px; display: block; }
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
    <p class="eyebrow">STATE ARCHITECTURE · TAXONOMY</p>
    <h1>Web State Taxonomy by Lifecycle Ownership</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1056 448" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="web-state-taxonomy-title web-state-taxonomy-desc">
        <title id="web-state-taxonomy-title">Web State Taxonomy by Lifecycle Ownership</title>
        <desc id="web-state-taxonomy-desc">Five homes for web application state: URL location, remote server cache, ephemeral UI, uncommitted form drafts, and local-first durable storage.</desc>
        <defs>
          <pattern id="web-state-taxonomy-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="web-state-taxonomy-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="web-state-taxonomy-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="web-state-taxonomy-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="web-state-taxonomy-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#web-state-taxonomy-dots)" opacity="0.55"/>
<line class="dd-line-muted" x1="528" y1="80" x2="528" y2="128" stroke="#4f5d75" stroke-width="1.2"/>
        <path class="dd-line-muted" d="M 120 128 L 120 112 Q 120 104 128 104 L 928 104 Q 936 104 936 112 L 936 128" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
        <line class="dd-line-muted" x1="324" y1="104" x2="324" y2="128" stroke="#4f5d75" stroke-width="1.2"/>
        <line class="dd-line-muted" x1="732" y1="104" x2="732" y2="128" stroke="#4f5d75" stroke-width="1.2"/>
        <path class="dd-line-muted" d="M 36 184 L 36 340 Q 36 348 44 348 L 52 348" fill="none" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="36" y1="228" x2="52" y2="228" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="36" y1="288" x2="52" y2="288" stroke="#4f5d75" stroke-width="1.1"/>
        <path class="dd-line-muted" d="M 240 184 L 240 340 Q 240 348 248 348 L 256 348" fill="none" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="240" y1="228" x2="256" y2="228" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="240" y1="288" x2="256" y2="288" stroke="#4f5d75" stroke-width="1.1"/>
        <path class="dd-line-muted" d="M 444 184 L 444 340 Q 444 348 452 348 L 460 348" fill="none" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="444" y1="228" x2="460" y2="228" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="444" y1="288" x2="460" y2="288" stroke="#4f5d75" stroke-width="1.1"/>
        <path class="dd-line-muted" d="M 648 184 L 648 340 Q 648 348 656 348 L 664 348" fill="none" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="648" y1="228" x2="664" y2="228" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="648" y1="288" x2="664" y2="288" stroke="#4f5d75" stroke-width="1.1"/>
        <path class="dd-line-muted" d="M 852 184 L 852 340 Q 852 348 860 348 L 868 348" fill="none" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="852" y1="228" x2="868" y2="228" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="852" y1="288" x2="868" y2="288" stroke="#4f5d75" stroke-width="1.1"/>
        <rect class="dd-mask" x="408" y="24" width="240" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="408" y="24" width="240" height="56" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-tag-focal" x="418" y="32" width="36" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="436.0" y="42" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#bf4520">ROOT</text>
        <text class="dd-txt-ink" x="418" y="60" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Web State Taxonomy</text>
        <text class="dd-txt-muted" x="418" y="72" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">ownership by lifecycle</text>
        <rect class="dd-mask" x="24" y="128" width="192" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="24" y="128" width="192" height="56" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1.2"/>
        <rect class="dd-tag-soft" x="34" y="136" width="32" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="50.0" y="146" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#5a6580">URL</text>
        <text class="dd-txt-ink" x="34" y="164" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">URL Location State</text>
        <text class="dd-txt-muted" x="34" y="176" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">router history</text>
        <rect class="dd-mask" x="52" y="204" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="52" y="204" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="64" y="224" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Search &amp; Filter</text>
        <text class="dd-txt-muted" x="64" y="240" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">Params</text>
        <rect class="dd-mask" x="52" y="264" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="52" y="264" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="64" y="284" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Active Tab or</text>
        <text class="dd-txt-muted" x="64" y="300" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">Pagination</text>
        <rect class="dd-mask" x="52" y="324" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="52" y="324" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="64" y="344" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Deep-Linkable</text>
        <text class="dd-txt-muted" x="64" y="360" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">History</text>
        <rect class="dd-mask" x="228" y="128" width="192" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="228" y="128" width="192" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <rect class="dd-tag-muted" x="238" y="136" width="42" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="259.0" y="146" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#4f5d75">CACHE</text>
        <text class="dd-txt-ink" x="238" y="164" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Remote Server Cache</text>
        <text class="dd-txt-muted" x="238" y="176" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">async server state</text>
        <rect class="dd-mask" x="256" y="204" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="256" y="204" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="268" y="224" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">TanStack Query</text>
        <text class="dd-txt-muted" x="268" y="240" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">or SWR</text>
        <rect class="dd-mask" x="256" y="264" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="256" y="264" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="268" y="292" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Stale-Time Lease</text>
        <rect class="dd-mask" x="256" y="324" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="256" y="324" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="268" y="344" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">In-Flight</text>
        <text class="dd-txt-muted" x="268" y="360" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">Deduping</text>
        <rect class="dd-mask" x="432" y="128" width="192" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="432" y="128" width="192" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
        <rect class="dd-tag-soft" x="442" y="136" width="32" height="14" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="458.0" y="146" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#5a6580">UI</text>
        <text class="dd-txt-ink" x="442" y="164" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Ephemeral UI State</text>
        <text class="dd-txt-muted" x="442" y="176" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">component local</text>
        <rect class="dd-mask" x="460" y="204" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="460" y="204" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="472" y="224" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Component Local</text>
        <text class="dd-txt-muted" x="472" y="240" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">useState</text>
        <rect class="dd-mask" x="460" y="264" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="460" y="264" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="472" y="284" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Popover Open</text>
        <text class="dd-txt-muted" x="472" y="300" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">or Hover</text>
        <rect class="dd-mask" x="460" y="324" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="460" y="324" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="472" y="352" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Zero Global Churn</text>
        <rect class="dd-mask" x="636" y="128" width="192" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="636" y="128" width="192" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="646" y="136" width="42" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="667.0" y="146" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#2d3142">DRAFT</text>
        <text class="dd-txt-ink" x="646" y="164" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Uncommitted Form</text>
        <text class="dd-txt-muted" x="646" y="176" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">dirty input buffer</text>
        <rect class="dd-mask" x="664" y="204" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="664" y="204" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="676" y="232" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Dirty Input Buffer</text>
        <rect class="dd-mask" x="664" y="264" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="664" y="264" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="676" y="284" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Schema Validation</text>
        <text class="dd-txt-muted" x="676" y="300" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">Errors</text>
        <rect class="dd-mask" x="664" y="324" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="664" y="324" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="676" y="344" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Discarded or</text>
        <text class="dd-txt-muted" x="676" y="360" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">Committed</text>
        <rect class="dd-mask" x="840" y="128" width="192" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="840" y="128" width="192" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <rect class="dd-tag-muted" x="850" y="136" width="42" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="871.0" y="146" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#4f5d75">LOCAL</text>
        <text class="dd-txt-ink" x="850" y="164" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Local-First Durable</text>
        <text class="dd-txt-muted" x="850" y="176" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">offline truth</text>
        <rect class="dd-mask" x="868" y="204" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="868" y="204" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="880" y="224" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">IndexedDB or</text>
        <text class="dd-txt-muted" x="880" y="240" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">OPFS SQLite</text>
        <rect class="dd-mask" x="868" y="264" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="868" y="264" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="880" y="284" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Append-Only</text>
        <text class="dd-txt-muted" x="880" y="300" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">Sync Log</text>
        <rect class="dd-mask" x="868" y="324" width="164" height="48" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="868" y="324" width="164" height="48" rx="6" fill="#ffffff" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-ink" x="880" y="344" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#2d3142">Offline-Capable</text>
        <text class="dd-txt-muted" x="880" y="360" font-family="'Geist', system-ui, sans-serif" font-size="11" font-weight="500" fill="#4f5d75">Truth</text>
        <line class="dd-rule" x1="24" y1="400" x2="1032" y2="400" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="424" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.14em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-focal" x="104" y="414" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="124" y="423" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Canonical root</text>
        <rect class="dd-box-external" x="272" y="414" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="292" y="423" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">URL / router</text>
        <rect class="dd-box-store" x="440" y="414" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="460" y="423" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Cache / durable store</text>
        <rect class="dd-box-input" x="608" y="414" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="628" y="423" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Ephemeral UI</text>
        <rect class="dd-box-backend" x="776" y="414" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="796" y="423" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Draft / leaf fact</text>
      </svg>
    </div>
  </div>
</body>
</html>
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
