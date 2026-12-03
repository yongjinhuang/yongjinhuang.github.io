# Averages Lie: Why "40ms Average Latency" Still Makes Your Best Users Quit

Nine broke college students are eating pancakes in a quiet diner. A billionaire walks through the front door. Instantly, the "average" customer in that room is worth $100 million—yet nobody there is buying a yacht, and nine people are still counting quarters for the tip. Averages take wildly different realities and mash them into one smooth number that describes nobody.

Now swap pancakes for your app. Your status dashboard flashes a sunny green **42ms average latency**, so the team calls it a win and moves on. What that single bar papers over is a nasty 1% tail: ninety-nine requests fly by, while one in a hundred hangs for nearly two seconds. A drive-by visitor who triggers one request barely notices. Your best paying power user, though, clicks through a workspace that fires **20 API calls per visit**. Run the math: `1 - 0.99^20 = 18.2%`. Nearly **one in every five visits** freezes on the exact customers who pay the bills—and across five sessions in a workday, they face a **63% chance** of hitting a stall. Even sneakier is **Simpson Paradox**, where a blended headline number climbs upward while *every single underlying group* actually got worse.

```html preview title="Lie-of-the-Average Explorer — Mean vs p99 Tail & Simpson Paradox"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root { --panel:#fff; --subtle:#f1f5f9; --ink:#0f172a; --muted:#64748b; --border:#cbd5e1; --blue:#0284c7; --green:#059669; --rose:#e11d48; --amber:#d97706; }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) { --panel:#111827; --subtle:#1e293b; --ink:#f1f5f9; --muted:#94a3b8; --border:#334155; --blue:#38bdf8; --green:#34d399; --rose:#fb7185; --amber:#fbbf24; }
  }
  :root[data-theme="dark"], .dark { --panel:#111827; --subtle:#1e293b; --ink:#f1f5f9; --muted:#94a3b8; --border:#334155; --blue:#38bdf8; --green:#34d399; --rose:#fb7185; --amber:#fbbf24; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .tabs, .seg { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  @media (max-width: 390px) { .tabs, .seg { grid-template-columns: 1fr; } }
  .tab, .sbtn { padding: 8px 10px; border-radius: 9px; border: 1.5px solid var(--border); background: var(--subtle); color: var(--muted); font-size: 12px; font-weight: 700; cursor: pointer; text-align: center; }
  .tab.on { background: var(--blue); border-color: var(--blue); color: #fff; }
  .sbtn.on { background: var(--panel); border-color: var(--blue); color: var(--blue); }
  .panel { display: none; flex-direction: column; gap: 10px; }
  .panel.on { display: flex; }
  .box { background: var(--subtle); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .kpi { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 7px 8px; text-align: center; }
  .kpi span { display: block; font-size: 10.5px; color: var(--muted); font-weight: 600; }
  .kpi strong { font-size: 15px; }
  .dots { display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px; }
  .dot { aspect-ratio: 1; border-radius: 3px; background: var(--green); opacity: 0.88; }
  .dot.med { background: var(--blue); }
  .dot.warm { background: var(--amber); }
  .dot.tail { background: var(--rose); opacity: 1; box-shadow: 0 0 0 2px var(--rose); }
  .legend { display: flex; flex-wrap: wrap; gap: 8px; font-size: 11px; color: var(--muted); }
  .legend i { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
  .row { display: flex; flex-direction: column; gap: 4px; }
  .row-h { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 4px; font-size: 12px; font-weight: 700; }
  .track { height: 10px; border-radius: 999px; background: var(--panel); border: 1px solid var(--border); overflow: hidden; }
  .fill { height: 100%; border-radius: 999px; transition: width 0.2s ease; }
  .ctrl { display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
  .ctrl input[type="range"] { width: 100%; accent-color: var(--blue); cursor: pointer; }
  .note { font-size: 12px; line-height: 1.45; color: var(--muted); }
  .note b { color: var(--ink); }
  .pill { font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 999px; border: 1px solid var(--border); background: var(--panel); }
  .good { color: var(--green); } .bad { color: var(--rose); } .warn { color: var(--amber); } .info { color: var(--blue); }
</style>
</head>
<body>
<div class="card">
  <div class="tabs">
    <button type="button" class="tab on" id="tabTail">1. Mean vs p99 Tail</button>
    <button type="button" class="tab" id="tabSimp">2. Simpson Paradox</button>
  </div>

  <div class="panel on" id="panelTail">
    <div class="seg">
      <button type="button" class="sbtn on" id="viewMeanBtn">Mean Bar (Looks Fine: 42ms)</button>
      <button type="button" class="sbtn" id="viewTailBtn">Real p50/p95/p99 + Freeze Odds</button>
    </div>

    <div class="box" id="meanView">
      <div class="row">
        <div class="row-h"><span>Dashboard Average Latency</span><span class="good">42 ms (SLA &lt; 200 ms)</span></div>
        <div class="track"><div class="fill" style="width:21%;background:var(--green)"></div></div>
      </div>
      <div class="note"><b>Status: All Green.</b> Looked at as one blended bar, your API appears blazing fast. Click <b>Real p50/p95/p99 + Freeze Odds</b> to unpack the exact same 100 requests.</div>
    </div>

    <div class="box" id="tailView" style="display:none">
      <div class="kpis">
        <div class="kpi"><span>p50 Median</span><strong class="good">19 ms</strong></div>
        <div class="kpi"><span>p95 Slow</span><strong class="warn">92 ms</strong></div>
        <div class="kpi"><span>p99 Stall</span><strong class="bad">1,790 ms</strong></div>
      </div>
      <div class="dots" id="dotGrid"></div>
      <div class="legend">
        <span><i style="background:var(--green)"></i>90 fast (~19ms)</span>
        <span><i style="background:var(--blue)"></i>5 normal (~48ms)</span>
        <span><i style="background:var(--amber)"></i>4 slow (~115ms)</span>
        <span><i style="background:var(--rose)"></i>1 stall (1,790ms)</span>
      </div>
      <div class="ctrl">
        <div class="row-h"><span>API calls per user visit</span><span class="info" id="callsVal">20 calls</span></div>
        <input type="range" id="callsRange" min="1" max="60" value="20" />
      </div>
      <div class="row">
        <div class="row-h"><span>Chance a visit hits a 1.8s freeze</span><span class="bad" id="freezeVal">18.2%</span></div>
        <div class="track"><div class="fill" id="freezeFill" style="width:18%;background:var(--rose)"></div></div>
      </div>
      <div class="note" id="tailVerdict"></div>
    </div>
  </div>

  <div class="panel" id="panelSimp">
    <div class="seg">
      <button type="button" class="sbtn on" id="simpBlendBtn">Blended Overall (Looks Up!)</button>
      <button type="button" class="sbtn" id="simpSplitBtn">Split by Device (Both Dropped!)</button>
    </div>

    <div class="box">
      <div class="ctrl">
        <div class="row-h"><span>This Month Traffic Mix</span><span class="info" id="mixVal">75% Desktop / 25% Mobile</span></div>
        <input type="range" id="mixRange" min="20" max="90" step="5" value="75" />
      </div>
      <div id="simpBars" style="display:flex;flex-direction:column;gap:8px;"></div>
      <div class="note" id="simpVerdict"></div>
    </div>
  </div>
</div>
<script>
(function() {
  var el = function(id) { return document.getElementById(id); };
  var simpMode = "blend";

  var grid = el("dotGrid"), dotsHtml = "";
  for (var i = 0; i < 100; i++) {
    var c = i < 90 ? "dot" : i < 95 ? "dot med" : i < 99 ? "dot warm" : "dot tail";
    dotsHtml += '<div class="' + c + '" title="Request #' + (i + 1) + '"></div>';
  }
  grid.innerHTML = dotsHtml;

  function setTab(which) {
    var isTail = which === "tail";
    el("tabTail").classList.toggle("on", isTail);
    el("tabSimp").classList.toggle("on", !isTail);
    el("panelTail").classList.toggle("on", isTail);
    el("panelSimp").classList.toggle("on", !isTail);
  }

  function setTailView(showTail) {
    el("viewMeanBtn").classList.toggle("on", !showTail);
    el("viewTailBtn").classList.toggle("on", showTail);
    el("meanView").style.display = showTail ? "none" : "flex";
    el("tailView").style.display = showTail ? "flex" : "none";
  }

  function updateTail() {
    var n = Number(el("callsRange").value);
    var p = (1 - Math.pow(0.99, n)) * 100;
    var five = (1 - Math.pow(0.99, n * 5)) * 100;
    el("callsVal").textContent = n + (n === 1 ? " call" : " calls");
    el("freezeVal").textContent = p.toFixed(1) + "%";
    el("freezeFill").style.width = Math.min(100, Math.max(3, p)).toFixed(1) + "%";
    var label = n <= 3 ? "Casual visitor—rarely feels the tail." : n <= 15 ? "Regular user—hits random hiccups." : n <= 35 ? "Power user—nearly 1 in 5 visits freezes!" : "Heavy workspace—almost half of visits stall!";
    el("tailVerdict").innerHTML = "<b>Exact same 42ms average</b>, yet <code>1 - 0.99^" + n + " = " + p.toFixed(1) + "%</code> freeze risk per visit (" + five.toFixed(0) + "% across 5 daily visits). " + label;
  }

  function barRow(name, before, after, sub) {
    var delta = after - before;
    var cls = delta > 0.05 ? "good" : delta < -0.05 ? "bad" : "warn";
    var color = delta > 0.05 ? "var(--green)" : delta < -0.05 ? "var(--rose)" : "var(--amber)";
    var sign = delta > 0.05 ? "+" : "";
    return '<div class="row"><div class="row-h"><span>' + name + (sub ? ' <span style="font-weight:500;color:var(--muted)">(' + sub + ')</span>' : '') + '</span><span class="' + cls + '">' + before.toFixed(1) + '% &rarr; ' + after.toFixed(1) + '% (' + sign + delta.toFixed(1) + ' pts)</span></div><div class="track"><div class="fill" style="width:' + Math.min(100, after * 10).toFixed(1) + '%;background:' + color + '"></div></div></div>';
  }

  function updateSimp() {
    var d = Number(el("mixRange").value), m = 100 - d;
    el("mixVal").textContent = d + "% Desktop / " + m + "% Mobile";
    var overall = (m * 3.2 + d * 7.2) / 100;
    var html = barRow("Overall Blended Conversion", 5.0, overall, "1,000 visits");
    if (simpMode === "split") {
      html += barRow("Mobile Subgroup", 4.0, 3.2, "80% → " + m + "% of traffic");
      html += barRow("Desktop Subgroup", 9.0, 7.2, "20% → " + d + "% of traffic");
    }
    el("simpBars").innerHTML = html;
    if (overall > 5.05) {
      el("simpVerdict").innerHTML = simpMode === "blend"
        ? "<b>Looks like a champagne win (5.0% &rarr; " + overall.toFixed(1) + "%).</b> Now click <b>Split by Device</b> to see what actually happened."
        : "<b>Simpson Paradox caught red-handed:</b> BOTH Mobile (-0.8 pts) and Desktop (-1.8 pts) dropped! Overall only rose because high-converting Desktop traffic jumped from 20% to " + d + "%.";
    } else {
      el("simpVerdict").innerHTML = "<b>Illusion broken:</b> At " + d + "% Desktop (closer to last month's 20% mix), the real decline shows up clearly—both devices got worse.";
    }
  }

  el("tabTail").addEventListener("click", function() { setTab("tail"); });
  el("tabSimp").addEventListener("click", function() { setTab("simp"); });
  el("viewMeanBtn").addEventListener("click", function() { setTailView(false); });
  el("viewTailBtn").addEventListener("click", function() { setTailView(true); });
  el("callsRange").addEventListener("input", updateTail);
  el("simpBlendBtn").addEventListener("click", function() { simpMode = "blend"; el("simpBlendBtn").classList.add("on"); el("simpSplitBtn").classList.remove("on"); updateSimp(); });
  el("simpSplitBtn").addEventListener("click", function() { simpMode = "split"; el("simpSplitBtn").classList.add("on"); el("simpBlendBtn").classList.remove("on"); updateSimp(); });
  el("mixRange").addEventListener("input", updateSimp);
  updateTail();
  updateSimp();
})();
</script>
</body>
</html>
```

---

## 3 Questions to Ask Any Chart

1. **"What does the ugly 1% look like?"**
   - **In tech & AI:** An AI support bot with a "93% average eval score" can still pass easy FAQ questions while hallucinating fake refunds on every billing dispute. A "42ms average API" still drives your heaviest users crazy because `1 - 0.99^N` stacks against them on every click.
   - **In life & money:** An "average 25-minute drive to the airport" hides the 1-in-10 highway pileup that makes you miss a $900 flight. Always plan around the worst 5% (your `p95` commute or slowest cash-flow month), never a calm Tuesday average.

2. **"Did the thing actually improve, or did the crowd just change?"**
   - **In product & growth:** Just like Tab 2 above, blended checkout conversion can jump from **5.0% to 6.2%** even after a bad redesign breaks *both* Mobile and Desktop—all it takes is an office-hours newsletter sending a wave of Desktop buyers. Split the chart by device and the fake win gets **caught red-handed**.
   - **In career & business:** A company bragging that "average pay rose 12%" may simply have laid off junior staff while freezing everyone else's raises. A hospital with a lower "average survival rate" might simply be the trauma center taking the hardest cases.

3. **"Who is the billionaire sitting in this room?"**
   - **In software & startups:** One enterprise whale generating 70% of traffic—or one runaway query hogging half the database—turns per-user averages into pure smoke and mirrors. Put the **median (`p50`)** right next to `p95` and `p99` before touching a line of code.
   - **In personal finance:** "Average neighborhood income" or "average startup payout" gets dragged sky-high by a handful of jackpots. Whenever someone pitches an average return, ask for the **median** so you know what a normal person actually takes home.

---

## Before You Share a Chart: The 3-Line Audit

Run every headline average—*"42ms latency"*, *"conversion up 1.2%"*, *"94% eval accuracy"*, *"average salary $180k"*—past three quick checks before it lands in a slide deck or Slack update:

- [ ] **Put the median next to the mean.** If the two numbers sit far apart, a handful of outliers are pulling the whole story sideways.
- [ ] **Show the worst 5% (`p95` or `p99`).** A sunny average means nothing if your heaviest users or tightest cash-flow months are taking the hit.
- [ ] **Split the two biggest subgroups.** Check whether both groups actually moved up—or whether a traffic shift just painted green over a drop.

Half the time, a premature **victory lap** evaporates **on the spot**, and you spot the real leak before your team spends a quarter celebrating a mirage.

---

## Explore Reality Checks, Napkin Math & AI Taste

<cards cols="2">
<card title="Back-of-the-Napkin Math in 30 Seconds" icon="cpu" badge="01" href="./01-THIRTY-SECOND-NAPKIN-MATH.md">

Kill physically impossible projects on a coffee napkin before anyone opens an IDE or books a kickoff meeting.

</card>
<card title="Write Your Kill Switch Before You Start" icon="warning" badge="02" href="./02-WRITE-YOUR-KILL-SWITCH-BEFORE-YOU-START.md">

Put in writing what would prove your idea wrong *before* you fall in love with it and start moving the goalposts.

</card>
<card title="Don't Rebuild the House Over One Splinter" icon="beaker" badge="03" href="./03-DONT-REBUILD-THE-HOUSE-OVER-ONE-SPLINTER.md">

Separate real signal from noisy sample-size-one (`N = 1`) anecdotes before a single loud complaint derails your roadmap.

</card>
<card title="Fast Grading Beats Prompt Magic" icon="bolt" badge="04" href="./04-AI-SUPERPOWER-IS-FAST-GRADING-NOT-PROMPT-MAGIC.md">

When AI can write ten drafts in five seconds, the real edge is building fast, honest checks that catch junk automatically.

</card>
<card title="Taste Is Saying No to Good Enough" icon="sparkles" badge="05" href="./05-TASTE-IS-SAYING-NO-TO-GOOD-ENOUGH.md">

When generating "passable" output costs almost zero, your rarest skill is spotting what feels flat and cutting it without mercy.

</card>
</cards>
