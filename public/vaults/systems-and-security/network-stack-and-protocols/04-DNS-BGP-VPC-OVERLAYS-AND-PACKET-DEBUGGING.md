# DNS, BGP Anycast, Cloud VPC Overlays & Packet Debugging

## 1. Authoritative DNS Internals, `ndots:5` Storms & Negative TTL Traps

A DNS lookup traverses four tiers: the Ring 3 stub resolver (`glibc` `getaddrinfo` or `musl` reading `/etc/resolv.conf`) -> recursive caching resolver (`169.254.169.253` AWS VPC DNS / CoreDNS) -> Root nameservers (`.`) -> TLD (`NS` for `.io`) -> Authoritative nameservers. Two subtle DNS behaviors cause disproportionate production outages in Kubernetes and blue-green cloud cutovers:

1. **Kubernetes `ndots:5` Query Amplification (`8x` Conntrack Exhaustion)**: Default Pod `/etc/resolv.conf` specifies `options ndots:5` with `search payments.svc.cluster.local svc.cluster.local cluster.local ec2.internal`. Because `api.stripe.com` contains only **2 dots (`< 5`)**, `glibc` refuses to query `api.stripe.com.` directly! Instead, it fires `A` + `AAAA` UDP queries in parallel ( triggering `nf_conntrack` race drops on UDP sockets prior to random source ports) across **all 4 search suffixes first**—generating **8 guaranteed `NXDOMAIN` packets** before the 9th and 10th queries finally resolve external `api.stripe.com.`. Cure by deploying **NodeLocal DNSCache** (`169.254.20.10` over TCP/no-conntrack `NOTRACK`), lowering `dnsConfig.options: [{name: ndots, value: "2"}]`, or appending a trailing FQDN dot (`api.stripe.com.`).
2. **RFC 2308 Negative Caching Trap (`SOA MINIMUM`)**: Engineers often lower a record's `A` TTL to `30 s` before a migration, yet overlook the zone's **`SOA` record**. If a canary pod queries `new-db.internal.acme.io` just `2 seconds` *before* Terraform creates the record, recursive resolvers cache **`NXDOMAIN`** for:
   $$\text{TTL}_{\text{negative}} = \min\big(\text{SOA Header TTL},\; \text{SOA.MINIMUM field}\big)$$
   When `SOA.MINIMUM` is left at a default `900` or `3600` seconds, the new database remains unreachable for up to **1 hour** after provisioning completes. Always set `SOA.MINIMUM` to `30–60 s`.

---

## 2. BGP Anycast Routing & Stateful Connection Survival

Unicast DNS GeoIP steering reacts slowly (bound by client resolver TTL disregard). **BGP Anycast** advertises the **exact same `/24` IPv4 prefix** (minimum globally routable IPv4 block in the Default-Free Zone) and **`/48` IPv6 prefix** simultaneously from 300+ global edge PoPs via eBGP (`TCP :179`). Transit autonomous systems route every user packet to the topologically nearest PoP via the BGP best-path state machine:

$$\text{Highest Local\_Pref} \;\rightarrow\; \text{Shortest AS\_PATH} \;\rightarrow\; \text{Origin (IGP < EGP < ?)} \;\rightarrow\; \text{Lowest MED} \;\rightarrow\; \text{eBGP > iBGP} \;\rightarrow\; \text{Lowest IGP Metric}$$

- **Surviving Mid-Flow BGP/ECMP Rehashes**: If an ISP link flaps mid-download, packets for an established TCP/QUIC connection may land on a neighboring server (or neighboring PoP). Modern L4 edge balancers (**Katran / Maglev** XDP consistent hashing) inspect TCP flags: if a non-`SYN` packet arrives with no local socket match, an eBPF/GUE forwarder looks up a shared rendezvous ring—or extracts the embedded worker `Server_ID` encoded directly inside bytes `1..3` of the **QUIC `DCID`**—forwarding the packet to the owning server instead of emitting a fatal TCP `RST`.
- **RPKI Origin Validation**: Because classic BGP trusted any AS claiming ownership of a prefix, fat-finger route leaks routinely hijacked global traffic. **RPKI (Resource Public Key Infrastructure)** cryptographically signs **ROAs (Route Origin Authorizations)** binding `{Prefix, MaxLength -> Authorized Origin ASN}`, instructing upstream Tier-1 routers to `DROP` `RPKI-Invalid` BGP announcements automatically.

---

## 3. Cloud VPC Overlays (Geneve / VXLAN) & PMTUD Blackholes

Inside AWS Nitro, Cilium CNI, and OVN-Kubernetes, pods and VMs believe they share a flat L2/L3 network, while the host hypervisor or eBPF `tc` hook encapsulates every packet inside **VXLAN (RFC 7348, UDP `:4789`)** or **Geneve (RFC 8926, UDP `:6081`)** carrying extensible Type-Length-Value (`TLV`) metadata (VPC ID, Security Group identity tags):

$$\text{MTU}_{\text{inner}} = \text{MTU}_{\text{underlay}} - \underbrace{\big(20\text{ B}_{\text{Outer IPv4}} + 8\text{ B}_{\text{UDP}} + 8\text{ B}_{\text{Geneve}} + N\text{ B}_{\text{TLV}}\big)}_{36\text{ to }66+\text{ bytes tunnel overhead}}, \qquad \text{MSS}_{\text{TCP}} = \text{MTU}_{\text{inner}} - 40\text{ B}$$

### Anatomy of a Silent PMTUD Blackhole (`SYN` Works, TLS/JSON Hangs Forever!)

1. Pod A (`MTU = 1500`, `MSS = 1460`) connects to Service B across an IPSec / WireGuard / Cross-VPC Geneve peer whose effective inner MTU is **`1420 B`**.
2. **`TCP SYN` (`74 B`)**, **`SYN+ACK` (`74 B`)**, and **`HTTP GET /users` (`220 B`)** are tiny—they sail through the `1420 B` tunnel effortlessly! Health checks report `100% GREEN`.
3. Service B writes a `16 KiB` TLS `Certificate` or JSON response. TCP segments it into `1460 B` payloads (`1500 B` IP packets) with the IPv4 **`DF = 1` (`Don't Fragment`)** bit set (mandatory in Linux for Path MTU Discovery, RFC 1191).
4. The tunnel gateway sees `1500 B > 1420 B` with `DF = 1`, drops the packet, and emits **`ICMP Type 3, Code 4` (`Fragmentation Needed and DF Set, Next-Hop MTU = 1420`)** (or `ICMPv6 Type 2` `Packet Too Big`, since IPv6 routers *never* fragment).
5. **The Blackhole**: An overzealous firewall or stateless NACL drops all inbound `ICMP`! Service B never learns the `1420 B` limit and retransmits the exact same `1500 B` packet until the socket dies with `ETIMEDOUT`.

> [!TIP] Two-Layer Cure for PMTUD Blackholes (`TCPMSS` Clamping + RFC 4821)
> 1. **Never block `ICMP Type 3 Code 4` or `ICMPv6 Type 2`** on security groups or firewalls.
> 2. **Clamp TCP `MSS` in `SYN`/`SYN+ACK` packets** at tunnel boundaries (`nft add rule ip mangle forward tcp flags syn tcp option maxseg size set rt mtu`) *and* enable **Packetization Layer PMTUD** (`sysctl net.ipv4.tcp_mtu_probing = 1`), which automatically steps `MSS` down upon consecutive retransmission timeouts without relying on ICMP!

---

## 4. Battle-Tested Packet Debugging Playbook (`ss`, `tcpdump`, `pwru`)

<doc-tabs>
<doc-tab title="1. Decoding ss -ti Live Socket Telemetry">

Run `ss -tin dst 10.24.8.19` before touching `tcpdump`—it reads kernel `struct tcp_info` in microseconds with zero packet-capture CPU cost:

```bash
$ ss -tin dst 10.24.8.19:443
ESTAB  0  390960  10.24.1.5:48210  10.24.8.19:443
     bbr wscale:9,9 rto:204 rtt:1.84/0.22 ato:40 mss:1410 pmtu:1462 rcvmss:1410 advmss:1410
     cwnd:128 bytes_sent:84920100 bytes_acked:84529140 segs_out:60412 retrans:0/2
     bw:982Mbps pacing_rate:1.18Gbps delivery_rate:965Mbps busy:890ms rwnd_limited:412ms(46.3%)
```

- **`Send-Q = 390960` + `rwnd_limited:412ms(46.3%)`**: Instant smoking gun! Neither CPU nor network congestion is the bottleneck—the **remote receiver's `SO_RCVBUF`** is starving this sender `46.3%` of the time.
- **`pmtu:1462 mss:1410`**: Confirms overlay/tunnel MTU clamping (`1500 - 38B encap = 1462`, minus `40B` IP/TCP minus `12B` TS opt = `1410`).
- **`retrans:0/2`**: `0` currently unrecovered lost segments in flight; `2` cumulative retransmits over connection lifetime.

</doc-tab>
<doc-tab title="2. Line-Rate tcpdump BPF Byte-Offset Filters">

Never run unfiltered `tcpdump -i any` on a `100 GbE` production host (copies millions of packets to Ring 3 via `AF_PACKET`, triggering kernel drops). Compile surgical **cBPF byte-offset predicates** executed in Ring 0 (`-nn -s 128` captures headers only):

```bash
# 1. Capture ONLY TCP SYN, RST, or FIN anomalies + ICMP Fragmentation-Needed (Type 3 Code 4):
sudo tcpdump -ni eth0 -s 128 \
  '((tcp[tcpflags] & (tcp-syn|tcp-rst|tcp-fin)) != 0) or (icmp[icmptype] == 3 and icmp[icmpcode] == 4)'

# 2. Capture ONLY TLS Handshake ClientHello (Record 0x16 at payload byte 0, Handshake 0x01 at byte 5):
#    tcp[12] upper 4 bits = TCP Data Offset in 32-bit words -> ((tcp[12] & 0xf0) >> 2) = TCP hdr bytes!
sudo tcpdump -ni eth0 -s 256 \
  'tcp port 443 and (tcp[((tcp[12] & 0xf0) >> 2)] == 0x16) and (tcp[((tcp[12] & 0xf0) >> 2) + 5] == 0x01)'

# 3. Inspect inner encapsulated packets inside Geneve (UDP :6081) overlay tunnels:
sudo tcpdump -ni eth0 -s 192 'udp dst port 6081' -vvv
```

</doc-tab>
<doc-tab title="3. Cilium pwru & dropwatch Kernel Drop Tracing">

When `tcpdump` shows a packet entering `eth0` (`RX`), yet the pod socket never sees it and no `RST` leaves `eth0`, an in-kernel subsystem (`rp_filter`, `conntrack` invalid state, `nftables`, `xfrm` IPSec policy, or `sk_rcvbuf`) silently freed the `sk_buff`. Trace the exact C function and `SKB_DROP_REASON_*` enum with eBPF:

```bash
# Trace every kernel function touched by packets to/from 10.24.8.19 and pinpoint kfree_skb_reason():
sudo pwru --output-tuple --output-skb 'host 10.24.8.19 and tcp port 443'
# Example smoking-gun output:
#   skb=0xffff8882a1094e00  ip_rcv_core -> ip_route_input_noref -> fib_validate_source
#   kfree_skb_reason(SKB_DROP_REASON_IP_RPFILTER) <-- Asymmetric VPC routing tripped rp_filter=1!
```

</doc-tab>
</doc-tabs>

---

## 5. Interactive RFC 32-Bit VPC Wire-Header Dissector & BPF Synthesizer

Select an encapsulation stack below, **click any field in the 32-bit RFC header grid (`Bits 00..31`)** to highlight its exact Wireshark hex offset and synthesized `tcpdump` BPF expression, and test inner packet lengths against underlay MTU limits:

```html preview title="RFC 32-Bit Geneve/VPC Wire-Header Dissector & BPF Filter Synthesizer"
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
    --hi: rgba(14, 165, 233, 0.22);
    --ok: #10b981;
    --err: #ef4444;
  }
  html[data-theme="dark"], html.dark { --surface: rgba(30, 41, 59, 0.55); --hi: rgba(56, 189, 248, 0.25); }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto;
    background: var(--bg); color: var(--fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px; line-height: 1.38;
  }
  .frame { border: 1px solid var(--border); border-radius: 2px; background: var(--bg); }
  .bar {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 8px; padding: 6px 10px; border-bottom: 1px solid var(--border); background: var(--surface);
  }
  .ctrl-row {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 8px; padding: 6px 10px; border-bottom: 1px solid var(--border);
  }
  .btns { display: flex; flex-wrap: wrap; gap: 4px; }
  button {
    font-family: inherit; font-size: 11px; padding: 3px 8px;
    border: 1px solid var(--border); border-radius: 0;
    background: var(--bg); color: var(--fg); cursor: pointer;
  }
  button.active { border-color: var(--accent); color: var(--accent); font-weight: 700; background: var(--surface); }
  .ruler-wrap { padding: 8px 10px; border-bottom: 1px solid var(--border); overflow-x: auto; }
  .bit-hdr {
    display: grid; grid-template-columns: repeat(32, minmax(16px, 1fr));
    font-size: 9px; color: var(--muted); text-align: center; border-bottom: 1px solid var(--border); padding-bottom: 2px;
  }
  .rfc-grid {
    display: grid; grid-template-columns: repeat(32, minmax(16px, 1fr));
    border-left: 1px solid var(--border); border-top: 1px solid var(--border);
  }
  .cell {
    border-right: 1px solid var(--border); border-bottom: 1px solid var(--border);
    padding: 5px 4px; text-align: center; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .cell:hover { background: var(--surface); }
  .cell.sel { background: var(--hi); color: var(--head); font-weight: 700; outline: 1.5px solid var(--accent); outline-offset: -1.5px; }
  .cell.encap { border-left: 2px solid #f59e0b; }
  .hex-pane { padding: 7px 10px; border-bottom: 1px solid var(--border); background: var(--surface); }
  .by { display: inline-block; padding: 1px 3px; margin: 1px; border-radius: 0; color: var(--muted); }
  .by.hi { background: var(--accent); color: #fff; font-weight: 700; }
  .bpf-pane {
    padding: 7px 10px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px;
  }
  code { color: var(--accent); font-weight: 700; }
</style>
</head>
<body>
<div class="frame">
  <div class="bar">
    <strong style="color:var(--head)">RFC 791 / 8926 :: 32-BIT WIRE-HEADER DISSECTOR &amp; PMTUD / BPF ANALYZER</strong>
    <span id="mtuVerdict" style="font-weight:700;color:var(--ok)">[INNER MTU: 1442B | SAFE MSS: 1402B]</span>
  </div>
  <div class="ctrl-row">
    <div class="btns" id="encapBtns">
      <button type="button" data-e="geneve" class="active">GENEVE :6081 (+58B VPC TLV)</button>
      <button type="button" data-e="vxlan">VXLAN :4789 (+50B)</button>
      <button type="button" data-e="native">NATIVE L3 (0B OVERLAY)</button>
    </div>
    <div style="display:flex;align-items:center;gap:6px;">
      <span style="color:var(--muted)">APP TCP PAYLOAD: <strong id="vPay" style="color:var(--head)">1400 B</strong></span>
      <input id="sPay" type="range" min="200" max="1460" step="10" value="1400" style="width:130px;accent-color:var(--accent)">
    </div>
  </div>
  <div class="ruler-wrap">
    <div class="bit-hdr" id="bitTicks"></div>
    <div class="rfc-grid" id="rfcGrid"></div>
  </div>
  <div class="hex-pane">
    <div style="font-size:10px;color:var(--muted);margin-bottom:3px;" id="fieldMeta">SELECTED FIELD :: Click any 32-bit header cell above</div>
    <div id="hexStream"></div>
  </div>
  <div class="bpf-pane">
    <span>BPF FILTER: <code id="bpfOut">udp dst port 6081</code></span>
    <span id="pmtuStatus" style="font-weight:700">Wire Total: 1498 / 1500 B Underlay MTU (PASS)</span>
  </div>
</div>
<script>
(function() {
  var ticks = document.getElementById('bitTicks');
  for (var b = 0; b < 32; b++) {
    var s = document.createElement('span');
    s.textContent = (b < 10 ? '0' : '') + b;
    ticks.appendChild(s);
  }

  var STACKS = {
    geneve: {
      encapBytes: 58, // 14 OuterEth(L2) omitted from L3 MTU: 20 OuterIP + 8 UDP + 8 Geneve + 8 TLV + 14 InnerEth = 58B!
      hex: [
        '45','00','05','da','9a','12','40','00','40','11','2c','81','0a','00','01','0c','0a','00','09','22',
        'c4','19','17','c1','05','c6','00','00','02','00','65','58','00','1a','94','00','01','08','01','04','00','00','7f','11',
        '45','00','05','a0','31','f0','40','00','3f','06','aa','19','0a','18','01','05','0a','18','08','13',
        'bc','52','01','bb','71','09','a2','01','00','00','00','00','80','02','fa','f0','e1','44','00','00','02','04','05','7a'
      ],
      fields: [
        { span: 8, name: 'Outer IPv4 Ver/IHL/DSCP', rng: [0, 1], bpf: 'ip[0] == 0x45', note: 'Outer VPC host-to-host IPv4 header (20B), Protocol=17 (UDP).' },
        { span: 16, name: 'Outer Total Length + DF', rng: [2, 7], bpf: 'ip[6] & 0x40 != 0', note: 'Outer IPv4 length + Flags (0x4000 = DF set on underlay).' },
        { span: 8, name: 'Outer Proto=17 (UDP)', rng: [8, 11], bpf: 'ip proto 17', note: 'TTL=64, Protocol=0x11 (UDP).' },
        { span: 16, name: 'Outer Src IP (10.0.1.12)', rng: [12, 15], bpf: 'src host 10.0.1.12', note: 'Hypervisor / Nitro / Cilium source node IP.' },
        { span: 16, name: 'Outer Dst IP (10.0.9.34)', rng: [16, 19], bpf: 'dst host 10.0.9.34', note: 'Remote hypervisor underlay IP.' },
        { span: 16, name: 'UDP Src Port (50201)', rng: [20, 21], bpf: 'udp[0:2] == 50201', note: 'Hashed from inner 5-tuple so underlay switches ECMP-spray flows!' },
        { span: 16, name: 'UDP Dst Port = 6081 (Geneve)', rng: [22, 27], bpf: 'udp dst port 6081', note: 'IANA Geneve port 0x17c1 (6081).' },
        { span: 16, name: 'Geneve Ver/OptLen=2/Proto', rng: [28, 31], bpf: 'udp[8] == 0x02 and udp[10:2] == 0x6558', note: 'RFC 8926 Geneve: OptLen=2 (8B TLV), Proto=0x6558 (Transparent Eth).', encap: true },
        { span: 16, name: 'Geneve VNI (0x001a94) + SG TLV', rng: [32, 43], bpf: '(udp[12:4] >> 8) == 0x001a94', note: '24-bit Virtual Network ID + 8B Security-Group identity TLV.', encap: true },
        { span: 16, name: 'Inner IPv4 + DF=1 (0x40)', rng: [44, 51], bpf: 'udp[36] == 0x45 and (udp[42] & 0x40 != 0)', note: 'Inner Pod IPv4 header with DF=1; drops if InnerLen + 58B > 1500B!' },
        { span: 16, name: 'Inner Pod Src/Dst 10.24.x.x', rng: [52, 63], bpf: 'udp[48:4] == 0x0a180105', note: 'Pod-to-Pod overlay addresses invisible to underlay routers.' },
        { span: 16, name: 'Inner TCP :48210 -> :443 [SYN]', rng: [64, 79], bpf: 'udp[69] & 0x02 != 0', note: 'Inner TCP SYN header (Flags byte = 0x02).' },
        { span: 16, name: 'TCP Option MSS = 1402 (0x057a)', rng: [80, 83], bpf: 'udp[78:2] == 1402', note: 'Clamped MSS = 1500 - 58(Geneve) - 40(Inner IP/TCP) = 1402 B!' }
      ]
    },
    vxlan: {
      encapBytes: 50,
      hex: [
        '45','00','05','dc','11','20','40','00','40','11','91','02','0a','00','01','0c','0a','00','09','22',
        'd1','04','12','b5','05','be','00','00','08','00','00','00','00','27','10','00',
        '45','00','05','aa','88','01','40','00','40','06','3c','10','0a','18','01','05','0a','18','08','13',
        'bc','52','01','bb','71','09','a2','01','00','00','00','00','80','02','fa','f0','c2','11','00','00','02','04','05','82'
      ],
      fields: [
        { span: 16, name: 'Outer IPv4 Header (20B)', rng: [0, 19], bpf: 'ip proto 17 and host 10.0.9.34', note: 'Underlay IPv4 wrapper carrying VXLAN UDP datagram.' },
        { span: 16, name: 'Outer UDP Dst = 4789 (VXLAN)', rng: [20, 27], bpf: 'udp dst port 4789', note: 'RFC 7348 VXLAN UDP port 0x12b5 (4789); SrcPort ECMP-hashed.' },
        { span: 32, name: 'VXLAN Flags (0x08) + 24-bit VNI = 10000', rng: [28, 35], bpf: 'udp[8] == 0x08 and ((udp[12:4] >> 8) == 10000)', note: 'Fixed 8B VXLAN header (+14B Inner L2 MACs on wire = 50B total overhead).', encap: true },
        { span: 16, name: 'Inner Pod IPv4 [DF=1]', rng: [36, 55], bpf: 'udp[28] == 0x45', note: 'Inner packet max MTU = 1500 - 50 = 1450 B.' },
        { span: 16, name: 'Inner TCP SYN + Clamped MSS=1410', rng: [56, 75], bpf: 'udp[61] & 0x02 != 0', note: 'Safe MSS = 1450 - 40 = 1410 B (0x0582).' }
      ]
    },
    native: {
      encapBytes: 0,
      hex: [
        '45','00','05','dc','44','19','40','00','40','06','71','a0','0a','18','01','05','0a','18','08','13',
        'bc','52','01','bb','71','09','a2','01','00','00','00','00','80','02','fa','f0','99','1e','00','00','02','04','05','b4'
      ],
      fields: [
        { span: 4, name: 'Ver=4', rng: [0, 0], bpf: '(ip[0] >> 4) == 4', note: 'IPv4 Version=4, IHL=5 (20 bytes).' },
        { span: 12, name: 'DSCP / ECN', rng: [1, 1], bpf: '(ip[1] & 0x03) == 3', note: 'DiffServ + ECN bits (0x03 = Congestion Experienced CE).' },
        { span: 16, name: 'Total Length (0x05dc = 1500B)', rng: [2, 3], bpf: 'ip[2:2] == 1500', note: 'Full 1500B Ethernet L3 MTU available with zero tunnel tax.' },
        { span: 16, name: 'ID + Flags [DF=1]', rng: [4, 7], bpf: 'ip[6] & 0x40 != 0', note: 'Don\'t Fragment bit 0x40 active.' },
        { span: 16, name: 'TTL=64 / Proto=6 (TCP)', rng: [8, 11], bpf: 'ip[8] <= 64 and ip proto 6', note: 'Direct L3 routing (AWS ENI prefix delegation / Cilium native-routing).' },
        { span: 32, name: 'Src IP 10.24.1.5 -> Dst IP 10.24.8.19', rng: [12, 19], bpf: 'src 10.24.1.5 and dst 10.24.8.19', note: 'Zero outer IP/UDP encapsulation.' },
        { span: 16, name: 'TCP :48210 -> :443 [SYN]', rng: [20, 39], bpf: 'tcp dst port 443 and (tcp[13] & 0x02 != 0)', note: 'Standard 20B TCP header + MSS option.' },
        { span: 16, name: 'TCP MSS Option = 1460 (0x05b4)', rng: [40, 43], bpf: 'tcp[22:2] == 1460', note: 'Full 1460 B TCP payload per segment.' }
      ]
    }
  };

  var curMode = 'geneve', selField = 7;

  function render() {
    var st = STACKS[curMode];
    var pay = Number(document.getElementById('sPay').value);
    document.getElementById('vPay').textContent = pay + ' B';

    var innerMtu = 1500 - st.encapBytes;
    var safeMss = innerMtu - 40;
    var wireTotal = pay + 40 + st.encapBytes;

    var mv = document.getElementById('mtuVerdict');
    mv.textContent = '[INNER MTU: ' + innerMtu + 'B | SAFE MSS: ' + safeMss + 'B]';

    var ps = document.getElementById('pmtuStatus');
    if (wireTotal > 1500) {
      ps.textContent = 'WIRE TOTAL: ' + wireTotal + 'B > 1500B! DF=1 DROPPED -> PMTUD BLACKHOLE IF ICMP 3:4 BLOCKED!';
      ps.style.color = 'var(--err)';
    } else {
      ps.textContent = 'WIRE TOTAL: ' + wireTotal + ' / 1500 B Underlay MTU (CLEAN PASS)';
      ps.style.color = 'var(--ok)';
    }

    var grid = document.getElementById('rfcGrid');
    grid.innerHTML = '';
    if (selField >= st.fields.length) selField = 0;

    st.fields.forEach(function(f, idx) {
      var c = document.createElement('div');
      c.className = 'cell' + (idx === selField ? ' sel' : '') + (f.encap ? ' encap' : '');
      c.style.gridColumn = 'span ' + f.span;
      c.textContent = f.name;
      c.addEventListener('click', function() { selField = idx; render(); });
      grid.appendChild(c);
    });

    var af = st.fields[selField];
    document.getElementById('fieldMeta').textContent =
      'BYTES [' + af.rng[0] + '..' + af.rng[1] + '] :: ' + af.note;
    document.getElementById('bpfOut').textContent = "tcpdump -ni eth0 '" + af.bpf + "'";

    var hx = document.getElementById('hexStream');
    hx.innerHTML = '';
    st.hex.forEach(function(b, bi) {
      var sp = document.createElement('span');
      sp.className = 'by' + (bi >= af.rng[0] && bi <= af.rng[1] ? ' hi' : '');
      sp.textContent = b;
      hx.appendChild(sp);
    });
  }

  var eBtns = document.getElementById('encapBtns').querySelectorAll('button');
  eBtns.forEach(function(b) {
    b.addEventListener('click', function() {
      eBtns.forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active');
      curMode = b.getAttribute('data-e');
      selField = 0;
      render();
    });
  });
  document.getElementById('sPay').addEventListener('input', render);
  render();
})();
</script>
</body>
</html>
```
