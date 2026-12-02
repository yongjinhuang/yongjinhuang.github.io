# Promises Are Boba Shop Buzzers

> [!TIP]
> **The 5-Second Mental Model**: Calling an `async` function doesn't make you stand frozen at the counter—it hands you a **plastic buzzer (`Promise`)** right away so the browser can keep serving other clicks until your drink is ready.

---

## 1. What `await` Really Pauses (And What It Doesn't)

Beginners often worry that `await fetch('/orders')` freezes the whole web page. It doesn't!

 JavaScript has **one cashier** (a single main thread). When an `async` function hits `await`, **only that function steps aside** with its buzzer. The cashier immediately helps the next customer—animating buttons, scrolling smoothly, and typing into inputs—until the buzzer lights up:
- **Pending**: Your drink is still being shaken in the back.
- **Fulfilled (`resolve`)**: Buzzer flashes green—pick up your drink (`value`)!
- **Rejected (`reject`)**: Buzzer flashes red—we ran out of tapioca (`Error`)!

---

## 2. Two Classic AI-Code Bugs with `async / await`

AI coding tools love writing clean-looking loops that secretly wreck performance—or fire everything out of order:

<tabs>
<tab title="Bug 1: Slow Serial Line (3 Seconds)">

```ts
// Waits for Drink 1 to finish before even ORDERING Drink 2!
const user = await fetchUser(id);       // 1s
const orders = await fetchOrders(id);   // 1s
const coupons = await fetchCoupons(id); // 1s -> Total: 3s!
```

</tab>
<tab title="Fix: Order All 3 Buzzers Together (1 Second)">

```ts
// Starts all 3 kitchen tickets right away; waits for the slowest one!
const [user, orders, coupons] = await Promise.all([
  fetchUser(id),
  fetchOrders(id),
  fetchCoupons(id),
]); // Total: ~1s!
```

</tab>
<tab title="Bug 2: The forEach(async) Trap!">

```ts
// DANGER: .forEach() ignores buzzers completely!
// It fires all deletes at once AND moves to the next line before ANY finish!
ids.forEach(async (id) => await deleteItem(id));
showSuccessToast(); // Lies to the user—deletes haven't finished yet!
```

</tab>
</tabs>

---

## 3. Live Boba Counter: Compare All Three Modes

Click **1. One-by-One `await`**, **2. Parallel `Promise.all`**, or **3. Broken `forEach(async)`** and watch the buzzers and total clock!

```html preview title="The Boba Shop Buzzer Simulator — Serial await vs Promise.all vs forEach Trap"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --amber: #d97706; --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .shop { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .btns { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; align-items: center; justify-content: space-between; }
  .mode-group { display: flex; flex-wrap: wrap; gap: 6px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn:hover { border-color: var(--blue); }
  .clock { font-family: ui-monospace, Menlo, monospace; font-size: 13px; font-weight: 800; color: var(--blue); }
  .lanes { display: flex; flex-direction: column; gap: 9px; margin-bottom: 12px; }
  .lane {
    display: grid; grid-template-columns: 130px 1fr 84px; gap: 10px; align-items: center;
    padding: 9px 11px; border-radius: 10px; background: var(--subtle); border: 1px solid var(--border);
  }
  .drink { font-size: 12.5px; font-weight: 700; }
  .bar-bg { height: 12px; border-radius: 99px; background: var(--panel); border: 1px solid var(--border); overflow: hidden; }
  .bar-fill { height: 100%; width: 0%; background: var(--amber); transition: background 0.2s; }
  .buzzer {
    font-family: ui-monospace, Menlo, monospace; font-size: 11px; font-weight: 700;
    text-align: center; padding: 3px 6px; border-radius: 99px; border: 1px solid var(--border);
  }
  .toast {
    padding: 10px 12px; border-radius: 9px; border: 1px solid var(--border);
    background: var(--subtle); font-size: 12.5px; line-height: 1.45;
  }
</style>
</head>
<body>
<div class="shop">
  <div class="btns">
    <div class="mode-group">
      <button type="button" class="btn" id="btnSerial">1. Serial await (Slow)</button>
      <button type="button" class="btn" id="btnAll">2. Promise.all (Fast!)</button>
      <button type="button" class="btn" id="btnForEach">3. forEach(async) Bug!</button>
    </div>
    <span class="clock" id="clock">Elapsed: 0.0s</span>
  </div>

  <div class="lanes">
    <div class="lane">
      <span class="drink">🧋 User Profile</span>
      <div class="bar-bg"><div class="bar-fill" id="bar0"></div></div>
      <span class="buzzer" id="bz0">IDLE</span>
    </div>
    <div class="lane">
      <span class="drink">🍵 Order History</span>
      <div class="bar-bg"><div class="bar-fill" id="bar1"></div></div>
      <span class="buzzer" id="bz1">IDLE</span>
    </div>
    <div class="lane">
      <span class="drink">🥭 Coupon Wallet</span>
      <div class="bar-bg"><div class="bar-fill" id="bar2"></div></div>
      <span class="buzzer" id="bz2">IDLE</span>
    </div>
  </div>

  <div class="toast" id="toast">Pick a mode above to order 3 drinks (each takes 1.0 second to make).</div>
</div>

<script>
(function() {
  var raf = 0;
  function resetBars() {
    if (raf) cancelAnimationFrame(raf);
    for (var i = 0; i < 3; i++) {
      var f = document.getElementById("bar" + i);
      var b = document.getElementById("bz" + i);
      f.style.width = "0%";
      f.style.background = "var(--amber)";
      b.textContent = "IDLE";
      b.style.color = "var(--muted)";
    }
  }

  function runSim(mode) {
    resetBars();
    var start = performance.now();
    var toast = document.getElementById("toast");
    var clock = document.getElementById("clock");

    if (mode === "foreach") {
      toast.innerHTML = '<strong style="color:var(--rose)">🚨 BUG AT 0.0s:</strong> <code>showSuccessToast("All Done!")</code> already ran—even though all 3 buzzers are still PENDING in the kitchen!';
    } else if (mode === "serial") {
      toast.innerHTML = 'Ordering one drink at a time... Drink #2 cannot even start until Drink #1 finishes.';
    } else {
      toast.innerHTML = 'All 3 buzzers handed out at 0.0s! All 3 blenders run side by side.';
    }

    function tick(now) {
      var t = (now - start) / 1000;
      var cap = mode === "serial" ? 3.0 : 1.0;
      var shown = Math.min(t, cap);
      clock.textContent = "Elapsed: " + shown.toFixed(1) + "s";

      for (var i = 0; i < 3; i++) {
        var p = mode === "serial" ? Math.max(0, Math.min(1, t - i)) : Math.min(1, t);
        var f = document.getElementById("bar" + i);
        var b = document.getElementById("bz" + i);
        f.style.width = (p * 100).toFixed(1) + "%";
        if (p === 0) {
          b.textContent = "WAITING";
        } else if (p < 1) {
          b.textContent = "PENDING";
          b.style.color = "var(--amber)";
          f.style.background = "var(--amber)";
        } else {
          b.textContent = "READY ✓";
          b.style.color = "var(--green)";
          f.style.background = "var(--green)";
        }
      }

      if (t < cap) {
        raf = requestAnimationFrame(tick);
      } else if (mode === "serial") {
        toast.innerHTML = '<strong>Finished in 3.0s:</strong> Safe when step 2 needs step 1\'s output, wasteful when requests are independent.';
      } else if (mode === "all") {
        toast.innerHTML = '<strong style="color:var(--green)">Finished in 1.0s (3x faster!):</strong> <code>await Promise.all([...])</code> waited until every buzzer lit up green.';
      }
    }
    raf = requestAnimationFrame(tick);
  }

  document.getElementById("btnSerial").addEventListener("click", function() { runSim("serial"); });
  document.getElementById("btnAll").addEventListener("click", function() { runSim("all"); });
  document.getElementById("btnForEach").addEventListener("click", function() { runSim("foreach"); });
})();
</script>
</body>
</html>
```

---

## 4. Which `Promise` Combinator Do You Need?

| Situation | Reach For | What Happens If One Buzzer Fails? |
| :--- | :--- | :--- |
| **All must succeed** (checkout + payment) | `Promise.all([...])` | Rejects right away on the first red buzzer |
| **Show partial results** (dashboard widgets) | `Promise.allSettled([...])` | Waits for every buzzer; hands back `{ status, value \| reason }` |
| **Add a timeout safety net** | `Promise.race([work, timeout])` | Settles as soon as the **first** buzzer buzzes |

```mermaid
flowchart LR
  Call["Call async fn()"] --> Bz["Returns Buzzer (Pending Promise)"]
  Bz -->|"Step B needs Step A"| Await["await one by one"]
  Bz -->|"Independent tasks"| All["await Promise.all([...])"]
  All -->|"All green"| Done["Unpack array of results"]
  All -->|"One fails"| Catch["Jump straight to catch block"]
```

> **One-Line Rule of Thumb**: Never put `async` inside `.forEach()`—use `for...of` when order matters, and `Promise.all(items.map(...))` when tasks can run side by side. Next up: see how [TypeScript Types Work Like Venn Circles](./03-TYPESCRIPT-TYPES-ARE-VENN-DIAGRAMS-THAT-VANISH.md).
