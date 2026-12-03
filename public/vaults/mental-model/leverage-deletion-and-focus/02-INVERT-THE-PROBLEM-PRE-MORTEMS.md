# Flip It Upside Down: "How Could We Guarantee This Fails?"

> *"All I want to know is where I'm going to die, so I'll never go there."* — **Charlie Munger**

Asking *"How do we win?"* invites polite clichés nobody can act on. Flipping it—*"Fast-forward 6 months: this crashed in flames. What stupid, obvious things killed it?"*—turns vague hope into a concrete hit list you can defuse today.

---

## Why Your Brain Spots Poison Faster Than Perfection

Ask a room how to build a great product, a smooth migration, or a happy career, and watch everyone stare at the ceiling mumbling *"align better"*, *"delight users"*, and *"stay focused."*
Perfection is fuzzy, so our brains slip into autopilot and rubber-stamp the plan.
Disaster is sharp: your brain evolved to smell smoke, spot loose floorboards, and point straight at the trapdoor.
Charlie Munger put it plainly: **it is far easier to avoid predictable stupidity than to chase flashes of genius**—so flip the question upside down before you lay the first brick.

---

## Workshop: The Pre-Mortem Flipper

Pick one of the four everyday bets below. Look at the fuzzy clichés normal planning produces, click **Flip to Guaranteed Disaster**, then arm each concrete shield and watch your **Launch Survival Odds** climb from **28%** to **89%**.

```html preview title="Pre-Mortem Flipper Workshop"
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
    --rose-bg: rgba(225, 29, 72, 0.1);
    --amber: #d97706;
    --green: #059669;
    --green-bg: rgba(5, 150, 105, 0.12);
    --blue: #0284c7;
    --blue-bg: rgba(2, 132, 199, 0.12);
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
      --rose-bg: rgba(251, 113, 133, 0.14);
      --amber: #fbbf24;
      --green: #34d399;
      --green-bg: rgba(52, 211, 153, 0.14);
      --blue: #38bdf8;
      --blue-bg: rgba(56, 189, 248, 0.16);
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
    --rose-bg: rgba(251, 113, 133, 0.14);
    --amber: #fbbf24;
    --green: #34d399;
    --green-bg: rgba(52, 211, 153, 0.14);
    --blue: #38bdf8;
    --blue-bg: rgba(56, 189, 248, 0.16);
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
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 12px 8px; }
  .tab {
    flex: 1 1 112px; padding: 8px 10px; border-radius: 9px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 600;
    cursor: pointer; text-align: center; transition: border-color 0.15s, background 0.15s;
  }
  .tab.active { border-color: var(--blue); background: var(--blue-bg); }
  .head {
    display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;
    padding: 10px 12px; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
    background: var(--subtle);
  }
  .goal-wrap { flex: 1 1 180px; min-width: 0; }
  .kicker { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
  .goal { font-size: 14px; font-weight: 700; margin-top: 2px; line-height: 1.35; }
  .odds-box { flex: 0 1 160px; min-width: 132px; }
  .odds-top { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
  .odds-val { font-size: 20px; font-weight: 800; transition: color 0.2s; }
  .bar { height: 7px; border-radius: 99px; background: var(--track); margin-top: 5px; overflow: hidden; }
  .fill { height: 100%; border-radius: 99px; transition: width 0.25s ease, background 0.25s ease; }
  .stage { padding: 12px; }
  .cliche-label { font-size: 12px; color: var(--muted); margin-bottom: 8px; line-height: 1.4; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .chip {
    font-size: 12px; padding: 5px 10px; border-radius: 99px;
    border: 1px dashed var(--border); background: var(--subtle); color: var(--muted);
  }
  .flip-btn {
    width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid var(--rose);
    background: var(--rose-bg); color: var(--rose); font-size: 13px; font-weight: 700;
    cursor: pointer; transition: transform 0.1s, opacity 0.15s;
  }
  .flip-btn:hover { opacity: 0.9; }
  .flip-btn:active { transform: scale(0.99); }
  .subhead {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px;
    margin-bottom: 8px; font-size: 12px; color: var(--muted);
  }
  .reset-btn {
    border: 1px solid var(--border); background: var(--subtle); color: var(--muted);
    font-size: 11px; font-weight: 600; padding: 4px 9px; border-radius: 7px; cursor: pointer;
  }
  .list { display: flex; flex-direction: column; gap: 8px; }
  .row {
    width: 100%; text-align: left; display: flex; gap: 10px; align-items: flex-start;
    padding: 10px; border-radius: 10px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  .row.armed { border-color: var(--green); background: var(--green-bg); }
  .box {
    flex: 0 0 20px; height: 20px; margin-top: 1px; border-radius: 6px;
    border: 2px solid var(--rose); display: flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 800; color: var(--rose); background: transparent;
  }
  .row.armed .box { border-color: var(--green); background: var(--green); color: #ffffff; }
  .copy { flex: 1 1 0; min-width: 0; }
  .cause { font-size: 12px; font-weight: 700; color: var(--rose); line-height: 1.35; }
  .row.armed .cause { color: var(--muted); text-decoration: line-through; }
  .shield { font-size: 12px; color: var(--ink); margin-top: 3px; line-height: 1.4; }
  .lift {
    display: inline-block; margin-left: 5px; font-size: 11px; font-weight: 700;
    color: var(--green);
  }
  .foot {
    padding: 10px 12px; border-top: 1px solid var(--border); background: var(--subtle);
    font-size: 12.5px; line-height: 1.45;
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="tabs" id="tabs" role="tablist" aria-label="Pre-mortem scenarios"></div>
  <div class="head">
    <div class="goal-wrap">
      <div class="kicker">Fuzzy Forward Goal</div>
      <div class="goal" id="goalTxt"></div>
    </div>
    <div class="odds-box">
      <div class="odds-top">
        <span class="kicker">Survival Odds</span>
        <span class="odds-val" id="oddsVal">28%</span>
      </div>
      <div class="bar"><div class="fill" id="oddsFill"></div></div>
    </div>
  </div>
  <div class="stage" id="stage"></div>
  <div class="foot" id="foot"></div>
</div>
<script>
(function() {
  var scenarios = [
    {
      name: "AI Feature Launch",
      goal: "\"Ship an AI copilot that wows customers.\"",
      cliches: ["Delight users", "Craft great prompts", "Move fast and iterate"],
      items: [
        { lift: 16, cause: "Confident hallucinations: invents fake refund rules in live chat.", shield: "Run a 50-case smoke test and enforce a cite-or-abstain rule before launch." },
        { lift: 15, cause: "Runaway token bill: one retry loop burns the monthly API budget overnight.", shield: "Add per-user rate caps and a hard daily spend kill switch." },
        { lift: 15, cause: "9-second blank spinner: users assume it broke and close the tab.", shield: "Stream first tokens under 1 second and trim bloated context." },
        { lift: 15, cause: "Zero fallback: an upstream model hiccup takes down the whole core flow.", shield: "Keep a plain non-AI fallback button wired up on day one." }
      ]
    },
    {
      name: "DB Migration",
      goal: "\"Upgrade the production database smoothly.\"",
      cliches: ["Be extra careful", "Follow best practices", "Test thoroughly"],
      items: [
        { lift: 16, cause: "Hot table lock: a schema tweak freezes live checkouts for 20 minutes.", shield: "Use expand-and-contract steps so writes never block." },
        { lift: 15, cause: "No rollback bridge: half-migrated rows strand you mid-river.", shield: "Rehearse a timed rollback drill on a prod-sized clone first." },
        { lift: 15, cause: "Untested backup: snapshots turn out corrupt right when you need them.", shield: "Restore yesterday's backup into a fresh box before touching prod." },
        { lift: 15, cause: "Friday 5 PM cutover: slow queries creep up after everyone logs off.", shield: "Cut over Tuesday at 10 AM after shadow-reading live traffic." }
      ]
    },
    {
      name: "Solo SaaS Pricing",
      goal: "\"Pick a fair price that grows steady revenue.\"",
      cliches: ["Deliver real value", "Keep it affordable", "Grow by word of mouth"],
      items: [
        { lift: 16, cause: "Priced too cheap: $7/mo draws high-churn bargain hunters who flood support.", shield: "Anchor pricing to hours or dollars saved—skip the race to the bottom." },
        { lift: 15, cause: "Forever-free drain: 98% of support tickets come from accounts paying $0.", shield: "Swap free-forever for a 14-day trial or tight usage cap." },
        { lift: 15, cause: "Built in a cave: 6 months of polish for an app nobody will pay for.", shield: "Pre-sell 5 paid seats on a plain checkout link before coding v1." },
        { lift: 15, cause: "4-tier maze: buyers freeze on the pricing grid and bounce.", shield: "Ship two dead-simple plans with one obvious default." }
      ]
    },
    {
      name: "Life Burnout",
      goal: "\"Have a high-impact, balanced year.\"",
      cliches: ["Work smarter", "Stay disciplined", "Protect my energy"],
      items: [
        { lift: 16, cause: "Death by 'quick favors': saying yes turns your week into confetti.", shield: "Default to 'not this month' and cap active big bets at two." },
        { lift: 15, cause: "Borrowing from sleep: midnight pushes double how long tomorrow takes.", shield: "Set a hard lights-out alarm like a flight boarding time." },
        { lift: 15, cause: "Zero calendar slack: one sick day or prod fire topples the whole week.", shield: "Keep Friday afternoon unbooked as a built-in shock absorber." },
        { lift: 15, cause: "Inbox-zero trap: chasing tiny pings while real goals gather dust.", shield: "Guard the first 90 minutes each morning before opening chat." }
      ]
    }
  ];

  var cur = 0;
  var state = scenarios.map(function() { return { flipped: false, armed: [false, false, false, false] }; });
  var tabsEl = document.getElementById("tabs");
  var goalEl = document.getElementById("goalTxt");
  var oddsVal = document.getElementById("oddsVal");
  var oddsFill = document.getElementById("oddsFill");
  var stageEl = document.getElementById("stage");
  var footEl = document.getElementById("foot");

  function render() {
    var sc = scenarios[cur];
    var st = state[cur];
    var odds = 28;
    var armedCount = 0;
    sc.items.forEach(function(item, i) {
      if (st.armed[i]) { odds += item.lift; armedCount++; }
    });
    var col = odds >= 74 ? "var(--green)" : (odds >= 44 ? "var(--amber)" : "var(--rose)");

    tabsEl.innerHTML = scenarios.map(function(s, i) {
      return '<button type="button" class="tab' + (i === cur ? ' active' : '') + '" data-idx="' + i + '" role="tab" aria-selected="' + (i === cur) + '">' + s.name + '</button>';
    }).join("");

    goalEl.textContent = sc.goal;
    oddsVal.textContent = odds + "%";
    oddsVal.style.color = col;
    oddsFill.style.width = odds + "%";
    oddsFill.style.background = col;

    if (!st.flipped) {
      stageEl.innerHTML =
        '<div class="cliche-label">Ask <strong>"How do we succeed?"</strong> and the room hands you polite fog:</div>' +
        '<div class="chips">' + sc.cliches.map(function(c) { return '<span class="chip">' + c + '</span>'; }).join("") + '</div>' +
        '<button type="button" class="flip-btn" data-action="flip">Flip to Guaranteed Disaster &#8595;</button>';
      footEl.innerHTML = "<strong>Unflipped (28% odds):</strong> Optimism hides the obvious traps. Flip the question to make the hidden landmines impossible to ignore.";
    } else {
      var rows = sc.items.map(function(item, i) {
        var on = st.armed[i];
        return '<button type="button" class="row' + (on ? ' armed' : '') + '" data-shield="' + i + '" aria-pressed="' + on + '">' +
          '<span class="box">' + (on ? '&#10003;' : '!') + '</span>' +
          '<span class="copy">' +
            '<div class="cause">' + item.cause + '</div>' +
            '<div class="shield"><strong>Shield:</strong> ' + item.shield + '<span class="lift">+' + item.lift + '%</span></div>' +
          '</span>' +
        '</button>';
      }).join("");
      stageEl.innerHTML =
        '<div class="subhead">' +
          '<span><strong>6 months later, it crashed in flames.</strong> Tap shields to defuse each killer:</span>' +
          '<button type="button" class="reset-btn" data-action="reset">Reset</button>' +
        '</div>' +
        '<div class="list">' + rows + '</div>';
      if (armedCount === 0) {
        footEl.innerHTML = "<strong>4 blunt killers exposed (28% odds):</strong> Notice how none of these require genius to spot once you flip the prompt. Tap the shields above.";
      } else if (armedCount < 4) {
        footEl.innerHTML = "<strong>" + armedCount + " of 4 killers defused (" + odds + "% odds):</strong> Every shield is small, concrete, and doable before you ship—no heroic overtime required.";
      } else {
        footEl.innerHTML = "<strong>All 4 shields armed (89% odds):</strong> You jumped +61 points without a single stroke of brilliance—just by cutting off the dumb, predictable ways to lose.";
      }
    }
  }

  tabsEl.addEventListener("click", function(e) {
    var btn = e.target.closest("[data-idx]");
    if (!btn) return;
    cur = Number(btn.getAttribute("data-idx"));
    render();
  });

  stageEl.addEventListener("click", function(e) {
    var flip = e.target.closest('[data-action="flip"]');
    if (flip) { state[cur].flipped = true; render(); return; }
    var reset = e.target.closest('[data-action="reset"]');
    if (reset) { state[cur].flipped = false; state[cur].armed = [false, false, false, false]; render(); return; }
    var row = e.target.closest("[data-shield]");
    if (row) {
      var idx = Number(row.getAttribute("data-shield"));
      state[cur].armed[idx] = !state[cur].armed[idx];
      render();
    }
  });

  render();
})();
</script>
</body>
</html>
```

---

## The 5-Minute Pre-Mortem Script (Team or Solo)

Run this exact five-minute drill before any launch, refactor, job change, or big check you are about to write. No slides, no theater—just a timer and blunt honesty:

| Minute | Step | What You Actually Do |
| :--- | :--- | :--- |
| **0:00 – 0:30** | **Set the Graveyard Scene** | Say out loud: *"It is six months from today. This bet blew up in our faces. We are not debating **if** it failed—we are writing the obituary."* |
| **0:30 – 2:30** | **Silent Poison List** | Everyone writes **3 dumb, concrete ways it died** on sticky notes or a doc—quietly, so the loudest boss cannot steer the room. (Solo? Write 5 brutal bullets without censoring yourself.) |
| **2:30 – 3:45** | **Pick the Top 3 Killers** | Read them aloud and circle the **3 causes that feel uncomfortably real**—the ones that make people wince and laugh nervously. Those are the truth everyone was too polite to bring up. |
| **3:45 – 5:00** | **Attach One Shield Each** | For each top killer, write **one boring, verifiable guardrail** with an owner and a date. If a risk cannot be shielded cheaply, shrink the bet or call it quits early. |

Why does this beat normal "risk reviews"? In a normal meeting, flagging a flaw makes you look like the negative cynic slowing down the launch. In a pre-mortem, spotting the ugliest failure makes you the sharpest person in the room—so buried warnings rush straight to the surface instead of waiting to blow up in production (or in your bank account).

---

## Three Everyday Questions Worth Flipping

Once you train the muscle, you catch yourself flipping fuzzy goals everywhere:

- **Engineering & AI**: Don't ask *"How do we make our agent super smart?"* Ask *"How could this agent silently wreck customer trust in week one?"* (Hallucinated actions, runaway retries, missing audit trails.)
- **Career & Negotiation**: Don't ask *"How do I land my dream job?"* Ask *"What would make me miserable six months after signing?"* (Micromanaging boss, zero scope ownership, brutal on-call rotation—then screen for those in the interview.)
- **Money & Side Projects**: Don't ask *"How do I get rich fast?"* Ask *"What guarantees I go broke or quit by month three?"* (Over-leveraged bets, burning savings with zero customer proof, biting off more than you can maintain.)

---

## Kickoff Question to Drop in Slack

Next time a kickoff doc, project review, or personal plan sounds suspiciously upbeat and everyone is nodding along, paste this straight into the thread:

> *"Pretend it's six months from now and this crashed and burned—what are the two most obvious reasons it died?"*

Do not write a line of code—or sign on the dotted line—until you have a boring shield for both.
