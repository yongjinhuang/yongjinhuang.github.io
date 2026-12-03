# Show Me the Reward, I Will Show You the Mess

> [!IMPORTANT]
> **The 5-Second Mental Model**: People almost never act on the values printed on the office wall. They act on the **scoreboard** that decides who gets paid, promoted, or blamed. Before you call someone "irrational" or "short-sighted", follow the money and read their scoreboard.

---

## 1. The Mystery: Kafka + 9 Microservices for 300 Users

Picture a sharp, senior engineer at a 200-user startup. Traffic peaks at maybe twelve requests a second—a single boring Postgres database and one web server could handle it in their sleep.

Six months later, you open the repo and find **Kafka, Kubernetes, a service mesh, and 9 microservices**. Deploys take forty minutes, local setup takes two days, and nobody can trace a checkout bug without opening four dashboards.

The lazy reaction is to shake your head and mutter, *"What an over-engineering clown."*

Now pull up the company's promotion rubric. Nowhere on that page does it say *"Promoted to Staff Engineer for keeping a dull monolith running smoothly."* Every bullet rewards **"architected a high-scale distributed system"** and **"led cross-service platform launches."** Even better: if he leaves for a bigger tech company next year, "Kafka + 9 microservices" looks heroic on his resume; "deleted 4,000 lines and kept Postgres boring" barely gets a callback.

He was not being dumb. **He read the scoreboard and played to win.**

The exact same force runs everyday life outside code. Ever wonder why a third-party recruiter urges you to sign a lukewarm job offer by Friday instead of holding out for top dollar and a healthier team? Most staffing agencies collect their 20% placement fee the week you start—not nine months later if you burn out and quit. Filling the seat fast hits their quota; waiting for the right fit only pays off for you.

Speeches, Slack reminders, and "culture decks" are background noise. **Incentives are the real operating system.**

---

## 2. Interactive Lab: The Incentive X-Ray Board

Pick a real-world setting below and flip between **Broken Scoreboard** and **Aligned Scoreboard**. Watch how the exact same rational humans flip their behavior overnight without a single lecture.

```html preview title="Incentive X-Ray Board — Flip the Scoreboard, Watch Behavior Shift"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --blue: #0284c7; --blue-bg: rgba(2, 132, 199, 0.12);
    --rose: #e11d48; --rose-bg: rgba(225, 29, 72, 0.10);
    --green: #059669; --green-bg: rgba(5, 150, 105, 0.11);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --blue-bg: rgba(56, 189, 248, 0.15);
      --rose: #fb7185; --rose-bg: rgba(251, 113, 133, 0.14);
      --green: #34d399; --green-bg: rgba(52, 211, 153, 0.14);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --blue-bg: rgba(56, 189, 248, 0.15);
    --rose: #fb7185; --rose-bg: rgba(251, 113, 133, 0.14);
    --green: #34d399; --green-bg: rgba(52, 211, 153, 0.14);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .board { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; max-width: 100%; overflow: hidden; }
  .row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .tab, .mode-btn { padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border); background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer; line-height: 1.2; transition: border-color 0.15s, background 0.15s; }
  .tab.active { border-color: var(--blue); background: var(--blue-bg); color: var(--blue); }
  .mode-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .mode-btn { flex: 1 1 135px; text-align: center; }
  .mode-btn.broken.active { border-color: var(--rose); background: var(--rose-bg); color: var(--rose); }
  .mode-btn.aligned.active { border-color: var(--green); background: var(--green-bg); color: var(--green); }
  .box { border-radius: 10px; padding: 11px 12px; margin-bottom: 9px; background: var(--subtle); border: 1.5px solid var(--border); }
  .box:last-child { margin-bottom: 0; }
  .label { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-bottom: 4px; }
  .rule { font-size: 13px; font-weight: 700; line-height: 1.4; }
  .moves { list-style: disc; padding-left: 17px; font-size: 12.5px; line-height: 1.5; }
  .moves li { margin-bottom: 4px; }
  .moves li:last-child { margin-bottom: 0; }
  .verdict { font-size: 12.5px; line-height: 1.48; }
  .is-broken .rule-box { border-color: var(--rose); background: var(--rose-bg); }
  .is-broken .verdict-box { border-color: var(--rose); }
  .is-aligned .rule-box { border-color: var(--green); background: var(--green-bg); }
  .is-aligned .verdict-box { border-color: var(--green); }
</style>
</head>
<body>
<div class="board is-broken" id="board">
  <div class="row" role="tablist" aria-label="Setting">
    <button type="button" class="tab active" data-s="0">Engineering Promo Rubric</button>
    <button type="button" class="tab" data-s="1">Warranty Sales Floor</button>
    <button type="button" class="tab" data-s="2">Freelance Billing</button>
  </div>
  <div class="mode-bar" role="group" aria-label="Scoreboard mode">
    <button type="button" class="mode-btn broken active" id="brokenBtn">Broken Scoreboard</button>
    <button type="button" class="mode-btn aligned" id="alignedBtn">Aligned Scoreboard</button>
  </div>
  <div class="box rule-box">
    <div class="label">What the Scoreboard Pays For</div>
    <div class="rule" id="ruleText"></div>
  </div>
  <div class="box">
    <div class="label">What Rational Humans Immediately Optimize For</div>
    <ul class="moves" id="movesList"></ul>
  </div>
  <div class="box verdict-box">
    <div class="label">Result 6 Months Later</div>
    <div class="verdict" id="verdictText"></div>
  </div>
</div>

<script>
(function() {
  var data = [
    {
      broken: {
        rule: "Promotions reward launching big net-new systems and cross-team architectures.",
        moves: [
          "Split a 300-user CRUD app into Kafka + 9 microservices so the design doc looks senior.",
          "Pitch a shiny V2 rewrite instead of quietly fixing the flaky checkout bug.",
          "Transfer teams right after launch day, before the on-call maintenance bill arrives."
        ],
        verdict: "The promo deck looks heroic, while the company is stuck paying a massive complexity tax and debugging ghost timeouts at 2 AM."
      },
      aligned: {
        rule: "Promotions reward cutting incidents, deleting dead complexity, and owning uptime 12 months post-launch.",
        moves: [
          "Keep one boring monolith and one Postgres instance until real traffic proves you need more.",
          "Delete three half-used services and shave 40% off the monthly cloud bill.",
          "Fix root causes cleanly instead of papering over alerts with duct-tape retries."
        ],
        verdict: "Boring, reliable software that ships fast, survives traffic spikes, and lets engineers sleep through the night."
      }
    },
    {
      broken: {
        rule: "Retail reps earn a cash spiff on every extended warranty sold, with zero penalty for returns or complaints.",
        moves: [
          "Scare buyers at checkout with horror stories about reliable laptops failing on day 31.",
          "Pre-check the $199 protection plan on the terminal and rush past the deductible fine print.",
          "Brush off shoppers who need honest tech advice because helping them pays zero commission."
        ],
        verdict: "Warranty attach rates hit an all-time high this quarter while burned customers leave 1-star reviews and never return."
      },
      aligned: {
        rule: "Quarterly bonus rewards repeat-buyer ratings and net revenue after store returns and warranty disputes.",
        moves: [
          "Recommend coverage only on fragile gear where a real repair costs more than the plan.",
          "Explain exclusions upfront in two plain sentences so nobody feels ambushed at checkout.",
          "Spend five minutes matching buyers to the right model instead of pushing high-margin add-ons."
        ],
        verdict: "Checkout feels honest, return rates drop, and shoppers come back whenever they need big-ticket gear."
      }
    },
    {
      broken: {
        rule: "Contractor bills strictly by the hour with zero ceiling or delivery milestone.",
        moves: [
          "Say yes to every fuzzy feature idea and schedule extra 'alignment' calls.",
          "Hand-roll custom code instead of plugging in a $29 off-the-shelf tool that finishes in an afternoon.",
          "Drag out estimates because finishing fast literally cuts your own paycheck in half."
        ],
        verdict: "The scoreboard quietly punishes speed and competence—so projects bloat and both sides grow resentful."
      },
      aligned: {
        rule: "Fixed milestone fee tied to a live working deliverable, with a clear written scope fence.",
        moves: [
          "Reuse battle-tested building blocks and push a working demo within days.",
          "Push back early on scope creep instead of nodding along and padding the clock.",
          "Deliver clean work quickly so you earn a higher effective rate while the client launches early."
        ],
        verdict: "Speed and clarity pay off for both buyer and seller—everyone pulls on the same end of the rope."
      }
    }
  ];

  var idx = 0, mode = "broken";
  var board = document.getElementById("board"), ruleEl = document.getElementById("ruleText");
  var movesEl = document.getElementById("movesList"), verdictEl = document.getElementById("verdictText");
  var brokenBtn = document.getElementById("brokenBtn"), alignedBtn = document.getElementById("alignedBtn");
  var tabs = document.querySelectorAll(".tab");

  function render() {
    var item = data[idx][mode];
    board.className = "board " + (mode === "broken" ? "is-broken" : "is-aligned");
    brokenBtn.classList.toggle("active", mode === "broken");
    alignedBtn.classList.toggle("active", mode === "aligned");
    tabs.forEach(function(t) { t.classList.toggle("active", Number(t.getAttribute("data-s")) === idx); });
    ruleEl.textContent = item.rule;
    movesEl.textContent = "";
    item.moves.forEach(function(m) {
      var li = document.createElement("li");
      li.textContent = m;
      movesEl.appendChild(li);
    });
    verdictEl.textContent = item.verdict;
  }

  tabs.forEach(function(t) { t.addEventListener("click", function() { idx = Number(t.getAttribute("data-s")); render(); }); });
  brokenBtn.addEventListener("click", function() { mode = "broken"; render(); });
  alignedBtn.addEventListener("click", function() { mode = "aligned"; render(); });
  render();
})();
</script>
</body>
</html>
```

---

## 3. Stop Moralizing, Read the Scoreboard

When someone's move makes no sense to you, resist the urge to label them "lazy", "political", or "greedy". Run the four-row translator below instead—every mess gets simple once you see who is footing the bill.

| Domain | What Looks "Weird" or "Dumb" | The Hidden Scoreboard | How to Fix the Game |
| :--- | :--- | :--- | :--- |
| **Code** | An AI coding agent writes 300 lines of glue and mocks out a failing test just to make CI green. | Scored solely on "tests pass right now", not "a human can debug this at 3 AM next quarter." | Demand a real failing test first, ban mocks on core paths, and grade PRs by complexity removed. |
| **Orgs** | A review committee rubber-stamps giant projects slowly and stalls small fixes for three weeks. | Reviewers get blamed if one change breaks prod; nobody rewards them when a team ships early. | Share launch ownership and create a fast-track lane for small, reversible changes. |
| **Vendors** | A SaaS vendor gives away onboarding "free", then triples renewal fees once your data is trapped. | Sales reps earn commission on Year-1 logo sign-ups, not Year-3 customer happiness. | Tie payment to live cutover and lock renewal price caps in writing before you sign. |
| **Life** | A financial advisor steers you into pricey funds while brushing past low-cost index funds. | Paid a sales kickback by the fund company instead of a flat hourly fee paid directly by you. | Ask *"How do you get paid if I say yes?"* and hire fee-only pros whenever the stakes are high. |

---

## 4. Your 10 AM Trigger

Next time a coworker, vendor, or AI tool does something that makes you mutter *"Why on earth would they do that?"*, **stop before lecturing them.** Grab a sticky note and answer two questions:

1. **What gets this person praised, paid, or promoted this quarter?**
2. **What gets them blamed or fired?**

Nine times out of ten, the mystery dissolves in thirty seconds. Never try to fix a broken scoreboard with a motivational speech—either change what counts on the board, or step outside the blast radius.

---

## 5. Explore This Folder

<cards cols="2">
<card title="Skin in the Game: Who Gets Paged at 3 AM?" icon="shield" badge="01" href="./01-SKIN-IN-THE-GAME-WHO-GETS-PAGED-AT-3AM.md">

Why advice from anyone who walks away before the bill arrives is dangerous—in architecture and in life.

</card>
<card title="Every Solo KPI Gets Gamed (Goodhart's Law)" icon="chart" badge="02" href="./02-EVERY-SOLO-KPI-GETS-GAMED-GOODHARTS-LAW.md">

How single targets get stretched until they snap, and why smart teams always pair gas with brakes.

</card>
<card title="Costly Signals Beat Cheap Talk" icon="sparkles" badge="03" href="./03-COSTLY-SIGNALS-BEAT-CHEAP-TALK.md">

Anyone can type "passionate self-starter" on a resume—nobody can fake a working live demo.

</card>
<card title="Defaults & Second-Order Dominoes" icon="bolt" badge="04" href="./04-DEFAULTS-AND-SECOND-ORDER-DOMINOES.md">

Why defaults quietly steer 90% of choices, and how asking "And then what?" stops backfiring rules.

</card>
</cards>
