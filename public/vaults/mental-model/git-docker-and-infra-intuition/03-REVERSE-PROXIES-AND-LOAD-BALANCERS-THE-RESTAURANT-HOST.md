# Nginx & API Gateways: The Restaurant Host Stand

> [!TIP]
> **The 5-Second Mental Model**: You never let hungry street customers walk straight into a restaurant kitchen and yell at individual chefs! A **Reverse Proxy (`Nginx`, `Caddy`, `Envoy`, `AWS ALB`, `Cloudflare`)** is the **polite host stand at the front door**—one clean public address that checks coats (`HTTPS`), hands out menus (`Static Files`), and seats guests evenly across healthy chefs (`Load Balancing`)!

---

## 1. Wait—Why Is It Called a *Reverse* Proxy?

The word "reverse" confuses everyone until you look at **which side of the internet the middleman stands on**:
- **Forward Proxy (VPN / Office Firewall)** = stands in front of **the browser** to hide *which user* is asking.
- **Reverse Proxy (Nginx / Cloudflare / ALB)** = stands in front of **your servers** to hide *which backend machine* is answering!

Five everyday jobs your Node/Python/Go app should **hand off** to the front desk instead of doing itself:
1. **TLS / HTTPS Termination**: Unlocks SSL certificates at the front door; talks plain fast HTTP inside your private VPC.
2. **Path Routing**: `/api/*` goes to FastAPI `:8000`; `/*` goes to Next.js `:3000`—all under **one domain** (bye-bye CORS!).
3. **Load Balancing & Health Checks**: If Server #2 hangs, the host stand stops seating guests there within 2 seconds!
4. **Gzip / Brotli Compression & Rate Limiting**: Blocks `1,000 req/sec` scrapers before they ever touch your database.

---

## 2. Interactive Restaurant Host Stand: Route Traffic & Knock Out a Server!

Click the incoming requests below, then toggle **🤒 Make API-2 Sick** to watch zero-downtime failover!

```html preview title="Restaurant Host Stand — Reverse Proxy Routing & Automatic Failover"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --amber: #d97706; --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .box { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .btns { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn.sick { border-color: var(--rose); color: var(--rose); margin-left: auto; }
  .chefs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 11px; }
  @media (max-width: 580px) { .chefs { grid-template-columns: 1fr; } }
  .chef { padding: 11px; border-radius: 10px; border: 1.5px solid var(--border); background: var(--subtle); text-align: center; transition: all 0.2s; }
  .chef.lit { border-color: var(--green); background: rgba(16,185,129,0.14); transform: translateY(-2px); }
  .chef.down { border-color: var(--rose); opacity: 0.55; }
  .chef h4 { font-size: 12px; margin-bottom: 4px; }
  .chef span { font-size: 11px; font-family: ui-monospace, Menlo, monospace; color: var(--muted); }
  .log { padding: 10px 12px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; }
</style>
</head>
<body>
<div class="box">
  <div class="btns">
    <button type="button" class="btn" id="bStatic">🖼️ GET /hero.webp</button>
    <button type="button" class="btn" id="bApi">📦 POST /api/orders</button>
    <button type="button" class="btn sick" id="bSick">🤒 Toggle API-2 Down</button>
  </div>

  <div class="chefs">
    <div class="chef" id="cStatic">
      <h4>⚡ Nginx Disk Cache</h4>
      <span>/static/* (0.4 ms)</span>
    </div>
    <div class="chef" id="cApi1">
      <h4>👨‍🍳 API Server #1</h4>
      <span>10.0.1.11:8000 (Healthy)</span>
    </div>
    <div class="chef" id="cApi2">
      <h4>👩‍🍳 API Server #2</h4>
      <span id="sApi2">10.0.1.12:8000 (Healthy)</span>
    </div>
  </div>

  <div class="log" id="hostLog">Click <strong>POST /api/orders</strong> multiple times to watch Round-Robin load balancing!</div>
</div>

<script>
(function() {
  var turn = 0;
  var api2Sick = false;

  function clearLit() {
    ["cStatic", "cApi1", "cApi2"].forEach(function(id) {
      document.getElementById(id).classList.remove("lit");
    });
  }

  document.getElementById("bStatic").addEventListener("click", function() {
    clearLit();
    document.getElementById("cStatic").classList.add("lit");
    document.getElementById("hostLog").innerHTML = '<strong>⚡ Served at the Front Door (0.4 ms):</strong> Nginx handed back <code>hero.webp</code> straight from cache—your Node/Python servers didn\'t lift a finger!';
  });

  document.getElementById("bApi").addEventListener("click", function() {
    clearLit();
    var target = (!api2Sick && turn % 2 === 1) ? 2 : 1;
    turn++;
    document.getElementById("cApi" + target).classList.add("lit");
    document.getElementById("hostLog").innerHTML = api2Sick
      ? '<strong>🛡️ Zero-Downtime Reroute!</strong> Host stand knows API-2 failed its <code>/healthz</code> check, so 100% of orders go smoothly to <strong>API Server #1</strong>!'
      : '<strong>🍽️ Round-Robin Seated:</strong> Unwrapped HTTPS at front desk and forwarded request to <strong>API Server #' + target + '</strong>.';
  });

  document.getElementById("bSick").addEventListener("click", function() {
    api2Sick = !api2Sick;
    clearLit();
    document.getElementById("cApi2").classList.toggle("down", api2Sick);
    document.getElementById("sApi2").textContent = api2Sick ? "10.0.1.12:8000 (502 SICK!)" : "10.0.1.12:8000 (Healthy)";
    document.getElementById("hostLog").innerHTML = api2Sick
      ? '<strong style="color:var(--rose)">API Server #2 crashed!</strong> Now click <strong>POST /api/orders</strong>—customers won\'t notice a thing!'
      : '<strong style="color:var(--green)">API Server #2 passed /healthz!</strong> Welcomed back into rotation.';
  });
})();
</script>
</body>
</html>
```

```mermaid
flowchart LR
  User["Browser (HTTPS :443)"] --> Proxy["Reverse Proxy / Host Stand"]
  Proxy -->|"/* (Frontend)"| Next["Next.js (:3000)"]
  Proxy -->|"/api/* (Round-Robin)"| API1["FastAPI #1 (:8000)"]
  Proxy -->|"/api/* (Round-Robin)"| API2["FastAPI #2 (:8000)"]
```

> **One-Line Rule of Thumb**: Keep `/healthz` endpoints honest (check DB reachability!) and put frontend + API behind one reverse-proxy domain whenever you want CORS headaches to vanish forever.
