# CDNs & ETag Caching: The Neighborhood Parcel Locker

> [!TIP]
> **The 5-Second Mental Model**: Every modern web deploy uses **two completely opposite caching rules** side by side: **cache hashed files (`app.8f92a.js`) forever**, and **always double-check `index.html` with a tiny fingerprint (`ETag`)**!

---

## 1. The Secret Behind Instant Zero-Stale Deploys

Have you ever wondered why Next.js or Vite names your bundle `main.a91f3c.js` instead of `main.js`?

That ugly `a91f3c` hash is a **content fingerprint**. Change even **one character** of code, and the filename changes! That unlocks a magical two-file trick:

<figure>
  <svg viewBox="0 0 740 195" role="img" aria-label="Two-tier caching: unhashed index.html points to immutable hashed JS and CSS bundles">
    <defs>
      <marker id="cdn-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <polygon points="0,1 10,5 0,9" fill="#0ea5e9" />
      </marker>
    </defs>
    <rect x="16" y="34" width="290" height="128" rx="12" fill="rgba(245,158,11,0.10)" stroke="#f59e0b" stroke-width="1.8" />
    <text x="161" y="62" font-size="13" font-weight="700" text-anchor="middle" fill="#f59e0b">1. index.html (Entry Map — 2 KB)</text>
    <text x="161" y="88" font-size="11.5" text-anchor="middle" fill="currentColor">Cache-Control: no-cache + ETag</text>
    <text x="161" y="110" font-size="11" text-anchor="middle" fill="currentColor">Always asks: "New deploy yet?"</text>
    <text x="161" y="132" font-size="11" font-weight="700" text-anchor="middle" fill="#10b981">Unchanged? Instant 0 KB "304" nod!</text>

    <line x1="306" y1="98" x2="408" y2="98" stroke="#0ea5e9" stroke-width="2.4" marker-end="url(#cdn-arr)" />
    <text x="357" y="86" font-size="10.5" font-weight="700" text-anchor="middle" fill="#0ea5e9">points at</text>

    <rect x="414" y="34" width="310" height="128" rx="12" fill="rgba(16,185,129,0.10)" stroke="#10b981" stroke-width="1.8" />
    <text x="569" y="62" font-size="13" font-weight="700" text-anchor="middle" fill="#10b981">2. app.8f92a.js (Heavy Code — 450 KB)</text>
    <text x="569" y="88" font-size="11.5" text-anchor="middle" fill="currentColor">max-age=31536000, immutable</text>
    <text x="569" y="110" font-size="11" text-anchor="middle" fill="currentColor">Cached in Browser &amp; CDN for 1 full year!</text>
    <text x="569" y="132" font-size="11" font-weight="700" text-anchor="middle" fill="#0ea5e9">New deploy = brand-new filename!</text>
  </svg>
  <figcaption>Why hashed bundles never go stale: index.html acts as a tiny pointer that updates immediately, while heavy bundles stay cached for a year.</figcaption>
</figure>

> [!WARNING]
> **`Cache-Control: no-cache` does NOT mean "don't store in cache"!**
> In HTTP's quirky naming:
> - **`no-cache`** = *"Save a copy, just ask the server (`If-None-Match: ETag`) before reusing it."*
> - **`no-store`** = *"Top secret banking numbers—never write a single byte to disk!"*

---

## 2. Interactive Parcel Locker: Test Cold Miss, Edge Hit & `304` Check

Click through a user's requests in Tokyo when your database server sits across the ocean in Virginia:

```html preview title="Neighborhood CDN Locker & ETag 304 Simulator"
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
  .btns { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.active { border-color: var(--blue); background: rgba(14,165,233,0.14); color: var(--blue); }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
  .stat { padding: 10px; border-radius: 10px; background: var(--subtle); border: 1px solid var(--border); text-align: center; }
  .stat span { display: block; font-size: 10.5px; color: var(--muted); text-transform: uppercase; font-weight: 700; }
  .stat strong { font-family: ui-monospace, Menlo, monospace; font-size: 17px; margin-top: 2px; display: block; }
  .story { padding: 11px 13px; border-radius: 10px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; line-height: 1.5; }
</style>
</head>
<body>
<div class="box">
  <div class="btns">
    <button type="button" class="btn active" data-k="miss">1. First Visit (CDN Cold Miss)</button>
    <button type="button" class="btn" data-k="hit">2. Second Visitor in Tokyo (CDN Hit!)</button>
    <button type="button" class="btn" data-k="etag">3. Refresh index.html (ETag 304 Nod)</button>
  </div>

  <div class="stats">
    <div class="stat"><span>Status</span><strong id="stCode" style="color:var(--amber)">200 MISS</strong></div>
    <div class="stat"><span>Round-Trip Time</span><strong id="stTime">240 ms</strong></div>
    <div class="stat"><span>Bytes Downloaded</span><strong id="stBytes">450 KB</strong></div>
  </div>

  <div class="story" id="stStory"></div>
</div>

<script>
(function() {
  var cases = {
    miss: {
      code: "200 MISS", col: "var(--amber)", time: "240 ms", bytes: "450 KB",
      story: '<strong>Across the Pacific Once:</strong> Tokyo CDN locker doesn\'t have <code>app.8f92a.js</code> yet, so it fetches it from Virginia (240 ms) and tucks a copy into the Tokyo locker for everyone else.'
    },
    hit: {
      code: "200 HIT ⚡", col: "var(--green)", time: "11 ms", bytes: "450 KB",
      story: '<strong>20x Faster!</strong> The next 50,000 Tokyo visitors grab <code>app.8f92a.js</code> straight from the street-corner locker in 11 ms—your origin server doesn\'t even wake up!'
    },
    etag: {
      code: "304 NOT MODIFIED", col: "var(--blue)", time: "18 ms", bytes: "0.2 KB",
      story: '<strong>The Fingerprint Nod:</strong> Browser asks: <em>"I already have ETag <code>\\"v42\\"</code>—did it change?"</em> Server replies <code>304 Not Modified</code> with an empty body, saving 99% of bandwidth!'
    }
  };

  function pick(k) {
    var c = cases[k];
    document.getElementById("stCode").textContent = c.code;
    document.getElementById("stCode").style.color = c.col;
    document.getElementById("stTime").textContent = c.time;
    document.getElementById("stBytes").textContent = c.bytes;
    document.getElementById("stStory").innerHTML = c.story;
  }

  document.querySelectorAll("[data-k]").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll("[data-k]").forEach(function(x) { x.classList.remove("active"); });
      b.classList.add("active");
      pick(b.getAttribute("data-k"));
    });
  });
  pick("miss");
})();
</script>
</body>
</html>
```

```mermaid
flowchart LR
  Browser["Browser"] -->|"Hashed file (app.8f92a.js)"| Memory["0ms Local Disk/Memory Cache (1 Year)"]
  Browser -->|"Unhashed HTML (If-None-Match: v42)"| Edge["CDN / Origin Check"]
  Edge -->|"Same ETag"| Nod["304 Not Modified (0 KB Body)"]
  Edge -->|"New Deploy!"| Fresh["200 OK + New HTML pointing to app.99b1c.js"]
```

> **One-Line Rule of Thumb**: Never cache unhashed filenames forever, and never re-download hashed files twice—let `index.html` be nimble so hashed bundles can live forever.
