# The N+1 Trap: Driving to the Supermarket 50 Times for 50 Eggs

> [!WARNING]
> **The 5-Second Mental Model**: An **N+1 query** is driving to the supermarket once to pick up your shopping list (`1` query), then driving home and back **50 separate times** to buy each item one by one (`N` queries) instead of putting all 50 items in one basket!

---

## 1. The #1 Silent Performance Killer in AI-Generated Backend Code

Why do N+1 bugs slip through code review every single day? Because **in local dev with 3 test posts, 4 queries take 4 milliseconds—nobody notices!** Then you launch to production with 100 feed items, and one page load fires **101 network round-trips** to Postgres!

<tabs>
<tab title="Trap: Innocent Loop Hiding 51 Queries">

```ts
// 1st trip: get 50 posts
const posts = await db.posts.findMany({ take: 50 });

// 50 MORE trips: 1 network round-trip per post!
for (const post of posts) {
  post.author = await db.users.findUnique({ where: { id: post.authorId } });
}
```

</tab>
<tab title="Fix: 2 Trips Total (Shopping Basket)">

```ts
const posts = await db.posts.findMany({ take: 50 });
const authorIds = [...new Set(posts.map((p) => p.authorId))];

// ONE trip grabs all needed authors at once: WHERE id IN (...)
const authors = await db.users.findMany({ where: { id: { in: authorIds } } });
const byId = new Map(authors.map((u) => [u.id, u]));
```

</tab>
</tabs>

---

## 2. Live Supermarket Van Race: 20 Trips vs 1 Batch Trip!

Click **▶ Start Race** and watch why network travel time—not SQL speed—kills an N+1 loop!

```html preview title="N+1 Supermarket Van Race — 20 Separate Trips vs 1 Batch WHERE IN"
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
  .box { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; gap: 8px; }
  .btn {
    padding: 7px 14px; border-radius: 99px; border: 1px solid var(--blue);
    background: rgba(14,165,233,0.15); color: var(--blue); font-size: 12.5px; font-weight: 800; cursor: pointer;
  }
  canvas { width: 100%; height: 175px; display: block; border-radius: 11px; background: var(--subtle); border: 1px solid var(--border); }
  .foot { margin-top: 9px; font-size: 12.5px; color: var(--muted); }
</style>
</head>
<body>
<div class="box">
  <div class="top">
    <strong style="font-size:13px">Fetching 12 Authors Across a 5ms Network Hop</strong>
    <button type="button" class="btn" id="raceBtn">▶ Start Van Race</button>
  </div>
  <canvas id="vanCv"></canvas>
  <p class="foot" id="vanNote">Each query only takes 0.3ms inside Postgres—the killer is driving across the network 12 times in a row!</p>
</div>

<script>
(function() {
  var cv = document.getElementById("vanCv");
  var ctx = cv.getContext("2d");
  var running = false;
  var t = 0;

  function resize() {
    var r = cv.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(300, r.width) * dpr;
    cv.height = 175 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function drawFrame() {
    var w = cv.getBoundingClientRect().width || 500;
    var startX = 68, endX = w - 68, span = endX - startX;
    ctx.clearRect(0, 0, w, 175);

    if (running) t += 0.035;
    if (t >= 12) { t = 12; running = false; }

    // Labels
    ctx.fillStyle = "#64748b";
    ctx.font = "bold 11px -apple-system, sans-serif";
    ctx.textAlign = "left";
    var tripNum = Math.min(12, Math.floor(t) + 1);
    ctx.fillText("🐢 N+1 Loop: Trip " + (t >= 12 ? "12/12 (64 ms)" : tripNum + "/12"), 16, 26);
    ctx.fillText("⚡ Batch WHERE IN (...): " + (t >= 1 ? "Done in 1 trip! (6 ms)" : "Trip 1/1"), 16, 108);

    // Roads
    ctx.strokeStyle = "rgba(148,163,184,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(startX, 54); ctx.lineTo(endX, 54);
    ctx.moveTo(startX, 136); ctx.lineTo(endX, 136);
    ctx.stroke();

    // Buildings
    ctx.font = "18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🏠", 36, 60); ctx.fillText("🗄️", w - 36, 60);
    ctx.fillText("🏠", 36, 142); ctx.fillText("🗄️", w - 36, 142);

    // Van 1 (N+1 ping-pong 12 round-trips)
    var frac1 = t % 1;
    var ping1 = frac1 < 0.5 ? (frac1 * 2) : (2 - frac1 * 2);
    if (t >= 12) ping1 = 0;
    var x1 = startX + span * ping1;
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath(); ctx.roundRect(x1 - 18, 38, 36, 22, 6); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 10px monospace";
    ctx.fillText("1 row", x1, 53);

    // Van 2 (Batch: 1 single round-trip!)
    var t2 = Math.min(1, t);
    var ping2 = t2 < 0.5 ? (t2 * 2) : (2 - t2 * 2);
    var x2 = startX + span * ping2;
    ctx.fillStyle = "#10b981";
    ctx.beginPath(); ctx.roundRect(x2 - 24, 120, 48, 22, 6); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText("ALL 12", x2, 135);

    if (running) requestAnimationFrame(drawFrame);
  }

  document.getElementById("raceBtn").addEventListener("click", function() {
    t = 0; running = true; drawFrame();
  });
  drawFrame();
})();
</script>
</body>
</html>
```

---

## 3. Red Flag Detector During Code Review

Whenever you spot **any** of these three shapes, an N+1 bug is almost certainly hiding inside:
- **`await db...` inside a `for` loop or `Promise.all(items.map(...))`**
- **GraphQL field resolvers** querying `user` per item without `DataLoader`
- **ORM lazy-loading templates** (`order.customer.name` inside a Jinja/JSX table loop)

```mermaid
sequenceDiagram
    participant App as API Server
    participant DB as PostgreSQL

    Note over App,DB: Good Pattern — 2 Round-Trips Total regardless of list size!
    App->>DB: 1. SELECT * FROM posts LIMIT 50
    DB-->>App: 50 post rows
    App->>DB: 2. SELECT * FROM users WHERE id IN (1, 4, 9, ...)
    DB-->>App: All matching authors in one basket!
```

> **One-Line Rule of Thumb**: Database query count should stay **constant ($O(1)$)** whether a user has 3 items or 300—never let a `for` loop sit around an `await db` query.
