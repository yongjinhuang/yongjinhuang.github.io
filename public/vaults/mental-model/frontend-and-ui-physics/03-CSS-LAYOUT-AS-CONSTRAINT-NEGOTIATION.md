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

```html preview title="display Selects a Physics Engine, Not a Paint Coat"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>display Selects a Physics Engine, Not a Paint Coat</title>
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
      max-width: 1516px;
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
    svg { display: block; width: 100%; min-width: 1516px; }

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
    <h1>display Selects a Physics Engine, Not a Paint Coat</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1516 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-css-layout-as-constraint-negotiat-0-title 03-css-layout-as-constraint-negotiat-0-desc">
        <title id="03-css-layout-as-constraint-negotiat-0-title">display Selects a Physics Engine, Not a Paint Coat</title>
        <desc id="03-css-layout-as-constraint-negotiat-0-desc">Architecture diagram for 2. display Selects a Physics Engine, Not a Paint Coat illustrating relationships across Parent Extrinsic Width, display Property, Block Formatting Context (Vertical Stack + Margin Collapse), Flex</desc>
        <defs>
          <pattern id="03-css-layout-as-constraint-negotiat-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-css-layout-as-constraint-negotiat-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-css-layout-as-constraint-negotiat-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-css-layout-as-constraint-negotiat-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-css-layout-as-constraint-negotiat-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-css-layout-as-constraint-negotiat-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 244,168 H 264 V 172 H 336" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-css-layout-as-constraint-negotiat-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 488,143 H 500 Q 508,143 508,135 V 84 Q 508,76 516,76 H 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-css-layout-as-constraint-negotiat-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,164 H 518 Q 524,164 524,170 V 170 Q 524,176 530,176 H 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-css-layout-as-constraint-negotiat-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,185 H 532 Q 540,185 540,193 V 252 Q 540,260 548,260 H 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-css-layout-as-constraint-negotiat-0-arrow)"/>
        <path class="dd-line-muted" d="M 820,80 H 832 Q 840,80 840,88 V 131 Q 840,139 848,139 H 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-css-layout-as-constraint-negotiat-0-arrow)"/>
        <path class="dd-line-muted" d="M 820,156 H 856 V 160 H 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-css-layout-as-constraint-negotiat-0-arrow)"/>
        <path class="dd-line-muted" d="M 820,264 H 864 Q 872,264 872,256 V 189 Q 872,181 880,181 H 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-css-layout-as-constraint-negotiat-0-arrow)"/>
        <path class="dd-line-muted" d="M 1152,168 H 1244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-css-layout-as-constraint-negotiat-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 244,168 H 264 V 172 H 336"/>
        <rect class="dd-mask" x="400" y="104" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="450" y="113" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BLOCK / FLOW-RO…</text>
        <rect class="dd-mask" x="538" y="157" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="556" y="166" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FLEX</text>
        <rect class="dd-mask" x="548" y="216" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="566" y="225" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GRID</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Parent Extrinsic Width">
          <rect class="dd-mask" x="48" y="140" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="140" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="146" y="172" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Parent Extrinsic Width</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: display Property">
          <rect class="dd-mask" x="336" y="120" width="152" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="336" y="120" width="152" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="344" y="126" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="364" y="135" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="412" y="179" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">display Property</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Block Formatting Context (Vertical Stack + Margin Co…, Flex Formatting ">
          <rect class="dd-mask" x="588" y="48" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="48" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="704" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Block Formatting Context</text>
          <text class="dd-txt-ink" x="704" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Vertical Stack + Margin Co…</text>
          <rect class="dd-mask" x="588" y="140" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="140" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="704" y="165" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flex Formatting Context (1D</text>
          <text class="dd-txt-ink" x="704" y="180" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content-First Tug-of-War)</text>
          <rect class="dd-mask" x="588" y="232" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="232" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="704" y="257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Grid Formatting Context (2D</text>
          <text class="dd-txt-ink" x="704" y="272" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Track-First Partition)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Child Intrinsic Probe (min-content .. max-content)">
          <rect class="dd-mask" x="920" y="120" width="232" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="920" y="120" width="232" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1036" y="165" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Child Intrinsic Probe</text>
          <text class="dd-txt-ink" x="1036" y="180" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(min-content .. max-content)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Resolved Box Geometry (x, y, w, h)">
          <rect class="dd-mask" x="1244" y="140" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1244" y="140" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1352" y="165" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Resolved Box Geometry (x,</text>
          <text class="dd-txt-ink" x="1352" y="180" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">y, w, h)</text>
        </g>
        <line class="dd-rule" x1="40" y1="352" x2="1476" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="368" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="380" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="388" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="380" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="388" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

```html preview title="Stacking Contexts: Why z-index 9999 Loses to 2"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Stacking Contexts: Why z-index 9999 Loses to 2</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">CSS COMPOSITING · LEXICOGRAPHIC Z-INDEX</p>
    <h1>Stacking Contexts: Why z-index 9999 Loses to 2</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 920 424" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="css-stacking-context-portals-title css-stacking-context-portals-desc">
        <title id="css-stacking-context-portals-title">Stacking Contexts: Why z-index 9999 Loses to 2</title>
        <desc id="css-stacking-context-portals-desc">Card A creates a transform stacking portal at root layer 0, trapping its z-index 9999 tooltip beneath a root sibling Sticky Header at z-index 2.</desc>
        <defs>
          <pattern id="css-stacking-context-portals-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="css-stacking-context-portals-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="css-stacking-context-portals-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="css-stacking-context-portals-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="css-stacking-context-portals-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#css-stacking-context-portals-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="24" y="16" width="872" height="200" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.9"/>
        <rect class="dd-mask" x="36" y="20" width="328" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="200" y="29" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">ROOT STACKING CONTEXT (HTML) — GLOBAL COMPOSITING ORDER</text>
        <rect class="dd-zone" x="48" y="44" width="336" height="152" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.9" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="60" y="48" width="288" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="204" y="57" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CARD A · TRANSFORM: TRANSLATEY(0) · ROOT LAYER 0</text>
      <g data-motion-item data-step="1" aria-label="Step 1: Tooltip trapped inside Card A transform portal">
        <rect class="dd-mask" x="72" y="80" width="288" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="72" y="80" width="288" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.4"/>
        <rect class="dd-tag-focal" x="308" y="86" width="44" height="13" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="330.0" y="95.5" fill="#bf4520" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">Z:9999</text>
        <text class="dd-txt-accent" x="216" y="112" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tooltip Child</text>
        <text class="dd-txt-muted" x="216" y="126" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Wins inside Card A, sealed at layer 0</text>
        <text class="dd-txt-soft" x="216" y="139" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Version tuple: (0, 9999)</text>
      </g>
      <g data-motion-item data-step="2" aria-label="Step 2: Root sibling Sticky Header at z-index 2 outranks portal">
        <line class="dd-line-accent" x1="360" y1="128" x2="532" y2="128" stroke="#bf4520" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#css-stacking-context-portals-arrow-accent)"/>
        <rect class="dd-mask" x="408" y="106" width="76" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="446" y="115" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOSES TO Z:2</text>
        <rect class="dd-mask" x="532" y="80" width="340" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="532" y="80" width="340" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <rect class="dd-tag-ink" x="836" y="86" width="28" height="13" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="850.0" y="95.5" fill="#2d3142" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">Z:2</text>
        <text class="dd-txt-ink" x="702" y="112" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sticky Header</text>
        <text class="dd-txt-muted" x="702" y="126" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Direct participant in Root Context</text>
        <text class="dd-txt-soft" x="702" y="139" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Version tuple: (2)  &gt;  (0, 9999)</text>
      </g>
      <g data-motion-item data-step="3" aria-label="Step 3: Compositor flattens Card A to layer 0 beneath Sticky Header">
        <path class="dd-line-accent" d="M 216,176 V 236 Q 216,244 224,244 H 352 Q 360,244 360,252 V 276" fill="none" stroke="#bf4520" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#css-stacking-context-portals-arrow-accent)"/>
        <path class="dd-line-muted" d="M 702,176 V 236 Q 702,244 694,244 H 568 Q 560,244 560,252 V 276" fill="none" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#css-stacking-context-portals-arrow)"/>
        <rect class="dd-mask" x="242" y="222" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="288" y="231" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TUPLE (0, 9999)</text>
        <rect class="dd-mask" x="602" y="222" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="632" y="231" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TUPLE (2)</text>
        <rect class="dd-mask" x="236" y="276" width="448" height="72" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="236" y="276" width="448" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <rect class="dd-tag-muted" x="636" y="282" width="40" height="13" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="656.0" y="291.5" fill="#4f5d75" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">PAINT</text>
        <text class="dd-txt-ink" x="460" y="314" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser Compositor Paint Order</text>
        <text class="dd-txt-muted" x="460" y="328" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Layer 0: Card A + Tooltip  &lt;  Layer 2: Sticky Header</text>
      </g>
        <line class="dd-rule" x1="24" y1="380" x2="896" y2="380" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="400" fill="#5a6580" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
        <rect class="dd-box-focal" x="92" y="391" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="114" y="400" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Trapped descendant (0, 9999)</text>
        <rect class="dd-box-backend" x="294" y="391" width="16" height="12" rx="3" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="316" y="400" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Root context sibling (2)</text>
        <rect class="dd-box-store" x="472" y="391" width="16" height="12" rx="3" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="494" y="400" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Compositor output</text>
        <line class="dd-line-accent" x1="610" y1="397" x2="630" y2="397" stroke="#bf4520" stroke-width="1.3" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="636" y="400" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Portal boundary loss</text>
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
