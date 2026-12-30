# Deep Modules & Clean Seams: Designing Abstractions That Don’t Leak

> [!TIP]
> **Mental Model Thesis:** An abstraction earns its keep only when its public **interface is dramatically narrower than the complexity it absorbs**. Shallow wrappers that mirror every knob under the hood double cognitive load for humans and squander precious context tokens for AI coding agents.

---

## 1. Ousterhout’s Iceberg: Module Geometry in the AI Era

In *A Philosophy of Software Design*, John Ousterhout models every software module as a geometric rectangle:

- **Top Edge (Interface Width):** Every signature, parameter, ordering constraint, error mode, and side effect a caller must hold in working memory.
- **Submerged Area (Implementation Depth):** All the **irreducible** protocol quirks, concurrency locks, retries, and edge cases hidden beneath the waterline.

In 2027, this geometry governs **AI navigability** just as fiercely as human comprehension. A **deep module** lets an agent read 15 lines of type signatures and safely wield 30,000 lines of battle-tested machinery. A **shallow pass-through wrapper** forces both humans and agents to peel back five ceremonial files just to trace a single mutation.

Click through the five canonical architectures below — or drag the geometry sliders — to watch how interface width and submerged depth transform **Context-Token Leverage**.

```html preview title="Interactive Module Geometry: Deep Iceberg vs Shallow Pass-Through Wrapper"
<style>
  :root {
    --ice-surface: rgba(15, 23, 42, 0.035);
    --ice-card: rgba(255, 255, 255, 0.9);
    --ice-border: var(--docs-border, rgba(15, 23, 42, 0.12));
    --ice-fg: var(--docs-fg, #1e293b);
    --ice-heading: var(--docs-heading, #0f172a);
    --ice-muted: var(--docs-muted, #64748b);
    --ice-accent: var(--docs-accent, #0ea5e9);
    --ice-sky: rgba(14, 165, 233, 0.05);
    --ice-sea: rgba(14, 116, 144, 0.12);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --ice-surface: rgba(255, 255, 255, 0.035);
      --ice-card: rgba(22, 26, 36, 0.92);
      --ice-sky: rgba(56, 189, 248, 0.04);
      --ice-sea: rgba(8, 47, 73, 0.52);
    }
  }
  :root[data-theme="dark"], .dark {
    --ice-surface: rgba(255, 255, 255, 0.035);
    --ice-card: rgba(22, 26, 36, 0.92);
    --ice-sky: rgba(56, 189, 248, 0.04);
    --ice-sea: rgba(8, 47, 73, 0.52);
  }

  .ice-lab {
    border: 1px solid var(--ice-border);
    border-radius: 14px;
    background: var(--ice-surface);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 11px;
    user-select: none;
  }
  .preset-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .mod-pill {
    padding: 5.5px 10px;
    border-radius: 8px;
    border: 1px solid var(--ice-border);
    background: var(--ice-card);
    color: var(--ice-fg);
    font-size: 11.8px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .mod-pill:hover {
    border-color: var(--ice-accent);
  }
  .mod-pill.active[data-kind="deep"] {
    background: rgba(16, 185, 129, 0.15);
    color: #10b981;
    border-color: #10b981;
  }
  .mod-pill.active[data-kind="shallow"] {
    background: rgba(245, 158, 11, 0.16);
    color: #d97706;
    border-color: #f59e0b;
  }
  :root[data-theme="dark"] .mod-pill.active[data-kind="shallow"],
  .dark .mod-pill.active[data-kind="shallow"] {
    color: #fbbf24;
  }
  .mod-pill.active[data-kind="leaky"] {
    background: rgba(244, 63, 94, 0.16);
    color: #f43f5e;
    border-color: #f43f5e;
  }

  .stage-split {
    display: grid;
    grid-template-columns: 1.35fr 1fr;
    gap: 12px;
    align-items: stretch;
  }
  @media (max-width: 640px) {
    .stage-split {
      grid-template-columns: 1fr;
    }
  }

  .ocean-box {
    position: relative;
    height: 300px;
    border-radius: 12px;
    border: 1px solid var(--ice-border);
    background: var(--ice-card);
    overflow: hidden;
  }
  .ocean-svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .morph-rect {
    transition: all 0.42s cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes waveSlide {
    0% { transform: translateX(0); }
    100% { transform: translateX(-48px); }
  }
  .wave-anim {
    animation: waveSlide 3.6s linear infinite;
  }
  @keyframes leakPulse {
    0%, 100% { stroke-dashoffset: 0; opacity: 0.95; }
    50% { stroke-dashoffset: -16; opacity: 0.55; }
  }
  .leak-ray {
    stroke-dasharray: 5 4;
    animation: leakPulse 1.2s linear infinite;
  }

  .inspector-panel {
    border: 1px solid var(--ice-border);
    border-radius: 12px;
    background: var(--ice-card);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 10px;
  }
  .verdict-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 6px;
    width: fit-content;
  }
  .mod-title {
    font-size: 15px;
    font-weight: 800;
    color: var(--ice-heading);
    margin: 4px 0 2px;
  }
  .detail-block {
    font-size: 12px;
    line-height: 1.48;
    color: var(--ice-fg);
  }
  .detail-label {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--ice-muted);
    display: block;
    margin-bottom: 2px;
  }
  .ratio-box {
    border-top: 1px solid var(--ice-border);
    padding-top: 9px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ratio-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 11.5px;
    font-weight: 700;
  }
  .ratio-num {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 16px;
    font-weight: 800;
  }
  .meter-track {
    height: 7px;
    border-radius: 999px;
    background: rgba(148, 163, 184, 0.22);
    overflow: hidden;
  }
  .meter-fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.35s ease, background 0.35s ease;
  }
  .scrubber-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    padding: 8px 12px;
    border-radius: 10px;
    border: 1px solid var(--ice-border);
    background: var(--ice-card);
    font-size: 11.5px;
  }
  .scrub-item {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .scrub-item label {
    display: flex;
    justify-content: space-between;
    font-weight: 700;
    color: var(--ice-muted);
  }
  .scrub-item input[type="range"] {
    width: 100%;
    accent-color: var(--ice-accent);
    cursor: pointer;
  }
</style>

<div class="ice-lab">
  <div class="preset-bar">
    <button type="button" class="mod-pill active" data-id="unix" data-kind="deep">Unix File Descriptor (open/read/write)</button>
    <button type="button" class="mod-pill" data-id="gc" data-kind="deep">Garbage Collector</button>
    <button type="button" class="mod-pill" data-id="sqlite" data-kind="deep">SQLite</button>
    <button type="button" class="mod-pill" data-id="wrapper" data-kind="shallow">Enterprise Pass-Through Wrapper</button>
    <button type="button" class="mod-pill" data-id="orm" data-kind="leaky">Leaky ORM N+1</button>
  </div>

  <div class="stage-split">
    <div class="ocean-box">
      <svg class="ocean-svg" viewBox="0 0 420 300">
        <!-- Sky & Sea Zones (oversized horizontally to span any container aspect ratio without text distortion) -->
        <rect x="-300" y="0" width="1020" height="92" fill="var(--ice-sky)" />
        <rect x="-300" y="92" width="1020" height="208" fill="var(--ice-sea)" />

        <!-- Zone Labels -->
        <text id="skyLabel" x="14" y="20" font-size="10" font-weight="700" fill="#64748b" style="transition: opacity 0.22s ease;">ABOVE WATER: CALLER COGNITIVE &amp; CONTEXT COST</text>
        <text x="14" y="288" font-size="10" font-weight="700" fill="#0ea5e9">BELOW WATERLINE: HIDDEN IMPLEMENTATION COMPLEXITY</text>

        <!-- Interface Width Bracket (Above Water) -->
        <line id="brLine" class="morph-rect" x1="168" y1="44" x2="252" y2="44" stroke="#10b981" stroke-width="2.2" />
        <line id="brLeft" class="morph-rect" x1="168" y1="39" x2="168" y2="49" stroke="#10b981" stroke-width="2.2" />
        <line id="brRight" class="morph-rect" x1="252" y1="39" x2="252" y2="49" stroke="#10b981" stroke-width="2.2" />
        <text id="brLabel" x="210" y="34" font-size="10.5" font-weight="700" text-anchor="middle" fill="#10b981">Narrow Rim (16%)</text>

        <!-- Above-Water Interface Rim -->
        <rect id="rimRect" class="morph-rect" x="168" y="64" width="84" height="28" rx="5" fill="rgba(16, 185, 129, 0.22)" stroke="#10b981" stroke-width="2" />

        <!-- Submerged Implementation Body -->
        <rect id="bodyRect" class="morph-rect" x="118" y="92" width="184" height="172" rx="8" fill="rgba(14, 165, 233, 0.24)" stroke="#0ea5e9" stroke-width="2" />
        <text id="areaLabel" x="210" y="182" font-size="11.5" font-weight="700" text-anchor="middle" fill="#0ea5e9">Deep Absorbed Complexity</text>

        <!-- Leak Fissures (Visible when Leaky Module active) -->
        <g id="leakGroup" style="opacity:0; transition: opacity 0.25s ease;">
          <path class="leak-ray" d="M 145 145 L 130 28" stroke="#f43f5e" stroke-width="2.4" fill="none" />
          <path class="leak-ray" d="M 210 155 L 210 24" stroke="#f43f5e" stroke-width="2.6" fill="none" />
          <path class="leak-ray" d="M 275 145 L 292 28" stroke="#f43f5e" stroke-width="2.4" fill="none" />
          <text x="210" y="20" font-size="10.5" font-weight="800" text-anchor="middle" fill="#f43f5e">⚡ LEAKING INTERNALS: N+1 QUERIES &amp; LAZY EXCEPTIONS!</text>
        </g>

        <!-- Animated Waterline -->
        <g class="wave-anim">
          <path d="M -288 92 Q -276 87, -264 92 T -240 92 T -192 92 T -144 92 T -96 92 T -48 92 T 0 92 T 48 92 T 96 92 T 144 92 T 192 92 T 240 92 T 288 92 T 336 92 T 384 92 T 432 92 T 480 92 T 528 92 T 576 92 T 624 92 T 672 92 T 720 92 T 768 92" fill="none" stroke="#38bdf8" stroke-width="2.2" />
        </g>
      </svg>
    </div>

    <div class="inspector-panel">
      <div>
        <span class="verdict-chip" id="vChip">DEEP MODULE ARCHETYPE</span>
        <div class="mod-title" id="vTitle">Unix File Descriptor</div>
      </div>

      <div class="detail-block">
        <span class="detail-label">Public Seam (What Callers &amp; Agents Read)</span>
        <div id="vSurface">5 syscalls (<code>open, read, write, lseek, close</code>) + an integer descriptor. Fits in ~60 tokens.</div>
      </div>

      <div class="detail-block">
        <span class="detail-label">Submerged Machinery (Hidden Below Water)</span>
        <div id="vSubmerged">VFS switch, kernel page cache, ext4 extent trees, block elevator, NVMe DMA queues, sector retries.</div>
      </div>

      <div class="ratio-box">
        <div class="ratio-header">
          <span>Context-Token Leverage Ratio</span>
          <span class="ratio-num" id="vRatio" style="color:#10b981">48.0x</span>
        </div>
        <div class="meter-track">
          <div class="meter-fill" id="vMeter" style="width:90%; background:#10b981;"></div>
        </div>
      </div>
    </div>
  </div>

  <div class="scrubber-row">
    <div class="scrub-item">
      <label><span>Interface Cognitive Width (Top Edge)</span><span id="wVal">16%</span></label>
      <input type="range" id="wSlider" min="6" max="92" value="16" />
    </div>
    <div class="scrub-item">
      <label><span>Submerged Complexity Depth (Area)</span><span id="dVal">88%</span></label>
      <input type="range" id="dSlider" min="8" max="95" value="88" />
    </div>
  </div>
</div>

<script>
(function() {
  const PRESETS = {
    unix: {
      title: 'Unix File Descriptor (POSIX I/O)',
      chip: 'DEEP MODULE MASTERPIECE',
      color: '#10b981',
      widthPct: 16,
      depthPct: 88,
      leaky: false,
      surface: '5 syscalls (<code>open, read, write, lseek, close</code>) + sequential byte-stream invariant. Zero storage device types leaked.',
      submerged: 'VFS indirection, read-ahead page cache, journaling crash recovery, NVMe submission queues, DMA scatter-gather.'
    },
    gc: {
      title: 'Tracing Garbage Collector',
      chip: 'ZERO-SURFACE DEEP MODULE',
      color: '#10b981',
      widthPct: 7,
      depthPct: 94,
      leaky: false,
      surface: '<strong>Zero explicit free() API.</strong> Callers simply let references go out of scope — dangling-pointer bugs are defined out of existence.',
      submerged: 'Concurrent tri-color mark-sweep, generational nurseries, write barriers, safepoints, heap compaction.'
    },
    sqlite: {
      title: 'SQLite Embedded Engine',
      chip: 'DEEP DECLARATIVE SEAM',
      color: '#10b981',
      widthPct: 20,
      depthPct: 86,
      leaky: false,
      surface: 'Declarative SQL string + single-file ACID transaction contract. Callers state <em>what</em> rows they want, never <em>how</em>.',
      submerged: 'Bytecode VM, cost-based join planner, B-Tree page splitter, write-ahead log (WAL), cross-OS fsync durability.'
    },
    wrapper: {
      title: 'Enterprise Pass-Through Service',
      chip: 'SHALLOW PASS-THROUGH TAX',
      color: '#f59e0b',
      widthPct: 86,
      depthPct: 12,
      leaky: false,
      surface: '<code>UserManagerImpl</code> + 14-field DTO + 9 delegation methods mirroring the repository signature one-for-one.',
      submerged: 'Almost nothing: forwards arguments straight through without enforcing a single new domain invariant.'
    },
    orm: {
      title: 'Leaky Magic ORM Wrapper',
      chip: 'LEAKY ABSTRACTION TRAP',
      color: '#f43f5e',
      widthPct: 74,
      depthPct: 44,
      leaky: true,
      surface: 'Active-record entities masquerading as plain in-memory objects with implicit lazy-loading getters and lifecycle hooks.',
      submerged: 'Hides SQL until scale hits — then leaks <code>N+1 SELECT</code> storms, detached-session crashes, and lock escalation.'
    }
  };

  const rimRect = document.getElementById('rimRect');
  const bodyRect = document.getElementById('bodyRect');
  const brLine = document.getElementById('brLine');
  const brLeft = document.getElementById('brLeft');
  const brRight = document.getElementById('brRight');
  const brLabel = document.getElementById('brLabel');
  const areaLabel = document.getElementById('areaLabel');
  const leakGroup = document.getElementById('leakGroup');
  const skyLabel = document.getElementById('skyLabel');

  const vChip = document.getElementById('vChip');
  const vTitle = document.getElementById('vTitle');
  const vSurface = document.getElementById('vSurface');
  const vSubmerged = document.getElementById('vSubmerged');
  const vRatio = document.getElementById('vRatio');
  const vMeter = document.getElementById('vMeter');
  const wSlider = document.getElementById('wSlider');
  const dSlider = document.getElementById('dSlider');
  const wVal = document.getElementById('wVal');
  const dVal = document.getElementById('dVal');

  function updateGeometry(wPct, dPct, meta) {
    wVal.textContent = wPct + '%';
    dVal.textContent = dPct + '%';

    const cx = 210;
    const rimW = Math.round(28 + (wPct / 100) * 310);
    const rimX = Math.round(cx - rimW / 2);

    const bodyW = Math.max(rimW, Math.round(150 + (dPct / 100) * 140));
    const bodyX = Math.round(cx - bodyW / 2);
    const bodyH = Math.round(18 + (dPct / 100) * 162);

    const rawLeverage = (dPct * 8.5) / Math.max(6, wPct) * (meta && meta.leaky ? 0.35 : 1);
    const lev = Math.max(0.1, Math.min(99, rawLeverage));

    let statusColor = '#10b981';
    if (meta && meta.leaky) statusColor = '#f43f5e';
    else if (lev < 2.2) statusColor = '#f59e0b';

    rimRect.setAttribute('x', rimX);
    rimRect.setAttribute('width', rimW);
    rimRect.setAttribute('stroke', statusColor);
    rimRect.setAttribute('fill', statusColor === '#10b981'
      ? 'rgba(16, 185, 129, 0.22)'
      : (statusColor === '#f43f5e' ? 'rgba(244, 63, 94, 0.22)' : 'rgba(245, 158, 11, 0.22)'));

    brLine.setAttribute('x1', rimX);
    brLine.setAttribute('x2', rimX + rimW);
    brLine.setAttribute('stroke', statusColor);
    brLeft.setAttribute('x1', rimX);
    brLeft.setAttribute('x2', rimX);
    brLeft.setAttribute('stroke', statusColor);
    brRight.setAttribute('x1', rimX + rimW);
    brRight.setAttribute('x2', rimX + rimW);
    brRight.setAttribute('stroke', statusColor);

    brLabel.setAttribute('fill', statusColor);
    brLabel.textContent = (wPct <= 26 ? 'Narrow Seam (' : 'Wide Costly Surface (') + wPct + '%)';

    bodyRect.setAttribute('x', bodyX);
    bodyRect.setAttribute('width', bodyW);
    bodyRect.setAttribute('height', bodyH);

    areaLabel.setAttribute('y', Math.min(255, 92 + bodyH / 2 + 4));
    areaLabel.textContent = dPct >= 55 ? 'Deep Absorbed Complexity' : 'Wafer-Thin Delegation';

    const isLeaky = Boolean(meta && meta.leaky);
    leakGroup.style.opacity = isLeaky ? '1' : '0';
    skyLabel.style.opacity = isLeaky ? '0' : '1';

    vRatio.textContent = lev.toFixed(1) + 'x';
    vRatio.style.color = statusColor;
    vMeter.style.width = Math.min(100, Math.max(6, lev * 2.1)) + '%';
    vMeter.style.background = statusColor;

    if (meta) {
      vChip.textContent = meta.chip;
      vChip.style.background = statusColor + '24';
      vChip.style.color = statusColor;
      vTitle.textContent = meta.title;
      vSurface.innerHTML = meta.surface;
      vSubmerged.innerHTML = meta.submerged;
    } else {
      const customDeep = lev >= 4;
      const c = customDeep ? '#10b981' : '#f59e0b';
      vChip.textContent = customDeep ? 'CUSTOM DEEP MODULE' : 'CUSTOM SHALLOW MODULE';
      vChip.style.background = c + '24';
      vChip.style.color = c;
      vTitle.textContent = 'Custom Sculpted Seam';
      vSurface.innerHTML = customDeep
        ? 'Compact contract that hides internal mechanics behind domain invariants.'
        : 'Wide caller surface relative to implementation depth — callers pay high context overhead.';
      vSubmerged.innerHTML = dPct >= 50
        ? 'Substantial algorithmic, I/O, or state-machine complexity absorbed inside the boundary.'
        : 'Minimal internal logic; consider folding this wrapper directly into its neighbor.';
    }
  }

  document.querySelectorAll('.mod-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mod-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const m = PRESETS[btn.dataset.id];
      wSlider.value = m.widthPct;
      dSlider.value = m.depthPct;
      updateGeometry(m.widthPct, m.depthPct, m);
    });
  });

  function onScrub() {
    document.querySelectorAll('.mod-pill').forEach(b => b.classList.remove('active'));
    updateGeometry(Number(wSlider.value), Number(dSlider.value), null);
  }
  wSlider.addEventListener('input', onScrub);
  dSlider.addEventListener('input', onScrub);

  updateGeometry(PRESETS.unix.widthPct, PRESETS.unix.depthPct, PRESETS.unix);
})();
</script>
```

---

## 2. Spolsky’s Law of Leaky Abstractions

Joel Spolsky observed a sobering **invariant**: *all non-trivial abstractions, to some degree, are leaky*. An abstraction can hide **how** something works during the happy path, yet physical constraints — packet loss, disk page splits, frame budgets — inevitably punch upward through the seam under stress.

```html preview title="Leaky Abstractions Across Three Canonical Stacks"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Leaky Abstractions Across Three Canonical Stacks</title>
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
    svg { display: block; width: 100%; min-width: 1000px; }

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
    <p class="eyebrow">SEAM DESIGN · SPOLSKY&#x27;S LAW</p>
    <h1>Leaky Abstractions Across Three Canonical Stacks</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="spolsky-leaky-abstractions-title spolsky-leaky-abstractions-desc">
        <title id="spolsky-leaky-abstractions-title">Leaky Abstractions Across Three Canonical Stacks</title>
        <desc id="spolsky-leaky-abstractions-desc">Comparison of network, relational SQL, and reactive UI stacks showing how physical substrate constraints leak upward under stress.</desc>
        <defs>
          <pattern id="spolsky-leaky-abstractions-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="spolsky-leaky-abstractions-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="spolsky-leaky-abstractions-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="spolsky-leaky-abstractions-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="spolsky-leaky-abstractions-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#spolsky-leaky-abstractions-dots)" opacity="0.55"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Happy-path abstraction promises">
          <rect class="dd-zone" x="24" y="20" width="304" height="348" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
          <text class="dd-txt-muted" x="40" y="42" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.16em" fill="#4f5d75">01 · NETWORK TRANSPORT</text>
          <rect class="dd-mask" x="44" y="60" width="264" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="44" y="60" width="264" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <rect class="dd-tag-ink" x="56" y="68" width="80" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
          <text class="dd-txt-ink" x="62" y="78" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#2d3142">ABSTRACTION</text>
          <text class="dd-txt-ink" x="56" y="98" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">TCP Ordered Byte Stream</text>
          <text class="dd-txt-muted" x="56" y="114" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Promise: Reliable in-order delivery</text>
          <rect class="dd-zone" x="348" y="20" width="304" height="348" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
          <text class="dd-txt-muted" x="364" y="42" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.16em" fill="#4f5d75">02 · RELATIONAL QUERY</text>
          <rect class="dd-mask" x="368" y="60" width="264" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="60" width="264" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <rect class="dd-tag-ink" x="380" y="68" width="80" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
          <text class="dd-txt-ink" x="386" y="78" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#2d3142">ABSTRACTION</text>
          <text class="dd-txt-ink" x="380" y="98" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Declarative SQL Set Algebra</text>
          <text class="dd-txt-muted" x="380" y="114" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Promise: Equivalent queries match</text>
          <rect class="dd-zone" x="672" y="20" width="304" height="348" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
          <text class="dd-txt-muted" x="688" y="42" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.16em" fill="#4f5d75">03 · REACTIVE UI</text>
          <rect class="dd-mask" x="692" y="60" width="264" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="692" y="60" width="264" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <rect class="dd-tag-ink" x="704" y="68" width="80" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
          <text class="dd-txt-ink" x="710" y="78" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#2d3142">ABSTRACTION</text>
          <text class="dd-txt-ink" x="704" y="98" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Declarative UI = f(State)</text>
          <text class="dd-txt-muted" x="704" y="114" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Promise: Forget manual DOM diffs</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Underlying physical substrates">
          <rect class="dd-mask" x="44" y="276" width="264" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="44" y="276" width="264" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
          <rect class="dd-tag-muted" x="56" y="284" width="68" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.9"/>
          <text class="dd-txt-muted" x="62" y="294" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#4f5d75">SUBSTRATE</text>
          <text class="dd-txt-ink" x="56" y="314" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Lossy IP Packets &amp; Wi-Fi</text>
          <text class="dd-txt-muted" x="56" y="330" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Dropped frames · BGP flaps</text>
          <text class="dd-txt-muted" x="56" y="343" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Congestion window halving</text>
          <rect class="dd-mask" x="368" y="276" width="264" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="276" width="264" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
          <rect class="dd-tag-muted" x="380" y="284" width="68" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.9"/>
          <text class="dd-txt-muted" x="386" y="294" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#4f5d75">SUBSTRATE</text>
          <text class="dd-txt-ink" x="380" y="314" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">B-Tree Pages, WAL &amp; Locks</text>
          <text class="dd-txt-muted" x="380" y="330" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">8KB buffer pool eviction</text>
          <text class="dd-txt-muted" x="380" y="343" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Stale stats · row lock queues</text>
          <rect class="dd-mask" x="692" y="276" width="264" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="692" y="276" width="264" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
          <rect class="dd-tag-muted" x="704" y="284" width="68" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.9"/>
          <text class="dd-txt-muted" x="710" y="294" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#4f5d75">SUBSTRATE</text>
          <text class="dd-txt-ink" x="704" y="314" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Main Thread &amp; Layout Tree</text>
          <text class="dd-txt-muted" x="704" y="330" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">16.6ms frame budget · GC</text>
          <text class="dd-txt-muted" x="704" y="343" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Referential equality · reflow</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Stress leaks punching upward through the seam">
          <line class="dd-line-accent" x1="176" y1="276" x2="176" y2="236" stroke="#bf4520" stroke-width="1.5" stroke-dasharray="4,3" marker-end="url(#spolsky-leaky-abstractions-arrow-accent)"/>
          <line class="dd-line-accent" x1="176" y1="168" x2="176" y2="128" stroke="#bf4520" stroke-width="1.5" stroke-dasharray="4,3" marker-end="url(#spolsky-leaky-abstractions-arrow-accent)"/>
          <rect class="dd-mask" x="44" y="168" width="264" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="44" y="168" width="264" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="56" y="176" width="80" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
          <text class="dd-txt-accent" x="62" y="186" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#bf4520">STRESS LEAK</text>
          <text class="dd-txt-ink" x="56" y="206" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Head-of-Line Stall</text>
          <text class="dd-txt-muted" x="56" y="222" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">2% packet loss freezes stream</text>
          <line class="dd-line-accent" x1="500" y1="276" x2="500" y2="236" stroke="#bf4520" stroke-width="1.5" stroke-dasharray="4,3" marker-end="url(#spolsky-leaky-abstractions-arrow-accent)"/>
          <line class="dd-line-accent" x1="500" y1="168" x2="500" y2="128" stroke="#bf4520" stroke-width="1.5" stroke-dasharray="4,3" marker-end="url(#spolsky-leaky-abstractions-arrow-accent)"/>
          <rect class="dd-mask" x="368" y="168" width="264" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="168" width="264" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <rect class="dd-tag-focal" x="380" y="176" width="80" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
          <text class="dd-txt-accent" x="386" y="186" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#bf4520">STRESS LEAK</text>
          <text class="dd-txt-ink" x="380" y="206" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Plan Flip (3ms to 40s)</text>
          <text class="dd-txt-muted" x="380" y="222" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Sequential scan saturates IOPS</text>
          <line class="dd-line-accent" x1="824" y1="276" x2="824" y2="236" stroke="#bf4520" stroke-width="1.5" stroke-dasharray="4,3" marker-end="url(#spolsky-leaky-abstractions-arrow-accent)"/>
          <line class="dd-line-accent" x1="824" y1="168" x2="824" y2="128" stroke="#bf4520" stroke-width="1.5" stroke-dasharray="4,3" marker-end="url(#spolsky-leaky-abstractions-arrow-accent)"/>
          <rect class="dd-mask" x="692" y="168" width="264" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="692" y="168" width="264" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="704" y="176" width="80" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
          <text class="dd-txt-accent" x="710" y="186" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.12em" fill="#bf4520">STRESS LEAK</text>
          <text class="dd-txt-ink" x="704" y="206" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Cascading Re-renders</text>
          <text class="dd-txt-muted" x="704" y="222" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Dropped frames &amp; layout thrash</text>
        </g>
        <line class="dd-rule" x1="24" y1="392" x2="976" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="420" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="500" letter-spacing="0.18em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-backend" x="104" y="410" width="16" height="12" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="128" y="420" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Abstraction promise</text>
        <rect class="dd-box-store" x="292" y="410" width="16" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="316" y="420" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Physical substrate</text>
        <rect class="dd-box-focal" x="468" y="410" width="16" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="492" y="420" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Severe latency cliff</text>
        <rect class="dd-box-security" x="660" y="410" width="16" height="12" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="684" y="420" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Seam leak under stress</text>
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

---

## 3. Pass-Through Layer Cakes vs. Clean Seams with Escape Hatches

Great abstractions never pretend the physical substrate does not exist. Instead, they **pull 95% of complexity downward** behind a narrow **single source of truth** while providing an explicit, type-safe **escape hatch** for the 5% of callers that genuinely need raw control.

```html preview title="Pass-Through Layer Cakes vs. Clean Seams with Escape Ha"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pass-Through Layer Cakes vs. Clean Seams with Escape Ha</title>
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
      max-width: 1320px;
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
    svg { display: block; width: 100%; min-width: 1320px; }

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
    <p class="eyebrow">Architecture · Mental Model</p>
    <h1>Pass-Through Layer Cakes vs. Clean Seams with Escape Ha</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1320 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-leaky-abstractions-deep-modules-a-0-title 02-leaky-abstractions-deep-modules-a-0-desc">
        <title id="02-leaky-abstractions-deep-modules-a-0-title">Pass-Through Layer Cakes vs. Clean Seams with Escape Ha</title>
        <desc id="02-leaky-abstractions-deep-modules-a-0-desc">Architecture diagram for 3. Pass-Through Layer Cakes vs. Clean Seams with Escape Ha illustrating relationships across Controller (DTO), UserService (Pass-Through), UserManager (Pass-Through), UserRepo (Leaky ORM) and 4 r</desc>
        <defs>
          <pattern id="02-leaky-abstractions-deep-modules-a-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-leaky-abstractions-deep-modules-a-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-leaky-abstractions-deep-modules-a-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-leaky-abstractions-deep-modules-a-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-leaky-abstractions-deep-modules-a-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-leaky-abstractions-deep-modules-a-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 224,156 H 252 Q 260,156 260,148 V 120 Q 260,112 268,112 H 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-leaky-abstractions-deep-modules-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 588,116 H 616 Q 624,116 624,124 V 152 Q 624,160 632,160 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-leaky-abstractions-deep-modules-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 952,152 H 980 Q 988,152 988,160 V 204 Q 988,212 996,212 H 1084" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-leaky-abstractions-deep-modules-a-0-arrow)"/>
        <path class="dd-line-accent" d="M 224,251 H 268 Q 276,251 276,243 V 224 Q 276,216 284,216 H 388" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-leaky-abstractions-deep-modules-a-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 568,208 H 632 Q 640,208 640,216 V 247 Q 640,255 648,255 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-leaky-abstractions-deep-modules-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,273 H 284 Q 292,273 292,281 V 304 Q 292,312 300,312 H 380" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-leaky-abstractions-deep-modules-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,316 H 648 Q 656,316 656,308 V 285 Q 656,277 664,277 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-leaky-abstractions-deep-modules-a-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,251 H 268 Q 276,251 276,243 V 224 Q 276,216 284,216 H 388"/>
        <rect class="dd-mask" x="279" y="293" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="325" y="302" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5% RAW CONTROL</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Controller (DTO), Caller">
          <rect class="dd-mask" x="72" y="124" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="124" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="148" y="167" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Controller (DTO)</text>
          <rect class="dd-mask" x="72" y="224" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="72" y="224" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="80" y="230" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="96" y="239" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="148" y="273" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Caller</text>
          <text class="dd-wm-accent" x="216" y="294" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: UserService (Pass-Through), Ledger.transfer(cmd), Ledger.withRawTx(sql)">
          <rect class="dd-mask" x="364" y="80" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="80" width="224" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="86" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="388" y="95" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="476" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UserService (Pass-Through)</text>
          <rect class="dd-mask" x="388" y="180" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="180" width="180" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="396" y="186" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="414" y="195" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="478" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger.transfer(cmd)</text>
          <rect class="dd-mask" x="380" y="280" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="380" y="280" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="388" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="402" y="295" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="474" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger.withRawTx(sql)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: UserManager (Pass-Through), Deep Engine (Idempotency + Locks + Retry)">
          <rect class="dd-mask" x="728" y="124" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="728" y="124" width="224" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="736" y="130" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="752" y="139" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="840" y="167" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UserManager (Pass-Through)</text>
          <rect class="dd-mask" x="728" y="224" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="728" y="224" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="736" y="230" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="750" y="239" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="840" y="266" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deep Engine (Idempotency +</text>
          <text class="dd-txt-ink" x="840" y="281" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Locks + Retry)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: UserRepo (Leaky ORM)">
          <rect class="dd-mask" x="1084" y="180" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="1084" y="180" width="180" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="1092" y="186" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1108" y="195" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="1174" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UserRepo (Leaky ORM)</text>
        </g>
        <line class="dd-rule" x1="40" y1="428" x2="1280" y2="428" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="444" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="456" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="456" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="275" y="456" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="385" y="456" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

<tabs>
  <tab title="Surface Syntax Illusion (Leaky Config Bag)">

```typescript
// Shallow wrapper leaks HTTP retry mechanics, lock isolation levels, and serialization
// flags onto every caller — creating a combinatorial explosion of invalid states!
await ledgerClient.postEntry(payload, {
  isolationLevel: 'SERIALIZABLE',
  retryCount: 3,
  useJitter: true,
  lockTimeoutMs: 1500,
  flushWalImmediately: true,
});
```

  </tab>
  <tab title="Underlying Invariant Reality (Deep Domain Seam)">

```typescript
// Deep seam speaks pure domain intent; serializable locking, full-jitter retries,
// and idempotent deduplication are absorbed below the waterline by default.
await ledger.transfer({
  transferId: cmd.id, // Single idempotency anchor
  fromAccount: cmd.source,
  toAccount: cmd.dest,
  amountCents: cmd.cents,
});
```

  </tab>
</tabs>

---

## 4. Four Litmus Tests for Seam Design

<accordion title="1. Does changing one business rule touch five pass-through files?" open>

If adding a single field forces lockstep edits across `Controller -> ServiceInterface -> ServiceImpl -> Mapper -> Repository`, those boundaries are **isomorphic** clones rather than true seams. Collapse pass-through layers until each boundary hides a distinct secret.

</accordion>

<accordion title="2. Can you define error cases out of existence?">

Before throwing a new exception onto your callers, ask whether the module can **reify** the edge case safely internally — just as Unix `unlink` defers inode reclamation when a file is still open instead of crashing active readers, or idempotent keys absorb duplicate retries silently.

</accordion>

<accordion title="3. Do you offer an intentional escape hatch instead of a leaky default?">

SQL hides B-Trees by default yet offers `EXPLAIN ANALYZE`; React hides DOM mutation yet offers `useRef`. Pair a clean 95% declarative seam with a quarantined 5% **escape hatch** so performance tuning never requires ripping out the entire abstraction.

</accordion>

<accordion title="4. Can an AI coding agent verify the module from its boundary alone?">

Clean seams double as deterministic verification boundaries. When a module owns its state invariants with high **orthogonality**, humans and agents can property-test the narrow public port exhaustively without mocking twelve internal collaborators.

</accordion>

> [!NOTE]
> **Connect the Mental Models:** Revisit [Loops, Bottlenecks & Leverage Points](./00-README.md) to see why clean seams sit near the top of the leverage hierarchy, check [Retry Storms & Metastable Collapse](./01-FEEDBACK-LOOPS-RETRY-STORMS-AND-METASTABLE-FAILURES.md) to harden retry logic below your waterline, and continue to [Steering AI Agents with Architectural Mental Models](./04-STEERING-AI-AGENTS-WITH-ARCHITECTURAL-MENTAL-MODELS.md) to put deep-module seams to work in agentic codebases.
