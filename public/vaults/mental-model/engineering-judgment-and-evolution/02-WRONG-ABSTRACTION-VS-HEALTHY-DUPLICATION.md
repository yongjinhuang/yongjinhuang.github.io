# Duplication Is Far Cheaper Than the Wrong Abstraction

> [!IMPORTANT]
> **The 5-Second Mental Model (*Sandi Metz’s Law*)**: Two pieces of code that *look* similar today often belong to **completely different business features** that will grow in opposite directions tomorrow. Merging them too early traps both teams inside a **9-boolean Franken-function**!

---

## 1. How Good Intentions Create Unreadable Monsters

Every developer learns **`DRY` (Don't Repeat Yourself)** in week one—and spends the next five years learning **when NOT to DRY**!

Watch the classic 4-act tragedy:
1. **Act 1**: `ProfileHeader` and `InvoiceHeader` share 8 similar JSX lines.
2. **Act 2**: A well-meaning engineer merges them into `<UniversalHeader />`.
3. **Act 3**: Billing asks for a PDF button (`showPdfBtn?`), Marketing asks to hide the avatar on mobile (`hideMobileAvatar?`), Admin needs a red border (`isDangerAdminMode?`).
4. **Act 4**: Nobody dares touch `<UniversalHeader />` anymore because fixing the Invoice breaks User Profiles!

---

## 2. Interactive Franken-Component Spawner: Add "Just One More Prop"!

Click **➕ Add "Tiny" Product Request** 4 times to watch `<SharedCard />` rot—then hit **✂️ Split Into 2 Honest Components**!

```html preview title="The Wrong Abstraction — Watch 1 Shared Component Turn Into a 9-Boolean Monster"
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
  .box { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .bar { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; justify-content: space-between; align-items: center; }
  .btns { display: flex; flex-wrap: wrap; gap: 6px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.add { border-color: var(--amber); color: var(--amber); }
  .btn.split { border-color: var(--green); color: var(--green); }
  pre {
    padding: 12px; border-radius: 10px; background: var(--subtle); border: 1.5px solid var(--border);
    font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; line-height: 1.5; overflow-x: auto; margin-bottom: 9px;
  }
  .note { font-size: 12.5px; color: var(--muted); }
</style>
</head>
<body>
<div class="box">
  <div class="bar">
    <div class="btns">
      <button type="button" class="btn add" id="addBtn">➕ Add "Just One Boolean Prop"</button>
      <button type="button" class="btn split" id="splitBtn">✂️ Split Into 2 Clean Components</button>
    </div>
    <strong style="font-size:12px" id="scoreLbl">Possible Combo Paths: 2</strong>
  </div>

  <pre id="codePre"></pre>
  <p class="note" id="codeNote"></p>
</div>

<script>
(function() {
  var level = 0;
  var stages = [
    {
      combos: "2", col: "var(--blue)",
      code: 'function SharedBanner({ title, subtitle }) {\n  return <header><h2>{title}</h2><p>{subtitle}</p></header>;\n}',
      note: "Day 1: Looks clean! Checkout and Profile both use SharedBanner."
    },
    {
      combos: "4", col: "var(--amber)",
      code: 'function SharedBanner({ title, subtitle, isCheckout, hideBorder }) {\n  return (\n    <header className={hideBorder ? "" : "border"}>\n      <h2>{isCheckout ? "🔒 " + title : title}</h2>\n      {!isCheckout && <p>{subtitle}</p>}\n    </header>\n  );\n}',
      note: "Week 2: Checkout needed a lock icon and no subtitle..."
    },
    {
      combos: "32 😱", col: "var(--rose)",
      code: 'function SharedBanner({ title, subtitle, isCheckout, hideBorder, isAdminModal, v2TaxBadge, onRefund }) {\n  if (isAdminModal && !isCheckout) return <AdminStrip title={title} />;\n  return (\n    <header className={hideBorder && !v2TaxBadge ? "" : "border"}>\n      <h2>{isCheckout && !isAdminModal ? "🔒 " + title : title}</h2>\n      {v2TaxBadge ? <TaxChip onClick={onRefund} /> : (!isCheckout && <p>{subtitle}</p>)}\n    </header>\n  );\n}',
      note: "Month 2: Franken-Component! Every caller passes 5 booleans just to dodge everyone else's if-branches!"
    }
  ];

  function renderSplit() {
    var pre = document.getElementById("codePre");
    pre.style.borderColor = "var(--green)";
    pre.textContent =
      '// 1. CheckoutHeader.tsx (Zero if-branches!)\n' +
      'export function CheckoutHeader({ title, taxBadge }) {\n' +
      '  return <header className="border"><h2>🔒 {title}</h2>{taxBadge}</header>;\n' +
      '}\n\n' +
      '// 2. ProfileHeader.tsx (Evolves independently!)\n' +
      'export function ProfileHeader({ title, subtitle }) {\n' +
      '  return <header><h2>{title}</h2><p>{subtitle}</p></header>;\n' +
      '}';
    document.getElementById("scoreLbl").textContent = "Possible Combo Paths: 1 + 1 (Zero Coupling!)";
    document.getElementById("codeNote").innerHTML = '<strong style="color:var(--green)">Instant Relief!</strong> Six duplicated HTML tags cost nothing; uncoupling Checkout from Profile lets both teams move fast without stepping on each other\'s toes!';
  }

  function renderStage() {
    var s = stages[level];
    var pre = document.getElementById("codePre");
    pre.style.borderColor = s.col;
    pre.textContent = s.code;
    document.getElementById("scoreLbl").textContent = "Possible Combo Paths: " + s.combos;
    document.getElementById("codeNote").textContent = s.note;
  }

  document.getElementById("addBtn").addEventListener("click", function() {
    level = Math.min(2, level + 1);
    renderStage();
  });
  document.getElementById("splitBtn").addEventListener("click", function() {
    level = 0;
    renderSplit();
  });

  renderStage();
})();
</script>
</body>
</html>
```

---

## 3. How to Tell Coincidental Similarity Apart from True Shared Logic

| Share & Extract Immediately! | Keep Separate (Wait for the **Rule of Three**!) |
| :--- | :--- |
| Pure math / formatting (`formatCurrencyCents`, `parseIsoDate`) | Two UI screens that happen to have a 2-column form today |
| Low-level UI primitives (`<Button>`, `<Dialog>`, `<Tooltip>`) | DTO shapes for `CreateOrder` vs `UpdateOrder` vs `AdminOrder` |
| Business rule that *must* change in lockstep everywhere (tax formula) | SQL queries for fast public feed vs heavy internal admin export |

```mermaid
flowchart LR
  Dup["2 Similar Snippets"] --> Ask{"Do they change for the EXACT same business reason?"}
  Ask -->|"Yes (Same domain rule)"| Extract["Extract Clean Pure Helper"]
  Ask -->|"No (Coincidental lookalike)"| Keep["Keep Separate until 3+ real examples clarify the seam!"]
```

> **One-Line Rule of Thumb**: The moment you catch yourself passing a boolean flag like `isForOrderPage={true}` into a shared helper, **stop and split it back in two**.
