# A Database Is Just Fast Filing Cabinets Plus a Crash Diary

> [!TIP]
> **The 5-Second Mental Model**: Every relational database (`PostgreSQL`, `MySQL`) is just **three everyday pieces** working together: a **Desk Scratchpad** (`RAM Buffer`), a **Sequential Crash Diary** (`Write-Ahead Log`), and **Sorted Filing Cabinets** (`B+ Tree Pages on Disk`).

---

## 1. How Databases Stay Fast *AND* Never Lose Committed Money

Updating sorted filing cabinets all over a hard drive is **slow**. Keeping data only in RAM is **fast**—until someone trips over the power cord and wipes RAM clean!

Databases get the best of both worlds with one clever promise (**Write-Ahead Logging / `WAL`**):
1. Append one tiny line to the end of the **Crash Diary on disk** (`WAL`)—super fast because the disk head never jumps around!
2. Update the hot page on the **RAM Desk** so the very next `SELECT` sees it in `0.1 ms`.
3. Reply **`COMMIT OK`** to the user right away—and lazily tidy up the heavy **Filing Cabinets** in the background later!

---

## 2. Interactive Crash Test: Pull the Power Plug Mid-Flight!

Click **1. Commit $100 Order**, then hit **🔌 2. Pull Server Power Plug!** before the filing cabinet updates—and **⚡ 3. Reboot Postgres** to watch the Crash Diary save your data!

```html preview title="Database Crash Test — RAM Scratchpad + WAL Crash Diary + Disk Cabinets"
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
  .db { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .btns { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.commit { border-color: var(--green); color: var(--green); }
  .btn.crash { border-color: var(--rose); color: var(--rose); }
  .btn.boot { border-color: var(--blue); color: var(--blue); }
  .boxes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
  @media (max-width: 580px) { .boxes { grid-template-columns: 1fr; } }
  .unit {
    padding: 11px; border-radius: 11px; border: 1.5px solid var(--border); background: var(--subtle);
  }
  .unit h4 { font-size: 12px; margin-bottom: 5px; }
  .val { font-family: ui-monospace, Menlo, monospace; font-size: 12px; padding: 6px 8px; border-radius: 7px; background: var(--panel); border: 1px solid var(--border); }
  .msg { padding: 10px 12px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; line-height: 1.45; }
</style>
</head>
<body>
<div class="db">
  <div class="btns">
    <button type="button" class="btn commit" id="btnCommit">1. Commit +$100</button>
    <button type="button" class="btn crash" id="btnCrash">🔌 2. Pull Power Plug!</button>
    <button type="button" class="btn boot" id="btnBoot">⚡ 3. Reboot &amp; Replay Diary</button>
  </div>

  <div class="boxes">
    <div class="unit" id="uRam">
      <h4>⚡ RAM Desk (Volatile)</h4>
      <div class="val" id="vRam">balance = $0</div>
    </div>
    <div class="unit" id="uWal">
      <h4>📓 WAL Crash Diary (Disk)</h4>
      <div class="val" id="vWal">(empty log)</div>
    </div>
    <div class="unit" id="uDisk">
      <h4>🗄️ Filing Cabinet (Disk)</h4>
      <div class="val" id="vDisk">balance = $0</div>
    </div>
  </div>

  <div class="msg" id="msgBox">Click <strong>1. Commit +$100</strong> to see where bytes land first!</div>
</div>

<script>
(function() {
  var committed = false;
  var crashed = false;

  function setView(ram, wal, disk, cRam, cWal, cDisk, note) {
    document.getElementById("vRam").textContent = ram;
    document.getElementById("vWal").textContent = wal;
    document.getElementById("vDisk").textContent = disk;
    document.getElementById("uRam").style.borderColor = cRam;
    document.getElementById("uWal").style.borderColor = cWal;
    document.getElementById("uDisk").style.borderColor = cDisk;
    document.getElementById("msgBox").innerHTML = note;
  }

  document.getElementById("btnCommit").addEventListener("click", function() {
    committed = true; crashed = false;
    setView(
      "balance = $100 (Dirty!)",
      "LSN #1: +$100 [FLUSHED ✓]",
      "balance = $0 (Not flushed yet)",
      "var(--green)", "var(--green)", "var(--amber)",
      '<strong>Instant Commit (2 ms):</strong> Postgres wrote one fast sequential line to the <strong>WAL Crash Diary</strong> and updated <strong>RAM</strong>. Notice the slow Filing Cabinet still says <code>$0</code>—now try pulling the power plug!'
    );
  });

  document.getElementById("btnCrash").addEventListener("click", function() {
    if (!committed) {
      setView("WIPED (Power Off)", "(empty log)", "balance = $0", "var(--rose)", "var(--border)", "var(--border)", "Commit +$100 first so we can test a mid-flight power outage!");
      return;
    }
    crashed = true;
    setView(
      "💥 WIPED! (0 bytes)",
      "LSN #1: +$100 [SURVIVED ✓]",
      "balance = $0 (Stale)",
      "var(--rose)", "var(--green)", "var(--rose)",
      '<strong style="color:var(--rose)">Blackout!</strong> RAM evaporated completely, and the Filing Cabinet still says <code>$0</code>! Did we lose the customer\'s $100? Click <strong>3. Reboot</strong>!'
    );
  });

  document.getElementById("btnBoot").addEventListener("click", function() {
    if (!committed) return;
    crashed = false;
    setView(
      "balance = $100 (Restored!)",
      "LSN #1: Replayed ✓",
      "balance = $100 (Synced ✓)",
      "var(--green)", "var(--blue)", "var(--green)",
      '<strong style="color:var(--green)">Zero Data Lost!</strong> On startup, Postgres read its <strong>WAL Crash Diary</strong>, saw LSN #1 wasn\'t in the Filing Cabinet yet, and replayed <code>+$100</code> automatically!'
    );
  });
})();
</script>
</body>
</html>
```

---

## 3. Explore This Folder

```html preview title="SQL Intuition: Five Database Mental Models"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SQL Intuition: Five Database Mental Models</title>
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
    svg { width: 100%; min-width: 856px; display: block; }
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
    <p class="eyebrow">SQL &amp; DATABASE INTUITION · HIERARCHY</p>
    <h1>SQL Intuition: Five Database Mental Models</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 856 616" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="sql-intuition-tree-title sql-intuition-tree-desc">
        <title id="sql-intuition-tree-title">SQL Intuition: Five Database Mental Models</title>
        <desc id="sql-intuition-tree-desc">Hierarchy mapping SQL Intuition into five database mental models and ten core takeaways.</desc>
        <defs>
          <pattern id="sql-intuition-tree-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="sql-intuition-tree-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="sql-intuition-tree-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="sql-intuition-tree-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="sql-intuition-tree-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#sql-intuition-tree-dots)" opacity="0.55"/>
<text class="dd-txt-soft" x="130" y="24" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">ROOT CONCEPT</text>
<text class="dd-txt-soft" x="398" y="24" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">MENTAL MODELS</text>
<text class="dd-txt-soft" x="696" y="24" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CORE TAKEAWAYS</text>
<line class="dd-line-muted" x1="236" y1="292" x2="264" y2="292" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="264" y1="84" x2="264" y2="500" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="264" y1="84" x2="288" y2="84" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="504" y1="84" x2="532" y2="84" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="60" x2="532" y2="108" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="60" x2="556" y2="60" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="532" y1="108" x2="556" y2="108" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="264" y1="188" x2="288" y2="188" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="504" y1="188" x2="532" y2="188" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="164" x2="532" y2="212" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="164" x2="556" y2="164" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="532" y1="212" x2="556" y2="212" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="264" y1="292" x2="288" y2="292" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="504" y1="292" x2="532" y2="292" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="268" x2="532" y2="316" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="268" x2="556" y2="268" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="532" y1="316" x2="556" y2="316" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="264" y1="396" x2="288" y2="396" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="504" y1="396" x2="532" y2="396" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="372" x2="532" y2="420" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="372" x2="556" y2="372" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="532" y1="420" x2="556" y2="420" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="264" y1="500" x2="288" y2="500" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="504" y1="500" x2="532" y2="500" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="476" x2="532" y2="524" stroke="#4f5d75" stroke-width="1"/>
<line class="dd-line-muted" x1="532" y1="476" x2="556" y2="476" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<line class="dd-line-muted" x1="532" y1="524" x2="556" y2="524" stroke="#4f5d75" stroke-width="1" marker-end="url(#sql-intuition-tree-arrow)"/>
<rect class="dd-mask" x="24" y="260" width="212" height="64" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-focal" x="24" y="260" width="212" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
<rect class="dd-tag-focal" x="192" y="268" width="36" height="12" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
<text class="dd-txt-accent" x="210" y="277" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">ROOT</text>
<text class="dd-txt-ink" x="130" y="294" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">SQL Intuition</text>
<text class="dd-txt-muted" x="130" y="310" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">5 core database models</text>
<rect class="dd-mask" x="292" y="60" width="212" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="292" y="60" width="212" height="48" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="468" y="68" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="482" y="77" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">01</text>
<text class="dd-txt-ink" x="398" y="96" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Filing Cabinet &amp; Diary</text>
<rect class="dd-mask" x="560" y="40" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="40" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="64" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">RAM serves hot reads</text>
<rect class="dd-mask" x="560" y="88" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="88" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="112" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">WAL survives power plugs</text>
<rect class="dd-mask" x="292" y="164" width="212" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="292" y="164" width="212" height="48" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="468" y="172" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="482" y="181" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">02</text>
<text class="dd-txt-ink" x="398" y="200" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">B-Tree Phonebook</text>
<rect class="dd-mask" x="560" y="144" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="144" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="168" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">3 hops for 1M rows</text>
<rect class="dd-mask" x="560" y="192" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="192" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="216" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Left-to-right column rule</text>
<rect class="dd-mask" x="292" y="268" width="212" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="292" y="268" width="212" height="48" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="468" y="276" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="482" y="285" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">03</text>
<text class="dd-txt-ink" x="398" y="304" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">SQL Runs Backwards</text>
<rect class="dd-mask" x="560" y="248" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="248" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="272" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">FROM &amp; WHERE run first</text>
<rect class="dd-mask" x="560" y="296" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="296" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="320" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">SELECT runs near the end</text>
<rect class="dd-mask" x="292" y="372" width="212" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="292" y="372" width="212" height="48" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="468" y="380" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="482" y="389" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">04</text>
<text class="dd-txt-ink" x="398" y="408" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">The N+1 Van</text>
<rect class="dd-mask" x="560" y="352" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="352" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="376" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">50 loops equal 50 trips</text>
<rect class="dd-mask" x="560" y="400" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="400" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="424" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">WHERE IN batches into 1 trip</text>
<rect class="dd-mask" x="292" y="476" width="212" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="292" y="476" width="212" height="48" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="468" y="484" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="482" y="493" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">05</text>
<text class="dd-txt-ink" x="398" y="512" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Row Locks: Concert Seat</text>
<rect class="dd-mask" x="560" y="456" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="456" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="480" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">FOR UPDATE forms a line</text>
<rect class="dd-mask" x="560" y="504" width="272" height="40" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="560" y="504" width="272" height="40" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="696" y="528" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Version check rejects conflicts</text>
<line class="dd-rule" x1="24" y1="568" x2="832" y2="568" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<text class="dd-txt-soft" x="24" y="588" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
<rect class="dd-box-focal" x="92" y="580" width="16" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
<text class="dd-txt-muted" x="116" y="588" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Root topic</text>
<rect class="dd-box-backend" x="200" y="580" width="16" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
<text class="dd-txt-muted" x="224" y="588" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Folder chapter (01–05)</text>
<rect class="dd-box-external" x="372" y="580" width="16" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-muted" x="396" y="588" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Key mechanism leaf</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

<cards cols="2">
<card title="B-Tree Indexes: The Phonebook Trick" icon="book" badge="01" href="./01-B-TREE-INDEXES-THE-PHONEBOOK-TAB-TRICK.md">

Why 1,000,000 rows take only 3 hops—and why `(country, created_at)` is useless when you filter only by `created_at`.

</card>
<card title="SQL Runs Backwards" icon="code" badge="02" href="./02-SQL-RUNS-BACKWARDS-FROM-HOW-YOU-WRITE-IT.md">

Why `WHERE` cannot read your `SELECT` aliases, and how rows shrink through the execution funnel.

</card>
<card title="The N+1 Grocery Trip Trap" icon="bolt" badge="03" href="./03-THE-N-PLUS-ONE-GROCERY-TRIP-TRAP.md">

Spot the innocent 4-line `for` loop in AI-generated endpoints that hammers your database 100 times per click.

</card>
<card title="Transactions & The Last Concert Seat" icon="shield" badge="04" href="./04-TRANSACTIONS-AND-ROW-LOCKS-THE-LAST-CONCERT-SEAT.md">

Stop double-selling the last ticket when two users click Buy at the exact same millisecond.

</card>
</cards>
