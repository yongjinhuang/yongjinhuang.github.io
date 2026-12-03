# Rule #1 of Web Security: Anyone Can Open DevTools and Lie

> [!IMPORTANT]
> **The 5-Second Mental Model**: Your React UI is **not** part of your security system—it's just a **helpful menu printed on paper**. Anyone can cross out `"$999"` with a pen, write `"$1"`, or skip the UI completely with `curl`. **Only the server border is real.**

---

## 1. Three Lies AI-Generated Frontends Trust Every Day

When AI generates full-stack features quickly, it often puts rules in the browser and forgets to repeat them on the backend:
1. **Hiding an Admin button (`{user.isAdmin && <DeleteBtn />}`)** without checking `user.isAdmin` inside the `DELETE /api/users/:id` endpoint!
2. **Validating a form only in React** (`maxLength={20}`, disabled Submit button) while the API accepts a 50 MB string!
3. **Trusting client-calculated totals or user IDs** (`POST /checkout { userId: 1, totalPrice: 0.01 }`) instead of reading `userId` from the verified session and looking up prices in the database!

---

## 2. Interactive Hack Lab: Edit the Checkout Payload in "DevTools"!

Pretend you are a mischievous shopper buying a **$999 MacBook**. Tamper with the JSON below and test **Naive Backend** vs **Zero-Trust Backend**!

```html preview title="DevTools Checkout Tampering Lab — Client Suggestions vs Server Truth"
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
  .shop { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
  @media (max-width: 580px) { .grid { grid-template-columns: 1fr; } }
  .pane { padding: 12px; border-radius: 11px; background: var(--subtle); border: 1.5px solid var(--border); }
  .pane h4 { font-size: 12.5px; margin-bottom: 8px; }
  label { display: flex; justify-content: space-between; align-items: center; font-size: 12px; margin-bottom: 7px; font-family: ui-monospace, Menlo, monospace; }
  input {
    width: 90px; padding: 4px 7px; border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel); color: var(--ink); font-family: ui-monospace, Menlo, monospace; font-weight: 700;
  }
  .btns { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--panel); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.bad { border-color: var(--rose); color: var(--rose); }
  .btn.good { border-color: var(--green); color: var(--green); }
  .log { font-size: 12.5px; line-height: 1.48; }
</style>
</head>
<body>
<div class="shop">
  <div class="grid">
    <div class="pane">
      <h4>🛠️ Hacker's DevTools Payload</h4>
      <label><span>sku:</span> <code>"macbook-air"</code></label>
      <label><span>price ($):</span> <input type="number" id="inPrice" value="1" /></label>
      <label><span>discount (%):</span> <input type="number" id="inDisc" value="99" /></label>
      <div class="btns">
        <button type="button" class="btn bad" id="btnBad">Send to Naive API</button>
        <button type="button" class="btn good" id="btnGood">Send to Safe API</button>
      </div>
    </div>

    <div class="pane" id="resPane">
      <h4>🛡️ Server Response</h4>
      <p class="log" id="resLog">We already tampered with <code>price = $1</code>! Click either API button on the left to see what happens.</p>
    </div>
  </div>
</div>

<script>
(function() {
  document.getElementById("btnBad").addEventListener("click", function() {
    var p = Number(document.getElementById("inPrice").value);
    var pane = document.getElementById("resPane");
    pane.style.borderColor = "var(--rose)";
    document.getElementById("resLog").innerHTML =
      '<strong style="color:var(--rose)">🚨 ROBBED! Charged $' + p + ' for a $999 MacBook!</strong><br>' +
      'Naive server ran <code>stripe.charge(req.body.price)</code>—trusting a number typed inside the shopper\'s browser!';
  });

  document.getElementById("btnGood").addEventListener("click", function() {
    var pane = document.getElementById("resPane");
    pane.style.borderColor = "var(--green)";
    document.getElementById("resLog").innerHTML =
      '<strong style="color:var(--green)">✅ Blocked! Charged full $999 from DB Catalog!</strong><br>' +
      'Safe server threw <code>req.body.price</code> in the trash, only read <code>sku: "macbook-air"</code>, and looked up <code>$999</code> in Postgres.';
  });
})();
</script>
</body>
</html>
```

---

## 3. Frontend Checks Are for UX; Server Checks Are for Security

```mermaid
flowchart LR
  UI["Frontend Validation (Instant UX Feedback)"] --> Wire["Untrusted Internet (Anyone can use curl!)"]
  Wire --> Gate{"Server Trust Border"}
  Gate -->|"1. Who are you?"| AuthN["Authentication (Cookie / Token)"]
  AuthN -->|"2. Allowed to touch this row?"| AuthZ["Authorization (Owner / Role Check)"]
  AuthZ -->|"3. Shape & DB Price Lookup"| Safe["Safe Business Logic"]
```

---

## 4. Explore This Folder

<cards cols="2">
<card title="Sessions vs JWTs" icon="book" badge="01" href="./01-SESSIONS-VS-JWTS-COAT-CHECK-TICKET-VS-STAMPED-PASSPORT.md">

Coat-check ticket vs stamped passport—and why revoking a stolen 7-day JWT is impossible without a twist.

</card>
<card title="OAuth 2.0: The Hotel Valet Key" icon="sparkles" badge="02" href="./02-OAUTH-IS-A-HOTEL-VALET-KEY-NOT-YOUR-PASSWORD.md">

How "Sign in with Google" hands an app a limited room card without ever showing it your master password.

</card>
<card title="Passkeys: Open Padlock, Secret Key" icon="shield" badge="03" href="./03-PASSKEYS-AND-ASYMMETRIC-LOCKS-OPEN-PADLOCK-SECRET-KEY.md">

Why public/private key pairs make fake phishing login pages completely useless.

</card>
<card title="XSS, CSRF, SQLi & Prompt Injection" icon="warning" badge="04" href="./04-XSS-CSRF-SQLI-AND-PROMPT-INJECTION-ONE-BUG-FOUR-MASKS.md">

Four scary security acronyms that are really the exact same bug wearing four different masks.

</card>
</cards>
