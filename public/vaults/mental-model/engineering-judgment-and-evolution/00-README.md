# Chesterton’s Fence: Never Delete Weird Old Code Until You Know What Monster It Blocks

> [!IMPORTANT]
> **The 5-Second Mental Model**: If you walk through the woods and see a strange fence across a road, **don't tear it down just because *you* can't see why it's there**. First find out *why* someone spent a Saturday building it—only then are you allowed to touch it!

---

## 1. "Ugly" Production Code Is Usually Scar Tissue

AI coding assistants love "cleaning up" strange 5-line `if` checks during refactors because those lines look redundant on the surface:

```ts
// Looks silly... why wait 50ms and normalize NFC Unicode here?!
const cleanName = rawFilename.normalize('NFC');
```

Delete that "silly" line without checking `git log -S`, and Friday afternoon explodes: **macOS Safari uploads filenames in decomposed `NFD` Unicode (`e` + `´`), breaking S3 signature matching for every French and Vietnamese customer!**

That weird `if` statement wasn't written for fun—it is **scar tissue from a 2 AM production fire**.

---

## 2. Interactive Simulator: Tear Down the Fence vs Run `git blame`!

Inspect three real-world "weird lines" below—try **🪓 Delete Immediately ("Clean Code!")** vs **🔍 Check `git log -S` First**!

```html preview title="Chesterton's Fence — What Happens When You Delete 'Weird' Old Guards?"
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
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .btn {
    padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); color: var(--blue); }
  .snippet {
    font-family: ui-monospace, Menlo, monospace; font-size: 12px; padding: 10px 12px;
    border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); margin-bottom: 10px;
  }
  .actions { display: flex; gap: 7px; flex-wrap: wrap; margin-bottom: 10px; }
  .btn.axe { border-color: var(--rose); color: var(--rose); }
  .btn.lens { border-color: var(--green); color: var(--green); }
  .outcome { padding: 11px 13px; border-radius: 10px; background: var(--subtle); border: 1.5px solid var(--border); font-size: 12.5px; line-height: 1.48; }
</style>
</head>
<body>
<div class="card">
  <div class="tabs">
    <button type="button" class="btn active" data-f="0">Fence #1: Weird IME Check</button>
    <button type="button" class="btn" data-f="1">Fence #2: Random 0–4s Delay</button>
    <button type="button" class="btn" data-f="2">Fence #3: Old IE11 Polyfill</button>
  </div>

  <div class="snippet" id="codeBox"></div>

  <div class="actions">
    <button type="button" class="btn axe" id="axeBtn">🪓 Rip It Out Now!</button>
    <button type="button" class="btn lens" id="lensBtn">🔍 Run git log -S First</button>
  </div>

  <div class="outcome" id="outBox">Pick an action above!</div>
</div>

<script>
(function() {
  var cur = 0;
  var fences = [
    {
      code: 'if (e.key === "Enter" && !e.nativeEvent.isComposing) submitChat();',
      axe: '🚨 <strong>Monster Unleashed!</strong> Every Chinese &amp; Japanese user pressing <code>Enter</code> to confirm Pinyin/Kana characters now accidentally fires half-typed chat messages!',
      lens: '✅ <strong>Commit 8a2f19 (2025):</strong> <em>"Fix CJK IME composition Enter bug."</em> Glad we checked—keep this fence AND add a 1-line comment so nobody deletes it!'
    },
    {
      code: 'await sleep(Math.random() * 4000); // before refreshing cache',
      axe: '🚨 <strong>Monster Unleashed!</strong> At midnight when the daily cache expires, 20,000 clients now slam Postgres at the exact same millisecond (Thundering Herd outage)!',
      lens: '✅ <strong>Commit 41c9b0:</strong> <em>"Add jitter to prevent midnight cache stampede."</em> Looks slow in unit tests, saves production every night!'
    },
    {
      code: 'if (window.navigator.userAgent.includes("Trident/7.0")) loadIE11Shim();',
      axe: '🎲 <strong>Lucky Guess (This Time):</strong> Nothing broke, though ripping out code blindly is playing Russian roulette.',
      lens: '✅ <strong>Safe Removal!</strong> <code>git log</code> shows this guarded IE11 in 2019, and analytics confirms <code>0</code> IE11 sessions in the last 18 months. Now you have the right to delete it cleanly!'
    }
  ];

  function select(i) {
    cur = i;
    document.getElementById("codeBox").textContent = fences[i].code;
    var o = document.getElementById("outBox");
    o.style.borderColor = "var(--border)";
    o.innerHTML = "Should we rip this weird line out or check its history first?";
  }

  document.querySelectorAll("[data-f]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-f]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      select(Number(b.getAttribute("data-f")));
    });
  });

  document.getElementById("axeBtn").addEventListener("click", function() {
    var o = document.getElementById("outBox");
    o.style.borderColor = "var(--rose)";
    o.innerHTML = fences[cur].axe;
  });

  document.getElementById("lensBtn").addEventListener("click", function() {
    var o = document.getElementById("outBox");
    o.style.borderColor = "var(--green)";
    o.innerHTML = fences[cur].lens;
  });

  select(0);
})();
</script>
</body>
</html>
```

---

## 3. Explore This Folder

```html preview title="Engineering Judgment: Five Core Principles"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Engineering Judgment: Five Core Principles</title>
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
    <p class="eyebrow">MENTAL MODEL · ENGINEERING JUDGMENT</p>
    <h1>Engineering Judgment: Five Core Principles</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 616" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="eng-judgment-tree-title eng-judgment-tree-desc">
        <title id="eng-judgment-tree-title">Engineering Judgment: Five Core Principles</title>
        <desc id="eng-judgment-tree-desc">Hierarchy mapping Engineering Judgment into five mental models and ten concrete engineering heuristics.</desc>
        <defs>
          <pattern id="eng-judgment-tree-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="eng-judgment-tree-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="eng-judgment-tree-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="eng-judgment-tree-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="eng-judgment-tree-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#eng-judgment-tree-dots)" opacity="0.55"/>
        <text class="dd-txt-soft" x="28" y="18" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.12em" fill="#5a6580">ROOT DISCIPLINE</text>
        <text class="dd-txt-soft" x="268" y="18" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.12em" fill="#5a6580">MENTAL MODELS (5)</text>
        <text class="dd-txt-soft" x="548" y="18" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.12em" fill="#5a6580">FIELD HEURISTICS (10)</text>
        <line class="dd-line-muted" x1="212" y1="288" x2="240" y2="288" stroke="#4f5d75" stroke-width="1.2"/>
        <line class="dd-line-muted" x1="240" y1="72" x2="240" y2="504" stroke="#4f5d75" stroke-width="1.2"/>
        <line class="dd-line-muted" x1="240" y1="72" x2="266" y2="72" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="240" y1="180" x2="266" y2="180" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="240" y1="288" x2="266" y2="288" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="240" y1="396" x2="266" y2="396" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="240" y1="504" x2="266" y2="504" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="72" x2="520" y2="72" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="48" x2="520" y2="96" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="48" x2="546" y2="48" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="96" x2="546" y2="96" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="180" x2="520" y2="180" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="156" x2="520" y2="204" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="156" x2="546" y2="156" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="204" x2="546" y2="204" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="288" x2="520" y2="288" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="264" x2="520" y2="312" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="264" x2="546" y2="264" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="312" x2="546" y2="312" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="396" x2="520" y2="396" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="372" x2="520" y2="420" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="372" x2="546" y2="372" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="420" x2="546" y2="420" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="496" y1="504" x2="520" y2="504" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="480" x2="520" y2="528" stroke="#4f5d75" stroke-width="1.1"/>
        <line class="dd-line-muted" x1="520" y1="480" x2="546" y2="480" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <line class="dd-line-muted" x1="520" y1="528" x2="546" y2="528" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#eng-judgment-tree-arrow)"/>
        <rect class="dd-mask" x="28" y="256" width="184" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="28" y="256" width="184" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-tag-focal" x="40" y="266" width="40" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
        <text class="dd-txt-accent" x="60.0" y="276" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#bf4520">CORE</text>
        <text class="dd-txt-ink" x="40" y="298" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Engineering Judgment</text>
        <text class="dd-txt-muted" x="40" y="312" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">5 CORE PRINCIPLES</text>
        <rect class="dd-mask" x="268" y="40" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="40" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="50" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="294.0" y="60" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">01</text>
        <text class="dd-txt-ink" x="280" y="82" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Chesterton&#x27;s Fence</text>
        <text class="dd-txt-muted" x="280" y="96" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">LEGACY CONTEXT</text>
        <rect class="dd-mask" x="548" y="28" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="28" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="52" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Read git blame before deleting old code</text>
        <rect class="dd-mask" x="548" y="76" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="76" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="100" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Write WHY in comments, not WHAT</text>
        <rect class="dd-mask" x="268" y="148" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="148" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="158" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="294.0" y="168" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">02</text>
        <text class="dd-txt-ink" x="280" y="190" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Gall&#x27;s Law</text>
        <text class="dd-txt-muted" x="280" y="204" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">INCREMENTALISM</text>
        <rect class="dd-mask" x="548" y="136" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="136" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="160" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Start with a working skateboard first</text>
        <rect class="dd-mask" x="548" y="184" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="184" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="208" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Big-bang rewrites stall out in flight</text>
        <rect class="dd-mask" x="268" y="256" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="256" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="266" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="294.0" y="276" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">03</text>
        <text class="dd-txt-ink" x="280" y="298" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Wrong Abstraction</text>
        <text class="dd-txt-muted" x="280" y="312" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">DUPLICATION &gt; BAD DRY</text>
        <rect class="dd-mask" x="548" y="244" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="244" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="268" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Three copies beat nine boolean props</text>
        <rect class="dd-mask" x="548" y="292" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="292" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="316" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Inline back and split along clean seams</text>
        <rect class="dd-mask" x="268" y="364" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="364" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="374" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="294.0" y="384" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">04</text>
        <text class="dd-txt-ink" x="280" y="406" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">One-Way vs Two-Way</text>
        <text class="dd-txt-muted" x="280" y="420" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">REVERSIBILITY</text>
        <rect class="dd-mask" x="548" y="352" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="352" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="376" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Move fast on reversible two-way choices</text>
        <rect class="dd-mask" x="548" y="400" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="400" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="424" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Slow down on public schemas and APIs</text>
        <rect class="dd-mask" x="268" y="472" width="228" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="472" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="280" y="482" width="28" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="294.0" y="492" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">05</text>
        <text class="dd-txt-ink" x="280" y="514" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Binary Search Debug</text>
        <text class="dd-txt-muted" x="280" y="528" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.05em" fill="#4f5d75">ISOLATION</text>
        <rect class="dd-mask" x="548" y="460" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="460" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="484" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Cut the failing pipeline cleanly in half</text>
        <rect class="dd-mask" x="548" y="508" width="424" height="40" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="548" y="508" width="424" height="40" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="562" y="532" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Change exactly one variable at a time</text>
        <line class="dd-rule" x1="28" y1="568" x2="972" y2="568" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="28" y="592" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-focal" x="100" y="582" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="124" y="592" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Root discipline</text>
        <rect class="dd-box-backend" x="240" y="582" width="16" height="12" rx="3" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="264" y="592" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Mental model</text>
        <rect class="dd-box-store" x="380" y="582" width="16" height="12" rx="3" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="404" y="592" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Actionable heuristic</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

<cards cols="2">
<card title="Gall’s Law: Start With a Skateboard" icon="rocket" badge="01" href="./01-GALLS-LAW-EVERY-WORKING-COMPLEX-SYSTEM-GREW-FROM-A-SKETCHBOOK.md">

Why 6-month "V2 from scratch" rewrites almost always fail—and how thin end-to-end slices win.

</card>
<card title="Duplication vs The Wrong Abstraction" icon="code" badge="02" href="./02-WRONG-ABSTRACTION-VS-HEALTHY-DUPLICATION.md">

Watch a clean component turn into a 9-prop Franken-monster when DRY is pushed too early.

</card>
<card title="One-Way vs Two-Way Doors" icon="bolt" badge="03" href="./03-ONE-WAY-DOORS-VS-TWO-WAY-DOORS-DECIDING-AT-HIGH-SPEED.md">

How senior engineers ship 10x faster by saving heavy meetings strictly for wet-concrete decisions.

</card>
<card title="Binary-Search Any Bug in 3 Cuts" icon="beaker" badge="04" href="./04-DEBUGGING-LIKE-A-DETECTIVE-BINARY-SEARCH-NOT-RANDOM-POKING.md">

Play the 8-stage clogged pipe detective game and stop debugging by random guesswork.

</card>
</cards>
