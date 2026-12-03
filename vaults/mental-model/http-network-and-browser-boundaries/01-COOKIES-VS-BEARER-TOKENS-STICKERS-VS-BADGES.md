# Cookies Are Automatic Stickers; Bearer Tokens Are Manual Badges

> [!TIP]
> **The 5-Second Mental Model**: A **Cookie** is an automatic return-address sticker that the browser's mail clerk slaps onto *every* envelope headed to `api.bank.com`—no matter which tab sent it! A **Bearer Token** is an ID badge in your pocket that only goes in the envelope when your JavaScript explicitly puts it there.

---

## 1. One Tiny Difference That Explains Half of Web Auth

Developers argue endlessly over *"Cookies vs JWT in `Authorization` header"* without picturing the **Browser Mailroom**:

| Feature | `Cookie` (Automatic Sticker) | `Authorization: Bearer` (Manual Badge) |
| :--- | :--- | :--- |
| **Who attaches it?** | **The browser automatically** on matching domains | **Your JS code manually** inside `fetch()` headers |
| **Works on `<img>` / SSR page loads?** | **Yes!** Sent on the very first HTML request | **No**—JS must boot first before sending headers |
| **Can JS steal an `HttpOnly` cookie?** | **No!** Hidden from `document.cookie` | If stored in `localStorage`, any XSS script can read it |
| **Can `evil.com` trick the browser into sending it?** | **Yes (CSRF!)** unless `SameSite=Lax/Strict` is set | **No!** `evil.com` doesn't have your badge |

---

## 2. Interactive Browser Mailroom: Watch the Clerk Stamp Envelopes!

Fire a request from **Your Real Banking Tab** vs **A Sneaky Tab (`evil-cats.com`)** and see what the Browser Mail Clerk automatically attaches!

```html preview title="Browser Mailroom — Automatic Cookie Stickers vs Manual Bearer Badges"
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
  .room { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .controls { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.good { border-color: var(--blue); color: var(--blue); }
  .btn.evil { border-color: var(--rose); color: var(--rose); }
  .btn.shield.on { background: rgba(5,150,105,0.16); border-color: var(--green); color: var(--green); }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @media (max-width: 580px) { .grid { grid-template-columns: 1fr; } }
  .env {
    padding: 12px; border-radius: 11px; border: 1.5px solid var(--border); background: var(--subtle);
  }
  .env h4 { font-size: 12.5px; margin-bottom: 8px; }
  .hdr {
    font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; padding: 7px 9px;
    border-radius: 7px; background: var(--panel); border: 1px solid var(--border); margin-bottom: 7px;
  }
  .verdict { font-size: 12px; line-height: 1.45; }
</style>
</head>
<body>
<div class="room">
  <div class="controls">
    <button type="button" class="btn good" id="btnLegit">🏦 Send POST from bank.com</button>
    <button type="button" class="btn evil" id="btnEvil">😼 Send Sneaky POST from evil-cats.com</button>
    <button type="button" class="btn shield" id="btnSameSite">🛡️ SameSite=Lax: OFF</button>
  </div>

  <div class="grid">
    <div class="env" id="cookieEnv">
      <h4>🍪 Mode A: Cookie Auth</h4>
      <div class="hdr" id="cookieHdr">POST https://api.bank.com/transfer</div>
      <p class="verdict" id="cookieVerdict">Click a sender tab above to inspect the outgoing envelope.</p>
    </div>

    <div class="env" id="bearerEnv">
      <h4>🪪 Mode B: Bearer Header Auth</h4>
      <div class="hdr" id="bearerHdr">POST https://api.bank.com/transfer</div>
      <p class="verdict" id="bearerVerdict">Click a sender tab above to inspect the outgoing envelope.</p>
    </div>
  </div>
</div>

<script>
(function() {
  var sameSite = false;
  var lastSender = "legit";

  function render() {
    var cHdr = document.getElementById("cookieHdr");
    var cVer = document.getElementById("cookieVerdict");
    var cEnv = document.getElementById("cookieEnv");
    var bHdr = document.getElementById("bearerHdr");
    var bVer = document.getElementById("bearerVerdict");
    var bEnv = document.getElementById("bearerEnv");

    if (lastSender === "legit") {
      cEnv.style.borderColor = "var(--green)";
      cHdr.innerHTML = 'Origin: bank.com<br><span style="color:var(--green);font-weight:700">Cookie: sid=xyz99 (Auto-attached!)</span>';
      cVer.innerHTML = '✅ Legit tab! Browser sees destination is <code>bank.com</code> and slaps on the Cookie sticker.';

      bEnv.style.borderColor = "var(--green)";
      bHdr.innerHTML = 'Origin: bank.com<br><span style="color:var(--blue);font-weight:700">Authorization: Bearer eyJ... (Added by JS)</span>';
      bVer.innerHTML = '✅ Legit tab! Your app code reads its in-memory token and puts it into <code>headers</code>.';
    } else {
      if (!sameSite) {
        cEnv.style.borderColor = "var(--rose)";
        cHdr.innerHTML = 'Origin: evil-cats.com<br><span style="color:var(--rose);font-weight:700">Cookie: sid=xyz99 (STILL ATTACHED! 😱)</span>';
        cVer.innerHTML = '🚨 <strong>CSRF Trap!</strong> The mail clerk only checked the <em>destination</em> (<code>api.bank.com</code>) and blindly stamped your bank cookie onto <code>evil-cats.com</code>\'s request!';
      } else {
        cEnv.style.borderColor = "var(--green)";
        cHdr.innerHTML = 'Origin: evil-cats.com<br><span style="color:var(--green);font-weight:700">Cookie: (Blocked by SameSite=Lax ✓)</span>';
        cVer.innerHTML = '🛡️ <strong>Saved!</strong> <code>SameSite=Lax</code> tells the clerk: never stamp this cookie on cross-site POST forms.';
      }

      bEnv.style.borderColor = "var(--green)";
      bHdr.innerHTML = 'Origin: evil-cats.com<br><span style="color:var(--muted)">Authorization: (None — evil tab doesn\'t have it!)</span>';
      bVer.innerHTML = '✅ Immune to CSRF out of the box! <code>evil-cats.com</code> cannot read your token to attach it.';
    }
  }

  document.getElementById("btnLegit").addEventListener("click", function() { lastSender = "legit"; render(); });
  document.getElementById("btnEvil").addEventListener("click", function() { lastSender = "evil"; render(); });
  document.getElementById("btnSameSite").addEventListener("click", function() {
    sameSite = !sameSite;
    var b = document.getElementById("btnSameSite");
    b.classList.toggle("on", sameSite);
    b.textContent = sameSite ? "🛡️ SameSite=Lax: ON" : "🛡️ SameSite=Lax: OFF";
    render();
  });

  render();
})();
</script>
</body>
</html>
```

---

## 3. Which One Should You Pick Today?

```mermaid
flowchart LR
  Start{"What Are You Building?"}
  Start -->|"SSR Web App (Next.js / Remix)"| Cookie["HttpOnly + Secure + SameSite=Lax Cookie"]
  Start -->|"Third-Party / Mobile / CLI API"| Bearer["Short-Lived Authorization: Bearer Token"]
```

- **Building a same-domain web app with SSR?** Use an **`HttpOnly; Secure; SameSite=Lax` Cookie** plus an `Origin` check on mutations—SSR pages work on the first byte and XSS scripts can't steal the cookie string.
- **Calling APIs from mobile apps, CLIs, or cross-domain frontends?** Use a short-lived **`Authorization: Bearer` token**—no automatic sticker surprises! Next: see how the browser bouncer handles cross-origin reads in [CORS Plot Twist](./02-CORS-WHO-IS-ACTUALLY-BLOCKING-YOUR-REQUEST.md).
