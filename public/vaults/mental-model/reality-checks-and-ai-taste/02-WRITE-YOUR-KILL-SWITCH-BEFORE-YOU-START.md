# Write Down What Proves You Wrong Before You Fall in Love With Your Idea

> [!TIP]
> **The 5-Second Mental Model (*Pre-Committed Kill Switch*)**: Once you pour three weeks into an idea, your brain stops acting like a scientist and turns into a defense lawyer. Before you write a line of code or sign a lease, write down one blunt sentence saying what result proves your guess wrong—and what you will stop doing if it misses.

---

## 1. Confession: How Every 2-Week Experiment Quietly Turns Into a 6-Month Zombie

Nobody sits down on Monday and says, *"Let's waste half a year on a project nobody wants."* It always starts innocent:

- **Week 1:** *"Just a quick 2-week smoke test. If it doesn't work, we'll toss it."*
- **Week 3:** You hit a snag with permissions and auth, so you spend ten days wiring up plumbing. Still no real users, obviously—you haven't finished the plumbing yet!
- **Week 6:** Early numbers look flat. Your brain immediately puts on a suit and argues for the defense: *"Well, we haven't marketed it properly. Let's polish the onboarding and give it one more month."*
- **Month 4:** Too much code is already live to pull the plug cleanly. You move the goalposts from *"will users pay for this?"* to *"at least our team learned a new framework."*
- **Month 6:** Congratulations. You own a zombie feature, a zombie side project, or a zombie career plan—dead on the inside, still eating your Tuesdays.

The trap isn't laziness. The trap is **starting a bet with no written way to prove it wrong**. Without a clear fail line, every bad number looks like *"just a bit too early to tell,"* and your future self will always find a shiny excuse to kick the can down the road.

The cure is embarrassingly simple: **let sober Day-0 You write the rules for lovesick Week-6 You.**

---

## 2. Wish vs. Kill-Switch Transformer

Pick any of the four fuzzy plans below, inspect how your brain will move the goalposts later, then flip the switch to arm it with **sharp green and red tripwires**.

```html preview title="Wish vs. Kill-Switch Transformer"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --panel: #ffffff; --subtle: #f1f5f9; --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --rose: #e11d48; --amber: #d97706;
    --green-bg: rgba(5,150,105,0.1); --rose-bg: rgba(225,29,72,0.1); --amber-bg: rgba(217,119,6,0.1);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --panel: #111827; --subtle: #1e293b; --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
      --green-bg: rgba(52,211,153,0.12); --rose-bg: rgba(251,113,133,0.12); --amber-bg: rgba(251,191,36,0.12);
    }
  }
  :root[data-theme="dark"], .dark {
    --panel: #111827; --subtle: #1e293b; --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
    --green-bg: rgba(52,211,153,0.12); --rose-bg: rgba(251,113,133,0.12); --amber-bg: rgba(251,191,36,0.12);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .lab { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; max-width: 100%; }
  .top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; font-size: 12px; font-weight: 700; color: var(--muted); }
  .badge { color: var(--blue); }
  .tabs, .mode-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .tab { flex: 1 1 125px; min-width: 0; padding: 7px 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--subtle); color: var(--muted); font-size: 12px; font-weight: 700; cursor: pointer; text-align: center; }
  .tab.active { border-color: var(--blue); color: var(--ink); background: var(--panel); box-shadow: inset 0 0 0 1px var(--blue); }
  .tab.armed { border-color: var(--green); color: var(--green); }
  .mode-btn { flex: 1 1 130px; min-width: 0; padding: 8px 10px; border-radius: 9px; border: 1.5px solid var(--border); background: var(--subtle); color: var(--muted); font-size: 12.5px; font-weight: 800; cursor: pointer; }
  .mode-btn.hope-on { border-color: var(--amber); background: var(--amber-bg); color: var(--amber); }
  .mode-btn.sharp-on { border-color: var(--green); background: var(--green-bg); color: var(--green); }
  .card { padding: 12px; border-radius: 10px; border: 1px solid var(--border); background: var(--subtle); margin-bottom: 10px; }
  .card.hope { border-color: var(--amber); background: var(--amber-bg); } .card.sharp { border-color: var(--blue); }
  .lbl { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); margin-bottom: 4px; }
  .quote { font-size: 14px; font-weight: 800; line-height: 1.4; overflow-wrap: break-word; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 8px; margin-bottom: 10px; }
  .wire { padding: 10px; border-radius: 10px; border: 1px solid var(--border); background: var(--subtle); min-width: 0; }
  .wire.green { border-color: var(--green); background: var(--green-bg); } .wire.red { border-color: var(--rose); background: var(--rose-bg); }
  .wire-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
  .wire.green .wire-title { color: var(--green); } .wire.red .wire-title { color: var(--rose); }
  .wire-body { font-size: 12.5px; line-height: 1.45; overflow-wrap: break-word; }
  .excuses { list-style: none; display: grid; gap: 6px; margin-bottom: 10px; }
  .excuses li { padding: 8px 10px; border-radius: 8px; background: var(--subtle); border: 1px dashed var(--border); font-size: 12.5px; line-height: 1.4; }
  .foot { font-size: 12px; color: var(--muted); line-height: 1.45; padding-top: 8px; border-top: 1px dashed var(--border); } .foot strong { color: var(--ink); }
</style>
</head>
<body>
<div class="lab">
  <div class="top">
    <span id="catTxt">Domain: Engineering</span>
    <span class="badge" id="armedTxt">Kill Switches Armed: 0 / 4</span>
  </div>
  <div class="tabs" id="tabs"></div>
  <div class="mode-bar">
    <button type="button" class="mode-btn" id="btnHope">Blurry Hope (Before)</button>
    <button type="button" class="mode-btn" id="btnSharp">Sharp Kill-Switch (Day 0)</button>
  </div>
  <div id="stage"></div>
</div>
<script>
(function() {
  var plans = [
    {
      tab: "1. Rewrite Search",
      domain: "Engineering & AI",
      wish: "\"Let's try rewriting search with vector embeddings to make results smarter.\"",
      excuses: [
        "Week 4 excuse: \"Latency doubled, sure, wait until we tune the chunk size and add a reranker.\"",
        "Week 9 excuse: \"Clicks didn't move, but the demo queries look way cooler to the team.\""
      ],
      risk: "Zombie risk: 4 months of dual-index maintenance for zero lift in user success.",
      rule: "If hybrid search does not cut zero-result queries by 25% AND stay under 180ms p95 on 10% live traffic by Friday Day 14, delete the branch and keep BM25.",
      green: "Zero-result rate drops 25%+ with p95 under 180ms → ship to 100% and retire old query path.",
      red: "Misses either bar by Day 14 → archive prototype, log why in 5 lines, stop spending sprints on it.",
      blocked: "Blocks the classic \"just one more reranker model\" spiral."
    },
    {
      tab: "2. Newsletter",
      domain: "Side Project",
      wish: "\"I'm going to launch a weekly newsletter and see if it grows.\"",
      excuses: [
        "Month 2 excuse: \"Only 40 readers, probably because my logo and landing page aren't polished yet.\"",
        "Month 5 excuse: \"Growth takes years—let me just buy a better mic and redesign the archive.\""
      ],
      risk: "Zombie risk: burning every Sunday for a year talking into an empty room.",
      rule: "Publish 8 weekly issues. If fewer than 200 organic subscribers sign up and reply rate stays under 3% by Issue #8, stop or change the topic completely.",
      green: "200+ organic readers + real reader replies → keep going for 12 more weeks.",
      red: "Under 200 readers after 8 straight issues → sunset the current angle instead of tweaking fonts.",
      blocked: "Blocks endless logo-fiddling when the real problem is nobody wants the topic."
    },
    {
      tab: "3. New Pricing",
      domain: "Product & Revenue",
      wish: "\"Let's test a higher Pro tier and see how customers react.\"",
      excuses: [
        "Week 3 excuse: \"Sign-ups dipped, maybe it's just a slow month because of holidays.\"",
        "Week 7 excuse: \"Customers need more hand-holding—let's build two enterprise add-ons first.\""
      ],
      risk: "Zombie risk: messy grandfathered plans and months of arguing over gut feelings.",
      rule: "Run the $49 tier for 30 days on 500 new visitors. If net revenue per visitor does not beat the $29 tier by at least 15%, roll back pricing on Day 31.",
      green: "Net revenue per visitor rises 15%+ with churn flat → lock in $49 for all new accounts.",
      red: "Under +15% after 500 visitors → revert immediately and test packaging instead of price.",
      blocked: "Blocks blaming seasonality or building extra features to rescue a weak price point."
    },
    {
      tab: "4. Stay 6 Months",
      domain: "Career & Life",
      wish: "\"I'll stick it out at my current job for 6 more months and hope things improve.\"",
      excuses: [
        "Month 4 excuse: \"My manager says the reorg will settle down right after Q3 planning.\"",
        "Month 7 excuse: \"Performance review is only 8 weeks away—might as well wait until bonus season.\""
      ],
      risk: "Zombie risk: waking up three years later with the exact same complaints.",
      rule: "If I do not own a Tier-1 project in writing and see a clear promotion path by June 30, I book 5 outside interviews in July—no second extension.",
      green: "Written scope + agreed promo criteria by June 30 → stay and commit 100%.",
      red: "Still vague promises on June 30 → refresh resume and start interviewing on July 1.",
      blocked: "Blocks the infinite \"wait until the next review cycle\" trap."
    }
  ];

  var idx = 0;
  var modes = ["hope", "hope", "hope", "hope"];
  var armed = [false, false, false, false];

  function renderTabs() {
    var el = document.getElementById("tabs");
    el.innerHTML = "";
    for (var i = 0; i < plans.length; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tab" + (i === idx ? " active" : "") + (armed[i] ? " armed" : "");
      b.textContent = plans[i].tab + (armed[i] ? " ✓" : "");
      b.setAttribute("data-i", String(i));
      b.addEventListener("click", function(e) {
        idx = Number(e.currentTarget.getAttribute("data-i"));
        render();
      });
      el.appendChild(b);
    }
  }

  function render() {
    var p = plans[idx];
    var m = modes[idx];
    var count = 0;
    for (var i = 0; i < armed.length; i++) if (armed[i]) count++;

    document.getElementById("catTxt").textContent = "Domain: " + p.domain;
    document.getElementById("armedTxt").textContent = "Kill Switches Armed: " + count + " / " + plans.length;
    document.getElementById("btnHope").className = "mode-btn" + (m === "hope" ? " hope-on" : "");
    document.getElementById("btnSharp").className = "mode-btn" + (m === "sharp" ? " sharp-on" : "");
    renderTabs();

    var stage = document.getElementById("stage");
    if (m === "hope") {
      stage.innerHTML =
        '<div class="card hope"><div class="lbl">Blurry Hope (No Clear Fail Line)</div><div class="quote">' + p.wish + '</div></div>' +
        '<div class="lbl" style="margin-bottom:6px">How Defense-Lawyer Brain Moves the Goalposts</div>' +
        '<ul class="excuses"><li>' + p.excuses[0] + '</li><li>' + p.excuses[1] + '</li></ul>' +
        '<div class="foot"><strong>' + p.risk + '</strong> Flip to <strong>Sharp Kill-Switch</strong> above to lock in a real fail line.</div>';
    } else {
      stage.innerHTML =
        '<div class="card sharp"><div class="lbl">Day-0 Kill Criteria (Pre-Committed)</div><div class="quote">' + p.rule + '</div></div>' +
        '<div class="grid">' +
          '<div class="wire green"><div class="wire-title">Green Tripwire (Scale)</div><div class="wire-body">' + p.green + '</div></div>' +
          '<div class="wire red"><div class="wire-title">Red Tripwire (Kill / Pivot)</div><div class="wire-body">' + p.red + '</div></div>' +
        '</div>' +
        '<div class="foot"><strong>Excuse Blocked:</strong> ' + p.blocked + '</div>';
    }
  }

  document.getElementById("btnHope").addEventListener("click", function() { modes[idx] = "hope"; render(); });
  document.getElementById("btnSharp").addEventListener("click", function() { modes[idx] = "sharp"; armed[idx] = true; render(); });
  render();
})();
</script>
</body>
</html>
```

---

## 3. Three Real Arenas Where a Kill Switch Saves Months

Notice that product bets, engineering performance work, and personal career calls all fail the exact same way: **without a red tripwire, "experiment" is just polite code for "permanent detour."**

<cards cols="3">
<card title="Product & AI Bets" icon="sparkles">

**Fuzzy bet:** *"Add an AI writing copilot to the editor."*

**Day-0 Kill Switch:** Roll out behind a flag to 500 active users for 14 days. If fewer than **20% keep using it in Week 2** (not just clicking once on Day 1), yank the button out of the UI instead of spending Q2 adding manual **hand-holding** and tuning prompts nobody asked for.

</card>
<card title="Performance & Refactors" icon="bolt">

**Fuzzy bet:** *"Clean up the hot path and swap out our ORM."*

**Day-0 Kill Switch:** Benchmark one real endpoint for 3 days. If p99 latency does not drop by **at least 40%** without doubling code complexity, throw the spike away. Never let a *"looks cleaner"* hunch drag a team into a 3-month migration.

</card>
<card title="Career, Money & Life" icon="clock">

**Fuzzy bet:** *"I'll **stick it out** at this startup, side hustle, or role a bit longer and hope things turn around."*

**Day-0 Kill Switch:** Put a hard calendar alarm 90 days out. *"If revenue hasn't hit $2,000/mo—or my role still has zero decision ownership—by October 1, I call it quits cleanly and reallocate my nights."* Hope is not a deadline.

</card>
</cards>

> [!WARNING]
> **Watch out for fake kill switches.** *"If it doesn't feel right in a month, we'll revisit"* is not a kill switch—it's a rubber stamp for keeping going. A real kill switch needs **a number**, **a date**, and **a pre-agreed action** that a total stranger could grade in ten seconds.

---

## 4. The Copyable 3-Line Experiment Sticky Note

Before starting any refactor, feature bet, side project, or life trial that takes more than two days, paste these three lines at the top of the ticket, doc, or calendar invite:

```text
BET:      We think [specific change] will move [one real metric] by [X% or number].
DEADLINE: We grade it on [exact calendar date]—no extensions, no new goalposts.
KILL:     If it misses, we will [delete branch / roll back / walk away] within 48 hours.
```

If a project cannot fill in those three lines before kickoff, you are not running an experiment—you are adopting a future zombie.
