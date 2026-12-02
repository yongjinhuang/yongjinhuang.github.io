# Why One Missing Index Turns 2ms into 12 Seconds

> [!TIP]
> **The 5-Second Mental Model**: A table **without an index** is a giant notebook sorted in random order—finding `"Tanaka"` means reading every single line from page 1 to page 5,000 (**Full Table Scan**). A **B+ Tree Index** is a **sorted phonebook with letter tabs**—3 quick finger jumps land on the exact row!

---

## 1. The Left-to-Right Phonebook Rule (Composite Indexes)

Suppose you create one combined index on two columns:
```sql
CREATE INDEX idx_orders_country_date ON orders (country, created_at);
```

Picture a physical phonebook sorted **first by `country`**, and **within each country by `created_at`**:
- ✅ **`WHERE country = 'JP' AND created_at >= '2026-12-01'`** $\to$ Jump to the `'JP'` section, then jump straight to December! (**Blazing fast!**)
- ✅ **`WHERE country = 'JP'`** $\to$ Jump straight to the `'JP'` section! (**Blazing fast!**)
- ❌ **`WHERE created_at >= '2026-12-01'`** (without `country`!) $\to$ **Useless!** December dates are scattered inside `'AU'`, `'BR'`, `'CA'`, `'JP'`, `'US'`... just like a phonebook sorted by `(Last Name, First Name)` can't help you find everyone named `"Alice"`!

---

## 2. Interactive Phonebook Hopper: Test 3 Queries on 1,000,000 Rows

Click each `WHERE` clause below against `INDEX (country, created_at)` to watch how many disk pages Postgres touches!

```html preview title="B+ Tree Phonebook Hopper — Composite Index Left-to-Right Rule"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .badge { font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; color: var(--blue); margin-bottom: 8px; display: block; font-weight: 700; }
  .queries { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
  .q-btn {
    text-align: left; padding: 8px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-family: ui-monospace, Menlo, monospace;
    font-size: 12px; cursor: pointer;
  }
  .q-btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); font-weight: 700; }
  .metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 11px; }
  .m { padding: 9px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); text-align: center; }
  .m span { display: block; font-size: 10.5px; color: var(--muted); text-transform: uppercase; font-weight: 700; }
  .m strong { font-family: ui-monospace, Menlo, monospace; font-size: 16px; margin-top: 2px; display: block; }
  .explain { padding: 10px 12px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; line-height: 1.45; }
</style>
</head>
<body>
<div class="card">
  <span class="badge">Active Index: CREATE INDEX ON orders (country, created_at) -- 1,000,000 rows</span>
  <div class="queries">
    <button type="button" class="q-btn active" data-q="both">1. WHERE country = 'JP' AND created_at &gt; '2026-12-01'</button>
    <button type="button" class="q-btn" data-q="left">2. WHERE country = 'JP'</button>
    <button type="button" class="q-btn" data-q="right">3. WHERE created_at &gt; '2026-12-01'  (Missing left column!)</button>
  </div>

  <div class="metrics">
    <div class="m"><span>Execution Plan</span><strong id="mPlan" style="color:var(--green)">Index Scan</strong></div>
    <div class="m"><span>Pages Read</span><strong id="mPages">4 pages</strong></div>
    <div class="m"><span>Query Time</span><strong id="mTime" style="color:var(--green)">0.8 ms</strong></div>
  </div>

  <div class="explain" id="mExplain"></div>
</div>

<script>
(function() {
  var data = {
    both: {
      plan: "Index Scan ⚡", col: "var(--green)", pages: "4 pages", time: "0.8 ms",
      note: '<strong>3 Tree Hops!</strong> Root &rarr; <code>"JP"</code> branch &rarr; <code>"2026-12-01"</code> leaf page! Postgres skips 99.99% of the table.'
    },
    left: {
      plan: "Index Scan ⚡", col: "var(--green)", pages: "18 pages", time: "2.1 ms",
      note: '<strong>Left Prefix Works!</strong> Even without <code>created_at</code>, all <code>"JP"</code> rows sit grouped together side by side in the phonebook.'
    },
    right: {
      plan: "Seq Scan 🐢", col: "var(--rose)", pages: "14,200 pages", time: "1,840 ms",
      note: '<strong style="color:var(--rose)">2,300x Slower!</strong> Because you skipped the leftmost column (<code>country</code>), December orders are scattered across every country section—forcing Postgres to read the entire table!'
    }
  };

  function select(k) {
    var d = data[k];
    document.getElementById("mPlan").textContent = d.plan;
    document.getElementById("mPlan").style.color = d.col;
    document.getElementById("mPages").textContent = d.pages;
    document.getElementById("mTime").textContent = d.time;
    document.getElementById("mTime").style.color = d.col;
    document.getElementById("mExplain").innerHTML = d.note;
  }

  document.querySelectorAll("[data-q]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-q]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      select(b.getAttribute("data-q"));
    });
  });
  select("both");
})();
</script>
</body>
</html>
```

---

## 3. Two Subtle Ways AI Queries Accidentally Break Your Index

1. **Wrapping the indexed column in a function**: `WHERE LOWER(email) = 'a@b.com'` blinds a plain `(email)` index because the phonebook is sorted by raw `email`, not `LOWER(email)`! (Fix: create an expression index on `LOWER(email)`).
2. **Leading wildcards**: `WHERE name LIKE 'Sam%'` jumps right to `"Sam"` in the phonebook; `WHERE name LIKE '%Sam%'` has to read every single row!

```mermaid
flowchart TB
  Root["Root Page: [A..G] | [H..P] | [Q..Z]"] --> Branch["Branch Page: [JA..JM] | [JN..JZ]"]
  Branch --> Leaf["Sorted Leaf Page: JP 2026-12-01 <-> JP 2026-12-02 (Doubly Linked for Fast Range Scans!)"]
```

> **One-Line Rule of Thumb**: Order multi-column indexes **Equality columns first, Range/Sort column last** (`WHERE tenant_id = ? AND created_at > ?` $\to$ `(tenant_id, created_at)`), and run `EXPLAIN ANALYZE` whenever in doubt.
