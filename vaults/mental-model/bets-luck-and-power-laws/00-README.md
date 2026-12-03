# Good Decision != Lucky Outcome: Stop Grading Yourself by the Scoreboard

At 4:50 PM on a Friday, two engineers push database changes. Dev A skips the backup, runs a raw `ALTER TABLE` straight on production, and goes home early—nothing breaks, and Slack applauds the speed. Dev B takes a clean snapshot, rolls out behind a 1% canary, and still gets paged at midnight by a 1-in-1,000 driver bug buried inside a third-party library.

If you judge both engineers by Friday's scoreboard, you will promote the gambler and lecture the pro. Poker players call that trap **resulting**: confusing the quality of your bet at the moment you made it (`t0`) with the card that flipped over afterward (`t1`). Chess has no hidden dice, so a lost game means you made a bad move. Real life—deployments, hiring, startups, investing, driving home after drinks—is poker, not chess.

```html preview title="2x2 Casino & Prod Lab — Single-Round Luck vs 50-Round Expected Value"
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
  .top, .actions { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
  .top { justify-content: space-between; }
  .tag { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px; background: var(--subtle); color: var(--blue); border: 1px solid var(--border); }
  .dots { display: flex; gap: 4px; flex-wrap: wrap; }
  .dot { width: 22px; height: 22px; border-radius: 6px; border: 1px solid var(--border); background: var(--subtle); color: var(--muted); font-size: 11px; font-weight: 700; cursor: pointer; }
  .dot.cur { border-color: var(--blue); color: var(--blue); }
  .dot.done { background: var(--blue); color: #fff; border-color: var(--blue); }
  .prompt, .sim { background: var(--subtle); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; }
  .prompt h3 { font-size: 14px; margin-bottom: 4px; }
  .prompt p { font-size: 12.5px; color: var(--muted); line-height: 1.45; }
  .choices, .quads { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
  @media (max-width: 430px) { .choices { grid-template-columns: 1fr; } }
  .pick { text-align: left; padding: 10px 11px; border-radius: 10px; border: 1.5px solid var(--border); background: var(--panel); color: var(--ink); cursor: pointer; display: flex; flex-direction: column; gap: 4px; }
  .pick strong { font-size: 12.5px; } .pick span { font-size: 11.5px; color: var(--muted); line-height: 1.35; }
  .pick.smart:hover, .pick.smart.sel { border-color: var(--green); }
  .pick.reckless:hover, .pick.reckless.sel { border-color: var(--rose); }
  .res { border-radius: 10px; padding: 10px 12px; background: var(--subtle); border: 1.5px solid var(--border); font-size: 12.5px; line-height: 1.45; }
  .q { padding: 7px 9px; border-radius: 8px; background: var(--subtle); border: 1px solid var(--border); font-size: 11.5px; display: flex; justify-content: space-between; gap: 6px; }
  .q b { font-size: 12.5px; } .q.dw b { color: var(--green); } .q.dl b { color: var(--amber); } .q.bb b { color: var(--blue); } .q.sw b { color: var(--rose); }
  .btn { padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border); background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer; }
  .btn.pri { border-color: var(--blue); color: var(--blue); }
  .sim { display: flex; flex-direction: column; gap: 7px; font-size: 12px; }
  .row { display: flex; flex-direction: column; gap: 3px; }
  .row-h { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px; font-weight: 700; font-size: 11.5px; }
  .track { height: 8px; border-radius: 999px; background: var(--panel); border: 1px solid var(--border); overflow: hidden; }
  .fill { height: 100%; border-radius: 999px; transition: width 0.25s ease; }
</style>
</head>
<body>
<div class="card">
  <div class="top">
    <span class="tag" id="domainTag">Tech &amp; Ops · Scenario 1 / 8</span>
    <div class="dots" id="dots"></div>
  </div>
  <div class="prompt"><h3 id="scTitle"></h3><p id="scDesc"></p></div>
  <div class="choices">
    <button type="button" class="pick smart" id="smartBtn"><strong id="smartHead"></strong><span id="smartSub"></span></button>
    <button type="button" class="pick reckless" id="reckBtn"><strong id="reckHead"></strong><span id="reckSub"></span></button>
  </div>
  <div class="res" id="resBox">Make your call above—see how often a reckless shortcut still looks like a win on a single roll, and how a smart call can still eat a bad beat.</div>
  <div class="quads">
    <div class="q dw"><span>Deserved Win</span><b id="qDW">0</b></div>
    <div class="q dl"><span>Dumb Luck</span><b id="qDL">0</b></div>
    <div class="q bb"><span>Bad Beat</span><b id="qBB">0</b></div>
    <div class="q sw"><span>Self-Inflicted</span><b id="qSW">0</b></div>
  </div>
  <div class="actions">
    <button type="button" class="btn pri" id="sim50Btn">Run 50-Round EV Check</button>
    <button type="button" class="btn" id="nextBtn">Next Scenario</button>
    <button type="button" class="btn" id="resetBtn">Reset</button>
  </div>
  <div class="sim" id="simBox">
    <strong>Single-Round Scoreboard vs 50-Round True Expected Value</strong>
    <span style="color:var(--muted)">Pick at least one scenario, then hit <b>Run 50-Round EV Check</b> to replay your exact choices 50 times and wash out the dice noise.</span>
  </div>
</div>
<script>
(function() {
  var scs = [
    { d: "Tech · DB Ops", t: "1. Friday Schema Migration", p: "Product wants a new billing column before 5 PM. Taking a snapshot adds 20 minutes.",
      s: { h: "Smart: Snapshot + Dry Run", u: "92% clean (+12), 8% fluke lock (-14)", pWin: 0.92, win: 12, lose: -14 },
      r: { h: "Reckless: Skip DB Backup", u: "86% fast finish (+15), 14% data wipe (-95)", pWin: 0.86, win: 15, lose: -95 } },
    { d: "Career · Offer", t: "2. Asymmetric Job Offer", p: "A sharp, funded team offers strong equity + mentorship; your current role is cozy but flat.",
      s: { h: "Smart: Take the Upside Seat", u: "60% breakout (+38), 40% modest (+2)", pWin: 0.60, win: 38, lose: 2 },
      r: { h: "Reckless: Coast for 3% Raise", u: "80% quiet (+4), 20% surprise layoff (-42)", pWin: 0.80, win: 4, lose: -42 } },
    { d: "Tech · Release", t: "3. Checkout Flow Rewrite", p: "The new payments service passed unit tests. How do you ship it to live customers?",
      s: { h: "Smart: Ship Behind Feature Flag", u: "90% smooth (+16), 10% small bug (-6)", pWin: 0.90, win: 16, lose: -6 },
      r: { h: "Reckless: 100% Big-Bang Push", u: "78% looks heroic (+18), 22% outage (-80)", pWin: 0.78, win: 18, lose: -80 } },
    { d: "Money · Markets", t: "4. Coworker's Hot Stock Tip", p: "Someone in the kitchen swears a tiny AI stock will double by Tuesday on a rumored deal.",
      s: { h: "Smart: Stick to Broad Index", u: "76% steady (+14), 24% mild dip (-5)", pWin: 0.76, win: 14, lose: -5 },
      r: { h: "Reckless: Chase the Hot Tip", u: "26% quick pop (+42), 74% bag-hold (-30)", pWin: 0.26, win: 42, lose: -30 } },
    { d: "AI Eng · Evals", t: "5. Support Bot Prompt Update", p: "Your tweaked system prompt nailed three hand-picked demos in staging.",
      s: { h: "Smart: Run 50-Case Eval First", u: "88% lift (+18), 12% edge miss (-8)", pWin: 0.88, win: 18, lose: -8 },
      r: { h: "Reckless: Ship on Vibes Alone", u: "72% fine (+14), 28% refund hallucination (-60)", pWin: 0.72, win: 14, lose: -60 } },
    { d: "Life · Safety", t: "6. Late-Night Ride Home", p: "Three drinks in at midnight, 12 minutes from home. Rideshare surge is $28.",
      s: { h: "Smart: Pay $28 for the Cab", u: "97% home safe (+10), 3% slow driver (-4)", pWin: 0.97, win: 10, lose: -4 },
      r: { h: "Reckless: Drive Yourself Home", u: "92% dodge bullet (+12), 8% crash/DUI (-240)", pWin: 0.92, win: 12, lose: -240 } },
    { d: "Tech · Infra", t: "7. On-Call Canary Rollout", p: "A routine dependency bump is ready. You want to close your laptop in ten minutes.",
      s: { h: "Smart: 1 Canary Pod + Alerts", u: "91% green (+15), 9% rare crash (-9)", pWin: 0.91, win: 15, lose: -9 },
      r: { h: "Reckless: Blast All 40 Pods", u: "82% quick win (+16), 18% 2 AM fire (-75)", pWin: 0.82, win: 16, lose: -75 } },
    { d: "Life · Startup", t: "8. Side-Project Launch", p: "You have a rough prototype. Should you ask five strangers to pay or polish for months?",
      s: { h: "Smart: Smoke-Test With 5 Buyers", u: "66% real demand (+26), 34% fast no (-4)", pWin: 0.66, win: 26, lose: -4 },
      r: { h: "Reckless: Build 9 Months Blind", u: "18% lucky hit (+48), 82% crickets (-28)", pWin: 0.18, win: 48, lose: -28 } }
  ];
  var cur = 0, picks = [], counts = { dw: 0, dl: 0, bb: 0, sw: 0 };
  var el = function(id) { return document.getElementById(id); };

  function renderDots() {
    var html = "";
    for (var i = 0; i < scs.length; i++) {
      var cls = "dot" + (i === cur ? " cur" : "") + (picks[i] ? " done" : "");
      html += '<button type="button" class="' + cls + '" data-i="' + i + '">' + (i + 1) + "</button>";
    }
    el("dots").innerHTML = html;
    el("dots").querySelectorAll(".dot").forEach(function(b) {
      b.addEventListener("click", function() { cur = Number(b.getAttribute("data-i")); renderScene(); });
    });
  }

  function renderScene() {
    var s = scs[cur], prev = picks[cur];
    el("domainTag").textContent = s.d + " · Scenario " + (cur + 1) + " / " + scs.length;
    el("scTitle").textContent = s.t;
    el("scDesc").textContent = s.p;
    el("smartHead").textContent = s.s.h;
    el("smartSub").textContent = s.s.u;
    el("reckHead").textContent = s.r.h;
    el("reckSub").textContent = s.r.u;
    el("smartBtn").classList.toggle("sel", !!(prev && prev.kind === "s"));
    el("reckBtn").classList.toggle("sel", !!(prev && prev.kind === "r"));
    el("qDW").textContent = counts.dw; el("qDL").textContent = counts.dl;
    el("qBB").textContent = counts.bb; el("qSW").textContent = counts.sw;
    renderDots();
  }

  function roll(opt) { return Math.random() < opt.pWin ? { ok: true, val: opt.win } : { ok: false, val: opt.lose }; }

  function choose(kind) {
    var s = scs[cur], opt = s[kind], r = roll(opt);
    var prev = picks[cur];
    if (prev) counts[prev.quad]--;
    var quad = kind === "s" ? (r.ok ? "dw" : "bb") : (r.ok ? "dl" : "sw");
    counts[quad]++;
    picks[cur] = { kind: kind, val: r.val, quad: quad };
    var labels = {
      dw: ["Deserved Win", "var(--green)", "Solid process at t0, fair dice at t1."],
      bb: ["Bad Beat", "var(--blue)", "Smart process still got clipped by bad luck. Do NOT throw away the process."],
      dl: ["Dumb Luck", "var(--amber)", "You dodged a bullet—the most dangerous outcome, because it teaches a bad habit."],
      sw: ["Self-Inflicted Wound", "var(--rose)", "Bad odds caught up right away."]
    };
    var info = labels[quad];
    var box = el("resBox");
    box.style.borderColor = info[1];
    box.innerHTML = "<strong>" + info[0] + " (" + (r.val >= 0 ? "+" : "") + r.val + " pts):</strong> " + info[2];
    renderScene();
  }

  function run50() {
    var chosen = [];
    for (var i = 0; i < scs.length; i++) { if (picks[i]) chosen.push({ idx: i, pick: picks[i] }); }
    if (!chosen.length) { el("resBox").innerHTML = "<strong>Pick at least 1 scenario first</strong> so we have a strategy to replay 50 times."; return; }
    var oneRound = 0, your50 = 0, smart50 = 0, reck50 = 0;
    for (var j = 0; j < chosen.length; j++) {
      var sc = scs[chosen[j].idx], k = chosen[j].pick.kind;
      oneRound += chosen[j].pick.val;
      for (var t = 0; t < 50; t++) {
        your50 += roll(sc[k]).val;
        smart50 += roll(sc.s).val;
        reck50 += roll(sc.r).val;
      }
    }
    var avgYour = Math.round(your50 / 50), avgSmart = Math.round(smart50 / 50), avgReck = Math.round(reck50 / 50);
    var maxAbs = Math.max(Math.abs(your50), Math.abs(smart50), Math.abs(reck50), 100);
    function bar(label, total, avg, color) {
      var w = Math.max(8, Math.round((Math.abs(total) / maxAbs) * 100));
      var sign = total >= 0 ? "+" : "";
      return '<div class="row"><div class="row-h"><span>' + label + '</span><span style="color:' + color + '">' + sign + total + ' total (' + (avg >= 0 ? "+" : "") + avg + '/round)</span></div><div class="track"><div class="fill" style="width:' + w + '%;background:' + color + '"></div></div></div>';
    }
    el("simBox").innerHTML =
      "<strong>Across " + chosen.length + " played scenario(s): Single Roll = " + (oneRound >= 0 ? "+" : "") + oneRound + " pts</strong>" +
      bar("Your Picks (x50 rounds)", your50, avgYour, your50 >= 0 ? "var(--blue)" : "var(--rose)") +
      bar("Always Smart Process (x50)", smart50, avgSmart, "var(--green)") +
      bar("Always Reckless Shortcuts (x50)", reck50, avgReck, "var(--amber)");
  }

  el("smartBtn").addEventListener("click", function() { choose("s"); });
  el("reckBtn").addEventListener("click", function() { choose("r"); });
  el("nextBtn").addEventListener("click", function() { cur = (cur + 1) % scs.length; renderScene(); });
  el("sim50Btn").addEventListener("click", run50);
  el("resetBtn").addEventListener("click", function() {
    cur = 0; picks = []; counts = { dw: 0, dl: 0, bb: 0, sw: 0 };
    el("resBox").style.borderColor = "var(--border)";
    el("resBox").textContent = "Reset complete. Play a few rounds, then compare single-round luck against 50 rounds of Expected Value.";
    el("simBox").innerHTML = '<strong>Single-Round Scoreboard vs 50-Round True Expected Value</strong><span style="color:var(--muted)">Pick at least one scenario, then hit <b>Run 50-Round EV Check</b>.</span>';
    renderScene();
  });
  renderScene();
})();
</script>
</body>
</html>
```

---

## The 2x2 Reality Table

Every outcome in code, business, or life sits in one of four boxes. Most teams only look at the **Result** column and ignore the **Process** row—which guarantees they learn the wrong lesson.

| Decision Quality (`t0`) | Good Outcome (`t1`) | Bad Outcome (`t1`) |
| :--- | :--- | :--- |
| **Smart Bet (+EV)** | **Deserved Win** — Clean canary rollout succeeds; index investing compounds quietly. Repeat the process. | **Bad Beat** — Canary still hits a rare third-party bug; a well-vetted hire gets poached. Fix any blind spot, do **not** scrap the habit. |
| **Reckless Bet (-EV)** | **Dumb Luck** — Skipped DB backup and "got away with it"; drove home buzzed and made it safely. **The deadliest box**: it rewards poison. | **Self-Inflicted Wound** — Unflagged Friday push melts checkout; hot stock tip drops 70%. The math simply cashed its check early. |

That is why **Dumb Luck** is far more dangerous than a **Self-Inflicted Wound**. When a shortcut blows up immediately, everyone learns. When a shortcut gets lucky five times in a row, your team starts calling recklessness "moving fast"—right up until round six wipes out the quarter.

---

## In Your Next Retro or Deal Review

- **When a project succeeds or blows up in a review**, *before* handing out praise or blame, **hide the final outcome for 60 seconds and audit `t0`**: ask *"Given only what we knew before we pulled the trigger, would we take that exact same bet 50 times in a row?"*
- **When you make any high-stakes call** (a schema migration, a career switch, a major investment), **write three lines in a plain decision log *before* the dice roll**: (1) what you expect to happen, (2) what could go wrong, and (3) why the odds favor you. Reading your own `t0` note six months later stops hindsight from rewriting history.

---

## Explore Bets, Luck & Power Laws

<cards cols="2">
<card title="School Exams vs Jackpot Games" icon="chart" badge="01" href="./01-NORMAL-GAMES-VS-POWER-LAW-GAMES.md">

Why averages make sense for height and commute times, yet completely mislead you in startups, content, and codebases.

</card>
<card title="The Barbell Rule: Iron Floor, Uncapped Upside" icon="shield" badge="02" href="./02-BARBELL-STRATEGY-IRON-FLOOR-UNCAPPED-UPSIDE.md">

Skip the fragile "medium risk" middle—put 90% in rock-solid safety and 10% in wild, small-cost experiments.

</card>
<card title="Count the Quiet Graveyard First" icon="warning" badge="03" href="./03-CHECK-THE-GRAVEYARD-FIRST-BASE-RATES.md">

Before you copy a famous winner's playbook, check how many people ran the exact same play and quietly went broke.

</card>
<card title="Past Effort Is Gone: The Hired-This-Morning Test" icon="clock" badge="04" href="./04-SUNK-COST-ZERO-TEST.md">

Stop throwing good money—and another six sprints—after bad just to defend last year's decision.

</card>
<card title="Any Game With a 1% Wipeout Hits Zero" icon="bolt" badge="05" href="./05-NEVER-BET-THE-FARM-WIPEOUT-MATH.md">

Why a great average return means nothing if a single bad roll knocks you out of the game forever.

</card>
</cards>
