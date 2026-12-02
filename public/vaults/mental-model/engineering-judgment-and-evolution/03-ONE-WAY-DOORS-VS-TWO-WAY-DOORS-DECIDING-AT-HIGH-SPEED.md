# One-Way vs Two-Way Doors: Spend 90% of Your Caution on 10% of Decisions

> [!TIP]
> **The 5-Second Mental Model (*Jeff Bezos’s Door Rule*)**: Slow teams treat every choice like pouring concrete. Fast teams sort every decision in 5 seconds:
> - **Two-Way Door (Revolving Door)**: If you hate it tomorrow, you can walk right back out in 10 minutes $\to$ **Decide & ship today!**
> - **One-Way Door (Wet Concrete)**: Once customers or rows depend on it, undoing it takes months of migration pain $\to$ **Slow down & get a second pair of eyes!**

---

## 1. What Makes a Software Decision "Wet Concrete"?

Code inside a single repo is easy to edit—especially with AI refactoring tools. **Data on disk and contracts promised to outsiders** are what harden into concrete!

| 🔄 Two-Way Revolving Doors (Ship in 10 Minutes!) | 🧱 One-Way Concrete Doors (Stop & Think Twice!) |
| :--- | :--- |
| Internal folder layout, helper names, React state library | Storing money as `FLOAT` instead of integer `cents` |
| UI layout behind a feature flag | Public API URLs & webhook JSON field names sent to customers |
| Internal microservice implementation language | Multi-tenant `tenant_id` partitioning & auth model |
| Trying a new CSS animation or button copy | Deleting raw historical audit / event rows (`DROP COLUMN`) |

---

## 2. Interactive Door Sorter Game: Test Your Instincts!

Click **🔄 Ship Today (Two-Way)** or **🧱 Review Carefully (One-Way)** on each real engineering card below!

```html preview title="One-Way vs Two-Way Door Sorter — Test Your Engineering Speed Instincts"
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
  .game { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .top { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); font-weight: 700; margin-bottom: 8px; }
  .prompt {
    padding: 14px; border-radius: 11px; background: var(--subtle); border: 1.5px solid var(--border);
    font-size: 14px; font-weight: 800; margin-bottom: 10px;
  }
  .choices { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
  .btn {
    flex: 1; min-width: 170px; padding: 9px 12px; border-radius: 9px; border: 1.5px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12.5px; font-weight: 700; cursor: pointer;
  }
  .btn.two { border-color: var(--green); color: var(--green); }
  .btn.one { border-color: var(--amber); color: var(--amber); }
  .feedback { padding: 10px 12px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; line-height: 1.45; }
</style>
</head>
<body>
<div class="game">
  <div class="top">
    <span id="qCounter">Decision 1 of 4</span>
    <span id="scoreTxt">Score: 0</span>
  </div>

  <div class="prompt" id="qPrompt"></div>

  <div class="choices">
    <button type="button" class="btn two" id="bTwo">🔄 Two-Way Door (Ship Today!)</button>
    <button type="button" class="btn one" id="bOne">🧱 One-Way Door (Slow Down!)</button>
  </div>

  <div class="feedback" id="fbBox">Pick which kind of door this decision is!</div>
</div>

<script>
(function() {
  var idx = 0, score = 0;
  var cards = [
    {
      q: "1. Choosing between Zustand and React Context for a local sidebar filter.",
      ans: "two",
      why: "✅ Two-Way Door! Touches 2 files inside your own repo—if it feels clunky next week, swapping takes 15 minutes. Don't hold a 1-hour meeting for this!"
    },
    {
      q: "2. Publishing /v1/webhooks payload field names to 200 enterprise customers.",
      ans: "one",
      why: "🧱 One-Way Door! Once 200 customers write code parsing <code>order_amt</code>, renaming it breaks their servers—you'll be stuck supporting v1 for years!"
    },
    {
      q: "3. Storing prices as IEEE float (19.99) instead of integer cents (1999) in Postgres.",
      ans: "one",
      why: "🧱 One-Way Door! Floating-point pennies drift (0.1 + 0.2 = 0.30000000000000004), and migrating millions of historical invoice rows later is pure pain!"
    },
    {
      q: "4. Trying a bolder checkout button layout behind a 10% feature flag.",
      ans: "two",
      why: "✅ Two-Way Door! Feature flags turn scary UI launches into instant 1-click revolving doors!"
    }
  ];

  function show() {
    document.getElementById("qCounter").textContent = "Decision " + (idx + 1) + " of " + cards.length;
    document.getElementById("qPrompt").textContent = cards[idx].q;
  }

  function guess(pick) {
    var cur = cards[idx];
    var right = (pick === cur.ans);
    if (right) score++;
    document.getElementById("scoreTxt").textContent = "Score: " + score + " / " + cards.length;
    document.getElementById("fbBox").innerHTML =
      (right ? '<strong style="color:var(--green)">Spot on!</strong> ' : '<strong style="color:var(--rose)">Careful!</strong> ') +
      cur.why + ' <button type="button" id="nextQ" style="margin-left:8px;padding:3px 9px;border-radius:6px;border:1px solid var(--blue);background:transparent;color:var(--blue);font-weight:700;cursor:pointer">' +
      (idx < cards.length - 1 ? 'Next &rarr;' : 'Play Again') + '</button>';

    document.getElementById("nextQ").addEventListener("click", function() {
      if (idx < cards.length - 1) { idx++; } else { idx = 0; score = 0; document.getElementById("scoreTxt").textContent = "Score: 0"; }
      document.getElementById("fbBox").textContent = "Pick which kind of door this decision is!";
      show();
    });
  }

  document.getElementById("bTwo").addEventListener("click", function() { guess("two"); });
  document.getElementById("bOne").addEventListener("click", function() { guess("one"); });
  show();
})();
</script>
</body>
</html>
```

---

## 3. Your Best Trick: Turn One-Way Doors Into Two-Way Doors!

Great architects constantly look for cheap ways to **convert wet concrete back into a revolving door**:
- **Feature Flags**: Ship new code dark (`0%` traffic), test on internal staff, ramp `5% -> 50% -> 100%`, or flip off in 1 second!
- **Soft Deletes (`deleted_at` timestamp)**: Instead of permanent `DELETE FROM`, set `deleted_at = NOW()` for 30 days so accidental clicks can be undone!
- **Expand-and-Contract DB Changes**: Add the new column first while keeping the old column working—only drop the old column weeks later once every service has moved over.

```mermaid
quadrantChart
    title How Fast Should You Decide
    x-axis Hard to Reverse --> Easy to Reverse
    y-axis Small Impact --> Huge Impact
    quadrant-1 Ship Behind a Feature Flag
    quadrant-2 Write a Short Design Doc First
    quadrant-3 Quick Teammate Sanity Check
    quadrant-4 Just Build It in 10 Minutes
    Public API Contract: [0.15, 0.85]
    Money Column Type: [0.18, 0.80]
    New Checkout Flow Flagged: [0.80, 0.78]
    Internal Helper Name: [0.88, 0.16]
    Sidebar State Hook: [0.82, 0.24]
```

> **One-Line Rule of Thumb**: Never use a heavyweight 1-way-door process on a 2-way-door choice—and whenever a choice looks scary, ask: *"Can a feature flag or soft-delete make this reversible?"*
