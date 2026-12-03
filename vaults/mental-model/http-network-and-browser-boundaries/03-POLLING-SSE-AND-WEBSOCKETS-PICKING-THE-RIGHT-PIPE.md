# Polling, SSE & WebSockets: Knocking vs Radio vs Walkie-Talkie

> [!TIP]
> **The 5-Second Mental Model**: Don't reach for WebSockets every time something updates live. Pick the simplest pipe that matches **who needs to talk**: knocking every 5 seconds (**Polling**), a one-way radio (**SSE**), or a two-way walkie-talkie (**WebSockets**).

---

## 1. Why AI Chat Uses SSE Instead of WebSockets

When people first build an AI chat box like ChatGPT or Claude, their knee-jerk instinct is *"Streaming = WebSockets!"*

Look closer at how AI chat actually flows:
1. You send **one** prompt up (`POST /chat`).
2. The server streams **hundreds of tiny word tokens** back down over 15 seconds.

You don't need a stateful two-way walkie-talkie for that! Plain HTTP **Server-Sent Events (`SSE` / `text/event-stream`)** works over standard load balancers, carries normal auth headers, reconnects on its own, and needs zero custom socket servers.

| Pattern | Everyday Analogy | Best Fit | Hidden Cost |
| :--- | :--- | :--- | :--- |
| **Short Polling** | Kid in backseat asking *"Are we there yet?"* every 3s | Order status page, CI build badge | 95% of requests come back empty |
| **SSE (`text/event-stream`)** | **One-way FM Radio** (Server $\to$ Browser) | **AI token streaming**, live sports ticker, notifications | One-way downstream (client sends normal `POST`s) |
| **WebSockets** | **Two-way Walkie-Talkie** (Both talk anytime) | Multiplayer games, Figma cursors, collaborative whiteboards | Stateful sticky connections; harder scaling & auth |

---

## 2. Live 60fps Pipe Visualizer: Watch Packet Traffic Across All 3 Pipes

Switch across **1. Polling**, **2. SSE (AI Stream)**, and **3. WebSockets (Live Cursors)** on the live canvas below!

```html preview title="Polling vs SSE vs WebSockets — Live 60fps Packet Pipe Visualizer"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --amber: #d97706;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --amber: #fbbf24;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --amber: #fbbf24;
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
  canvas { width: 100%; height: 175px; display: block; border-radius: 11px; background: var(--subtle); border: 1px solid var(--border); }
  .note { margin-top: 9px; font-size: 12.5px; color: var(--muted); line-height: 1.45; }
</style>
</head>
<body>
<div class="card">
  <div class="tabs">
    <button type="button" class="btn" data-m="poll">1. Polling ("Any news yet?")</button>
    <button type="button" class="btn active" data-m="sse">2. SSE (One-Way AI Token Stream)</button>
    <button type="button" class="btn" data-m="ws">3. WebSocket (Two-Way Cursors)</button>
  </div>
  <canvas id="pipeCv"></canvas>
  <p class="note" id="pipeNote">
    <strong>SSE (Server-Sent Events):</strong> One tiny request opens the tap, then tokens glide smoothly from Server &rarr; Browser over plain HTTP!
  </p>
</div>

<script>
(function() {
  var cv = document.getElementById("pipeCv");
  var ctx = cv.getContext("2d");
  var mode = "sse";
  var dots = [];
  var tick = 0;

  function resize() {
    var r = cv.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(300, r.width) * dpr;
    cv.height = 175 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  var notes = {
    poll: '<strong>Short Polling:</strong> Browser keeps sending amber <code>GET</code> knocks; most come back grey ("Nope, nothing new") until an update finally lands.',
    sse: '<strong>SSE (Server-Sent Events):</strong> One HTTP request opens the tap, then green data chunks flow steadily from Server &rarr; Browser with zero wasted knocks!',
    ws: '<strong>WebSockets:</strong> Full-duplex tunnel—blue client events and green server broadcasts zip past each other in both directions at 60fps.'
  };

  document.querySelectorAll("[data-m]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-m]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      mode = b.getAttribute("data-m");
      dots = [];
      tick = 0;
      document.getElementById("pipeNote").innerHTML = notes[mode];
    });
  });

  function loop() {
    tick++;
    var w = cv.getBoundingClientRect().width || 500;
    var left = 84, right = w - 84;
    ctx.clearRect(0, 0, w, 175);

    if (mode === "poll" && tick % 55 === 1) {
      var hasData = (tick % 165 === 1);
      dots.push({ x: left, y: 72, vx: 4.2, col: "#f59e0b", label: "GET?", replyHasData: hasData });
    } else if (mode === "sse") {
      if (tick === 2) dots.push({ x: left, y: 72, vx: 5, col: "#0ea5e9", label: "POST" });
      if (tick > 22 && tick % 18 === 0) dots.push({ x: right, y: 104, vx: -3.6, col: "#10b981", label: "tok" });
    } else if (mode === "ws") {
      if (tick % 24 === 0) dots.push({ x: left, y: 70, vx: 4.2, col: "#0ea5e9", label: "xy" });
      if (tick % 20 === 10) dots.push({ x: right, y: 106, vx: -4.2, col: "#10b981", label: "sync" });
    }

    // Pipe rails
    ctx.strokeStyle = "rgba(148,163,184,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, 54); ctx.lineTo(right, 54);
    ctx.moveTo(left, 122); ctx.lineTo(right, 122);
    ctx.stroke();

    // Endpoints
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(16, 56, 64, 64);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(w - 80, 56, 64, 64);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Browser", 48, 92);
    ctx.fillText("Server", w - 48, 92);

    for (var i = dots.length - 1; i >= 0; i--) {
      var d = dots[i];
      d.x += d.vx;
      ctx.beginPath();
      ctx.fillStyle = d.col;
      ctx.arc(d.x, d.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 8.5px monospace";
      ctx.fillText(d.label, d.x, d.y + 3);

      if (d.vx > 0 && d.x >= right) {
        if (mode === "poll") {
          dots.push({
            x: right, y: 104, vx: -4.2,
            col: d.replyHasData ? "#10b981" : "#94a3b8",
            label: d.replyHasData ? "DATA!" : "empty"
          });
        }
        dots.splice(i, 1);
      } else if (d.vx < 0 && d.x <= left) {
        dots.splice(i, 1);
      }
    }

    requestAnimationFrame(loop);
  }
  loop();
})();
</script>
</body>
</html>
```

---

## 3. Decision Ladder (Start at the Top!)

<steps>
<step title="Updates Every 10–60 Seconds? Use Plain Polling">

With TanStack Query's `refetchInterval: 15_000`, your code is 3 lines long, stateless, and impossible to break on reconnects.

</step>
<step title="Server Streams Updates One-Way? Use SSE">

AI chat replies, build log tails, and live price tickers shine on `SSE`—standard HTTP, zero WebSocket proxy headaches.

</step>
<step title="Sub-50ms Back-and-Forth From Both Sides? Use WebSockets">

Reach for WebSockets only when the **client** also fires dozens of tiny events per second (multiplayer movement, live cursors, collaborative docs).

</step>
</steps>

> **One-Line Rule of Thumb**: Climb the complexity ladder one rung at a time—**Polling $\to$ SSE $\to$ WebSockets**—and never bring a two-way walkie-talkie to a one-way radio broadcast.
