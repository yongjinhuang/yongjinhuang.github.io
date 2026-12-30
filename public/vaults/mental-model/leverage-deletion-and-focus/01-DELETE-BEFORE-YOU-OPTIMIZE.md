# The Dumbest Mistake Smart People Make: Speeding Up Something That Should Not Exist

*The fastest code is code you never run, and the easiest task is one you cancel. Never polish, automate, or speed up a step until you have tried—and failed—to delete it outright.*

Before reading the story behind this rule, feel the trap firsthand on a bloated 6-step release pipeline taking **120 minutes**. Try **Trap: Optimize All 6** first, then hit **Surgery: Cut 3 Zombies**—or click individual steps yourself to cut and restore them. Notice how deleting dead weight beats a full month of engineering optimization for zero effort.

## Workflow Surgery: Cut Before You Optimize

```html preview title="Workflow Surgery Lab"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --panel: #ffffff;
    --subtle: #f1f5f9;
    --ink: #0f172a;
    --muted: #64748b;
    --border: #cbd5e1;
    --rose: #e11d48;
    --blue: #0284c7;
    --green: #059669;
    --amber: #d97706;
    --track: #e2e8f0;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --panel: #111827;
      --subtle: #1e293b;
      --ink: #f1f5f9;
      --muted: #94a3b8;
      --border: #334155;
      --rose: #fb7185;
      --blue: #38bdf8;
      --green: #34d399;
      --amber: #fbbf24;
      --track: #1f2937;
    }
  }
  :root[data-theme="dark"], .dark {
    --panel: #111827;
    --subtle: #1e293b;
    --ink: #f1f5f9;
    --muted: #94a3b8;
    --border: #334155;
    --rose: #fb7185;
    --blue: #38bdf8;
    --green: #34d399;
    --amber: #fbbf24;
    --track: #1f2937;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: transparent;
    color: var(--ink);
    padding: 6px;
  }
  .wrap { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; overflow: hidden; }
  .bar { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 12px 8px; border-bottom: 1px solid var(--border); }
  .btn {
    flex: 1 1 115px; padding: 8px 9px; border-radius: 9px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 600;
    cursor: pointer; text-align: center; transition: border-color 0.15s, background 0.15s;
  }
  .btn.active { border-color: var(--blue); background: rgba(2, 132, 199, 0.14); }
  .btn.warn.active { border-color: var(--rose); background: rgba(225, 29, 72, 0.13); }
  .btn.good.active { border-color: var(--green); background: rgba(5, 150, 105, 0.14); }
  .steps { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; }
  .step {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
    width: 100%; text-align: left; padding: 9px 10px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--subtle); color: var(--ink); cursor: pointer;
    transition: opacity 0.15s, border-color 0.15s;
  }
  .step.cut { opacity: 0.48; border-style: dashed; }
  .step.cut .name { text-decoration: line-through; }
  .step-main { flex: 1 1 170px; min-width: 0; }
  .name { font-size: 13px; font-weight: 700; line-height: 1.3; }
  .owner { font-size: 11px; color: var(--muted); margin-top: 2px; }
  .meta { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .mins { font-size: 12px; font-weight: 700; min-width: 44px; text-align: right; }
  .pill {
    font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 99px;
    border: 1px solid var(--border); background: var(--panel); color: var(--ink);
  }
  .step.cut .pill { color: var(--green); border-color: var(--green); }
  .step.zombie:not(.cut) .pill { color: var(--amber); border-color: var(--amber); }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 2px 12px 10px; }
  @media (max-width: 420px) { .stats { grid-template-columns: 1fr; } }
  .tile { background: var(--subtle); border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px; }
  .label { font-size: 10px; color: var(--muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
  .val { font-size: 19px; font-weight: 800; margin-top: 2px; }
  .meter { height: 6px; border-radius: 99px; background: var(--track); margin-top: 6px; overflow: hidden; }
  .fill { height: 100%; border-radius: 99px; transition: width 0.25s ease, background 0.25s ease; }
  .note { padding: 10px 12px; border-top: 1px solid var(--border); background: var(--subtle); font-size: 12.5px; line-height: 1.45; }
</style>
</head>
<body>
<div class="wrap">
  <div class="bar" role="group" aria-label="Pipeline surgery presets">
    <button type="button" class="btn" id="btn-raw">Raw 6 Steps</button>
    <button type="button" class="btn warn" id="btn-opt-all">Trap: Optimize All 6</button>
    <button type="button" class="btn good" id="btn-cut-zombies">Surgery: Cut 3 Zombies</button>
    <button type="button" class="btn" id="btn-opt-left" aria-pressed="false">Optimize Survivors: Off</button>
  </div>
  <div class="steps" id="steps-list"></div>
  <div class="stats">
    <div class="tile">
      <div class="label">Release Time</div>
      <div class="val" id="stat-time">120 min</div>
      <div class="meter"><div class="fill" id="time-bar"></div></div>
    </div>
    <div class="tile"><div class="label">Fragile Moving Parts</div><div class="val" id="stat-parts">6 steps</div></div>
    <div class="tile"><div class="label">Eng Effort Spent</div><div class="val" id="stat-effort">0 days</div></div>
  </div>
  <div class="note" id="verdict-note"></div>
</div>
<script>
(function() {
  var steps = [
    { id: 1, name: "1. Run unit & smoke tests", owner: "Owner: Alex (On-call lead)", mins: 12, optMins: 7, effort: 4, essential: true, cut: false },
    { id: 2, name: "2. Copy build notes to Jira sheet", owner: "Owner: \"Management\" (unread 14 mo)", mins: 18, optMins: 10, effort: 3, essential: false, cut: false },
    { id: 3, name: "3. Wait for CAB ticket rubber-stamp", owner: "Owner: \"Compliance\" (no human name)", mins: 45, optMins: 28, effort: 5, essential: false, cut: false },
    { id: 4, name: "4. Build & deploy to staging", owner: "Owner: Priya (Platform)", mins: 15, optMins: 9, effort: 4, essential: true, cut: false },
    { id: 5, name: "5. Export nightly PDF changelog", owner: "Owner: Former VP (left 2024)", mins: 14, optMins: 8, effort: 6, essential: false, cut: false },
    { id: 6, name: "6. Canary rollout to production", owner: "Owner: Sam (Release lead)", mins: 16, optMins: 10, effort: 4, essential: true, cut: false }
  ];
  var optimized = false;
  var listEl = document.getElementById("steps-list");
  var btnRaw = document.getElementById("btn-raw");
  var btnOptAll = document.getElementById("btn-opt-all");
  var btnCutZ = document.getElementById("btn-cut-zombies");
  var btnOptLeft = document.getElementById("btn-opt-left");

  function render() {
    listEl.innerHTML = "";
    var totalMins = 0, activeCount = 0, effortDays = 0, missingEssential = [], zombiesLeft = 0;
    steps.forEach(function(s) {
      var dur = optimized ? s.optMins : s.mins;
      if (!s.cut) {
        totalMins += dur;
        activeCount += 1;
        if (optimized) effortDays += s.effort;
        if (!s.essential) zombiesLeft += 1;
      } else if (s.essential) {
        missingEssential.push(s.name.replace(/^\d+\.\s*/, ""));
      }
      var row = document.createElement("button");
      row.type = "button";
      row.className = "step" + (s.cut ? " cut" : "") + (!s.essential ? " zombie" : "");
      row.setAttribute("aria-pressed", s.cut ? "true" : "false");
      row.innerHTML =
        '<div class="step-main"><div class="name">' + s.name + '</div><div class="owner">' + s.owner + '</div></div>' +
        '<div class="meta"><span class="mins">' + (s.cut ? "0 min" : dur + " min") + '</span>' +
        '<span class="pill">' + (s.cut ? "Restore" : "Cut") + '</span></div>';
      row.addEventListener("click", function() { s.cut = !s.cut; render(); });
      listEl.appendChild(row);
    });

    var pct = Math.round((totalMins / 120) * 100);
    var col = missingEssential.length > 0 ? "var(--rose)" : (totalMins <= 45 ? "var(--green)" : (totalMins <= 80 ? "var(--amber)" : "var(--rose)"));
    document.getElementById("stat-time").textContent = totalMins + " min";
    document.getElementById("stat-time").style.color = col;
    document.getElementById("time-bar").style.width = pct + "%";
    document.getElementById("time-bar").style.background = col;
    document.getElementById("stat-parts").textContent = activeCount + " of 6";
    document.getElementById("stat-effort").textContent = effortDays + " days";

    btnOptLeft.textContent = "Optimize Survivors: " + (optimized ? "On" : "Off");
    btnOptLeft.classList.toggle("active", optimized);
    btnOptLeft.setAttribute("aria-pressed", optimized ? "true" : "false");
    btnRaw.classList.toggle("active", !optimized && activeCount === 6);
    btnOptAll.classList.toggle("active", optimized && activeCount === 6);
    btnCutZ.classList.toggle("active", !optimized && zombiesLeft === 0 && missingEssential.length === 0);

    var note = "";
    if (missingEssential.length > 0) {
      note = "<strong>Careful — you cut a real safety net:</strong> " + missingEssential.join(", ") + ". Restore it so you do not ship blind. Good surgery cuts zombie theater, not load-bearing guardrails.";
    } else if (activeCount === 6 && !optimized) {
      note = "<strong>Baseline (120 min):</strong> Half of this pipeline is pure theater with no real human owner. Click <em>Trap: Optimize All 6</em> or start clicking zombie steps to cut them.";
    } else if (activeCount === 6 && optimized) {
      note = "<strong>The Smart-Person Trap:</strong> You burned <strong>26 engineering days</strong> to cut time to 72 min—and you are still babysitting all 6 fragile steps, including three nobody uses.";
    } else if (zombiesLeft === 0 && !optimized) {
      note = "<strong>Delete First Wins:</strong> Cutting 3 zombie steps took <strong>0 engineering days</strong>, sliced release time to <strong>43 min</strong> (beating a month of optimization!), and cut failure points in half. Now toggle <em>Optimize Survivors</em>.";
    } else if (zombiesLeft === 0 && optimized) {
      note = "<strong>The Right Order (26 min):</strong> Delete first, then tune only what survives. Nearly <strong>5x faster</strong> than baseline, half the effort of optimizing everything, and only 3 clean parts left to maintain.";
    } else {
      note = "<strong>Surgery in progress:</strong> " + zombiesLeft + " zombie step" + (zombiesLeft === 1 ? "" : "s") + " still alive. Look for vague department owners like \"Compliance\" or \"Management\" and pull the plug.";
    }
    document.getElementById("verdict-note").innerHTML = note;
  }

  btnRaw.addEventListener("click", function() { steps.forEach(function(s) { s.cut = false; }); optimized = false; render(); });
  btnOptAll.addEventListener("click", function() { steps.forEach(function(s) { s.cut = false; }); optimized = true; render(); });
  btnCutZ.addEventListener("click", function() { steps.forEach(function(s) { s.cut = !s.essential; }); optimized = false; render(); });
  btnOptLeft.addEventListener("click", function() { optimized = !optimized; render(); });
  render();
})();
</script>
</body>
</html>
```

---

## Post-Mortem: Three Weeks Optimizing a Ghost

Last quarter, a sharp backend team spent three full weeks tuning a nightly PDF revenue report. It had been choking the database for 42 minutes every night at 2 AM. The engineers threw everything at it: smarter SQL indexes, a Redis cache, parallel workers, and slick retry logic.

At the sprint demo, the graph looked gorgeous. Runtime plunged from 42 minutes to 4 minutes—a **90% speedup**. Everyone clapped.

Two days later, a curious teammate checked the S3 download logs. **Zero opens since March 2024.** The VP who originally requested the PDF had left the company two years earlier, and nobody had ever pulled the plug. The team had just spent 15 engineering days and added three new failure points to make dead weight run ten times faster.

Why do smart people walk straight into this trap? Because **optimization feels safe and looks clever**. Benchmarks shrink, PRs look impressive, and nobody has to push back on a stakeholder. **Deletion feels awkward.** You have to tap someone on the shoulder and ask, *"Wait—does anyone actually use this?"* So talented teams paper over bloated processes instead of taking out the trash.

---

## The Strict 4-Step Order

Whenever a workflow feels slow or a life routine feels heavy, run these four steps **in exact order**. Running Step 4 first is how you end up throwing good money after bad.

```html preview title="The Strict 4-Step Order"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Strict 4-Step Order</title>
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
    <p class="eyebrow">Architecture · Mental Model</p>
    <h1>The Strict 4-Step Order</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 612" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-delete-before-you-optimize-0-0-title 01-delete-before-you-optimize-0-0-desc">
        <title id="01-delete-before-you-optimize-0-0-title">The Strict 4-Step Order</title>
        <desc id="01-delete-before-you-optimize-0-0-desc">Architecture diagram for The Strict 4-Step Order illustrating relationships across 1. Question the Requirement - Find one real human owner, 2. Delete the Step - Turn it off and run a scream test, Gone Forever - Zero main</desc>
        <defs>
          <pattern id="01-delete-before-you-optimize-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-delete-before-you-optimize-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-delete-before-you-optimize-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-delete-before-you-optimize-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-delete-before-you-optimize-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-delete-before-you-optimize-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,116 V 136 H 484 V 180" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-delete-before-you-optimize-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 443,248 V 260 Q 443,268 435,268 H 352 Q 344,268 344,276 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-delete-before-you-optimize-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 517,248 V 276 Q 517,284 525,284 H 580 Q 588,284 588,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-delete-before-you-optimize-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 592,396 V 408 Q 592,416 584,416 H 484 Q 476,416 476,424 V 460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-delete-before-you-optimize-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,116 V 136 H 484 V 180"/>
        <rect class="dd-mask" x="348" y="275" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="394" y="284" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NOBODY NOTICES</text>
        <rect class="dd-mask" x="502" y="265" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">A REAL OWNER PR…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. Question the Requirement - Find one real human owner">
          <rect class="dd-mask" x="364" y="48" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="48" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Question the Requirement</text>
          <text class="dd-txt-ink" x="480" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">- Find one real human owner</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. Delete the Step - Turn it off and run a scream test">
          <rect class="dd-mask" x="364" y="180" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="180" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="186" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="195" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="218" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Delete the Step - Turn it</text>
          <text class="dd-txt-ink" x="480" y="233" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">off and run a scream test</text>
          <text class="dd-wm-accent" x="588" y="242" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Gone Forever - Zero maintenance cost, 3. Simplify What Survives - Cut e">
          <rect class="dd-mask" x="256" y="328" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="328" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="334" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="344" y="366" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gone Forever - Zero</text>
          <text class="dd-txt-ink" x="344" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">maintenance cost</text>
          <rect class="dd-mask" x="472" y="328" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="328" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="334" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="588" y="366" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Simplify What Survives -</text>
          <text class="dd-txt-ink" x="588" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cut extra hoops and handoffs</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 4. Speed Up or Automate - Optimize only proven keepers">
          <rect class="dd-mask" x="364" y="460" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="460" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="466" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="475" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="498" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Speed Up or Automate -</text>
          <text class="dd-txt-ink" x="480" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Optimize only proven keepers</text>
        </g>
        <line class="dd-rule" x1="40" y1="560" x2="920" y2="560" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="576" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="588" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="596" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="588" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="596" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

1. **Question the requirement.** Every rule needs a **real person's name**, never a fog bank like *"Compliance"*, *"Security"*, or *"Leadership"*. Half the time, a "mandatory" step is just scar tissue from a 2021 outage nobody remembers.
2. **Delete it.** Do not shrink it yet—kill it. Turn off the cron job, cancel the recurring meeting, or drop the form field and run a **scream test**. If you are not occasionally putting 10% of deleted things back, you are not deleting nearly enough.
3. **Simplify what survives.** Only after a step proves it earns its keep should you strip away extra handoffs, redundant prompts, or approval hoops.
4. **Automate or speed up last.** Now—and only now—bring out the caches, scripts, AI agents, and performance tuning.

---

## Three Questions That Kill Zombie Work

This is not just a factory or DevOps trick. It is the exact same rule in software, your calendar, and your bank account:

- **In Code, AI & Product — *"If we turn this off for seven days, what actually breaks?"***
  Before speeding up a flaky multi-agent prompt chain, ask whether a newer model can replace three brittle steps with one clean call. Before optimizing an internal dashboard or legacy microservice, check the usage logs. Dead code is not free—every line you keep slows down every future change.
- **In Meetings & Team Rituals — *"Which single human would fight to put this back on the calendar?"***
  Do not "make the Tuesday status sync tighter with a new template" if everyone is just reading Jira tickets out loud. Cancel it for two weeks and replace it with a three-bullet async update. If nobody asks for it back, you just gave ten people an hour of their lives back every week.
- **In Money, Career & Personal Commitments — *"Am I streamlining something I should just quit?"***
  People spend weekends building color-coded spreadsheets to shave $4 off groceries while paying for three unused subscriptions—or buy a fancier task app to cram in favors, side projects, and hobbies they stopped enjoying two years ago. Cut your losses first; optimize only the commitments you would gladly sign up for again today.

---

## The Sticky-Note Scream Test

Before you touch a profiler, rewrite a prompt, buy a faster tool, or open a "process cleanup" doc, run this 30-second check:

- [ ] **Write one name on a sticky note:** *"Who personally breaks if this disappears tomorrow?"*
- [ ] **Check whether you wrote a person or a department.** If you can only write *"Compliance,"* *"Leadership,"* or nothing at all, put the optimizer away. **Pull the plug first.**
