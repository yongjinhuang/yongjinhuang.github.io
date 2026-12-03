# Gall’s Law: Why Big-Bang Rewrites Almost Always Crash

> [!TIP]
> **The 5-Second Mental Model (*Gall’s Law*)**: Every complex system that actually works **evolved from a tiny, embarrassingly simple system that worked first**. Complex systems designed from scratch on a whiteboard almost never work—and can't be patched to make them work!

---

## 1. Skateboard $\to$ Car Beats "Four Disconnected Wheels"

With AI able to generate 20 files in a minute, the temptation to design a "grand 12-microservice V2 platform" upfront is stronger than ever.

Compare two ways to build a transportation app over 8 weeks:
- ❌ **Big-Bang Architecture**: Week 2: 4 loose tires $\to$ Week 4: engine block on the floor $\to$ Week 6: steering wheel $\to$ **Zero users can ride a single inch until Week 8**—and on Week 8 you discover the parts don't fit together!
- ✅ **Gall's Law Thin Vertical Slices**:
  - **Day 2 (Skateboard)**: Hardcoded HTML form $\to$ 1 SQL table $\to$ real production URL!
  - **Week 2 (Scooter)**: Add auth & real Stripe checkout after 10 real users try it.
  - **Week 4 (Bicycle)**: Extract background queue *only* for the one slow PDF route!

---

## 2. Interactive Project Simulator: Step Through Week 1 $\to$ Week 8!

Click through **Week 2**, **Week 4**, **Week 6**, and **Week 8** below to compare real user feedback and integration risk!

```html preview title="Gall's Law — Skateboard-to-Car Vertical Slices vs Big-Bang Rewrite"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .wrap { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .weeks { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px; }
  .w-btn {
    padding: 8px; border-radius: 8px; border: 1.5px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 800; cursor: pointer;
  }
  .w-btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); color: var(--blue); }
  .tracks { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @media (max-width: 580px) { .tracks { grid-template-columns: 1fr; } }
  .track { padding: 12px; border-radius: 11px; border: 1.5px solid var(--border); background: var(--subtle); }
  .track h4 { font-size: 12.5px; margin-bottom: 6px; }
  .icon-stage { font-size: 28px; margin: 6px 0; display: block; }
  .track p { font-size: 12px; line-height: 1.45; }
</style>
</head>
<body>
<div class="wrap">
  <div class="weeks">
    <button type="button" class="w-btn active" data-w="0">Week 2</button>
    <button type="button" class="w-btn" data-w="1">Week 4</button>
    <button type="button" class="w-btn" data-w="2">Week 6</button>
    <button type="button" class="w-btn" data-w="3">Week 8 (Launch!)</button>
  </div>

  <div class="tracks">
    <div class="track" style="border-color:var(--rose)">
      <h4 style="color:var(--rose)">❌ Team A: Big-Bang Platform</h4>
      <span class="icon-stage" id="icoA"></span>
      <p id="txtA"></p>
    </div>
    <div class="track" style="border-color:var(--green)">
      <h4 style="color:var(--green)">✅ Team B: Gall's Law Slices</h4>
      <span class="icon-stage" id="icoB"></span>
      <p id="txtB"></p>
    </div>
  </div>
</div>

<script>
(function() {
  var steps = [
    {
      aIco: "🛞 🛞", aTxt: "Built Kafka event bus + custom auth SDK in isolation. <strong>0 users can log in; 0 end-to-end tests exist.</strong>",
      bIco: "🛹", bTxt: "<strong>Working Skateboard!</strong> 1 button &rarr; 1 API &rarr; 1 SQL row live in prod. 5 teammates already use it daily!"
    },
    {
      aIco: "🛞 ⚙️", aTxt: "6 microservices half-finished with mocked JSON contracts. Old V1 codebase keeps drifting ahead with urgent bugfixes!",
      bIco: "🛴", bTxt: "<strong>Working Scooter!</strong> Real users revealed they needed CSV upload, not fancy charts—pivoted in 1 afternoon!"
    },
    {
      aIco: "🛞 ⚙️ 🪑", aTxt: "First time wiring the 6 services together—auth tokens mismatch, Docker networking breaks, panic sets in.",
      bIco: "🚲", bTxt: "<strong>Working Bicycle!</strong> Traffic hit 500 users/day; extracted <em>one</em> background worker for the slow export route."
    },
    {
      aIco: "🔥 🛠️", aTxt: "<strong>Deadline Missed!</strong> Still chasing integration bugs while V1 has 2 months of new features V2 lacks.",
      bIco: "🏎️", bTxt: "<strong>Battle-Tested Car!</strong> Every piece was proven under real traffic one week at a time—zero big-bang drama!"
    }
  ];

  function show(i) {
    document.getElementById("icoA").textContent = steps[i].aIco;
    document.getElementById("txtA").innerHTML = steps[i].aTxt;
    document.getElementById("icoB").textContent = steps[i].bIco;
    document.getElementById("txtB").innerHTML = steps[i].bTxt;
  }

  document.querySelectorAll("[data-w]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-w]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      show(Number(b.getAttribute("data-w")));
    });
  });
  show(0);
})();
</script>
</body>
</html>
```

---

## 3. Need to Replace Legacy Code? Use the Strangler Fig, Not Dynamite!

Never freeze features for 6 months to rewrite a legacy app from scratch. Put a [Reverse Proxy](./../git-docker-and-infra-intuition/03-REVERSE-PROXIES-AND-LOAD-BALANCERS-THE-RESTAURANT-HOST.md) in front and migrate **one route at a time** (**Strangler Fig Pattern**):

```mermaid
flowchart LR
  Users["Live Traffic"] --> Router["Edge Router"]
  Router -->|"/checkout (Migrated Week 1!)"| NewApp["New Clean Service"]
  Router -->|"Everything else (Still safe)"| OldApp["Legacy Monolith"]
```

> **One-Line Rule of Thumb**: Get a tiny end-to-end **walking skeleton** working on Day 1—from real button click to real database row—and grow complexity only where real traffic hurts.
