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

```mermaid
mindmap
  root((SQL Intuition))
    Filing Cabinet and Diary
      RAM serves hot reads
      WAL survives power plugs
    B Tree Phonebook
      3 hops for 1M rows
      Left to right column rule
    SQL Runs Backwards
      FROM and WHERE run first
      SELECT runs near the end
    The N Plus 1 Van
      50 loops equal 50 trips
      WHERE IN batches into 1 trip
    Row Locks Concert Seat
      FOR UPDATE forms a line
      Version check rejects conflicts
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
