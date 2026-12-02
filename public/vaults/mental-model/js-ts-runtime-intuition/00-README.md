# Variables Are Wires, Not Boxes

> [!TIP]
> **The 5-Second Mental Model**: A variable is **not a box** that holds a value inside it. A variable is a **labeled wire** that points at a value floating in memory.

---

## 1. Why the "Box" Story Lies to You

Most tutorials teach variables as cardboard boxes: *"Put `{ theme: 'dark' }` inside box `a`, then copy box `a` into box `b`."*

The moment you read AI-generated state code, that box picture falls apart and catches you off guard:

```js
const original = { role: 'viewer' };
const draft = original; // Does NOT copy a box! Both wires point at ONE object.
draft.role = 'admin';

console.log(original.role); // 'admin' — Surprise! You mutated `original` too.
```

Swap boxes for **wires** and every mystery disappears:
- **Reassigning (`draft = ...`)** moves **your wire** to point at something else. Other wires stay put.
- **Mutating (`draft.role = ...`)** walks **down the wire** and paints over the shared object at the end. Every wire pointing at that object sees the change right away.
- **Primitives (`42`, `'hi'`, `true`)** are solid rocks floating in space—you can point wires at `42`, but nobody can crack `42` open and turn it into `43`.

---

## 2. Interactive Playground: Step Through the Wires

Click each line of code in order and watch **where the wires move** versus **when a shared planet gets repainted** behind the scenes.

```html preview title="Variables Are Wires, Not Boxes — Interactive Wire Universe"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --subtle: #f1f5f9;
    --ink: #0f172a;
    --muted: #64748b;
    --border: #cbd5e1;
    --blue: #0284c7;
    --green: #059669;
    --amber: #d97706;
    --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120;
      --panel: #111827;
      --subtle: #1e293b;
      --ink: #f1f5f9;
      --muted: #94a3b8;
      --border: #334155;
      --blue: #38bdf8;
      --green: #34d399;
      --amber: #fbbf24;
      --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120;
    --panel: #111827;
    --subtle: #1e293b;
    --ink: #f1f5f9;
    --muted: #94a3b8;
    --border: #334155;
    --blue: #38bdf8;
    --green: #34d399;
    --amber: #fbbf24;
    --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: transparent;
    color: var(--ink);
    padding: 6px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 14px;
    overflow: hidden;
  }
  .layout {
    display: grid;
    grid-template-columns: 1fr 1.25fr;
    gap: 12px;
    padding: 14px;
    align-items: center;
  }
  @media (max-width: 640px) { .layout { grid-template-columns: 1fr; } }
  .code-list { display: flex; flex-direction: column; gap: 6px; }
  .step-btn {
    text-align: left;
    padding: 9px 11px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--subtle);
    color: var(--ink);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .step-btn:hover { border-color: var(--blue); }
  .step-btn.active {
    border-color: var(--blue);
    background: rgba(14, 165, 233, 0.14);
    font-weight: 700;
  }
  .caption {
    padding: 10px 14px;
    border-top: 1px solid var(--border);
    background: var(--subtle);
    font-size: 13px;
    line-height: 1.45;
  }
  .caption strong { color: var(--blue); }
  svg { width: 100%; height: auto; display: block; }
  .wire { transition: d 0.4s cubic-bezier(.22,1,.36,1), stroke 0.25s; }
  .planet { transition: opacity 0.3s, transform 0.3s; }
</style>
</head>
<body>
<div class="card">
  <div class="layout">
    <div class="code-list" id="steps">
      <button type="button" class="step-btn active" data-step="0">1. let a = { role: "viewer" }</button>
      <button type="button" class="step-btn" data-step="1">2. let b = a</button>
      <button type="button" class="step-btn" data-step="2">3. b.role = "admin"  // Mutate!</button>
      <button type="button" class="step-btn" data-step="3">4. b = { ...a, role: "guest" } // New object!</button>
    </div>

    <svg viewBox="0 0 420 230" aria-label="Variable wires pointing at memory values">
      <defs>
        <marker id="dotBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <polygon points="0,1 10,5 0,9" fill="#0ea5e9" />
        </marker>
        <marker id="dotGreen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <polygon points="0,1 10,5 0,9" fill="#10b981" />
        </marker>
      </defs>

      <text x="52" y="24" font-size="11" font-weight="700" text-anchor="middle" fill="var(--muted)">VARIABLES (WIRES)</text>
      <text x="305" y="24" font-size="11" font-weight="700" text-anchor="middle" fill="var(--muted)">MEMORY SPACE (VALUES)</text>

      <!-- Variable Tags -->
      <rect x="16" y="54" width="72" height="36" rx="8" fill="rgba(14,165,233,0.14)" stroke="var(--blue)" stroke-width="2" />
      <text x="52" y="77" font-family="monospace" font-size="14" font-weight="700" text-anchor="middle" fill="var(--ink)">let a</text>

      <g id="varB" opacity="0.25">
        <rect x="16" y="138" width="72" height="36" rx="8" fill="rgba(16,185,129,0.14)" stroke="var(--green)" stroke-width="2" />
        <text x="52" y="161" font-family="monospace" font-size="14" font-weight="700" text-anchor="middle" fill="var(--ink)">let b</text>
      </g>

      <!-- Wires -->
      <path id="wireA" class="wire" d="M 88 72 C 155 72, 165 78, 224 78" fill="none" stroke="#0ea5e9" stroke-width="3" marker-end="url(#dotBlue)" />
      <path id="wireB" class="wire" d="M 88 156 C 155 156, 165 88, 224 88" fill="none" stroke="#10b981" stroke-width="3" opacity="0" marker-end="url(#dotGreen)" />

      <!-- Object Planet #1 -->
      <g id="obj1" class="planet">
        <rect id="obj1Box" x="230" y="46" width="168" height="68" rx="14" fill="var(--subtle)" stroke="var(--blue)" stroke-width="2" />
        <text x="314" y="68" font-size="10.5" font-weight="700" text-anchor="middle" fill="var(--muted)">OBJECT #1 IN HEAP</text>
        <text id="obj1Text" x="314" y="94" font-family="monospace" font-size="13" font-weight="700" text-anchor="middle" fill="var(--ink)">{ role: "viewer" }</text>
      </g>

      <!-- Object Planet #2 -->
      <g id="obj2" class="planet" opacity="0">
        <rect x="230" y="136" width="168" height="68" rx="14" fill="var(--subtle)" stroke="var(--green)" stroke-width="2" />
        <text x="314" y="158" font-size="10.5" font-weight="700" text-anchor="middle" fill="var(--muted)">BRAND-NEW OBJECT #2</text>
        <text x="314" y="184" font-family="monospace" font-size="13" font-weight="700" text-anchor="middle" fill="var(--green)">{ role: "guest" }</text>
      </g>
    </svg>
  </div>
  <div class="caption" id="caption">
    <strong>Step 1:</strong> JavaScript builds one object in memory and clips wire <code>a</code> onto it.
  </div>
</div>

<script>
(function() {
  var states = [
    {
      bOpacity: "0.25", wireBOpacity: "0",
      wireBD: "M 88 156 C 155 156, 165 88, 224 88",
      obj1Text: '{ role: "viewer" }', obj1Stroke: "var(--blue)",
      obj2Opacity: "0",
      note: '<strong>Step 1:</strong> JavaScript creates Object #1 in memory and clips wire <code>a</code> onto it.'
    },
    {
      bOpacity: "1", wireBOpacity: "1",
      wireBD: "M 88 156 C 155 156, 165 88, 224 88",
      obj1Text: '{ role: "viewer" }', obj1Stroke: "var(--blue)",
      obj2Opacity: "0",
      note: '<strong>Step 2:</strong> <code>let b = a</code> does <em>not</em> duplicate the object! It just aims wire <code>b</code> at the exact same Object #1.'
    },
    {
      bOpacity: "1", wireBOpacity: "1",
      wireBD: "M 88 156 C 155 156, 165 88, 224 88",
      obj1Text: '{ role: "admin" }', obj1Stroke: "var(--rose)",
      obj2Opacity: "0",
      note: '<strong>Step 3 (Gotcha!):</strong> <code>b.role = "admin"</code> walks down wire <code>b</code> and repaints Object #1. Because wire <code>a</code> points there too, <code>a.role</code> is now <code>"admin"</code>!'
    },
    {
      bOpacity: "1", wireBOpacity: "1",
      wireBD: "M 88 156 C 155 156, 165 170, 224 170",
      obj1Text: '{ role: "admin" }', obj1Stroke: "var(--blue)",
      obj2Opacity: "1",
      note: '<strong>Step 4 (React Safe Pattern):</strong> Spreading <code>{ ...a }</code> spawns a brand-new Object #2 and moves wire <code>b</code> to it—leaving <code>a</code> untouched!'
    }
  ];

  var btns = document.querySelectorAll(".step-btn");
  btns.forEach(function(btn) {
    btn.addEventListener("click", function() {
      btns.forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var s = states[Number(btn.getAttribute("data-step"))];
      document.getElementById("varB").setAttribute("opacity", s.bOpacity);
      var wb = document.getElementById("wireB");
      wb.setAttribute("opacity", s.wireBOpacity);
      wb.setAttribute("d", s.wireBD);
      document.getElementById("obj1Text").textContent = s.obj1Text;
      document.getElementById("obj1Box").setAttribute("stroke", s.obj1Stroke);
      document.getElementById("obj2").setAttribute("opacity", s.obj2Opacity);
      document.getElementById("caption").innerHTML = s.note;
    });
  });
})();
</script>
</body>
</html>
```

---

## 3. Why React Cares So Much About `===`

Under the hood, `a === b` never inspects the properties inside an object. It only asks one cheap question: **"Do these two wires point at the exact same spot?"**

- If you mutate `user.name = 'Sam'` and call `setUser(user)`, the old wire and the new wire point at the **same object**—so React checks `oldWire === newWire`, sees `true`, assumes nothing changed, and skips re-rendering!
- When you pass `{ ...user, name: 'Sam' }`, you mint a **fresh object** in memory. React sees two different wires (`false`) and updates the screen.

```mermaid
mindmap
  root((JS and TS Intuition))
    Variables Are Wires
      Reassign moves the wire
      Mutate paints the shared object
      Triple equals checks same target
    Closures Are Backpacks
      Functions carry live wires
      React stale render traps
    Promises Are Buzzers
      Async pauses the function not the tab
      Promise all runs in parallel
    Types Are Venn Sets
      Narrowing shrinks the circle
      Erased before JS runs
    GC Balloon Strings
      Reachable from root stays alive
      Forgotten listeners leak RAM
```

---

## 4. Explore This Folder

<cards cols="2">
<card title="Closures Are Live Backpacks" icon="sparkles" badge="01" href="./01-CLOSURES-ARE-BACKPACKS-NOT-SNAPSHOTS.md">

See why inner functions hold on to outer variables—and how React's infamous "stale closure" bug happens.

</card>
<card title="Promises: The Boba Shop Buzzer" icon="clock" badge="02" href="./02-PROMISES-AND-ASYNC-THE-BOBA-BUZZER-MODEL.md">

Why `forEach(async ...)` fires everything out of order, and when to reach for `Promise.all`.

</card>
<card title="TypeScript Types Are Venn Sets" icon="code" badge="03" href="./03-TYPESCRIPT-TYPES-ARE-VENN-DIAGRAMS-THAT-VANISH.md">

Picture `unknown`, `never`, unions, and narrowing as simple circles—and remember they vanish at runtime.

</card>
<card title="Garbage Collection: Helium Balloons" icon="shield" badge="04" href="./04-GARBAGE-COLLECTION-WHO-IS-HOLDING-THE-BALLOON.md">

Snip reference strings and spot the forgotten timers and event listeners that keep dead memory afloat.

</card>
</cards>

> **One-Line Rule of Thumb**: Before reading any assignment or function call, ask: *"Did we just move a wire, or did we walk down the wire and scribble on a shared object?"*
