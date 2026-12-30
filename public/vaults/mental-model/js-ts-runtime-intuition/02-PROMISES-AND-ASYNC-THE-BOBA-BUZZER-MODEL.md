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

```html preview title="Which Promise Combinator Do You Need?"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Which Promise Combinator Do You Need?</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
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
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 2240ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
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
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1152px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 1152px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Mental Model</p>
    <h1>Which Promise Combinator Do You Need?</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1152 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-promises-and-async-the-boba-buzze-0-title 02-promises-and-async-the-boba-buzze-0-desc">
        <title id="02-promises-and-async-the-boba-buzze-0-title">Which Promise Combinator Do You Need?</title>
        <desc id="02-promises-and-async-the-boba-buzze-0-desc">Architecture diagram for 4. Which Promise Combinator Do You Need? illustrating relationships across Call async fn(), Returns Buzzer (Pending Promise), await one by one, await Promise.all([...]) and 2 related components.</desc>
        <defs>
          <pattern id="02-promises-and-async-the-boba-buzze-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-promises-and-async-the-boba-buzze-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-promises-and-async-the-boba-buzze-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-promises-and-async-the-boba-buzze-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-promises-and-async-the-boba-buzze-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-promises-and-async-the-boba-buzze-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,148 H 217 Q 220,148 220,151 V 151 Q 220,154 223,154 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-promises-and-async-the-boba-buzze-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 496,139 H 508 Q 516,139 516,131 V 100 Q 516,92 524,92 H 620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-promises-and-async-the-boba-buzze-0-arrow)"/>
        <path class="dd-line-muted" d="M 496,161 H 524 Q 532,161 532,169 V 190 Q 532,198 540,198 H 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-promises-and-async-the-boba-buzze-0-arrow)"/>
        <path class="dd-line-muted" d="M 800,187 H 812 Q 820,187 820,179 V 104 Q 820,96 828,96 H 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-promises-and-async-the-boba-buzze-0-arrow)"/>
        <path class="dd-line-muted" d="M 800,209 H 833 Q 836,209 836,206 V 205 Q 836,202 839,202 H 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-promises-and-async-the-boba-buzze-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,148 H 217 Q 220,148 220,151 V 151 Q 220,154 223,154 H 292"/>
        <rect class="dd-mask" x="506" y="73" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="556" y="82" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STEP B NEEDS ST…</text>
        <rect class="dd-mask" x="828" y="136" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="860" y="145" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALL GREEN</text>
        <rect class="dd-mask" x="827" y="183" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="859" y="192" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ONE FAILS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Call async fn()">
          <rect class="dd-mask" x="48" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="48" y="116" width="152" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="56" y="122" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="74" y="131" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="124" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Call async fn()</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Returns Buzzer (Pending Promise)">
          <rect class="dd-mask" x="292" y="112" width="204" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="112" width="204" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="394" y="154" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Returns Buzzer (Pending</text>
          <text class="dd-txt-ink" x="394" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Promise)</text>
          <text class="dd-wm-accent" x="488" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: await one by one, await Promise.all([...])">
          <rect class="dd-mask" x="620" y="60" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="60" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="628" y="66" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="642" y="75" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="696" y="103" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">await one by one</text>
          <rect class="dd-mask" x="588" y="160" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="160" width="212" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="166" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="610" y="175" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="694" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">await Promise.all([...])</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Unpack array of results, Jump straight to catch block">
          <rect class="dd-mask" x="892" y="64" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="892" y="64" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="900" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="914" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="994" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Unpack array of results</text>
          <rect class="dd-mask" x="896" y="164" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="896" y="164" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="904" y="170" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="918" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="994" y="202" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Jump straight to catch</text>
          <text class="dd-txt-ink" x="994" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">block</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1112" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-optional" x="40" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="165" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="185" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="285" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
```

> **One-Line Rule of Thumb**: Never put `async` inside `.forEach()`—use `for...of` when order matters, and `Promise.all(items.map(...))` when tasks can run side by side. Next up: see how [TypeScript Types Work Like Venn Circles](./03-TYPESCRIPT-TYPES-ARE-VENN-DIAGRAMS-THAT-VANISH.md).
