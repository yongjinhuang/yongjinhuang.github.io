# TCP State Machine, BBRv3 Pacing & Linux Socket Tuning

## 1. RFC 9293 Handshake Internals, Dual Listener Queues & `TIME_WAIT`

When a server calls `listen(fd, backlog)`, the Linux kernel does not create a single queue. It maintains **two distinct Ring 0 queues** per listening socket, each failing with completely different packet signatures under load spikes or GC pauses:

| Kernel Structure | Sizing Knob | State Held | Overflow Symptom & Production Counter |
| :--- | :--- | :--- | :--- |
| **SYN Queue** (`icsk_accept_queue` reqsk) | `net.ipv4.tcp_max_syn_backlog` (plus `somaxconn` ceiling) | `SYN_RECV` (`struct request_sock`, `~304 B`) awaiting client's 3rd-packet `ACK`. | If `tcp_syncookies = 1`, encodes MSS + timestamp + HMAC into `ISN` (`TcpExtSyncookiesSent`); if `0`, silently drops `SYN`. |
| **Accept Queue** (`icsk_accept_queue.rskq_accept_head`) | `min(backlog, net.core.somaxconn)` (`4096` default in Linux 5.4+) | `ESTABLISHED` full `struct tcp_sock` (`~2.3 KiB`) awaiting userspace `accept4()`. | Kernel drops incoming 3rd-packet `ACK` (`tcp_abort_on_overflow = 0`) so client retries, or sends `RST` (`= 1`). Increments `ListenOverflows` & `ListenDrops` (`nstat -az`). |

> [!WARNING] Why SYN Cookies Silently Degrade High-Throughput Flows
> When a SYN flood or tiny `somaxconn` triggers SYN cookies (`SyncookiesSent > 0`), the kernel discards the `request_sock` state. Unless TCP Timestamps (`tcp_timestamps = 1`) are present to smuggle extra bits, classic SYN cookies **lose RFC 7323 Window Scaling (`wscale`) and SACK negotiation**, permanently pinning that connection to a `64 KiB` window for its entire lifetime. Always size `net.core.somaxconn = 65535` and application `listen()` backlogs to match.

### `TIME_WAIT` Mechanics, Port Exhaustion & `SO_REUSEPORT`

 whichever peer sends the **first `FIN`** (active close) transitions to `TIME_WAIT` for `2 * MSL` (`TCP_TIMEWAIT_LEN = 60 seconds`, hardcoded in `include/net/tcp.h`). `TIME_WAIT` performs two non-negotiable safety duties: preventing delayed duplicate segments from an old incarnation from corrupting a recycled 4-tuple (`src_ip:src_port -> dst_ip:dst_port`), and ensuring the passive closer receives the final `ACK` instead of stranding in `LAST_ACK`.

- **Server-Side Myth vs Reality**: `30,000` `TIME_WAIT` sockets on an HTTP ingress load balancer consume only $30,000 \times 240\text{ B} (\text{struct inet\_timewait\_sock}) \approx \mathbf{7.2\text{ MiB}}$ of slab RAM and **do not exhaust listening port `:443`**.
- **Client / Reverse-Proxy Exhaustion**: An Nginx/Envoy proxy opening unpooled connections to a single upstream `10.0.4.12:5432` has only `ip_local_port_range` (`32768..60999` = `28,232` ephemeral ports). Exceeding $\approx 28,232 / 60\text{ s} = \mathbf{470\text{ new conns/s}}$ triggers `EADDRNOTAVAIL`. Fix by connection pooling, expanding `net.ipv4.ip_local_port_range = 10240 65535`, and enabling `net.ipv4.tcp_tw_reuse = 1` (safe outbound reuse when `tcp_timestamps = 1` proves monotonic `TSval` progression; note `tcp_tw_recycle` was **removed in Linux 4.12** because it broke NAT gateways).
- **`SO_REUSEPORT` Kernel Scaling**: Instead of 64 worker threads contending on a single `icsk_accept_queue` spinlock (`accept()` thundering herd), `SO_REUSEPORT` lets $N$ sockets bind the identical `ip:port`. Linux hashes the inbound 4-tuple across an array of sockets in $O(1)$ (`BPF_PROG_TYPE_SK_REUSEPORT` allows zero-drop hot binary restarts by draining old worker sockets gracefully).

---

## 2. The Nagle + Delayed ACK `40 ms` Latency Trap

Two independent RFC optimizations from the 1980s—**Nagle's Algorithm** (sender coalescing) and **Delayed ACK** (receiver piggybacking)—form a catastrophic deadlock on modern request-response RPCs and split-write HTTP framing:

1. **Nagle's Rule (enabled by default)**: If unacknowledged data is currently in flight (`snd_una != snd_nxt`), hold sub-MSS writes (`< 1448 B`) in the send buffer until *either* a full MSS accumulates *or* all in-flight bytes are ACKed.
2. **Linux Delayed ACK (`TCP_DELACK_MIN = 40 ms`)**: When receiving a single segment without an immediate reverse reply to piggyback on, delay sending a bare `ACK` for up to `40 ms` (`ato:40` in `ss -ti`), hoping either a 2nd segment arrives or the application writes a response.

<doc-tabs>
<doc-tab title="The 40ms Split-Write Deadlock">

Suppose an unbuffered client issues two sequential syscalls—`write(fd, http_headers, 180)` followed `5 us` later by `write(fd, json_body, 320)`:

1. `write #1 (180 B)`: Pipe is empty (`inflight == 0`), so TCP transmits Packet 1 immediately (`PSH, ACK`).
2. `write #2 (320 B)`: Now `180 B` is unacknowledged *and* `320 B < 1448 B (MSS)`. **Nagle blocks Packet 2 in `sk_write_queue`** waiting for Packet 1's `ACK`.
3. **Server Stalls**: The HTTP parser received only headers (`Content-Length: 320`) and cannot generate a response until the body arrives. Linux's TCP stack withholds the bare `ACK` for Packet 1 waiting for a 2nd segment or app reply—neither of which can happen!
4. **Timer Expiry**: After **`40.0 ms`**, `TCP_DELACK_MIN` expires, the server emits a bare `ACK`, Nagle releases Packet 2, and single-connection RPC throughput collapses from `2,500 req/s` (`0.4 ms` RTT) to **`24.8 req/s`**.

</doc-tab>
<doc-tab title="Production Fix: TCP_NODELAY + MSG_MORE / writev">

Every latency-sensitive RPC client, proxy, and database driver **must** set `TCP_NODELAY` (`setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &one, sizeof(one))`—enabled automatically on Go `net.TCPConn`), while coalescing logical frames explicitly in userspace or via scatter-gather `writev()`:

```c
// Zero-deadlock framing: coalesce header + body into 1 segment via MSG_MORE,
// then flush immediately with TCP_NODELAY active (no 40ms Delayed ACK stall).
int one = 1;
setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &one, sizeof(one));

send(fd, rpc_header, hdr_len, MSG_MORE); // Holds frame in skb without transmitting
send(fd, rpc_payload, body_len, 0);      // Flushes coalesced segment onto wire immediately
```

Unlike legacy `TCP_CORK` (which requires two extra `setsockopt` syscalls per message), `MSG_MORE` / `writev()` is per-call, thread-safe, and syscall-minimal.

</doc-tab>
</doc-tabs>

---

## 3. Congestion Control: CUBIC Sawtooth vs BBRv3 Pacing Physics

### Loss-Based CUBIC (Linux Default Since 2.6.19)

CUBIC treats **packet loss** as the sole ground-truth signal of congestion. After cutting its window by $\beta_{\text{cubic}} = 0.3$ upon loss at $W_{\max}$ (setting $W_{\text{new}} = 0.7 W_{\max}$), CUBIC grows `cwnd` as a cubic function of elapsed time $t$ independent of RTT:

$$W_{\text{cubic}}(t) = C(t - K)^3 + W_{\max}, \qquad K = \sqrt[3]{\frac{W_{\max} \cdot \beta_{\text{cubic}}}{C}} \quad (C = 0.4,\; \beta_{\text{cubic}} = 0.3)$$

Because CUBIC probes past $W_{\max}$ until a switch queue *literally overflows and drops a packet*, it exhibits two structural flaws in 2027 networks:
1. **Bufferbloat on Deep Buffers**: On residential/WAN edge routers with deep `50 MiB` buffers, CUBIC inflates standing queues until RTT balloons from `15 ms` to `400+ ms`.
2. **Underutilization on Shallow Switch Buffers**: Modern Broadcom Tomahawk5 merchant-silicon Top-of-Rack switches share just `32–64 MiB` of SRAM across `64 x 400 GbE` ports. Microbursts trigger early tail-drops, causing CUBIC to slash `cwnd` by `30%` repeatedly while average link utilization sits below `45%`.

### Model-Based BBRv3 (Bottleneck Bandwidth and Round-trip Propagation Time)

Rather than reacting blindly to buffer overflow, **BBR** maintains an explicit physical pipe model using two sliding-window estimators updated on every SACK/ACK:
- **$\widehat{\text{BtlBw}} = \max(\text{delivery\_rate})$** over a `6–10 RTT` window, governing hardware/FQ **pacing rate** (`sk_pacing_rate`).
- **$\widehat{\text{RTprop}} = \min(\text{RTT})$** over a `10 s` window, anchoring Kleinrock's optimal operating point where **throughput is maximized while standing queue delay equals zero** ($\text{inflight} = \widehat{\text{BtlBw}} \times \widehat{\text{RTprop}}$).

**BBRv3** (refining BBRv1's unfairness against CUBIC and shallow-buffer high loss rates) cycles through four disciplined phases:
1. **`STARTUP` (`pacing_gain = 2.77`)**: Exponentially doubles sending rate each RTT until delivery rate plateaus ($< 25\%$ growth across 3 RTTs) or **ECN/loss exceeds `2%`**, discovering $\widehat{\text{BtlBw}}$ in $O(\log_2 \text{BDP})$ RTTs.
2. **`DRAIN` (`pacing_gain = 0.35`)**: Paces below $\widehat{\text{BtlBw}}$ for ~1 RTT to drain the excess queue created during `STARTUP` back down to exactly $1 \times \text{BDP}$.
3. **`PROBE_BW` (`CRUISE -> REFILL -> UP -> DOWN`)**: Holds `inflight` with `15%` headroom during `CRUISE` (`pacing_gain = 1.0`), probes upward (`1.25x` gain in `UP`) using exponentially randomized intervals to coexist fairly with RENO/CUBIC flows, and backs off immediately if loss $> 2\%$ or ECN marks spike.
4. **`PROBE_RTT`**: If $\widehat{\text{RTprop}}$ goes unrefreshed for `5–10 s`, briefly caps `cwnd` at `50%` of BDP (minimum 4 segments) for `200 ms` so competing flows drain queues and expose true physical propagation RTT.

### Production Linux 6.x High-BDP `sysctl` Baseline (`/etc/sysctl.d/90-net-bbr.conf`)

```ini
# Enable EDT (Earliest Departure Time) Fair Queueing + BBR congestion control
net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr

# Socket auto-tuning [min, default, max] in bytes (128 MiB max -> ~64 MiB rwnd)
net.core.rmem_max = 134217728
net.core.wmem_max = 134217728
net.ipv4.tcp_rmem = 4096 131072 134217728
net.ipv4.tcp_wmem = 4096 65536  134217728

# Eliminate idle restart stalls on keep-alive HTTP/2 & gRPC upstream pools
net.ipv4.tcp_slow_start_after_idle = 0
net.ipv4.tcp_mtu_probing = 1
net.core.somaxconn = 65535
net.ipv4.tcp_max_syn_backlog = 65535
```

> [!IMPORTANT] Never Leave `tcp_slow_start_after_idle = 1` on RPC Mesh Connections
> By default (`1`), if a persistent gRPC or HTTP/2 connection between two microservices goes idle for just one RTO (`~200 ms`), Linux **resets `cwnd` back down to `initcwnd = 10` (`14.4 KiB`)**, forcing every bursty LLM/database response back through slow-start! Always set `net.ipv4.tcp_slow_start_after_idle = 0`.

---

## 4. Interactive CUBIC Sawtooth vs BBRv3 Bottleneck-Pacing Oscilloscope

Compare real-time `cwnd` trajectories (top trace) and switch standing-queue delay `ms` (bottom trace) between **CUBIC** and **BBRv3**. Inject random shallow-policer loss spikes or toggle switch buffer depth to see why CUBIC either bloats latency or collapses throughput while BBRv3 holds Kleinrock's `1x BDP` operating point:

```html preview title="CUBIC Sawtooth vs BBRv3 Bottleneck-Pacing Oscilloscope"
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
    --grid: rgba(148, 163, 184, 0.17);
    --cubic: #f59e0b;
    --err: #ef4444;
    --ok: #10b981;
  }
  html[data-theme="dark"], html.dark { --surface: rgba(30, 41, 59, 0.55); --grid: rgba(148, 163, 184, 0.14); }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto;
    background: var(--bg); color: var(--fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px; line-height: 1.4;
  }
  .frame { border: 1px solid var(--border); border-radius: 2px; background: var(--bg); }
  .bar {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 8px; padding: 6px 10px; border-bottom: 1px solid var(--border); background: var(--surface);
  }
  .flags {
    display: grid; grid-template-columns: repeat(8, 1fr);
    border-bottom: 1px solid var(--border); font-size: 10px; text-align: center;
  }
  .flags span { padding: 3px 2px; border-right: 1px solid var(--border); color: var(--muted); }
  .flags span:last-child { border-right: none; }
  .flags span.on { background: var(--surface); color: var(--accent); font-weight: 700; }
  .flags span.loss { background: rgba(239,68,68,0.16); color: var(--err); font-weight: 700; }
  .toolbar {
    display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: space-between;
    padding: 7px 10px; border-bottom: 1px solid var(--border);
  }
  .btns { display: flex; flex-wrap: wrap; gap: 5px; }
  button {
    font-family: inherit; font-size: 11px; padding: 4px 9px;
    border: 1px solid var(--border); border-radius: 0;
    background: var(--bg); color: var(--fg); cursor: pointer;
  }
  button.active { border-color: var(--accent); color: var(--accent); font-weight: 700; background: var(--surface); }
  button.danger { border-color: var(--err); color: var(--err); font-weight: 700; }
  button.danger:active { background: var(--err); color: #fff; }
  canvas { display: block; width: 100%; height: 245px; background: var(--bg); }
  .readout {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    border-top: 1px solid var(--border); background: var(--surface); font-size: 11px;
  }
  .readout div { padding: 6px 10px; border-right: 1px solid var(--border); }
  .readout div:last-child { border-right: none; }
</style>
</head>
<body>
<div class="frame">
  <div class="bar">
    <strong style="color:var(--head)">RFC 9293 / BBRv3 :: DUAL-CHANNEL CWND &amp; QUEUEING DELAY OSCILLOSCOPE</strong>
    <span id="bbrPhaseTxt" style="color:var(--accent);font-weight:700">BBRv3 STATE: PROBE_BW:CRUISE</span>
  </div>
  <div class="flags" title="TCP Byte 13 Control Flags [Bits 0..7]">
    <span id="flCwr">b0 CWR</span><span id="flEce">b1 ECE</span><span>b2 URG</span><span class="on">b3 ACK=1</span>
    <span class="on">b4 PSH=1</span><span>b5 RST</span><span>b6 SYN</span><span>b7 FIN</span>
  </div>
  <div class="toolbar">
    <div class="btns" id="bufBtns">
      <button type="button" data-buf="deep" class="active">DEEP WAN BUFFER (2.0x BDP -> BLOAT)</button>
      <button type="button" data-buf="shallow">SHALLOW TOR SWITCH (0.25x BDP)</button>
    </div>
    <div class="btns">
      <button type="button" class="danger" id="btnLoss">INJECT 1.5% LOSS SPIKE (SACK/ECE)</button>
      <button type="button" id="btnPause">PAUSE TRACE</button>
    </div>
  </div>
  <canvas id="scope" width="860" height="245"></canvas>
  <div class="readout">
    <div><span style="color:var(--accent);font-weight:700">CH1 BBRv3:</span> <span id="rdBbr">--</span></div>
    <div><span style="color:var(--cubic);font-weight:700">CH2 CUBIC:</span> <span id="rdCubic">--</span></div>
    <div><span style="color:var(--muted)">KLEINROCK TARGET:</span> <span id="rdTarget">1.00x BDP (0ms Queue)</span></div>
  </div>
</div>
<script>
(function() {
  var BDP = 100; // normalized 100 MSS segments = 1.0x BDP, base RTprop = 30ms
  var state = {
    bufCap: 200, // 2.0x BDP queue capacity (max inflight 300) vs shallow 25 (max inflight 125)
    paused: false,
    tick: 0,
    lossFlash: 0,
    cubicCwnd: 22, cubicWmax: 240, cubicT: 0,
    bbrCwnd: 18, bbrStage: 'STARTUP', bbrCycle: 0,
    histBbr: [], histCubic: [], histQBbr: [], histQCubic: []
  };
  var canvas = document.getElementById('scope');
  var ctx = canvas.getContext('2d');

  function css(n, fb) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || fb; }

  function stepSim(forceLoss) {
    state.tick++;
    var maxInflight = BDP + state.bufCap;

    // CUBIC evolution
    if (forceLoss || state.cubicCwnd >= maxInflight) {
      state.cubicWmax = state.cubicCwnd;
      state.cubicCwnd = Math.max(12, state.cubicCwnd * 0.70);
      state.cubicT = 0;
      state.lossFlash = 14;
    } else {
      state.cubicT += 0.14;
      var K = Math.cbrt((state.cubicWmax * 0.30) / 0.4);
      var target = 0.4 * Math.pow(state.cubicT - K, 3) + state.cubicWmax;
      var delta = (target - state.cubicCwnd) * 0.22;
      state.cubicCwnd += Math.max(0.8, Math.min(9.5, delta));
    }

    // BBRv3 evolution
    if (state.bbrStage === 'STARTUP') {
      state.bbrCwnd *= 1.24;
      if (state.bbrCwnd >= BDP * 1.32) { state.bbrStage = 'DRAIN'; }
    } else if (state.bbrStage === 'DRAIN') {
      state.bbrCwnd = Math.max(BDP, state.bbrCwnd * 0.84);
      if (state.bbrCwnd <= BDP * 1.02) { state.bbrStage = 'PROBE_BW'; state.bbrCycle = 0; }
    } else if (state.bbrStage === 'PROBE_BW') {
      state.bbrCycle = (state.bbrCycle + 1) % 64;
      if (state.tick % 220 === 0) {
        state.bbrStage = 'PROBE_RTT';
      } else if (forceLoss) {
        // BBRv3 tolerates isolated <2% loss with gentle headroom trim instead of 30% blind cut
        state.bbrCwnd = Math.max(BDP * 0.88, state.bbrCwnd * 0.92);
      } else if (state.bbrCycle < 10) {
        state.bbrCwnd = BDP * 1.22; // UP probe
      } else if (state.bbrCycle < 18) {
        state.bbrCwnd = BDP * 0.92; // DOWN drain
      } else {
        state.bbrCwnd = BDP * 1.00; // CRUISE at Kleinrock point
      }
    } else if (state.bbrStage === 'PROBE_RTT') {
      state.bbrCwnd = BDP * 0.55;
      if (state.tick % 220 > 12) { state.bbrStage = 'PROBE_BW'; state.bbrCycle = 18; }
    }

    var qCubicMs = Math.max(0, ((state.cubicCwnd - BDP) / BDP) * 30);
    var qBbrMs = Math.max(0, ((state.bbrCwnd - BDP) / BDP) * 30);

    state.histBbr.push(state.bbrCwnd);
    state.histCubic.push(state.cubicCwnd);
    state.histQBbr.push(qBbrMs);
    state.histQCubic.push(qCubicMs);
    if (state.histBbr.length > 200) {
      state.histBbr.shift(); state.histCubic.shift();
      state.histQBbr.shift(); state.histQCubic.shift();
    }

    if (state.lossFlash > 0) state.lossFlash--;
    document.getElementById('flCwr').className = state.lossFlash > 0 ? 'loss' : '';
    document.getElementById('flEce').className = state.lossFlash > 0 ? 'loss' : '';

    var subPhase = state.bbrStage === 'PROBE_BW'
      ? (state.bbrCycle < 10 ? 'PROBE_BW:UP (1.25x)' : (state.bbrCycle < 18 ? 'PROBE_BW:DOWN' : 'PROBE_BW:CRUISE (1.0x)'))
      : state.bbrStage;
    document.getElementById('bbrPhaseTxt').textContent = 'BBRv3 STATE: ' + subPhase;

    var bbrUtil = Math.min(100, (state.bbrCwnd / BDP) * 100);
    var cubUtil = Math.min(100, (state.cubicCwnd / BDP) * 100);
    document.getElementById('rdBbr').textContent = bbrUtil.toFixed(0) + '% util | +' + qBbrMs.toFixed(1) + 'ms queue';
    document.getElementById('rdCubic').textContent = cubUtil.toFixed(0) + '% util | +' + qCubicMs.toFixed(1) + 'ms queue';
  }

  function render() {
    if (!state.paused && state.tick % 2 === 0) stepSim(false);
    else if (!state.paused) state.tick++;

    var w = canvas.width, h = canvas.height;
    var bg = css('--bg', '#fff'), border = css('--border', '#cbd5e1');
    var muted = css('--muted', '#64748b'), accent = css('--accent', '#0ea5e9');
    var grid = css('--grid', 'rgba(148,163,184,0.17)');

    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    // Top Channel: CWND (0 .. 320 MSS)
    var x0 = 76, pw = w - 92, y1 = 14, h1 = 112;
    ctx.strokeStyle = border; ctx.strokeRect(x0, y1, pw, h1);
    var maxY = 320;

    // 1x BDP optimal dashed line & Buffer Drop Limit line
    var yBdp = y1 + h1 - (BDP / maxY) * h1;
    ctx.strokeStyle = '#10b981'; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(x0, yBdp); ctx.lineTo(x0 + pw, yBdp); ctx.stroke();

    var yCap = y1 + h1 - ((BDP + state.bufCap) / maxY) * h1;
    ctx.strokeStyle = '#ef4444';
    ctx.beginPath(); ctx.moveTo(x0, yCap); ctx.lineTo(x0 + pw, yCap); ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = muted;
    ctx.fillText('CWND', 14, y1 + 12);
    ctx.fillStyle = '#10b981'; ctx.fillText('1x BDP', 14, yBdp + 3);
    ctx.fillStyle = '#ef4444'; ctx.fillText('TAIL DROP', 10, Math.max(y1 + 22, yCap + 3));

    function plotSeries(arr, topY, boxH, scaleMax, color) {
      ctx.strokeStyle = color; ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (var i = 0; i < arr.length; i++) {
        var px = x0 + (i / 199) * pw;
        var py = topY + boxH - Math.min(1, arr[i] / scaleMax) * boxH;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke(); ctx.lineWidth = 1;
    }

    plotSeries(state.histCubic, y1, h1, maxY, '#f59e0b');
    plotSeries(state.histBbr, y1, h1, maxY, accent);

    // Bottom Channel: Standing Queueing Delay (0 .. +65 ms above RTprop=30ms)
    var y2 = 142, h2 = 90;
    ctx.strokeStyle = border; ctx.strokeRect(x0, y2, pw, h2);
    for (var g = 1; g < 3; g++) {
      var gy = y2 + (h2 * g) / 3;
      ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + pw, gy); ctx.stroke();
    }
    ctx.fillStyle = muted;
    ctx.fillText('Q-DELAY', 12, y2 + 12);
    ctx.fillText('+60ms', 22, y2 + 24);
    ctx.fillText('0ms', 34, y2 + h2 - 2);

    plotSeries(state.histQCubic, y2, h2, 65, '#f59e0b');
    plotSeries(state.histQBbr, y2, h2, 65, accent);

    requestAnimationFrame(render);
  }

  document.getElementById('btnLoss').addEventListener('click', function() { stepSim(true); });
  document.getElementById('btnPause').addEventListener('click', function() {
    state.paused = !state.paused;
    this.textContent = state.paused ? 'RESUME TRACE' : 'PAUSE TRACE';
    this.classList.toggle('active', state.paused);
  });
  var bBtns = document.getElementById('bufBtns').querySelectorAll('button');
  bBtns.forEach(function(b) {
    b.addEventListener('click', function() {
      bBtns.forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active');
      state.bufCap = b.getAttribute('data-buf') === 'deep' ? 200 : 25;
      document.getElementById('rdTarget').textContent =
        state.bufCap === 200 ? '1.0x BDP (Deep queue causes +60ms CUBIC bloat)' : '1.0x BDP (Shallow queue causes CUBIC drops)';
    });
  });
  for (var init = 0; init < 90; init++) stepSim(false);
  requestAnimationFrame(render);
})();
</script>
</body>
</html>
```
