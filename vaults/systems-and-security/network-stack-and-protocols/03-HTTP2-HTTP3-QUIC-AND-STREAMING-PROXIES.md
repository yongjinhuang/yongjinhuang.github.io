# HTTP/2, HTTP/3 over QUIC & Streaming AI Proxies

## 1. The HTTP/2 TCP Head-of-Line (HoL) Blocking Paradox

HTTP/1.1 suffered from **application-layer Head-of-Line blocking**: without fragile pipelining, a single TCP connection serialized requests one at a time, forcing browsers and SDKs to open 6 parallel connections per origin (multiplying TLS handshakes and competing slow-start windows by 6x).

**HTTP/2 (RFC 9113)** multiplexed hundreds of concurrent logical streams (`Stream IDs 1, 3, 5, ...` client-initiated) onto a **single TCP connection** using 9-byte binary frames (`[24b Length][8b Type][8b Flags][1b R][31b Stream ID]`) and stateful **HPACK** header compression. On zero-loss datacenter links, HTTP/2 is dramatically more efficient than HTTP/1.1. Yet on lossy mobile/WAN links ($p \ge 1.5\%$), **a single multiplexed HTTP/2 TCP connection is measurably slower than 6 parallel HTTP/1.1 connections**:

1. **Kernel TCP Is Stream-Blind**: To the Linux kernel (`tcp_v4_rcv`), an HTTP/2 connection is an undifferentiated contiguous byte sequence `[SEQ 1 .. N]`. The kernel has zero visibility into HTTP/2 `Stream ID` boundaries encrypted inside TLS 1.3 records.
2. **The `out_of_order_queue` Stall**: Suppose Packet `#10` carrying bytes for **Stream 1** drops on a cellular tower, while Packets `#11`, `#12`, and `#13` carrying complete responses for **Streams 3, 5, and 7** arrive intact `2 ms` later. Because `SEQ` has a gap at `#10`, Linux **refuses to expose Packets `#11..#13` to `recv()`**, parking them inside the red-black `sk->out_of_order_queue` until Packet `#10` is SACK-retransmitted **`1.0 RTT` (`60–150 ms`) later**. One lost `1448 B` segment freezes *every active RPC or asset stream* sharing that socket!

$$\mathbb{E}[\text{HoL Stall Rate across } M \text{ streams}] = 1 - (1 - p)^K \quad \text{(where } K \text{ segments arrive per RTT across all } M \text{ streams)}$$

---

## 2. HTTP/3 & QUIC (RFC 9000 / RFC 9114) Wire Architecture

To eliminate transport-layer HoL blocking without waiting two decades for middlebox firewalls and NATs to adopt a new IP protocol number, **QUIC** implements a reliable, congestion-controlled, multiplexed transport in **userspace atop UDP**, encrypting almost the entire transport header with **TLS 1.3** (`AES-ECB`/`ChaCha20` header protection) so enterprise middleboxes cannot inspect or ossify flags:

| Architectural Dimension | HTTP/2 over TCP + TLS 1.3 | HTTP/3 over QUIC (UDP) |
| :--- | :--- | :--- |
| **Cold Connection Latency** | `2 RTT` (`1 TCP` + `1 TLS 1.3`); `1 RTT` warm TCP isn't possible on cold socket. | **`1 RTT` cold** (transport + TLS 1.3 unified in `Initial` packet); **`0 RTT` resumption**. |
| **Loss Blast Radius** | **Connection-wide**: 1 lost TCP segment blocks all $M$ multiplexed streams in kernel `sk_receive_queue`. | **Single-stream only**: QUIC `STREAM` frames carry per-stream `[Stream ID, Offset, Len]`; intact streams deliver immediately! |
| **Header Compression** | **HPACK**: strict in-order dynamic table mutations recreate HoL stalls if frames reorder. | **QPACK (RFC 9204)**: dedicated unidirectional encoder/decoder streams allow out-of-order header decoding. |
| **Packet Numbering** | **TCP `SEQ` reused on retransmit**: creates Karn's RTT ambiguity (was ACK for original or retry?). | **Strictly monotonic `PKT_NUM`**: retransmitted `STREAM` frames get a *brand-new* packet number -> exact RTT & SACK math. |
| **Network Roaming** | Bound to 4-tuple (`src_ip:port, dst_ip:port`); Wi-Fi -> 5G NAT shift breaks socket (`RST`/timeout). | Routed by 64–160 bit **Destination Connection ID (`DCID`)**; survives IP/port migration in `0 RTT`! |

### Connection ID Migration & Userspace UDP GSO Acceleration

- **Seamless Wi-Fi <-> 5G Roaming**: When an iPhone steps out of an elevator and switches from Wi-Fi (`192.168.1.42:55102`) to 5G (`172.56.19.8:40119`), the QUIC client continues sending encrypted 1-RTT packets carrying the **same `DCID`** (or a pre-issued spare CID from `NEW_CONNECTION_ID` frames to prevent linkability tracking). Anycast load balancers (e.g., Envoy / Cloudflare Quiche / eBPF XDP CID routers) hash the `DCID` back to the exact worker process, which verifies the new source IP via an 8-byte random **`PATH_CHALLENGE` / `PATH_RESPONSE`** handshake while enforcing a strict **`3x` anti-amplification TX byte limit** until ownership is proven.
- **Overcoming `sendmsg()` CPU Overhead (`UDP_SEGMENT` / `UDP_GRO`)**: Early QUIC implementations burned `2.5x` more CPU than kernel TCP because TCP used NIC hardware TSO (`64 KiB` super-frames) while UDP invoked one `sendmsg()` syscall per `1,200–1,452 B` datagram. Linux `4.18+` **`UDP_SEGMENT` (UDP GSO)** allows userspace QUIC stacks (`quiche`, `msquic`, `quic-go`) to pass a single `64 KiB` buffer of `44` pre-encrypted QUIC packets in **one syscall**, slicing them into individual UDP datagrams in the NIC DMA engine at near-TCP CPU efficiency.

---

## 3. Streaming AI Gateways: SSE vs gRPC & End-to-End Backpressure

Modern LLM inference gateways (`vLLM`, `SGLang`, Envoy AI Gateway) hold `50,000+` long-lived streaming connections generating tokens for `15–90 seconds` per request. Choosing the wrong framing or neglecting flow-control backpressure routinely crashes gateway pods with OOM kills:

<doc-tabs>
<doc-tab title="SSE (text/event-stream) vs gRPC Framing">

- **Server-Sent Events (SSE over HTTP/2 or HTTP/3)**: Unidirectional UTF-8 `data: {"delta":"token"}\n\n` framing. Browser-native (`fetch` `ReadableStream`) and firewall-proof, **but dangerous behind misconfigured L7 proxies**: Nginx buffers responses up to `proxy_buffer_size` before flushing unless `proxy_buffering off;` or upstream header `X-Accel-Buffering: no` is set—turning smooth `25 ms` inter-token streaming into choppy `4 s` chunks!
- **Bidirectional gRPC (`application/grpc` over HTTP/2/3)**: Prepends a 5-byte binary envelope `[1B Compressed-Flag][32b Message-Length]` to Protobuf frames. Enables full-duplex voice/multimodal agent streaming (client streams PCM audio frames upward while model streams tool calls and TTS audio downward on the *same* stream) with strict per-message framing boundaries.

</doc-tab>
<doc-tab title="Credit-Based Backpressure Chain (Zero Gateway OOM)">

What happens when a GPU cluster emits `120 tokens/s` (`~48 KiB/s` with reasoning traces), but a mobile client enters a subway tunnel (`rwnd -> 0`) across `10,000` concurrent users? Without backpressure, the L7 proxy buffers gigabytes of unread tokens in heap RAM until `oom_killer` strikes:

```python
# Production Python/FastAPI/ASGI or Envoy-upstream token streamer MUST await socket drain!
async def stream_llm_tokens(engine, prompt: str, send_chunk):
    async for token_frame in engine.generate_stream(prompt):
        # CRITICAL: awaiting write/drain suspends this coroutine when HTTP/2 stream window
        # (SETTINGS_INITIAL_WINDOW_SIZE = 64 KiB) or TCP sk_wmem hits high watermark!
        await send_chunk(f"data: {token_frame}\n\n".encode("utf-8"))
```

</doc-tab>
</doc-tabs>

<doc-steps>
<doc-step title="1. Client Receiver Stalls -> Zero Window">

Mobile client stops reading its socket; HTTP/3 `MAX_STREAM_DATA` or HTTP/2 stream `WINDOW_UPDATE` credits hit `0` (default `65,535 B` window exhausted).

</doc-step>
<doc-step title="2. Envoy Outbound Buffer Watermark Trips">

Envoy's downstream stream buffer crosses `per_connection_buffer_limit_bytes` (`e.g., 1 MiB`), firing `onAboveWriteBufferHighWatermark()` which **disables `epoll` reads (`EPOLLIN`)** on the upstream connection to the AI Gateway.

</doc-step>
<doc-step title="3. Inference Generator Suspends Compute/Queue">

Upstream kernel `sk_wmem_queued` fills -> `await writer.drain()` blocks -> the async generator pauses pulling KV-cache decode steps or triggers an idle read timeout (`stream_idle_timeout: 30s`), reclaiming GPU batch slots cleanly instead of leaking proxy RAM.

</doc-step>
</doc-steps>

---

## 4. Interactive Multi-Lane HTTP/2 HoL Stall vs HTTP/3 QUIC Conveyor

Trigger a **Single Packet Drop on Stream 1** or **Roam Wi-Fi -> 5G** below to see why HTTP/2 freezes all healthy streams inside the kernel TCP `out_of_order_queue` while HTTP/3 delivers independent QUIC `STREAM` frames without interruption:

```html preview title="Multi-Lane HTTP/2 TCP HoL Stall vs HTTP/3 QUIC Stream Conveyor"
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
    --ok: #10b981;
    --warn: #f59e0b;
    --err: #ef4444;
  }
  html[data-theme="dark"], html.dark { --surface: rgba(30, 41, 59, 0.55); }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto;
    background: var(--bg); color: var(--fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px; line-height: 1.4;
  }
  .frame { border: 1px solid var(--border); border-radius: 2px; background: var(--bg); }
  .top {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 8px; padding: 6px 10px; border-bottom: 1px solid var(--border); background: var(--surface);
  }
  .quic-bits {
    display: grid; grid-template-columns: 0.7fr 0.7fr 0.7fr 1.1fr 0.7fr 1.1fr 2.5fr 1.8fr;
    border-bottom: 1px solid var(--border); font-size: 10px; text-align: center;
  }
  .quic-bits div { padding: 3px 4px; border-right: 1px solid var(--border); color: var(--muted); white-space: nowrap; overflow: hidden; }
  .quic-bits div:last-child { border-right: none; }
  .quic-bits b { color: var(--accent); }
  .actions {
    display: flex; flex-wrap: wrap; gap: 6px; justify-content: space-between; align-items: center;
    padding: 7px 10px; border-bottom: 1px solid var(--border);
  }
  .btns { display: flex; flex-wrap: wrap; gap: 6px; }
  button {
    font-family: inherit; font-size: 11px; padding: 4px 9px;
    border: 1px solid var(--border); border-radius: 0;
    background: var(--bg); color: var(--fg); cursor: pointer; font-weight: 700;
  }
  button.drop { border-color: var(--err); color: var(--err); }
  button.roam { border-color: var(--accent); color: var(--accent); }
  canvas { display: block; width: 100%; height: 248px; background: var(--bg); }
  .foot {
    display: grid; grid-template-columns: 1fr 1fr;
    border-top: 1px solid var(--border); background: var(--surface); font-size: 11px;
  }
  .foot div { padding: 6px 10px; border-right: 1px solid var(--border); }
  .foot div:last-child { border-right: none; }
</style>
</head>
<body>
<div class="frame">
  <div class="top">
    <strong style="color:var(--head)">RFC 9113 vs RFC 9000 :: MULTI-STREAM PACKET CONVEYOR &amp; QUIC SHORT HEADER</strong>
    <span id="netTuple" style="color:var(--ok);font-weight:700">LINK: Wi-Fi 192.168.1.42:55102 | DCID=0x7a91f04c88b2e109</span>
  </div>
  <div class="quic-bits" title="RFC 9000 Section 17.3: QUIC 1-RTT Short Header Bit Layout">
    <div>b0: <b>0</b> (1RTT)</div>
    <div>b1: <b>1</b> (Fixed)</div>
    <div>b2: <b>S</b> (Spin)</div>
    <div>b3..4: <b>RR</b> (Mask)</div>
    <div>b5: <b>K</b> (KeyPh)</div>
    <div>b6..7: <b>PP</b> (PKTLen)</div>
    <div>08..71: <b id="cidBits">DCID 7a91..e109</b></div>
    <div>72..95: <b id="pnBits">PKT_NUM #1042</b></div>
  </div>
  <div class="actions">
    <div class="btns">
      <button type="button" class="drop" id="btnDrop">DROP 1 PACKET ON STREAM #1 (1.0 RTT RECOVERY)</button>
      <button type="button" class="roam" id="btnRoam">ROAM WI-FI -&gt; 5G NAT REBIND (0-RTT CID MIGRATION)</button>
    </div>
    <span id="stallTimer" style="font-size:11px;color:var(--muted)">Status: All 4 streams flowing @ 0% loss</span>
  </div>
  <canvas id="lanes" width="860" height="248"></canvas>
  <div class="foot">
    <div><strong style="color:var(--warn)">HTTP/2 (TCP):</strong> <span id="h2Stat">Delivered: 0 frames | HoL Stalls: 0ms</span></div>
    <div><strong style="color:var(--ok)">HTTP/3 (QUIC):</strong> <span id="h3Stat">Delivered: 0 frames | HoL Stalls: 0ms</span></div>
  </div>
</div>
<script>
(function() {
  var STREAM_COLS = ['#0ea5e9', '#10b981', '#a855f7', '#f59e0b'];
  var state = {
    h2StallTicks: 0,   // >0 blocks ALL 4 lanes in HTTP/2!
    h3StallLane0: 0,   // >0 blocks ONLY Stream #0 in HTTP/3; lanes 1..3 keep flowing!
    h2ResetTicks: 0,   // >0 when Wi-Fi -> 5G breaks TCP 4-tuple (2-RTT reconnect!)
    roamFiveG: false,
    pktNum: 1042,
    h2Delivered: 0, h3Delivered: 0, h2BlockedMs: 0,
    pktsH2: [], pktsH3: [], tick: 0
  };

  for (var lane = 0; lane < 4; lane++) {
    for (var k = 0; k < 5; k++) {
      state.pktsH2.push({ lane: lane, x: k * 135 + lane * 18, dropped: false });
      state.pktsH3.push({ lane: lane, x: k * 135 + lane * 18, dropped: false });
    }
  }

  var canvas = document.getElementById('lanes');
  var ctx = canvas.getContext('2d');
  function css(n, fb) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || fb; }

  function step() {
    state.tick++;
    if (state.tick % 6 === 0) {
      state.pktNum++;
      document.getElementById('pnBits').textContent = 'PKT_NUM #' + state.pktNum;
    }

    var gateX = 560;
    // Advance HTTP/2 packets
    var h2Blocked = state.h2StallTicks > 0 || state.h2ResetTicks > 0;
    if (state.h2StallTicks > 0) { state.h2StallTicks--; state.h2BlockedMs += 1; }
    if (state.h2ResetTicks > 0) { state.h2ResetTicks--; state.h2BlockedMs += 1; }

    state.pktsH2.forEach(function(p) {
      if (!h2Blocked) {
        p.x += 2.6;
        if (p.x > 790) { p.x = 95; p.dropped = false; state.h2Delivered++; }
      } else if (p.x < gateX - 28) {
        // Pile up behind kernel sk->out_of_order_queue barrier!
        p.x = Math.min(gateX - 30, p.x + 1.8);
      }
    });

    // Advance HTTP/3 QUIC packets (independent streams!)
    if (state.h3StallLane0 > 0) state.h3StallLane0--;
    state.pktsH3.forEach(function(p) {
      var laneBlocked = (p.lane === 0 && state.h3StallLane0 > 0);
      if (!laneBlocked) {
        p.x += 2.6;
        if (p.x > 790) { p.x = 95; p.dropped = false; state.h3Delivered++; }
      } else if (p.x < gateX - 28) {
        p.x = Math.min(gateX - 30, p.x + 1.8);
      }
    });

    var stTxt = document.getElementById('stallTimer');
    if (state.h2ResetTicks > 0) {
      stTxt.textContent = 'TCP 4-TUPLE BROKEN! HTTP/2 reconnecting (SYN+TLS)... QUIC validated PATH_CHALLENGE in 0ms stall!';
      stTxt.style.color = 'var(--err)';
    } else if (state.h2StallTicks > 0) {
      stTxt.textContent = 'TCP HoL BLOCK ACTIVE (' + state.h2StallTicks + ' ticks): Streams 3,5,7 trapped in out_of_order_queue!';
      stTxt.style.color = 'var(--err)';
    } else {
      stTxt.textContent = 'Status: All 4 streams flowing cleanly across kernel->app boundary';
      stTxt.style.color = 'var(--ok)';
    }

    document.getElementById('h2Stat').textContent = 'Frames to App: ' + state.h2Delivered + ' | Total HoL Freeze: ' + state.h2BlockedMs + ' ticks';
    document.getElementById('h3Stat').textContent = 'Frames to App: ' + state.h3Delivered + ' | Cross-Stream HoL Freeze: 0 ticks';
  }

  function drawBand(y0, title, pkts, allBlocked, lane0OnlyBlocked, resetActive) {
    var w = canvas.width;
    var fg = css('--fg', '#0f172a'), muted = css('--muted', '#64748b'), border = css('--border', '#cbd5e1');
    var gateX = 560;

    ctx.fillStyle = fg;
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.fillText(title, 12, y0 + 13);

    for (var l = 0; l < 4; l++) {
      var ly = y0 + 22 + l * 21;
      ctx.strokeStyle = border;
      ctx.beginPath(); ctx.moveTo(92, ly + 8); ctx.lineTo(795, ly + 8); ctx.stroke();
      ctx.fillStyle = muted;
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('Stream #' + (l * 2 + 1), 14, ly + 11);
    }

    // Kernel / QUIC Delivery Gate at gateX
    var gateErr = allBlocked || resetActive;
    ctx.strokeStyle = gateErr ? '#ef4444' : (lane0OnlyBlocked ? '#f59e0b' : '#10b981');
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gateX, y0 + 18); ctx.lineTo(gateX, y0 + 104); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = gateErr ? '#ef4444' : muted;
    ctx.fillText(gateErr ? (resetActive ? 'TCP RST / RE-SYN!' : 'TCP OOO_QUEUE GATE [LOCKED]') : 'APP RECV() DELIVERY', gateX - 42, y0 + 13);

    pkts.forEach(function(p) {
      var ly = y0 + 22 + p.lane * 21;
      var isHeld = allBlocked || resetActive || (lane0OnlyBlocked && p.lane === 0);
      ctx.fillStyle = STREAM_COLS[p.lane];
      ctx.globalAlpha = isHeld && p.x >= gateX - 35 ? 0.45 : 0.95;
      ctx.fillRect(p.x, ly + 1, 24, 14);
      ctx.globalAlpha = 1;
      if (p.dropped) {
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
        ctx.strokeRect(gateX - 14, ly, 26, 16);
        ctx.lineWidth = 1;
      }
    });
  }

  function loop() {
    step();
    ctx.fillStyle = css('--bg', '#ffffff');
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawBand(6, 'HTTP/2 OVER SINGLE TCP SOCKET (SHARED SEQ ORDERING)', state.pktsH2, state.h2StallTicks > 0, false, state.h2ResetTicks > 0);
    ctx.strokeStyle = css('--border', '#cbd5e1');
    ctx.beginPath(); ctx.moveTo(0, 123); ctx.lineTo(canvas.width, 123); ctx.stroke();
    drawBand(130, 'HTTP/3 OVER QUIC UDP (INDEPENDENT PER-STREAM OFFSETS)', state.pktsH3, false, state.h3StallLane0 > 0, false);

    requestAnimationFrame(loop);
  }

  document.getElementById('btnDrop').addEventListener('click', function() {
    state.h2StallTicks = 95;
    state.h3StallLane0 = 95;
    state.pktsH2[0].dropped = true;
    state.pktsH3[0].dropped = true;
  });
  document.getElementById('btnRoam').addEventListener('click', function() {
    state.roamFiveG = !state.roamFiveG;
    state.h2ResetTicks = 125; // TCP socket dies on IP change; needs SYN + TLS!
    var tuple = document.getElementById('netTuple');
    tuple.textContent = state.roamFiveG
      ? 'LINK: 5G Cellular 172.56.19.8:40119 | DCID=0x7a91f04c88b2e109 (MIGRATED!)'
      : 'LINK: Wi-Fi 192.168.1.42:55102 | DCID=0x7a91f04c88b2e109';
  });

  requestAnimationFrame(loop);
})();
</script>
</body>
</html>
```
