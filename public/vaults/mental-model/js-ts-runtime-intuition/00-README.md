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

```html preview title="JS and TS Mental Models: Five Core Metaphors"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JS and TS Mental Models: Five Core Metaphors</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 1000px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">JAVASCRIPT &amp; TYPESCRIPT · RUNTIME INTUITION</p>
    <h1>JS and TS Mental Models: Five Core Metaphors</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 672" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="js-ts-runtime-intuition-tree-title js-ts-runtime-intuition-tree-desc">
        <title id="js-ts-runtime-intuition-tree-title">JS and TS Mental Models: Five Core Metaphors</title>
        <desc id="js-ts-runtime-intuition-tree-desc">Hierarchy decomposing JavaScript and TypeScript runtime intuition into five metaphors—Wires, Backpacks, Buzzers, Venn Sets, and Balloon Strings—with eleven runtime rules.</desc>
        <defs>
          <pattern id="js-ts-runtime-intuition-tree-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="js-ts-runtime-intuition-tree-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="js-ts-runtime-intuition-tree-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="js-ts-runtime-intuition-tree-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="js-ts-runtime-intuition-tree-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#js-ts-runtime-intuition-tree-dots)" opacity="0.55"/>
        <text class="dd-txt-soft" x="28" y="18" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.12em" fill="#5a6580">ROOT MODEL</text>
        <text class="dd-txt-soft" x="268" y="18" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.12em" fill="#5a6580">FIVE MENTAL MODELS</text>
        <text class="dd-txt-soft" x="548" y="18" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.12em" fill="#5a6580">RUNTIME CONSEQUENCES (11)</text>
        <line class="dd-line-muted" x1="212" y1="328" x2="240" y2="328" stroke="#4f5d75" stroke-width="1.2"/>
        <line class="dd-line-muted" x1="240" y1="100" x2="240" y2="556" stroke="#4f5d75" stroke-width="1.2"/>
        <line class="dd-line-muted" x1="240" y1="100" x2="266" y2="100" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="240" y1="232" x2="266" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="240" y1="340" x2="266" y2="340" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="240" y1="448" x2="266" y2="448" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="240" y1="556" x2="266" y2="556" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="100" x2="520" y2="100" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="52" x2="520" y2="148" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="52" x2="546" y2="52" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="100" x2="546" y2="100" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="148" x2="546" y2="148" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="232" x2="520" y2="232" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="208" x2="520" y2="256" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="208" x2="546" y2="208" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="256" x2="546" y2="256" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="340" x2="520" y2="340" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="316" x2="520" y2="364" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="316" x2="546" y2="316" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="364" x2="546" y2="364" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="448" x2="520" y2="448" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="424" x2="520" y2="472" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="424" x2="546" y2="424" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="472" x2="546" y2="472" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="556" x2="520" y2="556" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="532" x2="520" y2="580" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="532" x2="546" y2="532" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="580" x2="546" y2="580" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#js-ts-runtime-intuition-tree-arrow)"/>
        <rect class="dd-mask" x="28" y="296" width="184" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="28" y="296" width="184" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-tag-focal" x="40" y="306" width="40" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
        <text class="dd-txt-accent" x="60.0" y="316" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#bf4520">CORE</text>
        <text class="dd-txt-accent" x="40" y="338" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#bf4520">JS &amp; TS Intuition</text>
        <text class="dd-txt-muted" x="40" y="352" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">5 RUNTIME MODELS</text>
        <rect class="dd-mask" x="268" y="68" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="68" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="78" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
        <text class="dd-txt-ink" x="294.0" y="88" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#2d3142">01</text>
        <text class="dd-txt-ink" x="280" y="110" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Variables Are Wires</text>
        <text class="dd-txt-muted" x="280" y="124" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">REFERENCES</text>
        <rect class="dd-mask" x="548" y="32" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="32" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="56" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Reassign moves the wire to a new slot</text>
        <rect class="dd-mask" x="548" y="80" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="80" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="104" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Mutate paints the shared object in place</text>
        <rect class="dd-mask" x="548" y="128" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="128" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="152" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Triple equals (===) checks same target</text>
        <rect class="dd-mask" x="268" y="200" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="200" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="210" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
        <text class="dd-txt-ink" x="294.0" y="220" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#2d3142">02</text>
        <text class="dd-txt-ink" x="280" y="242" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Closures Are Backpacks</text>
        <text class="dd-txt-muted" x="280" y="256" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">LEXICAL SCOPE</text>
        <rect class="dd-mask" x="548" y="188" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="188" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="212" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Functions carry live variable wires</text>
        <rect class="dd-mask" x="548" y="236" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="236" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="260" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Explains React stale render traps</text>
        <rect class="dd-mask" x="268" y="308" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="308" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="318" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
        <text class="dd-txt-ink" x="294.0" y="328" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#2d3142">03</text>
        <text class="dd-txt-ink" x="280" y="350" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Promises Are Buzzers</text>
        <text class="dd-txt-muted" x="280" y="364" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">EVENT LOOP</text>
        <rect class="dd-mask" x="548" y="296" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="296" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="320" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Async pauses the function, not the tab</text>
        <rect class="dd-mask" x="548" y="344" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="344" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="368" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Promise.all runs independent tasks in parallel</text>
        <rect class="dd-mask" x="268" y="416" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="416" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="426" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
        <text class="dd-txt-ink" x="294.0" y="436" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#2d3142">04</text>
        <text class="dd-txt-ink" x="280" y="458" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Types Are Venn Sets</text>
        <text class="dd-txt-muted" x="280" y="472" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">STATIC SETS</text>
        <rect class="dd-mask" x="548" y="404" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="404" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="428" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Type narrowing shrinks the value circle</text>
        <rect class="dd-mask" x="548" y="452" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="452" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="476" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Erased completely before JS executes</text>
        <rect class="dd-mask" x="268" y="524" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="524" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="534" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
        <text class="dd-txt-ink" x="294.0" y="544" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#2d3142">05</text>
        <text class="dd-txt-ink" x="280" y="566" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">GC Balloon Strings</text>
        <text class="dd-txt-muted" x="280" y="580" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">MEMORY</text>
        <rect class="dd-mask" x="548" y="512" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="512" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="536" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Reachable from GC root stays alive</text>
        <rect class="dd-mask" x="548" y="560" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="560" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="584" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Forgotten event listeners leak RAM</text>
        <line class="dd-rule" x1="24" y1="624" x2="976" y2="624" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="644" fill="#5a6580" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
        <rect class="dd-box-focal" x="92" y="635" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="114" y="644" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Root runtime map</text>
        <rect class="dd-box-backend" x="226" y="635" width="16" height="12" rx="3" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="248" y="644" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Mental model metaphor</text>
        <rect class="dd-box-store" x="388" y="635" width="16" height="12" rx="3" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="410" y="644" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Concrete runtime behavior</text>
      </svg>
    </div>
  </div>
</body>
</html>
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
