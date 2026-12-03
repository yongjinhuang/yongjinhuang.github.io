# Two Fans, One Concert Seat: Transactions & Row Locks

> [!IMPORTANT]
> **The 5-Second Mental Model**: Reading a row in JavaScript (`const seat = await getSeat('14A')`) and updating it two lines later (`if (!seat.taken) bookSeat('14A')`) **is NOT atomic**—unless the database itself guards that seat, two fans clicking at the same millisecond will **both win the exact same chair**!

---

## 1. Why `if (!seat.taken)` Fails Under Real Traffic

AI assistants write this buggy pattern constantly:
1. Fan A asks Postgres: *"Is Seat 14A free?"* $\to$ **`true`!**
2. `2 ms` later (before Fan A finishes paying), Fan B asks: *"Is Seat 14A free?"* $\to$ **Still `true`!**
3. Both Fan A and Fan B run `UPDATE seats SET owner = ...`—and Fan B silently overwrites Fan A's ticket (**Lost Update**)!

You have **two rock-solid database ways** to guard that chair:

| Strategy | Everyday Analogy | Best When... |
| :--- | :--- | :--- |
| **1. Row Lock (`SELECT ... FOR UPDATE`)** | **Bathroom Door Lock** — Fan B waits in line outside the door until Fan A finishes | High contention (flash sales, wallet transfers) inside a quick DB transaction |
| **2. Optimistic Check (`WHERE taken = false` or `version = 1`)** | **Supermarket Coupon** — No waiting line, but the second person scanning the same coupon gets rejected right away (`0 rows updated`) | Low-to-medium contention, or across user edit forms where you never hold a DB lock open |

---

## 2. Interactive Concert Seat `14A` Duel: Click Simultaneous Buy!

Test what happens when **Alice** and **Bob** click `Seat 14A` at `12:00:00.001` under all three approaches!

```html preview title="Seat 14A Concurrency Duel — No Lock vs FOR UPDATE vs Atomic WHERE Check"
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
  .arena { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .modes { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); color: var(--blue); }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 11px; }
  @media (max-width: 580px) { .cards { grid-template-columns: 1fr; } }
  .fan { padding: 11px; border-radius: 10px; border: 1.5px solid var(--border); background: var(--subtle); text-align: center; }
  .fan h4 { font-size: 12px; margin-bottom: 5px; }
  .fan p { font-size: 12px; font-weight: 700; }
  .sql { font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; padding: 10px 12px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); line-height: 1.5; }
</style>
</head>
<body>
<div class="arena">
  <div class="modes">
    <button type="button" class="btn active" data-m="naive">1. Naive JS if-check (Bug!)</button>
    <button type="button" class="btn" data-m="pess">2. SELECT ... FOR UPDATE</button>
    <button type="button" class="btn" data-m="opt">3. Atomic WHERE taken = false</button>
  </div>

  <div class="cards">
    <div class="fan" id="cAlice"><h4>🎤 Alice (12:00:00.001)</h4><p id="pAlice"></p></div>
    <div class="fan" id="cSeat"><h4>💺 Seat 14A in DB</h4><p id="pSeat"></p></div>
    <div class="fan" id="cBob"><h4>🎸 Bob (12:00:00.002)</h4><p id="pBob"></p></div>
  </div>

  <div class="sql" id="sqlNote"></div>
</div>

<script>
(function() {
  var modes = {
    naive: {
      aCol: "var(--rose)", sCol: "var(--rose)", bCol: "var(--rose)",
      aTxt: "Charged $150 — thinks she won!",
      sTxt: "🚨 DOUBLE-SOLD! (owner = Bob overwrote Alice!)",
      bTxt: "Charged $150 — also thinks he won!",
      sql: '❌ <strong>Why it broke:</strong> Both read <code>taken = false</code> in JS before either <code>UPDATE</code> ran. An <code>if</code> check in Node/Python cannot stop a second request!'
    },
    pess: {
      aCol: "var(--green)", sCol: "var(--green)", bCol: "var(--amber)",
      aTxt: "✅ Locks row, pays & wins Seat 14A!",
      sTxt: "🔒 Cleanly owned by Alice (1 ticket sold)",
      bTxt: "⏳ Waits 4ms at lock -> sees taken = true -> Sold Out",
      sql: '✅ <strong>Pessimistic Lock:</strong> <code>SELECT * FROM seats WHERE id = \'14A\' FOR UPDATE;</code> makes Bob wait politely until Alice\'s <code>COMMIT</code> finishes.'
    },
    opt: {
      aCol: "var(--green)", sCol: "var(--green)", bCol: "var(--blue)",
      aTxt: "✅ 1 row updated -> Wins Seat 14A!",
      sTxt: "⚡ Cleanly owned by Alice (Zero lock wait!)",
      bTxt: "🛡️ 0 rows updated -> Instant 'Just Sold Out!'",
      sql: '✅ <strong>Single Atomic SQL:</strong> <code>UPDATE seats SET owner = $1, taken = true WHERE id = \'14A\' AND taken = false;</code> — Postgres guarantees only ONE statement gets <code>rowCount === 1</code>!'
    }
  };

  function pick(k) {
    var m = modes[k];
    document.getElementById("cAlice").style.borderColor = m.aCol;
    document.getElementById("cSeat").style.borderColor = m.sCol;
    document.getElementById("cBob").style.borderColor = m.bCol;
    document.getElementById("pAlice").textContent = m.aTxt;
    document.getElementById("pSeat").textContent = m.sTxt;
    document.getElementById("pBob").textContent = m.bTxt;
    document.getElementById("sqlNote").innerHTML = m.sql;
  }

  document.querySelectorAll("[data-m]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-m]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      pick(b.getAttribute("data-m"));
    });
  });
  pick("naive");
})();
</script>
</body>
</html>
```

---

## 3. Golden Rule: Never Hold a DB Lock Across a Slow HTTP Call!

> [!CAUTION]
> If you open `BEGIN` + `SELECT ... FOR UPDATE`, **never `await stripe.charges.create()` while holding that database transaction open!** Ten slow Stripe calls will tie up your entire database connection pool and freeze the whole site.
> Instead: **claim/reserve the seat in a 2ms transaction (`status = 'held'`) $\to$ call Stripe outside the DB transaction $\to$ mark `'paid'` (or release `'free'` on failure)!**

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Free
    Free --> Held: 2ms Atomic Claim (WHERE status = free)
    Held --> Paid: External Payment Succeeds
    Held --> Free: Payment Fails or 5-Min Hold Expires
```

> **One-Line Rule of Thumb**: Move your `if` condition **inside the `UPDATE ... WHERE` clause** (or `SELECT ... FOR UPDATE`), so the database—not JavaScript—decides who got there first.
