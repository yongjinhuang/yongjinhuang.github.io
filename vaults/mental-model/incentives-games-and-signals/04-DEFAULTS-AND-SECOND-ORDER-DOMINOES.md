# Defaults Rule 90% of Behavior — And Always Ask "And Then What?"

Cross the border between two neighboring European countries with nearly identical cultures and check their organ-donation registries. On one side, fewer than 20% of adults are registered donors. On the other side, more than 90% are. Nobody ran a better ad campaign or gave a more moving speech. One government printed an *opt-in* checkbox; the other printed an *opt-out* default.

That single checkbox exposes the two levers that run every game board: **Default Gravity** (roughly 90% of people never touch the settings page) and **Second-Order Dominoes** (rules do not live in a vacuum — once smart humans adapt to a clever first-order fix, it can boomerang right back into your face).

Most people try to fix broken behavior with louder speeches, longer Wiki pages, and stern reminders. Better operators skip the sermon and quietly move those two levers instead.

---

## Act I: Default Gravity — Stop Lecturing, Flip One Default

Humans are not lazy; we are energy-savers. Under deadlines, fatigue, and inbox noise, almost everyone flows down the **path of least resistance**. If the good habit takes three extra clicks—whether it is enrolling in a retirement plan, enabling two-factor auth, or running a linter—it will **fall by the wayside** by Tuesday afternoon.

The exact same gravity rules codebases, AI workflows, products, and your living room:

| Where People Usually Nag | What Fails by Next Week | The Zero-Click Default That Wins |
| :--- | :--- | :--- |
| **CI & Code Quality** | Posting "Please run lint and tests before pushing!" in Slack | Pre-commit auto-format plus a branch rule that blocks merge until CI is green |
| **AI Coding Assistants** | Telling teammates "Double-check what the AI writes!" | A repo template with strict type checks and smoke tests that fail fast on sloppy output |
| **Product UX & Security** | Begging users to turn on backups or two-factor auth | Auto-save enabled out of the box and safe session timeouts wired in from day one |
| **Money & Personal Habits** | Swearing you will "save whatever is left over" or "scroll less in bed" | Automatic payday transfer to savings and a phone charger plugged in outside the bedroom |

Willpower is a leaky battery. Good defaults are **set and forget**. When you want better behavior from a team, a user, or your future tired self, ask how to make the smart move require zero clicks—and make the risky move require deliberate friction.

---

## The Catch: Moving One Piece Moves the Whole Board

So you just design a clever rule, flip the switch, and walk away? Not so fast.

Systems are not made of wooden blocks that sit still after you push them. They are made of clever humans—and relentless software loops—that immediately adapt to whatever rule you just wrote. That brings us to Act II.

---

## Act II: Second-Order Dominoes — Why "Smart" Fixes Boomerang

In colonial Delhi, officials wanted to clear venomous cobras from the city, so they offered a cash bounty for every dead snake turned in. **Domino 1 felt brilliant:** dead cobras poured in and streets looked safer. **Domino 2 was human nature:** enterprising locals started breeding cobras in backyards for steady income. **Domino 3 was the boomerang:** when officials caught on and canceled the bounty, breeders dumped thousands of now-worthless snakes onto the streets, leaving Delhi with *more* cobras than before.

Economists call this the **Cobra Effect**. In plain English, it is what happens when you stop thinking at Domino 1.

- **First-order thinking** asks: *"Does this fix the pain right in front of me?"* (Easy, fast, and often a trap.)
- **Second-order thinking** asks: *"Once people and machines adapt to this rule, what happens next—and then what?"*

It shows up everywhere. Cut corners on sleep to squeeze out two extra hours of coding tonight, and you **kick the can down the road** straight into six hours of brain-fogged debugging tomorrow. Punish a team for shipping bugs, and people stop surfacing edge cases and **sweep near-misses under the rug** until a tiny crack becomes a weekend outage.

### Interactive Lab: Domino Chain Simulator

Pick any "obviously smart" policy below and tip the dominoes one step at a time to watch how Domino 1 turns into Domino 3.

```html preview title="Domino Chain Simulator — Watch Smart Policies Boomerang"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --panel: #ffffff; --subtle: #f1f5f9; --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --blue: #0284c7; --amber: #d97706; --rose: #e11d48; --green: #059669; --btn-ink: #ffffff;
    --blue-bg: #e0f2fe; --amber-bg: #fef3c7; --rose-bg: #ffe4e6; --green-bg: #d1fae5;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --panel: #111827; --subtle: #1e293b; --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --amber: #fbbf24; --rose: #fb7185; --green: #34d399; --btn-ink: #0b1120;
      --blue-bg: rgba(56, 189, 248, 0.14); --amber-bg: rgba(251, 191, 36, 0.14);
      --rose-bg: rgba(251, 113, 133, 0.14); --green-bg: rgba(52, 211, 153, 0.14);
    }
  }
  :root[data-theme="dark"], .dark {
    --panel: #111827; --subtle: #1e293b; --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --amber: #fbbf24; --rose: #fb7185; --green: #34d399; --btn-ink: #0b1120;
    --blue-bg: rgba(56, 189, 248, 0.14); --amber-bg: rgba(251, 191, 36, 0.14);
    --rose-bg: rgba(251, 113, 133, 0.14); --green-bg: rgba(52, 211, 153, 0.14);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .sim { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-bottom: 8px; }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .tab { flex: 1 1 135px; padding: 8px 10px; border-radius: 9px; border: 1.5px solid var(--border); background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer; text-align: left; line-height: 1.3; }
  .tab.active { border-color: var(--blue); background: var(--blue-bg); color: var(--blue); }
  .chain { display: grid; grid-template-columns: 1fr; gap: 8px; margin-bottom: 12px; }
  @media (min-width: 560px) { .chain { grid-template-columns: repeat(3, 1fr); } }
  .card { width: 100%; font-family: inherit; text-align: left; border-radius: 10px; border: 1.5px solid var(--border); background: var(--subtle); padding: 10px 11px; opacity: 0.5; cursor: pointer; transition: opacity 0.2s, border-color 0.2s; }
  .card.open { opacity: 1; }
  .card.s1.open { border-color: var(--blue); background: var(--blue-bg); }
  .card.s2.open { border-color: var(--amber); background: var(--amber-bg); }
  .card.s3.open { border-color: var(--rose); background: var(--rose-bg); }
  .badge { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
  .s1 .badge { color: var(--blue); } .s2 .badge { color: var(--amber); } .s3 .badge { color: var(--rose); }
  .card-title { font-size: 13px; font-weight: 800; margin-bottom: 4px; color: var(--ink); }
  .card-body { font-size: 12px; line-height: 1.45; color: var(--ink); }
  .locked { font-size: 11.5px; color: var(--muted); font-style: italic; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .btn-main { padding: 8px 14px; border-radius: 8px; border: none; background: var(--blue); color: var(--btn-ink); font-size: 12.5px; font-weight: 700; cursor: pointer; }
  .btn-ghost { padding: 8px 11px; border-radius: 8px; border: 1px solid var(--border); background: transparent; color: var(--muted); font-size: 12px; font-weight: 700; cursor: pointer; }
  .fix { margin-top: 10px; padding: 10px 12px; border-radius: 10px; border: 1.5px solid var(--green); background: var(--green-bg); font-size: 12px; line-height: 1.45; color: var(--ink); display: none; }
  .fix.show { display: block; }
  .fix strong { color: var(--green); }
</style>
</head>
<body>
<div class="sim">
  <div class="label">1. Choose a "Smart" Policy</div>
  <div class="tabs" id="policyTabs"></div>
  <div class="label">2. Tip the Dominoes</div>
  <div class="chain" id="dominoChain"></div>
  <div class="controls">
    <button type="button" class="btn-main" id="nextBtn">Tip Domino 2: People Adapt -&gt;</button>
    <button type="button" class="btn-ghost" id="resetBtn">Reset</button>
  </div>
  <div class="fix" id="fixBox"></div>
</div>
<script>
(function() {
  var policies = [
    {
      name: "Pay Bonuses Per Bug Fixed",
      s1Title: "Queue drops fast",
      s1: "Tickets close at record speed in week one. Management cheers the clean bug dashboard.",
      s2Title: "People farm the metric",
      s2: "Devs notice sloppy code pays twice—once to ship it, and again as a bonus to fix it. Prevention gets ignored.",
      s3Title: "More bugs than ever",
      s3: "People quietly ship untested edge cases on Friday just to collect bug-fix bonuses on Monday. Product quality tanks while bonus costs explode.",
      fix: "Reward low customer incident rates and bake automated tests into the merge gate so bugs never land."
    },
    {
      name: "Auto-Retry Every Failed API Call",
      s1Title: "Blips heal themselves",
      s1: "A stray dropped packet succeeds on retry two. Error graphs look smoother during calm traffic.",
      s2Title: "Every service copies it",
      s2: "Teams paste the same blind 5x instant-retry helper across mobile clients, gateways, and background workers.",
      s3Title: "Self-inflicted DDoS",
      s3: "A tiny 20% database slowdown triggers a wave of instant retries, multiplying traffic 5x and knocking the whole site offline.",
      fix: "Ship one shared client with capped retries, exponential backoff, random jitter, and a circuit breaker."
    },
    {
      name: "Ban Prod Mistakes With Blame",
      s1Title: "Everyone treads lightly",
      s1: "After a tense public postmortem, engineers freeze risky work. Minor deploy hiccups dip for two weeks.",
      s2Title: "Problems go underground",
      s2: "Engineers stop admitting near-misses, hide flaky tests, and bundle changes into rare giant releases to avoid attention.",
      s3Title: "Catastrophic weekend outage",
      s3: "Hidden cracks pile up until a massive release blows up prod—and nobody alerts leadership until customers start calling.",
      fix: "Make tiny staged rollouts and 1-click rollbacks effortless, and fix broken guardrails instead of scapegoats."
    },
    {
      name: "Discount 80% for New Users Only",
      s1Title: "Sign-ups spike overnight",
      s1: "New-account numbers soar for the quarterly slide deck. Acquisition cost looks tiny on paper.",
      s2Title: "Customers adapt fast",
      s2: "Deal hunters spin up burner emails every month while loyal full-price users realize staying put is a penalty.",
      s3Title: "Loyalty churns, margins bleed",
      s3: "Best customers cancel to rejoin on promos, support drowns in fake-account abuse, and real retention falls off a cliff.",
      fix: "Give loyal users automatic tenure perks and transparent annual pricing instead of taxing the people who stay."
    }
  ];

  var activeIdx = 0, revealed = 1;
  var tabsEl = document.getElementById("policyTabs");
  var chainEl = document.getElementById("dominoChain");
  var nextBtn = document.getElementById("nextBtn");
  var resetBtn = document.getElementById("resetBtn");
  var fixBox = document.getElementById("fixBox");

  function render() {
    var p = policies[activeIdx];
    tabsEl.innerHTML = "";
    policies.forEach(function(item, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab" + (i === activeIdx ? " active" : "");
      btn.textContent = item.name;
      btn.addEventListener("click", function() { activeIdx = i; revealed = 1; render(); });
      tabsEl.appendChild(btn);
    });

    var steps = [
      { cls: "s1", tag: "Step 1 · Feels Smart", title: p.s1Title, body: p.s1 },
      { cls: "s2", tag: "Step 2 · People Adapt", title: p.s2Title, body: p.s2 },
      { cls: "s3", tag: "Step 3 · Boomerang", title: p.s3Title, body: p.s3 }
    ];

    chainEl.innerHTML = "";
    steps.forEach(function(st, i) {
      var stepNum = i + 1;
      var isOpen = stepNum <= revealed;
      var card = document.createElement("button");
      card.type = "button";
      card.className = "card " + st.cls + (isOpen ? " open" : "");
      card.innerHTML = '<div class="badge">' + st.tag + '</div>' + (isOpen
        ? '<div class="card-title">' + st.title + '</div><div class="card-body">' + st.body + '</div>'
        : '<div class="locked">Click to tip Domino ' + stepNum + '...</div>');
      card.addEventListener("click", function() { revealed = Math.max(revealed, stepNum); render(); });
      chainEl.appendChild(card);
    });

    nextBtn.textContent = revealed === 1
      ? "Tip Domino 2: People Adapt ->"
      : revealed === 2 ? "Tip Domino 3: The Boomerang ->" : "Try Next Policy ->";

    if (revealed >= 3) {
      fixBox.innerHTML = "<strong>Smarter Game Board:</strong> " + p.fix;
      fixBox.className = "fix show";
    } else {
      fixBox.className = "fix";
    }
  }

  nextBtn.addEventListener("click", function() {
    if (revealed < 3) { revealed++; } else { activeIdx = (activeIdx + 1) % policies.length; revealed = 1; }
    render();
  });
  resetBtn.addEventListener("click", function() { revealed = 1; render(); });
  render();
})();
</script>
</body>
</html>
```

Notice what every boomerang has in common: nobody acted evil. Every developer, server, and customer simply did what made sense once the new rule hit the table. If a fix only works when humans behave like saints, it will **backfire** the week it ships.

---

## The 30-Second Pre-Policy Domino Check

Before you ship a CI rule, wire up a retry helper, launch a promo, or set a new team policy, write two lines at the bottom of your draft:

1. **Zero-click default:** Which switch makes the right behavior happen automatically—a branch gate, a shared client config, an auto-transfer, or a physical boundary—so nobody has to rely on memory or willpower?
2. **Domino 2 & Domino 3:** Picture a rushed, tired, or clever person trying to **game the system** or **paper over** the pain around your new rule. Trace how they will adapt next week—and how that adaptation could hit back next month—before you flip the switch live.
