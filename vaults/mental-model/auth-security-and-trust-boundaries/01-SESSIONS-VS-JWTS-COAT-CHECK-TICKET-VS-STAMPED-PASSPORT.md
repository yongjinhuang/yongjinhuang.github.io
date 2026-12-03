# Sessions vs JWTs: Coat-Check Ticket vs Stamped Passport

> [!TIP]
> **The 5-Second Mental Model**: A **Session ID** is a **coat-check number (`#482`)**—meaningless on its own until the clerk looks up `#482` in the ledger behind the desk. A **JWT** is a **government-stamped passport**—any border guard can verify the holographic signature offline without calling headquarters, **which also means you can't snatch a valid passport back mid-trip!**

---

## 1. Side-by-Side: What Are You Actually Trading Off?

| Question | Session ID (Coat-Check Ticket) | Stateless JWT (Stamped Passport) |
| :--- | :--- | :--- |
| **Where does user info live?** | On the server (Redis / Postgres) | Inside the base64 JSON payload itself! |
| **Can anyone read the payload?** | No—it's just a random string | **YES!** JWTs are *signed*, NOT encrypted—never put secrets inside! |
| **DB/Redis lookup per request?** | Yes (~0.5 ms Redis read) | **Zero!** Verified with CPU math in `0.02 ms` |
| **Log out all devices right now?** | **Instant!** Delete `#482` from Redis | **Hard!** Already-minted JWTs stay valid until `exp` runs out |

---

## 2. Interactive Nightclub Door: Click "Ban Hacked Account Now!"

Test what happens at the club door when a user's laptop gets stolen and they hit **"Log Out Everywhere"**!

```html preview title="Coat-Check Session vs Stamped JWT Passport — Instant Ban Test"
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
  .club { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .btns { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
  .btn {
    padding: 7px 12px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.ban { border-color: var(--rose); color: var(--rose); }
  .cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  @media (max-width: 620px) { .cols { grid-template-columns: 1fr; } }
  .door { padding: 11px; border-radius: 11px; border: 1.5px solid var(--border); background: var(--subtle); }
  .door h4 { font-size: 12px; margin-bottom: 6px; }
  .door p { font-size: 12px; line-height: 1.45; }
</style>
</head>
<body>
<div class="club">
  <div class="btns">
    <button type="button" class="btn" id="btnNormal">1. Normal Request (Before Theft)</button>
    <button type="button" class="btn ban" id="btnBan">🚨 2. Click "Log Out All Devices" &amp; Test Stolen Token!</button>
  </div>

  <div class="cols">
    <div class="door" id="dSess">
      <h4>🎟️ Redis Session</h4>
      <p id="tSess"></p>
    </div>
    <div class="door" id="dJwtLong">
      <h4>📕 30-Day Pure JWT</h4>
      <p id="tJwtLong"></p>
    </div>
    <div class="door" id="dHybrid">
      <h4>⚡ 5-Min JWT + Refresh</h4>
      <p id="tHybrid"></p>
    </div>
  </div>
</div>

<script>
(function() {
  function setMode(banned) {
    if (!banned) {
      document.getElementById("dSess").style.borderColor = "var(--green)";
      document.getElementById("tSess").innerHTML = "✅ Guard checks Redis for <code>#482</code> &rarr; Found! Lets user in (1 ms).";
      document.getElementById("dJwtLong").style.borderColor = "var(--green)";
      document.getElementById("tJwtLong").innerHTML = "✅ Guard checks HMAC signature &rarr; Valid! Zero DB calls (0.02 ms).";
      document.getElementById("dHybrid").style.borderColor = "var(--green)";
      document.getElementById("tHybrid").innerHTML = "✅ 5-min JWT checked locally; refreshes silently in background every 5 mins.";
    } else {
      document.getElementById("dSess").style.borderColor = "var(--green)";
      document.getElementById("tSess").innerHTML = "🛡️ <strong>Blocked Instantly!</strong> Row <code>#482</code> was deleted from Redis—thief gets <code>401</code> right away.";
      document.getElementById("dJwtLong").style.borderColor = "var(--rose)";
      document.getElementById("tJwtLong").innerHTML = "😱 <strong>STILL ALLOWED IN FOR 29 DAYS!</strong> Signature is still valid and nobody checks a database!";
      document.getElementById("dHybrid").style.borderColor = "var(--blue)";
      document.getElementById("tHybrid").innerHTML = "🛡️ <strong>Best Compromise:</strong> Refresh token revoked in DB; thief is kicked out as soon as the 5-min JWT expires!";
    }
  }
  document.getElementById("btnNormal").addEventListener("click", function() { setMode(false); });
  document.getElementById("btnBan").addEventListener("click", function() { setMode(true); });
  setMode(false);
})();
</script>
</body>
</html>
```

---

## 3. Why the Industry Settled on Two Patterns

1. **One Backend / Monolith?** Just use a **Redis or Postgres Session Cookie**! Don't over-engineer JWTs when one fast lookup gives you instant logout and tiny cookies.
2. **Many Microservices / Edge Gateways?** Use the **Hybrid Pair**:
   - **Short-lived Access JWT (`5–10 min`)** so 20 microservices verify requests with zero database bottleneck.
   - **Revocable Refresh Token (`HttpOnly` cookie backed by DB)** so stolen accounts get cut off within minutes.

```mermaid
sequenceDiagram
    participant App as Browser App
    participant API as Microservice (Stateless)
    participant Auth as Auth DB (Stateful)

    App->>API: API Call + 5-Min Access JWT
    API-->>App: 200 OK (Verified locally in 0.02ms!)
    Note over App: 5 minutes later, Access JWT expires...
    App->>Auth: Present Refresh Cookie
    Auth->>Auth: Check DB: Is account still active & unrevoked?
    Auth-->>App: Mint fresh 5-Min Access JWT!
```

> **One-Line Rule of Thumb**: Never mint a 30-day stateless JWT—either use a revocable server session, or keep stateless JWTs under 10 minutes paired with a revocable refresh token.
