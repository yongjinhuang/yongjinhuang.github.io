# Scientific Debugging & Flamegraph Mastery

When production latency spikes $15\times$ or an elusive memory leak triggers OOMKills every 6 hours, undisciplined teams—and unguided coding agents—default to **shotgun debugging**: tweaking connection-pool limits, sprinkling locks, adding retries, and redeploying to "see if it helps." Mutating multiple variables without a falsifiable model destroys the crime scene and frequently turns a single bottleneck into a cascading retry storm.

Staff-level debugging treats a misbehaving system as an **empirical physical apparatus** governed by conservation laws, queueing bounds, and kernel scheduling states.

---

## 1. Information-Theoretic Binary Chop vs Shotgun Edits

Given $N$ plausible suspect commits, middleware stages, or configuration parameters with prior probability $p_i = 1/N$, initial diagnostic entropy is $H_0 = \log_2 N\text{ bits}$. Testing suspects one-by-one sequentially yields tiny expected entropy reduction on misses:

$$
\Delta H_{\text{linear}} \approx \frac{1}{N}\log_2 N + \frac{N-1}{N}\log_2\left(\frac{N}{N-1}\right) \ll 1\text{ bit}
$$

By contrast, a **Binary-Chop Probe** partitions the system state space into two halves of equal probability mass ($P(A) = P(B) = 0.5$), extracting the theoretical maximum **$1.0\text{ bit}$ of information per experiment** regardless of outcome:

| Suspect Space ($N$) | Linear Guessing (Worst / Avg) | Binary Chop ($\lceil \log_2 N \rceil$) | Concrete Engineering Probe |
| :--- | :---: | :---: | :--- |
| **1,024 Git commits** | $1{,}024$ / $512$ runs | **10 runs** | `git bisect run ./scripts/repro_latency.sh` |
| **16 Pipeline stages** | $16$ / $8$ deploys | **4 probes** | Short-circuit mock return at midpoint stage 8 |
| **64K Request cohort** | Manual log scrolling | **16 splits** | Bisect tenant replay capture until 1 payload triggers crash |

<doc-steps>
<doc-step title="1. Stabilize & Quantify the Symptom">

Record exact boundary conditions before touching code: what changed ($t_0$ correlation with deploy, traffic shape, cron, or kernel metric), which percentiles shifted (`p50` flat while `p99.9` jumped $20\times$ implies **tail contention/GC/queueing**, whereas `p50` shifting alongside `p99` implies **per-request fixed work or N+1**).

</doc-step>
<doc-step title="2. Formulate a Explicit Falsifiable Hypothesis">

Write down a 1-sentence causal prediction in an incident scratchpad: *"p99 checkout latency rose to 1,800 ms because pods are starving on the 16-connection Postgres pool, NOT slow SQL execution."* State what observation **disproves** it: *"If `pg_stat_activity` active queries $< 4$ and `sql_wait_duration_ms` $< 1\text{ ms}$, this hypothesis is falsified."*

</doc-step>
<doc-step title="3. Execute One Read-Only Probe Before Any Mutation">

Verify via telemetry, `eBPF` profile, or `EXPLAIN (ANALYZE, BUFFERS)` first. Never ship a "speculative fix" to production unless emergency mitigation requires rolling back to a known-good binary.

</doc-step>
</doc-steps>

---

## 2. Reading On-CPU vs Off-CPU Flamegraphs

Brendan Gregg's **Flamegraph** (root at bottom, leaves at top) and **Icicle Graph** (root at top, leaves at bottom—preferred in browser DevTools, `pprof`, and Polar Signals because stack frames read naturally top-down) aggregate thousands of stack traces into an adjacency hierarchy:

1. **X-Axis is Alphabetical Aggregation, NOT Time**: Never read left-to-right as "first this happened, then that." Width represents **population share** $W_f = \text{samples}(f) / \text{samples}_{\text{total}}$.
2. **Self Time Lives Exclusively on Uncovered Horizontal Edges**: A frame wide at its base/top only because a child frame sits across 99% of it is merely a caller (`http.ServeHTTP`). The **actual bottleneck** is any frame with a **wide uncovered leaf plateau** (high *self* samples).
3. **Why On-CPU Profilers Go Blind During Latency Outages**: An On-CPU profiler (`perf -F 99`, Go CPU `pprof`) samples *only threads currently executing on a CPU core*. When threads block waiting on a mutex, socket `epoll_wait`, DNS lookup, or connection pool semaphore, the Linux scheduler context-switches them **Off-CPU** (`TASK_INTERRUPTIBLE` / `TASK_UNINTERRUPTIBLE`). During a severe lock convoy, CPU drops to $9\%$ and the On-CPU flamegraph looks harmless—while an **Off-CPU / Wall-Clock flamegraph** immediately reveals `futex_wait` consuming $89\%$ of wall time!

### Signature Pathology Reference Matrix

| Bottleneck Class | On-CPU Profile Signature | Off-CPU / Wall-Clock Signature | Root Remediation |
| :--- | :--- | :--- | :--- |
| **Connection-Pool Starvation** | Almost idle; tiny SQL parse/encode | Huge wide plateau in `DB.conn` / `Semaphore.Acquire`; tiny wire `read()` | Bound concurrency upstream; shrink tx scope (never call HTTP inside `BEGIN...COMMIT`!) |
| **Futex / Mutex Lock Convoy** | Small critical section + `runtime.lock2` spin | Massive `futex_wait_queue_me` / `sync.(*Mutex).Lock` across worker pool | Shard map locks (striping), switch to RCU/immutable atomic pointer swap |
| **GC / Allocation Storm** | Wide plateaus in `mallocgc`, `scanobject`, `json.Unmarshal` reflection | Short STW `gcBgMarkWorker` / safepoint pauses | Reuse buffers (`sync.Pool`), stream parsers, pre-size slices (`make([]T, 0, n)`) |
| **Hidden ORM N+1 Fanout** | Repeated query builder + TLS/wire framing overhead | Wide `pgx.Read` plateau invoked $250\times$ per HTTP request (`calls/req` spike) | Replace per-row lazy load with batched `WHERE id = ANY($1)` or `JOIN` |

---

## 3. Heap Dominator Diffs & OTel Critical Paths

<doc-tabs>
<doc-tab title="Differential Heap Dominator Trees">

A single heap snapshot mixes legitimate caches with actual leaks. Always capture **two snapshots after explicit GC** separated by steady traffic ($\Delta H = H(t_0 + 15\text{m}) - H(t_0)$) and sort by **Retained Size Delta**, not Shallow Size:

- **Shallow Size**: Bytes occupied by the struct header itself (e.g., `24 B` for a Go slice header or JS closure).
- **Retained Size (Dominator Tree)**: Total bytes freed if and only if node $u$ is garbage-collected. Classic culprits: an `AbortSignal` / EventEmitter listener closure capturing a `12 MB` request payload, or an unbounded in-memory `Map<requestId, Span>` missing eviction on timeout paths.

</doc-tab>
<doc-tab title="OpenTelemetry Critical-Path Analysis">

In a distributed trace with 40 spans across `Promise.all` / errgroup fanouts, optimizing a slow child span does **nothing** for end-to-end latency $T_{\text{e2e}}$ unless that span sits on the **Critical Path** $\mathcal{P}^*$:

$$
T_{\text{e2e}} = \sum_{s \in \mathcal{P}^*} \text{self\_blocking}(s)
$$

Walk backwards from the final byte of the root response (`t_end`) to `t_start`: whichever span's completion directly unblocked the next continuation is on $\mathcal{P}^*$. Always check **gaps between parent start and child start**—an unexplained $180\text{ ms}$ blank gap before an outbound HTTP span indicates **client thread-pool / event-loop starvation** or DNS resolution stall!

</doc-tab>
</doc-tabs>

---

## 4. Interactive Blueprint: Dual On-CPU vs Off-CPU Icicle Explorer

Select one of **4 Production Incident Captures**, switch or compare **On-CPU (`perf 99Hz`)** vs **Off-CPU (`eBPF sched_switch`)**, **click any stack bar to zoom**, search frame substrings, and test your root-cause diagnosis.

```html preview title="DWG SCR-03 // Click-to-Zoom On-CPU vs Off-CPU Dual Icicle Flamegraph"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: var(--docs-bg, #f8fafc);
    --fg: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #0f172a);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, #cbd5e1);
    --accent: var(--docs-accent, #0284c7);
    --panel: color-mix(in srgb, var(--bg) 92%, var(--fg) 8%);
    --grid: color-mix(in srgb, var(--border) 34%, transparent);
    --ok: #059669;
    --warn: #d97706;
    --danger: #dc2626;
  }
  html.dark, html[data-theme="dark"] {
    --ok: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 14px;
    background-color: var(--bg);
    background-image:
      linear-gradient(to right, var(--grid) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid) 1px, transparent 1px);
    background-size: 20px 20px;
    color: var(--fg);
    font-family: ui-monospace, 'JetBrains Mono', SFMono-Regular, Menlo, monospace;
    font-size: 12px;
  }
  .rig {
    border: 1.5px solid var(--border);
    background: color-mix(in srgb, var(--bg) 95%, transparent);
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 1.5px solid var(--border);
    background: var(--panel);
  }
  .serif { font-family: Georgia, 'Times New Roman', serif; font-size: 16px; font-weight: 700; color: var(--head); }
  .meta { font-size: 10.5px; color: var(--muted); letter-spacing: 0.08em; }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 8px 14px;
    border-bottom: 1px solid var(--border);
    align-items: center;
    justify-content: space-between;
  }
  .btn-group { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .btn {
    appearance: none;
    background: transparent;
    border: 1px solid var(--border);
    color: var(--fg);
    font-family: inherit;
    font-size: 11px;
    padding: 4px 8px;
    cursor: pointer;
  }
  .btn.active {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    color: var(--head);
    font-weight: 700;
  }
  .search-in {
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--fg);
    font-family: inherit;
    font-size: 11px;
    padding: 4px 8px;
    width: 155px;
  }
  .crumb-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 14px;
    border-bottom: 1px solid var(--border);
    font-size: 10.5px;
    color: var(--muted);
    background: color-mix(in srgb, var(--panel) 55%, transparent);
  }
  .graphs-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
    border-bottom: 1px solid var(--border);
  }
  .g-col {
    padding: 10px 12px;
    border-right: 1px solid var(--border);
  }
  .g-col:last-child { border-right: none; }
  .g-title {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    font-weight: 700;
    margin-bottom: 6px;
    color: var(--head);
  }
  svg { width: 100%; height: auto; display: block; }
  .frame-rect { cursor: pointer; transition: opacity 0.12s; }
  .frame-rect:hover { opacity: 0.85; stroke-width: 1.4; }
  .diag-strip {
    padding: 10px 14px;
    background: var(--panel);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .diag-choices { display: flex; flex-wrap: wrap; gap: 5px; }
</style>
</head>
<body>
<div class="rig">
  <div class="top">
    <div class="serif">Dual On-CPU vs Off-CPU Icicle Flamegraph Profiler</div>
    <div class="meta">DWG NO. SCR-03 // CLICK ANY STACK FRAME TO ZOOM SUBTREE</div>
  </div>

  <div class="toolbar">
    <div class="btn-group" id="caseBtns">
      <span style="color:var(--muted);font-size:10.5px;">CAPTURE:</span>
      <button type="button" class="btn active" data-case="pool">01 Pool Starvation</button>
      <button type="button" class="btn" data-case="futex">02 Futex Lock Convoy</button>
      <button type="button" class="btn" data-case="gc">03 JSON + GC Thrash</button>
      <button type="button" class="btn" data-case="n1">04 Hidden N+1 SQL</button>
    </div>
    <div class="btn-group">
      <input type="text" class="search-in" id="searchBox" placeholder="Filter (futex, gc, sql)..." />
      <button type="button" class="btn" id="btnResetZoom">Reset Zoom</button>
    </div>
  </div>

  <div class="crumb-bar">
    <span id="zoomCrumb">Zoom: [root] (100.0% of capture) &mdash; Hover or click frames to inspect self plateau</span>
    <span id="matchStat" style="color:var(--accent);font-weight:700;"></span>
  </div>

  <div class="graphs-grid">
    <div class="g-col">
      <div class="g-title">
        <span>ON-CPU (perf -F 99Hz // Active Cycles)</span>
        <span id="cpuUtil" style="color:var(--muted);font-weight:400;">CPU: 11%</span>
      </div>
      <svg id="svgOnCpu" viewBox="0 0 320 156"></svg>
    </div>
    <div class="g-col">
      <div class="g-title">
        <span>OFF-CPU (eBPF sched_switch // Blocked Wall Time)</span>
        <span id="p99Stat" style="color:var(--danger);font-weight:700;">p99: 1,420 ms</span>
      </div>
      <svg id="svgOffCpu" viewBox="0 0 320 156"></svg>
    </div>
  </div>

  <div class="diag-strip">
    <div id="frameInspector" style="flex:1 1 260px;font-size:11px;">
      Select a frame or verify diagnosis below:
    </div>
    <div class="diag-choices" id="quizBtns">
      <span style="color:var(--muted);font-size:10.5px;align-self:center;">DIAGNOSE:</span>
      <button type="button" class="btn" data-ans="pool">HTTP-in-Tx Pool Wait</button>
      <button type="button" class="btn" data-ans="futex">Unsharded Mutex Convoy</button>
      <button type="button" class="btn" data-ans="gc">Heap Alloc + GC Thrash</button>
      <button type="button" class="btn" data-ans="n1">N+1 Loop Serial Reads</button>
    </div>
  </div>
</div>

<script>
(function() {
  var captures = {
    pool: {
      cpu: '9%', p99: '1,680 ms', answer: 'pool',
      explain: 'Correct: CheckoutHandler holds a DB tx open while calling Stripe HTTP (Off-CPU epoll), starving all 16 pool slots in sql.(*DB).conn!',
      onCpu: { name: 'root (On-CPU)', val: 100, children: [
        { name: 'http.conn.serve', val: 88, children: [
          { name: 'CheckoutHandler', val: 82, children: [
            { name: 'json.Marshal', val: 28, children: [] },
            { name: 'tls.WriteRecord', val: 34, children: [] },
            { name: 'pgx.EncodeRow', val: 20, children: [] }
          ]}
        ]},
        { name: 'runtime.sysmon', val: 12, children: [] }
      ]},
      offCpu: { name: 'root (Off-CPU Blocked)', val: 1000, children: [
        { name: 'http.conn.serve', val: 985, children: [
          { name: 'CheckoutHandler', val: 980, children: [
            { name: 'sql.(*DB).conn [SEM_WAIT]', val: 790, children: [
              { name: 'runtime.semacquire1', val: 785, children: [] }
            ]},
            { name: 'BeginTx -> stripe.ChargeHTTP', val: 170, children: [
              { name: 'net.epollWait (tls)', val: 168, children: [] }
            ]},
            { name: 'pgx.ExecCommit', val: 20, children: [] }
          ]}
        ]}
      ]}
    },
    futex: {
      cpu: '18%', p99: '940 ms', answer: 'futex',
      explain: 'Correct: Global sync.Mutex around TenantRateMap parks 91% of worker goroutines inside futex_wait_queue_me!',
      onCpu: { name: 'root (On-CPU)', val: 100, children: [
        { name: 'http.ServeHTTP', val: 92, children: [
          { name: 'RateLimitMiddleware', val: 64, children: [
            { name: 'runtime.lock2 [SPIN]', val: 46, children: [] },
            { name: 'mapassign_faststr', val: 18, children: [] }
          ]},
          { name: 'OrderService.Get', val: 28, children: [] }
        ]},
        { name: 'runtime.schedule', val: 8, children: [] }
      ]},
      offCpu: { name: 'root (Off-CPU Blocked)', val: 1000, children: [
        { name: 'http.ServeHTTP', val: 990, children: [
          { name: 'RateLimitMiddleware', val: 915, children: [
            { name: 'sync.(*Mutex).LockSlow', val: 910, children: [
              { name: 'futex_wait_queue_me', val: 906, children: [] }
            ]}
          ]},
          { name: 'pgx.QueryRow', val: 75, children: [] }
        ]}
      ]}
    },
    gc: {
      cpu: '96%', p99: '610 ms', answer: 'gc',
      explain: 'Correct: CPU is pegged at 96%! Off-CPU is tiny; On-CPU shows 76% burned in runtime.mallocgc + gcBgMarkWorker + reflection JSON.',
      onCpu: { name: 'root (On-CPU)', val: 1000, children: [
        { name: 'FeedHandler.Render', val: 610, children: [
          { name: 'json.Unmarshal [REFLECT]', val: 380, children: [
            { name: 'runtime.mallocgc', val: 295, children: [] },
            { name: 'reflect.Value.Set', val: 85, children: [] }
          ]},
          { name: 'fmt.Sprintf', val: 210, children: [
            { name: 'runtime.mallocgc', val: 185, children: [] }
          ]}
        ]},
        { name: 'runtime.gcBgMarkWorker', val: 350, children: [
          { name: 'runtime.scanobject', val: 310, children: [] }
        ]},
        { name: 'net/http.Flush', val: 40, children: [] }
      ]},
      offCpu: { name: 'root (Off-CPU Blocked)', val: 120, children: [
        { name: 'FeedHandler.Render', val: 95, children: [
          { name: 'runtime.gcAssistAlloc [STW]', val: 68, children: [] },
          { name: 'redis.GET', val: 27, children: [] }
        ]},
        { name: 'epoll_wait', val: 25, children: [] }
      ]}
    },
    n1: {
      cpu: '34%', p99: '820 ms', answer: 'n1',
      explain: 'Correct: ResolveItems loops 240 times issuing serial pgx.QueryRow round-trips (81% Off-CPU socket wait across 240 calls/req).',
      onCpu: { name: 'root (On-CPU)', val: 100, children: [
        { name: 'GraphQL.Execute', val: 94, children: [
          { name: 'OrderResolver.Items [x240]', val: 84, children: [
            { name: 'pgx.BuildBindStmt', val: 44, children: [] },
            { name: 'pgx.ScanStruct', val: 36, children: [] }
          ]},
          { name: 'json.Encode', val: 10, children: [] }
        ]}
      ]},
      offCpu: { name: 'root (Off-CPU Blocked)', val: 1000, children: [
        { name: 'GraphQL.Execute', val: 980, children: [
          { name: 'OrderResolver.Items [x240 LOOP]', val: 865, children: [
            { name: 'pgx.(*Conn).QueryRow', val: 860, children: [
              { name: 'net.pollWait (240x RTT=3.4ms)', val: 854, children: [] }
            ]}
          ]},
          { name: 'AuthSession.Verify', val: 115, children: [] }
        ]}
      ]}
    }
  };

  var curCase = 'pool';
  var zoomOn = null;
  var zoomOff = null;
  var query = '';

  function selfVal(node) {
    var cSum = (node.children || []).reduce(function(a, c) { return a + c.val; }, 0);
    return Math.max(0, node.val - cSum);
  }

  function frameFill(name, isOff, matched) {
    if (matched) return 'var(--accent)';
    var hot = /SEM_WAIT|futex|mallocgc|scanobject|x240|SPIN|STW/i.test(name);
    if (hot) return isOff ? 'var(--danger)' : 'var(--warn)';
    return isOff
      ? 'color-mix(in srgb, var(--accent) 32%, var(--panel))'
      : 'color-mix(in srgb, var(--warn) 32%, var(--panel))';
  }

  function renderTree(svgId, rootNode, zoomNode, isOff) {
    var svg = document.getElementById(svgId);
    var activeRoot = zoomNode || rootNode;
    var W = 320, rowH = 23, padY = 2;
    var nodes = [];
    var matchedSamples = 0;

    function layout(node, depth, x0, spanW) {
      var self = selfVal(node);
      var isMatch = query.length > 0 && node.name.toLowerCase().indexOf(query) !== -1;
      if (isMatch) matchedSamples += self;
      nodes.push({ node: node, depth: depth, x: x0, w: spanW, self: self, match: isMatch });
      var cx = x0;
      var kids = (node.children || []).slice().sort(function(a, b) { return a.name.localeCompare(b.name); });
      kids.forEach(function(k) {
        var kw = (k.val / activeRoot.val) * spanW;
        layout(k, depth + 1, cx, kw);
        cx += kw;
      });
    }
    layout(activeRoot, 0, 0, W);

    var out = [];
    nodes.forEach(function(item, idx) {
      var y = item.depth * (rowH + padY);
      if (y > 136 || item.w < 1.5) return;
      var fill = frameFill(item.node.name, isOff, item.match);
      var pct = ((item.node.val / rootNode.val) * 100).toFixed(1);
      var selfPct = ((item.self / rootNode.val) * 100).toFixed(1);
      out.push('<g class="frame-node" data-idx="' + idx + '" data-off="' + (isOff ? '1' : '0') + '">');
      out.push('<rect class="frame-rect" x="' + item.x.toFixed(1) + '" y="' + y + '" width="' + Math.max(1.5, item.w - 1).toFixed(1) + '" height="' + rowH + '" fill="' + fill + '" stroke="var(--border)" stroke-width="0.9"/>');
      var maxChars = Math.floor((item.w - 8) / 5.6);
      if (maxChars >= 4) {
        var lbl = item.node.name.length > maxChars ? item.node.name.slice(0, maxChars - 1) + '…' : item.node.name;
        var textCol = item.match ? '#ffffff' : 'var(--head)';
        out.push('<text x="' + (item.x + 4).toFixed(1) + '" y="' + (y + 15) + '" fill="' + textCol + '" font-size="9.5" pointer-events="none">' + lbl + '</text>');
      }
      out.push('<title>' + item.node.name + ' | Total: ' + pct + '% | Self: ' + selfPct + '%</title>');
      out.push('</g>');
    });

    svg.innerHTML = out.join('');
    svg.querySelectorAll('.frame-node').forEach(function(g) {
      g.addEventListener('click', function() {
        var i = parseInt(g.getAttribute('data-idx'), 10);
        var picked = nodes[i].node;
        if (isOff) zoomOff = picked; else zoomOn = picked;
        var totPct = ((picked.val / rootNode.val) * 100).toFixed(1);
        var sPct = ((selfVal(picked) / rootNode.val) * 100).toFixed(1);
        document.getElementById('zoomCrumb').textContent =
          'Zoomed (' + (isOff ? 'Off-CPU' : 'On-CPU') + '): ' + picked.name + ' [Total ' + totPct + '%, Self Plateau ' + sPct + '%]';
        document.getElementById('frameInspector').innerHTML =
          '<b>' + picked.name + '</b> &mdash; Total: ' + totPct + '% | <b>Self Leaf: ' + sPct + '%</b>';
        renderAll();
      });
    });

    return matchedSamples / activeRoot.val;
  }

  function renderAll() {
    var cap = captures[curCase];
    document.getElementById('cpuUtil').textContent = 'CPU: ' + cap.cpu;
    document.getElementById('p99Stat').textContent = 'p99: ' + cap.p99;
    var m1 = renderTree('svgOnCpu', cap.onCpu, zoomOn, false);
    var m2 = renderTree('svgOffCpu', cap.offCpu, zoomOff, true);
    var ms = document.getElementById('matchStat');
    if (query) {
      ms.textContent = 'Matched Self: On-CPU ' + (m1 * 100).toFixed(1) + '% | Off-CPU ' + (m2 * 100).toFixed(1) + '%';
    } else {
      ms.textContent = '';
    }
  }

  document.querySelectorAll('#caseBtns .btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      curCase = btn.getAttribute('data-case');
      zoomOn = null; zoomOff = null;
      document.querySelectorAll('#caseBtns .btn').forEach(function(b) { b.classList.toggle('active', b === btn); });
      document.querySelectorAll('#quizBtns .btn').forEach(function(b) { b.classList.remove('active'); });
      document.getElementById('zoomCrumb').textContent = 'Zoom: [root] (100.0% of capture) — Click any frame to zoom';
      document.getElementById('frameInspector').textContent = 'Inspect On-CPU vs Off-CPU leaf plateaus, then select diagnosis:';
      renderAll();
    });
  });

  document.getElementById('btnResetZoom').addEventListener('click', function() {
    zoomOn = null; zoomOff = null;
    document.getElementById('zoomCrumb').textContent = 'Zoom: [root] (100.0% of capture)';
    renderAll();
  });

  document.getElementById('searchBox').addEventListener('input', function() {
    query = this.value.trim().toLowerCase();
    renderAll();
  });

  document.querySelectorAll('#quizBtns .btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var ans = btn.getAttribute('data-ans');
      var cap = captures[curCase];
      var insp = document.getElementById('frameInspector');
      document.querySelectorAll('#quizBtns .btn').forEach(function(b) { b.classList.toggle('active', b === btn); });
      if (ans === cap.answer) {
        insp.innerHTML = '<span style="color:var(--ok);font-weight:700;">VERIFIED // </span>' + cap.explain;
      } else {
        insp.innerHTML = '<span style="color:var(--danger);font-weight:700;">FALSIFIED // </span>Compare CPU% against the widest uncovered leaf plateau on both graphs.';
      }
    });
  });

  renderAll();
})();
</script>
</body>
</html>
```
