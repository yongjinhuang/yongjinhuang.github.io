# TypeScript Types Are Venn Diagrams That Disappear at Runtime

> [!TIP]
> **The 5-Second Mental Model**: A TypeScript type is just a **circle drawn around allowed values**—and the instant your code compiles to JavaScript, every single circle vanishes into thin air.

---

## 1. Picture Every Type as a Circle of Values

Stop memorizing TypeScript syntax rules. Draw circles instead:
- **`never`** = an **empty circle** (zero values live inside; if code reaches `never`, that case is impossible).
- **`'draft' | 'paid'`** = a tiny circle holding **only two strings**.
- **`string`** = a huge circle holding every string on Earth.
- **`unknown`** = the **entire universe** (safe! You must check what's inside before touching it).
- **`any`** = **turning off the security cameras** (lets bugs slip through silently).

And here is the #1 beginner surprise with objects:
- **`A | B` (Union)** = a wider circle (values from circle `A` **plus** values from circle `B`).
- **`A & B` (Intersection)** = the **overlap** where a value satisfies **both** `A` and `B` at the same time (so `{ name: string } & { age: number }` requires *both* properties!).

---

## 2. Interactive Venn Playground + The "Runtime Eraser"

Switch across the Venn circles below, then hit **Compile to Browser JS (Erase Types!)** to see why `as User` never protects you against bad API data!

```html preview title="TypeScript Venn Circles & The Runtime Type Eraser"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --violet: #7c3aed; --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --violet: #a78bfa; --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --violet: #a78bfa; --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .wrap { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .btn {
    padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); color: var(--blue); }
  .btn.erase { border-color: var(--rose); color: var(--rose); margin-left: auto; }
  .stage { display: grid; grid-template-columns: 1.1fr 1fr; gap: 12px; align-items: center; }
  @media (max-width: 600px) { .stage { grid-template-columns: 1fr; } }
  svg { width: 100%; height: auto; display: block; background: var(--subtle); border-radius: 12px; border: 1px solid var(--border); }
  .code-card {
    padding: 12px; border-radius: 12px; background: var(--subtle); border: 1px solid var(--border);
    font-family: ui-monospace, Menlo, monospace; font-size: 12px; line-height: 1.55;
  }
  .ghost { transition: opacity 0.35s ease; }
  .erased .ghost { opacity: 0.08; text-decoration: line-through; }
  .note { margin-top: 10px; font-size: 12.5px; color: var(--muted); line-height: 1.45; }
</style>
</head>
<body>
<div class="wrap" id="rootWrap">
  <div class="tabs">
    <button type="button" class="btn active" data-mode="union">A | B (Union)</button>
    <button type="button" class="btn" data-mode="inter">A &amp; B (Overlap)</button>
    <button type="button" class="btn" data-mode="narrow">if-check Narrowing</button>
    <button type="button" class="btn erase" id="eraseBtn">🧹 Compile to JS (Erase Types!)</button>
  </div>

  <div class="stage">
    <svg viewBox="0 0 340 200" aria-label="Venn diagram of TypeScript types">
      <g class="ghost" id="vennCircles">
        <circle id="cLeft" cx="132" cy="102" r="62" fill="rgba(14,165,233,0.22)" stroke="var(--blue)" stroke-width="2.2" />
        <circle id="cRight" cx="208" cy="102" r="62" fill="rgba(16,185,129,0.22)" stroke="var(--green)" stroke-width="2.2" />
        <path id="overlap" d="M 170 52 A 62 62 0 0 1 170 152 A 62 62 0 0 1 170 52 Z" fill="rgba(124,58,237,0.45)" opacity="0" />
        <text x="104" y="106" font-size="11.5" font-weight="700" text-anchor="middle" fill="var(--ink)">HasName</text>
        <text x="236" y="106" font-size="11.5" font-weight="700" text-anchor="middle" fill="var(--ink)">HasEmail</text>
      </g>
      <text id="svgCaption" x="170" y="24" font-size="11.5" font-weight="800" text-anchor="middle" fill="var(--blue)">Union: Either circle (or both) is valid</text>
    </svg>

    <div>
      <div class="code-card" id="codeBox">
        <div>const res = await fetch("/api/user");</div>
        <div>const user = (await res.json()) <span class="ghost" style="color:var(--rose);font-weight:700">as HasName</span>;</div>
        <div>console.log(user.name.toUpperCase());</div>
      </div>
      <p class="note" id="noteText">
        <strong>Watch out for <code>as</code>:</strong> Writing <code>as HasName</code> tells TypeScript "trust me bro." Click <strong>Erase Types!</strong> above to see what actually ships to Chrome.
      </p>
    </div>
  </div>
</div>

<script>
(function() {
  var erased = false;
  var wrap = document.getElementById("rootWrap");
  var cLeft = document.getElementById("cLeft");
  var cRight = document.getElementById("cRight");
  var overlap = document.getElementById("overlap");
  var svgCap = document.getElementById("svgCaption");
  var note = document.getElementById("noteText");

  var modes = {
    union: function() {
      cLeft.setAttribute("opacity", "1");
      cRight.setAttribute("opacity", "1");
      overlap.setAttribute("opacity", "0");
      svgCap.textContent = "Union (A | B): Everything inside either circle";
      note.innerHTML = '<strong>Union (<code>A | B</code>):</strong> Only properties guaranteed in <em>both</em> circles can be accessed before checking which circle you are in.';
    },
    inter: function() {
      cLeft.setAttribute("opacity", "0.28");
      cRight.setAttribute("opacity", "0.28");
      overlap.setAttribute("opacity", "1");
      svgCap.textContent = "Intersection (A & B): Only the center overlap!";
      note.innerHTML = '<strong>Intersection (<code>A &amp; B</code>):</strong> Shrinks the allowed set to objects that have <code>name</code> <em>AND</em> <code>email</code> at the same time.';
    },
    narrow: function() {
      cLeft.setAttribute("opacity", "1");
      cRight.setAttribute("opacity", "0.15");
      overlap.setAttribute("opacity", "0");
      svgCap.textContent = 'Narrowing: if ("name" in x) zooms into left circle';
      note.innerHTML = '<strong>Type Narrowing:</strong> Every <code>if (typeof x === "string")</code> or Zod check slices away impossible circles until one safe circle remains.';
    }
  };

  document.querySelectorAll("[data-mode]").forEach(function(btn) {
    btn.addEventListener("click", function() {
      erased = false;
      wrap.classList.remove("erased");
      document.querySelectorAll("[data-mode]").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      modes[btn.getAttribute("data-mode")]();
    });
  });

  document.getElementById("eraseBtn").addEventListener("click", function() {
    erased = !erased;
    wrap.classList.toggle("erased", erased);
    if (erased) {
      svgCap.textContent = "POOF! At runtime in Chrome, ZERO types exist!";
      note.innerHTML = '<strong style="color:var(--rose)">Aha!</strong> Look at the code box: <code>as HasName</code> vanished completely! If the server returned <code>{}</code>, <code>user.name.toUpperCase()</code> crashes in production. Validate external JSON with Zod instead!';
    } else {
      svgCap.textContent = "Types restored in your editor";
    }
  });
})();
</script>
</body>
</html>
```

---

## 3. Why `as SomeType` Is a Fake ID at the Border

AI coding agents love silencing red squiggly lines by slapping `as User` onto `await res.json()` or `JSON.parse()`.

Keep this boundary rule in your back pocket:
- **Inside your own code**: TypeScript's Venn circles keep you honest for free.
- **At the outside border** (API responses, `localStorage`, URL params, webhook payloads): TypeScript circles have **already evaporated**. You need a real runtime bouncer (like `Zod` or an `if` check) to inspect the actual JavaScript object before letting it inside.

```mermaid
flowchart LR
  API["Outside World (fetch, JSON.parse)"] -->|"Type: unknown"| Guard{"Runtime Check (Zod / typeof)"}
  Guard -->|"Bad shape"| Reject["Handle error cleanly"]
  Guard -->|"Verified!"| Safe["Inside App (TypeScript Venn Circles protect you)"]
```

> **One-Line Rule of Thumb**: Never silence an API boundary with `as MyType`—receive external data as `unknown` and narrow the circle with a real runtime check. Next: see how JavaScript cleans up dead memory in [Who Is Holding the Balloon?](./04-GARBAGE-COLLECTION-WHO-IS-HOLDING-THE-BALLOON.md).
