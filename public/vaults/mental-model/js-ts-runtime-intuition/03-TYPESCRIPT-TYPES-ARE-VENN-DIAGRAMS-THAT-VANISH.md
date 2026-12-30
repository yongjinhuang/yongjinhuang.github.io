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

```html preview title="Why as SomeType Is a Fake ID at the Border"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why as SomeType Is a Fake ID at the Border</title>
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
      --motion-total: 1680ms;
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
      max-width: 1000px;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Mental Model</p>
    <h1>Why as SomeType Is a Fake ID at the Border</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-typescript-types-are-venn-diagram-0-title 03-typescript-types-are-venn-diagram-0-desc">
        <title id="03-typescript-types-are-venn-diagram-0-title">Why as SomeType Is a Fake ID at the Border</title>
        <desc id="03-typescript-types-are-venn-diagram-0-desc">Architecture diagram for 3. Why as SomeType Is a Fake ID at the Border illustrating relationships across Outside World (fetch, JSON.parse), Runtime Check (Zod / typeof), Handle error cleanly, Inside App (TypeScript Venn </desc>
        <defs>
          <pattern id="03-typescript-types-are-venn-diagram-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-typescript-types-are-venn-diagram-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-typescript-types-are-venn-diagram-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-typescript-types-are-venn-diagram-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-typescript-types-are-venn-diagram-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-typescript-types-are-venn-diagram-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 236,148 H 253 Q 256,148 256,151 V 151 Q 256,154 259,154 H 328" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-typescript-types-are-venn-diagram-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 508,139 H 520 Q 528,139 528,131 V 108 Q 528,100 536,100 H 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-typescript-types-are-venn-diagram-0-arrow)"/>
        <path class="dd-line-muted" d="M 508,161 H 536 Q 544,161 544,169 V 184 Q 544,192 552,192 H 600" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-typescript-types-are-venn-diagram-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 236,148 H 253 Q 256,148 256,151 V 151 Q 256,154 259,154 H 328"/>
        <rect class="dd-mask" x="544" y="81" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="576" y="90" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BAD SHAPE</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Outside World (fetch, JSON.parse)">
          <rect class="dd-mask" x="48" y="120" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="142" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Outside World (fetch,</text>
          <text class="dd-txt-ink" x="142" y="160" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">JSON.parse)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Runtime Check (Zod / typeof)">
          <rect class="dd-mask" x="328" y="112" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="328" y="112" width="180" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="336" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="356" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="418" y="154" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Runtime Check (Zod /</text>
          <text class="dd-txt-ink" x="418" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">typeof)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Handle error cleanly, Inside App (TypeScript Venn Circles protect you)">
          <rect class="dd-mask" x="624" y="72" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="72" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="714" y="104" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Handle error cleanly</text>
          <rect class="dd-mask" x="600" y="164" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="164" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="716" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inside App (TypeScript Venn</text>
          <text class="dd-txt-ink" x="716" y="204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Circles protect you)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="920" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

> **One-Line Rule of Thumb**: Never silence an API boundary with `as MyType`—receive external data as `unknown` and narrow the circle with a real runtime check. Next: see how JavaScript cleans up dead memory in [Who Is Holding the Balloon?](./04-GARBAGE-COLLECTION-WHO-IS-HOLDING-THE-BALLOON.md).
