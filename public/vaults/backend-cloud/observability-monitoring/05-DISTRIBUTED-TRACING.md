# Distributed Tracing

A comprehensive guide to distributed tracing -- tracking requests as they flow through
microservices. Covers trace anatomy, context propagation, sampling strategies, trace
backends (Jaeger, Tempo), and correlation with logs and metrics.

---

## Table of Contents

1. [Why Distributed Tracing](#1-why-distributed-tracing)
2. [Anatomy of a Trace](#2-anatomy-of-a-trace)
3. [Context Propagation](#3-context-propagation)
4. [Sampling Strategies](#4-sampling-strategies)
5. [Trace Backends](#5-trace-backends)
6. [Correlating Signals](#6-correlating-signals)
7. [Instrumentation Patterns](#7-instrumentation-patterns)
8. [Best Practices](#8-best-practices)
9. [Common Interview Questions](#9-common-interview-questions)
10. [Quick Reference](#10-quick-reference)

---

## 1. Why Distributed Tracing

In microservices, a single user request may traverse 10+ services. When something goes
wrong, you need to know: **which service**, **how long**, and **what failed**.

```mermaid
flowchart LR
    Req["User Request"] --> GW["API Gateway"] --> Auth["Auth Service"] --> Order["Order Service"]
    Order --> Pay["Payment Service"] --> DB[("DB (Bottleneck: Pool Exhaustion)")]
    Order --> Inv["Inventory Service"] --> WH["Warehouse API"]
```

---

## 2. Anatomy of a Trace

### Trace Structure

```mermaid
flowchart TD
    Root["Trace ID: abc-123-def-456"] --> A["Span A: API Gateway (0ms - 250ms)"]
    A --> B["Span B: Auth Service (10ms - 50ms)"]
    A --> C["Span C: Order Service (55ms - 240ms)"]
    C --> D["Span D: Inventory Check (60ms - 100ms)"]
    C --> E["Span E: Payment Service (105ms - 230ms)"]
    E --> F["Span F: Database Query (110ms - 225ms) — Bottleneck!"]
```

### Span Components

| Component | Description |
|-----------|-------------|
| **Trace ID** | Unique identifier for the entire request journey |
| **Span ID** | Unique identifier for this specific operation |
| **Parent Span ID** | Links to the parent span (builds the tree) |
| **Operation Name** | What this span represents (`GET /api/orders`) |
| **Start/End Time** | Duration of the operation |
| **Attributes** | Key-value metadata (`http.request.method=GET`, `http.response.status_code=200`) |
| **Events** | Timestamped annotations within the span (`exception thrown`) |
| **Links** | Causal relationships to other traces (e.g., batch processing) |
| **Status** | OK, ERROR, or UNSET |

```html preview title="Interactive Distributed Trace Waterfall, W3C traceparent & Tail-Sampling Explorer"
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
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .topbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .seg { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  button {
    font: inherit; font-size: 11px; font-weight: 600; cursor: pointer;
    border: 0; background: var(--panel-alt); color: var(--ink); padding: 5px 9px;
  }
  button.active { background: var(--accent); color: #fff; }
  button:hover:not(.active) { color: var(--accent); }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
    gap: 10px;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 7px;
  }
  .card-hd { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 12px; gap: 6px; }
  .pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 4px;
    font-variant-numeric: tabular-nums;
  }
  .pill.ok { background: rgba(5,150,105,0.14); color: var(--good); }
  .pill.warn { background: rgba(217,119,6,0.15); color: var(--warn); }
  .pill.bad { background: rgba(220,38,38,0.16); color: var(--bad); }
  .tp-box {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.8px; background: var(--panel-alt); border: 1px solid var(--border);
    border-radius: 6px; padding: 7px 8px; display: flex; flex-direction: column; gap: 4px;
    font-variant-numeric: tabular-nums; word-break: break-all;
  }
  .tp-parts { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
  .tp-seg { padding: 1px 5px; border-radius: 4px; font-weight: 700; border: 1px solid var(--border); background: var(--panel); }
  .code-json {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px; line-height: 1.42; background: var(--panel-alt);
    border: 1px solid var(--border); border-radius: 6px; padding: 7px 8px;
    margin: 0; white-space: pre-wrap; word-break: break-word; font-variant-numeric: tabular-nums;
  }
  .footer-bar {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 9px; border-radius: 6px;
    background: var(--panel); border: 1px solid var(--border); border-left: 3px solid var(--accent);
    font-variant-numeric: tabular-nums;
  }
  svg text { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .span-row { cursor: pointer; }
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <div class="seg" id="traceTabs">
      <button data-t="0" class="active">Slow DB Pool (248ms)</button>
      <button data-t="1">Payment 502 Error (194ms)</button>
      <button data-t="2">Fast Checkout OK (44ms)</button>
    </div>
    <div class="seg" id="sampTabs">
      <button data-s="tail" class="active">Tail Sampling (Collector)</button>
      <button data-s="head">Head Sampling (10% Ratio)</button>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-hd">
        <span>Trace Waterfall (Click Any Span to Inspect)</span>
        <span class="pill ok" id="sampVerdict">KEPT: latency &gt; 200ms</span>
      </div>
      <svg id="wfSvg" viewBox="0 0 465 224" width="100%" height="auto" role="img" aria-label="Interactive 6-span distributed trace waterfall across API Gateway, Auth, Order, Inventory, Payment, and PostgreSQL"></svg>
    </div>

    <div class="card">
      <div class="card-hd">
        <span id="selSpanTitle">Span Inspector</span>
        <span class="pill ok" id="selSpanKind">SERVER</span>
      </div>
      <div class="tp-box" id="tpBox"></div>
      <pre class="code-json" id="logBox"></pre>
    </div>
  </div>

  <div class="footer-bar" id="sampCompare"></div>
</div>

<script>
(function() {
  var TRACES = [
    {
      name: 'Slow DB Pool Exhaustion',
      traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
      totalMs: 250,
      headHashSampled: false, // 90% of traces dropped by 10% head sampler!
      tailReason: 'KEPT (latency 248ms > 200ms)',
      spans: [
        { id: '00f067aa0ba902b7', parent: 'root', depth: 0, svc: 'api-gateway', op: 'POST /api/orders', kind: 'SERVER', s: 0, e: 248, st: 'OK', attrs: 'http.request.method="POST", url.path="/api/orders", status=200', log: 'Completed checkout request in 248ms (SLO budget warning)' },
        { id: '5fb397be34d26b01', parent: '00f067aa0ba902b7', depth: 1, svc: 'auth-svc', op: 'VerifyJWT', kind: 'SERVER', s: 8, e: 36, st: 'OK', attrs: 'rpc.system="grpc", enduser.id="usr_9182"', log: 'JWT signature verified via cached JWKS key kid=2026-q4' },
        { id: '91c24e881a044f10', parent: '00f067aa0ba902b7', depth: 1, svc: 'order-svc', op: 'CreateOrder', kind: 'SERVER', s: 40, e: 242, st: 'OK', attrs: 'order.id="ord_7741", order.items=3', log: 'Orchestrating inventory reservation + payment capture' },
        { id: 'a4018cc92011b3e2', parent: '91c24e881a044f10', depth: 2, svc: 'inventory-svc', op: 'ReserveStock', kind: 'SERVER', s: 46, e: 88, st: 'OK', attrs: 'sku.count=3, warehouse="us-east-1"', log: 'Reserved 3 SKU units in Redis + Postgres ledger' },
        { id: 'c88201fa773d9014', parent: '91c24e881a044f10', depth: 2, svc: 'payment-svc', op: 'AuthorizePay', kind: 'SERVER', s: 92, e: 236, st: 'WARN', attrs: 'payment.amount=149.00, pool.wait_ms=112', log: 'WARN: Waited 112ms for free PgBouncer server connection!' },
        { id: 'f77190be12aa8399', parent: 'c88201fa773d9014', depth: 3, svc: 'postgres-db', op: 'SELECT FOR UPDATE', kind: 'CLIENT', s: 100, e: 231, st: 'WARN', attrs: 'db.system.name="postgresql", db.operation.name="SELECT"', log: 'BOTTLENECK: 131ms lock/pool contention on ledger_accounts' }
      ]
    },
    {
      name: 'Payment Gateway 502 Failure',
      traceId: '8a11c90e4412b7780192fa33d1e8b904',
      totalMs: 200,
      headHashSampled: false,
      tailReason: 'KEPT (status_code = ERROR)',
      spans: [
        { id: '11a092bc88104e21', parent: 'root', depth: 0, svc: 'api-gateway', op: 'POST /api/orders', kind: 'SERVER', s: 0, e: 194, st: 'ERR', attrs: 'http.request.method="POST", http.response.status_code=502', log: 'ERROR: Upstream order-svc failed with 502 Bad Gateway' },
        { id: '22b183cd99215f32', parent: '11a092bc88104e21', depth: 1, svc: 'auth-svc', op: 'VerifyJWT', kind: 'SERVER', s: 5, e: 22, st: 'OK', attrs: 'rpc.system="grpc", enduser.id="usr_3041"', log: 'Token valid for tenant=acme' },
        { id: '33c294de00326a43', parent: '11a092bc88104e21', depth: 1, svc: 'order-svc', op: 'CreateOrder', kind: 'SERVER', s: 25, e: 190, st: 'ERR', attrs: 'order.id="ord_8810", saga.compensated=true', log: 'ERROR: Payment failed; triggered inventory release compensation' },
        { id: '44d305ef11437b54', parent: '33c294de00326a43', depth: 2, svc: 'inventory-svc', op: 'ReserveStock', kind: 'SERVER', s: 30, e: 62, st: 'OK', attrs: 'sku.count=1', log: 'Stock reserved (subsequently rolled back by saga)' },
        { id: '55e416fa22548c65', parent: '33c294de00326a43', depth: 2, svc: 'payment-svc', op: 'ChargeCard', kind: 'SERVER', s: 66, e: 184, st: 'ERR', attrs: 'error.type="UpstreamTimeout", retry.count=2', log: 'ERROR: External card processor returned HTTP 502 after 2 retries' },
        { id: '66f527ab33659d76', parent: '55e416fa22548c65', depth: 3, svc: 'stripe-api', op: 'POST /v1/charges', kind: 'CLIENT', s: 72, e: 180, st: 'ERR', attrs: 'url.full="https://api.stripe.com/v1/charges", status=502', log: 'TLS socket reset / HTTP 502 from external payment provider' }
      ]
    },
    {
      name: 'Healthy Fast Checkout',
      traceId: '1c77e20499a8410c8823bc109e4f5511',
      totalMs: 50,
      headHashSampled: true, // Caught in the lucky 5-10% baseline sample!
      tailReason: 'DROPPED (95% normal traffic shed)',
      spans: [
        { id: 'aa1001bc23019f01', parent: 'root', depth: 0, svc: 'api-gateway', op: 'POST /api/orders', kind: 'SERVER', s: 0, e: 44, st: 'OK', attrs: 'http.request.method="POST", http.response.status_code=200', log: 'Checkout succeeded in 44ms' },
        { id: 'bb2002cd34120a12', parent: 'aa1001bc23019f01', depth: 1, svc: 'auth-svc', op: 'VerifyJWT', kind: 'SERVER', s: 3, e: 10, st: 'OK', attrs: 'rpc.system="grpc"', log: 'Auth cache hit (0.4ms verify)' },
        { id: 'cc3003de45231b23', parent: 'aa1001bc23019f01', depth: 1, svc: 'order-svc', op: 'CreateOrder', kind: 'SERVER', s: 12, e: 42, st: 'OK', attrs: 'order.id="ord_9902"', log: 'Order committed cleanly' },
        { id: 'dd4004ef56342c34', parent: 'cc3003de45231b23', depth: 2, svc: 'inventory-svc', op: 'ReserveStock', kind: 'SERVER', s: 14, e: 23, st: 'OK', attrs: 'sku.count=2', log: 'Inventory decremented in 9ms' },
        { id: 'ee5005fa67453d45', parent: 'cc3003de45231b23', depth: 2, svc: 'payment-svc', op: 'AuthorizePay', kind: 'SERVER', s: 25, e: 40, st: 'OK', attrs: 'payment.status="authorized"', log: 'Payment authorized in 15ms' },
        { id: 'ff6006ab78564e56', parent: 'ee5005fa67453d45', depth: 3, svc: 'postgres-db', op: 'INSERT orders', kind: 'CLIENT', s: 27, e: 34, st: 'OK', attrs: 'db.system.name="postgresql"', log: 'WAL commit LSN flushed in 7ms' }
      ]
    }
  ];

  var tIdx = 0;
  var sampMode = 'tail';
  var selIdx = 5;

  document.getElementById('traceTabs').addEventListener('click', function(e) {
    var b = e.target.closest('button[data-t]');
    if (!b) return;
    tIdx = parseInt(b.getAttribute('data-t'), 10);
    selIdx = tIdx === 2 ? 0 : 5;
    var all = this.querySelectorAll('button');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('active', all[i] === b);
    render();
  });

  document.getElementById('sampTabs').addEventListener('click', function(e) {
    var b = e.target.closest('button[data-s]');
    if (!b) return;
    sampMode = b.getAttribute('data-s');
    var all = this.querySelectorAll('button');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('active', all[i] === b);
    render();
  });

  function render() {
    var tr = TRACES[tIdx];
    var sp = tr.spans[selIdx] || tr.spans[0];

    var sampled = sampMode === 'tail' ? (tIdx !== 2) : tr.headHashSampled;
    var flagsHex = (sampMode === 'head' && !tr.headHashSampled) ? '00' : '01';

    var sv = document.getElementById('sampVerdict');
    if (sampMode === 'tail') {
      sv.textContent = tr.tailReason;
      sv.className = 'pill ' + (sampled ? 'ok' : 'warn');
    } else {
      if (sampled) {
        sv.textContent = 'HEAD 10%: SAMPLED (flags=01)';
        sv.className = 'pill ok';
      } else {
        sv.textContent = 'HEAD 10%: DROPPED AT ROOT! (Blind Spot)';
        sv.className = 'pill bad';
      }
    }

    // Draw SVG Waterfall
    var x0 = 168, x1 = 454, w = x1 - x0;
    var out = [];
    out.push('<rect x="' + x0 + '" y="18" width="' + w + '" height="198" rx="4" fill="var(--panel-alt)"/>');

    // Time ruler ticks
    for (var tick = 0; tick <= 4; tick++) {
      var tx = Math.round(x0 + (tick / 4) * w);
      var tVal = Math.round((tick / 4) * tr.totalMs);
      out.push('<line x1="' + tx + '" y1="18" x2="' + tx + '" y2="216" stroke="var(--border)" stroke-dasharray="2,3"/>');
      out.push('<text x="' + tx + '" y="13" font-size="8.6" fill="var(--muted)" text-anchor="' + (tick === 4 ? 'end' : (tick === 0 ? 'start' : 'middle')) + '">' + tVal + 'ms</text>');
    }

    var droppedDim = (!sampled && sampMode === 'head') ? '0.42' : '1';
    for (var i = 0; i < tr.spans.length; i++) {
      var s = tr.spans[i];
      var ry = 23 + i * 32;
      var isSel = i === selIdx;
      var bx = Math.round(x0 + (s.s / tr.totalMs) * w);
      var bw = Math.max(6, Math.round(((s.e - s.s) / tr.totalMs) * w));
      var barCol = s.st === 'ERR' ? 'var(--bad)' : (s.st === 'WARN' ? 'var(--warn)' : 'var(--accent)');
      var indent = 8 + s.depth * 11;

      out.push('<g class="span-row" data-idx="' + i + '" opacity="' + droppedDim + '">');
      out.push('<rect x="2" y="' + ry + '" width="458" height="27" rx="4" fill="' + (isSel ? 'rgba(37,99,235,0.12)' : 'transparent') + '" stroke="' + (isSel ? 'var(--accent)' : 'transparent') + '"/>');
      if (s.depth > 0) {
        out.push('<path d="M ' + (indent - 7) + ' ' + (ry - 6) + ' L ' + (indent - 7) + ' ' + (ry + 13) + ' L ' + (indent - 2) + ' ' + (ry + 13) + '" fill="none" stroke="var(--muted)" stroke-width="1"/>');
      }
      out.push('<text x="' + indent + '" y="' + (ry + 12) + '" font-size="9" font-weight="700" fill="var(--ink)">' + s.svc + '</text>');
      out.push('<text x="' + indent + '" y="' + (ry + 22) + '" font-size="8.2" fill="var(--muted)">' + s.op + '</text>');

      out.push('<rect x="' + bx + '" y="' + (ry + 5) + '" width="' + bw + '" height="16" rx="3" fill="' + barCol + '"/>');
      var durTxt = (s.e - s.s) + 'ms';
      var lblX = (bx + bw + 38 < 458) ? (bx + bw + 4) : (bx - 4);
      var anchor = (bx + bw + 38 < 458) ? 'start' : 'end';
      out.push('<text x="' + lblX + '" y="' + (ry + 16) + '" font-size="8.6" font-weight="700" fill="var(--ink)" text-anchor="' + anchor + '">' + durTxt + '</text>');
      out.push('</g>');
    }

    var wfSvg = document.getElementById('wfSvg');
    wfSvg.innerHTML = out.join('');
    var rows = wfSvg.querySelectorAll('.span-row');
    for (var r = 0; r < rows.length; r++) {
      rows[r].addEventListener('click', function() {
        selIdx = parseInt(this.getAttribute('data-idx'), 10);
        render();
      });
    }

    // Right panel: W3C traceparent + Correlated JSON log
    document.getElementById('selSpanTitle').textContent = sp.svc + ' :: ' + sp.op + ' (' + (sp.e - sp.s) + 'ms)';
    var kindEl = document.getElementById('selSpanKind');
    kindEl.textContent = sp.kind + ' | ' + sp.st;
    kindEl.className = 'pill ' + (sp.st === 'ERR' ? 'bad' : (sp.st === 'WARN' ? 'warn' : 'ok'));

    document.getElementById('tpBox').innerHTML =
      '<div style="color:var(--muted);font-size:10px;font-weight:700">W3C traceparent Header (parent=' + sp.parent + ')</div>' +
      '<div class="tp-parts">' +
        '<span class="tp-seg" title="version (1B)">00</span><span>-</span>' +
        '<span class="tp-seg" style="color:var(--accent)" title="128-bit trace-id">' + tr.traceId + '</span><span>-</span>' +
        '<span class="tp-seg" style="color:var(--good)" title="64-bit span-id">' + sp.id + '</span><span>-</span>' +
        '<span class="tp-seg" style="color:' + (flagsHex === '01' ? 'var(--good)' : 'var(--bad)') + '" title="trace-flags (sampled bit)">' + flagsHex + '</span>' +
      '</div>' +
      '<div style="color:var(--muted);font-size:10px">' + sp.attrs + '</div>';

    var lvl = sp.st === 'ERR' ? 'ERROR' : (sp.st === 'WARN' ? 'WARN' : 'INFO');
    document.getElementById('logBox').textContent =
      '{\n' +
      '  "ts": "2026-11-29T10:14:02.' + String(100 + sp.s).slice(0, 3) + 'Z",\n' +
      '  "level": "' + lvl + '",\n' +
      '  "service.name": "' + sp.svc + '",\n' +
      '  "trace_id": "' + tr.traceId + '",\n' +
      '  "span_id": "' + sp.id + '",\n' +
      '  "msg": "' + sp.log + '"\n' +
      '}';

    document.getElementById('sampCompare').textContent =
      sampMode === 'tail'
        ? 'Tail Sampling (OTel Collector): Buffers spans by trace_id for decision_wait (10s), retaining 100% of HTTP 5xx/ERROR & p99 >200ms traces while shedding 95% of noisy 44ms 200 OK traces.'
        : 'Head Sampling (10% TraceIDRatioBased): Decides at root span before execution! Fast & stateless, but drops 90% of rare 502 errors and DB pool stalls (flags=00 propagated downstream).';
  }

  render();
})();
</script>
</body>
</html>
```

---

## 3. Context Propagation

### W3C Trace Context (Standard)

```
HTTP Headers:
traceparent: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01
             ──  ────────────────────────────────  ────────────────  ──
             ver         trace-id                     parent-id     flags

tracestate: vendor1=value1,vendor2=value2
```

### Propagation Mechanisms

| Protocol | How Context is Propagated |
|----------|--------------------------|
| **HTTP** | `traceparent` / `tracestate` headers |
| **gRPC** | Metadata key-value pairs |
| **Kafka** | Message headers |
| **AMQP** | Message properties |

### B3 Format (Legacy, Zipkin)

```
X-B3-TraceId: 80f198ee56343ba864fe8b2a57d3eff7
X-B3-SpanId: e457b5a2e4d86bd1
X-B3-ParentSpanId: 05e3ac9a4f6e3b90
X-B3-Sampled: 1
```

---

## 4. Sampling Strategies

### Head-Based Sampling

Decision made at the **start** of a trace (before any data is collected):

| Strategy | How It Works | Pros | Cons |
|----------|-------------|------|------|
| **Always On** | Sample 100% of traces | Complete visibility | Expensive at scale |
| **Probabilistic** | Sample X% (e.g., 10%) | Simple, predictable cost | Miss rare errors |
| **Rate Limiting** | Max N traces/second | Predictable cost | Bias toward bursty periods |

### Tail-Based Sampling

Decision made at the **end** of a trace (after all data is collected):

| Strategy | How It Works | Pros | Cons |
|----------|-------------|------|------|
| **Error-Based** | Keep all traces with errors | Never miss errors | Requires buffering |
| **Latency-Based** | Keep slow traces (P99+) | Find performance issues | Requires buffering |
| **Composite** | Combine multiple strategies | Best coverage | Most complex |

```mermaid
flowchart TD
    subgraph Head["HEAD-BASED SAMPLING (Simple, cheap)"]
        H1["Request arrives"] --> H2{"Sample?"}
        H2 -->|"Yes"| HK["Keep trace"]
        H2 -->|"No"| HD["Drop trace"]
    end

    subgraph Tail["TAIL-BASED SAMPLING (Complete, expensive)"]
        T1["Collect full trace in buffer"] --> T2{"Error? Slow? Interesting?"}
        T2 -->|"Yes"| TK["Keep trace"]
        T2 -->|"No"| TD["Drop trace"]
    end
```

### OpenTelemetry Collector Tail Sampling

```yaml
processors:
  tail_sampling:
    decision_wait: 10s
    policies:
      - name: errors-policy
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: slow-traces
        type: latency
        latency: { threshold_ms: 1000 }
      - name: probabilistic
        type: probabilistic
        probabilistic: { sampling_percentage: 10 }
```

---

## 5. Trace Backends

### Jaeger

```mermaid
flowchart LR
    subgraph Jaeger["JAEGER ARCHITECTURE"]
        App["App (SDK)"] -->|"UDP"| Agent["Agent"] --> Coll["Collector<br/>(process)"]
        Coll --> DB[("Storage DB<br/>(Cassandra / Elasticsearch / Kafka)")]
        DB --> Query["Query Service<br/>(Jaeger UI)"]
    end
```

### Grafana Tempo

- **Object-storage backend**: S3/GCS/Azure (very cost-effective)
- **No indexing**: Searches by trace ID directly
- **TraceQL**: Query language for traces
- **Integration**: Native Grafana integration (trace → logs → metrics)

### Comparison

| Aspect | Jaeger | Tempo | AWS X-Ray | Zipkin |
|--------|--------|-------|-----------|--------|
| **Storage** | Cassandra/ES/Kafka | Object storage | AWS managed | In-memory/ES |
| **Cost** | Moderate | Low | Pay per trace | Low |
| **Query** | Trace ID, tags | TraceQL | AWS console | Trace ID, tags |
| **Integration** | Standalone | Grafana native | AWS native | Standalone |
| **Best For** | Self-hosted, flexible | Cost-effective, Grafana stack | AWS ecosystem | Simple setup |

---

## 6. Correlating Signals

### The Three Pillars Connected

```mermaid
flowchart LR
    M["METRICS<br/>Error rate spike at 10:23 AM"] -->|"exemplar (trace_id)"| T["TRACES<br/>Span with trace_id shows slow DB query"]
    L["LOGS<br/>Log entry with same trace_id has stack trace"] -->|"trace_id"| T
```

### Exemplars

Link a metric data point to a specific trace:

```promql
# Query with exemplars in Grafana
histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))
# Click on a data point → jump to the trace that caused it
```

### Trace-to-Log Correlation

Include `trace_id` in every log line:

```json
{
  "message": "Payment failed",
  "trace_id": "abc123def456",
  "span_id": "789ghi",
  "service": "payment-service"
}
```

In Grafana: click a trace span → "View logs" filters by trace_id automatically.

---

## 7. Instrumentation Patterns

### Auto-Instrumentation (Recommended Start)

```bash
# Node.js: zero-code instrumentation
npm install @opentelemetry/auto-instrumentations-node
node --require @opentelemetry/auto-instrumentations-node/register app.js

# Python: zero-code instrumentation
pip install opentelemetry-distro opentelemetry-exporter-otlp
opentelemetry-instrument python app.py

# Java: agent-based
java -javaagent:opentelemetry-javaagent.jar -jar myapp.jar
```

### Manual Instrumentation (When Needed)

```python
from opentelemetry import trace

tracer = trace.get_tracer("my-service")

with tracer.start_as_current_span("process_order") as span:
    span.set_attribute("order.id", order_id)
    span.set_attribute("order.amount", amount)

    try:
        result = process_payment(order_id)
        span.set_status(StatusCode.OK)
    except Exception as e:
        span.set_status(StatusCode.ERROR, str(e))
        span.record_exception(e)
        raise
```

---

## 8. Best Practices

1. **Start with auto-instrumentation** -- Get basic traces immediately
2. **Add manual spans** for business logic not covered by auto-instrumentation
3. **Use meaningful span names** -- `GET /api/orders/{id}` not `HTTP request`
4. **Keep spans focused** -- One span per logical operation
5. **Propagate context everywhere** -- HTTP, gRPC, message queues, async workers
6. **Sample wisely** -- 100% in staging, tail-based in production
7. **Add business attributes** -- `order.amount`, `user.tier`, `region`
8. **Correlate with logs and metrics** -- Include trace_id everywhere

---

## 9. Common Interview Questions

**Q: What is a trace and how is it structured?**
A trace represents a request's journey through a distributed system. It's a tree of spans, each representing one operation. Spans have: trace ID (shared), span ID (unique), parent span ID (links to parent), timestamps, attributes, and status.

**Q: Explain the difference between head-based and tail-based sampling.**
Head-based decides at trace start (simple, cheap, misses rare events). Tail-based decides at trace end after seeing all data (captures errors/slow traces, requires buffering). Use head-based for cost control; tail-based for error capture.

**Q: How does context propagation work?**
Parent service injects trace context (trace_id, span_id) into outgoing request headers (W3C traceparent standard). Child service extracts context and creates a child span linked to the parent. This builds the trace tree across service boundaries.

**Q: How do you correlate traces with logs and metrics?**
Include trace_id in every log line (structured logging). Use exemplars to link metric data points to specific traces. In Grafana, click a metric spike → see exemplar trace → click span → see correlated logs.

**Q: When would you choose Tempo over Jaeger?**
Tempo for: Grafana stack, cost-sensitive (object storage), TraceQL queries. Jaeger for: standalone deployment, flexible storage backends (Cassandra/ES), mature ecosystem.

---

## 10. Quick Reference

### W3C Trace Context

```
traceparent: 00-{trace-id}-{parent-id}-{flags}
             ver 32 hex chars 16 hex chars  01=sampled
```

### Sampling Decision Tree

```
High traffic, cost-sensitive → Head-based probabilistic (1-10%)
Must catch all errors       → Tail-based error sampling
Performance investigation   → Tail-based latency sampling
Staging/development         → Always-on (100%)
Best of all worlds          → Composite tail-based
```
