# Programmable TUN Proxy Engines (sing-box, Mihomo, Surge) & Transport Protocols

## Why Programmable Proxy Engines Differ Fundamentally from L3 VPNs

Kernel-level Layer-3 VPN tunnels (`WireGuard`, `IPsec/IKEv2`, `OpenVPN` in `tun` mode) implement a single abstraction: **stateless or stateful IP-in-UDP/ESP packet encapsulation** governed by the operating system's **Forwarding Information Base (`FIB`)**. A kernel route table knows only CIDR prefixes (`0.0.0.0/0`, `10.0.0.0/8`). It is completely blind to TLS Server Name Indication (`SNI`), HTTP/3 hostnames, process binary paths (`process_path`), or dynamic Anycast CDNs where Cloudflare (`104.16.0.0/12`) and Fastly simultaneously co-host thousands of domestic and international services behind identical IPv4 addresses.

Modern **programmable proxy engines** (`sing-box` and `Mihomo` / Clash Meta in Go, `Xray-core`, and `Surge` / `Loon` / `Shadowrocket` built atop Apple's `NEPacketTunnelProvider`) solve this by operating not as dumb L3 pipes, but as **local L3-to-L7 protocol translators and policy-routing engines (策略分流引擎)**.

---

## 1. Internal Architecture of an L3-to-L7 Policy-Routing Engine

When an application initiates a network connection on a workstation or mobile device running `sing-box` or `Mihomo`, traffic traverses a six-stage userspace pipeline before a single byte touches a physical NIC:

<doc-steps>
<doc-step title="1. Inbound Capture: Explicit Proxy Ports vs. Virtual TUN / TPROXY">

Traffic enters through either **explicit L4/L7 sockets** (a unified `mixed` port auto-detecting `HTTP/1.1 CONNECT` vs `SOCKS5` `0x05` on `127.0.0.1:7890`, which apps can ignore if they bypass `HTTP_PROXY` env vars) or **transparent Layer-3 capture** via a virtual network interface (`utun` on macOS/iOS, `/dev/net/tun` on Linux, `VpnService` on Android, `WinTun` on Windows) or Linux gateway `nftables TPROXY` (`旁路由 / 透明代理`).

</doc-step>
<doc-step title="2. Userspace TCP/IP Netstack (用户态协议栈)">

Because `utun` delivers raw Layer-3 IPv4/IPv6 packets rather than POSIX sockets, the engine runs an embedded TCP/IP stack (`system`, `gvisor`, or `mixed`) that terminates local TCP 3-way handshakes and NAT-tracks UDP 4-tuples, elevating raw packets into Go `net.Conn` byte streams and `net.PacketConn` datagram sessions.

</doc-step>
<doc-step title="3. Non-Terminating L7 Protocol Sniffer (协议与域名嗅探)">

Without breaking end-to-end TLS cryptography (zero MITM CA root required), a stream sniffer peeks the initial `100–300 ms` of client payload bytes to parse cleartext `TLS ClientHello` `server_name` (`0x0000`), `HTTP Host` headers, or RFC 9001 `QUIC Initial` `CRYPTO` frames—attaching recovered domain metadata to flows that arrived carrying only a raw destination IP.

</doc-step>
<doc-step title="4. Split-DNS Router & Fake-IP Mapper (DNS 分流与虚拟地址池)">

Hijacked `UDP/53` and `TCP/53` queries (`action: "hijack-dns"`) are either answered instantaneously in `< 0.1 ms` from a synthetic **Fake-IP (`198.18.0.0/15`)** LRU pool or dispatched across encrypted split resolvers (`DoH`, `DoH3` over QUIC, `DoQ`) bound to specific outbound detours so domestic CDNs receive local EDNS Client Subnet (`ECS`) locality while remote queries never traverse local ISP resolvers.

</doc-step>
<doc-step title="5. Deterministic Rule Engine DAG (多维分流规则引擎)">

Every connection metadata struct (`domain`, `dst_ip`, `dst_port`, `network`, `process_path`, `uid`, `inbound_tag`) is evaluated top-down against precompiled memory-mapped data structures: succinct radix tries (`.srs` binary rule-sets in `sing-box`, `.mrs` in `Mihomo`) matching `100,000+` `GeoSite` domains in sub-microsecond $O(k)$ time, MaxMind `MMDB` / `sing-geoip` prefix trees for IP/BGP `ASN`, and OS kernel socket-to-PID lookups (`procfs` inode scan on Linux, `proc_pidinfo` on macOS).

</doc-step>
<doc-step title="6. Outbound Pool, EWMA Probers & Loop-Safe Dialers">

Matched flows bind to an outbound adapter: `direct` (protected against routing loops via `SO_MARK` / `IP_BOUND_IF`), `block`/`reject` (synthesizing TCP `RST` or ICMP unreachable for ad/telemetry blackholing), manual `Selector` groups, or **`URLTest` latency groups** that periodically issue lightweight `HTTP 204` probes (`https://www.gstatic.com/generate_204`) over multiplexed tunnels to track Exponentially Weighted Moving Average (`EWMA`) RTT and fail over dead egress nodes automatically.

</doc-step>
</doc-steps>

| Architectural Dimension | L3 Kernel VPN (`WireGuard` / `IPsec`) | Programmable TUN Engine (`sing-box` / `Mihomo` / `Surge`) |
| :--- | :--- | :--- |
| **Forwarding Granularity** | L3 CIDR prefixes (`AllowedIPs` / XFRM policies) only. | L3 CIDR + L4 Port + **L7 Domain (`SNI`) + OS `process_path` / `ASN`**. |
| **Transport Semantics** | True end-to-end L3 packet tunnel (preserves raw TCP/ICMP/UDP headers). | **Local L4 termination**: terminates local TCP, relays payload stream over remote proxy. |
| **DNS & Anycast Split-Routing** | Coarse; shared Anycast IPs (`104.16.0.0/12`) must route all-in or all-out. | **Per-hostname precision**: two domains on the exact same Cloudflare IP route differently. |
| **Path MTU & Congestion Control** | Inner TCP runs end-to-end across `1,420 B` WireGuard MTU; vulnerable to WAN loss. | **Split-TCP effect**: local app talks to `utun` (`0.1 ms` RTT); egress uses BBR / QUIC Brutal. |

---

## 2. Inside TUN-to-Stream Translation: System vs. gVisor vs. Mixed Stack

The central systems-engineering challenge inside every TUN-mode proxy client is a **Layer-3 to Layer-4 impedance mismatch**:

1. **What the OS Kernel Emits into `utun`**: Raw Layer-3 IP packets—for example, a `64-byte` IPv4 packet (`0x45 ...`) containing a TCP `SYN` segment (`seq = 309182741`, `Flags = 0x02`, `MSS = 1460`, `Window Scale = 7`) addressed to `198.18.0.42:443`.
2. **What Outbound Proxy Protocols Expect**: Protocols like `SOCKS5`, `HTTP CONNECT`, `Trojan`, `VLESS`, and `Hysteria 2` do **not** transport raw IP/TCP headers or TCP sequence numbers. They expect an already-established reliable byte stream (`io.ReadWriteCloser`) prefixed by a symbolic address header (`ATYP = 0x03`, `"api.github.com:443"`).

Therefore, the proxy client itself must impersonate the remote server at Layer 4: forging a `SYN+ACK` packet back into `utun` from source `198.18.0.42:443`, completing the 3-way handshake, tracking receive windows (`rwnd`), reassembling out-of-order segments, and piping the reassembled byte stream into the outbound cipher tunnel. `sing-box` and `Mihomo` implement three distinct architectures for this translation (`tun.stack`):

<doc-cards cols="3">
<doc-card title="gVisor Stack (Userspace Go TCP/IP)" icon="cpu" badge="stack: gvisor">

Embeds Google's container userspace network stack (`gvisor.dev/gvisor/pkg/tcpip`). Every inbound TUN packet parses L3/L4 state machines, congestion windows (`CUBIC`/`RENO`), and reassembly queues purely in Go heap memory. Offers total OS independence and clean sandboxing, but incurs garbage-collection pressure and per-packet Ring 0 <-> Ring 3 memory copies—consuming `25–45 MiB` of baseline RSS (dangerous inside iOS `NEPacketTunnelProvider`'s strict **`50 MiB` Jetsam memory ceiling**).

</doc-card>
<doc-card title="System Stack (Kernel Loopback NAT)" icon="bolt" badge="stack: system">

Eliminates userspace TCP state machines entirely via **stateless/stateful L3 NAT redirection**. Suppose `utun` is configured with `172.19.0.1/30` and the engine opens a standard OS kernel `net.ListenTCP` socket on `172.19.0.1:10000`. When an app sends `SYN` (`172.19.0.1:54321 -> 198.18.0.42:443`) into `utun`, `sing-box` records the original 4-tuple in a fast NAT table, rewrites the packet header to `172.19.0.2:54321 -> 172.19.0.1:10000`, updates IP/TCP checksums incrementally via **RFC 1624**, and writes the packet *right back* into `utun`! The battle-tested C kernel (`XNU` / `Linux`) handles TCP fast-path, window scaling, and SIMD copies at near-zero RAM.

</doc-card>
<doc-card title="Mixed Stack (Industry Gold Standard)" icon="rocket" badge="stack: mixed">

Combines **`system` kernel loopback NAT for all TCP flows** (delivering multi-Gbps line rate at minimal CPU and easily fitting inside iOS `50 MiB` extension limits) with **`gvisor` / userspace `PacketConn` NAT for UDP datagrams**. Kernel TCP handles bulk throughput (`HTTPS`, `SSH`, `Git`), while userspace UDP handles **Endpoint-Independent Mapping (Full-Cone NAT, RFC 4787)** required by `QUIC` (`HTTP/3`), `WebRTC` ICE/STUN media streams, and low-latency UDP multiplayer games.

</doc-card>
</doc-cards>

> [!IMPORTANT] Preventing Infinite Routing Loops (`auto_route`, `SO_MARK` & `IP_BOUND_IF`)
> When `auto_route: true` installs default-route hijack rules (`0.0.0.0/1` + `128.0.0.0/1`, or policy routing table rules) pointing into `utun0`, the proxy engine's *own* outbound sockets toward the remote proxy server (`203.0.113.88:443`) would loop straight back into `utun0` and deadlock! Production engines break this cycle per OS:
> - **Linux**: Sets `setsockopt(fd, SOL_SOCKET, SO_MARK, 0x1ff)` (or runs inside a dedicated cgroup / `ip rule` priority bypassing table `2022`).
> - **macOS / iOS**: Binds physical egress sockets directly to the hardware interface index (`en0` / `pdp_ip0`) via `IP_BOUND_IF` / `IPV6_BOUND_IF` (`auto_detect_interface: true`).
> - **Android**: Invokes `VpnService.protect(socketFd)` over Binder IPC so `netd` exempts the descriptor from the VPN `fwmark` routing table.

---

## 3. The DNS & Split-Routing Dilemma: Fake-IP vs. Real-IP + TLS Sniffing

POSIX socket APIs enforce a strict temporal split that creates a classic **chicken-and-egg routing dilemma** (`DNS 分流死锁`):

1. An application calls `getaddrinfo("api.github.com")` **first**.
2. Only *after* receiving an IPv4/IPv6 address does the application invoke `connect(fd, 140.82.114.4:443)`—at which point **the hostname string is discarded by the OS socket API**.

If the proxy engine resolves `"api.github.com"` via a remote proxy tunnel *during* `getaddrinfo()`, every connection suffers an extra **`80–200 ms` WAN DNS RTT** before TCP `SYN` even starts, and domestic domains inadvertently resolved remotely return overseas CDN nodes (`200 ms` away instead of `8 ms`). Conversely, resolving via local ISP UDP/53 leaks every visited domain in cleartext and exposes international domains to **UDP DNS spoofing / bogon injection (`DNS 抢答污染`)**, where middleboxes race forged IPs back in `< 5 ms`—causing subsequent GeoIP rules to misclassify poisoned IPs.

### Architecture A: Fake-IP (`RFC 2544` `198.18.0.0/15` & `fc00::/18`)

**Fake-IP** short-circuits client-side DNS resolution completely using **`198.18.0.0/15`** (`198.18.0.0` – `198.19.255.255`, `131,072` IPv4 addresses reserved by IETF **RFC 2544** strictly for isolated device benchmarking and guaranteed never to appear on public BGP tables):

1. **Zero-RTT Synthetic Answer (`~0.08 ms`)**: `getaddrinfo("api.github.com")` hits the TUN DNS hijacker. Instead of querying upstream networks, the engine allocates `198.18.0.42` from a **bidirectional O(1) LRU hash-list** (`IP <-> Domain`, persisted in `cache.db` bbolt storage with `TTL = 1s–5s` to prevent OS DNS caches from outliving LRU eviction) and replies immediately.
2. **Lossless Domain Recovery on `connect()`**: Milliseconds later, `connect(198.18.0.42:443)` enters `utun`. The engine looks up `198.18.0.42` in the reverse LRU map, recovers `"api.github.com"` with 100% fidelity, matches `geosite:github` -> `proxy`, and packs the literal string `"api.github.com"` inside the `VLESS` / `Hysteria2` stream header. Remote DNS resolution happens **on the remote proxy server (`0.5 ms` from Cloudflare/GitHub PoPs)**—achieving **zero local DNS RTT and zero ISP DNS leaks**.

However, returning synthetic IPs breaks applications that assume DNS answers represent globally routable network topology. Every Staff engineer running Fake-IP on a developer workstation hits four failure modes:

| Developer Failure Symptom | Root Mechanism Under `198.18.0.0/15` Fake-IP | Production Mitigation (`fake-ip-filter` & Routing) |
| :--- | :--- | :--- |
| **SSH `known_hosts` / Bastion Warnings** | Weeks later, LRU eviction reassigns `198.18.0.42` to a different host; legacy SSH `CheckHostIP` flags key mismatch. | Enable `cache_file.store_fakeip: true` across restarts; keep OpenSSH default `CheckHostIP no`. |
| **`ping dead-domain.xyz` Replies in `0.2 ms`!** | Fake-IP allocates `198.18.x.y` even for non-existent domains (`NXDOMAIN` unknown locally), and `utun` answers ICMP Echo locally. | Never trust `ping <domain>` under Fake-IP; test reachability via `curl -v` or `dig @223.5.5.5`. |
| **WebRTC / STUN / Game P2P ICE Fails** | STUN/TURN clients resolve server IPs or embed `198.18.x.y` candidates inside L7 signaling JSON where remote peers cannot route. | Add `+.stun.*.*`, `stun.*.*`, `+.turn.*`, `+.msftconnecttest.com` to `fake-ip-filter` (real DNS). |
| **OrbStack / Corporate `*.internal` Hijacked** | `psql db.corp.internal` or `redis.orb.local` gets mapped to `198.18.0.99` and tunneled to Tokyo proxy -> `NXDOMAIN`! (`OrbStack` also uses `198.19.248.0/21` inside `198.18.0.0/15`!). | Bypass `.internal`, `.local`, `.lan`, `.orb.local` to system DHCP DNS; add `198.19.248.0/21` + RFC1918 to `route_exclude_address`. |

### Architecture B: Real-IP Split-DNS (`DoH3`/`DoQ`) + TLS/QUIC Sniffing

Workstations prioritizing transparent debugging (`ping`, `dig`, `nmap`, corporate split-horizon VPN coexistence) often prefer **Real-IP Split-DNS**: known domestic domains (`rule_set: geosite-cn`) resolve via `https://223.5.5.5/dns-query` (`DoH3`), while unknown/international domains resolve via an encrypted remote `DoH3` stream (`https://1.1.1.1/dns-query`) routed *inside* the proxy tunnel.

Even under Real-IP, **Protocol Sniffing (`action: "sniff"`) is non-optional**. Browsers with Built-in Secure DNS, Android apps, and messaging clients frequently hardcode queries to `8.8.8.8:443` or connect to cached IPs directly, bypassing the local DNS router. When raw packets hit `utun` with only an IP:

- **TCP `TLS ClientHello` Sniffing**: Reads the initial TCP segment (`ContentType = 0x16` Handshake, `HandshakeType = 0x01` ClientHello) and walks the extension vector for **`ExtensionType = 0x0000` (`server_name`)**. Crucially, setting `override_destination: false` feeds the extracted domain into the Rule Engine *without* overwriting the target IP for `direct` connections (preserving custom `/etc/hosts` or local staging IP overrides!).
- **UDP `QUIC Initial` Decryption (`RFC 9001` / `RFC 9369`)**: Unlike TCP TLS, QUIC encrypts its `Initial` packet payload (`CRYPTO` frame `0x06` holding TLS 1.3 `ClientHello`). However, because no prior keys exist on packet 1, **RFC 9001 Section 5.2** derives the `AES-128-GCM` Initial keys deterministically via `HKDF-Extract(initial_salt, client_dst_connection_id)` using the public constant salt `0x38762cf7f55934b34d179ae6a4c80cadccbb7f0a` (QUIC v1) and the cleartext `DCID` from the UDP header—allowing `sing-box` and `Mihomo` to unprotect headers, reassemble fragmented `CRYPTO` frames, and extract SNI from HTTP/3 flows in microseconds.

---

## 4. Protocol Engineering of Censorship-Resistant Transports

To understand why transport protocols evolved from early stream ciphers (`Shadowsocks`, `VMess`) to **`VLESS + XTLS-Vision`**, **`REALITY`**, and **`Hysteria 2`**, we can examine the four observable signal classes that stateful network middleboxes (**Deep Packet Inspection, DPI**) evaluate on transit links:

1. **Cleartext Handshake Metadata**: Unencrypted DNS `QNAME` fields, TLS 1.3 `ClientHello` `server_name` (`0x0000`) when **ECH (Encrypted Client Hello)** is absent, and cleartext X.509 server certificates in legacy TLS 1.2.
2. **Shannon Byte Entropy & Prefix Fingerprints**: Purely random unframed AEAD ciphertext (where every byte from byte `0` onward is distributed uniformly over $\{0,\dots,255\}$ with $P(x_i) = 1/256$) has theoretical **Shannon entropy** $H(X) = 8.0\text{ bits/byte}$ ($\approx 7.87\text{ bits/byte}$ empirical sample entropy on a single `1,400 B` packet due to finite-sample bias, approaching $7.998+$ across multi-hundred-KiB streams):

   $$H(X) = -\sum_{i=0}^{255} P(x_i) \log_2 P(x_i) = 8.0\text{ bits/byte (uniform asymptotic limit)}$$

   By contrast, standard TLS 1.3 begins with predictable framing (`16 03 01` / `16 03 03`), structured extension headers, and printable ASCII `SNI` (`0x20–0x7e`), yielding $H(X) \approx 4.7\text{–}5.8\text{ bits/byte}$ across the initial handshake prefix. Middleboxes combine byte-entropy thresholds, printable-ASCII ratios, and `popcount` bit-distribution checks (documented in USENIX Security 2023 analyses of fully encrypted proxy filters) to flag "looks-like-nothing" high-entropy TCP flows on non-standard ports.
3. **Nested Handshake (`TLS-in-TLS`) Side-Channel Signatures**: Tunneling an HTTPS browser session inside an outer TLS/WebSocket proxy creates *two* back-to-back TLS handshakes. Even when encrypted, packet sizes and RTT timing bursts expose the inner `ClientHello` (`~550–1,600 B`) -> `1 RTT` pause -> inner `ServerHello + Certificate` (`~4,200 B` across 3–4 MSS segments) signature immediately after the outer TLS handshake completes (analyzed at USENIX Security 2024).
4. **Active Probing (`主动探测`)**: Automated probers connect to suspected server `IP:Port` pairs within milliseconds of observing an unknown flow—replaying captured client payloads (testing for stateless replay acceptance or asymmetric TCP close timing) and issuing standard TLS/HTTP requests to check whether the endpoint behaves identically to a genuine web server.

### Objective Architectural Comparison of Mainstream Transports

- **Shadowsocks-2022 (`SIP022`)**: A complete cryptographic redesign fixing classic `SS-AEAD` flaws. Replaces slow `HKDF-SHA1` salt derivation with **`BLAKE3` key derivation** (`2022-blake3-aes-128-gcm` / `chacha20-poly1305`), introduces **fixed-length encrypted request headers** (eliminating variable-length AEAD chunk-boundary probing oracles), binds server-to-client responses to the request salt, and enforces a **`+-30 s` Unix timestamp + sliding replay Bloom filter**. Ideal as a fast, low-overhead inner cipher or private VPC mesh link, though unframed high-entropy ciphertext remains distinguishable without an outer transport.
- **Trojan & VLESS + `XTLS-Vision`**: Embed authentication (`SHA-224` credential in Trojan; `16 B` UUID in zero-redundant-cipher `VLESS`) inside the first application record of a genuine **TLS 1.3** session. Any unauthenticated probe or replay is seamlessly forwarded (`fallback`) at the raw stream level to a local `Caddy` or `Nginx` web server. **`XTLS-Vision`** solves both CPU double-encryption and **`TLS-in-TLS` traffic analysis**: `VLESS` inspects inner TLS record headers (`0x16`), applies randomized length padding across the inner handshake packets to flatten burst-size fingerprints, and—once both outer and inner sessions reach TLS 1.3 `ApplicationData` (`0x17`)—switches to **direct record splicing** (`splice()` on Linux), sending the client's end-to-end TLS 1.3 ciphertext directly over the socket without encrypting twice!
- **VLESS + `REALITY`**: Traditional TLS tunnels require registering a domain and issuing ACME certificates, which permanently publishes every subdomain to public **Certificate Transparency (`CT`) logs (`RFC 6962`)** monitored in real time. **`REALITY`** eliminates domain ownership and CT exposure: an authorized client computes an ephemeral **`X25519` ECDH shared secret** against the server's pre-distributed static public key and embeds an `HMAC`/`AEAD` authentication tag (`timestamp` + `shortId`) inside the TLS 1.3 `ClientHello` `SessionID` / `Random` fields using the `SNI` of a colocated TLS 1.3 site. To any unauthorized observer or active prober, the server acts as a transparent TCP relay to that genuine target origin—returning its real CA-signed certificate chain, `ALPN`, `OCSP` staple, and live HTTP/2 pages byte-for-byte.
- **QUIC High-Loss Transports (`Hysteria 2` & `TUIC v5`)**: Over congested international links experiencing **`3%–10%` random packet loss**, any TCP-based tunnel (`Trojan`, `VLESS-TCP`) suffers **TCP Head-of-Line (HoL) blocking** across multiplexed streams and collapses under the Mathis throughput bound ($R \propto 1/\sqrt{p}$).
  - **`Hysteria 2`**: Frames traffic inside standard **HTTP/3 (`RFC 9114`)** (`MASQUE`-like authentication request; unauthenticated HTTP/3 probes receive genuine reverse-proxied web content). Under severe ISP UDP QoS policing, its optional **Brutal Congestion Control** paces packets to a configured receive bandwidth target $B_{\text{target}}$ compensated by measured ACK loss rate $p$: $R_{\text{tx}} = B_{\text{target}} / (1 - p)$ (must be set $\le$ physical bottleneck capacity to avoid self-queueing).
  - **`TUIC v5`**: Lightweight native **QUIC (`RFC 9000`)** multiplexer mapping each proxy TCP socket to an independent QUIC bidirectional stream (zero cross-connection HoL stalls) and relaying UDP packets (`DNS`, `QUIC`, games) via **RFC 9221 Unreliable QUIC Datagrams** with `0-RTT` session resumption.

| Transport Architecture | Wire Layer & Framing | `TLS-in-TLS` Mitigation | Active-Probe & CT-Log Posture | 5% WAN Packet-Loss Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **Shadowsocks-2022 (`SIP022`)** | TCP / UDP raw `BLAKE3` AEAD | N/A (single AEAD layer, high $H(X)$) | `+-30 s` replay window; no L7 cover server | Degrades with outer TCP loss cliff |
| **Trojan (TLS 1.3)** | TLS 1.3 over TCP (`:443`) | Vulnerable unless padded/multiplexed | `fallback` to real Nginx/Caddy; **in CT logs** | Single-TCP HoL blocking across mux |
| **VLESS + `XTLS-Vision`** | TLS 1.3 over TCP (`:443`) | **Solved**: handshake padding + `0x17` splice | `fallback` to real web origin; **in CT logs** | Zero double-crypto CPU; TCP loss bound |
| **VLESS + `REALITY`** | Borrowed TLS 1.3 (`X25519` Auth) | Paired with `XTLS-Vision` splice | **Zero CT logs**; byte-identical origin forward | Subject to TCP BBR pacing on `:443` |
| **Hysteria 2 / TUIC v5** | **QUIC / HTTP/3** (`UDP :443`) | Independent QUIC streams / datagrams | Real HTTP/3 masquerade (`Hysteria 2`) | **Sustains line rate**; watch ISP UDP throttling |

<doc-tabs>
<doc-tab title="sing-box 1.12+ Leak-Safe TUN & Split-DNS (JSON)">

Modern `sing-box 1.12+` combines explicit route **rule actions** (`"action": "sniff"`, `"action": "hijack-dns"`), typed DNS servers (`"type": "h3"`), `default_domain_resolver`, and memory-mapped `.srs` binary rule-sets:

```json
{
  "dns": {
    "servers": [
      { "tag": "remote-doh3", "type": "h3", "server": "1.1.1.1", "detour": "proxy-pool" },
      { "tag": "local-doh3", "type": "h3", "server": "223.5.5.5" }
    ],
    "rules": [
      { "rule_set": ["geosite-cn"], "server": "local-doh3" }
    ],
    "final": "remote-doh3",
    "independent_cache": true
  },
  "inbounds": [
    {
      "type": "tun",
      "tag": "tun-in",
      "address": ["172.19.0.1/30", "fdfe:dcba:9876::1/126"],
      "mtu": 1500,
      "auto_route": true,
      "strict_route": true,
      "stack": "mixed",
      "route_exclude_address": [
        "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16",
        "100.64.0.0/10", "198.19.248.0/21"
      ]
    }
  ],
  "outbounds": [
    {
      "type": "vless",
      "tag": "proxy-pool",
      "server": "edge.example.com",
      "server_port": 443,
      "uuid": "00000000-0000-4000-8000-000000000001",
      "flow": "xtls-rprx-vision",
      "tls": { "enabled": true, "server_name": "edge.example.com" }
    },
    { "type": "direct", "tag": "direct" }
  ],
  "route": {
    "auto_detect_interface": true,
    "default_domain_resolver": "local-doh3",
    "rules": [
      { "action": "sniff", "timeout": "300ms" },
      { "protocol": "dns", "action": "hijack-dns" },
      { "ip_is_private": true, "outbound": "direct" },
      { "domain_suffix": [".internal", ".local", ".lan", ".orb.local"], "outbound": "direct" },
      { "rule_set": ["geosite-cn", "geoip-cn"], "outbound": "direct" }
    ],
    "rule_set": [
      { "tag": "geosite-cn", "type": "local", "format": "binary", "path": "./ruleset/geosite-cn.srs" },
      { "tag": "geoip-cn", "type": "local", "format": "binary", "path": "./ruleset/geoip-cn.srs" }
    ],
    "final": "proxy-pool"
  }
}
```

</doc-tab>
<doc-tab title="Go Bounds-Safe TLS ClientHello SNI Sniffer">

When an application connects directly to an IP (bypassing local DNS), the stream sniffer inspects the initial TCP payload without terminating TLS. Notice how `end` clamps to `len(payload)` rather than failing when a hybrid PQ `X25519MLKEM768` `ClientHello` (`~1,600 B`) spans two `1,448 B` TCP segments—extracting `server_name` (`0x0000`) from segment 1 immediately:

```go
package sniffer

import "encoding/binary"

// ExtractTLSClientHelloSNI parses RFC 8446 / RFC 6066 server_name (0x0000)
// from an initial TCP payload slice with zero heap allocations on miss.
func ExtractTLSClientHelloSNI(payload []byte) (string, bool) {
	// 5B TLS Record Header: ContentType(0x16 == Handshake) + LegacyVersion(2B) + Length(2B)
	if len(payload) < 9 || payload[0] != 0x16 || payload[1] != 0x03 {
		return "", false
	}
	recLen := int(binary.BigEndian.Uint16(payload[3:5]))
	end := min(len(payload), 5+recLen)

	// 4B Handshake Header: HandshakeType(0x01 == ClientHello) + uint24 Length
	if end < 9 || payload[5] != 0x01 {
		return "", false
	}
	hsLen := int(payload[6])<<16 | int(payload[7])<<8 | int(payload[8])
	end = min(end, 9+hsLen)

	// Skip ClientVersion(2B) + Random(32B) = 34B
	pos := 9 + 34
	if pos+1 > end {
		return "", false
	}
	// Skip LegacySessionID (1B len), CipherSuites (2B len), CompressionMethods (1B len)
	pos += 1 + int(payload[pos])
	if pos+2 > end {
		return "", false
	}
	pos += 2 + int(binary.BigEndian.Uint16(payload[pos:pos+2]))
	if pos+1 > end {
		return "", false
	}
	pos += 1 + int(payload[pos])
	if pos+2 > end {
		return "", false
	}

	extEnd := min(end, pos+2+int(binary.BigEndian.Uint16(payload[pos:pos+2])))
	pos += 2
	for pos+4 <= extEnd {
		extType := binary.BigEndian.Uint16(payload[pos : pos+2])
		extLen := int(binary.BigEndian.Uint16(payload[pos+2 : pos+4]))
		pos += 4
		if pos+extLen > extEnd {
			return "", false
		}
		if extType == 0x0000 && extLen >= 5 { // Extension: server_name
			s := payload[pos+2 : pos+extLen] // Skip 2B ServerNameListLength
			for len(s) >= 3 {
				nameType, nameLen := s[0], int(binary.BigEndian.Uint16(s[1:3]))
				if 3+nameLen > len(s) {
					return "", false
				}
				if nameType == 0x00 && nameLen > 0 { // host_name (RFC 6066 >= 1 byte)
					return string(s[3 : 3+nameLen]), true
				}
				s = s[3+nameLen:]
			}
		}
		pos += extLen
	}
	return "", false
}
```

</doc-tab>
</doc-tabs>

---

## 5. Interactive TUN Netstack, Fake-IP LRU & Rule-Engine Packet Tracer

Select a real-world developer traffic scenario below and toggle **DNS Mode** (`Fake-IP 198.18.0.0/15` vs `Real-IP + Split DoH3`) and **`fake-ip-filter` (`.internal` Bypass)** to trace every packet hop across `getaddrinfo()` -> `Fake-IP LRU Pool` -> `utun Mixed Stack` -> `TLS/QUIC Sniffer` -> `Rule DAG` -> `Outbound`:

```html preview title="TUN Netstack, Fake-IP LRU & Rule-Engine Packet Tracer"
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
    margin: 0; padding: 0; background: var(--bg); color: var(--fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px; line-height: 1.42;
  }
  .frame { border: 1px solid var(--border); border-radius: 2px; background: var(--bg); overflow: hidden; }
  .titlebar, .bar, .foot {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 8px; padding: 7px 10px; background: var(--surface);
  }
  .titlebar { border-bottom: 1px solid var(--border); font-size: 11px; letter-spacing: 0.03em; }
  .titlebar strong { color: var(--head); }
  .bar { border-bottom: 1px solid var(--border); gap: 6px; }
  .ruler {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    border-bottom: 1px solid var(--border); font-size: 10.5px; color: var(--muted);
  }
  .ruler div { padding: 5px 9px; border-right: 1px solid var(--border); overflow-wrap: anywhere; }
  .ruler div:last-child { border-right: none; }
  .ruler b { color: var(--accent); }
  .btns { display: flex; flex-wrap: wrap; gap: 4px; }
  button {
    font-family: inherit; font-size: 10.5px; padding: 4px 8px;
    border: 1px solid var(--border); background: var(--bg); color: var(--fg); cursor: pointer;
  }
  button.active { border-color: var(--accent); color: var(--accent); font-weight: 700; background: var(--surface); }
  .stages {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(225px, 1fr));
    gap: 8px; padding: 10px; border-bottom: 1px solid var(--border);
  }
  .stage { border: 1px solid var(--border); padding: 7px 9px; background: var(--bg); border-left-width: 3px; }
  .stage.s-ok { border-left-color: var(--ok); }
  .stage.s-accent { border-left-color: var(--accent); }
  .stage.s-warn { border-left-color: var(--warn); }
  .stage.s-err { border-left-color: var(--err); }
  .st-head { display: flex; justify-content: space-between; font-size: 10px; color: var(--muted); margin-bottom: 3px; }
  .st-title { font-weight: 700; color: var(--head); margin-bottom: 3px; }
  .st-body { font-size: 10.5px; color: var(--fg); overflow-wrap: anywhere; }
  .lru-box { padding: 8px 10px; }
  .lru-head { display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; color: var(--muted); margin-bottom: 5px; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; table-layout: fixed; }
  th, td { border: 1px solid var(--border); padding: 4px 6px; text-align: left; overflow-wrap: anywhere; }
  th { background: var(--surface); color: var(--head); font-weight: 700; }
  .foot { border-top: 1px solid var(--border); font-size: 10.5px; }
  .ok { color: var(--ok); font-weight: 700; }
  .warn { color: var(--warn); font-weight: 700; }
  .err { color: var(--err); font-weight: 700; }
</style>
</head>
<body>
<div class="frame">
  <div class="titlebar">
    <strong>TEK/TUN-TRACE :: MIXED NETSTACK, FAKE-IP (198.18.0.0/15) &amp; SNI RULE DISSECTOR</strong>
    <span id="verdictBadge" class="ok">[ZERO-LEAK :: OPTIMAL]</span>
  </div>
  <div class="bar">
    <div class="btns" id="scenBtns">
      <button type="button" data-id="0" class="active">1. curl api.anthropic.com</button>
      <button type="button" data-id="1">2. psql db.corp.internal</button>
      <button type="button" data-id="2">3. Hardcoded 8.8.8.8 -&gt; github.com</button>
      <button type="button" data-id="3">4. Domestic CDN v.cdn-cn.cn</button>
      <button type="button" data-id="4">5. UDP QUIC Call (:443)</button>
    </div>
  </div>
  <div class="bar">
    <div class="btns">
      <button type="button" id="btnDns" class="active">DNS: Fake-IP (198.18.0.0/15)</button>
      <button type="button" id="btnFilter" class="active">fake-ip-filter (.internal): ON</button>
      <button type="button" id="btnFlush">FLUSH LRU POOL</button>
    </div>
    <span style="color:var(--muted);font-size:10px;">tun.stack = "mixed" (Kernel TCP + gVisor Full-Cone UDP)</span>
  </div>
  <div class="ruler">
    <div>00..07 DNS RTT: <b id="rDns">--</b></div>
    <div>08..15 TUN STACK: <b id="rStack">--</b></div>
    <div>16..23 RULE MATCH: <b id="rRule">--</b></div>
    <div>24..31 OUTBOUND: <b id="rOut">--</b></div>
  </div>
  <div class="stages" id="stageGrid"></div>
  <div class="lru-box">
    <div class="lru-head">
      <span>BIDIRECTIONAL FAKE-IP LRU POOL (RFC 2544 :: 198.18.0.0/15 &lt;-&gt; DOMAIN)</span>
      <span id="lruMeta">entries=0 / cap=65536 | TTL=1s</span>
    </div>
    <table>
      <thead><tr><th style="width:24%">VIRTUAL IP</th><th style="width:36%">DOMAIN KEY</th><th style="width:22%">STATUS</th><th style="width:18%">HITS</th></tr></thead>
      <tbody id="lruBody"></tbody>
    </table>
  </div>
  <div class="foot">
    <span id="wireFoot">WIRE_DIAG :: select a scenario or toggle DNS mode to inspect packet transformations.</span>
  </div>
</div>
<script>
(function() {
  var state = { scen: 0, fakeIp: true, filterOn: true, nextOctet: 41, lru: [] };
  var scenarios = [
    { host: 'api.anthropic.com', realIp: '160.79.104.10', port: 443, proto: 'TCP', cn: false, internal: false, hardcodedDns: false, sni: 'TLS 0x16 Ext 0x0000 = api.anthropic.com', rule: 'geosite:geolocation-!cn' },
    { host: 'db.corp.internal', realIp: '10.24.8.15', port: 5432, proto: 'TCP', cn: false, internal: true, hardcodedDns: false, sni: 'PostgreSQL SSLRequest (no TLS SNI!)', rule: 'domain_suffix: .internal' },
    { host: 'github.com', realIp: '140.82.114.4', port: 443, proto: 'TCP', cn: false, hardcodedDns: true, internal: false, sni: 'TLS 0x16 Ext 0x0000 = github.com', rule: 'geosite:github (via Sniffer)' },
    { host: 'v.cdn-cn.cn', realIp: '119.96.18.88', port: 443, proto: 'TCP', cn: true, internal: false, hardcodedDns: false, sni: 'TLS 0x16 Ext 0x0000 = v.cdn-cn.cn', rule: 'rule_set: geosite-cn' },
    { host: 'rtc.cloudflare.com', realIp: '104.16.132.229', port: 443, proto: 'UDP', cn: false, internal: false, hardcodedDns: false, sni: 'QUIC v1 RFC9001 HKDF -> rtc.cloudflare.com', rule: 'geosite:cloudflare (UDP)' }
  ];

  function allocFakeIp(host, recordHit) {
    for (var i = 0; i < state.lru.length; i++) {
      if (state.lru[i].host === host) {
        if (recordHit !== false) {
          state.lru[i].hits++;
          var item = state.lru.splice(i, 1)[0];
          state.lru.unshift(item);
          return item.ip;
        }
        return state.lru[i].ip;
      }
    }
    var ip = '198.18.0.' + (state.nextOctet++);
    state.lru.unshift({ ip: ip, host: host, hits: 1 });
    if (state.lru.length > 5) state.lru.pop();
    return ip;
  }

  function render(recordHit) {
    var s = scenarios[state.scen];
    var brokenInternal = s.internal && state.fakeIp && !state.filterOn;
    var useFake = state.fakeIp && !s.hardcodedDns && !(s.internal && state.filterOn);
    var dstIp = useFake ? allocFakeIp(s.host, recordHit) : s.realIp;
    var dnsRtt = s.hardcodedDns ? '28.0 ms (App -> 8.8.8.8)' : (useFake ? '0.08 ms (0-RTT Synthetic)' : (s.internal ? '0.6 ms (Corp DHCP DNS)' : (s.cn ? '9.4 ms (223.5.5.5 DoH3)' : '46.0 ms (Tunnel -> 1.1.1.1 DoH3)')));
    var stackPath = s.proto === 'TCP' ? 'System Kernel Loopback NAT' : 'gVisor PacketConn (Full-Cone)';
    var outTag = brokenInternal ? 'proxy-pool -> NXDOMAIN FAIL!' : ((s.cn || s.internal) ? 'direct (IP_BOUND_IF en0)' : (s.proto === 'UDP' ? 'proxy-pool (Hysteria2/TUIC UDP)' : 'proxy-pool (VLESS-Vision)'));
    var ruleHit = brokenInternal ? 'final: proxy-pool (MISROUTED!)' : (s.internal ? 'ip_is_private / .internal' : s.rule);

    document.getElementById('rDns').textContent = dnsRtt;
    document.getElementById('rStack').textContent = stackPath;
    document.getElementById('rRule').textContent = ruleHit;
    document.getElementById('rOut').textContent = outTag;

    var badge = document.getElementById('verdictBadge');
    if (brokenInternal) {
      badge.textContent = '[BROKEN :: .INTERNAL HIJACKED BY FAKE-IP]'; badge.className = 'err';
    } else if (s.hardcodedDns) {
      badge.textContent = '[RECOVERED :: SNI SNIFFER SAVED HARDCODED DNS]'; badge.className = 'warn';
    } else {
      badge.textContent = '[ZERO-LEAK :: POLICY ROUTE OPTIMAL]'; badge.className = 'ok';
    }

    var cards = [
      { step: '01 / APP DNS', t: s.hardcodedDns ? 'Bypassed System Resolver' : 'getaddrinfo("' + s.host + '")', b: s.hardcodedDns ? 'App queried 8.8.8.8 directly; local DNS router never saw query.' : 'Intercepted by utun hijack-dns (' + dnsRtt + ').', cls: s.hardcodedDns ? 's-warn' : 's-accent' },
      { step: '02 / ADDR MAP', t: 'connect(' + dstIp + ':' + s.port + ')', b: useFake ? 'Mapped in O(1) Fake-IP LRU: ' + dstIp + ' &lt;-&gt; ' + s.host : 'Real IP used (' + (s.internal && state.filterOn ? 'fake-ip-filter bypassed' : 'Split-DNS A record') + ').', cls: brokenInternal ? 's-err' : 's-ok' },
      { step: '03 / UTUN MIXED', t: stackPath, b: s.proto === 'TCP' ? 'RFC 1624 header rewrite -&gt; local kernel TCP listener 172.19.0.1:10000.' : 'Userspace UDP NAT table preserves Endpoint-Independent port mapping.', cls: 's-accent' },
      { step: '04 / L7 SNIFFER', t: 'action: sniff (300ms)', b: s.sni + (s.hardcodedDns ? ' -&gt; Domain attached to raw-IP socket!' : ''), cls: s.hardcodedDns ? 's-ok' : 's-accent' },
      { step: '05 / RULE DAG', t: ruleHit, b: brokenInternal ? 'No TLS SNI on Postgres + Fake-IP hid 10.24.8.15 -&gt; fell into remote proxy!' : 'Matched precompiled .srs / CIDR trie in &lt; 0.4 us.', cls: brokenInternal ? 's-err' : 's-ok' },
      { step: '06 / EGRESS', t: outTag, b: brokenInternal ? 'Remote proxy cannot resolve corp-only db.corp.internal -&gt; Connection Refused.' : ((s.cn || s.internal) ? 'Bypasses tunnel directly via physical NIC; zero proxy latency.' : 'Sends literal "' + s.host + ':' + s.port + '" to remote PoP; remote DNS resolves at CDN edge.'), cls: brokenInternal ? 's-err' : 's-ok' }
    ];

    var grid = document.getElementById('stageGrid');
    grid.innerHTML = cards.map(function(c) {
      return '<div class="stage ' + c.cls + '"><div class="st-head"><span>' + c.step + '</span><span>' + s.proto + ':' + s.port + '</span></div><div class="st-title">' + c.t + '</div><div class="st-body">' + c.b + '</div></div>';
    }).join('');

    var tbody = document.getElementById('lruBody');
    document.getElementById('lruMeta').textContent = 'entries=' + state.lru.length + ' / cap=65536 | TTL=1s';
    if (!state.lru.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="color:var(--muted)">LRU pool empty — run a scenario in Fake-IP mode to allocate 198.18.0.x entries.</td></tr>';
    } else {
      tbody.innerHTML = state.lru.map(function(row) {
        var active = useFake && row.host === s.host;
        return '<tr><td><b>' + row.ip + '</b></td><td>' + row.host + '</td><td>' + (active ? '<span class="ok">ACTIVE REVERSE-HIT</span>' : 'CACHED') + '</td><td>' + row.hits + '</td></tr>';
      }).join('');
    }

    document.getElementById('wireFoot').textContent = brokenInternal
      ? 'FIX :: Enable fake-ip-filter (.internal/.local/.orb.local) + route_exclude_address (10.0.0.0/8, 198.19.248.0/21).'
      : 'WIRE_FRAME :: src=172.19.0.1 -> dst=' + dstIp + ':' + s.port + ' | domain_meta="' + s.host + '" | loop_guard=IP_BOUND_IF/SO_MARK';
  }

  document.getElementById('scenBtns').querySelectorAll('button').forEach(function(b) {
    b.addEventListener('click', function() {
      document.getElementById('scenBtns').querySelectorAll('button').forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active');
      state.scen = Number(b.getAttribute('data-id'));
      render();
    });
  });
  document.getElementById('btnDns').addEventListener('click', function(e) {
    state.fakeIp = !state.fakeIp;
    e.target.textContent = state.fakeIp ? 'DNS: Fake-IP (198.18.0.0/15)' : 'DNS: Real-IP + Split DoH3';
    e.target.classList.toggle('active', state.fakeIp);
    render();
  });
  document.getElementById('btnFilter').addEventListener('click', function(e) {
    state.filterOn = !state.filterOn;
    e.target.textContent = 'fake-ip-filter (.internal): ' + (state.filterOn ? 'ON' : 'OFF');
    e.target.classList.toggle('active', state.filterOn);
    render();
  });
  document.getElementById('btnFlush').addEventListener('click', function() {
    state.lru = []; state.nextOctet = 41; render();
  });
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'docs-host-theme') render(false);
  });
  render(true);
})();
</script>
</body>
</html>
```
