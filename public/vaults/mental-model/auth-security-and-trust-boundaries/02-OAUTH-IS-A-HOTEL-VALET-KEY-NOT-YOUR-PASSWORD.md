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

```html preview title="Bonus Distinction: OAuth vs OIDC in One Sentence"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bonus Distinction: OAuth vs OIDC in One Sentence</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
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
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 2800ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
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
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1000px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 960px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Mental Model</p>
    <h1>Bonus Distinction: OAuth vs OIDC in One Sentence</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 452" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-oauth-is-a-hotel-valet-key-not-yo-0-title 02-oauth-is-a-hotel-valet-key-not-yo-0-desc">
        <title id="02-oauth-is-a-hotel-valet-key-not-yo-0-title">Bonus Distinction: OAuth vs OIDC in One Sentence</title>
        <desc id="02-oauth-is-a-hotel-valet-key-not-yo-0-desc">Sequence diagram for 3. Bonus Distinction: OAuth vs OIDC in One Sentence illustrating relationships across User Browser, Meetly Backend, Google Front Desk.</desc>
        <defs>
          <pattern id="02-oauth-is-a-hotel-valet-key-not-yo-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-oauth-is-a-hotel-valet-key-not-yo-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-oauth-is-a-hotel-valet-key-not-yo-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-oauth-is-a-hotel-valet-key-not-yo-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-oauth-is-a-hotel-valet-key-not-yo-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="254" y1="92" x2="254" y2="376" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="450" y1="92" x2="450" y2="376" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="652" y1="92" x2="652" y2="376" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: User Browser to Google Front Desk">
          <line class="dd-line-link" x1="254" y1="136" x2="652" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-arrow-link)"/>
          <rect class="dd-mask" x="290" y="117" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="352" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. REDIRECT WITH SC…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Google Front Desk to User Browser">
          <line class="dd-line-accent" x1="652" y1="184" x2="254" y2="184" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-arrow-accent)"/>
          <rect class="dd-mask" x="290" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="352" y="174" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. USER LOGS IN &amp; C…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: User Browser to Meetly Backend">
          <line class="dd-line-link" x1="254" y1="232" x2="450" y2="232" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-arrow-link)"/>
          <rect class="dd-mask" x="290" y="213" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="352" y="222" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. CALLBACK WITH ON…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Meetly Backend to Google Front Desk">
          <line class="dd-line-muted" x1="450" y1="280" x2="652" y2="280" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-arrow)"/>
          <rect class="dd-mask" x="489" y="261" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="551" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. PRIVATE BACK-CHA…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Google Front Desk to Meetly Backend">
          <line class="dd-line-muted" x1="652" y1="328" x2="450" y2="328" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-arrow)"/>
          <rect class="dd-mask" x="489" y="309" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="551" y="318" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5. SCOPED VALET KEY…</text>
        </g>
        <rect class="dd-mask" x="184" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="184" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="192" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="210" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="254" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Browser</text>
        <rect class="dd-mask" x="380" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="380" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="388" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="402" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="450" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Meetly Backend</text>
        <rect class="dd-mask" x="576" y="32" width="152" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="576" y="32" width="152" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="584" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="600" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="652" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Google Front Desk</text>
        <line class="dd-rule" x1="40" y1="400" x2="920" y2="400" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="416" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="432" x2="68" y2="432" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="435" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="432" x2="212" y2="432" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="435" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="432" x2="352" y2="432" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-oauth-is-a-hotel-valet-key-not-yo-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="435" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
```

> **One-Line Rule of Thumb**: Always check the `state` parameter (to block login CSRF) and use `PKCE` so stolen redirect URLs turn into worthless paper slips.
