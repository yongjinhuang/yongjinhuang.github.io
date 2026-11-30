# Zero-Trust Mesh VPNs, NAT Hole-Punching Physics & IETF MASQUE

> Modern Zero-Trust Network Access (ZTNA) replaces single-point-of-failure VPN concentrators with encrypted peer-to-peer mesh overlays (零信任点对点组网). Understanding how packets traverse carrier-grade NATs, stateful `nf_conntrack` firewalls, and HTTP/3 QUIC capsules separates Cargo-Cult operators from Staff Network Engineers.

---

## 1. From Hub-and-Spoke Concentrators to Zero-Trust Mesh Overlays

### Why Legacy Hub-and-Spoke Concentrators Fail at Scale

Traditional enterprise VPNs (Cisco AnyConnect, OpenVPN Access Server, strongSwan IPsec gateways) terminate all client tunnels on centralized hardware or cloud appliances (集中式网关). Three structural pathologies emerge immediately in distributed cloud-native fleets:

<doc-cards cols="3">
<doc-card icon="clock" title="Trombone Routing Latency (流量回程绕行)">

Two engineers or microservices sitting 2 ms apart in Tokyo (`ap-northeast-1`) must hairpin every packet through a corporate VPN concentrator in `us-east-1`, inflating RTT from **2 ms to 310 ms** and crushing TCP Cubic/BBR throughput via the bandwidth-delay product.

</doc-card>
<doc-card icon="bolt" title="Gateway Crypto & State Bottleneck">

Every byte of east-west backups, container image pulls, and SSH streams transits the central gateway's NICs, CPU AES-NI/ChaCha20 engines, and conntrack tables—creating a shared blast radius and costly vertical scaling cliff.

</doc-card>
<doc-card icon="shield" title="Flat L3 Castle-and-Moat Lateral Movement">

Once authenticated onto `10.8.0.0/16`, a compromised laptop gains broad L3 reachability across internal subnets unless operators maintain brittle, thousand-line IP-based `iptables`/`nftables` matrices detached from SSO identity.

</doc-card>
</doc-cards>

### Control Plane vs. Data Plane Split (Tailscale / Headscale / NetBird)

Mesh overlays decouple **coordination and policy distribution** (控制面) from **encrypted packet forwarding** (数据面). Using Tailscale (and its open-source control-plane reimplementation Headscale) as the canonical architecture:

```mermaid
flowchart TB
    subgraph CP["Coordination Control Plane (Zero Packet Transit)"]
        OIDC["OIDC / SAML IdP<br/>(Okta / GitHub / Passkeys)"]
        COORD["Control Server (Noise over HTTP/2)<br/>Pubkey Registry + ACL Graph Compiler"]
        OIDC -->|"Identity Claims + MFA"| COORD
    end

    subgraph DP["Encrypted P2P Data Plane (WireGuard + magicsock)"]
        A["Peer A (macOS Laptop)<br/>100.64.0.12 · MachineKey + NodeKey"]
        B["Peer B (Prod DB Sidecar · tsnet)<br/>100.64.0.89 · Ephemeral NodeKey"]
        DERP["Anycast DERP Relay (:443 TLS)<br/>Ciphertext-Only Fallback & NAT Side-Channel"]
    end

    A <-->|"Noise HTTP/2 MapResponse Stream"| COORD
    B <-->|"Noise HTTP/2 MapResponse Stream"| COORD
    A <-.->|"1. Disco Call-Me-Maybe (E2EE)"| DERP
    DERP <-.->|"1. Disco Relay"| B
    A <==>|"2. Direct P2P WireGuard UDP (ChaCha20-Poly1305)"| B
```

1. **Dual Asymmetric Key Hierarchy (`MachineKey` vs. `NodeKey`)**:
   - **Machine Key (`mkey:...`)**: Generated once on first daemon boot and persisted in OS-protected storage (`/var/lib/tailscale/tailscaled.state` or TPM/Keychain). Authenticates the physical host's Noise channel to the coordination server.
   - **Node Key (`nodekey:...`)**: Ephemeral or rotatable Curve25519 keypair bound to an OIDC user/workload identity (`tag:prod-db`) that becomes the actual **WireGuard static public key** in the data plane. Crucially, the coordination server **never sees private keys**; a compromised control plane cannot decrypt WireGuard payloads (though key-pinning / Tailnet Lock adds a cryptographic Transparency Log to prevent rogue public key injection).
2. **Noise Protocol HTTP/2 `MapResponse` Long-Poll**:
   - Instead of polling REST endpoints, each `tailscaled` opens a persistent Noise-encrypted HTTP/2 stream (`MapRequest` / streaming `MapResponse` deltas). Whenever a peer's endpoint IP changes, a node rotates keys, or an admin updates a HuJSON policy, the control plane pushes incremental `NetMap` diffs (`PeersChanged`, `PacketFilter`) in milliseconds.
3. **Identity-Compiled Stateful Packet Filters**:
   - HuJSON ACLs and Grants (`{"src": ["autogroup:sre"], "dst": ["tag:k8s-prod:443,5432"]}`) are compiled by the control plane into **per-destination-node micro-segmented packet filters**. Even if a rogue client modifies its local daemon to ignore egress rules, the receiving peer's userspace WireGuard engine (`wireguard-go` + `tstun`) drops unauthorized packets immediately after cryptographic peer authentication (`AllowedIPs` peer lookup -> identity capability check).
4. **RFC 6598 CGNAT (`100.64.0.0/10`) & Quad100 MagicDNS (`100.100.100.100`)**:
   - Assigning stable overlay IPv4 addresses out of `100.64.0.0/10` (Carrier-Grade NAT space, plus `fd7a:115c:a1e0::/48` ULA IPv6) avoids RFC 1918 collisions with AWS VPCs (`10.0.0.0/8`), Docker bridges (`172.17.0.0/16`), and hotel Wi-Fi (`192.168.0.0/16`).
   - `tailscaled` intercepts queries to `100.100.100.100:53` entirely in local memory on the virtual TUN interface (虚拟网卡), resolving `<node>.<tailnet>.ts.net` with zero external DNS leakage and provisioning ACME TLS certificates via DNS-01 challenges.
5. **Zero-Root Application Embedding (`tsnet`)**:
   - By coupling `wireguard-go` with Google's `gVisor netstack` (a complete userspace TCP/IP stack in Go), `tsnet` embeds a full Zero-Trust node directly inside an unprivileged binary—requiring **zero `CAP_NET_ADMIN`, zero `/dev/net/tun`, and zero kernel routing changes**.

### Mesh VPN Architecture Comparison Matrix

| Dimension | Tailscale / Headscale | NetBird | Slack Nebula | ZeroTier |
| :--- | :--- | :--- | :--- | :--- |
| **Data-Plane Crypto** | WireGuard (`wireguard-go` + GSO/GRO batching) | Kernel WireGuard or userspace + **Rosenpass** (post-quantum Kyber hybrid) | Certificate-authenticated **Noise `IX`** over UDP (AES-256-GCM / ChaChaPoly) | Custom VL1/VL2 Salsa20/12 + Poly1305 |
| **OSI Layer** | Layer 3 IPv4/IPv6 (`100.64/10` + ULA) | Layer 3 IPv4/IPv6 (`100.64/10`) | Layer 3 IPv4/IPv6 overlay | **Layer 2 Ethernet switch** (VLANs, multicast, ARP/broadcast) |
| **Trust & Identity Root** | OIDC IdP + Control Plane `NetMap` + optional **Tailnet Lock** (cosigned Merkle tree) | OIDC IdP + Management gRPC server | **Offline Root CA (`nebula-cert`)** issuing X.509-like certs encoding IP, groups & subnets | Planet/Moon roots + Controller network-ID authorization |
| **NAT Discovery & Relay** | Custom STUN + Disco over **DERP** (HTTP/TLS `:443` TCP fallback) | Standard **WebRTC ICE** (`pion/ice`) + STUN + **TURN** (UDP/TCP/TLS) | **Lighthouses** (static public UDP nodes) + optional Nebula Relays | Root Servers + UDP hole punching + TCP fallback relay |
| **Userspace / Container Story** | Best-in-class `tsnet` (`gVisor` TCP/IP) & SOCKS5/HTTP proxy mode | Container client (`NET_ADMIN` or userspace `netstack` proxy) | Static binary (`tun` device; experimental userspace modes) | `libzt` C/Rust/Java userspace sockets SDK |
| **Ideal Production Fit** | Workforce ZTNA, K8s operator gateways, zero-config hybrid cloud | Self-hosted sovereign ZTNA, post-quantum compliance | Ultra-high-scale fleet mesh (100k+ VMs) with zero SaaS control plane | Legacy L2 broadcast protocols, gaming LANs, industrial OT |

> **Staff Takeaway on Userspace WireGuard Performance**: Historically, `wireguard-go` suffered context-switch overhead on `/dev/net/tun` compared to Linux in-kernel WireGuard. Since Tailscale's **UDP GRO / GSO + `TUN` multi-packet vector I/O (`IFF_VNET_HDR`)** patches, userspace `tailscaled` routinely saturates **10 Gbps+** on modern Linux kernels while keeping ACL filtering, `tsnet`, and Disco socket multiplexing safely in memory-safe Go.

---

## 2. NAT Traversal from First Principles (RFC 4787, STUN & DERP)

To establish direct peer-to-peer WireGuard flows without port-forwarding, two peers behind stateful firewalls and NAT gateways must trick both middleboxes into believing **each side initiated the conversation first** (双向状态防火墙打洞穿透).

### The Two Orthogonal Axes of NAT Behavior (RFC 4787)

Forget the obsolete RFC 3489 labels ("Full Cone", "Restricted Cone", "Port Restricted Cone"), which conflated outbound address allocation with inbound packet filtering. Modern NAT physics (RFC 4787) separates every middlebox into **two independent state-machine behaviors**:

1. **NAT Mapping Behavior (Outbound Translation Allocation — 映射行为)**:
   - Suppose Peer A at `192.168.1.10:51820` sends Packet 1 to `STUN_1 (203.0.113.1:3478)` and Packet 2 from the **exact same local socket** (`192.168.1.10:51820`) to `Peer_B (198.51.100.9:41641)`.
   - **Endpoint-Independent Mapping (EIM — 端点无关映射 / "Easy NAT")**: The router allocates a single public tuple—say `198.18.0.5:60001`—and reuses `60001` for **all** outbound destinations sent from `192.168.1.10:51820`. STUN discovery accurately predicts the public port Peer B will observe! Home routers (`nftables`/`pf` defaults) are predominantly EIM.
   - **Address- and Port-Dependent Mapping (EDM / APDM — 端点相关映射 / "Hard Symmetric NAT")**: The router keys its translation table by the full 5-tuple `(lan_ip, lan_port, wan_dst_ip, wan_dst_port)`. Sending to `STUN_1` yields `198.18.0.5:60001`, while sending to `Peer_B` allocates a brand-new random or sequential port `198.18.0.5:39412`. **STUN port prediction is blind** against the remote peer. Enterprise Palo Alto/Fortinet gateways and 4G/5G Carrier-Grade NATs (CGNAT) frequently enforce EDM.

2. **Stateful Firewall / NAT Filtering Behavior (Inbound Admission — 过滤行为)**:
   - Even when public `ip:port` mapping is known (EIM), the stateful firewall (`nf_conntrack` on Linux) inspects inbound UDP packets arriving at `198.18.0.5:60001`:
   - **Endpoint-Independent Filtering (EIF)**: Once `192.168.1.10:51820` transmits *any* outbound UDP packet, *any* external host on the internet can send UDP back to `198.18.0.5:60001`. Rare on modern security appliances.
   - **Address- and Port-Dependent Filtering (APDF — Strict Stateful `conntrack`)**: Inbound UDP from `198.51.100.9:41641` to `198.18.0.5:60001` is **dropped on the WAN interface** *unless* `192.168.1.10:51820` has previously transmitted an outbound UDP packet specifically addressed to `198.51.100.9:41641` within the UDP `nf_conntrack_udp_timeout` window (typically 30s unassured / 120–180s assured).

### Simultaneous UDP Hole Punching & Hitless DERP Cutover

How does `magicsock` (Tailscale's single virtual `net.PacketConn` multiplexed across STUN, Disco, DERP, and WireGuard) punch through two **EIM + Strict APDF** firewalls with zero connection delay and zero dropped TCP packets?

<doc-steps>
<doc-step title="1. Immediate Ciphertext Start Over DERP (:443 TLS) — Zero Cold-Start Wait">

Unlike WebRTC ICE, which blocks media setup while gathering candidates and testing connectivity, Tailscale **starts sending WireGuard packets immediately via the nearest Anycast DERP (Designated Encrypted Relay for Packets) server** over outbound TCP/TLS `:443`. Every corporate network permits HTTPS `:443`. DERP routes purely by destination Curve25519 public key and sees only end-to-end encrypted WireGuard ciphertext. Latency is ~40 ms, but `ssh` or `psql` connects in **0 RTTs of hole-punch waiting**.

</doc-step>
<doc-step title="2. Local Interface Enumeration + STUN Reflexive Endpoint Discovery">

Concurrently in the background, both peers enumerate LAN interfaces (`en0`, `eth0`, IPv6 globals) and fire lightweight RFC 5389 **STUN Binding Requests** from their single `magicsock` UDP socket to multiple geographically distributed DERP/STUN servers. If two distinct STUN servers return the identical `XOR-MAPPED-ADDRESS` (`198.18.0.5:60001` for Peer A; `198.51.100.9:41641` for Peer B), each node confirms it sits behind an **EIM ("Easy") NAT** and learns its public reflexive tuple.

</doc-step>
<doc-step title="3. Out-of-Band Coordination (CallMeMaybe) via the DERP Side-Channel">

You cannot punch a pinhole without synchronization: if Peer A probes Peer B while Peer B is idle, Router B drops the packet silently. Peer A therefore sends an encrypted **Disco `CallMeMaybe` message** containing its candidate list (`192.168.1.10:51820`, `198.18.0.5:60001`, IPv6) through the already-open **DERP TLS side-channel** to Peer B, instructing Peer B to launch outbound Disco `Ping` probes immediately.

</doc-step>
<doc-step title="4. Simultaneous Outbound Disco Probes Open Bidirectional conntrack Pinholes">

Within milliseconds of each other, both peers transmit authenticated Disco `Ping` UDP datagrams (identified by the 6-byte magic header `TS💬` / `0x54 53 f0 9f 92 ac` so `magicsock` demultiplexes them from WireGuard traffic on the same UDP port):
- **Packet A1** (`192.168.1.10:51820 -> 198.51.100.9:41641`) crosses **Router A**, inserting `nf_conntrack` state `[UNREPLIED] src=198.18.0.5:60001 dst=198.51.100.9:41641`. If Packet A1 arrives at Router B microseconds *before* Peer B transmits, **Router B drops Packet A1**—*which is completely fine!* Packet A1's sole job was opening Router A's outbound pinhole.
- **Packet B1** (`10.0.0.42:51820 -> 198.18.0.5:60001`) crosses **Router B** (opening Router B's `conntrack` state), traverses the internet, and hits **Router A**, which sees a matching reply to its `[UNREPLIED]` entry, promotes Router A's flow to **`[ASSURED]`** (180s timeout), and delivers Packet B1 to Peer A!
- Peer A immediately replies with a Disco `Pong`, which traverses Router B's newly opened pinhole, promoting Router B's flow to **`[ASSURED]`**.

</doc-step>
<doc-step title="5. Hitless Upgrade to Direct P2P WireGuard & 25-Second Keepalives">

Once Peer B validates the cryptographic Disco `Pong` (measuring true path RTT, e.g., **4.2 ms** vs. 42 ms over DERP), `magicsock` atomically updates that peer's active `endpoint` pointer to `198.51.100.9:41641`. Because WireGuard authenticates peers by **cryptographic session index**, not source IP/port (`roaming` by design), the underlying TCP stream inside the tunnel experiences **zero packet loss and zero sequence resets**—RTT simply drops 10x mid-transfer. Periodic 25-second keepalives prevent `nf_conntrack_udp_timeout` expiration while traffic is active.

</doc-step>
</doc-steps>

---

## 3. Defeating Hard Symmetric NAT + Easy EIM NAT via the Birthday Paradox

What happens when Peer A is a developer laptop on coffee-shop Wi-Fi (**Easy NAT — EIM + APDF**) with known reflexive endpoint `198.18.0.5:60001`, while Peer B is an iPhone or field gateway behind **5G Carrier-Grade Symmetric NAT (EDM + APDF)**?

1. Peer B's STUN check reveals two different ports (`203.0.113.88:31004` to STUN-1, `203.0.113.88:49821` to STUN-2), flagging **Hard Symmetric NAT (`mappingVariesByDestIP = true`)**.
2. When Peer B sends a Disco probe to Peer A's known Easy port (`198.18.0.5:60001`), Peer B's 5G CGNAT gateway allocates a **brand-new unpredictable ephemeral port** $p^* \in [1024, 65535]$ across the $K = 65535 - 1024 + 1 = 64,512$ unprivileged port space.
3. Because Peer A has not yet sent an outbound packet to `203.0.113.88:`$p^*$, Peer A's APDF firewall drops Peer B's probe—so Peer A never sees $p^*$!
4. Naive sequential port scanning from Peer A (`64,512` packets) triggers ISP intrusion-prevention rate limiters and saturates mobile uplinks.

### Birthday Paradox Port-Collision Mathematics (生日悖论端口碰撞)

Instead of Peer B opening 1 socket and forcing Peer A to guess 1 needle in a 64,512-port haystack, **both sides cooperate**:

- **Hard Side (Peer B — Symmetric EDM)** opens **$N$ distinct local UDP sockets**, each sending a single outbound probe to Peer A's known Easy tuple `198.18.0.5:60001`. This opens **$N$ live random pinholes** $\{p_1, p_2, \dots, p_N\}$ on Peer B's CGNAT gateway.
- **Easy Side (Peer A — EIM)** sends **$M$ outbound UDP probes** from its **single EIM socket** (`192.168.1.10:51820`, which always maps to `198.18.0.5:60001`!) to **$M$ randomly sampled destination ports** $\{q_1, q_2, \dots, q_M\}$ on Peer B's public IP `203.0.113.88`.

Any single overlap $q_j = p_i$ simultaneously matches Router A's outbound pinhole and Router B's CGNAT translation entry, completing bidirectional hole punching! Across $K = 64,512$ ephemeral ports, the exact hypergeometric miss probability (and tight Poisson/exponential birthday approximation) is:

$$
P(\text{hit}) = 1 - \prod_{j=0}^{M-1} \left(1 - \frac{N}{K - j}\right) \approx 1 - \exp\!\left(-\frac{M \cdot N}{64,512}\right)
$$

Substitute practical low-bandwidth parameters **$N = 256$ sockets** on the Hard side and **$M = 256$ random destination probes** from the Easy side (only **512 total tiny UDP packets**, ~32 KB on the wire—well below ISP PPS flood thresholds):

$$
M \cdot N = 256 \times 256 = 65,536 \text{ candidate pairs} \implies P(\text{hit}) \approx 1 - e^{-65536 / 64512} = 1 - e^{-1.01587} \approx 63.79\%
$$

Running a second staggered 256-probe burst 250 ms later pushes cumulative direct P2P success past **$1 - (1 - 0.6379)^2 \approx 86.9\%$**!

| Peer A Topology | Peer B Topology | Traversal Strategy | Expected Direct P2P Rate | Steady-State Transport |
| :--- | :--- | :--- | :--- | :--- |
| **Easy EIM** (Home/Cloud NAT) | **Easy EIM** (Home/Office) | Simultaneous STUN + Disco 1-packet punch | **~99%+** | Direct UDP WireGuard |
| **Easy EIM** (+ UPnP/NAT-PMP/PCP off) | **Hard EDM** (5G CGNAT / Corp FW) | **Birthday Paradox** ($N=256 \times M=256$) | **~63.8%** (1st burst) / **~87%** (2 bursts) | Direct UDP WireGuard |
| **Hard EDM** (Carrier CGNAT) | **Hard EDM** (Symmetric Enterprise FW) | Unfeasible ($N \times M$ creates $N \times M$ distinct 5-tuples!) | **< 0.5%** (unless IPv6 / PCP available) | **Anycast DERP / TURN Relay** |
| **Strict UDP-Blocked FW** | Any | Outbound TCP `:443` TLS / HTTP/3 MASQUE | **0% raw UDP** | **DERP `:443` TLS or QUIC `:443`** |

> **Why Hard + Hard Fails Birthday Math**: If *both* routers use Address- and Port-Dependent Mapping (EDM), every probe Peer A sends to a different destination port $q_j$ causes **Router A itself to allocate a different source port $a_j$**—invalidating the single target port Peer B aimed its $N$ sockets at! Unless IPv6 end-to-end connectivity or PCP/NAT-PMP port mapping is available, **Hard + Hard deterministically stays on Anycast DERP/TURN relays**.

---

## 4. Cloud Edge Tunnels: IETF MASQUE (`CONNECT-UDP` & `CONNECT-IP` over HTTP/3)

When corporate firewalls block raw WireGuard UDP ports (`:51820`) or throttle non-TLS UDP, legacy VPNs fall back to **TCP-over-TCP** (e.g., OpenVPN TCP `:443` or DERP over TCP). Whenever a single outer TCP segment drops on lossy Wi-Fi, the OS kernel stalls the *entire* outer byte stream waiting for retransmission (Head-of-Line blocking), while the inner TCP congestion controller simultaneously panics and halves `cwnd` (**TCP-over-TCP Meltdown** — 双层 TCP 拥塞崩溃).

The **IETF MASQUE (Multiplexed Application Substrate over QUIC Encryption)** working group solved this cleanly by turning standard **HTTP/3 (`:443/UDP` QUIC)** servers into indistinguishable, censorship-resistant L4/L3 VPN concentrators—powering **Cloudflare WARP (`masque-go` / `boringtun`)**, **Google One VPN**, and **Apple iCloud Private Relay**.

### RFC 9298 (`CONNECT-UDP`) & RFC 9484 (`CONNECT-IP`) Mechanics

1. **Port `:443` HTTP/3 Stealth (Active Probing Resistance)**:
   - A MASQUE endpoint is a genuine HTTP/3 web server on `UDP :443` (with automatic HTTP/2 `TCP :443` fallback). Unauthorized scanners probing `:443` receive a standard `200 OK` HTML page or `404`, unlike WireGuard or OpenVPN handshakes detectable via DPI packet-size/entropy heuristics.
2. **Unreliable QUIC `DATAGRAM` Frames (RFC 9221 — Zero TCP-over-TCP Meltdown)**:
   - Instead of reliable ordered streams, an Extended `CONNECT` (`:protocol = connect-udp` or `:protocol = connect-ip`) negotiates an HTTP/3 `Quarter-Stream-ID` context, and encapsulated IP packets ride inside **unreliable QUIC `DATAGRAM` frames**.
   - If a Wi-Fi frame drops, QUIC **does not retransmit** the lost `DATAGRAM` frame and **does not block sibling packets**—only the inner end-to-end TCP/QUIC transport handles retransmission once, matching native WireGuard efficiency!
3. **Zero-Downtime QUIC Connection Migration (Wi-Fi <-> 5G Roaming)**:
   - Because QUIC identifies sessions via cryptographic **64-bit Connection IDs (CIDs)** rather than `(src_ip, src_port)`, walking out of an office building from corporate Wi-Fi onto 5G cellular rebinds the outer UDP path in **0 RTT** via `PATH_CHALLENGE` / `PATH_RESPONSE` without tearing down the MASQUE IP tunnel.

### Apple iCloud Private Relay: Two-Hop Oblivious MASQUE Architecture

Apple chains **two nested MASQUE `CONNECT-UDP` / `CONNECT` hops** operated by independent legal entities so **no single party ever links Who You Are (Client IP) with Where You Go (Target Hostname)**:

```mermaid
sequenceDiagram
    participant C as iOS / macOS Client
    participant R1 as Hop 1: Ingress Proxy (Apple)<br/>Knows Client IP · Blind to Target
    participant R2 as Hop 2: Egress Proxy (Cloudflare / Akamai)<br/>Blind to Client IP · Knows Target
    participant T as Target Server (example.com:443)

    C->>R1: Outer QUIC :443 + TLS 1.3 + RSA Blind Signature Token
    Note over C,R1: Hop 1 sees Client WAN IP, verifies unlinkable anonymous token
    C->>R2: Nested MASQUE CONNECT-UDP (tunneled opaque inside Hop 1)
    Note over R1,R2: Hop 1 forwards encrypted inner QUIC bytes to Hop 2
    R2->>T: Allocates geo-preserving Egress IP -> End-to-End TLS 1.3 to Target
    Note over C,T: Innermost TLS/QUIC payload encrypted end-to-end between Client & Target
```

<doc-tabs>
<doc-tab title="Go tsnet Zero-Privilege Mesh Server">

```go
package main

import (
	"crypto/tls"
	"fmt"
	"log"
	"net/http"

	"tailscale.com/tsnet"
)

// Runs an identity-aware HTTPS service directly on the Zero-Trust mesh
// with ZERO root privileges, ZERO /dev/net/tun, and automatic WhoIs identity!
func main() {
	srv := &tsnet.Server{
		Hostname:  "prod-ledger-api",
		Ephemeral: true, // Auto-garbage-collected NodeKey when container exits
	}
	defer srv.Close()

	ln, err := srv.ListenTLS("tcp", ":443")
	if err != nil {
		log.Fatal(err)
	}
	lc, err := srv.LocalClient()
	if err != nil {
		log.Fatal(err)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/v1/audit", func(w http.ResponseWriter, r *http.Request) {
		// Query peer's verified OIDC user & device posture from WireGuard session
		whois, err := lc.WhoIs(r.Context(), r.RemoteAddr)
		if err != nil {
			http.Error(w, "unauthorized peer", http.StatusForbidden)
			return
		}
		tlsVer := uint16(0)
		if r.TLS != nil {
			tlsVer = r.TLS.Version
		}
		identity := "tagged-workload"
		if whois.UserProfile != nil && whois.UserProfile.LoginName != "" {
			identity = whois.UserProfile.LoginName
		}
		fmt.Fprintf(w, "principal=%s node=%s tls13=%t\n",
			identity, whois.Node.ComputedName, tlsVer == tls.VersionTLS13)
	})

	log.Fatal(http.Serve(ln, mux))
}
```

</doc-tab>
<doc-tab title="HTTP/3 MASQUE CONNECT-IP Wire Trace (RFC 9484)">

```http
# 1. Client -> Edge Proxy: HTTP/3 Extended CONNECT on Stream 0 (UDP :443 QUIC)
HEADERS (Stream ID = 0)
  :method = CONNECT
  :protocol = connect-ip
  :scheme = https
  :authority = masque-edge.corp.example:443
  :path = /.well-known/masque/ip/*/*
  capsule-protocol = ?1

# 2. Edge Proxy -> Client: 200 OK + Capsule Stream Assigning Virtual Subnet & Routes
HEADERS (Stream ID = 0)
  :status = 200
  capsule-protocol = ?1

DATA (Stream ID = 0 — HTTP Capsule Stream, RFC 9297)
  Capsule Type = ADDRESS_ASSIGN (0x01)
    Assigned-Address: 100.96.14.22/32 (IPv4), 2606:4700:f1::1422/128 (IPv6)
  Capsule Type = ROUTE_ADVERTISEMENT (0x03)
    IP-Address-Range: 0.0.0.0 - 255.255.255.255 (Proto = 0, All IP Protocols)

# 3. Data Plane: Raw L3 IPv4/IPv6 Packets Sent Unreliably via QUIC DATAGRAM (RFC 9221)
QUIC DATAGRAM Frame (Type = 0x30 — packet-bounded; 0x31 prepends Length varint)
  Quarter-Stream-ID = 0        # Maps to Stream ID 0 (4 * 0 = 0)
  Context-ID        = 0        # Raw IP payload context (no inner TCP HoL stall!)
  IP Payload        = [45 00 05 50 ... IPv4 src=100.96.14.22 dst=10.24.0.15]
```

</doc-tab>
</doc-tabs>

---

## 5. Interactive Simulator: NAT Hole-Punching, `conntrack` & Birthday Paradox

Experiment with **Peer A & Peer B NAT topologies**, step through the **5-stage STUN -> DERP -> Simultaneous Hole Punch -> Direct P2P state machine** while inspecting live `nf_conntrack` router translation tables, and tune **$N$ sockets $\times$ $M$ probes** to verify Birthday Paradox collision rates.

```html preview title="NAT Traversal, conntrack Pinhole & Birthday-Paradox Mesh Simulator"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: var(--docs-bg, #ffffff);
    --fg: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, #cbd5e1);
    --accent: var(--docs-accent, #0ea5e9);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 14px; background: var(--bg); color: var(--fg);
    font: 13px/1.45 ui-sans-serif, system-ui, -apple-system, sans-serif;
  }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 10px; }
  .card { border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; }
  .title { font-weight: 700; color: var(--head); font-size: 12px; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 6px; }
  label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 3px; }
  select, input[type="range"] { width: 100%; accent-color: var(--accent); }
  select {
    padding: 5px 8px; border-radius: 6px; border: 1px solid var(--border);
    background: var(--bg); color: var(--fg); font-size: 12px;
  }
  .btn-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; align-items: center; }
  button {
    padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border);
    background: var(--bg); color: var(--fg); cursor: pointer; font-size: 12px; font-weight: 600;
  }
  button.active, button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  .Diagram {
    border: 1px solid var(--border); border-radius: 8px; padding: 10px; margin-bottom: 10px;
    display: flex; flex-direction: column; gap: 8px;
  }
  .nodes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; text-align: center; align-items: center; }
  .node { border: 1px solid var(--border); border-radius: 6px; padding: 7px 4px; font-size: 11px; }
  .node b { display: block; color: var(--head); font-size: 11.5px; }
  .node.highlight { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .status-banner {
    padding: 8px 10px; border-radius: 6px; border-left: 3px solid var(--accent);
    font-size: 12px; background: color-mix(in srgb, var(--accent) 10%, var(--bg));
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; margin-top: 4px; }
  th, td { text-align: left; padding: 4px 5px; border-bottom: 1px solid var(--border); font-size: 11px; }
  th { color: var(--muted); font-weight: 600; }
  .pill { display: inline-block; padding: 1px 6px; border-radius: 99px; font-size: 10.5px; font-weight: 700; border: 1px solid var(--border); }
  .pill.ok { color: #10b981; border-color: #10b981; }
  .pill.warn { color: #f59e0b; border-color: #f59e0b; }
  .bar-bg { height: 8px; border-radius: 99px; background: var(--border); overflow: hidden; margin-top: 5px; }
  .bar-fill { height: 100%; background: var(--accent); transition: width .2s ease; }
  @media (max-width: 640px) { .nodes { grid-template-columns: 1fr; } }
</style>
</head>
<body>
  <div class="grid">
    <div class="card">
      <div class="title">Peer A Middlebox (192.168.1.10)</div>
      <label for="natA">NAT / Firewall Mode</label>
      <select id="natA">
        <option value="eim">Home Router — Easy NAT (EIM + APDF)</option>
        <option value="edm">5G CGNAT — Hard Symmetric (EDM + APDF)</option>
        <option value="fw443">Corp Firewall — Strict UDP Blocked (:443 Only)</option>
      </select>
    </div>
    <div class="card">
      <div class="title">Peer B Middlebox (10.0.0.42)</div>
      <label for="natB">NAT / Firewall Mode</label>
      <select id="natB">
        <option value="eim">Home Router — Easy NAT (EIM + APDF)</option>
        <option value="edm" selected>5G CGNAT — Hard Symmetric (EDM + APDF)</option>
        <option value="fw443">Corp Firewall — Strict UDP Blocked (:443 Only)</option>
      </select>
    </div>
    <div class="card">
      <div class="title">Birthday Paradox (K = 64,512 Ports)</div>
      <label>Hard Sockets N = <b id="nVal">256</b> · Easy Probes M = <b id="mVal">256</b></label>
      <input id="nSlider" type="range" min="16" max="512" step="16" value="256" />
      <input id="mSlider" type="range" min="16" max="1024" step="16" value="256" />
      <div class="mono" id="bdayOut"></div>
      <div class="bar-bg"><div class="bar-fill" id="bdayBar"></div></div>
    </div>
  </div>

  <div class="btn-row" id="stepsRow"></div>

  <div class="Diagram">
    <div class="nodes" id="topoNodes"></div>
    <div class="status-banner" id="stepBanner"></div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="title">Router A nf_conntrack Table (WAN 198.18.0.5)</div>
      <table><thead><tr><th>LAN Src</th><th>WAN Mapped</th><th>Allowed Peer</th><th>State</th></tr></thead><tbody id="ctA" class="mono"></tbody></table>
    </div>
    <div class="card">
      <div class="title">Router B nf_conntrack Table (WAN 203.0.113.88)</div>
      <table><thead><tr><th>LAN Src</th><th>WAN Mapped</th><th>Allowed Peer</th><th>State</th></tr></thead><tbody id="ctB" class="mono"></tbody></table>
    </div>
  </div>

<script>
  var step = 0;
  var steps = [
    "0. DERP :443 Cold-Start",
    "1. STUN Classification",
    "2. DERP CallMeMaybe",
    "3. Simultaneous Punch",
    "4. Steady-State Path"
  ];
  var el = function(id) { return document.getElementById(id); };

  function calcHit(N, M) {
    return 1 - Math.exp(-(N * M) / 64512);
  }

  function render() {
    var a = el("natA").value, b = el("natB").value;
    var N = +el("nSlider").value, M = +el("mSlider").value;
    el("nVal").textContent = N; el("mVal").textContent = M;
    var p1 = calcHit(N, M), p2 = 1 - Math.pow(1 - p1, 2);
    el("bdayOut").textContent = "1st Burst: " + (p1 * 100).toFixed(1) + "% | 2 Bursts: " + (p2 * 100).toFixed(1) + "% (" + (N + M) + " pkts)";
    el("bdayBar").style.width = (p1 * 100).toFixed(1) + "%";

    var btnHtml = "";
    for (var i = 0; i < steps.length; i++) {
      btnHtml += '<button class="' + (step === i ? 'active' : '') + '" onclick="setStep(' + i + ')">' + steps[i] + '</button>';
    }
    btnHtml += '<button onclick="setStep((step+1)%5)">Next Step →</button>';
    el("stepsRow").innerHTML = btnHtml;

    var udpBlocked = (a === "fw443" || b === "fw443");
    var hardCount = (a === "edm" ? 1 : 0) + (b === "edm" ? 1 : 0);
    var mode = udpBlocked ? "RELAY_443" : (hardCount === 2 ? "HARD_HARD_DERP" : (hardCount === 1 ? "BDAY_P2P" : "EASY_P2P"));

    var derpActive = step < 4 || mode === "RELAY_443" || mode === "HARD_HARD_DERP";
    var p2pActive = step >= 3 && (mode === "EASY_P2P" || (mode === "BDAY_P2P" && p1 >= 0.25));

    el("topoNodes").innerHTML =
      '<div class="node highlight"><b>Peer A</b>100.64.0.12</div>' +
      '<div class="node ' + (p2pActive ? 'highlight' : '') + '"><b>Router A</b>' + a.toUpperCase() + '</div>' +
      '<div class="node ' + (derpActive ? 'highlight' : '') + '"><b>DERP / MASQUE</b>' + (p2pActive && step === 4 ? 'Standby :443' : 'Active :443 Relay') + '</div>' +
      '<div class="node ' + (p2pActive ? 'highlight' : '') + '"><b>Router B</b>' + b.toUpperCase() + '</div>' +
      '<div class="node highlight"><b>Peer B</b>100.64.0.89</div>';

    var rowsA = [], rowsB = [], msg = "";
    if (step === 0) {
      rowsA.push([":54110 (TCP)", "198.18.0.5:54110", "DERP:443", '<span class="pill ok">ESTABLISHED</span>']);
      rowsB.push([":52900 (TCP)", "203.0.113.88:52900", "DERP:443", '<span class="pill ok">ESTABLISHED</span>']);
      msg = "<b>Zero-Wait Start:</b> Encrypted WireGuard frames flow immediately via outbound TCP/TLS :443 DERP (~44 ms RTT) before any UDP hole-punching finishes.";
    } else if (step === 1) {
      if (a !== "fw443") rowsA.push([":51820", a === "eim" ? ":60001 (stable)" : ":31004 / :48219 (varies!)", "STUN1 & STUN2", '<span class="pill warn">UNREPLIED->OK</span>']);
      else rowsA.push([":51820", "BLOCKED", "STUN:3478", '<span class="pill warn">DROPPED</span>']);
      if (b !== "fw443") rowsB.push([":51820", b === "eim" ? ":41641 (stable)" : ":29410 / :55102 (varies!)", "STUN1 & STUN2", '<span class="pill warn">UNREPLIED->OK</span>']);
      else rowsB.push([":51820", "BLOCKED", "STUN:3478", '<span class="pill warn">DROPPED</span>']);
      msg = "<b>STUN Discovery:</b> " + (udpBlocked ? "Strict firewall drops outbound UDP :3478; node detects UDP blackout." : (hardCount === 0 ? "Both routers reuse the same public port across STUN servers -> Easy EIM confirmed!" : hardCount === 1 ? "One router varies mapped port per destination (Symmetric EDM) while the peer holds a stable EIM port." : "Both routers allocate destination-dependent ports (Hard + Hard EDM); STUN cannot predict peer ports."));
    } else if (step === 2) {
      rowsA.push(["DERP TLS", "198.18.0.5:54110", "Disco CallMeMaybe", '<span class="pill ok">SIDE-CHANNEL</span>']);
      rowsB.push(["DERP TLS", "203.0.113.88:52900", "Disco CallMeMaybe", '<span class="pill ok">SIDE-CHANNEL</span>']);
      msg = "<b>Out-of-Band Sync:</b> Peers exchange candidate endpoints and synchronize outbound probe timing over the encrypted DERP side-channel.";
    } else if (step === 3) {
      if (mode === "EASY_P2P") {
        rowsA.push([":51820", "198.18.0.5:60001", "203.0.113.88:41641", '<span class="pill ok">ASSURED (180s)</span>']);
        rowsB.push([":51820", "203.0.113.88:41641", "198.18.0.5:60001", '<span class="pill ok">ASSURED (180s)</span>']);
        msg = "<b>Simultaneous UDP Hole Punch:</b> Outbound Disco Pings cross in flight, opening both APDF conntrack pinholes and promoting both entries to ASSURED.";
      } else if (mode === "BDAY_P2P") {
        rowsA.push([a === "edm" ? N + " sockets" : ":51820 (" + M + " probes)", a === "edm" ? N + " rand ports" : "198.18.0.5:60001", "Peer WAN", '<span class="pill ' + (p1 >= 0.25 ? 'ok' : 'warn') + '">' + (p1 * 100).toFixed(1) + '% HIT</span>']);
        rowsB.push([b === "edm" ? N + " sockets" : ":51820 (" + M + " probes)", b === "edm" ? N + " rand ports" : "203.0.113.88:41641", "Peer WAN", '<span class="pill ' + (p1 >= 0.25 ? 'ok' : 'warn') + '">COLLISION :47392</span>']);
        msg = "<b>Birthday Paradox Spray:</b> Hard side opens N=" + N + " random CGNAT pinholes; Easy side probes M=" + M + " random ports from its single EIM port -> P(hit) = " + (p1 * 100).toFixed(1) + "%.";
      } else {
        rowsA.push([":54110 (TLS/QUIC)", "198.18.0.5:54110", "Edge :443", '<span class="pill warn">RELAY ONLY</span>']);
        rowsB.push([":52900 (TLS/QUIC)", "203.0.113.88:52900", "Edge :443", '<span class="pill warn">RELAY ONLY</span>']);
        msg = mode === "RELAY_443" ? "<b>UDP Blocked:</b> Hole punch skipped; traffic stays on port :443 DERP or HTTP/3 MASQUE CONNECT-IP." : "<b>Hard + Hard CGNAT:</b> Every probe mutates both sides' 5-tuples (<0.5% hit). Session stays cleanly on nearest Anycast DERP.";
      }
    } else {
      if (p2pActive) {
        rowsA.push([":51820 (WG)", "198.18.0.5:60001", "203.0.113.88:*", '<span class="pill ok">DIRECT 4.1 ms</span>']);
        rowsB.push([":51820 (WG)", "203.0.113.88:*", "198.18.0.5:60001", '<span class="pill ok">DIRECT 4.1 ms</span>']);
        msg = "<b>Hitless Cutover Complete:</b> magicsock switches active endpoint to direct P2P UDP (4.1 ms RTT, zero TCP resets) with 25s conntrack keepalives.";
      } else {
        rowsA.push([":443 Relay", "198.18.0.5:54110", "Anycast Edge :443", '<span class="pill warn">DERP/MASQUE 38 ms</span>']);
        rowsB.push([":443 Relay", "203.0.113.88:52900", "Anycast Edge :443", '<span class="pill warn">DERP/MASQUE 38 ms</span>']);
        msg = "<b>Steady-State Encrypted Relay:</b> End-to-end encrypted WireGuard/QUIC payload transits Anycast :443 edge (~38 ms RTT); increase N/M or enable IPv6 for direct P2P.";
      }
    }

    el("stepBanner").innerHTML = msg;
    el("ctA").innerHTML = rowsA.map(function(r) { return "<tr><td>" + r.join("</td><td>") + "</td></tr>"; }).join("");
    el("ctB").innerHTML = rowsB.map(function(r) { return "<tr><td>" + r.join("</td><td>") + "</td></tr>"; }).join("");
  }

  window.setStep = function(s) { step = s; render(); };
  ["natA", "natB", "nSlider", "mSlider"].forEach(function(id) { el(id).addEventListener("input", render); });
  window.addEventListener("message", function(e) { if (e.data && e.data.type === "docs-host-theme") render(); });
  render();
</script>
</body>
</html>
```

