# Cloudflare Workers & Edge Compute

Cloudflare Workers is a serverless platform that runs JavaScript/TypeScript/Wasm at the edge in 300+ cities worldwide. Unlike AWS Lambda (which runs in containers in a few regions), Workers use **V8 isolates** -- the same runtime that powers Chrome -- giving them near-zero cold starts and global distribution by default.

---

## Table of Contents

1. [V8 Isolates vs Containers](#v8-isolates-vs-containers)
2. [Workers Runtime](#workers-runtime)
3. [Workers KV](#workers-kv)
4. [Durable Objects](#durable-objects)
5. [Hyperdrive](#hyperdrive)
6. [Runtime Limits](#runtime-limits)
7. [Architecture Patterns](#architecture-patterns)
8. [Common Interview Questions](#common-interview-questions)

---

## V8 Isolates vs Containers

```html preview title="V8 Isolates vs Containers Memory Density & CPU vs Wall-Clock Billing Explorer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 14px 16px; display: flex; flex-direction: column; gap: 9px; }
  .controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
    gap: 10px; align-items: center;
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 12px;
  }
  .ctrl-item { display: flex; flex-direction: column; gap: 3px; font-variant-numeric: tabular-nums; }
  .ctrl-lbl { display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 600; color: var(--ink); }
  .ctrl-lbl span:last-child { color: var(--accent); font-weight: 800; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  input[type="range"] { width: 100%; accent-color: var(--accent); cursor: pointer; margin: 0; }
  .mode-box { display: flex; justify-content: flex-end; align-items: center; gap: 6px; flex-wrap: wrap; }
  .cold-btn {
    border: 1px solid var(--border); background: var(--panel-alt); color: var(--ink);
    font: inherit; font-weight: 700; font-size: 11.5px; padding: 5px 10px;
    border-radius: 6px; cursor: pointer;
  }
  .cold-btn.active {
    background: color-mix(in srgb, var(--warn) 16%, var(--panel));
    border-color: var(--warn); color: var(--warn);
  }
  .canvas-box {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px 6px;
  }
  svg { display: block; width: 100%; height: auto; }
  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr));
    gap: 8px;
  }
  .s-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 7px;
    padding: 7px 10px; font-variant-numeric: tabular-nums;
  }
  .s-lbl { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
  .s-val { font-size: 14.5px; font-weight: 800; color: var(--ink); margin-top: 2px; }
  .s-sub { font-size: 11px; color: var(--muted); margin-top: 1px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="ctrl-item">
      <div class="ctrl-lbl"><span>Concurrent Tenants (N)</span><span id="lblTenants">12</span></div>
      <input type="range" id="rngTenants" min="1" max="32" step="1" value="12" oninput="update()" />
    </div>
    <div class="ctrl-item">
      <div class="ctrl-lbl"><span>Async I/O Wait (fetch / DB)</span><span id="lblIo">480 ms</span></div>
      <input type="range" id="rngIo" min="20" max="1200" step="20" value="480" oninput="update()" />
    </div>
    <div class="mode-box">
      <button type="button" class="cold-btn active" id="coldBtn" onclick="toggleCold()">Cold Start Spike: ON</button>
    </div>
  </div>

  <div class="canvas-box">
    <svg id="isoSvg" viewBox="0 0 900 252" role="img" aria-label="V8 Isolates vs Container Memory Footprint and CPU vs Wall-Clock Billing Timeline"></svg>
  </div>

  <div class="stats" id="statsRow"></div>
</div>

<script>
(function() {
  var state = {
    tenants: 12,
    ioMs: 480,
    cpuMs: 4,
    coldStart: true
  };

  window.toggleCold = function() {
    state.coldStart = !state.coldStart;
    var btn = document.getElementById('coldBtn');
    btn.classList.toggle('active', state.coldStart);
    btn.textContent = state.coldStart ? 'Cold Start Spike: ON' : 'Cold Start Spike: OFF (Warm)';
    render();
  };

  window.update = function() {
    state.tenants = parseInt(document.getElementById('rngTenants').value, 10);
    state.ioMs = parseInt(document.getElementById('rngIo').value, 10);
    document.getElementById('lblTenants').textContent = String(state.tenants);
    document.getElementById('lblIo').textContent = state.ioMs + ' ms';
    render();
  };

  function render() {
    var n = state.tenants;
    var io = state.ioMs;
    var cpu = state.cpuMs; // 2ms pre-IO + 2ms post-IO
    var contCold = state.coldStart ? 220 : 0;
    var isoCold = state.coldStart ? 3 : 0;

    // Memory model:
    // Container: ~35MB OS/Node runtime + ~7MB user heap = 42MB duplicated per tenant container
    // Isolate: 32MB shared workerd V8 process once + ~1.8MB isolated V8 heap per tenant
    var contRam = n * 42;
    var isoRam = Math.round((32 + n * 1.8) * 10) / 10;
    var densityRatio = (contRam / isoRam).toFixed(1);

    var contWallMs = contCold + cpu + io;
    var isoWallMs = isoCold + cpu + io;
    var unbilledPct = Math.round((io / (cpu + io)) * 1000) / 10;

    var svg = document.getElementById('isoSvg');
    var o = '';

    // LEFT PANEL (x=8..434): Host Memory Architecture & Density
    o += '<rect x="8" y="8" width="426" height="236" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.4"/>';
    o += '<text x="20" y="26" font-size="10.5" font-weight="800" fill="var(--ink)">1. HOST MEMORY FOOTPRINT (' + n + ' TENANT WORKLOADS)</text>';

    // Container sub-box (y=36..132)
    o += '<rect x="18" y="36" width="406" height="94" rx="6" fill="var(--panel)" stroke="var(--warn)" stroke-width="1.3"/>';
    o += '<text x="28" y="51" font-size="9.5" font-weight="700" fill="var(--warn)">Containers (Lambda): ' + n + 'x MicroVM + Guest OS + Runtime</text>';
    o += '<text x="414" y="51" text-anchor="end" font-size="9.5" font-family="monospace" font-weight="800" fill="var(--warn)">' + contRam + ' MB</text>';

    // Draw up to 16 mini container blocks (2 rows of 8), or scaled blocks for 32
    for (var c = 0; c < n; c++) {
      var col = c % 16;
      var row = Math.floor(c / 16);
      var bx = 26 + col * 24.4;
      var by = 58 + row * 31;
      o += '<rect x="' + bx + '" y="' + by + '" width="21.5" height="26" rx="3" fill="color-mix(in srgb, var(--warn) 18%, var(--panel-alt))" stroke="var(--warn)" stroke-width="0.9"/>';
      o += '<rect x="' + (bx + 2) + '" y="' + (by + 2) + '" width="17.5" height="14" rx="1.5" fill="var(--warn)" opacity="0.75"/>';
      o += '<text x="' + (bx + 10.7) + '" y="' + (by + 11.5) + '" text-anchor="middle" font-size="6.8" font-weight="700" fill="#fff">OS</text>';
      o += '<text x="' + (bx + 10.7) + '" y="' + (by + 23) + '" text-anchor="middle" font-size="6.8" font-family="monospace" fill="var(--ink)">JS</text>';
    }

    // Isolate sub-box (y=138..234)
    o += '<rect x="18" y="138" width="406" height="96" rx="6" fill="var(--panel)" stroke="var(--good)" stroke-width="1.4"/>';
    o += '<text x="28" y="153" font-size="9.5" font-weight="700" fill="var(--good)">Cloudflare workerd: 1 Shared V8 Process + ' + n + ' Isolate Heaps</text>';
    o += '<text x="414" y="153" text-anchor="end" font-size="9.5" font-family="monospace" font-weight="800" fill="var(--good)">' + isoRam + ' MB (' + densityRatio + 'x denser)</text>';

    // Shared V8 Engine Base block on left + N tiny isolate sandboxes on right
    o += '<rect x="26" y="162" width="92" height="62" rx="5" fill="color-mix(in srgb, var(--accent) 16%, var(--panel-alt))" stroke="var(--accent)" stroke-width="1.3"/>';
    o += '<text x="72" y="182" text-anchor="middle" font-size="9" font-weight="800" fill="var(--accent)">Shared V8</text>';
    o += '<text x="72" y="195" text-anchor="middle" font-size="8.5" fill="var(--ink)">workerd C++</text>';
    o += '<text x="72" y="210" text-anchor="middle" font-size="8.5" font-family="monospace" fill="var(--muted)">32 MB once</text>';

    for (var k = 0; k < n; k++) {
      var icol = k % 11;
      var irow = Math.floor(k / 11);
      var ix = 126 + icol * 26.2;
      var iy = 162 + irow * 21;
      o += '<rect x="' + ix + '" y="' + iy + '" width="23.5" height="18" rx="3" fill="color-mix(in srgb, var(--good) 20%, var(--panel-alt))" stroke="var(--good)" stroke-width="1"/>';
      o += '<text x="' + (ix + 11.7) + '" y="' + (iy + 12) + '" text-anchor="middle" font-size="7.5" font-family="monospace" font-weight="700" fill="var(--ink)">I' + (k + 1) + '</text>';
    }

    // RIGHT PANEL (x=448..892): Request Timeline & Billing Model
    o += '<rect x="448" y="8" width="444" height="236" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.4"/>';
    o += '<text x="460" y="26" font-size="10.5" font-weight="800" fill="var(--ink)">2. INVOCATION TIMELINE: WALL-CLOCK vs ACTIVE CPU BILLING</text>';

    var maxScaleMs = Math.max(contWallMs, 300);
    var barMaxW = 412;
    var scale = function(ms) { return Math.max(0, (ms / maxScaleMs) * barMaxW); };

    // Container Timeline (y=42..130)
    var cwCold = state.coldStart ? Math.max(46, scale(contCold)) : 0;
    var remW1 = barMaxW - cwCold;
    var cwCpu1 = 16;
    var cwCpu2 = 16;
    var cwIo = Math.max(40, remW1 - cwCpu1 - cwCpu2);

    o += '<text x="460" y="48" font-size="9.5" font-weight="700" fill="var(--ink)">Container Function (Bills Entire Wall-Clock Duration)</text>';
    var cx = 460;
    if (state.coldStart) {
      o += '<rect x="' + cx + '" y="56" width="' + cwCold + '" height="34" rx="4" fill="color-mix(in srgb, var(--bad) 24%, var(--panel))" stroke="var(--bad)" stroke-width="1.2"/>';
      o += '<text x="' + (cx + cwCold / 2) + '" y="71" text-anchor="middle" font-size="8.3" font-weight="700" fill="var(--bad)">Cold Init</text>';
      o += '<text x="' + (cx + cwCold / 2) + '" y="82" text-anchor="middle" font-size="8" font-family="monospace" fill="var(--ink)">220ms</text>';
      cx += cwCold + 2;
    }
    o += '<rect x="' + cx + '" y="56" width="' + cwCpu1 + '" height="34" rx="3" fill="var(--accent)"/>';
    cx += cwCpu1 + 2;
    o += '<rect x="' + cx + '" y="56" width="' + (cwIo - 6) + '" height="34" rx="4" fill="color-mix(in srgb, var(--warn) 22%, var(--panel))" stroke="var(--warn)" stroke-width="1.2" stroke-dasharray="4 2"/>';
    o += '<text x="' + (cx + (cwIo - 6) / 2) + '" y="71" text-anchor="middle" font-size="8.8" font-weight="700" fill="var(--warn)">Idle Await fetch() / DB: ' + io + ' ms</text>';
    o += '<text x="' + (cx + (cwIo - 6) / 2) + '" y="83" text-anchor="middle" font-size="8.2" font-weight="700" fill="var(--bad)">STILL BILLED (GB-sec wall-clock)</text>';
    cx += (cwIo - 4);
    o += '<rect x="' + cx + '" y="56" width="' + cwCpu2 + '" height="34" rx="3" fill="var(--accent)"/>';

    o += '<line x1="460" y1="100" x2="' + (cx + cwCpu2) + '" y2="100" stroke="var(--bad)" stroke-width="2"/>';
    o += '<text x="' + ((460 + cx + cwCpu2) / 2) + '" y="113" text-anchor="middle" font-size="9" font-family="monospace" font-weight="700" fill="var(--bad)">Billed Duration: ' + contWallMs + ' ms (100% of wall-clock)</text>';

    // Workers Isolate Timeline (y=136..232)
    o += '<text x="460" y="142" font-size="9.5" font-weight="700" fill="var(--ink)">Cloudflare Worker Isolate (Bills Active CPU ms Only)</text>';
    var wx = 460;
    var iwCold = state.coldStart ? 26 : 0;
    if (state.coldStart) {
      o += '<rect x="' + wx + '" y="150" width="' + iwCold + '" height="34" rx="4" fill="color-mix(in srgb, var(--good) 20%, var(--panel))" stroke="var(--good)" stroke-width="1.2"/>';
      o += '<text x="' + (wx + iwCold / 2) + '" y="165" text-anchor="middle" font-size="7.5" font-weight="700" fill="var(--good)">TLS</text>';
      o += '<text x="' + (wx + iwCold / 2) + '" y="176" text-anchor="middle" font-size="7.5" font-family="monospace" fill="var(--ink)">3ms</text>';
      wx += iwCold + 2;
    }
    o += '<rect x="' + wx + '" y="150" width="18" height="34" rx="3" fill="var(--accent)"/>';
    var cpu1Center = wx + 9;
    wx += 20;
    var iwIo = Math.max(120, Math.min(barMaxW - (wx - 460) - 22, cwIo + (cwCold > 0 ? cwCold - iwCold : 0) - 8));
    o += '<rect x="' + wx + '" y="150" width="' + iwIo + '" height="34" rx="4" fill="var(--panel)" stroke="var(--border)" stroke-width="1.2" stroke-dasharray="4 3"/>';
    o += '<text x="' + (wx + iwIo / 2) + '" y="165" text-anchor="middle" font-size="8.8" font-weight="700" fill="var(--muted)">Async I/O Wait: ' + io + ' ms (Isolate yielded)</text>';
    o += '<text x="' + (wx + iwIo / 2) + '" y="177" text-anchor="middle" font-size="8.4" font-weight="800" fill="var(--good)">$0 BILLED (0 ms counted toward limits.cpu_ms)</text>';
    wx += iwIo + 2;
    o += '<rect x="' + wx + '" y="150" width="18" height="34" rx="3" fill="var(--accent)"/>';
    var cpu2Center = wx + 9;

    o += '<circle cx="' + cpu1Center + '" cy="195" r="3.5" fill="var(--accent)"/>';
    o += '<circle cx="' + cpu2Center + '" cy="195" r="3.5" fill="var(--accent)"/>';
    o += '<text x="670" y="212" text-anchor="middle" font-size="9" font-family="monospace" font-weight="800" fill="var(--good)">Billed CPU: ' + cpu.toFixed(1) + ' ms (2ms parse + 2ms serialize; ' + unbilledPct + '% I/O free)</text>';
    o += '<text x="670" y="227" text-anchor="middle" font-size="8.5" fill="var(--muted)">Workers Paid ceiling: 30,000 ms default -> up to 300,000 ms (5 min) via limits.cpu_ms</text>';

    svg.innerHTML = o;

    document.getElementById('statsRow').innerHTML =
      '<div class="s-card">' +
        '<div class="s-lbl">Host RAM (' + n + ' Tenants)</div>' +
        '<div class="s-val" style="color:var(--good)">' + isoRam + ' MB vs ' + contRam + ' MB</div>' +
        '<div class="s-sub">' + densityRatio + 'x higher isolate density</div>' +
      '</div>' +
      '<div class="s-card">' +
        '<div class="s-lbl">Cold-Start P99</div>' +
        '<div class="s-val">' + (state.coldStart ? '~3 ms vs ~220 ms' : '0 ms (Warm)') + '</div>' +
        '<div class="s-sub">' + (state.coldStart ? 'Hidden inside TLS handshake' : 'Reusing warm isolate/container') + '</div>' +
      '</div>' +
      '<div class="s-card">' +
        '<div class="s-lbl">Billed Compute Time</div>' +
        '<div class="s-val" style="color:var(--accent)">' + cpu.toFixed(1) + ' ms vs ' + contWallMs + ' ms</div>' +
        '<div class="s-sub">' + io + ' ms I/O wait = 0 CPU ms</div>' +
      '</div>' +
      '<div class="s-card">' +
        '<div class="s-lbl">Node &amp; CPU Limits</div>' +
        '<div class="s-val">300,000 ms Max CPU</div>' +
        '<div class="s-sub">nodejs_compat + limits.cpu_ms</div>' +
      '</div>';
  }

  render();
})();
</script>
</body>
</html>
```

### Why Isolates Are Faster

| Aspect | Container (Lambda) | V8 Isolate (Workers) |
| ------ | ------------------ | -------------------- |
| **Cold start** | 100-500ms (provision container, load runtime) | <5ms (create isolate in existing V8 process) |
| **Memory overhead** | ~35MB base (Node.js runtime) | <1MB per isolate |
| **Isolation** | OS-level (full process isolation) | V8 sandbox (memory isolation, shared CPU) |
| **Startup** | Pull image, boot OS, load runtime, init code | Instantiate isolate, compile code |
| **Global deploy** | Must configure per-region | Automatic in all 300+ PoPs |

### Trade-offs & Compatibility

- **No local OS filesystem** -- Workers have no persistent `/tmp` disk (an in-memory virtual `node:fs` is available under `nodejs_compat`, and durable data belongs in R2, KV, D1, or Durable Objects)
- **No C++ native addons** -- Cannot load compiled Node.js `.node` binaries, though WebAssembly (`.wasm`) is natively supported
- **Web Standards + `nodejs_compat`** -- Built on Web Standards APIs (`fetch`, `Request`, `Response`, Web Crypto, Streams) plus extensive Node.js built-in compatibility (`node:buffer`, `node:crypto`, `node:stream`, `node:events`, `node:AsyncLocalStorage`, `node:net`, etc.) when `compatibility_flags = ["nodejs_compat"]` is enabled in `wrangler.toml`
- **CPU limits** -- 10ms (Free) or 30s default on Workers Paid, **configurable up to 5 minutes (`300,000` ms)** via `limits = { cpu_ms = 300000 }` (I/O wait time does not count against CPU limits)
- **Memory limits** -- 128 MB heap per isolate

---

## Workers Runtime

### Basic Worker

```javascript
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/hello") {
      return new Response(JSON.stringify({ message: "Hello from the edge!" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Proxy to origin
    return fetch(request);
  },

  // Scheduled (cron) handler
  async scheduled(event, env, ctx) {
    // Runs on a cron schedule
    await env.MY_KV.put("last_cron", new Date().toISOString());
  },

  // Queue consumer
  async queue(batch, env) {
    for (const message of batch.messages) {
      console.log(message.body);
      message.ack();
    }
  },
};
```

### Request Lifecycle

```
User in Tokyo
     |
     v (nearest PoP)
+------------------+
| Cloudflare Tokyo |
| +--------+       |
| | Worker |       |  <-- Your code runs HERE (edge)
| +--------+       |
+------------------+
     |
     v (if needed)
+------------------+
| Origin Server    |  <-- Your backend (optional with Workers)
| (us-east-1)     |
+------------------+
```

### Environment Bindings

Workers access services through `env` bindings (like dependency injection):

```javascript
// wrangler.toml
// [[kv_namespaces]]
// binding = "MY_KV"
// id = "abc123"
//
// [[r2_buckets]]
// binding = "MY_BUCKET"
// bucket_name = "my-bucket"
//
// [[d1_databases]]
// binding = "MY_DB"
// database_id = "def456"

export default {
  async fetch(request, env) {
    // KV
    const value = await env.MY_KV.get("key");

    // R2
    const object = await env.MY_BUCKET.get("file.jpg");

    // D1
    const results = await env.MY_DB.prepare("SELECT * FROM users WHERE id = ?")
      .bind(1)
      .all();

    // Durable Object
    const id = env.MY_DO.idFromName("room-123");
    const stub = env.MY_DO.get(id);
    const response = await stub.fetch(request);
  },
};
```

---

## Workers KV

A global, low-latency key-value store optimized for **read-heavy workloads**.

```
Write in us-east-1
     |
     v
+------------------+
| Central Store    |  <-- Writes go to central
+------------------+
     |
     v (async replication, <60s)
+--------+  +--------+  +--------+
| Tokyo  |  | London |  | Sydney |  <-- Reads from nearest PoP
| cache  |  | cache  |  | cache  |
+--------+  +--------+  +--------+
```

### Characteristics

| Feature | Details |
| ------- | ------- |
| **Consistency** | Eventually consistent (writes propagate in <60s globally) |
| **Latency** | <10ms reads from edge cache |
| **Max key size** | 512 bytes |
| **Max value size** | 25 MB |
| **Max keys** | Unlimited |
| **Operations** | get, put, delete, list |
| **TTL** | Optional expiration per key |

### When to Use KV

| Good For | Bad For |
| -------- | ------- |
| Configuration/feature flags | Strong consistency requirements |
| Static content (HTML/CSS/JS) | Counters or frequently updated data |
| Cached API responses | Multi-key transactions |
| User session data | Data with <60s freshness needs |

---

## Durable Objects

Durable Objects provide **strong consistency** and **stateful compute** at the edge. Each Durable Object is a single-threaded actor with its own storage.

```
+----------------------------------------------------------+
| Durable Object: ChatRoom "room-123"                       |
| +------------------------------------------------------+ |
| | JavaScript class instance (single-threaded)          | |
| | - In-memory state (this.connections, this.messages)  | |
| | - Transactional SQLite storage (this.ctx.storage)    | |
| | - WebSocket connections                              | |
| +------------------------------------------------------+ |
| Location: auto-selected based on first request            |
+----------------------------------------------------------+
```

### How They Work

```javascript
export class ChatRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sessions = [];
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") === "websocket") {
      const [client, server] = Object.values(new WebSocketPair());
      server.accept();
      this.sessions.push(server);

      server.addEventListener("message", (event) => {
        // Broadcast to all connected clients
        for (const session of this.sessions) {
          session.send(event.data);
        }
      });

      return new Response(null, { status: 101, webSocket: client });
    }

    // Transactional storage
    const count = (await this.ctx.storage.get("message_count")) || 0;
    await this.ctx.storage.put("message_count", count + 1);

    return new Response(JSON.stringify({ count: count + 1 }));
  }
}
```

### Key Properties

| Property | Details |
| -------- | ------- |
| **Consistency** | Strong (single-threaded, one instance globally) |
| **Location** | Auto-placed near first request, or hint with locationHint |
| **Storage** | Transactional key-value + SQLite (durable, replicated) |
| **WebSockets** | Native support for real-time connections |
| **Concurrency** | Single-threaded per object (no race conditions) |
| **Billing** | Per-request + wall-clock duration + storage |

### Use Cases

| Pattern | Example |
| ------- | ------- |
| **Collaborative editing** | Google Docs-like real-time editing |
| **Chat rooms** | Each room is a Durable Object |
| **Rate limiting** | Per-user counters with strong consistency |
| **Game state** | Multiplayer game sessions |
| **Distributed locks** | Coordination between Workers |
| **Shopping carts** | Per-user stateful sessions |

---

## Hyperdrive

Connection pooling and caching proxy for external databases (PostgreSQL, MySQL).

```
Worker (Tokyo)                    Without Hyperdrive           With Hyperdrive
     |                            Worker -> DB (us-east)       Worker -> Hyperdrive (edge)
     |                            TCP + TLS + Auth = ~200ms    Pooled conn = ~20ms
     v                                                         |
+------------------+                                           v
| Hyperdrive       |                                    +------------------+
| (connection pool |                                    | PostgreSQL       |
|  at edge)        | --------------------------------> | (us-east-1)     |
+------------------+                                    +------------------+
```

| Feature | Details |
| ------- | ------- |
| **Connection pooling** | Maintains warm connections to your database |
| **Query caching** | Caches read queries at the edge (configurable) |
| **Supported DBs** | PostgreSQL, MySQL (any that support standard protocols) |
| **Latency reduction** | Eliminates TCP/TLS handshake on every request |

---

## Runtime Limits

| Limit | Free Plan | Paid Plan (Workers Paid) |
| ----- | --------- | ------------------------ |
| **CPU time** | 10 ms per request | 30 s default, **configurable up to 5 minutes (`300,000` ms)** via `limits.cpu_ms` |
| **Memory** | 128 MB | 128 MB |
| **Request size** | 100 MB | 100 MB |
| **Response size** | Unlimited (streaming) | Unlimited (streaming) |
| **Subrequests (fetch)** | 50 per request | 1,000 per request (default; higher with unbound/custom limits) |
| **KV reads** | 100,000/day | Unlimited (pay-per-op) |
| **KV writes** | 1,000/day | Unlimited (pay-per-op) |
| **Environment vars** | 64 per Worker | 128 per Worker |
| **Worker size** | 3 MB (compressed) | 10 MB (compressed) |

```toml
# wrangler.toml -- enable Node.js APIs and raise Paid CPU ceiling up to 5 minutes
compatibility_date = "2025-01-01"
compatibility_flags = ["nodejs_compat"]

[limits]
cpu_ms = 300000 # 5 minutes max active CPU time per invocation
```

**CPU time vs wall-clock time:** CPU time is the actual time your code executes on the CPU. Waiting for network I/O (`fetch`, `KV.get`, `D1`, `R2`, LLM streaming) does **not** count toward `cpu_ms` and is not billed as CPU duration. A Worker that awaits three 500ms upstream `fetch` calls while spending 2ms parsing JSON consumes only 2ms of CPU time.

---

## Architecture Patterns

### Full-Stack at the Edge

```
Client
  |
  v
+--Workers-----------+
| Router (fetch)     |
| +--API Routes------+
| | /api/users  -> D1 query    |
| | /api/upload -> R2 put      |
| | /api/config -> KV get      |
| | /api/chat   -> Durable Obj |
| +--------------------------- +
| Static: Pages or KV          |
+-----------------------------+
```

### Workers as API Gateway

```
Client -> Worker (edge) -> Origin API (data center)
              |
              +-- Rate limiting (Durable Objects)
              +-- Auth validation (JWT verify)
              +-- Response caching (Cache API)
              +-- Request transformation
              +-- A/B testing (KV flags)
```

---

## Common Interview Questions

1. **How do V8 isolates differ from containers?** Isolates share a V8 engine process but have separate heaps. No cold start (unlike containers that need OS boot + runtime init). Trade-off: less isolation (shared process) and limited APIs (no filesystem, no native modules).

2. **What is the consistency model of Workers KV?** Eventually consistent. Writes propagate globally within ~60 seconds. Not suitable for data requiring strong consistency (use Durable Objects instead).

3. **When would you use Durable Objects vs KV?** KV: read-heavy, eventually consistent, simple key-value. Durable Objects: strong consistency, stateful compute, WebSockets, coordination between requests.

4. **What are the limitations of Workers?** 128 MB memory per isolate, 10ms (Free) or up to 5 minutes (`limits.cpu_ms = 300000` on Paid) active CPU time, no persistent local disk, and no C++ native Node addons (though most core `node:*` modules work via `nodejs_compat`). Compressed bundle size is capped at 3 MB (Free) / 10 MB (Paid).

5. **How does Cloudflare's edge differ from AWS Lambda@Edge?** Workers run in 300+ cities (vs Lambda@Edge in ~30 CloudFront PoPs). Workers have <5ms cold starts (vs 100ms+ for Lambda@Edge). Workers have richer storage primitives (KV, DO, D1, R2).

6. **How would you build a real-time chat application on Cloudflare?** Use Durable Objects as chat room actors with WebSocket support. Each room is a single-threaded DO instance. Messages broadcast to all connected clients. Message history stored in DO's transactional storage.

7. **What is Hyperdrive and why is it needed?** Workers run at the edge, far from databases. Each request would need TCP+TLS+auth handshake (~200ms). Hyperdrive maintains a connection pool at the edge, reducing latency to ~20ms. Also caches read queries.
