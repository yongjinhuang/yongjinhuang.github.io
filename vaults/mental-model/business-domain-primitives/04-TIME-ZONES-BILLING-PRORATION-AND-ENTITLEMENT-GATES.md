# Business Clocks: Bitemporal Time, Subscription Proration & Quotas

> [!IMPORTANT] Mental Model Thesis
> Business time is never a single overwritten `updated_at` column: **past events** belong to monotonic UTC instants, **future recurring schedules** belong to IANA wall-clock rules, **financial truth** lives on an append-only **2D bitemporal plane** (`valid_time` x `recorded_time`), and **mid-cycle proration** boils down to an exact integer-cent area integral.

---

## 1. Why Single-Timestamp Tables Lose Pennies and Rewrite History

Engineers routinely paper over temporal physics with `Date.now()`, floating-point multipliers, and in-place `UPDATE subscriptions SET plan = 'team'` mutations. Under the hood, that leaky abstraction fractures the moment Daylight Saving Time shifts a customer's midnight renewal out of lockstep, IEEE-754 rounding drops cents across ten thousand invoices, or a backdated enterprise contract silently corrupts last month's closed revenue ledger.

Peel back Stripe, Lago, or institutional core banking and three orthogonal invariants emerge:
- **Dual-Clock Coordinates**: Store historical facts in UTC, but reify future human schedules as `(local_wall_time, iana_zone, billing_anchor)` so political timezone changes never drift renewal hours.
- **Bitemporal Immutability**: Separate *when a plan held true in reality* (**Valid Time**) from *when your database learned about it* (**Recorded Time**) so retroactive adjustments commute cleanly without mutating prior snapshots.
- **Decoupled Entitlement Gates**: Amortize noisy webhook retries behind an explicit grace-period lease so transient payment failures never make production APIs grind to a halt.

---

## 2. Interactive 2D Bitemporal Plane & Mid-Cycle Proration Studio

Drag the **Upgrade Day** marker along the 30-day cycle rail (or toggle **Retroactive Backdate** and **Audit As-Of Scanner**) to inspect both the exact **Rate x Time area integral** of proration and how the event lands on the **2D Bitemporal Ledger Plane**:

```html preview title="2D Bitemporal Plane & Mid-Cycle Proration Visualizer"
<style>
  :root {
    --wrap-bg: rgba(248, 250, 252, 0.94);
    --card-bg: #ffffff;
    --ink: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, #e2e8f0);
    --accent: var(--docs-accent, #0ea5e9);
    --grid-stroke: rgba(100, 116, 139, 0.16);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --wrap-bg: rgba(15, 23, 42, 0.8);
      --card-bg: #0b1120;
      --grid-stroke: rgba(148, 163, 184, 0.14);
    }
  }
  :root[data-theme="dark"], .dark {
    --wrap-bg: rgba(15, 23, 42, 0.8);
    --card-bg: #0b1120;
    --grid-stroke: rgba(148, 163, 184, 0.14);
  }
  .bt-studio {
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--wrap-bg);
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .ctrl-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--card-bg);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 8px 11px;
  }
  .btn-group {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
  }
  .t-btn {
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    font-size: 11px;
    font-weight: 600;
    padding: 4px 9px;
    border-radius: 7px;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .t-btn:hover { border-color: var(--accent); }
  .t-btn.on {
    background: rgba(14, 165, 233, 0.15);
    border-color: #0ea5e9;
    color: #0ea5e9;
  }
  .t-btn.retro.on {
    background: rgba(139, 92, 246, 0.17);
    border-color: #8b5cf6;
    color: #8b5cf6;
  }
  .rail-box {
    background: var(--card-bg);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 8px 14px 10px;
  }
  .rail-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11.5px;
    margin-bottom: 6px;
  }
  .rail-track {
    position: relative;
    height: 26px;
    border-radius: 999px;
    background: rgba(100, 116, 139, 0.13);
    cursor: ew-resize;
    touch-action: none;
    user-select: none;
  }
  .rail-fill-old {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    border-radius: 999px 0 0 999px;
    background: rgba(100, 116, 139, 0.28);
  }
  .rail-fill-new {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    border-radius: 0 999px 999px 0;
    background: rgba(14, 165, 233, 0.28);
  }
  .rail-knob {
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #0ea5e9;
    border: 2.5px solid #ffffff;
    box-shadow: 0 1px 6px rgba(14, 165, 233, 0.55);
    pointer-events: none;
  }
  .dual-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  @media (max-width: 660px) {
    .dual-grid { grid-template-columns: 1fr; }
  }
  .viz-card {
    border: 1px solid var(--line);
    border-radius: 11px;
    background: var(--card-bg);
    padding: 9px 10px;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .viz-title {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .viz-svg {
    width: 100%;
    height: 212px;
    display: block;
    user-select: none;
  }
  .ledger-strip {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    background: var(--card-bg);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 8px 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
  }
  .eq-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .pill-credit { color: #f59e0b; font-weight: 700; }
  .pill-charge { color: #0ea5e9; font-weight: 700; }
  .pill-net {
    padding: 3px 9px;
    border-radius: 999px;
    font-weight: 800;
    background: rgba(16, 185, 129, 0.16);
    color: #10b981;
    border: 1px solid rgba(16, 185, 129, 0.4);
  }
  .pill-audit {
    padding: 3px 9px;
    border-radius: 6px;
    font-weight: 700;
    background: rgba(139, 92, 246, 0.14);
    color: #8b5cf6;
    border: 1px solid rgba(139, 92, 246, 0.38);
  }
  @keyframes laserPulse {
    0%, 100% { stroke-opacity: 0.95; }
    50% { stroke-opacity: 0.45; }
  }
  .audit-laser {
    animation: laserPulse 1.4s ease-in-out infinite;
  }
</style>

<div class="bt-studio">
  <div class="ctrl-top">
    <div class="btn-group">
      <button type="button" class="t-btn on" id="mode-upgrade">Upgrade ($30 Pro -> $90 Team)</button>
      <button type="button" class="t-btn" id="mode-downgrade">Downgrade ($90 Team -> $30 Pro)</button>
    </div>
    <div class="btn-group">
      <button type="button" class="t-btn retro on" id="toggle-retro" title="Record upgrade on Day 18, backdated to Valid Day">Backdated Correction (Rec = Day 18)</button>
      <button type="button" class="t-btn" id="audit-btn">Audit As-Of: Day 15</button>
    </div>
  </div>

  <div class="rail-box">
    <div class="rail-header">
      <strong style="color:var(--head)" id="day-readout">Effective Change Marker: Day 12 of 30 (18 days remaining)</strong>
      <span style="color:var(--muted);font-size:11px">Drag handle across 30-day cycle</span>
    </div>
    <div class="rail-track" id="cycle-rail">
      <div class="rail-fill-old" id="rail-old"></div>
      <div class="rail-fill-new" id="rail-new"></div>
      <div class="rail-knob" id="rail-knob"></div>
    </div>
  </div>

  <div class="dual-grid">
    <div class="viz-card">
      <div class="viz-title">
        <span>1. Geometric Proration Integral</span>
        <span style="color:#0ea5e9">Area = Rate ($/d) x Days</span>
      </div>
      <svg class="viz-svg" viewBox="0 0 340 212" id="area-svg">
        <defs>
          <pattern id="credit-hatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#f59e0b" stroke-width="2.4" stroke-opacity="0.65" />
          </pattern>
        </defs>
        <g id="area-content"></g>
      </svg>
    </div>

    <div class="viz-card">
      <div class="viz-title">
        <span>2. 2D Bitemporal Ledger Plane</span>
        <span style="color:#8b5cf6">Valid (X) vs Recorded (Y)</span>
      </div>
      <svg class="viz-svg" viewBox="0 0 340 212" id="bitemp-svg">
        <g id="bitemp-content"></g>
      </svg>
    </div>
  </div>

  <div class="ledger-strip">
    <div class="eq-item">
      <span class="pill-credit" id="eq-credit">Unused Credit: -1800c (-$18.00)</span>
      <span>+</span>
      <span class="pill-charge" id="eq-charge">Pro-Rata Charge: +5400c (+$54.00)</span>
      <span>=</span>
      <span class="pill-net" id="eq-net">Net Delta: +3600c (+$36.00)</span>
    </div>
    <span class="pill-audit" id="audit-readout">AS OF R15 -> Valid D13 reads Pro $30</span>
  </div>
</div>

<script>
(function () {
  var st = {
    day: 12,
    upgrade: true,
    retro: true,     // true => recorded on Day 18 (if day < 18), false => recorded on same day
    auditAfter: false // false => audit at Day 15, true => audit at Day 24
  };

  var rail = document.getElementById('cycle-rail');
  var railOld = document.getElementById('rail-old');
  var railNew = document.getElementById('rail-new');
  var railKnob = document.getElementById('rail-knob');
  var dayReadout = document.getElementById('day-readout');
  var areaContent = document.getElementById('area-content');
  var bitempContent = document.getElementById('bitemp-content');

  function el(tag, attrs, text) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, String(attrs[k]));
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function render() {
    var d = st.day;
    var rem = 30 - d;
    var oldCents = st.upgrade ? 3000 : 9000;
    var newCents = st.upgrade ? 9000 : 3000;
    var oldRate = oldCents / 30; // 100c ($1) or 300c ($3)
    var newRate = newCents / 30;

    var unusedCents = Math.round(oldRate * rem);
    var chargeCents = Math.round(newRate * rem);
    var netCents = chargeCents - unusedCents;

    var pct = (d / 30) * 100;
    railOld.style.width = pct + '%';
    railNew.style.width = (100 - pct) + '%';
    railKnob.style.left = pct + '%';
    dayReadout.textContent = 'Effective Change Marker: Day ' + d + ' of 30 (' + rem + ' days remaining)';

    document.getElementById('eq-credit').textContent =
      'Unused Credit: -' + unusedCents + 'c (-$' + (unusedCents / 100).toFixed(2) + ')';
    document.getElementById('eq-charge').textContent =
      'New Pro-Rata: +' + chargeCents + 'c (+$' + (chargeCents / 100).toFixed(2) + ')';
    var sign = netCents >= 0 ? '+' : '-';
    var absNet = Math.abs(netCents);
    document.getElementById('eq-net').textContent =
      'Net Invoice: ' + sign + absNet + 'c (' + sign + '$' + (absNet / 100).toFixed(2) + ')';

    drawArea(d, oldRate, newRate);
    drawBitemporal(d);
  }

  function drawArea(d, oldRate, newRate) {
    areaContent.innerHTML = '';
    var ox = 38, oy = 180, w = 284, h = 152;
    // Grid lines ($1, $2, $3/day)
    [1, 2, 3].forEach(function (dollars) {
      var y = oy - (dollars / 3.2) * h;
      areaContent.appendChild(el('line', { x1: ox, y1: y, x2: ox + w, y2: y, stroke: 'var(--grid-stroke)', 'stroke-width': 1 }));
      areaContent.appendChild(el('text', { x: ox - 6, y: y + 3.5, 'font-size': 9.5, fill: 'var(--muted)', 'text-anchor': 'end', 'font-family': 'monospace' }, '$' + dollars + '/d'));
    });

    var splitX = ox + (d / 30) * w;
    var oldH = ((oldRate / 100) / 3.2) * h;
    var newH = ((newRate / 100) / 3.2) * h;

    // 1) Consumed Old Plan [0..d]
    areaContent.appendChild(el('rect', {
      x: ox, y: oy - oldH, width: splitX - ox, height: oldH,
      fill: 'rgba(100,116,139,0.22)', stroke: '#64748b', 'stroke-width': 1.2
    }));

    if (st.upgrade) {
      // New Plan Charge [d..30] full height
      areaContent.appendChild(el('rect', {
        x: splitX, y: oy - newH, width: ox + w - splitX, height: newH,
        fill: 'rgba(14,165,233,0.22)', stroke: '#0ea5e9', 'stroke-width': 1.5
      }));
      // Overlay Unused Credit [d..30] at bottom oldH with hatch
      areaContent.appendChild(el('rect', {
        x: splitX, y: oy - oldH, width: ox + w - splitX, height: oldH,
        fill: 'url(#credit-hatch)', stroke: '#f59e0b', 'stroke-width': 1.3, 'stroke-dasharray': '4 2'
      }));
      if (ox + w - splitX > 48) {
        areaContent.appendChild(el('text', {
          x: (splitX + ox + w) / 2, y: oy - (oldH + newH) / 2 + 4,
          'font-size': 10, 'font-weight': 700, fill: '#0ea5e9', 'text-anchor': 'middle'
        }, 'Net Delta +$' + (((newRate - oldRate) * (30 - d)) / 100).toFixed(0)));
        areaContent.appendChild(el('text', {
          x: (splitX + ox + w) / 2, y: oy - oldH / 2 + 3.5,
          'font-size': 9.5, 'font-weight': 700, fill: '#d97706', 'text-anchor': 'middle'
        }, 'Credit -$' + ((oldRate * (30 - d)) / 100).toFixed(0)));
      }
    } else {
      // Downgrade: Unused Credit [d..30] up to oldH, New Charge at bottom newH
      areaContent.appendChild(el('rect', {
        x: splitX, y: oy - oldH, width: ox + w - splitX, height: oldH,
        fill: 'url(#credit-hatch)', stroke: '#f59e0b', 'stroke-width': 1.3, 'stroke-dasharray': '4 2'
      }));
      areaContent.appendChild(el('rect', {
        x: splitX, y: oy - newH, width: ox + w - splitX, height: newH,
        fill: 'rgba(14,165,233,0.25)', stroke: '#0ea5e9', 'stroke-width': 1.5
      }));
      if (ox + w - splitX > 52) {
        areaContent.appendChild(el('text', {
          x: (splitX + ox + w) / 2, y: oy - (oldH + newH) / 2 + 4,
          'font-size': 10, 'font-weight': 700, fill: '#d97706', 'text-anchor': 'middle'
        }, 'Net Credit -$' + (((oldRate - newRate) * (30 - d)) / 100).toFixed(0)));
      }
    }

    // Upgrade vertical marker
    areaContent.appendChild(el('line', { x1: splitX, y1: 18, x2: splitX, y2: oy, stroke: '#0ea5e9', 'stroke-width': 2 }));
    areaContent.appendChild(el('text', { x: splitX, y: 14, 'font-size': 9.5, 'font-weight': 700, fill: '#0ea5e9', 'text-anchor': 'middle' }, 'Day ' + d));

    // Axes
    areaContent.appendChild(el('line', { x1: ox, y1: oy, x2: ox + w, y2: oy, stroke: 'var(--muted)', 'stroke-width': 1.2 }));
    [0, 10, 20, 30].forEach(function (tick) {
      var tx = ox + (tick / 30) * w;
      areaContent.appendChild(el('text', { x: tx, y: oy + 14, 'font-size': 9.5, fill: 'var(--muted)', 'text-anchor': 'middle', 'font-family': 'monospace' }, 'D' + tick));
    });
  }

  function drawBitemporal(d) {
    bitempContent.innerHTML = '';
    var ox = 40, oy = 180, w = 282, h = 152;
    var recDay = st.retro ? Math.max(d + 4, 18) : d;
    if (recDay > 28) recDay = 28;
    var auditDay = st.auditAfter ? Math.max(recDay + 4, 24) : Math.max(2, recDay - 3);
    if (auditDay > 29) auditDay = 29;

    var splitX = ox + (d / 30) * w;
    var recY = oy - (recDay / 30) * h;
    var auditY = oy - (auditDay / 30) * h;

    var oldLabel = st.upgrade ? 'Pro $30' : 'Team $90';
    var newLabel = st.upgrade ? 'Team $90' : 'Pro $30';

    // Row 1: Initial subscription truth recorded at Day 0, superseded at Y = recDay
    bitempContent.appendChild(el('rect', {
      x: ox, y: recY, width: w, height: oy - recY,
      fill: 'rgba(100,116,139,0.16)', stroke: '#64748b', 'stroke-width': 1
    }));
    bitempContent.appendChild(el('text', {
      x: ox + w * 0.5, y: (oy + recY) * 0.5 + 3.5,
      'font-size': 9.5, 'font-weight': 600, fill: 'var(--muted)', 'text-anchor': 'middle'
    }, 'Row #1: ' + oldLabel + ' [0..30)'));

    // Row 2a: Unchanged prefix [0..d) for Y >= recDay
    bitempContent.appendChild(el('rect', {
      x: ox, y: oy - h, width: splitX - ox, height: recY - (oy - h),
      fill: 'rgba(100,116,139,0.12)', stroke: '#64748b', 'stroke-width': 1
    }));

    // Row 2b: New plan [d..30) for Y >= recDay
    bitempContent.appendChild(el('rect', {
      x: splitX, y: oy - h, width: ox + w - splitX, height: recY - (oy - h),
      fill: 'rgba(14,165,233,0.22)', stroke: '#0ea5e9', 'stroke-width': 1.4
    }));
    if (ox + w - splitX > 48) {
      bitempContent.appendChild(el('text', {
        x: (splitX + ox + w) * 0.5, y: (oy - h + recY) * 0.5 + 3.5,
        'font-size': 9.5, 'font-weight': 700, fill: '#0ea5e9', 'text-anchor': 'middle'
      }, 'Row #2: ' + newLabel));
    }

    // Highlight Retroactive Wedge X in [d, recDay] above recY
    if (recDay > d) {
      var recValidX = ox + (recDay / 30) * w;
      bitempContent.appendChild(el('rect', {
        x: splitX, y: oy - h, width: recValidX - splitX, height: recY - (oy - h),
        fill: 'rgba(139,92,246,0.24)', stroke: '#8b5cf6', 'stroke-width': 1.4, 'stroke-dasharray': '3 2'
      }));
    }

    // Causal Now diagonal Y = X
    bitempContent.appendChild(el('line', {
      x1: ox, y1: oy, x2: ox + w, y2: oy - h,
      stroke: 'var(--muted)', 'stroke-width': 1, 'stroke-dasharray': '4 4'
    }));

    // Horizontal Audit As-Of Laser
    bitempContent.appendChild(el('line', {
      x1: ox, y1: auditY, x2: ox + w, y2: auditY,
      stroke: '#8b5cf6', 'stroke-width': 2.3, 'class': 'audit-laser'
    }));
    bitempContent.appendChild(el('text', {
      x: ox + 4, y: auditY - 4, 'font-size': 9, 'font-weight': 800, fill: '#8b5cf6', 'font-family': 'monospace'
    }, 'AS OF Rec=D' + auditDay));

    // Axes labels
    bitempContent.appendChild(el('line', { x1: ox, y1: oy, x2: ox + w, y2: oy, stroke: 'var(--muted)', 'stroke-width': 1.2 }));
    bitempContent.appendChild(el('line', { x1: ox, y1: oy - h, x2: ox, y2: oy, stroke: 'var(--muted)', 'stroke-width': 1.2 }));
    [0, 15, 30].forEach(function (t) {
      var tx = ox + (t / 30) * w;
      var ty = oy - (t / 30) * h;
      bitempContent.appendChild(el('text', { x: tx, y: oy + 14, 'font-size': 9, fill: 'var(--muted)', 'text-anchor': 'middle', 'font-family': 'monospace' }, 'V' + t));
      bitempContent.appendChild(el('text', { x: ox - 5, y: ty + 3, 'font-size': 9, fill: 'var(--muted)', 'text-anchor': 'end', 'font-family': 'monospace' }, 'R' + t));
    });

    var probeDay = Math.min(29, d + 1);
    var seenPlan = auditDay >= recDay ? newLabel : oldLabel;
    document.getElementById('audit-btn').textContent = 'Audit As-Of: Day ' + auditDay + ' (Flip)';
    document.getElementById('toggle-retro').textContent = st.retro
      ? 'Backdated (Rec = D' + recDay + ', Valid = D' + d + ')'
      : 'Real-Time (Rec = Valid = D' + d + ')';
    document.getElementById('audit-readout').textContent =
      'AS OF R' + auditDay + ' -> Valid D' + probeDay + ' reads ' + seenPlan;
  }

  function pointerToDay(clientX) {
    var rect = rail.getBoundingClientRect();
    var ratio = (clientX - rect.left) / Math.max(1, rect.width);
    return Math.max(2, Math.min(24, Math.round(ratio * 30)));
  }

  var dragging = false;
  rail.addEventListener('pointerdown', function (e) {
    dragging = true;
    rail.setPointerCapture(e.pointerId);
    st.day = pointerToDay(e.clientX);
    render();
  });
  rail.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    st.day = pointerToDay(e.clientX);
    render();
  });
  rail.addEventListener('pointerup', function () { dragging = false; });

  document.getElementById('mode-upgrade').addEventListener('click', function () {
    st.upgrade = true;
    this.classList.add('on');
    document.getElementById('mode-downgrade').classList.remove('on');
    render();
  });
  document.getElementById('mode-downgrade').addEventListener('click', function () {
    st.upgrade = false;
    this.classList.add('on');
    document.getElementById('mode-upgrade').classList.remove('on');
    render();
  });
  document.getElementById('toggle-retro').addEventListener('click', function () {
    st.retro = !st.retro;
    this.classList.toggle('on', st.retro);
    render();
  });
  document.getElementById('audit-btn').addEventListener('click', function () {
    st.auditAfter = !st.auditAfter;
    this.classList.toggle('on', st.auditAfter);
    render();
  });

  render();
})();
</script>
```

---

## 3. UTC Instants vs. IANA Wall Clocks & Entitlement Grace Windows

Adding `30 * 86400` seconds to a timestamp assumes every civil day has twenty-four hours—an illusion shattered twice a year by Daylight Saving Time (`23h` spring-forward days and `25h` fall-back days). Meanwhile, coupling API access directly to `subscription.status === 'active'` triggers an outage whenever a payment gateway suffers a metastable brownout or webhook thundering herd.

```mermaid
sequenceDiagram
    participant T as Tenant (America/New_York)
    participant S as IANA Renewal Scheduler
    participant L as Bitemporal Billing Ledger (UTC)
    participant G as Runtime Entitlement Gate

    Note over T,S: March DST Spring-Forward (02:00 EST jumps to 03:00 EDT)
    S->>S: Resolve anchor (Day 1, 00:00 America/New_York) -> 04:00:00Z (not 05:00:00Z!)
    S->>L: Charge Invoice INV-204 (idempotency_key = sub_99_2027_04)
    L-->>S: Card Declined (Transient Issuer Timeout)
    L->>L: Append status = past_due (valid_from = 04:00Z)
    L->>G: Publish Lease (tier = Team, seats = 25, grace_until = +7 days)
    T->>G: POST /v1/inference (Quota + Capability Check)
    G-->>T: 200 OK (Served within Dunning Grace Window + Token Bucket)
```

---

## 4. Surface Syntax Illusion vs. Underlying Invariant Reality

<tabs>
<tab title="Surface Syntax Illusion (Floats, Fixed Seconds & Hard Cutoffs)">

Floating-point proration leaks sub-cent fractions, fixed millisecond offsets drift across DST boundaries, and synchronous status booleans brick paying customers on transient card retries:

```typescript
// ANTI-PATTERN: IEEE-754 float drift + 86400s DST bug + brittle webhook coupling
const refund = 19.99 * ((30 - usedDays) / 30); // 11.994000000000002!
sub.plan = 'team'; // Overwrites prior state — breaks historical revenue audits
sub.nextRenewalMs = Date.now() + 30 * 86_400_000; // Drifts 1h across DST!
if (sub.paymentStatus !== 'paid') throw new ForbiddenError('Account locked');
```

</tab>
<tab title="Underlying Invariant Reality (Integer Cents, IANA & Grace Lease)">

Compute rational ratios over integer minor units (`BigInt` / cents), advance billing anchors in canonical IANA calendar space via `Temporal.ZonedDateTime`, and gate hot traffic against a cached grace lease:

```typescript
// INVARIANT: Exact integer-cent ratio + IANA wall-clock + decoupled grace lease
const netCents = Math.round(((newCents - oldCents) * remSeconds) / cycleSeconds);
const nextCycle = anchorZoned.add({ months: 1 }); // Preserves 00:00[America/New_York]
await ledger.appendBitemporal({ subId, netCents, validFrom, recordedAt: nowUtc });
const allowed = nowUtc <= entitlement.graceUntilUtc && quotaBucket.tryConsume(1);
```

</tab>
</tabs>

---

## 5. Canonical Matrix of Temporal & Quota Primitives

| Business Question | Naive Anti-Pattern | Canonical Domain Primitive | Failure Prevented |
| :--- | :--- | :--- | :--- |
| **When did an event happen?** | Local server `DATETIME` string | Monotonic `TIMESTAMPTZ` in UTC (`Instant`) | Ambiguous `01:30` fall-back duplicate hours |
| **When does next month renew?** | `prev_utc + 30 * 86400s` | `(local_time, iana_tz, anchor_day)` | 1-hour DST shift & February 28/31 drift |
| **Backdated contract amendment** | `UPDATE invoices SET amount = ...` | Append-only bitemporal `tstzrange` + credit note | Mutating closed monthly accounting snapshots |
| **API seat & token quotas** | `SELECT COUNT(*)` on billing DB | Edge entitlement lease + token-bucket backpressure | Billing DB bottleneck & hard brownout lockouts |

<steps>
<step title="Separate Instantaneous Past from Scheduled Future">

Store completed ledger events in UTC, but persist recurring human schedules with their explicit IANA zone (`America/New_York`, never a static `-05:00` offset). When lawmakers amend DST rules, recompute future UTC fire times deterministically from the single source of truth.

</step>
<step title="Enforce Non-Overlapping Bitemporal Ranges in Storage">

In PostgreSQL, pair `valid_range tstzrange` with `recorded_range tstzrange` and a `gist` exclusion constraint (`EXCLUDE USING gist (subscription_id WITH =, valid_range WITH &&) WHERE (upper_inf(recorded_range))`). Closing `recorded_range` and inserting the amended slice makes every `AS OF` audit query idempotent.

</step>
<step title="Gate Runtime Quotas with Leases, Not Billing Joins">

Keep your hot request path orthogonal to payment state machines: compile billing events into a signed entitlement snapshot (`tier`, `monthly_tokens`, `grace_until`) that composes directly with [Capabilities & Tenant Firewalls](./03-IDENTITY-CAPABILITIES-RBAC-REBAC-AND-TENANT-WALLS.md) and explicit dunning [Finite State Machines](../ai-era-code-xray/02-STATE-SPACE-EXPLOSION-AND-IMPOSSIBLE-STATES.md), applying soft backpressure alerts at 80% quota before hard-capping runaway loops.

</step>
</steps>
