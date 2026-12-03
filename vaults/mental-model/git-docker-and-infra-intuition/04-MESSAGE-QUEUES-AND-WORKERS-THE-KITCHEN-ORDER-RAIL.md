# Queues & Background Workers: Why Cashiers Don’t Cook the Burgers

> [!TIP]
> **The 5-Second Mental Model**: Imagine if a McDonald's cashier took your $8, locked the register, walked to the grill, cooked your burger for 6 minutes, and only *then* helped the next person in line! That is what happens when your HTTP endpoint generates PDFs, sends emails, or runs 20-second AI jobs synchronously. **Clip a ticket to the Kitchen Order Rail (`Queue`) and hand back a receipt (`202 Accepted`) in 15ms!**

---

## 1. What Belongs at the Counter vs On the Kitchen Rail?

| Keep Synchronous at the Counter (`< 200ms`) | Push Onto the Kitchen Ticket Rail (`Queue + Worker`) |
| :--- | :--- |
| Checking auth & input validation | Sending welcome / password-reset emails |
| Reading a dashboard page from Postgres | Generating PDF invoices, resizing video, or OCR |
| Reserving inventory or writing an order row | Multi-step AI research reports & webhook retries |

Three instant superpowers you get from putting a **Message Queue (`SQS`, `BullMQ`, `RabbitMQ`, `Kafka`)** in the middle:
1. **Snappy UX**: User sees *"We're preparing your report!"* in `15 ms` instead of a frozen 30-second spinner.
2. **Shock Absorber (Peak Shaving)**: If 5,000 users click Export at 9:00 AM, tickets stack neatly on the rail while 4 workers chew through them at a safe, steady pace without melting Postgres!
3. **Automatic Retries + Dead-Letter Tray (`DLQ`)**: If SendGrid blips for 10 seconds, the worker retries 3 times with backoff; poison tickets move to a side tray (`DLQ`) for inspection instead of vanishing!

---

## 2. Interactive Burger Rush: Compare No Queue vs Ticket Rail!

Hit **🍔 Send 8 Rush-Hour Orders!** in both modes below!

```html preview title="Burger Counter vs Kitchen Ticket Rail — Shock Absorber Simulator"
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
  .btns { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
  .btn {
    padding: 7px 12px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.bad { border-color: var(--rose); color: var(--rose); }
  .btn.good { border-color: var(--green); color: var(--green); }
  .rail {
    display: flex; flex-wrap: wrap; gap: 6px; min-height: 52px; padding: 10px;
    border-radius: 10px; background: var(--subtle); border: 1px solid var(--border); margin-bottom: 10px; align-items: center;
  }
  .ticket {
    padding: 4px 9px; border-radius: 6px; font-family: ui-monospace, Menlo, monospace;
    font-size: 11.5px; font-weight: 700; background: rgba(245,158,11,0.18); color: var(--amber); border: 1px solid var(--amber);
  }
  .ticket.done { background: rgba(16,185,129,0.18); color: var(--green); border-color: var(--green); }
  .ticket.fail { background: rgba(244,63,94,0.18); color: var(--rose); border-color: var(--rose); }
  .note { font-size: 12.5px; line-height: 1.48; }
</style>
</head>
<body>
<div class="shop">
  <div class="btns">
    <button type="button" class="btn bad" id="bSync">🐢 1. Rush Without Queue (Sync HTTP)</button>
    <button type="button" class="btn good" id="bQueue">⚡ 2. Rush With Ticket Queue + Worker</button>
  </div>

  <div class="rail" id="railBox"><span style="font-size:12px;color:var(--muted)">Kitchen Order Rail is empty. Send a rush above!</span></div>
  <p class="note" id="railNote">Compare customer wait time when 8 heavy PDF jobs arrive at once.</p>
</div>

<script>
(function() {
  var timer = 0;

  document.getElementById("bSync").addEventListener("click", function() {
    if (timer) clearInterval(timer);
    var items = [];
    for (var i = 1; i <= 8; i++) {
      items.push('<span class="ticket ' + (i <= 3 ? 'done' : 'fail') + '">#' + i + (i <= 3 ? ' (18s wait)' : ' 504 TIMEOUT!') + '</span>');
    }
    document.getElementById("railBox").innerHTML = items.join("");
    document.getElementById("railNote").innerHTML =
      '<strong style="color:var(--rose)">🚨 Register Jammed!</strong> Cashier cooked orders one by one—Users #1–3 stared at a spinner for 18 seconds, and Users #4–8 crashed with <code>504 Gateway Timeout</code>!';
  });

  document.getElementById("bQueue").addEventListener("click", function() {
    if (timer) clearInterval(timer);
    var doneCount = 0;
    function draw() {
      var html = [];
      for (var i = 1; i <= 8; i++) {
        var isDone = i <= doneCount;
        html.push('<span class="ticket' + (isDone ? ' done' : '') + '">#' + i + (isDone ? ' Ready ✓' : ' On Rail') + '</span>');
      }
      document.getElementById("railBox").innerHTML = html.join("");
    }
    draw();
    document.getElementById("railNote").innerHTML =
      '<strong style="color:var(--green)">⚡ All 8 Users Got <code>202 Accepted</code> in 14 ms!</strong> Now watch the background worker calmly cook each ticket off the rail...';
    timer = setInterval(function() {
      doneCount++;
      draw();
      if (doneCount >= 8) {
        clearInterval(timer);
        document.getElementById("railNote").innerHTML =
          '<strong style="color:var(--green)">✅ 8/8 Completed Smoothly!</strong> Zero timeouts, zero dropped jobs, and database CPU stayed calm the entire time.';
      }
    }, 380);
  });
})();
</script>
</body>
</html>
```

---

## 3. One Golden Safety Check for Every Queue Worker

> [!IMPORTANT]
> **Queues deliver messages *"At Least Once"*—meaning your worker WILL occasionally receive the exact same ticket twice!**
> Always make every background job **safe to replay (idempotent)**: check `if (invoice.alreadySent) return;` or attach a unique key before charging a card or sending an email!

```mermaid
flowchart LR
  API["Web Cashier (15ms)"] -->|"Enqueue job_88"| Q["Ticket Rail (Queue)"]
  Q --> W["Background Chef (Worker)"]
  W -->|"Success"| DB["Mark job_88 Done"]
  W -->|"Fails 3x"| DLQ["Dead-Letter Tray (Inspect Safely)"]
```

> **One-Line Rule of Thumb**: If a task takes longer than `300 ms` or talks to a flaky outside API, take it off the user's click path and clip it onto a background queue!
