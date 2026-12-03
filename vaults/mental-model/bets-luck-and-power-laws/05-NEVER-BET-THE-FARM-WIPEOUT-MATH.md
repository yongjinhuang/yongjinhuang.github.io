# Any Game With a 1% Wipeout Eventually Hits Zero

Suppose someone hands you **$1,000** and offers a fair coin-flip game.

- **Heads:** your stack grows **+50%**.
- **Tails:** your stack drops **-40%**.

No fees. Fair 50/50 coin. You must bet your whole stack each round. **Would you play 40 rounds?**

Back-of-the-envelope math makes it look like a no-brainer. Half the time you win $500; half the time you lose $400. That averages **+$50 (+5%) per flip**. Most people jump right in.

Before reading the answer, play the game yourself below. Start 100 players with $1,000 each, hit **Play 40 Rounds**, and watch what happens to the **Group Average** versus the **Median Player**—and your own stack. Then switch to the **2% Wipeout Shortcut** mode.

```html preview title="Crowd Average vs Your Timeline — 100 Players Over 40 Rounds"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --panel: #ffffff; --subtle: #f1f5f9; --ink: #0f172a; --muted: #64748b;
    --border: #cbd5e1; --blue: #0284c7; --green: #059669; --rose: #e11d48; --amber: #d97706;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --panel: #111827; --subtle: #1e293b; --ink: #f1f5f9; --muted: #94a3b8;
      --border: #334155; --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
    }
  }
  :root[data-theme="dark"], .dark {
    --panel: #111827; --subtle: #1e293b; --ink: #f1f5f9; --muted: #94a3b8;
    --border: #334155; --blue: #38bdf8; --green: #34d399; --rose: #fb7185; --amber: #fbbf24;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .lab { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  .modes { display: flex; gap: 6px; flex-wrap: wrap; }
  .tab { padding: 6px 10px; border-radius: 8px; border: 1.5px solid var(--border); background: var(--subtle); color: var(--muted); font-size: 12px; font-weight: 700; cursor: pointer; }
  .tab.active { border-color: var(--blue); color: var(--blue); background: var(--panel); }
  .btns { display: flex; gap: 6px; flex-wrap: wrap; }
  .btn { padding: 6px 11px; border-radius: 8px; border: 1.5px solid var(--border); background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer; }
  .btn.primary { background: var(--blue); border-color: var(--blue); color: #ffffff; }
  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-bottom: 10px; }
  .stat { background: var(--subtle); border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px; min-width: 0; }
  .stat .lbl { font-size: 11px; color: var(--muted); font-weight: 600; margin-bottom: 2px; }
  .stat .val { font-size: 16px; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .c-green { color: var(--green); } .c-rose { color: var(--rose); } .c-blue { color: var(--blue); }
  .chart-wrap { background: var(--subtle); border: 1px solid var(--border); border-radius: 10px; padding: 8px; margin-bottom: 10px; }
  svg { display: block; width: 100%; height: auto; }
  .legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 11.5px; color: var(--muted); margin-bottom: 4px; }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 4px; vertical-align: middle; }
  .note { font-size: 12.5px; line-height: 1.45; color: var(--ink); padding: 9px 11px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); }
</style>
</head>
<body>
<div class="lab">
  <div class="row">
    <div class="modes">
      <button type="button" class="tab active" id="mCoin">Coin Flip (+50% / -40%)</button>
      <button type="button" class="tab" id="mWipe">2% Wipeout Shortcut (+8% / -100%)</button>
    </div>
    <div class="btns">
      <button type="button" class="btn primary" id="bRun">Play 40 Rounds</button>
      <button type="button" class="btn" id="bStep">+1 Round</button>
      <button type="button" class="btn" id="bReset">Reset</button>
    </div>
  </div>
  <div class="stats">
    <div class="stat"><div class="lbl">Group Average (100)</div><div class="val c-green" id="vAvg">$1,000</div></div>
    <div class="stat"><div class="lbl">Median Individual</div><div class="val c-rose" id="vMed">$1,000</div></div>
    <div class="stat"><div class="lbl">Your Stack (#1)</div><div class="val c-blue" id="vYou">$1,000</div></div>
    <div class="stat"><div class="lbl">Round / Down or $0</div><div class="val" id="vRnd">0 / 40</div></div>
  </div>
  <div class="chart-wrap">
    <div class="legend">
      <span><i class="dot" style="background:var(--green)"></i>Group Average (Crowd)</span>
      <span><i class="dot" style="background:var(--rose)"></i>Median Individual (Typical You)</span>
      <span>- - $1,000 Start</span>
    </div>
    <svg id="chart" viewBox="0 0 540 164" role="img" aria-label="Group Average vs Median Individual chart"></svg>
  </div>
  <div class="note" id="noteBox">100 players start with $1,000 each. Hit <strong>Play 40 Rounds</strong> to see what happens to the crowd average versus a single timeline.</div>
</div>
<script>
(function() {
  var N = 100, MAX_R = 40, START = 1000;
  var mode = "coin", round = 0, players = [], avgH = [], medH = [], timer = null;

  function fmt(v) {
    if (v < 0.5) return "$0";
    if (v >= 1000000) return "$" + (v / 1000000).toFixed(1) + "M";
    if (v >= 10000) return "$" + (v / 1000).toFixed(1) + "k";
    return "$" + Math.round(v).toLocaleString("en-US");
  }
  function calcMean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function calcMed(a) { var b = a.slice().sort(function(x, y) { return x - y; }); return (b[49] + b[50]) / 2; }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function reset() {
    stopTimer(); round = 0; players = [];
    for (var i = 0; i < N; i++) players.push(START);
    avgH = [START]; medH = [START];
    render();
  }
  function stepOne() {
    if (round >= MAX_R) { stopTimer(); return; }
    round++;
    for (var i = 0; i < N; i++) {
      if (players[i] === 0) continue;
      players[i] = mode === "coin"
        ? players[i] * (Math.random() < 0.5 ? 1.5 : 0.6)
        : (Math.random() < 0.02 ? 0 : players[i] * 1.08);
    }
    avgH.push(calcMean(players));
    medH.push(calcMed(players));
    render();
    if (round >= MAX_R) stopTimer();
  }
  function drawChart() {
    var svg = document.getElementById("chart");
    var L = 46, R = 12, T = 12, B = 22, pw = 540 - L - R, ph = 164 - T - B;
    var maxV = 2200;
    for (var i = 0; i < avgH.length; i++) {
      if (avgH[i] > maxV) maxV = avgH[i];
      if (medH[i] > maxV) maxV = medH[i];
    }
    maxV *= 1.1;
    function xPos(r) { return L + (r / MAX_R) * pw; }
    function yPos(v) { return T + ph - (v / maxV) * ph; }
    function poly(arr) {
      var pts = [];
      for (var j = 0; j < arr.length; j++) pts.push(xPos(j).toFixed(1) + "," + yPos(arr[j]).toFixed(1));
      return pts.join(" ");
    }
    var y1k = yPos(START);
    var show1kLbl = (y1k > T + 13 && y1k < T + ph - 11);
    var out = "";
    out += '<line x1="' + L + '" y1="' + (T + ph) + '" x2="' + (L + pw) + '" y2="' + (T + ph) + '" stroke="var(--border)" stroke-width="1"/>';
    out += '<line x1="' + L + '" y1="' + y1k.toFixed(1) + '" x2="' + (L + pw) + '" y2="' + y1k.toFixed(1) + '" stroke="var(--muted)" stroke-width="1" stroke-dasharray="4 4"/>';
    out += '<text x="' + (L - 5) + '" y="' + (T + 4) + '" text-anchor="end" font-size="10" fill="var(--muted)">' + fmt(maxV) + '</text>';
    if (show1kLbl) out += '<text x="' + (L - 5) + '" y="' + (y1k + 3).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--muted)">$1k</text>';
    out += '<text x="' + (L - 5) + '" y="' + (T + ph + 3) + '" text-anchor="end" font-size="10" fill="var(--muted)">$0</text>';
    out += '<text x="' + L + '" y="158" font-size="10" fill="var(--muted)">R0</text>';
    out += '<text x="' + (L + pw / 2) + '" y="158" text-anchor="middle" font-size="10" fill="var(--muted)">R20</text>';
    out += '<text x="' + (L + pw) + '" y="158" text-anchor="end" font-size="10" fill="var(--muted)">R40</text>';
    if (avgH.length > 1) {
      out += '<polyline fill="none" stroke="var(--green)" stroke-width="2.5" points="' + poly(avgH) + '"/>';
      out += '<polyline fill="none" stroke="var(--rose)" stroke-width="2.5" points="' + poly(medH) + '"/>';
    }
    var last = avgH.length - 1;
    out += '<circle cx="' + xPos(last).toFixed(1) + '" cy="' + yPos(avgH[last]).toFixed(1) + '" r="4" fill="var(--green)"/>';
    out += '<circle cx="' + xPos(last).toFixed(1) + '" cy="' + yPos(medH[last]).toFixed(1) + '" r="4" fill="var(--rose)"/>';
    svg.innerHTML = out;
  }
  function render() {
    var avg = avgH[avgH.length - 1], med = medH[medH.length - 1], you = players[0];
    var losers = 0, wiped = 0;
    for (var i = 0; i < N; i++) {
      if (players[i] < START) losers++;
      if (players[i] === 0) wiped++;
    }
    document.getElementById("vAvg").textContent = fmt(avg);
    document.getElementById("vMed").textContent = fmt(med);
    document.getElementById("vYou").textContent = fmt(you);
    document.getElementById("vYou").className = "val " + (you < START ? "c-rose" : "c-blue");
    document.getElementById("vRnd").textContent = round + "/40 (" + (mode === "wipeout" ? wiped + " at $0" : losers + " down") + ")";
    var note = document.getElementById("noteBox");
    if (round === 0) {
      note.innerHTML = mode === "coin"
        ? "<strong>Coin Flip (+50% / -40%):</strong> Looks like +5% per flip on paper. Hit <strong>Play 40 Rounds</strong> to test your gut."
        : "<strong>2% Wipeout Shortcut (+8% / -100%):</strong> Looks like +5.8% per sprint on paper. Hit <strong>Play 40 Rounds</strong> to see how many survive.";
    } else if (mode === "coin") {
      note.innerHTML = "<strong>Round " + round + ":</strong> Crowd average is <strong>" + fmt(avg) + "</strong>, pulled up by a tiny handful of lucky streaks—while <strong>" + losers + " of 100</strong> players lost money and the median sits at <strong>" + fmt(med) + "</strong>.";
    } else {
      note.innerHTML = "<strong>Round " + round + ":</strong> Survivors make the crowd average look awesome at <strong>" + fmt(avg) + "</strong>, yet <strong>" + wiped + " of 100</strong> players already hit <strong>$0</strong> (median: <strong>" + fmt(med) + "</strong>).";
    }
    drawChart();
  }
  document.getElementById("mCoin").addEventListener("click", function() {
    mode = "coin";
    this.classList.add("active");
    document.getElementById("mWipe").classList.remove("active");
    reset();
  });
  document.getElementById("mWipe").addEventListener("click", function() {
    mode = "wipeout";
    this.classList.add("active");
    document.getElementById("mCoin").classList.remove("active");
    reset();
  });
  document.getElementById("bRun").addEventListener("click", function() {
    if (round >= MAX_R) reset();
    stopTimer();
    timer = setInterval(stepOne, 32);
  });
  document.getElementById("bStep").addEventListener("click", function() { stopTimer(); stepOne(); });
  document.getElementById("bReset").addEventListener("click", reset);
  reset();
})();
</script>
</body>
</html>
```

---

## 1. The Twist: Crowd Average vs Your Single Timeline

Why did a "+5% per flip" game crush almost everyone in the room?

Because **gains and losses multiply—they do not add.** Flip one Head (`x1.5`) and one Tail (`x0.6`), and you are not up +10%. You are at `1.5 x 0.6 = 0.90`—**down 10%**. Play 40 rounds of an even split (20 Heads, 20 Tails) and your $1,000 quietly shrinks to **$122**.

So why does the **Group Average** soar? A few lucky players flip 28 Heads out of 40 and walk away with small fortunes. Their jackpots drag up the average for the whole room. **You do not get to spend their winnings.**

Now turn a painful loss into a real wipeout (`x0`). Imagine 100 strangers each taking a **9-in-10 shot at +50%, with a 1-in-10 risk of total wipeout (-100%)**—played *once*. Across the room, 90 people win and the crowd average jumps **+35%** on paper. Now make **one** person play that same game 50 times in a row. They are mathematically doomed.

**You are not a crowd of 100 strangers.** You live on one timeline, rolling one round after another. When your personal results over time do not match the crowd's average on a single round (physicists call this **ergodicity**), crowd math becomes a trap. One `x0` erases every win you ever stacked up:

`1.5 x 1.5 x 1.5 x 1.5 x 0 = 0`

Even a "tiny" 1% wipeout risk looks harmless today—until you repeat it. Survive 99% of the time for 100 rounds (`0.99^100`) and your odds of still standing drop to **37%**. Repeat it 300 times and you are **95% certain to blow up**. Time turns "unlikely" into "inevitable."

---

## 2. Same Wipeout Math in Ops, Money, and Reputation

Smart people walk straight into this trap because **cutting corners feels like a superpower right up until the day it ends the game.** Every round you dodge a bullet tricks your brain into believing the risk was fake.

| Arena | The Tempting Shortcut | Why One `x0` Ends the Game |
| :--- | :--- | :--- |
| **Prod Ops & AI Agents** | Giving an AI coding agent raw prod write/delete permissions, deploying wildcard IAM credentials, or skipping cloud spend caps to save 15 minutes | Works 98 times in a row. On round 99, a runaway loop or hallucinated delete wipes live data or burns a quarter's budget overnight |
| **Money & Leverage** | Using 10x margin on a "high-conviction" trade or putting your whole net worth into one hot bet | You can be right nine quarters straight and get margin-called to $0 on a single bad week |
| **Reputation & Integrity** | Massaging launch metrics, hiding a known outage root cause, or burning a teammate to win one review | Trust takes years to compound and one caught lie to drop to zero—people stop letting you in the room |
| **Health & Burnout** | Trading sleep and recovery for nonstop 80-hour sprints to ship faster this quarter | Your body absorbs the debt quietly until an injury or collapse benches you for months |

Every row shares the same deceptive shape: **none of these fail gradually.** They look like pure upside on the scoreboard—higher velocity, fatter returns, faster promotions—right up until the single round that multiplies everything by zero.

---

## 3. Before You Approve a Prod Deploy or Size a Bet

> [!TIP]
> **The 100-Repeat Test**: Before approving any deploy, trade, shortcut, or high-stakes promise, stop and ask one question:
> *"If I ran this exact play 100 times in a row, would a single bad roll knock me out of the game?"*

If the answer is **yes**, do not optimize the upside—**install a hard floor first**:

- **In software & AI ops:** Keep AI coding agents in sandboxes or read-only prod scopes, enforce hard cloud spend caps, and ban wildcard IAM credentials so a 1% hallucination or runaway loop hits a wall instead of customer data or your balance sheet.
- **In money:** Cap every single bet so a worst-case crash is a bruise, never a knockout. Never take on leverage that can force you to sell at the bottom.
- **In career & life:** Treat integrity, core relationships, and baseline health as non-negotiables—never trade a zero-able asset for a one-quarter boost.

**Compounding only has one unbreakable rule: never multiply by zero.** Protect your right to play tomorrow first; chase the big wins second.
