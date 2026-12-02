# Memory Leaks: Who Is Still Holding the Balloon String?

> [!TIP]
> **The 5-Second Mental Model**: Objects in memory are **helium balloons**. As long as at least one string connects a balloon back to the ground (`window` or an active function), it stays in RAM. Snip the last string, and the Garbage Collector lets it float away!

---

## 1. How Memory Leaks Actually Happen in Modern Web Apps

You don't manage `malloc` and `free` in JavaScript, so many web developers take memory cleanup for granted—until a long-lived dashboard tab balloons to 2 GB and crashes.

JavaScript's Garbage Collector (`GC`) runs a super simple game behind the scenes called **Mark-and-Sweep**:
1. Start at **Ground Anchors** (`window`, global caches, active call stack, running timers).
2. Follow every wire and closure backpack string outward, marking every balloon it can reach.
3. **Everything unreachable floats away** automatically!

A "memory leak" just means **you accidentally left a hidden string tied to the ground** after closing a modal or leaving a page:
- A `window.addEventListener('resize', onResize)` you forgot to remove on unmount.
- A `setInterval` still ticking in the background, holding on to an unmounted component's closure backpack.
- An unbounded `const cache = new Map()` at the top of a file that grows forever without evicting old keys.

---

## 2. Interactive Balloon Game: Snip the Strings!

Click the **✂️ Snip** buttons below! Notice why closing a modal (`modalView = null`) **still leaks 50 MB** until you also remove the forgotten `window.resize` listener!

```html preview title="Garbage Collection Helium Balloons — Snip the Reference Strings!"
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
  .controls { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; align-items: center; justify-content: space-between; }
  .btns { display: flex; flex-wrap: wrap; gap: 6px; }
  .btn {
    padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn:hover { border-color: var(--blue); }
  .btn.cut { opacity: 0.45; text-decoration: line-through; }
  .ram { font-family: ui-monospace, Menlo, monospace; font-size: 13px; font-weight: 800; }
  canvas { width: 100%; height: 220px; display: block; border-radius: 11px; background: var(--subtle); border: 1px solid var(--border); }
  .status { margin-top: 9px; font-size: 12.5px; color: var(--muted); }
</style>
</head>
<body>
<div class="card">
  <div class="controls">
    <div class="btns">
      <button type="button" class="btn" id="cutModal">✂️ 1. Unmount Modal (uiRef = null)</button>
      <button type="button" class="btn" id="cutListener">✂️ 2. removeEventListener('resize')</button>
      <button type="button" class="btn" id="resetBtn">Reset</button>
    </div>
    <span class="ram" id="ramBadge" style="color:var(--rose)">RAM Held: 50 MB</span>
  </div>

  <canvas id="skyCanvas"></canvas>
  <div class="status" id="statusText">
    Two strings hold the <strong>50 MB Chart Modal</strong> balloon down: React's screen tree AND a global <code>window.resize</code> listener!
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById("skyCanvas");
  var ctx = canvas.getContext("2d");
  var str1 = true;
  var str2 = true;
  var balloonY = 78;
  var t = 0;

  function resize() {
    var r = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(300, r.width) * dpr;
    canvas.height = 220 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function updateLabels() {
    var ram = document.getElementById("ramBadge");
    var st = document.getElementById("statusText");
    document.getElementById("cutModal").classList.toggle("cut", !str1);
    document.getElementById("cutListener").classList.toggle("cut", !str2);

    if (str1 && str2) {
      ram.textContent = "RAM Held: 50 MB";
      ram.style.color = "var(--rose)";
      st.innerHTML = 'Two strings tie the <strong>50 MB Chart Data</strong> balloon to the ground.';
    } else if (!str1 && str2) {
      ram.textContent = "LEAKED: 50 MB Still Trapped!";
      ram.style.color = "var(--amber)";
      st.innerHTML = '<strong>Classic Leak!</strong> You closed the modal, yet <code>window.addEventListener("resize", fn)</code> still holds a closure string to the 50 MB balloon!';
    } else if (str1 && !str2) {
      ram.textContent = "RAM Held: 50 MB (Mounted)";
      ram.style.color = "var(--blue)";
      st.innerHTML = 'Listener cleaned up! Now unmount the modal to cut the final string.';
    } else {
      ram.textContent = "RAM Freed: 0 MB ✓";
      ram.style.color = "var(--green)";
      st.innerHTML = '<strong style="color:var(--green)">Zero strings left!</strong> The balloon is unreachable from any GC root, so Garbage Collection sweeps all 50 MB automatically.';
    }
  }

  document.getElementById("cutModal").addEventListener("click", function() { str1 = false; updateLabels(); });
  document.getElementById("cutListener").addEventListener("click", function() { str2 = false; updateLabels(); });
  document.getElementById("resetBtn").addEventListener("click", function() {
    str1 = true; str2 = true; balloonY = 78; updateLabels();
  });

  function draw() {
    t += 0.04;
    var w = canvas.getBoundingClientRect().width || 500;
    var dark = document.documentElement.classList.contains("dark") || document.documentElement.dataset.theme === "dark";
    ctx.clearRect(0, 0, w, 220);

    var bx = w * 0.5;
    if (!str1 && !str2) {
      balloonY -= 1.6;
    } else {
      balloonY = 78 + Math.sin(t) * 4;
    }

    // Ground bar
    ctx.fillStyle = dark ? "#334155" : "#cbd5e1";
    ctx.fillRect(24, 188, w - 48, 4);

    // Anchors
    var a1x = w * 0.28, a2x = w * 0.72;
    ctx.fillStyle = dark ? "#94a3b8" : "#475569";
    ctx.font = "bold 11px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Anchor 1: React Tree", a1x, 208);
    ctx.fillText("Anchor 2: window.resize", a2x, 208);

    // Strings
    if (str1 && balloonY > -40) {
      ctx.beginPath();
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 2.2;
      ctx.moveTo(a1x, 188);
      ctx.quadraticCurveTo(a1x + 20, 140, bx - 6, balloonY + 38);
      ctx.stroke();
    }
    if (str2 && balloonY > -40) {
      ctx.beginPath();
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2.2;
      ctx.moveTo(a2x, 188);
      ctx.quadraticCurveTo(a2x - 20, 140, bx + 6, balloonY + 38);
      ctx.stroke();
    }

    // Balloon
    if (balloonY > -60) {
      ctx.beginPath();
      ctx.fillStyle = (!str1 && !str2) ? "#10b981" : "#f43f5e";
      ctx.ellipse(bx, balloonY, 58, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px -apple-system, sans-serif";
      ctx.fillText("50 MB Chart Data", bx, balloonY + 4);
    } else {
      ctx.fillStyle = "#10b981";
      ctx.font = "bold 14px -apple-system, sans-serif";
      ctx.fillText("🎈 Swept by Garbage Collector! RAM is clean.", bx, 110);
    }

    requestAnimationFrame(draw);
  }
  draw();
})();
</script>
</body>
</html>
```

---

## 3. Three Habits That Prevent 99% of JS Leaks

| Leak Magnet | What Holds the String? | Clean Mental Fix |
| :--- | :--- | :--- |
| **`addEventListener` / WebSocket** | Global browser event table | Pass `{ signal: controller.signal }` or return a cleanup function in `useEffect` |
| **`setInterval` / `setTimeout`** | Browser timer queue | Always pair `setInterval` with `clearInterval` on unmount |
| **Module-level `Map` cache** | Top-level file scope lives forever | Cap size with an LRU limit, or use `WeakMap` when keys are objects |

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Reachable: Created & tied to Root
    Reachable --> Leaked: UI closed, but forgotten listener still holds string!
    Reachable --> Unreachable: All strings snipped (cleanup ran)
    Leaked --> Unreachable: removeEventListener / clearInterval
    Unreachable --> [*]: Garbage Collector frees RAM
```

> **One-Line Rule of Thumb**: Every time AI code subscribes, listens, or starts a timer, immediately ask: *"Who snips this string when the component disappears?"*
