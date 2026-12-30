# What Really Happens Between Typing a URL and Seeing Pixels

> [!TIP]
> **The 5-Second Mental Model**: Loading a web page is a **5-stop courier relay**—look up the street address (`DNS`), shake hands and lock the briefcase (`TCP + TLS`), check the neighborhood locker (`CDN`), ask the kitchen (`Server`), and paint the room (`Browser`).

---

## 1. Stop Seeing `fetch()` as a Magic Teleport

When a page feels slow or throws a weird network error, beginners stare blankly at their React code. Experienced engineers immediately ask: **"Which of the 5 relay stops broke or stalled?"**

| Relay Stop | Everyday Analogy | Typical Symptom When It Breaks |
| :--- | :--- | :--- |
| **1. DNS Lookup** | Looking up a shop's street address in the phonebook | `ERR_NAME_NOT_RESOLVED` (typo in domain or dead DNS) |
| **2. TCP + TLS** | Knocking on the door & agreeing on a secret lock | `ERR_CONNECTION_REFUSED` or expired SSL certificate warning |
| **3. CDN Edge** | Checking the parcel locker on your street corner | Stale old JS bundle served after a fresh deploy |
| **4. Origin Server** | The kitchen cooking your actual database response | `500` crash, `502` dead upstream, or `504` slow SQL timeout |
| **5. Browser Paint** | Unpacking the flat-pack furniture onto the screen | Blank white screen while a 3 MB JS file blocks parsing |

---

## 2. Interactive Relay Map: Click Each Stop on the Journey

Click any stop (`1` to `5`) or press **▶ Run Full Journey** to follow a packet from your keyboard to painted pixels!

```html preview title="URL to Pixels — Interactive 5-Stop Courier Relay"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --amber: #d97706; --violet: #7c3aed;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --violet: #a78bfa;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --violet: #a78bfa;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
  .url-bar {
    flex: 1; min-width: 200px; padding: 7px 12px; border-radius: 99px;
    background: var(--subtle); border: 1px solid var(--border);
    font-family: ui-monospace, Menlo, monospace; font-size: 12px;
  }
  .play-btn {
    padding: 7px 13px; border-radius: 99px; border: 1px solid var(--blue);
    background: rgba(14,165,233,0.15); color: var(--blue); font-size: 12px; font-weight: 800; cursor: pointer;
  }
  .stops { display: grid; grid-template-columns: repeat(5, 1fr); gap: 7px; margin-bottom: 12px; }
  @media (max-width: 620px) { .stops { grid-template-columns: repeat(2, 1fr); } }
  .stop {
    padding: 10px 8px; border-radius: 11px; border: 1.5px solid var(--border);
    background: var(--subtle); text-align: center; cursor: pointer; transition: all 0.18s ease;
  }
  .stop.active { border-color: var(--blue); background: rgba(14,165,233,0.14); transform: translateY(-2px); }
  .stop .icon { font-size: 20px; display: block; margin-bottom: 4px; }
  .stop .name { font-size: 11.5px; font-weight: 800; display: block; }
  .stop .ms { font-family: ui-monospace, Menlo, monospace; font-size: 10.5px; color: var(--muted); }
  .detail {
    padding: 12px 14px; border-radius: 11px; border: 1px solid var(--border);
    background: var(--subtle); font-size: 13px; line-height: 1.5;
  }
  .detail strong { color: var(--blue); }
</style>
</head>
<body>
<div class="card">
  <div class="top">
    <div class="url-bar">🔒 https://shop.example.com/deals</div>
    <button type="button" class="play-btn" id="playBtn">▶ Run Full Journey</button>
  </div>

  <div class="stops" id="stopsGrid">
    <button type="button" class="stop active" data-idx="0">
      <span class="icon">📖</span>
      <span class="name">1. DNS</span>
      <span class="ms">~15 ms</span>
    </button>
    <button type="button" class="stop" data-idx="1">
      <span class="icon">🤝</span>
      <span class="name">2. TCP + TLS</span>
      <span class="ms">~35 ms</span>
    </button>
    <button type="button" class="stop" data-idx="2">
      <span class="icon">📦</span>
      <span class="name">3. CDN Edge</span>
      <span class="ms">~12 ms</span>
    </button>
    <button type="button" class="stop" data-idx="3">
      <span class="icon">🍳</span>
      <span class="name">4. Server</span>
      <span class="ms">~85 ms</span>
    </button>
    <button type="button" class="stop" data-idx="4">
      <span class="icon">🎨</span>
      <span class="name">5. Paint</span>
      <span class="ms">~16 ms</span>
    </button>
  </div>

  <div class="detail" id="detailBox"></div>
</div>

<script>
(function() {
  var info = [
    '<strong>1. DNS Phonebook (~15 ms):</strong> Computers only speak IP numbers, not names. Your browser asks DNS: <em>"Where is shop.example.com?"</em> and gets back <code>104.21.8.40</code>—then caches it so the next click skips this step.',
    '<strong>2. TCP + TLS Handshake (~35 ms):</strong> Before sending a single password or cookie, your browser and the server exchange public keys and snap a private encrypted tunnel shut so coffee-shop Wi-Fi snoopers only see scrambled noise.',
    '<strong>3. CDN Neighborhood Locker (~12 ms):</strong> Why fly all the way to Virginia for an image or CSS file? If a nearby CDN edge server in your city already has a fresh copy, the journey finishes right here in 12 ms!',
    '<strong>4. Origin Server Kitchen (~85 ms):</strong> On a cache miss or dynamic API call, your request reaches the backend, checks your auth token, queries Postgres, and streams HTML or JSON back down the pipe.',
    '<strong>5. Browser Streaming Paint (~16 ms):</strong> Chrome doesn\'t wait for the whole HTML file to finish downloading—it starts building the DOM tree as chunks arrive, fetches CSS/JS, calculates box layout, and paints pixels!'
  ];

  var stops = document.querySelectorAll(".stop");
  var detail = document.getElementById("detailBox");
  var timer = 0;

  function select(i) {
    stops.forEach(function(s, idx) { s.classList.toggle("active", idx === i); });
    detail.innerHTML = info[i];
  }

  stops.forEach(function(s) {
    s.addEventListener("click", function() {
      if (timer) clearInterval(timer);
      select(Number(s.getAttribute("data-idx")));
    });
  });

  document.getElementById("playBtn").addEventListener("click", function() {
    if (timer) clearInterval(timer);
    var cur = 0;
    select(0);
    timer = setInterval(function() {
      cur++;
      if (cur >= 5) { clearInterval(timer); return; }
      select(cur);
    }, 950);
  });

  select(0);
})();
</script>
</body>
</html>
```

---

## 3. Read Chrome's Waterfall Bar in One Glance

Next time you open Chrome DevTools $\to$ **Network**, every colored bar maps straight to our 5 stops:

```html preview title="Chrome Network Waterfall Bar Decoded"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Chrome Network Waterfall Bar Decoded</title>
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
      --motion-total: 2240ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">BROWSER NETWORKING · DEVTOOLS WATERFALL</p>
    <h1>Chrome Network Waterfall Bar Decoded</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 412" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="chrome-network-waterfall-title chrome-network-waterfall-desc">
        <title id="chrome-network-waterfall-title">Chrome Network Waterfall Bar Decoded</title>
        <desc id="chrome-network-waterfall-desc">Proportional four-phase Chrome network waterfall timeline: Queueing &amp; DNS, Initial Connection &amp; SSL, Waiting (TTFB), and Content Download.</desc>
        <defs>
          <pattern id="chrome-network-waterfall-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="chrome-network-waterfall-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="chrome-network-waterfall-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="chrome-network-waterfall-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="chrome-network-waterfall-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#chrome-network-waterfall-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="24" y="16" width="912" height="148" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.9"/>
        <rect class="dd-mask" x="36" y="20" width="436" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="254" y="29" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CHROME DEVTOOLS NETWORK WATERFALL · PROPORTIONAL TIME SCALE (0 MS → TOTAL)</text>
        <line class="dd-rule" x1="48" y1="40" x2="48" y2="156" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="2,3"/>
        <text class="dd-txt-soft" x="48" y="184" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">0%</text>
        <line class="dd-rule" x1="208" y1="40" x2="208" y2="156" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="2,3"/>
        <text class="dd-txt-soft" x="208" y="184" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">DNS</text>
        <line class="dd-rule" x1="432" y1="40" x2="432" y2="156" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="2,3"/>
        <text class="dd-txt-soft" x="432" y="184" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">TLS</text>
        <line class="dd-rule" x1="736" y1="40" x2="736" y2="156" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="2,3"/>
        <text class="dd-txt-soft" x="736" y="184" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">TTFB</text>
        <line class="dd-rule" x1="912" y1="40" x2="912" y2="156" stroke="rgba(45,49,66,0.12)" stroke-width="1" stroke-dasharray="2,3"/>
        <text class="dd-txt-soft" x="912" y="184" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">DONE</text>
        <line class="dd-line-muted" x1="36" y1="200" x2="928" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#chrome-network-waterfall-arrow)"/>
      <g data-motion-item data-step="1" aria-label="Step 1: Queueing &amp; DNS">
        <rect class="dd-mask" x="48" y="44" width="160" height="20" rx="3" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="48" y="44" width="160" height="20" rx="3" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="128" y="57" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#2d3142">QUEUE + DNS</text>
        <line class="dd-line-muted" x1="128" y1="206" x2="128" y2="236" stroke="#4f5d75" stroke-width="1.1"/>
        <circle class="dd-txt-ink" cx="128" cy="200" r="4" fill="#2d3142"/>
        <rect class="dd-mask" x="24" y="236" width="208" height="100" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="24" y="236" width="208" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
        <rect class="dd-tag-soft" x="196" y="242" width="28" height="13" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="210.0" y="251.5" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">01</text>
        <text class="dd-txt-ink" x="128" y="268" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Queueing &amp; DNS</text>
        <text class="dd-txt-muted" x="128" y="282" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Find IP in the phonebook</text>
        <text class="dd-txt-soft" x="128" y="295" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Browser queue + resolver</text>
      </g>
      <g data-motion-item data-step="2" aria-label="Step 2: Connection &amp; SSL">
        <rect class="dd-mask" x="208" y="72" width="224" height="20" rx="3" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="208" y="72" width="224" height="20" rx="3" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
        <text class="dd-txt-ink" x="320" y="85" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#2d3142">TCP + TLS LOCK</text>
        <line class="dd-line-muted" x1="320" y1="206" x2="320" y2="236" stroke="#4f5d75" stroke-width="1.1"/>
        <circle class="dd-txt-ink" cx="320" cy="200" r="4" fill="#2d3142"/>
        <rect class="dd-mask" x="248" y="236" width="208" height="100" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="248" y="236" width="208" height="100" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.1" stroke-dasharray="4,4"/>
        <rect class="dd-tag-focal" x="420" y="242" width="28" height="13" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="434.0" y="251.5" fill="#bf4520" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">02</text>
        <text class="dd-txt-ink" x="352" y="268" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Connection &amp; SSL</text>
        <text class="dd-txt-muted" x="352" y="282" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Knock &amp; lock TLS tunnel</text>
        <text class="dd-txt-soft" x="352" y="295" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SYN/ACK + cert handshake</text>
      </g>
      <g data-motion-item data-step="3" aria-label="Step 3: Waiting (TTFB)">
        <rect class="dd-mask" x="432" y="100" width="304" height="20" rx="3" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="432" y="100" width="304" height="20" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-accent" x="584" y="113" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#bf4520">WAITING (TTFB)</text>
        <line class="dd-line-accent" x1="584" y1="208" x2="584" y2="236" stroke="#bf4520" stroke-width="1.1"/>
        <circle class="dd-txt-accent" cx="584" cy="200" r="6" fill="#bf4520"/>
        <rect class="dd-mask" x="472" y="236" width="224" height="100" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="472" y="236" width="224" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.4"/>
        <rect class="dd-tag-focal" x="628" y="242" width="60" height="13" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="658.0" y="251.5" fill="#bf4520" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">03 · TTFB</text>
        <text class="dd-txt-accent" x="584" y="268" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waiting (TTFB)</text>
        <text class="dd-txt-muted" x="584" y="282" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Packet + SQL / AI thinking</text>
        <text class="dd-txt-soft" x="584" y="295" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Longest server-side wait</text>
      </g>
      <g data-motion-item data-step="4" aria-label="Step 4: Content Download">
        <rect class="dd-mask" x="736" y="128" width="176" height="20" rx="3" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="736" y="128" width="176" height="20" rx="3" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="824" y="141" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#2d3142">DOWNLOAD</text>
        <line class="dd-line-muted" x1="824" y1="206" x2="824" y2="236" stroke="#4f5d75" stroke-width="1.1"/>
        <circle class="dd-txt-ink" cx="824" cy="200" r="4" fill="#2d3142"/>
        <rect class="dd-mask" x="712" y="236" width="224" height="100" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="712" y="236" width="224" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <rect class="dd-tag-muted" x="900" y="242" width="28" height="13" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="914.0" y="251.5" fill="#4f5d75" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">04</text>
        <text class="dd-txt-ink" x="824" y="268" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Download</text>
        <text class="dd-txt-muted" x="824" y="282" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stream response bytes</text>
        <text class="dd-txt-soft" x="824" y="295" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Read chunks into tab</text>
      </g>
        <line class="dd-rule" x1="24" y1="368" x2="936" y2="368" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="388" fill="#5a6580" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
        <rect class="dd-box-input" x="92" y="379" width="16" height="12" rx="3" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="114" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Queue &amp; DNS</text>
        <rect class="dd-box-security" x="198" y="379" width="16" height="12" rx="3" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="220" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TCP &amp; TLS handshake</text>
        <rect class="dd-box-focal" x="348" y="379" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="370" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Server TTFB bottleneck</text>
        <rect class="dd-box-store" x="514" y="379" width="16" height="12" rx="3" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="536" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Response stream</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

---

## 4. Explore This Folder

<cards cols="2">
<card title="Cookies vs Bearer Tokens" icon="shield" badge="01" href="./01-COOKIES-VS-BEARER-TOKENS-STICKERS-VS-BADGES.md">

Automatic browser stickers vs manual ID badges—and why only one of them triggers CSRF.

</card>
<card title="CORS: Who Blocked Your Request?" icon="warning" badge="02" href="./02-CORS-WHO-IS-ACTUALLY-BLOCKING-YOUR-REQUEST.md">

Plot twist: the server usually processed your request fine—your own browser hid the answer!

</card>
<card title="Polling vs SSE vs WebSockets" icon="bolt" badge="03" href="./03-POLLING-SSE-AND-WEBSOCKETS-PICKING-THE-RIGHT-PIPE.md">

Why ChatGPT & Claude stream tokens over plain one-way SSE instead of heavy WebSockets.

</card>
<card title="CDNs & ETag Caching" icon="globe" badge="04" href="./04-CDN-AND-HTTP-CACHING-THE-NEIGHBORHOOD-LOCKER.md">

Neighborhood parcel lockers, content hashes, and 0-byte `304 Not Modified` nods.

</card>
</cards>

> **One-Line Rule of Thumb**: Before blaming frontend code for a slow or broken request, open the Network tab and pinpoint which of the 5 relay stops dropped the baton.
