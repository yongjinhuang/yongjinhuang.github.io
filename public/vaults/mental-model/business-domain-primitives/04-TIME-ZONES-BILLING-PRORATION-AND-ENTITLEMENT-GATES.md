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

```html preview title="UTC Instants vs. IANA Wall Clocks & Entitlement Grace W"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>UTC Instants vs. IANA Wall Clocks &amp; Entitlement Grace W</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Mental Model</p>
    <h1>UTC Instants vs. IANA Wall Clocks &amp; Entitlement Grace W</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 592" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-time-zones-billing-proration-and-0-title 04-time-zones-billing-proration-and-0-desc">
        <title id="04-time-zones-billing-proration-and-0-title">UTC Instants vs. IANA Wall Clocks &amp; Entitlement Grace W</title>
        <desc id="04-time-zones-billing-proration-and-0-desc">Sequence diagram for 3. UTC Instants vs. IANA Wall Clocks &amp; Entitlement Grace W illustrating relationships across Tenant (America/New_York), IANA Renewal Scheduler, Bitemporal Billing Ledger (UTC), Runtime Entitlement Ga</desc>
        <defs>
          <pattern id="04-time-zones-billing-proration-and-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-time-zones-billing-proration-and-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-time-zones-billing-proration-and-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-time-zones-billing-proration-and-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-time-zones-billing-proration-and-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-time-zones-billing-proration-and-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="138" y1="120" x2="138" y2="516" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="334" y1="120" x2="334" y2="516" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="540" y1="120" x2="540" y2="516" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="760" y1="120" x2="760" y2="516" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: IANA Renewal Scheduler to IANA Renewal Scheduler">
          <path class="dd-line-muted" d="M 334 164 H 370 V 188 H 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-time-zones-billing-proration-and-0-arrow)"/>
          <rect class="dd-mask" x="378" y="170" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="440" y="179" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESOLVE ANCHOR (DAY…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: IANA Renewal Scheduler to Bitemporal Billing Ledger">
          <line class="dd-line-muted" x1="334" y1="220" x2="540" y2="220" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-time-zones-billing-proration-and-0-arrow)"/>
          <rect class="dd-mask" x="379" y="201" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="437" y="210" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHARGE INVOICE INV…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Bitemporal Billing Ledger to IANA Renewal Scheduler">
          <line class="dd-line-muted" x1="540" y1="268" x2="334" y2="268" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#04-time-zones-billing-proration-and-0-arrow)"/>
          <rect class="dd-mask" x="375" y="249" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="437" y="258" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CARD DECLINED (TRAN…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Bitemporal Billing Ledger to Bitemporal Billing Ledger">
          <path class="dd-line-muted" d="M 540 316 H 576 V 340 H 542" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-time-zones-billing-proration-and-0-arrow)"/>
          <rect class="dd-mask" x="584" y="322" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="646" y="331" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">APPEND STATUS = PAS…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Bitemporal Billing Ledger to Runtime Entitlement Gate">
          <line class="dd-line-muted" x1="540" y1="372" x2="760" y2="372" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-time-zones-billing-proration-and-0-arrow)"/>
          <rect class="dd-mask" x="588" y="353" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="650" y="362" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH LEASE (TIER…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Tenant to Runtime Entitlement Gate">
          <line class="dd-line-link" x1="138" y1="420" x2="760" y2="420" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#04-time-zones-billing-proration-and-0-arrow-link)"/>
          <rect class="dd-mask" x="178" y="401" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="236" y="410" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /V1/INFERENCE…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Runtime Entitlement Gate to Tenant">
          <line class="dd-line-accent" x1="760" y1="468" x2="138" y2="468" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-time-zones-billing-proration-and-0-arrow-accent)"/>
          <rect class="dd-mask" x="174" y="449" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="236" y="458" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK (SERVED WITH…</text>
        </g>
        <rect class="dd-mask" x="68" y="32" width="140" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="68" y="32" width="140" height="88" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="76" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="94" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="138" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tenant</text>
        <text class="dd-txt-muted" x="138" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">America/New_York</text>
        <rect class="dd-mask" x="264" y="32" width="140" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="264" y="32" width="140" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="272" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="290" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="334" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IANA Renewal</text>
        <text class="dd-txt-ink" x="334" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scheduler</text>
        <rect class="dd-mask" x="460" y="32" width="160" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="460" y="32" width="160" height="88" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="468" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="484" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="540" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bitemporal Billing</text>
        <text class="dd-txt-ink" x="540" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger</text>
        <text class="dd-txt-muted" x="540" y="99" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">UTC</text>
        <rect class="dd-mask" x="676" y="32" width="168" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="676" y="32" width="168" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="684" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="698" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="760" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Runtime Entitlement</text>
        <text class="dd-txt-ink" x="760" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gate</text>
        <line class="dd-rule" x1="40" y1="540" x2="920" y2="540" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="556" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="572" x2="68" y2="572" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#04-time-zones-billing-proration-and-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="575" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="572" x2="212" y2="572" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#04-time-zones-billing-proration-and-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="575" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="572" x2="352" y2="572" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-time-zones-billing-proration-and-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="575" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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
