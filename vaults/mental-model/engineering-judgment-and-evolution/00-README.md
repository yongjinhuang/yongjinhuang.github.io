# Chesterton’s Fence: Never Delete Weird Old Code Until You Know What Monster It Blocks

> [!IMPORTANT]
> **The 5-Second Mental Model**: If you walk through the woods and see a strange fence across a road, **don't tear it down just because *you* can't see why it's there**. First find out *why* someone spent a Saturday building it—only then are you allowed to touch it!

---

## 1. "Ugly" Production Code Is Usually Scar Tissue

AI coding assistants love "cleaning up" strange 5-line `if` checks during refactors because those lines look redundant on the surface:

```ts
// Looks silly... why wait 50ms and normalize NFC Unicode here?!
const cleanName = rawFilename.normalize('NFC');
```

Delete that "silly" line without checking `git log -S`, and Friday afternoon explodes: **macOS Safari uploads filenames in decomposed `NFD` Unicode (`e` + `´`), breaking S3 signature matching for every French and Vietnamese customer!**

That weird `if` statement wasn't written for fun—it is **scar tissue from a 2 AM production fire**.

---

## 2. Interactive Simulator: Tear Down the Fence vs Run `git blame`!

Inspect three real-world "weird lines" below—try **🪓 Delete Immediately ("Clean Code!")** vs **🔍 Check `git log -S` First**!

```html preview title="Chesterton's Fence — What Happens When You Delete 'Weird' Old Guards?"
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
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .btn {
    padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); color: var(--blue); }
  .snippet {
    font-family: ui-monospace, Menlo, monospace; font-size: 12px; padding: 10px 12px;
    border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); margin-bottom: 10px;
  }
  .actions { display: flex; gap: 7px; flex-wrap: wrap; margin-bottom: 10px; }
  .btn.axe { border-color: var(--rose); color: var(--rose); }
  .btn.lens { border-color: var(--green); color: var(--green); }
  .outcome { padding: 11px 13px; border-radius: 10px; background: var(--subtle); border: 1.5px solid var(--border); font-size: 12.5px; line-height: 1.48; }
</style>
</head>
<body>
<div class="card">
  <div class="tabs">
    <button type="button" class="btn active" data-f="0">Fence #1: Weird IME Check</button>
    <button type="button" class="btn" data-f="1">Fence #2: Random 0–4s Delay</button>
    <button type="button" class="btn" data-f="2">Fence #3: Old IE11 Polyfill</button>
  </div>

  <div class="snippet" id="codeBox"></div>

  <div class="actions">
    <button type="button" class="btn axe" id="axeBtn">🪓 Rip It Out Now!</button>
    <button type="button" class="btn lens" id="lensBtn">🔍 Run git log -S First</button>
  </div>

  <div class="outcome" id="outBox">Pick an action above!</div>
</div>

<script>
(function() {
  var cur = 0;
  var fences = [
    {
      code: 'if (e.key === "Enter" && !e.nativeEvent.isComposing) submitChat();',
      axe: '🚨 <strong>Monster Unleashed!</strong> Every Chinese &amp; Japanese user pressing <code>Enter</code> to confirm Pinyin/Kana characters now accidentally fires half-typed chat messages!',
      lens: '✅ <strong>Commit 8a2f19 (2025):</strong> <em>"Fix CJK IME composition Enter bug."</em> Glad we checked—keep this fence AND add a 1-line comment so nobody deletes it!'
    },
    {
      code: 'await sleep(Math.random() * 4000); // before refreshing cache',
      axe: '🚨 <strong>Monster Unleashed!</strong> At midnight when the daily cache expires, 20,000 clients now slam Postgres at the exact same millisecond (Thundering Herd outage)!',
      lens: '✅ <strong>Commit 41c9b0:</strong> <em>"Add jitter to prevent midnight cache stampede."</em> Looks slow in unit tests, saves production every night!'
    },
    {
      code: 'if (window.navigator.userAgent.includes("Trident/7.0")) loadIE11Shim();',
      axe: '🎲 <strong>Lucky Guess (This Time):</strong> Nothing broke, though ripping out code blindly is playing Russian roulette.',
      lens: '✅ <strong>Safe Removal!</strong> <code>git log</code> shows this guarded IE11 in 2019, and analytics confirms <code>0</code> IE11 sessions in the last 18 months. Now you have the right to delete it cleanly!'
    }
  ];

  function select(i) {
    cur = i;
    document.getElementById("codeBox").textContent = fences[i].code;
    var o = document.getElementById("outBox");
    o.style.borderColor = "var(--border)";
    o.innerHTML = "Should we rip this weird line out or check its history first?";
  }

  document.querySelectorAll("[data-f]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-f]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      select(Number(b.getAttribute("data-f")));
    });
  });

  document.getElementById("axeBtn").addEventListener("click", function() {
    var o = document.getElementById("outBox");
    o.style.borderColor = "var(--rose)";
    o.innerHTML = fences[cur].axe;
  });

  document.getElementById("lensBtn").addEventListener("click", function() {
    var o = document.getElementById("outBox");
    o.style.borderColor = "var(--green)";
    o.innerHTML = fences[cur].lens;
  });

  select(0);
})();
</script>
</body>
</html>
```

---

## 3. Explore This Folder

```mermaid
mindmap
  root((Engineering Judgment))
    Chestertons Fence
      Read git blame before deleting
      Write WHY in comments not WHAT
    Galls Law
      Start with a working skateboard
      Big bang rewrites stall out
    Wrong Abstraction
      Three copies beat nine boolean props
      Inline back and split cleanly
    One Way vs Two Way Doors
      Move fast on reversible choices
      Slow down on public schemas
    Binary Search Debugging
      Cut the pipeline in half
      Change one variable at a time
```

<cards cols="2">
<card title="Gall’s Law: Start With a Skateboard" icon="rocket" badge="01" href="./01-GALLS-LAW-EVERY-WORKING-COMPLEX-SYSTEM-GREW-FROM-A-SKETCHBOOK.md">

Why 6-month "V2 from scratch" rewrites almost always fail—and how thin end-to-end slices win.

</card>
<card title="Duplication vs The Wrong Abstraction" icon="code" badge="02" href="./02-WRONG-ABSTRACTION-VS-HEALTHY-DUPLICATION.md">

Watch a clean component turn into a 9-prop Franken-monster when DRY is pushed too early.

</card>
<card title="One-Way vs Two-Way Doors" icon="bolt" badge="03" href="./03-ONE-WAY-DOORS-VS-TWO-WAY-DOORS-DECIDING-AT-HIGH-SPEED.md">

How senior engineers ship 10x faster by saving heavy meetings strictly for wet-concrete decisions.

</card>
<card title="Binary-Search Any Bug in 3 Cuts" icon="beaker" badge="04" href="./04-DEBUGGING-LIKE-A-DETECTIVE-BINARY-SEARCH-NOT-RANDOM-POKING.md">

Play the 8-stage clogged pipe detective game and stop debugging by random guesswork.

</card>
</cards>
