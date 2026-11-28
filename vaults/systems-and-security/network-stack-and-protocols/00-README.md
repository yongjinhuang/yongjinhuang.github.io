# Network Protocol Stack, QUIC & Cloud Packet Engineering

## Why Wire-Level Packet Physics Define Distributed Tail Latency

At `100 GbE` to `400 GbE` datacenter speeds and global multi-region AI/RPC topologies, treating TCP, TLS, and HTTP as opaque byte pipes guarantees sub-optimal throughput and mysterious P99.9 latency cliffs. On a `100 GbE` NIC, a minimum 64-byte Ethernet frame (`84 B` on wire with preamble and inter-frame gap) arrives every **6.72 nanoseconds** (~24 CPU cycles at `3.6 GHz`). A single cache-cold `struct sk_buff` slab allocation, a mis-sized socket receive window (`SO_RCVBUF`), or a `50 B` cloud VPC Geneve tunnel header silently exceeding Path MTU can collapse effective throughput by 20x—burning USD 100,000+ annually in underutilized cross-region transit links and idle GPU inference replicas waiting on stalled token streams.

---

## 1. Hardware-to-Socket Linux Ingress Datapath

Before an application thread wakes from `epoll_wait()` or an `io_uring` CQE, every inbound packet traverses five distinct hardware and Ring 0 stages. Understanding exactly where DMA descriptors end and kernel memory copies begin separates line-rate systems from CPU-bound bottlenecks:

<doc-steps>
<doc-step title="1. PCIe DMA & RSS Queue Hashing (0 CPU Cycles)">

The NIC hashes the packet's 4-tuple (`src_ip`, `dst_ip`, `src_port`, `dst_port`) via a Toeplitz key (**Receive Side Scaling, RSS**) to select one hardware RX ring queue (`rx-0..rx-N`). Using pre-posted physical page addresses in the RX descriptor ring, the NIC's DMA engine writes packet bytes directly into host DRAM (`page_pool`)—updating cache lines directly in L3 via Intel DDIO / AMD Direct Cache Access—and raises a coalesced **MSI-X interrupt** (`ethtool -C eth0 rx-usecs 16`).

</doc-step>
<doc-step title="2. HardIRQ Stub -> NET_RX_SOFTIRQ & NAPI Poll Loop">

To prevent interrupt livelock at multi-Mpps rates, the HardIRQ handler (`mlx5e_napi_irq`) does almost zero work: it masks further RX interrupts on that queue and schedules `NET_RX_SOFTIRQ` (`napi_schedule`). `ksoftirqd/N` (or SoftIRQ return path) invokes the driver's `napi_poll()` loop, draining up to `net.core.netdev_budget = 300` packets (or `netdev_budget_usecs = 2000` microseconds) in one batch before re-arming hardware interrupts. If **eBPF XDP** is attached in native driver mode, it executes right here on the raw DMA buffer *before* any kernel metadata is allocated.

</doc-step>
<doc-step title="3. GRO Coalescing & struct sk_buff Allocation">

**Generic Receive Offload (GRO)** merges sequential TCP/UDP segments from the same flow into a single super-packet (`up to 64 KiB`), amortizing protocol-stack traversal by up to `44x`. The kernel wraps the buffer in `struct sk_buff` (`~256 B` metadata header plus `struct skb_shared_info` trailing `skb->end` holding up to `MAX_SKB_FRAGS = 17` non-contiguous page fragments). Header parsing (`skb_pull`) advances the `skb->data` pointer in $O(1)$ pointer arithmetic without copying payload bytes.

</doc-step>
<doc-step title="4. Netfilter, L3 Routing & L4 Protocol Dispatch">

`__netif_receive_skb_core` passes the `sk_buff` through `tc ingress`, `NF_INET_PRE_ROUTING` (`conntrack` 5-tuple hash table lookup), `ip_rcv()`, and `tcp_v4_rcv()` (or `udp_rcv()`). TCP validates sequence numbers (`RCV.NXT`), ACKs in-order segments or inserts gaps into the per-socket red-black `out_of_order_queue`, and appends the `sk_buff` to `sk->sk_receive_queue` bounded by `sk->sk_rcvbuf`.

</doc-step>
<doc-step title="5. Socket Wakeup & Ring 3 Copy (or Zero-Copy)">

`sk->sk_data_ready()` wakes threads blocked on `epoll` waitqueues (`ep_poll_callback`). Note that **DMA only covered NIC-to-Kernel RAM**: when userspace calls `recv()`, `skb_copy_datagram_iter()` still spends CPU cycles copying bytes from kernel `page_pool` frames into the userspace buffer unless `TCP_ZEROCOPY_RECEIVE` (`mmap`) or `io_uring` registered zcrx rings are used.

</doc-step>
</doc-steps>

| Kernel Metric Source | Diagnostic Command | Failure Signature & Root Cause |
| :--- | :--- | :--- |
| **NIC Hardware Ring** | `ethtool -S eth0 \| grep -E 'rx_discards\|rx_missed'` | NIC RX ring exhausted before SoftIRQ drained descriptors; increase `ethtool -G eth0 rx 4096`. |
| **NAPI SoftIRQ Budget** | `awk '{print $1,$2,$3}' /proc/net/softnet_stat` | Column 2 (`dropped`) > 0 (`netdev_max_backlog` overflow); Column 3 (`time_squeeze`) climbing -> raise `net.core.netdev_budget`. |
| **Socket Receive Queue** | `netstat -s \| grep -i 'pruned\|collapsed'` | `TCPRcvCollapsed` / `RcvPruned` -> `tcp_rmem` max too small for flow BDP; kernel burning CPU compacting `sk_buff` chains. |

---

## 2. Bandwidth-Delay Product (BDP) & Throughput Physics

A network link is not just a rate; it is a **three-dimensional volume of bytes in flight**. By Little's Law, the exact number of unacknowledged bytes required to keep a pipe 100% utilized across a round-trip time $\text{RTT}$ at bottleneck bandwidth $B$ is the **Bandwidth-Delay Product**:

$$\text{BDP (bytes)} = \frac{B_{\text{bits/s}} \times \text{RTT}_{\text{seconds}}}{8}$$

In any window-controlled transport (TCP or QUIC), the sender cannot have more than $W = \min(\text{cwnd}, \text{rwnd})$ bytes unacknowledged on the wire. Even on an idle `100 Gbps` fiber link with zero packet loss, single-stream throughput $R$ hits a hard mathematical ceiling:

$$R_{\max} = \min\left(B,\; \frac{\min(\text{cwnd}, \text{rwnd})}{\text{RTT}}\right), \qquad R_{\text{Mathis (loss-based)}} \approx \frac{\text{MSS}}{\text{RTT}} \cdot \frac{1}{\sqrt{p}}$$

### Concrete Cross-Region Sizing Audit (`us-east-1` <-> `eu-central-1`)

Suppose a storage replication service or distributed checkpoint transfer runs over a **`10 Gbps`** dedicated cloud interconnect with **`80 ms` RTT** and standard `1448 B` TCP payload (`1500 B` MTU minus `20 B` IPv4, `20 B` TCP, `12 B` TCP Timestamps):

1. **Pipe Volume ($\text{BDP}$)**: $(10 \times 10^9\text{ bit/s} \times 0.080\text{ s}) / 8 = 100,000,000\text{ B} \approx \mathbf{95.37\text{ MiB}}$ (`69,061` full-sized TCP segments simultaneously in flight).
2. **Default OS Trap**: Legacy `64 KiB` TCP windows (without RFC 7323 Window Scaling) cap throughput at $65,535\text{ B} / 0.08\text{ s} = \mathbf{6.55\text{ Mbps}}$ (`0.065%` link utilization!). Even Linux's common stock `net.ipv4.tcp_rmem` max of `6 MiB` (`6,291,456 B`) caps a single stream at $6\text{ MiB} / 0.08\text{ s} = \mathbf{629\text{ Mbps}}$—leaving **93.7% of a 10 Gbps link dark**.
3. **Mathis Loss Cliff**: Under loss-based RENO/CUBIC behavior, if a shallow WAN policer drops just $p = 0.01\%$ ($10^{-4}$) of packets, $R_{\text{Mathis}} \approx (1448 \times 8 / 0.08) \times 100 \approx \mathbf{14.5\text{ Mbps}}$, regardless of how large `tcp_rmem` is tuned. Crossing high-BDP links at line rate requires both `128 MiB` socket buffers *and* model-based **BBRv3** pacing (Module 01) or **QUIC** multi-path/pacing (Module 03).

> [!WARNING] Linux `sk_rcvbuf` Bookkeeping Tax (`tcp_adv_win_scale`)
> Linux charges *both* payload bytes and kernel `struct sk_buff` overhead against `SO_RCVBUF`. With default `net.ipv4.tcp_adv_win_scale = 1`, half (`1/2`) of `tcp_rmem[2]` is reserved for `sk_buff` metadata, meaning achieving a `96 MiB` advertised TCP receive window (`rwnd`) requires setting `net.ipv4.tcp_rmem` max and `net.core.rmem_max` to **`192 MiB` (`201326592`)**.

---

## 3. Interactive BDP Pipe-Flight Oscilloscope & `sk_buff` Analyzer

Adjust link bandwidth, propagation RTT, kernel `tcp_rmem` ceiling, and packet loss below to observe live packet flights across the wire volume, window starvation gaps, and `sk_buff` kernel memory footprint:

```html preview title="BDP Pipe-Filling Oscilloscope & sk_buff Ring Telemetry"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --bg: var(--docs-bg, #ffffff);
    --fg: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, #cbd5e1);
    --accent: var(--docs-accent, #0ea5e9);
    --surface: rgba(148, 163, 184, 0.08);
    --grid: rgba(148, 163, 184, 0.18);
    --ok: #10b981;
    --warn: #f59e0b;
    --err: #ef4444;
  }
  html[data-theme="dark"], html.dark {
    --surface: rgba(30, 41, 59, 0.55);
    --grid: rgba(148, 163, 184, 0.14);
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto;
    background: var(--bg); color: var(--fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px; line-height: 1.4;
  }
  .frame { border: 1px solid var(--border); border-radius: 2px; background: var(--bg); }
  .titlebar {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 8px; padding: 7px 10px; border-bottom: 1px solid var(--border);
    background: var(--surface); font-size: 11px; letter-spacing: 0.04em;
  }
  .titlebar strong { color: var(--head); text-transform: uppercase; }
  .bit-ruler {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border-bottom: 1px solid var(--border); font-size: 10px; color: var(--muted);
    background: var(--bg);
  }
  .bit-ruler div { padding: 3px 8px; border-right: 1px solid var(--border); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bit-ruler div:last-child { border-right: none; }
  .bit-ruler b { color: var(--accent); }
  .controls {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
    border-bottom: 1px solid var(--border);
  }
  .ctrl { padding: 8px 10px; border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); }
  .ctrl:last-child { border-right: none; }
  .ctrl-head { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--muted); margin-bottom: 4px; }
  .ctrl-val { color: var(--head); font-weight: 700; }
  input[type="range"] { width: 100%; accent-color: var(--accent); margin: 0; cursor: pointer; }
  .mode-strip {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; padding: 6px 10px; border-bottom: 1px solid var(--border); background: var(--surface);
  }
  .btn-group { display: flex; gap: 4px; flex-wrap: wrap; }
  button {
    font-family: inherit; font-size: 11px; padding: 3px 8px;
    border: 1px solid var(--border); border-radius: 0;
    background: var(--bg); color: var(--fg); cursor: pointer;
  }
  button.active { border-color: var(--accent); color: var(--accent); font-weight: 700; background: var(--surface); }
  canvas { display: block; width: 100%; height: 225px; background: var(--bg); }
  .hex-foot {
    padding: 7px 10px; border-top: 1px solid var(--border);
    background: var(--surface); font-size: 11px; color: var(--fg);
    display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px;
  }
  .tag-warn { color: var(--err); font-weight: 700; }
  .tag-ok { color: var(--ok); font-weight: 700; }
</style>
</head>
<body>
<div class="frame">
  <div class="titlebar">
    <strong>TEK/NET-LOGIC :: BDP PIPE-FLIGHT &amp; SK_BUFF WINDOW OSCILLOSCOPE</strong>
    <span id="bottleneckTag" class="tag-ok">[BOTTLENECK: LINK-SATURATED]</span>
  </div>
  <div class="bit-ruler">
    <div>00..07 PIPE BDP: <b id="rBdp">--</b></div>
    <div>08..15 EFF RWND: <b id="rRwnd">--</b></div>
    <div>16..23 ACHIEVED: <b id="rGoodput">--</b></div>
    <div>24..31 SKB RAM: <b id="rSkb">--</b></div>
  </div>
  <div class="controls">
    <div class="ctrl">
      <div class="ctrl-head"><span>LINK RATE (B)</span><span class="ctrl-val" id="vBw">10 Gbps</span></div>
      <input id="sBw" type="range" min="1" max="100" step="1" value="10">
    </div>
    <div class="ctrl">
      <div class="ctrl-head"><span>PROPAGATION RTT</span><span class="ctrl-val" id="vRtt">60 ms</span></div>
      <input id="sRtt" type="range" min="2" max="200" step="2" value="60">
    </div>
    <div class="ctrl">
      <div class="ctrl-head"><span>tcp_rmem[2] MAX</span><span class="ctrl-val" id="vRmem">16 MiB</span></div>
      <input id="sRmem" type="range" min="1" max="256" step="1" value="16">
    </div>
    <div class="ctrl">
      <div class="ctrl-head"><span>WAN LOSS (p)</span><span class="ctrl-val" id="vLoss">0.000%</span></div>
      <input id="sLoss" type="range" min="0" max="5" step="1" value="0">
    </div>
  </div>
  <div class="mode-strip">
    <div class="btn-group" id="ccBtns">
      <button type="button" data-cc="bbr" class="active">CC: BBRv3 (MODEL-PACED)</button>
      <button type="button" data-cc="cubic">CC: CUBIC (LOSS-SAWTOOTH)</button>
    </div>
    <span id="sysctlHint" style="color:var(--muted);font-size:10.5px;">sysctl net.ipv4.tcp_adv_win_scale=1 (50% sk_buff overhead reserve)</span>
  </div>
  <canvas id="scope" width="860" height="225"></canvas>
  <div class="hex-foot">
    <span id="wireHex">SKB_TRACE :: segs_in_flight=0 | pipe_fill=100% | idle_air_gap=0.0ms</span>
    <span id="adviceTxt">Tune tcp_rmem[2] &gt;= 2x BDP to eliminate sender window stalls.</span>
  </div>
</div>
<script>
(function() {
  var lossMap = [0, 0.00001, 0.0001, 0.0005, 0.002, 0.01];
  var state = { bwGbps: 10, rttMs: 60, rmemMib: 16, lossIdx: 0, cc: 'bbr', phase: 0, hist: [] };
  var canvas = document.getElementById('scope');
  var ctx = canvas.getContext('2d');

  function cssVar(name, fb) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fb;
  }

  function calc() {
    var bwBps = state.bwGbps * 1e9;
    var rttSec = state.rttMs / 1000;
    var bdpBytes = (bwBps * rttSec) / 8;
    var bdpMib = bdpBytes / (1024 * 1024);
    var effRwndBytes = (state.rmemMib * 1024 * 1024) * 0.5; // tcp_adv_win_scale=1
    var rwndCapBps = (effRwndBytes * 8) / rttSec;
    var p = lossMap[state.lossIdx];
    var ccCapBps = bwBps;
    if (p > 0) {
      if (state.cc === 'cubic') {
        ccCapBps = ((1448 * 8) / rttSec) * (1.0 / Math.sqrt(p));
      } else {
        ccCapBps = p >= 0.01 ? bwBps * 0.62 : bwBps * (1 - p * 8);
      }
    }
    var achievedBps = Math.min(bwBps, rwndCapBps, ccCapBps);
    var fillRatio = Math.max(0.02, Math.min(1, achievedBps / bwBps));
    var inflightBytes = bdpBytes * fillRatio;
    var segs = Math.round(inflightBytes / 1448);
    var skbRamMib = (inflightBytes + segs * 320) / (1024 * 1024);
    return { bdpMib: bdpMib, effRwndMib: effRwndBytes / 1048576, achievedGbps: achievedBps / 1e9, fillRatio: fillRatio, segs: segs, skbRamMib: skbRamMib, rwndCapBps: rwndCapBps, ccCapBps: ccCapBps, bwBps: bwBps, p: p };
  }

  function updateDom(m) {
    document.getElementById('vBw').textContent = state.bwGbps + ' Gbps';
    document.getElementById('vRtt').textContent = state.rttMs + ' ms';
    document.getElementById('vRmem').textContent = state.rmemMib + ' MiB';
    document.getElementById('vLoss').textContent = (m.p * 100).toFixed(3) + '%';
    document.getElementById('rBdp').textContent = m.bdpMib.toFixed(1) + ' MiB';
    document.getElementById('rRwnd').textContent = m.effRwndMib.toFixed(1) + ' MiB';
    document.getElementById('rGoodput').textContent = m.achievedGbps.toFixed(2) + ' Gbps (' + Math.round(m.fillRatio * 100) + '%)';
    document.getElementById('rSkb').textContent = m.skbRamMib.toFixed(1) + ' MiB';

    var tag = document.getElementById('bottleneckTag');
    var adv = document.getElementById('adviceTxt');
    if (m.fillRatio >= 0.96) {
      tag.textContent = '[PIPE FULL :: 96%+ LINE RATE]';
      tag.className = 'tag-ok';
      adv.textContent = 'Optimal: rwnd and cwnd sustain continuous ACK clock across full RTT.';
    } else if (m.rwndCapBps <= m.ccCapBps) {
      tag.textContent = '[STARVED :: SO_RCVBUF / RWND CAP]';
      tag.className = 'tag-warn';
      adv.textContent = 'Fix: set net.ipv4.tcp_rmem max >= ' + Math.ceil(m.bdpMib * 2.1) + ' MiB (2x BDP).';
    } else {
      tag.textContent = '[COLLAPSED :: ' + state.cc.toUpperCase() + ' LOSS CEILING]';
      tag.className = 'tag-warn';
      adv.textContent = 'Mathis 1/sqrt(p) cliff active; switch CUBIC -> BBRv3 or enable FEC/QUIC.';
    }
    var airGapMs = ((1 - m.fillRatio) * state.rttMs).toFixed(1);
    document.getElementById('wireHex').textContent =
      'SKB_TRACE :: inflight_segs=' + m.segs.toLocaleString() + ' | pipe_fill=' + (m.fillRatio * 100).toFixed(1) + '% | sender_stall_per_rtt=' + airGapMs + 'ms';
  }

  function draw() {
    var m = calc();
    state.phase = (state.phase + 0.014) % 1;
    var instRatio = m.fillRatio;
    if (state.cc === 'cubic' && m.p > 0) {
      var saw = 0.72 + 0.28 * ((state.phase * 3) % 1);
      instRatio = Math.min(1, m.fillRatio * saw);
    }
    state.hist.push(instRatio);
    if (state.hist.length > 180) state.hist.shift();

    var w = canvas.width, h = canvas.height;
    var bg = cssVar('--bg', '#ffffff');
    var fg = cssVar('--fg', '#0f172a');
    var muted = cssVar('--muted', '#64748b');
    var border = cssVar('--border', '#cbd5e1');
    var accent = cssVar('--accent', '#0ea5e9');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Top half: BDP Wire Pipe Flight Visualizer
    var pipeX = 88, pipeW = w - 176, pipeY = 26, pipeH = 58;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(pipeX, pipeY, pipeW, pipeH);

    // Ruler ticks along RTT pipe
    ctx.fillStyle = muted;
    ctx.font = '10px ui-monospace, monospace';
    for (var t = 0; t <= 4; t++) {
      var tx = pipeX + (pipeW * t) / 4;
      ctx.beginPath(); ctx.moveTo(tx, pipeY - 5); ctx.lineTo(tx, pipeY); ctx.stroke();
      ctx.fillText(((state.rttMs * 0.5 * t) / 4).toFixed(0) + 'ms', tx - 10, pipeY - 8);
    }
    ctx.fillStyle = fg;
    ctx.fillText('TX NIC', 18, pipeY + 33);
    ctx.fillText('RX SKB', w - 68, pipeY + 33);

    // Draw flying packet burst proportional to fillRatio
    var totalSlots = 28;
    var activeSlots = Math.max(1, Math.round(totalSlots * instRatio));
    for (var i = 0; i < totalSlots; i++) {
      var prog = (i / totalSlots + state.phase) % 1;
      var px = pipeX + 4 + prog * (pipeW - 22);
      var slotIdx = i % totalSlots;
      if (slotIdx < activeSlots) {
        ctx.fillStyle = accent;
        ctx.fillRect(px, pipeY + 10, 14, 22);
        // Returning ACK ticks along lower lane
        var ackX = pipeX + pipeW - 18 - prog * (pipeW - 22);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(ackX, pipeY + 39, 8, 10);
      } else {
        ctx.strokeStyle = border;
        ctx.setLineDash([2, 2]);
        ctx.strokeRect(px, pipeY + 10, 14, 22);
        ctx.setLineDash([]);
      }
    }

    // Bottom half: Oscilloscope Goodput Waveform (0..100% Link Capacity)
    var gX = 88, gY = 108, gW = w - 110, gH = 98;
    ctx.strokeStyle = border;
    ctx.strokeRect(gX, gY, gW, gH);
    for (var r = 1; r < 4; r++) {
      var gy = gY + (gH * r) / 4;
      ctx.strokeStyle = cssVar('--grid', 'rgba(148,163,184,0.2)');
      ctx.beginPath(); ctx.moveTo(gX, gy); ctx.lineTo(gX + gW, gy); ctx.stroke();
    }
    ctx.fillStyle = muted;
    ctx.fillText('100% B', 24, gY + 9);
    ctx.fillText('50% B', 28, gY + gH / 2 + 4);
    ctx.fillText('0 Gbps', 28, gY + gH);

    // Reference rwnd ceiling line
    var rwndRatio = Math.min(1, m.rwndCapBps / m.bwBps);
    var rwndY = gY + gH - rwndRatio * gH;
    ctx.strokeStyle = '#f59e0b';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(gX, rwndY); ctx.lineTo(gX + gW, rwndY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('RWND CAP (' + Math.min(state.bwGbps, m.rwndCapBps / 1e9).toFixed(1) + 'G)', gX + 8, Math.max(gY + 12, rwndY - 4));

    // Waveform trace
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var k = 0; k < state.hist.length; k++) {
      var hx = gX + (k / 179) * gW;
      var hy = gY + gH - state.hist[k] * gH;
      if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.stroke();
    ctx.lineWidth = 1;

    requestAnimationFrame(draw);
  }

  function sync() {
    state.bwGbps = Number(document.getElementById('sBw').value);
    state.rttMs = Number(document.getElementById('sRtt').value);
    state.rmemMib = Number(document.getElementById('sRmem').value);
    state.lossIdx = Number(document.getElementById('sLoss').value);
    updateDom(calc());
  }

  ['sBw', 'sRtt', 'sRmem', 'sLoss'].forEach(function(id) {
    document.getElementById(id).addEventListener('input', sync);
  });
  var btns = document.getElementById('ccBtns').querySelectorAll('button');
  btns.forEach(function(b) {
    b.addEventListener('click', function() {
      btns.forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active');
      state.cc = b.getAttribute('data-cc');
      sync();
    });
  });
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'docs-host-theme') updateDom(calc());
  });
  sync();
  requestAnimationFrame(draw);
})();
</script>
</body>
</html>
```

---

## 4. Complete Module Index & Architectural Curriculum

Each deep-dive in this category isolates one layer of the modern cloud network stack—from kernel TCP pacing up through post-quantum TLS, QUIC multi-streaming, and Geneve overlay packet dissection:

<doc-cards cols="2">
<doc-card title="01 · TCP State Machine, BBRv3 & Socket Tuning" icon="bolt" badge="L4 Kernel" href="./01-TCP-STATE-MACHINE-BBR-AND-SOCKET-TUNING.md">

SYN/accept dual queues, `TIME_WAIT` & `SO_REUSEPORT` eBPF rings, the Nagle + `40 ms` Delayed ACK deadlock, CUBIC vs BBRv3 pacing physics, and `tcp_rmem`/`wmem` production sysctls.

</doc-card>
<doc-card title="02 · TLS 1.3, Zero-Trust mTLS & Post-Quantum" icon="shield" badge="L5 Crypto" href="./02-TLS13-MTLS-AND-POST-QUANTUM-HANDSHAKES.md">

RFC 8446 1-RTT `X25519` HKDF key schedule, 0-RTT replay strike registers, NIST FIPS 203 `X25519MLKEM768` hybrid PQC & `initcwnd` stalls, and SPIFFE/SPIRE X.509-SVID rotation.

</doc-card>
<doc-card title="03 · HTTP/2, HTTP/3 over QUIC & Streaming Proxies" icon="rocket" badge="L7 Transport" href="./03-HTTP2-HTTP3-QUIC-AND-STREAMING-PROXIES.md">

Why HTTP/2 collapses under `1.5%` packet loss via TCP HoL blocking, QUIC independent UDP streams & Wi-Fi/5G CID migration, `UDP_GSO`, and SSE/gRPC backpressure in AI gateways.

</doc-card>
<doc-card title="04 · DNS, BGP Anycast, VPC Overlays & Packet Debugging" icon="globe" badge="L3/Overlay" href="./04-DNS-BGP-VPC-OVERLAYS-AND-PACKET-DEBUGGING.md">

Kubernetes `ndots:5` & RFC 2308 negative TTL traps, BGP Anycast routing, Geneve/VXLAN MTU blackholes (`TCPMSS` clamping), and surgical `ss -ti`, `tcpdump` BPF, and `pwru` workflows.

</doc-card>
</doc-cards>
