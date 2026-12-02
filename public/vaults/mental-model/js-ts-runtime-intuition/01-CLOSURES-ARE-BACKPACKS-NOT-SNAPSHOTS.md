# Closures Are Live Backpacks, Not Frozen Photos

> [!TIP]
> **The 5-Second Mental Model**: Whenever a function is born, it packs a **backpack** containing wires to the outer variables it uses—and carries that backpack wherever it goes.

---

## 1. Two Traps That Catch Almost Everyone

A closure sounds fancy, yet it boils down to one simple rule: **an inner function never loses track of the room where it was born.**

Where developers get tripped up is mixing up **two different situations**:

1. **One variable mutated in place**: Because the backpack holds a **live wire** (not a frozen photo), changing `let count = 0` to `count++` updates what the backpack sees!
2. **React re-renders creating brand-new variables**: Every time a React component renders, it runs the function from scratch and creates a **brand-new `const count`** for that render. An old `setInterval` created on Render #1 is still wearing **Render #1's backpack** (`count = 0`) forever!

<tabs>
<tab title="Trap: Stale React Timer (Frozen at 0)">

```tsx
useEffect(() => {
  const id = setInterval(() => {
    // Wearing Render #1's backpack where count === 0 forever!
    console.log(count);
    setCount(count + 1); // Keeps setting 0 + 1 = 1!
  }, 1000);
  return () => clearInterval(id);
}, []); // Empty array = never replaces the old timer!
```

</tab>
<tab title="Fix: Updater Function (No Stale Wire Needed)">

```tsx
useEffect(() => {
  const id = setInterval(() => {
    // Asks React for the latest value right now instead of reading an old backpack
    setCount((latest) => latest + 1);
  }, 1000);
  return () => clearInterval(id);
}, []);
```

</tab>
</tabs>

---

## 2. Interactive X-Ray: Peek Inside the Function's Backpack

Click **Render Next Count** a few times, then click **Fire Timer Callback** to compare what an old timer wearing **Render #1's Stale Backpack** sees versus `setCount(c => c + 1)`.

```html preview title="Closure Backpack X-Ray — Why React Timers Go Stale"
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
  .box { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .btn {
    padding: 7px 12px; border-radius: 9px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12.5px; font-weight: 700; cursor: pointer;
  }
  .btn.primary { background: rgba(14,165,233,0.15); border-color: var(--blue); color: var(--blue); }
  .btn.fire { background: rgba(245,158,11,0.16); border-color: var(--amber); color: var(--amber); }
  .renders { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 8px; margin-bottom: 12px; }
  .frame {
    min-width: 118px; padding: 10px; border-radius: 10px;
    border: 1.5px dashed var(--border); background: var(--subtle); font-size: 12px;
  }
  .frame.latest { border-style: solid; border-color: var(--green); }
  .frame.pinned { border-style: solid; border-color: var(--rose); }
  .tag { font-size: 10px; font-weight: 800; text-transform: uppercase; margin-bottom: 4px; display: block; }
  .compare { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @media (max-width: 580px) { .compare { grid-template-columns: 1fr; } }
  .pack {
    padding: 12px; border-radius: 11px; border: 1px solid var(--border); background: var(--subtle);
  }
  .pack h4 { font-size: 12.5px; margin-bottom: 6px; }
  .log { font-family: ui-monospace, Menlo, monospace; font-size: 12.5px; padding: 7px 9px; border-radius: 7px; background: var(--panel); border: 1px solid var(--border); }
</style>
</head>
<body>
<div class="box">
  <div class="toolbar">
    <button type="button" class="btn primary" id="clickBtn">+ Click Button (New Render)</button>
    <button type="button" class="btn fire" id="timerBtn">⏰ Fire Old Timer Callback</button>
    <button type="button" class="btn" id="resetBtn">Reset</button>
  </div>

  <div class="renders" id="rendersRow"></div>

  <div class="compare">
    <div class="pack" style="border-color: var(--rose)">
      <h4 style="color: var(--rose)">🎒 Stale Timer Backpack (Pinned to Render #1)</h4>
      <div class="log" id="staleLog">Waiting for timer tick...</div>
    </div>
    <div class="pack" style="border-color: var(--green)">
      <h4 style="color: var(--green)">⚡ Updater <code>setCount(c =&gt; c + 1)</code></h4>
      <div class="log" id="freshLog">Reads latest screen state on every tick.</div>
    </div>
  </div>
</div>

<script>
(function() {
  var history = [0];
  function renderUI(staleMsg, freshMsg) {
    var row = document.getElementById("rendersRow");
    row.innerHTML = history.map(function(val, idx) {
      var isFirst = idx === 0;
      var isLast = idx === history.length - 1;
      var cls = "frame" + (isLast ? " latest" : "") + (isFirst ? " pinned" : "");
      var badge = isFirst && isLast ? "Render #1 (Current)"
                : isFirst ? "Render #1 (Timer wired here!)"
                : isLast ? "Render #" + (idx + 1) + " (On Screen)"
                : "Render #" + (idx + 1) + " (Old)";
      var col = isLast ? "var(--green)" : isFirst ? "var(--rose)" : "var(--muted)";
      return '<div class="' + cls + '">' +
        '<span class="tag" style="color:' + col + '">' + badge + '</span>' +
        '<code>const count = ' + val + '</code>' +
      '</div>';
    }).join("");
    if (staleMsg) document.getElementById("staleLog").innerHTML = staleMsg;
    if (freshMsg) document.getElementById("freshLog").innerHTML = freshMsg;
  }

  document.getElementById("clickBtn").addEventListener("click", function() {
    var next = history[history.length - 1] + 1;
    history.push(next);
    renderUI(
      'Still wired to Render #1 where <code>count === 0</code>!',
      'Screen is now on Render #' + history.length + ' (<code>count = ' + next + '</code>).'
    );
  });

  document.getElementById("timerBtn").addEventListener("click", function() {
    var latest = history[history.length - 1];
    renderUI(
      'Reads <code>count</code> from Render #1 backpack &rarr; logs <strong>0</strong>! (Bug: overwrites ' + latest + ' back to 1!)',
      'Asks React for latest (<strong>' + latest + '</strong>) &rarr; cleanly computes <strong>' + (latest + 1) + '</strong>!'
    );
  });

  document.getElementById("resetBtn").addEventListener("click", function() {
    history = [0];
    renderUI("Waiting for timer tick...", "Reads latest screen state on every tick.");
  });

  renderUI();
})();
</script>
</body>
</html>
```

---

## 3. How to Audit Closures in AI-Generated Code

Whenever an AI assistant writes an event listener, `setTimeout`, WebSocket callback, or `useEffect`, run this quick 3-step sanity check:

<steps>
<step title="Find the Birthplace">

Look at the `{ ... }` block where the arrow function `() => { ... }` was created. Which variables from that outer block are inside its backpack?

</step>
<step title="Ask: One Mutable Wire or Fresh Re-Renders?">

Is that outer variable mutated in place (`let total`), or replaced on every React render (`const [count, setCount]`)?

</step>
<step title="Check When the Old Function Dies">

If the callback outlives the render (like an interval or socket listener), either list the variable in the dependency array so the callback gets replaced, or read from a `useRef` / updater function.

</step>
</steps>

```mermaid
sequenceDiagram
    participant R1 as Render 1 Scope (count = 0)
    participant T as setInterval Callback
    participant R2 as Render 2 Scope (count = 1)

    R1->>T: Spawns callback (packs wire to R1.count = 0)
    Note over R2: User clicks button -> Brand-new R2.count = 1 created!
    T->>R1: Timer fires! Follows backpack wire back to R1
    R1-->>T: Returns 0 (Completely blind to R2!)
```

> **One-Line Rule of Thumb**: Functions don't remember *values*; they hold on to the exact *variable wires* from the run where they were born. Reuse [Variables Are Wires](./00-README.md) and closures stop feeling like magic.
