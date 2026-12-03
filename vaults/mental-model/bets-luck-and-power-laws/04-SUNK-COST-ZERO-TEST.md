# Past Effort Is Gone: Ask the "Hired This Morning" Question

> **Your Brain:** "We already spent 4 months building this! We can't just throw it away."
>
> **Reality:** "Those 4 months are gone either way. You can lose 4 months, or you can lose 16."
>
> **Your Brain:** "But if we ship one more sprint, maybe it'll finally click."
>
> **Reality:** "You're not protecting an investment. You're protecting your ego from a bad afternoon."
>
> **Your Brain:** "People will say I wasted a quarter!"
>
> **Reality:** "They'll forget a cancelled project by Friday. They'll remember a dead zombie project for three years."

Past time, code, and money are already gone—whether you walk away today or burn another year. Throwing good time after bad just to avoid admitting a miss means paying twice.

In 1985, Intel was bleeding cash on memory chips—the very product that built the company. CEO Andy Grove turned to co-founder Gordon Moore and asked: **"If we got kicked out and the board brought in a new CEO, what would he do?"**

Moore didn't blink: **"He would get us out of memories."**

Grove stared back: **"Why shouldn't you and I walk out the door, come back in, and do it ourselves?"**

That afternoon, Intel walked away from its founding business, bet on microprocessors, and saved the company. Same office, same facts—the only thing they left outside the door was yesterday's pride.

---

## Pull-the-Plug Triage Clinic

Four real-world patients are on the table—two from software teams, one from a tool budget, and one from a career. Inspect **Past Cost** vs. **Future Drag**, then make your call.

```html preview title="Pull-the-Plug Triage Clinic"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --rose: #e11d48; --amber: #d97706;
    --green-bg: rgba(5,150,105,0.1); --rose-bg: rgba(225,29,72,0.1);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
      --green-bg: rgba(52,211,153,0.12); --rose-bg: rgba(251,113,133,0.12);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
    --green-bg: rgba(52,211,153,0.12); --rose-bg: rgba(251,113,133,0.12);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .clinic { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; max-width: 100%; }
  .head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 12px; font-weight: 700; color: var(--muted); margin-bottom: 10px; }
  .score { color: var(--blue); }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .tab { flex: 1 1 120px; min-width: 0; padding: 7px 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--subtle); color: var(--muted); font-size: 12px; font-weight: 700; cursor: pointer; text-align: center; }
  .tab.active { border-color: var(--blue); color: var(--ink); background: var(--panel); box-shadow: inset 0 0 0 1px var(--blue); }
  .tab.done-cut { border-color: var(--green); color: var(--green); }
  .tab.done-double { border-color: var(--rose); color: var(--rose); }
  .case-title { font-size: 15px; font-weight: 800; margin-bottom: 4px; }
  .case-desc { font-size: 13px; color: var(--muted); line-height: 1.45; margin-bottom: 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; margin-bottom: 12px; }
  .box { padding: 10px; border-radius: 10px; background: var(--subtle); border: 1px solid var(--border); min-width: 0; }
  .lbl { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); margin-bottom: 4px; }
  .val { font-size: 12.5px; font-weight: 700; line-height: 1.35; overflow-wrap: break-word; }
  .sunk { text-decoration: line-through; opacity: 0.78; }
  .drag { color: var(--amber); }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .btn { flex: 1 1 130px; min-width: 0; padding: 9px 10px; border-radius: 9px; border: 1.5px solid var(--border); background: var(--subtle); color: var(--ink); font-size: 12.5px; font-weight: 800; cursor: pointer; }
  .btn.double { border-color: var(--rose); color: var(--rose); }
  .btn.cut { border-color: var(--green); color: var(--green); }
  .btn.picked-double { background: var(--rose-bg); }
  .btn.picked-cut { background: var(--green-bg); }
  .verdict { padding: 11px 12px; border-radius: 10px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; line-height: 1.5; }
  .verdict.good { background: var(--green-bg); border-color: var(--green); }
  .verdict.bad { background: var(--rose-bg); border-color: var(--rose); }
  .v-head { font-weight: 800; margin-bottom: 4px; }
  .v-meta { margin-top: 6px; padding-top: 6px; border-top: 1px dashed var(--border); font-size: 12px; color: var(--muted); }
  .summary { margin-top: 10px; padding: 10px 12px; border-radius: 10px; border: 1.5px solid var(--blue); background: var(--subtle); font-size: 12.5px; font-weight: 700; display: none; }
</style>
</head>
<body>
<div class="clinic">
  <div class="head">
    <span id="progress">Diagnosed: 0 / 4</span>
    <span class="score" id="savedTxt">12-Mo Reclaimed: 0 mos</span>
  </div>
  <div class="tabs" id="tabs"></div>
  <div class="case-title" id="cTitle"></div>
  <div class="case-desc" id="cDesc"></div>
  <div class="grid">
    <div class="box"><div class="lbl">Past Cost (Sunk = $0 Now)</div><div class="val sunk" id="cPast"></div></div>
    <div class="box"><div class="lbl">Next 12-Mo Drag (If Kept)</div><div class="val drag" id="cDrag"></div></div>
  </div>
  <div class="actions">
    <button type="button" class="btn double" id="btnDouble">Double Down (Keep Pushing)</button>
    <button type="button" class="btn cut" id="btnCut">Cut Losses (Pull the Plug)</button>
  </div>
  <div class="verdict" id="verdict">Pick a treatment above to see the 12-month net outcome.</div>
  <div class="summary" id="summary"></div>
</div>
<script>
(function() {
  var cases = [
    {
      tab: "1. Internal Tool",
      title: "Homegrown Deploy Framework",
      desc: "Your team spent 6 months building a custom YAML deploy engine. A standard off-the-shelf tool now does everything you need for $49/month.",
      past: "6 months of senior eng time + 14,000 lines of glue code",
      drag: "4 months/yr fixing flaky pipelines + onboarding every new hire",
      reclaim: 3.5,
      doubleOut: "12-Month Net: -10 total months burned. You now maintain a private clone of a $49 tool while core product roadmap slips.",
      cutOut: "12-Month Net: 2 weeks to migrate, +3.5 engineering months reclaimed. Deleting 14,000 lines kills an entire class of Friday outages.",
      slate: "Hired This Morning: No new tech lead would write a custom deploy engine today. They'd swipe the company card and delete the repo."
    },
    {
      tab: "2. Unwanted Feature",
      title: "AI Workflow Builder Nobody Opens",
      desc: "You sank 4 sprints into a drag-and-drop prompt canvas. Two months after launch, 1.8% of users touch it—and half of them drop off on step two.",
      past: "4 sprints, 2 design reviews, and a big launch blog post",
      drag: "3 months/yr patching LLM prompt breaks and UI regressions",
      reclaim: 3,
      doubleOut: "12-Month Net: Another quarter wasted polishing a ghost town, plus permanent clutter inside your navigation and test suite.",
      cutOut: "12-Month Net: Sunset notice sent today, code removed in 3 days, +3 months freed for the checkout flow 80% of users actually use.",
      slate: "Hired This Morning: A new PM looking at 1.8% usage would kill it in one Slack message and ship what paying customers ask for."
    },
    {
      tab: "3. Bad Vendor",
      title: "Clunky Legacy Analytics Contract",
      desc: "You paid $30k for onboarding last year and wrote custom event wrappers. Renewal is tomorrow at $60k/yr—even though a cleaner rival costs $12k.",
      past: "$30k setup fee + 3 weeks writing custom tracking hooks",
      drag: "$60k/yr renewal + 2 weeks/yr fighting broken dashboards",
      reclaim: 1.5,
      doubleOut: "12-Month Net: -$60k cash gone and another year trapped in slow exports just so last year's $30k doesn't 'feel wasted.'",
      cutOut: "12-Month Net: $48k cash saved plus 1.5 months of analyst frustration avoided. One week to swap the SDK pays for itself in 60 days.",
      slate: "Hired This Morning: Nobody starting today would pay $60k for a worse tool to honor a $30k invoice from last year."
    },
    {
      tab: "4. Stale Job",
      title: "3 Years Waiting on a Phantom Promotion",
      desc: "You haven't learned a new skill in 18 months, and your promised title bump slipped three cycles in a row. You stay because 'I put in 3 years here.'",
      past: "3 years of loyalty, late nights, and internal context",
      drag: "Another 12 months of flat pay, rusty skills, and quiet burnout",
      reclaim: 10,
      doubleOut: "12-Month Net: 4 years sunk instead of 3. Your external market value drops while you wait for a door that isn't wired to open.",
      cutOut: "12-Month Net: 2 months of focused interviews, +10 months in a role with real scope, sharper peers, and fresh momentum.",
      slate: "Hired This Morning: If you were a free agent today, would you apply for your own exact job? If not, start packing."
    }
  ];

  var idx = 0;
  var picks = [null, null, null, null];

  function renderTabs() {
    var box = document.getElementById("tabs");
    box.innerHTML = "";
    for (var i = 0; i < cases.length; i++) {
      var b = document.createElement("button");
      b.type = "button";
      var cls = "tab" + (i === idx ? " active" : "");
      if (picks[i] === "cut") cls += " done-cut";
      if (picks[i] === "double") cls += " done-double";
      b.className = cls;
      b.textContent = cases[i].tab;
      b.setAttribute("data-i", String(i));
      b.addEventListener("click", function(e) {
        idx = Number(e.currentTarget.getAttribute("data-i"));
        render();
      });
      box.appendChild(b);
    }
  }

  function render() {
    var c = cases[idx];
    var p = picks[idx];
    renderTabs();
    document.getElementById("cTitle").textContent = c.title;
    document.getElementById("cDesc").textContent = c.desc;
    document.getElementById("cPast").textContent = c.past;
    document.getElementById("cDrag").textContent = c.drag;

    var bD = document.getElementById("btnDouble");
    var bC = document.getElementById("btnCut");
    bD.className = "btn double" + (p === "double" ? " picked-double" : "");
    bC.className = "btn cut" + (p === "cut" ? " picked-cut" : "");

    var v = document.getElementById("verdict");
    if (!p) {
      v.className = "verdict";
      v.textContent = "Pick a treatment above to see the 12-month net outcome.";
    } else if (p === "cut") {
      v.className = "verdict good";
      v.innerHTML = '<div class="v-head">Clean-Slate Call: Cut Losses</div>' + c.cutOut + '<div class="v-meta">' + c.slate + '</div>';
    } else {
      v.className = "verdict bad";
      v.innerHTML = '<div class="v-head">Sunk Cost Trap: Paying Twice</div>' + c.doubleOut + '<div class="v-meta">' + c.slate + '</div>';
    }

    var done = 0, saved = 0;
    for (var i = 0; i < picks.length; i++) {
      if (picks[i]) done++;
      if (picks[i] === "cut") saved += cases[i].reclaim;
    }
    document.getElementById("progress").textContent = "Diagnosed: " + done + " / " + cases.length;
    document.getElementById("savedTxt").textContent = "12-Mo Reclaimed: " + saved + " mos";

    var sum = document.getElementById("summary");
    if (done === cases.length) {
      sum.style.display = "block";
      sum.textContent = saved === 18
        ? "4/4 Clean Cuts: You reclaimed 18 months of future life by refusing to guard yesterday's receipts."
        : "Clinic Complete: You reclaimed " + saved + " of 18 possible months. Click any red tab above to re-run the clean-slate test.";
    } else {
      sum.style.display = "none";
    }
  }

  document.getElementById("btnDouble").addEventListener("click", function() { picks[idx] = "double"; render(); });
  document.getElementById("btnCut").addEventListener("click", function() { picks[idx] = "cut"; render(); });
  render();
})();
</script>
</body>
</html>
```

---

## Same Brain Glitch, Different Outfit

Engineering teams and everyday life fall into the **exact same trap**: we confuse *quitting* with *wasting*, when the real waste is feeding a dead bet tomorrow.

| What You Say Out Loud | Software / Product Version | Career / Money / Life Version | What You Actually Lose |
| :--- | :--- | :--- | :--- |
| *"We've already put so much into it."* | Keeping a flaky custom framework alive | Staying 2 extra years in a dead-end job | Every future month you can't spend on a winner |
| *"Just one more try and it'll work."* | Shipping v4 of an unused AI feature | Holding a losing stock hoping to "break even" | Fresh cash and energy tied up in a dud |
| *"Switching now feels like admitting failure."* | Auto-renewing a painful SaaS vendor | Finishing a bad book or bad relationship | Pride stays intact; your calendar pays the bill |

---

## Next Time You Hear "We've Come Too Far"

> **"If I were hired into this exact seat at 9:00 AM today with zero history, would I start this from scratch?"**

The next time *"we've come too far to stop now"* pops up in a sprint review, a vendor renewal, or your own head, grab a sticky note, cross out every past month and dollar, and write **`$0`** next to it. Compare only **tomorrow's cost** against **tomorrow's upside**. If the person hired this morning wouldn't sign up, **pull the plug**, take the one-day sting of writing it off, and keep the next 12 months for yourself.
