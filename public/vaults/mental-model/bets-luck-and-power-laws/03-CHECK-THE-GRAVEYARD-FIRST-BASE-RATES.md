# Count the Quiet Graveyard Before You Copy Any Winner

In 1943, Allied commanders stared at bombers limping home from raids over Europe.
The wings and tails were chewed up with bullet holes, while the engines and cockpits came back clean.
Their first instinct felt obvious: bolt heavy steel armor onto the wings.
Statistician Abraham Wald stopped them cold: *"You are only inspecting the planes that made it home."*
Planes hit in the wings stayed airborne; planes hit in the engine dropped into the ocean where nobody could count them.
**That missing pile of wrecked planes is the silent graveyard—and ignoring it is how smart people talk themselves into terrible bets.**

---

## Your Feed Only Interviews Survivors

Open Hacker News, LinkedIn, or X on any Tuesday morning, and you will see the exact same blind spot playing out in tech and career advice.

- **In software and AI:** *"We rewrote our backend in Rust and cut latency 10x!"* *"We split our monolith into 40 microservices and doubled deploy speed!"* *"I wired up an AI agent over the weekend and replaced our whole support desk!"*
- **In careers, startups, and money:** *"I quit my job and hit $50k MRR in 60 days!"* *"I dropped out of college and raised a $4M seed round!"* *"I put all my savings into one breakout stock and retired at 34!"*

Nobody takes a victory lap for a failure. The engineering team that spent 14 months rewriting a working codebase, shipped zero customer features, and quietly rolled back to the old monolith does not publish a splashy blog post. The 96 solo founders who burned through a year of savings, hit a wall at $120 a month, and quietly went back to salaried jobs do not go on podcasts.

Dead projects stay silent. Survivors buy megaphones. That skew is **survivorship bias**, and it tricks your brain into thinking a 1-in-50 long shot is a reliable playbook.

### Inside View vs. Outside View

When you copy a viral winner, your brain jumps straight into the **inside view**: *"Sure, most big rewrites drag on forever, and most people who quit cold turkey struggle—but our engineers are sharper, our idea is cleaner, and we will avoid those dumb mistakes."*

Sharp decision-makers start with the **outside view** instead. Before looking at your own special plan, look at the **base rate**: out of 100 teams or people who made this exact move, how many actually walked away with the prize? The base rate is your gravity. You can still beat the odds, but only if you price the real odds first.

---

## X-Ray the Missing Denominator

Pick a famous "winning move" below. First look at what shows up in your feed, then flip the **Reveal Silent Graveyard** switch to expose the missing denominator behind the headline.

```html preview title="Invisible Graveyard X-Ray — Reveal the Missing Denominator"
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
    --dead: #cbd5e1; --dead-ring: #94a3b8;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
      --dead: #334155; --dead-ring: #475569;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
    --dead: #334155; --dead-ring: #475569;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 13px; }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 11px; }
  .tab {
    padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .tab.active { border-color: var(--blue); background: rgba(2,132,199,0.14); color: var(--blue); }
  .headline-box {
    padding: 10px 12px; border-radius: 10px; background: var(--subtle);
    border: 1px solid var(--border); margin-bottom: 10px;
  }
  .tag { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: var(--amber); margin-bottom: 4px; }
  .headline { font-size: 13.5px; font-weight: 700; line-height: 1.4; }
  .controls {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; margin-bottom: 10px;
  }
  .toggle-btn {
    padding: 7px 12px; border-radius: 9px; border: 1.5px solid var(--rose);
    background: rgba(225,29,72,0.1); color: var(--rose); font-size: 12px; font-weight: 800; cursor: pointer;
  }
  .toggle-btn.on { border-color: var(--green); background: rgba(5,150,105,0.14); color: var(--green); }
  .mode-pill { font-size: 11.5px; font-weight: 700; color: var(--muted); }
  .dots-wrap {
    padding: 10px; border-radius: 10px; background: var(--subtle);
    border: 1px solid var(--border); margin-bottom: 10px;
  }
  .dots { display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px; }
  .dot { width: 100%; aspect-ratio: 1; border-radius: 3px; transition: opacity 0.25s ease, transform 0.25s ease; }
  .dot.win { background: var(--green); }
  .dot.dead { background: var(--rose); opacity: 0.55; }
  .dot.hidden { background: var(--dead); opacity: 0.14; }
  .legend { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; font-size: 11px; color: var(--muted); }
  .swatch { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
  .stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-bottom: 10px; }
  .stat { padding: 8px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); text-align: center; }
  .stat-label { font-size: 10.5px; color: var(--muted); font-weight: 600; margin-bottom: 2px; }
  .stat-val { font-size: 16px; font-weight: 800; }
  .stat-val.win { color: var(--green); }
  .stat-val.dead { color: var(--rose); }
  .stat-val.blue { color: var(--blue); }
  .note {
    padding: 10px 12px; border-radius: 10px; background: var(--subtle);
    border-left: 3px solid var(--blue); font-size: 12px; line-height: 1.5;
  }
</style>
</head>
<body>
<div class="card">
  <div class="tabs">
    <button type="button" class="tab active" data-story="0">Big-Bang Microservice Rewrite</button>
    <button type="button" class="tab" data-story="1">Quit Job for Solo SaaS</button>
    <button type="button" class="tab" data-story="2">Drop Out to Raise VC</button>
  </div>

  <div class="headline-box">
    <div class="tag" id="subTag">Viral Headline in Your Feed</div>
    <div class="headline" id="headlineText"></div>
  </div>

  <div class="controls">
    <button type="button" class="toggle-btn" id="toggleBtn" aria-pressed="false">Reveal Silent Graveyard</button>
    <span class="mode-pill" id="modeBadge">Showing: Survivors Only</span>
  </div>

  <div class="dots-wrap">
    <div class="dots" id="dotsGrid" aria-label="100 attempts visualization"></div>
    <div class="legend" id="legendRow"></div>
  </div>

  <div class="stats">
    <div class="stat"><div class="stat-label">Loud Winners</div><div class="stat-val win" id="statWin"></div></div>
    <div class="stat"><div class="stat-label">Silent Graveyard</div><div class="stat-val dead" id="statDead"></div></div>
    <div class="stat"><div class="stat-label">Apparent vs. Real</div><div class="stat-val blue" id="statRate"></div></div>
  </div>

  <div class="note" id="noteBox"></div>
</div>

<script>
(function() {
  var stories = [
    {
      headline: '"We tore down our monolith into 35 microservices and cut deploys from 2 weeks to 10 minutes!"',
      wins: 12,
      feedNote: '<strong>Feed illusion:</strong> Every conference talk you watch shows a glowing before-and-after architecture diagram. It feels like splitting the monolith is a free speed boost.',
      xrayNote: '<strong>Graveyard reality (12 of 100 finish cleanly):</strong> The other 88 teams hit a wall—distributed outages, 3x cloud bills, and a 9-month feature freeze. <strong>Hidden head start:</strong> The speaker already had a dedicated 15-person platform team and automated observability before touching service #1.'
    },
    {
      headline: '"I handed in my notice on Monday and hit $50k MRR in 60 days building solo!"',
      wins: 4,
      feedNote: '<strong>Feed illusion:</strong> Stripe screenshots dominate your timeline. It looks like quitting your day job is the secret spark that forces success.',
      xrayNote: '<strong>Graveyard reality (~4 of 100 replace their salary fast):</strong> Roughly 96 solo quitters burn through savings, stall below $300/month, and quietly rejoin the job market. <strong>Hidden head start:</strong> The viral founder already had 45,000 newsletter readers, three pre-paid pilot clients, and 24 months of cash in the bank.'
    },
    {
      headline: '"I dropped out at 20, pitched on a cold deck, and raised $5M in three weeks!"',
      wins: 2,
      feedNote: '<strong>Feed illusion:</strong> Tech media treats dropping out like a cheat code—because every legendary founder profile repeats the same origin myth.',
      xrayNote: '<strong>Graveyard reality (~2 of 100 raise institutional VC):</strong> The other 98 drop out, get ghosted by 60 funds, run out of runway, and quietly re-enroll or take entry-level roles. <strong>Hidden head start:</strong> The outlier already had warm alumni intros, a working B2B prototype, and family safety nets that cushioned a zero-dollar miss.'
    }
  ];

  var cur = 0;
  var revealed = false;

  function render() {
    var s = stories[cur];
    var dead = 100 - s.wins;
    document.getElementById("headlineText").textContent = s.headline;

    var btn = document.getElementById("toggleBtn");
    btn.setAttribute("aria-pressed", revealed ? "true" : "false");
    btn.className = revealed ? "toggle-btn on" : "toggle-btn";
    btn.textContent = revealed ? "Hide Graveyard (Back to Feed)" : "Reveal Silent Graveyard";

    document.getElementById("modeBadge").textContent = revealed
      ? "X-Ray: All 100 Attempts Shown"
      : "Feed View: Silent Failures Hidden";

    var grid = document.getElementById("dotsGrid");
    var html = "";
    for (var i = 0; i < 100; i++) {
      var cls = i < s.wins ? "dot win" : (revealed ? "dot dead" : "dot hidden");
      html += '<span class="' + cls + '"></span>';
    }
    grid.innerHTML = html;

    document.getElementById("legendRow").innerHTML = revealed
      ? '<span><i class="swatch" style="background:var(--green)"></i>Published winner (' + s.wins + ')</span>' +
        '<span><i class="swatch" style="background:var(--rose);opacity:0.65"></i>Silent failure (' + dead + ')</span>'
      : '<span><i class="swatch" style="background:var(--green)"></i>Visible in your feed (' + s.wins + ')</span>' +
        '<span><i class="swatch" style="background:var(--dead);opacity:0.4"></i>Unseen attempts (invisible)</span>';

    document.getElementById("statWin").textContent = String(s.wins);
    document.getElementById("statDead").textContent = revealed ? String(dead) : "???";
    document.getElementById("statRate").textContent = revealed ? (s.wins + "%") : "100%?";

    var note = document.getElementById("noteBox");
    note.style.borderLeftColor = revealed ? "var(--rose)" : "var(--blue)";
    note.innerHTML = revealed ? s.xrayNote : s.feedNote;
  }

  document.querySelectorAll("[data-story]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-story]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      cur = Number(b.getAttribute("data-story"));
      render();
    });
  });

  document.getElementById("toggleBtn").addEventListener("click", function() {
    revealed = !revealed;
    render();
  });

  render();
})();
</script>
</body>
</html>
```

---

## The 3-Step Base Rate Check

Before you copy *any* bold architecture, AI workflow, investment, or career leap, run this three-minute check:

1. **Find the missing denominator.** Whenever someone brags about a numerator (*"10 teams migrated to X and loved it"*), ask *"Out of how many who tried?"* If clean data does not exist, do a **back-of-the-envelope** sanity check: assume 10 to 50 silent casualties for every loud victory post.
2. **Audit the winner's starting hand.** Almost every viral outlier had a quiet head start—existing distribution, deep cash reserves, senior specialists, or lucky timing—that they gloss over in a 280-character thread. Copying the move without the starting hand is not the same bet.
3. **Anchor on the base rate, then price your real edge.** Start from the boring outside-view win rate (say, 10%). Only adjust upward for concrete proof you can hold in your hand—like a working two-week **smoke test** or paying pre-orders—never for hype or gut confidence.

| Viral Playbook You See | Silent Graveyard You Miss | Smarter Counter-Move |
| :--- | :--- | :--- |
| *"Big-bang rewrite in shiny language X!"* | Frozen roadmaps, doubled bug count, quiet rollback | Carve out one noisy bottleneck first and measure real latency gains |
| *"Our AI agent replaced 10 analysts!"* | Brittle prompts that silently hallucinate on edge cases | Run the AI in shadow mode alongside humans for 2 weeks and score accuracy |
| *"Quit your job to go all-in on a startup!"* | Burned savings and 9 months building something nobody buys | Keep the paycheck until 5 strangers pay real cash for an ugly prototype |
| *"My friend 10x-ed on one hot stock!"* | Dozens of coworkers who lost 60% and never bring it up | Keep 90% in boring index funds; cap speculative bets to money you can write off |

> [!TIP]
> **Next Time a Viral Post Hits Slack or Lunch:** Before touching a keyboard or signing anything, stop and ask two questions out loud:
> 1. *"How many people tried this exact move and quietly went belly up?"*
> 2. *"What unfair starting hand did the winner have that we don't?"*
>
> If nobody in the room can answer both, you are staring at bullet holes on a returning bomber. Shrink the bet into a cheap, reversible smoke test first.
