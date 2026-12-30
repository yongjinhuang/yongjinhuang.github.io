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

```html preview title="How Fast Should You Decide"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>How Fast Should You Decide</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Quadrant · Mental Model</p>
    <h1>How Fast Should You Decide</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-one-way-doors-vs-two-way-doors-de-0-title 03-one-way-doors-vs-two-way-doors-de-0-desc">
        <title id="03-one-way-doors-vs-two-way-doors-de-0-title">How Fast Should You Decide</title>
        <desc id="03-one-way-doors-vs-two-way-doors-de-0-desc">Quadrant diagram for How Fast Should You Decide illustrating relationships across Public API Contract, Money Column Type, New Checkout Flow Flagged, Internal Helper Name and 1 related components. Key terms: Sanity Check.</desc>
        <defs>
          <pattern id="03-one-way-doors-vs-two-way-doors-de-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-one-way-doors-vs-two-way-doors-de-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-one-way-doors-vs-two-way-doors-de-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-one-way-doors-vs-two-way-doors-de-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-one-way-doors-vs-two-way-doors-de-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-one-way-doors-vs-two-way-doors-de-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="160" y="76" width="640" height="408" rx="6" fill="rgba(45,49,66,0.015)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <line class="dd-line-muted" x1="160" y1="280" x2="800" y2="280" stroke="#2d3142" stroke-width="1" marker-end="url(#03-one-way-doors-vs-two-way-doors-de-0-arrow)"/>
        <line class="dd-line-muted" x1="480" y1="484" x2="480" y2="76" stroke="#2d3142" stroke-width="1" marker-end="url(#03-one-way-doors-vs-two-way-doors-de-0-arrow)"/>
        <text class="dd-txt-ink" x="480" y="62" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.18em">IMPACT</text>
        <text class="dd-txt-ink" x="480" y="506" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.18em">BASE</text>
        <text class="dd-txt-ink" x="146" y="284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.18em">LEFT</text>
        <text class="dd-txt-ink" x="814" y="284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.18em">REVERSE</text>
        <text class="dd-txt-soft" x="786" y="96" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.14em">SHIP BEHIND A FEATURE…</text>
        <text class="dd-txt-soft" x="174" y="96" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.14em">WRITE A SHORT DESIGN…</text>
        <text class="dd-txt-soft" x="174" y="472" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.14em">QUICK TEAMMATE SANITY…</text>
        <text class="dd-txt-soft" x="786" y="472" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.14em">JUST BUILD IT IN 10 M…</text>
        <circle class="dd-filled-dia" cx="276" cy="157" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="282" y="150" width="128" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="286" y="161" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Public API Contract</text>
        <circle class="dd-filled-dia" cx="293" cy="174" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="235" y="181" width="116" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="293" y="192" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Money Column Type</text>
        <circle class="dd-txt-accent" cx="655" cy="181" r="6" fill="#bf4520"/>
        <rect class="dd-mask" x="483" y="174" width="168" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="645" y="185" fill="#bf4520" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">New Checkout Flow Flagged</text>
        <circle class="dd-filled-dia" cx="702" cy="400" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="562" y="393" width="136" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="692" y="404" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Internal Helper Name</text>
        <circle class="dd-filled-dia" cx="667" cy="372" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="673" y="365" width="124" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="677" y="376" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Sidebar State Hook</text>
        <line class="dd-rule" x1="40" y1="540" x2="920" y2="540" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="556" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-txt-accent" cx="46" cy="574" r="5" fill="#bf4520"/>
        <text class="dd-txt-muted" x="58" y="578" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline priority</text>
        <circle class="dd-filled-dia" cx="186" cy="574" r="4.5" fill="#2d3142"/>
        <text class="dd-txt-muted" x="198" y="578" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Evaluated option</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

> **One-Line Rule of Thumb**: Never use a heavyweight 1-way-door process on a 2-way-door choice—and whenever a choice looks scary, ask: *"Can a feature flag or soft-delete make this reversible?"*
