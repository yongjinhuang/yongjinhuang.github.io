# Surprise: SQL Runs `SELECT` Almost Last

> [!TIP]
> **The 5-Second Mental Model**: You *write* SQL starting with `SELECT`, yet the database engine *runs* your query starting at `FROM`! Picture a **row funnel** that grabs tables first, filters rows down, groups buckets, and only paints `SELECT` columns near the very end.

---

## 1. Why `WHERE` Can't See Your `SELECT` Alias

Have you ever written a super clean query like this—only for Postgres or MySQL to yell `column "total" does not exist`?

```sql
SELECT price * qty AS total
FROM order_items
WHERE total > 100; -- ❌ ERROR: column "total" does not exist!
```

Once you know the **true execution order**, that error makes total sense in two seconds: **`WHERE` runs at Step 2, while `SELECT ... AS total` isn't even born until Step 5!**

| Order You **Write** It | Order the Database **Actually Runs** It | What Happens to the Rows? |
| :--- | :--- | :--- |
| `SELECT` | **1. `FROM` / `JOIN`** | Gather and stitch raw tables together |
| `FROM / JOIN` | **2. `WHERE`** | Throw away individual rows that don't match |
| `WHERE` | **3. `GROUP BY`** | Collapse remaining rows into summary buckets |
| `GROUP BY` | **4. `HAVING`** | Throw away whole *buckets* (e.g., `COUNT(*) > 2`) |
| `HAVING` | **5. `SELECT`** | Compute expressions & attach `AS` column nicknames! |
| `ORDER BY` | **6. `ORDER BY`** | Sort the surviving result rows (can use `AS` aliases!) |
| `LIMIT` | **7. `LIMIT` / `OFFSET`** | Slice off just the top $N$ rows |

---

## 2. Interactive SQL Row Funnel: Step Through the Engine!

Click through Steps **1 to 6** below to watch 6 raw order rows shrink as they drop through the database engine's real pipeline!

```html preview title="SQL Execution Funnel — Watch Rows Shrink in True Engine Order"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --amber: #d97706;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --amber: #fbbf24;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --amber: #fbbf24;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .wrap { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .gates { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .g-btn {
    padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-family: ui-monospace, Menlo, monospace;
    font-size: 11.5px; font-weight: 700; cursor: pointer;
  }
  .g-btn.active { border-color: var(--blue); background: rgba(14,165,233,0.15); color: var(--blue); }
  .rows { display: flex; flex-direction: column; gap: 5px; margin-bottom: 11px; min-height: 155px; }
  .row {
    display: flex; justify-content: space-between; padding: 6px 11px; border-radius: 7px;
    background: var(--subtle); border: 1px solid var(--border);
    font-family: ui-monospace, Menlo, monospace; font-size: 12px;
  }
  .note { padding: 10px 12px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; line-height: 1.45; }
</style>
</head>
<body>
<div class="wrap">
  <div class="gates">
    <button type="button" class="g-btn active" data-s="0">1. FROM orders</button>
    <button type="button" class="g-btn" data-s="1">2. WHERE status = 'paid'</button>
    <button type="button" class="g-btn" data-s="2">3. GROUP BY user</button>
    <button type="button" class="g-btn" data-s="3">4. HAVING sum &gt;= 50</button>
    <button type="button" class="g-btn" data-s="4">5. SELECT user, sum AS spend</button>
    <button type="button" class="g-btn" data-s="5">6. ORDER BY spend DESC LIMIT 1</button>
  </div>

  <div class="rows" id="rowsBox"></div>
  <div class="note" id="noteBox"></div>
</div>

<script>
(function() {
  var stages = [
    {
      rows: [
        ["Alice", "status: paid", "$40"],
        ["Bob",   "status: refund", "$90"],
        ["Alice", "status: paid", "$35"],
        ["Cara",  "status: paid", "$20"],
        ["Dan",   "status: paid", "$110"]
      ],
      note: '<strong>Step 1 (FROM):</strong> Pulls raw candidate rows from <code>orders</code>. Zero aliases exist yet!'
    },
    {
      rows: [
        ["Alice", "status: paid", "$40"],
        ["Alice", "status: paid", "$35"],
        ["Cara",  "status: paid", "$20"],
        ["Dan",   "status: paid", "$110"]
      ],
      note: '<strong>Step 2 (WHERE):</strong> Drops Bob\'s refunded row early—before wasting CPU on grouping or sorting!'
    },
    {
      rows: [
        ["Bucket: Alice", "2 rows", "SUM = $75"],
        ["Bucket: Cara",  "1 row",  "SUM = $20"],
        ["Bucket: Dan",   "1 row",  "SUM = $110"]
      ],
      note: '<strong>Step 3 (GROUP BY):</strong> Folds Alice\'s two paid orders into one summary bucket. Individual row columns outside the group are now gone!'
    },
    {
      rows: [
        ["Bucket: Alice", "2 rows", "SUM = $75"],
        ["Bucket: Dan",   "1 row",  "SUM = $110"]
      ],
      note: '<strong>Step 4 (HAVING):</strong> <code>WHERE</code> filters raw rows <em>before</em> grouping; <code>HAVING</code> filters summary buckets <em>after</em> grouping (dropping Cara\'s $20 bucket).'
    },
    {
      rows: [
        ["user: 'Alice'", "", "spend: $75  (Alias born here! ✨)"],
        ["user: 'Dan'",   "", "spend: $110 (Alias born here! ✨)"]
      ],
      note: '<strong>Step 5 (SELECT):</strong> Only NOW does the nickname <code>AS spend</code> come to life!'
    },
    {
      rows: [
        ["🏆 user: 'Dan'", "", "spend: $110"]
      ],
      note: '<strong>Step 6 (ORDER BY + LIMIT):</strong> Because Step 6 runs <em>after</em> Step 5, <code>ORDER BY spend DESC</code> CAN use your <code>spend</code> alias cleanly!'
    }
  ];

  function show(idx) {
    var st = stages[idx];
    document.getElementById("rowsBox").innerHTML = st.rows.map(function(r) {
      return '<div class="row"><span>' + r[0] + '</span><span style="color:var(--muted)">' + r[1] + '</span><strong style="color:var(--green)">' + r[2] + '</strong></div>';
    }).join("");
    document.getElementById("noteBox").innerHTML = st.note;
  }

  document.querySelectorAll("[data-s]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-s]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      show(Number(b.getAttribute("data-s")));
    });
  });
  show(0);
})();
</script>
</body>
</html>
```

---

## 3. Read Complex SQL from the Middle Out

When an AI assistant hands you a 40-line SQL query, **don't read it top-to-bottom**. Read it in the order the database thinks:
1. Jump straight to **`FROM` and `JOIN`** (*"Which tables are on the table, and can a `JOIN` multiply duplicate rows?"*)
2. Check **`WHERE`** (*"How early do we shrink the pile, and is there an index?"*)
3. Check **`GROUP BY`** (*"What does one output row represent now?"*)
4. Glance at **`SELECT` and `ORDER BY`** last!

```mermaid
flowchart LR
  F["1. FROM / JOIN"] --> W["2. WHERE (Row Filter)"]
  W --> G["3. GROUP BY (Buckets)"]
  G --> H["4. HAVING (Bucket Filter)"]
  H --> S["5. SELECT (Aliases Born!)"]
  S --> O["6. ORDER BY & LIMIT"]
```

> **One-Line Rule of Thumb**: `WHERE` filters raw rows before grouping; `HAVING` filters buckets after grouping; and `SELECT` nicknames only work in `ORDER BY` (or an outer `WITH` CTE).
