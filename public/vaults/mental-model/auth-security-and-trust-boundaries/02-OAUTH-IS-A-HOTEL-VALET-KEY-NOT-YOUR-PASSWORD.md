# OAuth 2.0: Giving the Valet a Car Key That Can’t Open the Trunk

> [!TIP]
> **The 5-Second Mental Model**: Before OAuth, letting a calendar app read your schedule meant handing it your **master Google password** (letting it read your Gmail and wipe your Drive too!). **OAuth 2.0** is a **hotel keycard / valet key**: Google checks your ID at the front desk and hands the app a plastic card that **only opens Room 302 (`calendar.readonly`) until Sunday**.

---

## 1. Why Are There Two Steps (`code` $\to$ `access_token`)?

Beginners look at OAuth's redirect dance and ask: *"Why doesn't Google just put the `access_token` straight into the browser redirect URL?"*

Because **browser URLs leak everywhere**—into browser history, Wi-Fi logs, analytics scripts, and `Referer` headers!
Instead, OAuth uses a **one-time claim slip (`?code=xyz`)**:
1. Google redirects your browser back with a short-lived, single-use claim slip (`?code=xyz`).
2. Behind the scenes, your backend server shows that claim slip **plus its private secret** (or `PKCE` verifier) directly to Google over a private back-channel to pick up the real `access_token`!

---

## 2. Interactive 4-Step Valet Storyboard

Click through Steps **1 to 4** below to watch **who sees what**—and notice the third-party app **never** touches your password!

```html preview title="OAuth 2.0 Valet Key Storyboard — Why Your Password Never Touches the App"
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
  .box { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px; }
  @media (max-width: 580px) { .steps { grid-template-columns: repeat(2, 1fr); } }
  .s-btn {
    padding: 8px; border-radius: 9px; border: 1.5px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 11.5px; font-weight: 700; cursor: pointer;
  }
  .s-btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); color: var(--blue); }
  .scene { padding: 13px; border-radius: 11px; background: var(--subtle); border: 1px solid var(--border); }
  .scene h4 { font-size: 13.5px; margin-bottom: 6px; color: var(--blue); }
  .scene p { font-size: 12.5px; line-height: 1.5; margin-bottom: 8px; }
  .url { font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; padding: 6px 9px; border-radius: 7px; background: var(--panel); border: 1px solid var(--border); }
</style>
</head>
<body>
<div class="box">
  <div class="steps">
    <button type="button" class="s-btn active" data-i="0">1. Redirect to Front Desk</button>
    <button type="button" class="s-btn" data-i="1">2. Consent Screen</button>
    <button type="button" class="s-btn" data-i="2">3. One-Time Claim Slip</button>
    <button type="button" class="s-btn" data-i="3">4. Scoped Valet Key!</button>
  </div>

  <div class="scene">
    <h4 id="scTitle"></h4>
    <p id="scBody"></p>
    <div class="url" id="scUrl"></div>
  </div>
</div>

<script>
(function() {
  var frames = [
    {
      t: "Step 1: Meetly Sends You to Google's Real Front Desk",
      b: "You click <strong>Connect Calendar</strong> on Meetly. Meetly never shows a password box—it redirects your browser tab to <code>accounts.google.com</code> asking only for <code>scope=calendar.readonly</code>.",
      u: "GET accounts.google.com/authorize?client_id=meetly&scope=calendar.readonly&state=csrf_88"
    },
    {
      t: "Step 2: You Approve at Google (Password Stays With Google!)",
      b: "Google asks: <em>\"Allow Meetly to view your calendar (NOT your Gmail or Drive)?\"</em> Even if Meetly gets hacked tomorrow, it never knew your Google password!",
      u: "User clicks [Allow] on accounts.google.com"
    },
    {
      t: "Step 3: Google Hands Back a 60-Second Claim Slip (?code=...)",
      b: "Google bounces your browser back to Meetly with a temporary <strong>Authorization Code</strong>. Even if a browser extension peeks at the URL, that code is useless without Meetly's backend secret / PKCE proof!",
      u: "302 Redirect -> meetly.app/callback?code=one_time_991&state=csrf_88"
    },
    {
      t: "Step 4: Backend Swaps Claim Slip for the Valet Keycard!",
      b: "Meetly's server privately trades <code>code=one_time_991</code> with Google for an <code>access_token</code> locked strictly to <code>calendar.readonly</code>. Try opening Gmail with it? <strong>403 Forbidden!</strong>",
      u: "Authorization: Bearer ya29.calendar_only_valet_key"
    }
  ];

  function render(i) {
    document.getElementById("scTitle").textContent = frames[i].t;
    document.getElementById("scBody").innerHTML = frames[i].b;
    document.getElementById("scUrl").textContent = frames[i].u;
  }

  document.querySelectorAll("[data-i]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-i]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      render(Number(b.getAttribute("data-i")));
    });
  });
  render(0);
})();
</script>
</body>
</html>
```

---

## 3. Bonus Distinction: OAuth vs OIDC in One Sentence

- **OAuth 2.0 = Authorization** (*"Here is a valet keycard that opens Room 302."* — `access_token`)
- **OpenID Connect (`OIDC`) = Authentication on top of OAuth** (*"And here is a signed ID card proving this guest is Alice."* — `id_token`)

```mermaid
sequenceDiagram
    participant U as User Browser
    participant App as Meetly Backend
    participant G as Google Front Desk

    U->>G: 1. Redirect with scope=calendar.readonly + state
    G-->>U: 2. User logs in & clicks Allow
    U->>App: 3. Callback with one-time ?code=991
    App->>G: 4. Private back-channel swap (code + secret/PKCE)
    G-->>App: 5. Scoped Valet Key (access_token) + Guest ID (id_token)
```

> **One-Line Rule of Thumb**: Always check the `state` parameter (to block login CSRF) and use `PKCE` so stolen redirect URLs turn into worthless paper slips.
