# Any Single Target Gets Gamed: Always Pair Gas With Brakes

Before any theory, run the company below for ten seconds. Pick a team, **drag Target Pressure past 80%**, and watch the headline KPI go green while the business quietly catches fire. Then flip the **Counter-Metric Brake** on.

```html preview title="KPI Gaming Sandbox — Gas Pedal vs. Counter-Metric Brake"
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
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .box { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
  .tab { flex: 1 1 90px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--subtle); color: var(--muted); font-size: 12px; font-weight: 700; cursor: pointer; }
  .tab.active { border-color: var(--blue); color: var(--blue); background: transparent; }
  .controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 10px 12px; border-radius: 10px; background: var(--subtle); border: 1px solid var(--border); margin-bottom: 12px; }
  .slider-wrap { flex: 1 1 170px; min-width: 0; }
  .slider-head { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; margin-bottom: 4px; }
  input[type="range"] { width: 100%; accent-color: var(--blue); cursor: pointer; }
  .brake-btn { flex: 0 1 auto; padding: 8px 12px; border-radius: 8px; border: 1.5px solid var(--border); background: var(--panel); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer; }
  .brake-btn.on { border-color: var(--green); color: var(--green); }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-bottom: 10px; }
  .card { padding: 10px; border-radius: 10px; background: var(--subtle); border: 1px solid var(--border); min-width: 0; }
  .lbl { font-size: 11px; color: var(--muted); font-weight: 700; margin-bottom: 4px; }
  .val { font-size: 18px; font-weight: 800; margin-bottom: 6px; }
  .bar-bg { height: 7px; border-radius: 99px; background: var(--border); overflow: hidden; }
  .bar { height: 100%; border-radius: 99px; transition: width 0.15s ease; }
  .log { padding: 10px 12px; border-radius: 10px; background: var(--subtle); border-left: 4px solid var(--blue); font-size: 12.5px; line-height: 1.45; }
  .badge { display: inline-block; font-size: 10.5px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; margin-bottom: 4px; }
</style>
</head>
<body>
<div class="box">
  <div class="tabs" id="tabs">
    <button type="button" class="tab active" data-domain="dev">Dev Velocity</button>
    <button type="button" class="tab" data-domain="saas">SaaS Growth</button>
    <button type="button" class="tab" data-domain="support">Support SLA</button>
  </div>

  <div class="controls">
    <div class="slider-wrap">
      <div class="slider-head">
        <span>Target Pressure (Bonus Tied to KPI)</span>
        <span id="pVal">25%</span>
      </div>
      <input type="range" id="pSlider" min="0" max="100" value="25" />
    </div>
    <button type="button" class="brake-btn" id="brakeBtn">Counter-Metric Brake: OFF</button>
  </div>

  <div class="grid">
    <div class="card">
      <div class="lbl" id="gasLbl">Visible Gas KPI</div>
      <div class="val" id="gasVal" style="color:var(--blue)"></div>
      <div class="bar-bg"><div class="bar" id="gasBar" style="background:var(--blue)"></div></div>
    </div>
    <div class="card">
      <div class="lbl" id="healthLbl">Hidden Health</div>
      <div class="val" id="healthVal"></div>
      <div class="bar-bg"><div class="bar" id="healthBar"></div></div>
    </div>
    <div class="card">
      <div class="lbl" id="realLbl">Real Value</div>
      <div class="val" id="realVal"></div>
      <div class="bar-bg"><div class="bar" id="realBar"></div></div>
    </div>
  </div>

  <div class="log" id="logBox">
    <div class="badge" id="statusBadge"></div>
    <div id="storyTxt"></div>
  </div>
</div>

<script>
(function() {
  var domains = {
    dev: {
      gasLbl: "Gas: Lines of Code",
      healthLbl: "Brake: Bug-Free Deploys",
      realLbl: "Real Shipped Value",
      brakeName: "Rollback Rate Brake",
      fmtGas: function(g) { return (0.8 + g * 0.085).toFixed(1) + "k LOC/wk"; },
      off: [
        "Calm pace: engineers delete dead code and keep pull requests small.",
        "Cutting corners: devs split one fix into 5 noisy PRs and skip cleanup.",
        "Full gaming: copy-pasted boilerplate everywhere, zero deletion, production breaks weekly."
      ],
      on: [
        "Clean baseline: small diffs and steady releases.",
        "Brake holding: teams ship faster by automating tests instead of padding line counts.",
        "High output, low drama: real features land without waking up on-call."
      ]
    },
    saas: {
      gasLbl: "Gas: Weekly Sign-Ups",
      healthLbl: "Brake: 30-Day Retention",
      realLbl: "Real Recurring Revenue",
      brakeName: "30-Day Retention Brake",
      fmtGas: function(g) { return (0.4 + g * 0.096).toFixed(1) + "k / wk"; },
      off: [
        "Honest growth: users sign up because the tool solves an actual headache.",
        "Hype creeps in: free-gift promos pull in tourists who vanish by day three.",
        "Dark patterns everywhere: fake sign-ups, hidden cancel buttons, refunds explode."
      ],
      on: [
        "Healthy funnel: newcomers understand the product on day one.",
        "Brake holding: growth fixes onboarding instead of buying junk traffic.",
        "Compounding growth: sign-ups climb right alongside paying users who stay."
      ]
    },
    support: {
      gasLbl: "Gas: Tickets Closed",
      healthLbl: "Brake: First-Reply Fix",
      realLbl: "Real Customer Trust",
      brakeName: "Reopen & CSAT Brake",
      fmtGas: function(g) { return Math.round(40 + g * 2.1) + " / day"; },
      off: [
        "Real help: agents read the bug report and solve the actual problem.",
        "Brushing users off: copy-paste 'clear your cache' replies close tickets fast.",
        "Ticket ping-pong: agents close unsolved bugs in 90 seconds and tell furious users to re-file."
      ],
      on: [
        "Calm queue: most customers get a real answer on the first reply.",
        "Brake holding: agents improve help docs so repeat tickets drop naturally.",
        "Fast and genuinely useful: gnarly bugs go straight to engineering instead of getting buried."
      ]
    }
  };

  var cur = "dev", brake = false;
  var slider = document.getElementById("pSlider");
  var brakeBtn = document.getElementById("brakeBtn");

  function colorFor(n) {
    if (n >= 70) return "var(--green)";
    if (n >= 45) return "var(--amber)";
    return "var(--rose)";
  }

  function render() {
    var d = domains[cur];
    var p = Number(slider.value);
    document.getElementById("pVal").textContent = p + "%";
    brakeBtn.textContent = d.brakeName + ": " + (brake ? "ON" : "OFF");
    brakeBtn.className = "brake-btn" + (brake ? " on" : "");

    var gasScore = brake ? Math.round(18 + p * 0.62) : Math.round(18 + p * 0.82);
    var health = brake
      ? Math.round(92 - p * 0.08)
      : (p <= 30 ? Math.round(92 - p * 0.2) : Math.max(8, Math.round(86 - Math.pow((p - 30) / 70, 1.45) * 78)));
    var realVal = brake
      ? Math.round(40 + p * 0.52)
      : Math.max(10, Math.round(40 + p * 1.0 - Math.pow(Math.max(0, p - 25), 1.68) * 0.095));

    document.getElementById("gasLbl").textContent = d.gasLbl;
    document.getElementById("gasVal").textContent = d.fmtGas(gasScore);
    document.getElementById("gasBar").style.width = gasScore + "%";

    var hc = colorFor(health);
    document.getElementById("healthLbl").textContent = d.healthLbl;
    document.getElementById("healthVal").textContent = health + "%";
    document.getElementById("healthVal").style.color = hc;
    document.getElementById("healthBar").style.width = health + "%";
    document.getElementById("healthBar").style.background = hc;

    var rc = colorFor(realVal);
    document.getElementById("realLbl").textContent = d.realLbl;
    document.getElementById("realVal").textContent = realVal + " / 100";
    document.getElementById("realVal").style.color = rc;
    document.getElementById("realBar").style.width = realVal + "%";
    document.getElementById("realBar").style.background = rc;

    var tier = p <= 35 ? 0 : (p <= 70 ? 1 : 2);
    var stories = brake ? d.on : d.off;
    var badge = document.getElementById("statusBadge");
    var logBox = document.getElementById("logBox");
    if (brake) {
      badge.textContent = "Gas + Brake Balanced";
      badge.style.color = "var(--green)";
      logBox.style.borderLeftColor = "var(--green)";
    } else if (tier === 0) {
      badge.textContent = "Healthy Baseline";
      badge.style.color = "var(--blue)";
      logBox.style.borderLeftColor = "var(--blue)";
    } else if (tier === 1) {
      badge.textContent = "Gaming Creeping In";
      badge.style.color = "var(--amber)";
      logBox.style.borderLeftColor = "var(--amber)";
    } else {
      badge.textContent = "Dashboard Green — Company On Fire";
      badge.style.color = "var(--rose)";
      logBox.style.borderLeftColor = "var(--rose)";
    }
    document.getElementById("storyTxt").textContent = stories[tier];
  }

  document.getElementById("tabs").addEventListener("click", function(e) {
    var btn = e.target.closest(".tab");
    if (!btn) return;
    cur = btn.getAttribute("data-domain");
    var all = document.querySelectorAll(".tab");
    for (var i = 0; i < all.length; i++) {
      all[i].classList.toggle("active", all[i] === btn);
    }
    render();
  });

  slider.addEventListener("input", render);
  brakeBtn.addEventListener("click", function() { brake = !brake; render(); });
  render();
})();
</script>
</body>
</html>
```

---

## Why the Dashboard Went Green While the Building Burned

You just watched **Goodhart's Law** play out in real time:

> **When a measure becomes a target, it stops being a good measure.**

Here is why it happens every single time. Most things we actually care about—clean software, happy customers, real health—are messy and hard to count. So we pick a neat stand-in number (a proxy): lines of code, closed tickets, raw sign-ups. While nobody is graded on that stand-in, it tracks reality pretty well.

The minute bonuses, promotions, or survival hang on that one number, smart people find the shortest path to move the number—even if it wrecks the real goal. They are not villains; they are reacting to the scoreboard you put on the wall.

- **In software & AI:** Grade developers on lines of code, and nobody ever deletes dead code. Grade an AI model purely on a public leaderboard score, and it memorizes the test answers while tripping over real user prompts. Grade QA on bug count filed, and they split one typo into five separate tickets.
- **In everyday life & money:** Stare only at the bathroom scale, and a crash diet melts your muscle and leaves you miserable two months later. Judge a job offer purely on base salary, and you walk into a burnout trap with zero learning curve. Slash car or home maintenance to hit a monthly savings target, and you pay the piper with a $4,000 repair bill next winter.

---

## The Fix Is Never "Ditch Metrics" — It Is Gas + Brakes

After getting burned once, plenty of teams swing to the opposite extreme and say, *"Metrics just make people game the system—let's fly blind on vibes."* That fails too. A car without a gas pedal never leaves the driveway.

The real cure is mechanical: **never ship a Gas metric without a Brake metric sitting right next to it on the same dashboard.**

- **Gas** pushes speed, volume, or ambition.
- **Brake** protects quality, trust, and long-term survival—making the sleazy shortcut immediately visible and expensive.

### The Gas + Brake Pairing Cheat Sheet

| Domain | Gas Metric (Speed / Volume) | What Breaks If Solo | Brake Counter-Metric (Reality Check) |
| :--- | :--- | :--- | :--- |
| **Engineering** | Deploy frequency / PRs merged | Half-baked releases, pager fatigue, copy-paste bloat | Change failure rate & rollback rate |
| **Engineering** | Unit test coverage % | Useless tests that assert `true === true` just to hit 90% | Escaped production bugs & mutation / critical-path pass rate |
| **Product & Growth** | Weekly sign-ups / free trials | Dark patterns, spam accounts, promo tourists | 30-day active retention & refund / chargeback rate |
| **Support** | Average ticket close time | Brushing users off with canned replies | Ticket reopen rate & customer satisfaction (CSAT) |
| **AI Evals** | Public benchmark pass rate | Overfitting to leaked test questions, brittle prompts | Blind holdout set & live user thumbs-down / retry rate |
| **AI Costs** | Latency & tokens per request | Truncated, shallow answers that hallucinate | End-to-end task completion rate |
| **Personal Habits** | Scale weight or workout streak | Crash dieting, overtraining, nagging injuries | Energy levels, strength numbers & injury-free weeks |
| **Career & Money** | Monthly savings rate or hours logged | Skipping sleep, neglecting skills, penny-wise burnout | Hourly earning power, deep-work output & weekly recovery |

---

## Three Dead Giveaways Someone Is Gaming a Solo KPI

1. **The chart goes up-and-to-the-right while real complaints climb.** Sign-ups hit a record, yet revenue stays flat. Tickets close in record time, yet social media is furious.
2. **People spend more energy arguing over definitions than fixing problems.** Whenever a team starts moving the goalposts on what "counts" as a closed ticket or an active user, the scoreboard has hijacked the job.
3. **Mysterious spikes right before review week.** Hockey-stick numbers on the last Friday of the quarter usually mean people are pulling demand forward or papering over cracks to clear a bar.

---

## The 2-Minute Dashboard Audit

Open one live scorecard you actually look at this week—a team dashboard, a quarterly OKR doc, an AI eval sheet, or your own habit tracker.

1. **Spot the solo Gas pedal.** Circle any number that rewards raw speed, volume, or count on its own.
2. **Play the lazy genius.** Jot down the cheapest way a rushed teammate (or a tired version of you) could push that number into the green while wrecking the real outcome.
3. **Write the Brake right beside it.** Put one counter-metric on the exact same row—reopen rate next to close time, rollback rate next to deploy count, injury-free weeks next to mileage—so nobody can step on the gas without seeing the smoke.
