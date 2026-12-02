# CSS Is Not Magic: Parent Constraints Down, Intrinsic Sizes Up

> [!IMPORTANT] Mental Model Thesis
> CSS never positions isolated boxes by guesswork; under the hood, every layout pass is a deterministic two-way negotiation where **parents pass available geometric constraints down** and **children report intrinsic content demand up** inside an explicit **Formatting Context**.

When engineers complain that CSS feels capricious, they are usually treating properties like `width`, `height`, and `z-index` as imperative commands rather than relational inputs. Peel back the syntax, and every layout bug boils down to a violated negotiation contract between a container and its descendants.

---

## 1. The Two-Way Layout Protocol

Every render engine—Blink, WebKit, or Gecko—solves geometry through an isomorphic two-directional pass before a single pixel hits the screen:

1. **Extrinsic Constraints Flow Down**: A parent container computes its content box and hands an available inline width (and occasionally a definite block height) down to its children.
2. **Intrinsic Demand Flows Up**: Each child probes its own text runs and media to report two canonical boundaries upward—its irreducible **`min-content`** floor (longest unbreakable token) and its ideal **`max-content`** ceiling (zero soft-wrapping).

| Sizing Axis | Canonical Flow Direction | Why Naive Intuition Breaks |
| :--- | :--- | :--- |
| **Inline (`width`)** | **Top-Down**: `block` boxes greedily absorb 100% of parent available width | Setting `width: 100%` plus horizontal `padding` without `box-sizing: border-box` overflows the parent constraint |
| **Block (`height`)** | **Bottom-Up**: height defaults to `auto`, summing children's intrinsic heights | `height: 100%` resolves to `auto` (a no-op) whenever the parent's own height depends on its children—preventing circularity |
| **Flex Shrink Floor** | **Hybrid**: `min-width: auto` clamps shrinking at `min-content` | A single unbroken URL inside a flex child refuses to shrink, blowing out the entire ancestor grid |

### Interactive Physics Lab: Constraint Tug-of-War

Drag the **right container handle** below, switch formatting contexts, and toggle the notorious **`min-width: auto`** Flex bug to watch top-down constraints collide with bottom-up intrinsic floors in real time.

```html preview title="CSS Constraint Tug-of-War Physics Sandbox"
<style>
  :root {
    --bg-card: rgba(15, 23, 42, 0.03);
    --bg-stage: #f8fafc;
    --border-subtle: rgba(100, 116, 139, 0.26);
    --ink-main: var(--docs-fg, #0f172a);
    --ink-heading: var(--docs-heading, #020617);
    --ink-muted: var(--docs-muted, #475569);
    --accent-down: #0ea5e9;
    --accent-up: #8b5cf6;
    --accent-ok: #10b981;
    --accent-warn: #f59e0b;
    --accent-err: #f43f5e;
    --chip-bg: rgba(14, 165, 233, 0.1);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: rgba(255, 255, 255, 0.04);
      --bg-stage: rgba(15, 23, 42, 0.65);
      --border-subtle: rgba(148, 163, 184, 0.24);
      --chip-bg: rgba(56, 189, 248, 0.14);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: rgba(255, 255, 255, 0.04);
    --bg-stage: rgba(15, 23, 42, 0.65);
    --border-subtle: rgba(148, 163, 184, 0.24);
    --chip-bg: rgba(56, 189, 248, 0.14);
  }

  .lab-shell {
    border: 1px solid var(--border-subtle);
    border-radius: 14px;
    background: var(--bg-stage);
    padding: 14px 16px;
    user-select: none;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
  }
  .seg-group {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 3px;
    border-radius: 9px;
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
  }
  .seg-btn {
    border: 0;
    background: transparent;
    color: var(--ink-muted);
    font-size: 12px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .seg-btn.active {
    background: var(--accent-down);
    color: #fff;
  }
  .bug-btn {
    border: 1px solid rgba(244, 63, 94, 0.45);
    background: rgba(244, 63, 94, 0.1);
    color: var(--accent-err);
    font-size: 12px;
    font-weight: 700;
    padding: 5px 11px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .bug-btn.fixed {
    border-color: rgba(16, 185, 129, 0.45);
    background: rgba(16, 185, 129, 0.12);
    color: var(--accent-ok);
  }
  .preset-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    color: var(--ink-muted);
    margin-bottom: 8px;
  }
  .preset-pills {
    display: flex;
    gap: 5px;
  }
  .mini-pill {
    border: 1px solid var(--border-subtle);
    background: var(--bg-card);
    color: var(--ink-main);
    font-size: 11px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    padding: 2px 8px;
    border-radius: 6px;
    cursor: pointer;
  }
  .mini-pill:hover {
    border-color: var(--accent-down);
  }

  .force-svg {
    display: block;
    width: 100%;
    height: 54px;
    overflow: visible;
  }
  @keyframes flowDown {
    from { stroke-dashoffset: 18; }
    to { stroke-dashoffset: 0; }
  }
  @keyframes flowUp {
    from { stroke-dashoffset: 0; }
    to { stroke-dashoffset: 18; }
  }
  .vec-down {
    stroke-dasharray: 5 4;
    animation: flowDown 0.75s linear infinite;
  }
  .vec-up {
    stroke-dasharray: 5 4;
    animation: flowUp 0.75s linear infinite;
  }

  .track-viewport {
    position: relative;
    width: 100%;
    padding: 4px 0;
    overflow-x: auto;
  }
  .parent-box {
    position: relative;
    min-height: 118px;
    padding: 12px 20px 12px 12px;
    border: 2px dashed var(--accent-down);
    border-radius: 12px;
    background: var(--bg-card);
    transition: border-color 0.2s ease;
  }
  .parent-box.overflowing {
    border-color: var(--accent-err);
    box-shadow: inset -6px 0 0 rgba(244, 63, 94, 0.22);
  }
  .parent-box.mode-block {
    display: block;
  }
  .parent-box.mode-block .child-item + .child-item {
    margin-top: 7px;
  }
  .parent-box.mode-flex {
    display: flex;
    gap: 10px;
    align-items: stretch;
  }
  .parent-box.mode-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px;
  }

  .child-item {
    border-radius: 9px;
    padding: 8px 10px;
    background: rgba(139, 92, 246, 0.09);
    border: 1.5px solid rgba(139, 92, 246, 0.42);
    font-size: 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 4px;
  }
  .mode-flex .child-a { flex: 0 1 110px; }
  .mode-flex .child-b { flex: 1 1 180px; }
  .mode-flex .child-c { flex: 0 0 92px; }

  .child-b.min-zero {
    min-width: 0;
  }
  .child-b.min-auto {
    min-width: auto;
  }
  .token-line {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    color: var(--ink-heading);
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    padding: 3px 6px;
    border-radius: 5px;
  }
  .child-b.min-zero .token-line {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .child-b.min-auto .token-line {
    white-space: nowrap;
  }
  .child-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    color: var(--ink-heading);
    font-size: 11.5px;
  }
  .px-tag {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--chip-bg);
    color: var(--accent-down);
    white-space: nowrap;
  }

  .drag-handle {
    position: absolute;
    top: -2px;
    right: -11px;
    bottom: -2px;
    width: 20px;
    border-radius: 8px;
    background: var(--accent-down);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: ew-resize;
    font-size: 11px;
    font-weight: 800;
    box-shadow: 0 2px 10px rgba(14, 165, 233, 0.35);
    touch-action: none;
  }
  .drag-handle::after {
    content: "⋮⋮";
    letter-spacing: -1px;
  }

  .protocol-bar {
    margin-top: 8px;
    padding: 8px 12px;
    border-radius: 9px;
    border: 1px solid var(--border-subtle);
    background: var(--bg-card);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
  }
  .status-pill {
    font-weight: 700;
  }
</style>

<div class="lab-shell" id="cssLab">
  <div class="toolbar">
    <div class="seg-group" role="tablist" aria-label="Formatting Context">
      <button type="button" class="seg-btn" data-mode="block">Normal Block Flow</button>
      <button type="button" class="seg-btn active" data-mode="flex">Flexbox (flex: 1 1 180px)</button>
      <button type="button" class="seg-btn" data-mode="grid">CSS Grid minmax(150px, 1fr)</button>
    </div>
    <button type="button" class="bug-btn" id="bugToggle">
      Overflow Bug ON: min-width: auto
    </button>
  </div>

  <div class="preset-bar">
    <span>Drag blue handle or snap width: <strong id="widthReadout" style="color:var(--ink-heading)">440px</strong></span>
    <div class="preset-pills">
      <button type="button" class="mini-pill" data-w="320">320px Cramped</button>
      <button type="button" class="mini-pill" data-w="440">440px Conflict</button>
      <button type="button" class="mini-pill" data-w="640">640px Spacious</button>
    </div>
  </div>

  <svg class="force-svg" id="svgDown" aria-label="Parent constraints down"></svg>

  <div class="track-viewport" id="viewport">
    <div class="parent-box mode-flex" id="parentBox" style="width: 440px;">
      <div class="child-item child-a" id="cA">
        <div class="child-head"><span>Nav Rail</span><span class="px-tag" id="wA">--</span></div>
        <span style="font-size:11px;color:var(--ink-muted)">flex: 0 1 110px</span>
      </div>
      <div class="child-item child-b min-auto" id="cB">
        <div class="child-head"><span>Payload Cell</span><span class="px-tag" id="wB">--</span></div>
        <div class="token-line">wss://edge.prod.internal/v4/ledger-sync-9f8e7d6c</div>
      </div>
      <div class="child-item child-c" id="cC">
        <div class="child-head"><span>CTA</span><span class="px-tag" id="wC">--</span></div>
        <span style="font-size:11px;color:var(--ink-muted)">fixed 92px</span>
      </div>
      <div class="drag-handle" id="dragHandle" title="Drag container width"></div>
    </div>
  </div>

  <svg class="force-svg" id="svgUp" aria-label="Children intrinsic demand up"></svg>

  <div class="protocol-bar" id="protocolBar">
    <span id="eqText">Negotiating constraints...</span>
    <span class="status-pill" id="statusText"></span>
  </div>
</div>

<script>
(function() {
  var parentBox = document.getElementById('parentBox');
  var viewport = document.getElementById('viewport');
  var handle = document.getElementById('dragHandle');
  var bugBtn = document.getElementById('bugToggle');
  var widthReadout = document.getElementById('widthReadout');
  var svgDown = document.getElementById('svgDown');
  var svgUp = document.getElementById('svgUp');
  var eqText = document.getElementById('eqText');
  var statusText = document.getElementById('statusText');
  var cA = document.getElementById('cA');
  var cB = document.getElementById('cB');
  var cC = document.getElementById('cC');

  var mode = 'flex';
  var bugActive = true;
  var targetW = 440;

  function clampWidth(w) {
    var maxW = Math.max(300, viewport.clientWidth - 16);
    return Math.round(Math.max(270, Math.min(maxW, w)));
  }

  function renderVectors() {
    var vpRect = viewport.getBoundingClientRect();
    var pRect = parentBox.getBoundingClientRect();
    var vpW = Math.max(320, vpRect.width);
    svgDown.setAttribute('viewBox', '0 0 ' + vpW + ' 54');
    svgUp.setAttribute('viewBox', '0 0 ' + vpW + ' 54');

    var pLeft = pRect.left - vpRect.left;
    var pWidth = pRect.width;
    var pMid = pLeft + pWidth / 2;

    var children = [cA, cB, cC];
    var centers = children.map(function(el) {
      var r = el.getBoundingClientRect();
      return {
        cx: r.left - vpRect.left + r.width / 2,
        w: Math.round(r.width),
        right: r.right - vpRect.left
      };
    });

    document.getElementById('wA').textContent = centers[0].w + 'px';
    document.getElementById('wB').textContent = centers[1].w + 'px';
    document.getElementById('wC').textContent = centers[2].w + 'px';

    var maxChildRight = Math.max(centers[0].right, centers[1].right, centers[2].right);
    var overflowPx = Math.max(0, Math.round(maxChildRight - (pLeft + pWidth - 14)));
    parentBox.classList.toggle('overflowing', overflowPx > 4);

    var downColor = '#0ea5e9';
    var downPaths =
      '<defs><marker id="arrD" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">' +
      '<path d="M0,1 L9,5 L0,9 z" fill="' + downColor + '"/></marker></defs>' +
      '<line x1="' + pLeft + '" y1="10" x2="' + (pLeft + pWidth) + '" y2="10" stroke="' + downColor + '" stroke-width="2"/>' +
      '<text x="' + pMid + '" y="9" text-anchor="middle" font-size="11" font-weight="700" fill="' + downColor + '">' +
      'Parent Extrinsic Constraint Down: ' + Math.round(pWidth) + 'px</text>';

    centers.forEach(function(c) {
      var clampedX = Math.min(vpW - 8, Math.max(8, c.cx));
      downPaths += '<line class="vec-down" x1="' + pMid + '" y1="15" x2="' + clampedX + '" y2="49" stroke="' + downColor + '" stroke-width="1.8" marker-end="url(#arrD)"/>';
    });
    svgDown.innerHTML = downPaths;

    var upColor = overflowPx > 4 ? '#f43f5e' : '#8b5cf6';
    var floors = mode === 'block'
      ? ['100% fill', '100% fill', '100% fill']
      : ['min:58px', bugActive && mode === 'flex' ? 'min-content:296px!' : 'min-width:0', 'basis:92px'];

    var upPaths =
      '<defs><marker id="arrU" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">' +
      '<path d="M0,1 L9,5 L0,9 z" fill="' + upColor + '"/></marker></defs>';

    centers.forEach(function(c, idx) {
      var cx = Math.min(vpW - 36, Math.max(36, c.cx));
      upPaths +=
        '<line class="vec-up" x1="' + cx + '" y1="40" x2="' + cx + '" y2="7" stroke="' + upColor + '" stroke-width="1.8" marker-end="url(#arrU)"/>' +
        '<text x="' + cx + '" y="51" text-anchor="middle" font-size="10.5" font-weight="600" fill="' + upColor + '">' + floors[idx] + '</text>';
    });
    svgUp.innerHTML = upPaths;

    if (overflowPx > 4) {
      eqText.textContent = 'Parent(' + Math.round(pWidth) + 'px) < Sum of Intrinsic Floors -> Child B refuses to shrink below min-content!';
      statusText.style.color = 'var(--accent-err)';
      statusText.textContent = 'OVERFLOW +' + overflowPx + 'px';
    } else if (mode === 'grid') {
      eqText.textContent = 'Grid auto-fit negotiates >=150px tracks, wrapping cleanly before any child breaches parent.';
      statusText.style.color = 'var(--accent-ok)';
      statusText.textContent = 'EQUILIBRIUM';
    } else if (mode === 'block') {
      eqText.textContent = 'Normal Block Flow: inline width flows 100% top-down; block height grows bottom-up.';
      statusText.style.color = 'var(--accent-down)';
      statusText.textContent = 'VERTICAL STACK';
    } else {
      eqText.textContent = bugActive
        ? 'Surplus space available (' + Math.round(pWidth) + 'px) — drag narrower (<480px) to trigger min-content collision!'
        : 'min-width: 0 overrides min-content floor -> Payload Cell yields to parent & truncates cleanly.';
      statusText.style.color = 'var(--accent-ok)';
      statusText.textContent = 'CONSTRAINED OK';
    }
  }

  function applyState() {
    targetW = clampWidth(targetW);
    parentBox.style.width = targetW + 'px';
    widthReadout.textContent = targetW + 'px';
    parentBox.className = 'parent-box mode-' + mode;
    cB.className = 'child-item child-b ' + (bugActive ? 'min-auto' : 'min-zero');
    bugBtn.className = bugActive ? 'bug-btn' : 'bug-btn fixed';
    bugBtn.textContent = bugActive
      ? 'Overflow Bug ON: min-width: auto'
      : 'Fixed: min-width: 0 (Yields to Parent)';
    bugBtn.style.display = mode === 'flex' ? 'inline-block' : 'none';
    requestAnimationFrame(renderVectors);
  }

  document.querySelectorAll('.seg-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.seg-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      mode = btn.getAttribute('data-mode');
      applyState();
    });
  });

  document.querySelectorAll('.mini-pill').forEach(function(pill) {
    pill.addEventListener('click', function() {
      targetW = Number(pill.getAttribute('data-w'));
      applyState();
    });
  });

  bugBtn.addEventListener('click', function() {
    bugActive = !bugActive;
    applyState();
  });

  var dragging = false;
  var startX = 0;
  var startW = 0;
  handle.addEventListener('pointerdown', function(e) {
    dragging = true;
    startX = e.clientX;
    startW = parentBox.getBoundingClientRect().width;
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', function(e) {
    if (!dragging) return;
    targetW = clampWidth(startW + (e.clientX - startX));
    applyState();
  });
  handle.addEventListener('pointerup', function() { dragging = false; });
  handle.addEventListener('pointercancel', function() { dragging = false; });

  window.addEventListener('resize', applyState);
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'docs-host-theme') requestAnimationFrame(renderVectors);
  });

  setTimeout(applyState, 30);
})();
</script>
```

---

## 2. `display` Selects a Physics Engine, Not a Paint Coat

Changing `display` does not tweak cosmetic alignment; it swaps the active **Formatting Context**—the deterministic solver governing orthogonality, margin collapse, and track distribution.

```mermaid
flowchart LR
  P["Parent Extrinsic Width"] --> D{"display Property"}
  D -->|"block / flow-root"| BFC["Block Formatting Context (Vertical Stack + Margin Collapse)"]
  D -->|"flex"| FFC["Flex Formatting Context (1D Content-First Tug-of-War)"]
  D -->|"grid"| GFC["Grid Formatting Context (2D Track-First Partition)"]
  BFC --> M["Child Intrinsic Probe (min-content .. max-content)"]
  FFC --> M
  GFC --> M
  M --> G["Resolved Box Geometry (x, y, w, h)"]
```

<tabs>
<tab title="Surface Syntax Illusion (Fragile Hacks)">

```css
/* Trying to paper over flex overflow with arbitrary percentages */
.card-body {
  flex: 1;
  max-width: 78%;      /* Magic number breaks on mobile viewports! */
  overflow: hidden;
  text-overflow: ellipsis;
}
```

</tab>
<tab title="Underlying Invariant Reality (Clean Protocol)">

```css
/* Explicitly release the intrinsic min-content lock so parent constraint wins */
.card-body {
  flex: 1 1 0%;
  min-width: 0;        /* Canonical escape hatch: permits shrinking below min-content */
  overflow: hidden;
  text-overflow: ellipsis;
}
```

</tab>
</tabs>

---

## 3. Stacking Contexts: Why `z-index: 9999` Loses to `z-index: 2`

Developers routinely escalate `z-index` into five-digit arms races because they assume `z-index` addresses a flat global number line. Under the hood, `z-index` is scoped strictly to its nearest **Stacking Context**—an atomic compositing portal created not just by positioned `z-index` pairs, but silently by `transform`, `opacity < 1`, `filter`, `isolation: isolate`, or `will-change`.

<figure>
  <svg viewBox="0 0 760 290" width="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="scArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0,1 L9,5 L0,9 z" fill="#f43f5e" />
      </marker>
    </defs>
    <rect x="14" y="14" width="732" height="262" rx="14" fill="rgba(14,165,233,0.05)" stroke="currentColor" stroke-width="1.5" />
    <text x="32" y="38" font-size="13" font-weight="700" fill="currentColor">Root Stacking Context (html) — Global Compositing Order</text>
    <rect x="36" y="62" width="328" height="192" rx="12" fill="rgba(139,92,246,0.10)" stroke="#8b5cf6" stroke-width="2" />
    <text x="54" y="88" font-size="12.5" font-weight="700" fill="#8b5cf6">Card A (transform: translateY(0))</text>
    <text x="54" y="106" font-size="11" fill="currentColor">Seals Atomic Stacking Portal — Root Score: 0</text>
    <rect x="60" y="124" width="280" height="108" rx="10" fill="rgba(244,63,94,0.14)" stroke="#f43f5e" stroke-width="2" />
    <text x="78" y="152" font-size="13" font-weight="700" fill="#f43f5e">Tooltip Child (z-index: 9999)</text>
    <text x="78" y="174" font-size="11.5" fill="currentColor">Wins inside Card A, but flattened to</text>
    <text x="78" y="192" font-size="11.5" font-weight="700" fill="#f43f5e">effective Root Layer 0 at portal boundary!</text>
    <text x="78" y="216" font-size="10.5" fill="currentColor">Version tuple: (0, 9999)</text>
    <rect x="418" y="62" width="304" height="192" rx="12" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="2" />
    <text x="438" y="92" font-size="13" font-weight="700" fill="#10b981">Sticky Header (z-index: 2)</text>
    <text x="438" y="114" font-size="11.5" fill="currentColor">Direct participant in Root Context</text>
    <rect x="438" y="134" width="264" height="96" rx="9" fill="rgba(16,185,129,0.15)" stroke="#10b981" stroke-width="1.5" />
    <text x="456" y="164" font-size="12.5" font-weight="700" fill="#10b981">Paints ABOVE Tooltip (z-index: 9999)!</text>
    <text x="456" y="186" font-size="11.5" fill="currentColor">Because (2) &gt; (0, 9999) in lexicographic</text>
    <text x="456" y="204" font-size="11.5" fill="currentColor">version-number comparison.</text>
    <line x1="344" y1="176" x2="412" y2="176" stroke="#f43f5e" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#scArrow)" />
    <text x="378" y="166" font-size="10.5" font-weight="700" text-anchor="middle" fill="#f43f5e">LOSES</text>
  </svg>
  <figcaption>Lexicographic z-index portals: just as software version <code>2.0</code> outranks <code>0.9999</code>, a root sibling at <code>z-index: 2</code> unconditionally paints over any descendant trapped inside a <code>transform</code> portal at root layer <code>0</code>.</figcaption>
</figure>

> [!TIP] The Semantic Version Mental Model for `z-index`
> Read nested stacking contexts like major/minor version numbers: `0.9999` can never surpass `2.0`. Instead of inflating `z-index`, either render overlays into a document-root DOM portal or apply `isolation: isolate` intentionally on component roots to bound their compositing blast radius.

---

## 4. Architectural Rules of Thumb

<cards cols="2">
<card title="Let Content Size Up, Let Layouts Push Down" icon="sparkles" badge="Invariant 1">

Stop hardcoding pixel heights on text containers. Pass widths and track gaps top-down via Grid or Flexbox, and let intrinsic block heights bubble up naturally so copy localization or font scaling never clips text.

</card>
<card title="Bound Component Blast Radius" icon="shield" badge="Invariant 2">

Add `isolation: isolate` on reusable cards so internal `z-index: 1` badges stay encapsulated without masquerading as global layers or drifting out of lockstep with sticky app chrome.

</card>
<card title="Streaming Shells & Zero-CLS Skeletons" icon="globe" badge="02 · Space-Time Continuum" href="./02-RENDERING-SPECTRUM-CSR-SSR-RSC-AND-ISLANDS.md">

Streamed `<Suspense>` fallbacks must reserve matching extrinsic track bounds so late-arriving server chunks swap in without triggering Cumulative Layout Shift.

</card>
<card title="Cost of Geometry in the Frame Pipeline" icon="bolt" badge="04 · Frame Budget" href="./04-BROWSER-FRAME-BUDGET-AND-EVENT-LOOP-CHOREOGRAPHY.md">

Every constraint renegotiation triggers the browser Layout stage. Trace how CSS mutations travel through the 16.67ms Event Loop and GPU Compositor pipeline.

</card>
</cards>
