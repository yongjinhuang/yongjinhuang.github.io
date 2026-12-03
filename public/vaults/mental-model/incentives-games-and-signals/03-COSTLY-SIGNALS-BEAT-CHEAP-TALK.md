# Anyone Can Say "Passionate" — Nobody Can Fake a Working Demo

Two job emails land in a hiring manager's inbox at 9:02 AM.

- **Email A:** Four gleaming paragraphs calling the sender a *"passionate, detail-oriented self-starter who thrives in fast-paced environments and delivers scalable impact."*
- **Email B:** Two plain sentences and one link: *"Noticed your checkout form drops coupon codes on Safari mobile. Here is a 12-line PR with a failing test that reproduces and fixes it."*

Email A took three seconds and an AI prompt. Email B took two hours of real debugging. One gets archived in half a second; the other gets an interview before lunch.

That gap is the whole rule of **costly signaling versus cheap talk**: if a claim is free to make, everyone makes it — which pushes its signal value to zero. Trust attaches only to proof that costs real skill, real money, or real honesty to produce.

---

## 1. Why AI Drove the Price of Adjectives to $0

Five years ago, a clean cover letter, a structured design doc, or a thoughtful vendor email still told you something. Writing it took an evening of real sweat, so polish loosely tracked competence.

Today an LLM generates a glowing bio, a 6-page PRD, or a heartfelt apology in three seconds. When anyone can print five-star prose for $0.002, polished words turn into **cheap talk** — hot air that costs the sender nothing whether it is true or false.

Economists and biologists noticed the exact same rule long before AI. A peacock's giant tail works as a mating signal only because a weak, sick bird literally cannot afford the calories to grow one. If a sick bird could copy-paste a tail for free, peahens would stop looking at tails overnight.

That is what just happened to words at work and in life. Readers did not become cynical for fun; they simply stopped trusting signals that anyone can fake on a lunch break. To cut through the noise now, you have to **put your money where your mouth is** with proof a bluffer cannot copy.

---

## 2. The Cheap-Talk-to-Signal Translator

Whenever you write — or read — a claim, run it through this translator. Notice how the same pattern shows up in engineering, hiring, business, and personal life.

| Arena | Cheap Talk ($0 to Fake) | Unfakeable Costly Signal (Costs Real Proof) |
| :--- | :--- | :--- |
| **Hiring & Career** | "Passionate builder who thrives in fast-paced environments." | A live link to a working prototype you built, or a PR fixing a real bug in the company's public repo. |
| **Code Reviews** | "Refactored checkout logic to improve reliability and maintainability." | A failing regression test that turns green with your patch, plus before/after p99 latency numbers. |
| **System Design** | "This architecture is scalable, clean, and future-proof." | A 10-minute load smoke test on real hardware, plus a candid section titled "How This Breaks at 10x." |
| **Product & Vendors** | "Enterprise-grade AI with 10x ROI and best-in-class uptime." | Interactive sandbox with no sales call required, public status history, and automatic SLA invoice credits. |
| **Buying & Money** | "Mint condition car, runs like a dream, never had an issue." | Full mechanic receipts, a clean inspection report you can verify, and letting your mechanic test-drive it. |
| **Personal Life** | "I'm really sorry I let you down, I'll try to be better." | Naming the exact ball you dropped without excuses, covering the immediate cost, and changing the habit. |

What makes the right column work every time? Every strong signal burns at least one of **three currencies a bluffer hates to spend**:

<cards cols="3">
<card icon="code" title="1. Verifiable Work">
A clickable demo, a passing test, or a small paid trial. Someone can inspect it in 30 seconds and call your bluff immediately.
</card>
<card icon="shield" title="2. Real Downside">
A refund guarantee, a one-click cancel button, or a deposit. If you are lying, you automatically pay out of pocket.
</card>
<card icon="heart" title="3. Costly Honesty">
Admitting a trade-off, publishing an unvarnished post-mortem, or saying "our tool is bad for X." Fakers never admit flaws.
</card>
</cards>

---

## 3. Signal vs. Cheap-Talk Detector

Test your radar on six real-world snippets from resumes, pull requests, pitches, apologies, pricing pages, and bug trackers. Decide whether each one is **Cheap Talk** or a **Costly Signal**.

```html preview title="Signal vs. Cheap-Talk Detector"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --accent: #0284c7; --green: #059669; --green-bg: #ecfdf5;
    --rose: #e11d48; --rose-bg: #fff1f2; --amber: #d97706;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --accent: #38bdf8; --green: #34d399; --green-bg: #064e3b;
      --rose: #fb7185; --rose-bg: #4c0519; --amber: #fbbf24;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --accent: #38bdf8; --green: #34d399; --green-bg: #064e3b;
    --rose: #fb7185; --rose-bg: #4c0519; --amber: #fbbf24;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .shell { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; max-width: 100%; }
  .top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; font-size: 12px; font-weight: 700; color: var(--muted); }
  .dots { display: flex; gap: 5px; align-items: center; }
  .dot { width: 9px; height: 9px; border-radius: 999px; background: var(--border); transition: background 0.15s; }
  .dot.cur { background: var(--accent); } .dot.ok { background: var(--green); } .dot.no { background: var(--rose); }
  .tag { display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--accent); background: var(--subtle); border: 1px solid var(--border); border-radius: 999px; padding: 3px 9px; margin-bottom: 8px; }
  .snippet { background: var(--subtle); border: 1.5px solid var(--border); border-radius: 11px; padding: 13px; margin-bottom: 11px; font-size: 13.5px; line-height: 1.5; font-weight: 600; overflow-wrap: break-word; }
  .choices { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
  .btn { flex: 1 1 130px; min-width: 0; padding: 9px 11px; border-radius: 9px; border: 1.5px solid var(--border); background: var(--subtle); color: var(--ink); font-size: 12.5px; font-weight: 700; cursor: pointer; transition: opacity 0.15s; }
  .btn:hover:not(:disabled) { opacity: 0.88; }
  .btn:disabled { opacity: 0.55; cursor: default; }
  .btn.cheap { border-color: var(--rose); color: var(--rose); }
  .btn.signal { border-color: var(--green); color: var(--green); }
  .btn.next { width: 100%; margin-top: 9px; border-color: var(--accent); color: var(--accent); background: var(--panel); }
  .fb { border-radius: 10px; padding: 11px 12px; border: 1px solid var(--border); background: var(--subtle); font-size: 12.5px; line-height: 1.5; }
  .fb.ok { border-color: var(--green); background: var(--green-bg); }
  .fb.no { border-color: var(--rose); background: var(--rose-bg); }
  .fb-head { font-weight: 800; margin-bottom: 4px; }
  .hidden { display: none; }
  .sum-score { font-size: 22px; font-weight: 800; margin-bottom: 6px; }
  .sum-note { font-size: 13px; color: var(--muted); line-height: 1.5; margin-bottom: 12px; }
</style>
</head>
<body>
<div class="shell">
  <div class="top">
    <span id="counter">Snippet 1 of 6</span>
    <div class="dots" id="dots"></div>
    <span id="score">Score: 0 / 6</span>
  </div>

  <div id="cardArea">
    <div class="tag" id="tag"></div>
    <div class="snippet" id="snippet"></div>
    <div class="choices">
      <button type="button" class="btn cheap" id="btnCheap">Cheap Talk ($0 to Fake)</button>
      <button type="button" class="btn signal" id="btnSignal">Costly Signal (Real Proof)</button>
    </div>
    <div class="fb" id="fbBox">
      <div class="fb-head" id="fbHead">Your call</div>
      <div id="fbText">Ask one question: could a bluffer write this in 5 seconds with zero downside?</div>
    </div>
    <button type="button" class="btn next hidden" id="nextBtn">Next Snippet</button>
  </div>

  <div id="summary" class="hidden">
    <div class="sum-score" id="sumScore"></div>
    <div class="sum-note" id="sumNote"></div>
    <button type="button" class="btn next" id="replayBtn">Run Detector Again</button>
  </div>
</div>

<script>
(function() {
  var items = [
    {
      tag: "Resume Bullet",
      text: "\"Passionate full-stack engineer who drove impactful, scalable solutions across cross-functional teams using cutting-edge AI.\"",
      ans: "cheap",
      why: "Cheap Talk. Zero numbers, zero verifiable artifact, and an AI can generate this exact line for any applicant in 2 seconds. Replacing it with one shipped URL or measurable before/after result costs real work."
    },
    {
      tag: "PR Description",
      text: "\"Fixes double-charge race (#418). Before: 14 duplicate orders/week. Added row lock plus regression test that fails on main and passes here. Trade-off: +18ms p99 on checkout.\"",
      ans: "signal",
      why: "Costly Signal. It carries a reproducible failing test, a concrete baseline metric, and an honest admission of an 18ms latency cost. Bluffers hide trade-offs; engineers name them."
    },
    {
      tag: "Startup Pitch",
      text: "\"We are the Stripe for B2B compliance, targeting a $40B TAM with proprietary autonomous AI agents and huge viral momentum.\"",
      ans: "cheap",
      why: "Cheap Talk. Giant market sizes and analogies cost nothing to paste into a slide deck. Notice what is missing: paying customers, retention rate, or a live demo you can actually click."
    },
    {
      tag: "Personal Apology",
      text: "\"I missed your airport pickup because I stayed late instead of leaving at 5. I already paid for your cab, and I put a hard 4:30 block on my calendar for Friday so I do not repeat it.\"",
      ans: "signal",
      why: "Costly Signal. No excuses, no vague 'sorry you felt that way.' It spends ego (owning the exact mistake), money (covering the cab), and friction (changing the schedule)."
    },
    {
      tag: "SaaS Pricing Guarantee",
      text: "\"Month-to-month only. Export all your data as CSV and cancel in two clicks. If uptime drops below 99.9%, we auto-credit your invoice without you filing a ticket.\"",
      ans: "signal",
      why: "Costly Signal. A weak product goes broke under easy cancellation and automatic credits. Accepting real financial downside proves the team trusts its own reliability."
    },
    {
      tag: "Bug Report",
      text: "\"Search is completely broken and super slow for users. High priority, please fix ASAP!\"",
      ans: "cheap",
      why: "Cheap Talk. Loud urgency costs the sender zero effort while dumping all detective work on the engineer. A costly signal includes the exact query, timestamp, environment, and a 10-second screen recording."
    }
  ];

  var idx = 0, score = 0, results = [];
  var $ = function(id) { return document.getElementById(id); };

  function renderDots() {
    $("dots").innerHTML = "";
    for (var i = 0; i < items.length; i++) {
      var d = document.createElement("span");
      d.className = "dot" + (results[i] === true ? " ok" : results[i] === false ? " no" : i === idx ? " cur" : "");
      $("dots").appendChild(d);
    }
  }

  function renderCard() {
    var cur = items[idx];
    $("counter").textContent = "Snippet " + (idx + 1) + " of " + items.length;
    $("score").textContent = "Score: " + score + " / " + items.length;
    $("tag").textContent = cur.tag;
    $("snippet").textContent = cur.text;
    $("btnCheap").disabled = false;
    $("btnSignal").disabled = false;
    $("fbBox").className = "fb";
    $("fbHead").textContent = "Your call";
    $("fbText").textContent = "Ask one question: could a bluffer write this in 5 seconds with zero downside?";
    $("nextBtn").className = "btn next hidden";
    renderDots();
  }

  function pick(choice) {
    var cur = items[idx];
    var right = choice === cur.ans;
    if (right) score++;
    results[idx] = right;
    $("btnCheap").disabled = true;
    $("btnSignal").disabled = true;
    $("score").textContent = "Score: " + score + " / " + items.length;
    $("fbBox").className = "fb " + (right ? "ok" : "no");
    $("fbHead").textContent = right ? "Spot on." : "Caught by the packaging.";
    $("fbText").textContent = cur.why;
    $("nextBtn").textContent = idx === items.length - 1 ? "See Final Score" : "Next Snippet";
    $("nextBtn").className = "btn next";
    renderDots();
  }

  function next() {
    if (idx < items.length - 1) { idx++; renderCard(); return; }
    $("cardArea").className = "hidden";
    $("summary").className = "";
    $("sumScore").textContent = score + " / " + items.length + " detected";
    $("sumNote").textContent = score >= 5
      ? "Sharp radar. You look past adjectives and ask what the claim actually costs the sender."
      : "Easy trap to fall into. Next time a pitch or PR sounds smooth, check whether a bluffer could copy-paste it for free.";
  }

  $("btnCheap").addEventListener("click", function() { pick("cheap"); });
  $("btnSignal").addEventListener("click", function() { pick("signal"); });
  $("nextBtn").addEventListener("click", next);
  $("replayBtn").addEventListener("click", function() {
    idx = 0; score = 0; results = [];
    $("summary").className = "hidden";
    $("cardArea").className = "";
    renderCard();
  });

  renderCard();
})();
</script>
</body>
</html>
```

---

## 4. The 5-Minute Signal Upgrade Checklist

Before you hit send on anything important — a PR, a resume, a pitch deck, or a hard text message — spend five minutes swapping cheap talk for proof:

1. **Run the 10-second bluffer test.** Read your opening claim and ask: *"Could someone who has no idea what they are doing write this exact sentence in 10 seconds?"* If yes, kill adjectives like *passionate*, *robust*, or *seamless*, and drop in a clickable link, a 20-second screen recording, or a screenshot of the real output.
2. **Show the before and after.** "Made queries faster" is free to say. "Cut checkout query from 640ms to 42ms on 2M rows" can be checked in ten seconds.
3. **Volunteer the catch first.** State the trade-off, edge case, or limitation in your own words. Nothing builds trust faster than admitting something a salesperson would paper over.
4. **Add a failing test or smoke test.** In software, a test that fails before your change and passes after beats three paragraphs of "manually verified."
5. **Attach a real consequence to a promise.** If you say "we stand behind it" or "I will not miss it again," add the refund rule, calendar lock, or fallback plan that makes you walk the talk.
