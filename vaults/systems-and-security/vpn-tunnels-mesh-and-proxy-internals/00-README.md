# VPN, Virtual Tunneling & Programmable Proxy Architecture

## Why Virtualized Packet Engineering Matters

In everyday developer shorthand, "VPN" conflates three fundamentally different packet-switching machines spanning OSI Layers 2 through 7: kernel-resident **encrypted packet tunnels** (`WireGuard`, `IPsec`), **identity-aware peer-to-peer mesh overlays** (`Tailscale`, `Nebula`), and **programmable split-routing TUN proxy engines** (`sing-box`, `Clash Mihomo`, `Surge`). Treating these stacks as interchangeable black boxes breeds production incidents that baffle application engineers: `TCP SYN` handshakes succeed while `16 KiB` TLS records hang forever behind a silent `1420 B` Path MTU blackhole, a missing `0xca6c` socket mark (`fwmark`) traps a daemon into encrypting its own encrypted UDP packets at `100%` CPU, or tunneling TCP inside TCP collapses a `500 Mbps` WAN link to `3 Mbps` under `1.5%` packet loss. Mastering virtual NICs (`TUN/TAP 虚拟网卡`), kernel policy routing (`策略路由 Policy Routing`), and encapsulation congestion physics turns opaque connectivity bugs into deterministic wire-level invariants.

---

## 1. Taxonomy of What Programmers Call "VPNs"

Modern virtual networking software cleanly partitions into three architectural families based on **where inner transport state is terminated** and **how forwarding decisions are computed**:

1. **Family A — L2/L3 Encrypted Packet Tunnels (`IPsec/IKEv2`, `OpenVPN`, `WireGuard`, `Cloudflare WARP MASQUE`)**: Operates purely on raw Layer 3 IP packets (`TUN`) or Layer 2 Ethernet frames (`TAP`). Neither client nor gateway reconstructs inner TCP streams or parses TLS/HTTP headers. Forwarding is driven strictly by destination CIDR prefixes—such as Linux `XFRM` Security Policies in IPsec or **Cryptokey Routing** (`AllowedIPs` radix trie mapping `{CIDR -> Peer Curve25519 Public Key}`) in WireGuard.
2. **Family B — Identity-Aware Zero-Trust Mesh Overlays (`Tailscale` / `Headscale`, `NetBird`, `Nebula`, `ZeroTier`)**: Decouples an OIDC/SSO-authenticated **control plane** (coordinating node public keys, ephemeral NAT endpoints, and Fine-Grained ACL graphs) from a peer-to-peer **data plane** (`WireGuard` or Noise `IK`). Instead of tromboning East-West traffic through a central corporate concentrator, nodes punch direct UDP pinholes across symmetric/cone NATs via **STUN + ICE-lite + birthday-paradox probing**, falling back to encrypted relay servers (`DERP`) only while direct path discovery converges.
3. **Family C — Programmable L3-to-L7 Split-Routing TUN Engines (`sing-box`, `Clash Mihomo`, `Surge`, `Shadowrocket`, `Xray/VLESS`, `Hysteria 2`)**: Captures raw IP packets from a `TUN` interface (or Linux `nftables` `TPROXY` 透明代理 / 旁路由), **terminates** inner TCP/UDP sessions locally inside an in-process **userspace TCP/IP stack** (`gVisor netstack` or `lwIP`), recovers target domain names via **Fake-IP** (`RFC 2544` `198.18.0.0/15` synthetic DNS mapping) or TLS `ClientHello` SNI sniffing, evaluates a **DAG of split-routing rules** (`分流 Split-Tunneling` by domain suffix trie, GeoIP MMDB, BGP ASN, or process path/UID), and multiplexes outbound byte streams over Direct sockets, WireGuard, TLS/Reality, or HTTP/3 QUIC.

```mermaid
flowchart TB
  subgraph FamA["Family A: L2/L3 Packet Tunnel (WireGuard / IPsec / MASQUE)"]
    A1["App Socket (TCP/UDP)"] --> A2["Kernel FIB -> tun0 / wg0"]
    A2 --> A3["AEAD Seal Raw IP Packet (No L4 Termination)"]
    A3 --> A4["Single VPN Concentrator (UDP :51820 / :4500 / :443)"]
    A4 --> A5["Target Host / Corp Subnet"]
  end

  subgraph FamB["Family B: Zero-Trust P2P Mesh (Tailscale / NetBird / Nebula)"]
    B0["Control Plane (OIDC Keys + ACLs + Endpoints)"] -. "Signaling Only (No Payload)" .-> B2
    B1["App Socket (100.64.x.y)"] --> B2["Userspace/Kernel WireGuard + STUN/ICE Agent"]
    B2 -- "Direct UDP Hole-Punched P2P (90%+ Flows)" --> B4["Peer Node (100.64.z.w)"]
    B2 -. "Encrypted DERP TCP :443 Fallback" .-> B3["DERP Relay"] -.-> B4
  end

  subgraph FamC["Family C: Programmable Split-Routing TUN Engine (sing-box / Mihomo / Surge)"]
    C1["App Socket + Fake-IP DNS (198.18.x.y)"] --> C2["TUN Capture -> Userspace Netstack (gVisor / lwIP)"]
    C2 --> C3["Domain / SNI / GeoIP / ASN / Process Rule DAG"]
    C3 -- "DIRECT (Domestic / LAN)" --> C4["Physical NIC (eth0 / en0)"]
    C3 -- "PROXY (L4 Stream Multiplex)" --> C5["VLESS-TLS / Hysteria2 QUIC / Trojan Outbound"]
  end
```

---

## 2. End-to-End Packet Lifecycle Through a Virtual NIC

Tracing a single outbound `sendmsg()` call across the Ring 3 / Ring 0 boundary reveals how an operating system intercepts packets without application awareness—and why routing loops and MTU blackholes happen:

<doc-steps>
<doc-step title="1. Socket Syscall & Linux FIB Policy Routing (ip rule)">

When an application writes to a TCP/UDP socket, `ip_queue_xmit()` consults the Linux **Routing Policy Database (RPDB, `ip rule`)** before touching a Forwarding Information Base (FIB) trie. Legacy tunnels (`OpenVPN def1`) inject two `/1` routes (`0.0.0.0/1` and `128.0.0.0/1`) into table `main` to beat the `0.0.0.0/0` default gateway via Longest Prefix Match (LPM) without deleting it. Modern tools (`wg-quick`, `sing-box auto_route`) keep `main` untouched and install a dedicated table (`51820`): `ip rule add not fwmark 0xca6c table 51820` paired with `ip rule add table main suppress_prefixlength 0` so specific RFC 1918 LAN/Docker prefixes (`/16`, `/24`) in `main` still win before falling through to `0.0.0.0/0 dev wg0` in table `51820`.

</doc-step>
<doc-step title="2. Virtual NIC Capture (TUN/TAP, utun, WinTun, VpnService)">

A virtual NIC looks like a normal network interface to the kernel IP stack (`ip_output()`), except its "TX wire" is a memory queue drained by a VPN subsystem instead of PCIe DMA. On Linux, opening `/dev/net/tun` with `ioctl(TUNSETIFF)` in **`IFF_TUN | IFF_NO_PI`** mode delivers raw L3 IPv4/IPv6 headers (`0 B` framing overhead), whereas **`IFF_TAP`** emulates a full L2 Ethernet bridge (`+14 B` MAC header plus ARP/multicast chatter). Cross-platform equivalents enforce strict OS sandboxes: macOS/iOS **`utunN`** (`PF_SYSTEM` control socket prepending a `4 B` big-endian `AF_INET`/`AF_INET6` family header, capped at a brutal `15–50 MiB` Jetsam RAM limit inside iOS `NEPacketTunnelProvider` extensions), Windows **WinTun** (`NDIS 6` shared-memory ring buffers avoiding per-packet IRP syscalls), and Android **`VpnService`** (`ParcelFileDescriptor` backed by kernel `tun`).

</doc-step>
<doc-step title="3. Routing-Loop Prevention via fwmark / SO_MARK (0xca6c)">

Here lies the classic rite-of-passage bug in VPN engineering: once `0.0.0.0/0 -> tun0` is active, the VPN daemon's **own outer encrypted UDP/TCP packets** destined for the remote VPN server (`203.0.113.10:51820`) also match `0.0.0.0/0`! Without an explicit bypass, the outer packet routes right back into `tun0`, waking the daemon to encrypt its own ciphertext again in an infinite `Ring 3 <-> Ring 0` loop until packet size exceeds MTU and queues drop at `100%` CPU. Production stacks break this cycle by stamping outer sockets with **`setsockopt(SOL_SOCKET, SO_MARK, 0xca6c)`** on Linux (matched by `not fwmark 0xca6c`), **`IP_BOUND_IF` / `IPV6_BOUND_IF`** scoped routes on macOS, **`VpnService.protect(fd)`** (`netd` `fwmark`) on Android, or cgroupv2 `bpf_sock_addr` hooks.

</doc-step>
<doc-step title="4. Outer Encapsulation, AEAD Sealing & Inner MTU/TCPMSS Math">

The tunnel engine prepends outer transport/tunnel headers and seals the inner IP packet with an **AEAD cipher** (`ChaCha20-Poly1305` or `AES-256-GCM`). On a standard `1500 B` Ethernet/Wi-Fi underlay, dual-stack WireGuard reserves `40 B` (outer IPv6) + `8 B` (UDP) + `32 B` (`4 B` type + `4 B` `receiver_idx` + `8 B` counter + `16 B` Poly1305 tag) = **`80 B` overhead**, yielding **`MTU = 1420 B`** (`1440 B` over IPv4-only) and inner IPv4 **`TCP MSS = 1380 B`**. If an inner host sends a `1500 B` `DF=1` packet and intermediate firewalls drop `ICMP Type 3 Code 4` (`Fragmentation Needed`) or `ICMPv6 Packet Too Big`, large TLS/HTTP responses stall silently—making gateway **`TCPMSS` clamping** (`nftables maxseg size set rt mtu`) mandatory.

</doc-step>
<doc-step title="5. Decapsulation, Anti-Replay Bitmap, Cryptokey RPF & Injection">

On ingress, the peer looks up the session via outer `receiver_index` (or IPsec `SPI`), checks the packet's `64-bit` counter against an **RFC 6479 sliding-window bitmap** (`8128`-packet / `8192`-bit ring in Linux 5.6+ and `wireguard-go`, expanded from `2048` bits in the 2017 whitepaper) *before* mutating session state, and verifies the `16 B` AEAD authentication tag in constant time. Unauthenticated packets are dropped **silently with zero reply**, rendering the UDP port invisible to internet scanners and **active probing (`主动探测`)**. After decryption, **Cryptokey Reverse Path Filtering** verifies that the plaintext inner `src_ip` belongs to that specific peer's `AllowedIPs` (preventing a compromised peer from spoofing sibling tunnel IPs) before injecting the `sk_buff` into `netif_rx()` / `write(tun_fd)`.

</doc-step>
</doc-steps>

| Platform / Protocol | Virtual NIC Primitive | Loop-Prevention Mechanism | Standard Encap Overhead (`1500 B` Underlay) |
| :--- | :--- | :--- | :--- |
| **Linux + WireGuard** | `wireguard.ko` (`rtnl_link_ops`) or `/dev/net/tun` (`IFF_TUN \| IFF_NO_PI`) | `SO_MARK` (`fwmark 0xca6c`) + `ip rule not fwmark` | `60 B` (IPv4) / `80 B` (IPv6) -> **`1420 B` MTU** (`1380 B` MSS) |
| **Linux + IPsec XFRM** | `xfrmi` (`XFRM` interface) or policy-matched `sk_buff` | `XFRM` policy template exemption (`sport/dport 500,4500`) | `62–65 B` (IPv4 NAT-T `:4500` + ESP `AES-GCM-16`) / `74–77 B` (IPv6) -> **`1400 B` MTU** |
| **macOS / iOS (`NE`)** | `utunN` (`PF_SYSTEM` + `4 B` `AF_INET*` header; `50 MiB` iOS RAM cap) | `setsockopt(IP_BOUND_IF)` / `NWParameters.prohibitedInterfaceTypes` | Protocol overhead (`60–80 B`); `4 B` `utun` prefix stripped pre-wire |
| **Windows 10/11** | **WinTun** (`NDIS 6` 8 MiB shared-memory ring) / `wireguard-nt` | WFP (`FwpmFilterAdd0`) app/interface weight bypass | `60–80 B`; supports `UDP_SEND_MSG_SIZE` USO offload |
| **Android (`VpnService`)** | `VpnService.Builder.establish()` (`tun` fd via `netd`) | `VpnService.protect(socketFd)` (`fwmark` bypass bit) | Often `1280–1400 B` MTU to survive 4G/5G `CLAT` (`464XLAT`) `+20 B` |

---

## 3. Why TCP-over-TCP Melts Down Under Packet Loss

Tunneling raw Layer 3 IP packets inside an **outer reliable TCP connection** (`OpenVPN --proto tcp`, `ssh -w` TUN forwarding, or naive SSL-VPN TCP fallback) couples **two independent congestion-control and retransmission state machines** in series. Under `0%` laboratory loss it appears fine; once WAN packet loss hits $p \ge 1\%$, effective goodput collapses by `10x–50x` via **Dual-RTO Queuing Interference**:

1. **Cross-Flow Head-of-Line (HoL) Stall**: Suppose an outer TCP socket carries multiplexed IP packets from 20 inner flows. When outer segment `#100` drops on a lossy Wi-Fi or transoceanic link, segments `#101..#140` arrive intact at the receiver's NIC. Because outer TCP promises a strict in-order byte stream, the kernel holds `#101..#140` hostage inside `sk->out_of_order_queue`—withholding both unrelated inner flows *and* returning inner TCP `ACK`s from `tun0` for at least $1\text{–}2 \times \text{RTT}_{\text{out}}$ (or longer if the fast-retransmit itself drops).
2. **Inner RTO Premature Firing & Queue Poisoning**: Inner TCP tracks its own Jacobson/Karels retransmission timer $\text{RTO}_{\text{in}} = \text{SRTT}_{\text{in}} + 4 \cdot \text{RTTVAR}_{\text{in}}$. Because outer TCP normally masks minor jitter, $\text{RTTVAR}_{\text{in}}$ shrinks dangerously tight around $\text{SRTT}_{\text{in}} \approx \text{RTT}_{\text{out}}$. When an outer HoL stall exceeds $\text{RTO}_{\text{in}}$:

$$\Delta T_{\text{outer HoL stall}} > \text{SRTT}_{\text{in}} + 4 \cdot \text{RTTVAR}_{\text{in}} \implies W_{\text{inner cwnd}} \to 1\;\text{MSS}, \quad \text{Duplicate Inner Retransmits Queued!}$$

3. **Positive-Feedback Collapse**: Inner TCP declares a timeout, slashes `cwnd` to `1 MSS`, doubles $\text{RTO}_{\text{in}}$, and injects **duplicate retransmitted IP packets** into `tun0`—which get appended into the *already stalled* outer TCP send buffer right behind the original unacknowledged copies! When outer TCP finally recovers, the wire is flooded with redundant inner retransmissions, inflating bufferbloat RTT and triggering cascading outer/inner timeouts.

> [!IMPORTANT] Why UDP Tunnels, MASQUE (`RFC 9221`) & Userspace Netstack Proxies Avoid Meltdown
> - **Unreliable Outer Datagrams (`WireGuard`, `IPsec UDP :4500`, `OpenVPN UDP`)**: Outer UDP never blocks or retransmits. Packet `#100` drops; `#101..#140` decrypt immediately into `tun0`. Only the single inner TCP stream that lost `#100` runs RACK-TLP fast recovery.
> - **HTTP/3 QUIC `DATAGRAM` (`Cloudflare WARP MASQUE RFC 9484`, `Hysteria 2`)**: Uses TLS 1.3 + QUIC (`UDP :443`) to traverse UDP-hostile firewalls and survive Wi-Fi-to-5G IP roaming via `Connection ID`, while sending L3 packets inside **unreliable `DATAGRAM` frames (`RFC 9221`)** rather than reliable QUIC `STREAM`s—keeping loss recovery strictly single-layered!
> - **Userspace Netstack Termination (`sing-box` / `Mihomo` over TLS/VLESS/HTTP2)**: Why can Family C proxies use outer TCP/TLS without classic TCP-over-TCP meltdown? Because `gVisor netstack` **terminates** the app's inner TCP socket locally in RAM (`RTT < 0.1 ms`), ACKing inner segments immediately and forwarding **reconstructed L4 byte streams** (`TCP-to-Stream` translation, *not* `L3-TCP-packet-inside-TCP` encapsulation). Only single-socket HoL blocking remains—eliminated further when multiplexing over QUIC or `xtls-rprx-vision` / per-stream connections.

---

## 4. Build a Minimal Encrypted L3 VPN in ~85 Lines of Go

Nothing demystifies virtual tunneling faster than building a working, cryptographically authenticated, loop-free Layer 3 VPN from scratch. The two tabs below contain a complete Linux peer-to-peer VPN daemon (`XChaCha20-Poly1305` + `/dev/net/tun` + `SO_MARK` + WireGuard-style authenticated NAT roaming) and its exact `iproute2` policy-routing bring-up:

<doc-tabs>
<doc-tab title="1. Minimal Encrypted TUN Daemon in Go (~85 Lines)">

```go
// minivpn.go — Minimal L3 Encrypted VPN: /dev/net/tun + XChaCha20-Poly1305 + SO_MARK (0xca6c)
package main

import (
	"context"
	"crypto/rand"
	"encoding/binary"
	"encoding/hex"
	"flag"
	"log"
	"net"
	"net/netip"
	"os"
	"sync/atomic"
	"syscall"

	"golang.org/x/crypto/chacha20poly1305"
	"golang.org/x/sys/unix"
)

const fwMark = 0xca6c // 51820: matches `ip rule add not fwmark 0xca6c table 51820`

func must[T any](v T, err error) T {
	if err != nil {
		log.Fatal(err)
	}
	return v
}

func openTun(name string) *os.File {
	fd := must(unix.Open("/dev/net/tun", unix.O_RDWR|unix.O_CLOEXEC, 0))
	ifr := must(unix.NewIfreq(name))
	ifr.SetUint16(unix.IFF_TUN | unix.IFF_NO_PI) // Raw L3 IPv4/IPv6 packets, 0B extra header
	if err := unix.IoctlIfreq(fd, unix.TUNSETIFF, ifr); err != nil {
		log.Fatalf("TUNSETIFF: %v", err)
	}
	return os.NewFile(uintptr(fd), "/dev/net/tun")
}

func listenMarkedUDP(bind string) *net.UDPConn {
	lc := net.ListenConfig{
		Control: func(_, _ string, c syscall.RawConn) error {
			var sockErr error
			_ = c.Control(func(fd uintptr) {
				// Stamp outer encrypted UDP packets so kernel policy routing skips tun0!
				sockErr = unix.SetsockoptInt(int(fd), unix.SOL_SOCKET, unix.SO_MARK, fwMark)
			})
			return sockErr
		},
	}
	return must(lc.ListenPacket(context.Background(), "udp", bind)).(*net.UDPConn)
}

func main() {
	tunName := flag.String("tun", "tun0", "TUN interface name")
	bind := flag.String("bind", ":51820", "Outer UDP listen address")
	peerFlag := flag.String("peer", "", "Initial remote peer ip:port (optional on responder)")
	pskHex := flag.String("psk", "", "64-hex-char (32-byte) pre-shared key")
	flag.Parse()

	key := must(hex.DecodeString(*pskHex))
	aead := must(chacha20poly1305.NewX(key)) // 24B nonce: 16B random prefix + 64-bit counter
	tun, udpConn := openTun(*tunName), listenMarkedUDP(*bind)

	var peer atomic.Pointer[netip.AddrPort]
	if *peerFlag != "" {
		ap := netip.MustParseAddrPort(*peerFlag)
		peer.Store(&ap)
	}
	var bootPrefix [16]byte
	_, _ = rand.Read(bootPrefix[:])
	var txSeq atomic.Uint64

	// TX Loop: Kernel -> tun0 -> XChaCha20-Poly1305 Seal -> SO_MARK UDP -> Physical NIC
	go func() {
		pkt, wire := make([]byte, 2048), make([]byte, 24+2048+chacha20poly1305.Overhead)
		for {
			n := must(tun.Read(pkt))
			if dst := peer.Load(); dst != nil {
				copy(wire[:16], bootPrefix[:])
				binary.BigEndian.PutUint64(wire[16:24], txSeq.Add(1))
				sealed := aead.Seal(wire[:24], wire[:24], pkt[:n], nil)
				_, _ = udpConn.WriteToUDPAddrPort(sealed, *dst)
			}
		}
	}()

	// RX Loop: Physical NIC -> UDP -> AEAD Verify & Open -> Roaming Peer Update -> tun0
	rxBuf, plain := make([]byte, 2100), make([]byte, 2048)
	for {
		n, src, err := udpConn.ReadFromUDPAddrPort(rxBuf)
		if err != nil || n < 24+chacha20poly1305.Overhead {
			continue
		}
		if opened, err := aead.Open(plain[:0], rxBuf[:24], rxBuf[24:n], nil); err == nil {
			peer.Store(&src) // Authenticated NAT roaming: update endpoint ONLY after valid MAC
			_, _ = tun.Write(opened)
		}
	}
}
```

</doc-tab>
<doc-tab title="2. Loop-Free Policy Routing & TCPMSS Clamping (iproute2 / nftables)">

```bash
# 1. Generate a 32-byte key and start minivpn on Client (10.99.0.2/24) -> Gateway (203.0.113.10:51820)
PSK=$(openssl rand -hex 32)
sudo ./minivpn -tun tun0 -bind :51820 -peer 203.0.113.10:51820 -psk "$PSK" &

# 2. Assign overlay IP and set safe inner MTU:
#    1500B underlay - 40B IPv6 - 8B UDP - 24B XNonce - 16B Poly1305 Tag = 1412B!
sudo ip addr add 10.99.0.2/24 dev tun0
sudo ip link set dev tun0 mtu 1412 up

# 3. Install loop-free Policy Routing (identical in spirit to `wg-quick`):
#    - Unmarked packets (apps) consult table 51820 -> default route via tun0
#    - Packets marked 0xca6c (minivpn outer UDP) SKIP table 51820 -> hit `main` -> eth0!
#    - `suppress_prefixlength 0` preserves local LAN/Docker routes (/16, /24) in `main`!
sudo ip route add 0.0.0.0/0 dev tun0 table 51820
sudo ip rule add not fwmark 0xca6c table 51820
sudo ip rule add table main suppress_prefixlength 0

# 4. Critical Linux rp_filter sysctl when using fwmark policy routing:
#    Ensures Reverse Path Filtering validates inbound replies using the same fwmark table.
sudo sysctl -w net.ipv4.conf.all.src_valid_mark=1

# 5. On the VPN Exit Gateway (10.99.0.1/24): enable forwarding, NAT masquerade & TCPMSS clamping
sudo sysctl -w net.ipv4.ip_forward=1
sudo nft add table ip vpn_gw
sudo nft 'add chain ip vpn_gw forward { type filter hook forward priority 0; }'
sudo nft 'add rule ip vpn_gw forward tcp flags syn / syn,rst tcp option maxseg size set rt mtu'
sudo nft 'add chain ip vpn_gw postrouting { type nat hook postrouting priority srcnat; }'
sudo nft 'add rule ip vpn_gw postrouting ip saddr 10.99.0.0/24 oifname "eth0" masquerade'
```

> [!WARNING] Why Production WireGuard Still Adds Noise `IK` + Anti-Replay Over `minivpn.go`
> While `minivpn.go` provides genuine AEAD confidentiality and authenticity, a static pre-shared key lacks **Forward Secrecy (PFS)**: compromising `-psk` six months later decrypts captured pcaps retroactively. WireGuard replaces the static key with a 1-RTT **Noise `IKpsk2`** handshake (`Curve25519` ephemeral DH rotating session keys every `120 s`), adds an **RFC 6479 `8128`-packet (`8192`-bit ring) sliding replay bitmap**, and emits stateless `CookieReply` (`BLAKE2s`) packets under `SYN`-flood-style CPU exhaustion.

</doc-tab>
</doc-tabs>

---

## 5. Mainstream VPN & Proxy Stack Landscape Matrix (2026–2027)

| Stack & Ecosystem | Layer & Family | Kernel / Userspace Boundary | Crypto & Handshake | NAT Traversal & Roaming | DPI / Active-Probing Profile | 1-Core Goodput (`1500 B` / GSO) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **WireGuard** (`wireguard.ko` / `wireguard-go` / `gotatun`) | L3 Tunnel (Family A) | In-tree Linux kernel (`5.6+`) or userspace w/ `UDP_GSO` + `GRO` | Noise `IKpsk2`, `ChaCha20-Poly1305`, `BLAKE2s` (fixed suite) | Built-in authenticated UDP source roaming; stateless `25 s` keepalive | Fixed `4 B` header (`0x01..0x04`) trivial for DPI to fingerprint; silent to active probes | **`6–12+ Gbps`** (kernel / GSO-offloaded Go/Rust) |
| **IPsec / IKEv2** (`strongSwan` + Linux `XFRM`) | L3 Policy / `xfrmi` (Family A) | Userspace `charon` (`IKE UDP :500`) + Kernel `XFRM` + NIC crypto offload | `IKEv2` (`ECDH` / `ML-KEM` hybrid) + `ESP` `AES-256-GCM` (`AES-NI`) | `NAT-T` (`UDP :4500`) + `RFC 4555 MOBIKE` seamless IP mobility | Standardized `UDP :500/:4500` cleartext IKE headers; easily blocked on hostile Wi-Fi | **`10–40+ Gbps`** (with NIC inline `ESP` hardware offload) |
| **OpenVPN 2.6+** (`ovpn-dco` Data Channel Offload) | L2 `TAP` \| L3 `TUN` (Family A) | Legacy `tun <-> Ring 3` (`2x` ctx switch) vs modern **`ovpn-dco`** kernel module | TLS 1.3 control channel + `AES-256-GCM` / `ChaCha20-Poly1305` data | Static client float (`--float`); TCP `:443` fallback suffers meltdown | Distinct `P_CONTROL_HARD_RESET` opcode unless wrapped in `--tls-crypt-v2` | `~600 Mbps` (legacy Ring 3) -> **`5+ Gbps`** (`ovpn-dco`) |
| **Cisco AnyConnect / GlobalProtect** (`OpenConnect`) | L3 Enterprise SSL/DTLS (Family A) | Userspace `utun`/`tun` daemon; per-packet syscalls | HTTPS/TLS 1.3 auth (`SAML/SSO` + Posture) + **DTLS 1.2/1.3** data plane | Seamless DTLS -> TLS `:443` fallback on strict hotel/corp networks | Looks like HTTPS on `:443` initially, but VPN TLS banner/cert exposes enterprise gateway | `~1.0–2.5 Gbps` |
| **Tailscale / Headscale / NetBird** | L3 Zero-Trust Mesh (Family B) | Tuned userspace `wireguard-go` (`UDP_GSO`/`GRO` batching) + Netstack | Coord-distributed `Curve25519` keys + WireGuard Noise `IK` + WireGuard ACLs | **STUN + ICE + Birthday-Paradox NAT hole punching** + HTTPS `:443` `DERP` relay | Direct legs carry WireGuard UDP signature; `DERP` fallback rides TLS `:443` WebSockets | **`3–8 Gbps`** (with Linux `UDP_GSO` / `GRO` coalescing) |
| **Cloudflare WARP / Apple Private Relay** (`MASQUE`) | L3/L4 HTTP/3 Tunnel (Family A/B) | Userspace Rust/C++ QUIC (`quiche`) + `TUN` / OS network proxy | **TLS 1.3 + QUIC (`RFC 9000`)** + **`CONNECT-UDP` (`RFC 9298`)** / **`CONNECT-IP` (`RFC 9484`)** | Native **QUIC Connection ID** zero-RTT migration across Wi-Fi <-> 5G | Indistinguishable on wire from standard **HTTP/3 (`UDP :443`)** web traffic | `~2–5 Gbps` |
| **sing-box / Clash Mihomo / Surge / Xray / Hysteria 2** | L3-to-L7 Split Router (Family C) | `TUN` / `TPROXY` / `eBPF` -> **gVisor / lwIP netstack** -> Rule DAG | `VLESS` + **REALITY** (genuine site TLS 1.3), `Trojan`, `TUIC` / `Hysteria 2` QUIC | Brutal/BBR QUIC port-hopping (`Hysteria 2`), multi-outbound health failover | Engineered specifically against DPI & active probing (authentic Chrome `uTLS` JA4 + live SNI masquerade) | `~1.5–4.5 Gbps` (`system` stack faster than full `gVisor`) |

---

## 6. Interactive TUN Encapsulation, `fwmark` Loop & Meltdown Oscilloscope

Toggle between **WireGuard (`L3 UDP`)**, **TUN + gVisor Split-Proxy (`L4 Stream`)**, and **OpenVPN (`TCP-in-TCP`)**, disarm **`SO_MARK (0xca6c)`** to trigger a live self-encapsulation routing loop, and sweep **WAN Packet Loss (`0%–5%`)** and **Underlay MTU (`1280–1500 B`)** to inspect wire byte budgets and Dual-RTO collapse:

```html preview title="TUN Encapsulation, fwmark Loop Guard & TCP-over-TCP Meltdown Oscilloscope"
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
    margin: 0; padding: 0; background: var(--bg); color: var(--fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px; line-height: 1.4;
  }
  .frame { border: 1px solid var(--border); border-radius: 2px; background: var(--bg); overflow: hidden; }
  .titlebar {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 8px; padding: 7px 10px; border-bottom: 1px solid var(--border);
    background: var(--surface); font-size: 11px; letter-spacing: 0.03em;
  }
  .titlebar strong { color: var(--head); text-transform: uppercase; }
  .bit-ruler {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    border-bottom: 1px solid var(--border); font-size: 10.5px; color: var(--muted);
  }
  .bit-ruler div { padding: 4px 8px; border-right: 1px solid var(--border); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bit-ruler div:last-child { border-right: none; }
  .bit-ruler b { color: var(--accent); }
  .mode-strip {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 6px; padding: 6px 10px; border-bottom: 1px solid var(--border); background: var(--surface);
  }
  .btn-group { display: flex; gap: 4px; flex-wrap: wrap; }
  button {
    font-family: inherit; font-size: 10.5px; padding: 4px 8px;
    border: 1px solid var(--border); background: var(--bg); color: var(--fg); cursor: pointer;
  }
  button.active { border-color: var(--accent); color: var(--accent); font-weight: 700; background: var(--surface); }
  button.loop-err { border-color: var(--err); color: var(--err); font-weight: 700; }
  .controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); border-bottom: 1px solid var(--border); }
  .ctrl { padding: 7px 10px; border-right: 1px solid var(--border); }
  .ctrl:last-child { border-right: none; }
  .ctrl-head { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--muted); margin-bottom: 4px; }
  .ctrl-val { color: var(--head); font-weight: 700; }
  input[type="range"] { width: 100%; accent-color: var(--accent); margin: 0; cursor: pointer; }
  canvas { display: block; width: 100%; height: 248px; background: var(--bg); }
  .hex-foot {
    padding: 7px 10px; border-top: 1px solid var(--border); background: var(--surface);
    font-size: 10.5px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px;
  }
  .tag-ok { color: var(--ok); font-weight: 700; }
  .tag-warn { color: var(--warn); font-weight: 700; }
  .tag-err { color: var(--err); font-weight: 700; }
</style>
</head>
<body>
<div class="frame">
  <div class="titlebar">
    <strong>TEK/TUN-PROBE :: VIRTUAL NIC, FWMARK LOOP &amp; DUAL-RTO OSCILLOSCOPE</strong>
    <span id="stateBadge" class="tag-ok">[DATAPATH HEALTHY :: SINGLE CC LOOP]</span>
  </div>
  <div class="bit-ruler">
    <div>00..07 INNER MTU/MSS: <b id="rMtu">--</b></div>
    <div>08..15 ENCAP TAX: <b id="rTax">--</b></div>
    <div>16..23 GOODPUT (1G): <b id="rGood">--</b></div>
    <div>24..31 FWMARK/RTO: <b id="rLoop">--</b></div>
  </div>
  <div class="mode-strip">
    <div class="btn-group" id="archBtns">
      <button type="button" data-mode="wg" class="active">WIREGUARD (L3 UDP)</button>
      <button type="button" data-mode="tunproxy">TUN + gVISOR (L4 STREAM)</button>
      <button type="button" data-mode="tcp2tcp">OPENVPN (TCP-IN-TCP)</button>
    </div>
    <button type="button" id="markBtn" class="active">SO_MARK (0xca6c): ARMED</button>
  </div>
  <div class="controls">
    <div class="ctrl">
      <div class="ctrl-head"><span>WAN PACKET LOSS (p)</span><span class="ctrl-val" id="vLoss">0.0%</span></div>
      <input id="sLoss" type="range" min="0" max="5" step="0.5" value="0">
    </div>
    <div class="ctrl">
      <div class="ctrl-head"><span>UNDERLAY LINK MTU</span><span class="ctrl-val" id="vMtu">1500 B</span></div>
      <input id="sMtu" type="range" min="1280" max="1500" step="10" value="1500">
    </div>
  </div>
  <canvas id="scope" width="860" height="248"></canvas>
  <div class="hex-foot">
    <span id="traceTxt">FIB_TRACE :: ip rule not fwmark 0xca6c lookup 51820 -> wg0</span>
    <span id="hintTxt">Outer UDP bypasses tun0 cleanly via SO_MARK=0xca6c.</span>
  </div>
</div>
<script>
(function() {
  var st = { mode: 'wg', mark: true, loss: 0, mtu: 1500, t: 0, hist: [], loopDepth: 1 };
  var cv = document.getElementById('scope'), ctx = cv.getContext('2d');
  function cvVar(n, fb) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || fb; }

  function metrics() {
    var outerL3L4 = st.mode === 'tcp2tcp' ? 60 : 48; // IPv6(40)+TCP(20) vs IPv6(40)+UDP(8)
    var tunHdr = st.mode === 'wg' ? 32 : (st.mode === 'tunproxy' ? 29 : 37);
    var overhead = outerL3L4 + tunHdr;
    var innerMtu = st.mtu - overhead;
    var mss = innerMtu - 40;
    var effRatio = mss / st.mtu;
    var p = st.loss / 100;
    var good = effRatio;
    if (!st.mark) {
      good = 0;
    } else if (st.mode === 'wg') {
      good = effRatio * Math.max(0.28, 1 - p * 11.5);
    } else if (st.mode === 'tunproxy') {
      good = effRatio * 0.94 * Math.max(0.25, 1 - p * 13.0);
    } else {
      good = p === 0 ? effRatio * 0.92 : (p < 0.01 ? effRatio * 0.52 : effRatio * Math.max(0.035, 0.16 - p * 2.4));
    }
    return { outerL3L4: outerL3L4, tunHdr: tunHdr, overhead: overhead, innerMtu: innerMtu, mss: mss, good: Math.max(0, Math.min(1, good)), p: p };
  }

  function syncDom() {
    var m = metrics();
    document.getElementById('vLoss').textContent = st.loss.toFixed(1) + '%';
    document.getElementById('vMtu').textContent = st.mtu + ' B';
    document.getElementById('rMtu').textContent = m.innerMtu + 'B / ' + m.mss + 'B';
    document.getElementById('rTax').textContent = m.overhead + 'B (' + ((m.overhead / st.mtu) * 100).toFixed(1) + '%)';
    document.getElementById('rGood').textContent = Math.round(m.good * 1000) + ' Mbps';
    var badge = document.getElementById('stateBadge'), tr = document.getElementById('traceTxt'), hi = document.getElementById('hintTxt');
    if (!st.mark) {
      document.getElementById('rLoop').textContent = 'SELF-ENCAP LOOP!';
      badge.textContent = '[FATAL :: MISSING SO_MARK ROUTING LOOP]'; badge.className = 'tag-err';
      tr.textContent = 'FIB_TRACE :: daemon outer pkt mark=0x0 -> matches table 51820 -> loops into tun0!';
      hi.textContent = '100% CPU: VPN daemon infinitely re-encrypts its own outer packets until >MTU drop.';
    } else if (st.mode === 'tcp2tcp' && st.loss >= 1) {
      document.getElementById('rLoop').textContent = 'DUAL-RTO COLLAPSE';
      badge.textContent = '[MELTDOWN :: OUTER HoL > INNER RTO]'; badge.className = 'tag-err';
      tr.textContent = 'TCP_TRACE :: outer out_of_order_queue stalls inner ACKs -> cwnd_in=1 MSS + dup retransmits';
      hi.textContent = 'Switch tunnel carrier to UDP (WireGuard) or QUIC DATAGRAM (RFC 9221 MASQUE).';
    } else {
      document.getElementById('rLoop').textContent = st.mode === 'tunproxy' ? 'NETSTACK L4 TERM' : '0xca6c BYPASS OK';
      badge.textContent = st.loss > 0 ? '[DEGRADED :: SINGLE-LOOP RECOVERY]' : '[DATAPATH HEALTHY :: LINE RATE]';
      badge.className = st.loss >= 2 ? 'tag-warn' : 'tag-ok';
      tr.textContent = st.mode === 'tunproxy'
        ? 'NETSTACK :: tun0 -> gVisor local TCP ACK (<0.1ms) -> Rule DAG -> QUIC/TLS stream'
        : 'FIB_TRACE :: app skb (0x0) -> tun0 -> AEAD seal -> skb (0xca6c) -> main -> eth0';
      hi.textContent = 'Clamp gateway TCPMSS <= ' + m.mss + 'B to prevent silent PMTUD blackholes.';
    }
  }

  function draw() {
    var m = metrics();
    st.t = (st.t + 0.016) % 100;
    st.loopDepth = !st.mark ? ((Math.floor(st.t * 5) % 7) + 2) : 1;
    var inst = m.good;
    if (st.mark && st.mode === 'tcp2tcp' && st.loss >= 1) {
      var cyc = (st.t * (1.2 + st.loss * 0.35)) % 1;
      inst = cyc < 0.68 ? m.good * 0.18 : Math.min(0.45, m.good * 2.3);
    } else if (st.mark && st.loss > 0) {
      inst = m.good * (0.91 + 0.09 * Math.sin(st.t * 9));
    }
    st.hist.push(inst);
    if (st.hist.length > 180) st.hist.shift();

    var w = cv.width, h = cv.height;
    var bg = cvVar('--bg', '#fff'), fg = cvVar('--fg', '#0f172a'), mut = cvVar('--muted', '#64748b');
    var brd = cvVar('--border', '#cbd5e1'), acc = cvVar('--accent', '#0ea5e9'), grd = cvVar('--grid', 'rgba(148,163,184,0.18)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.font = '10px ui-monospace, monospace';

    // 1. Pipeline Stage Boxes
    var stages = ['APP SKB', 'FIB/ip rule', 'tun0 NIC', st.mode === 'tunproxy' ? 'gVisor+DAG' : 'VPN AEAD', 'fwmark Gate', 'eth0 WAN'];
    var bw = 112, bh = 30, gap = 28, startX = 24, y0 = 18;
    for (var i = 0; i < stages.length; i++) {
      var sx = startX + i * (bw + gap);
      ctx.strokeStyle = (!st.mark && (i === 2 || i === 3 || i === 4)) ? '#ef4444' : brd;
      ctx.strokeRect(sx, y0, bw, bh);
      ctx.fillStyle = fg; ctx.fillText(stages[i], sx + 10, y0 + 19);
      if (i < stages.length - 1) {
        ctx.strokeStyle = brd; ctx.beginPath(); ctx.moveTo(sx + bw, y0 + 15); ctx.lineTo(sx + bw + gap, y0 + 15); ctx.stroke();
      }
    }
    // Animated packets or Red Self-Encap Loop Arc
    for (var p = 0; p < 6; p++) {
      var prog = ((st.t * 0.55) + p / 6) % 1;
      var maxX = st.mark ? (startX + 5 * (bw + gap) + bw - 14) : (startX + 4 * (bw + gap) + 12);
      var px = startX + prog * (maxX - startX);
      ctx.fillStyle = px < startX + 3 * (bw + gap) ? acc : (st.mark ? '#10b981' : '#ef4444');
      ctx.fillRect(px, y0 + 9, 10, 12);
    }
    if (!st.mark) {
      var lx1 = startX + 4 * (bw + gap) + 20, lx2 = startX + 2 * (bw + gap) + 50;
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx1, y0 + bh); ctx.quadraticCurveTo((lx1 + lx2) / 2, y0 + 62, lx2, y0 + bh); ctx.stroke();
      ctx.lineWidth = 1; ctx.fillStyle = '#ef4444';
      ctx.fillText('LOOPBACK -> tun0 (ENCAP DEPTH ' + st.loopDepth + 'x -> DROP)', lx2 + 12, y0 + 58);
    }

    // 2. Proportional Outer MTU Byte-Budget Ruler
    var rx = 24, ry = 98, rw = (w - 48) * (st.mtu / 1500), rh = 18;
    var wOut = rw * (m.outerL3L4 / st.mtu), wTun = rw * (m.tunHdr / st.mtu), wIn = rw * (40 / st.mtu), wMss = rw - wOut - wTun - wIn;
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(rx, ry, wOut, rh);
    ctx.fillStyle = '#8b5cf6'; ctx.fillRect(rx + wOut, ry, wTun, rh);
    ctx.fillStyle = acc; ctx.fillRect(rx + wOut + wTun, ry, wIn, rh);
    ctx.fillStyle = '#10b981'; ctx.fillRect(rx + wOut + wTun + wIn, ry, wMss, rh);
    ctx.fillStyle = mut;
    ctx.fillText('BYTE BUDGET (' + st.mtu + 'B WIRE): [Outer L3/L4 ' + m.outerL3L4 + 'B] [Tunnel/AEAD ' + m.tunHdr + 'B] [Inner IP/TCP 40B] [TCP MSS Payload ' + m.mss + 'B]', rx, ry - 5);

    // 3. Goodput & Dual-RTO Oscilloscope
    var gx = 68, gy = 130, gw = w - 92, gh = 106;
    ctx.strokeStyle = brd; ctx.strokeRect(gx, gy, gw, gh);
    for (var g = 1; g < 4; g++) {
      var ly = gy + (gh * g) / 4;
      ctx.strokeStyle = grd; ctx.beginPath(); ctx.moveTo(gx, ly); ctx.lineTo(gx + gw, ly); ctx.stroke();
    }
    ctx.fillStyle = mut;
    ctx.fillText('1.0 Gbps', 12, gy + 10); ctx.fillText('500 Mbps', 12, gy + gh / 2 + 4); ctx.fillText('0 Mbps', 22, gy + gh);
    ctx.strokeStyle = (!st.mark || (st.mode === 'tcp2tcp' && st.loss >= 1)) ? '#ef4444' : acc;
    ctx.lineWidth = 2; ctx.beginPath();
    for (var k = 0; k < st.hist.length; k++) {
      var hx = gx + (k / 179) * gw, hy = gy + gh - st.hist[k] * gh;
      if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.stroke(); ctx.lineWidth = 1;
    requestAnimationFrame(draw);
  }

  document.getElementById('sLoss').addEventListener('input', function(e) { st.loss = Number(e.target.value); syncDom(); });
  document.getElementById('sMtu').addEventListener('input', function(e) { st.mtu = Number(e.target.value); syncDom(); });
  document.getElementById('markBtn').addEventListener('click', function(e) {
    st.mark = !st.mark;
    e.target.textContent = st.mark ? 'SO_MARK (0xca6c): ARMED' : 'SO_MARK: MISSING (LOOP!)';
    e.target.className = st.mark ? 'active' : 'loop-err';
    syncDom();
  });
  var btns = document.getElementById('archBtns').querySelectorAll('button');
  btns.forEach(function(b) {
    b.addEventListener('click', function() {
      btns.forEach(function(x) { x.classList.remove('active'); });
      b.classList.add('active'); st.mode = b.getAttribute('data-mode'); syncDom();
    });
  });
  window.addEventListener('message', function(e) { if (e.data && e.data.type === 'docs-host-theme') syncDom(); });
  syncDom(); requestAnimationFrame(draw);
})();
</script>
</body>
</html>
```

---

## 7. Complete Module Index & Architectural Curriculum

Each deep-dive module in this series dissects one architectural family from wire headers and cryptographic handshakes up through NAT hole-punching, userspace TCP/IP stacks, and cross-OS leak prevention:

<doc-cards cols="2">
<doc-card title="01 · Classical & Kernel VPNs: IPsec, OpenVPN & WireGuard" icon="shield" badge="L2/L3 Kernel" href="./01-CLASSICAL-AND-KERNEL-VPNS-IPSEC-OPENVPN-WIREGUARD.md">

`XFRM` Security Associations & `IKEv2` state machines, OpenVPN `ovpn-dco` kernel offload, and WireGuard's Noise `IKpsk2` handshake, Cryptokey Routing trie, and multi-core `GSO`/`GRO` queues.

</doc-card>
<doc-card title="02 · Zero-Trust Mesh VPNs, NAT Traversal & MASQUE" icon="globe" badge="Mesh & HTTP/3" href="./02-ZERO-TRUST-MESH-VPNS-TAILSCALE-NAT-TRAVERSAL-AND-MASQUE.md">

Tailscale/Headscale & Nebula control-vs-data plane split, STUN/ICE/birthday-paradox symmetric NAT hole-punching, `DERP` relays, and IETF MASQUE (`CONNECT-UDP` / `CONNECT-IP` over QUIC).

</doc-card>
<doc-card title="03 · Programmable TUN Proxies, Netstack, Fake-IP & DPI" icon="cpu" badge="L3-L7 Proxy" href="./03-PROGRAMMABLE-TUN-PROXIES-NETSTACK-FAKEIP-AND-DPI-EVASION.md">

How `sing-box`, `Clash Mihomo`, and `Surge` terminate L3 packets in `gVisor`/`lwIP`, `RFC 2544` Fake-IP DNS synthesis, Domain/ASN rule DAGs, `TPROXY` gateways, and TLS/QUIC censorship mechanics.

</doc-card>
<doc-card title="04 · Cross-Platform OS Integration, eBPF & Leak Prevention" icon="bolt" badge="OS & Security" href="./04-CROSS-PLATFORM-OS-INTEGRATION-EBPF-AND-LEAK-PREVENTION.md">

macOS `NEPacketTunnelProvider` `50 MiB` limits, Windows WFP/WinTun, Android `VpnService`, cgroupv2 `eBPF` per-process split-tunneling, `nftables` kill-switches, and DNS/IPv6/WebRTC/Vision/TunnelVision (`CVE-2024-3661`) defenses.

</doc-card>
</doc-cards>

> [!TIP] Companion Foundation: Kernel Transport & Overlay Physics
> For underlying `struct sk_buff` memory layout, BBRv3 pacing, TLS 1.3 `X25519MLKEM768` post-quantum handshakes, RFC 9000 QUIC stream multiplexing, and cloud VPC Geneve overlays, pair this series with **[Network Protocol Stack, QUIC & Cloud Packet Engineering](../network-stack-and-protocols/00-README.md)**.
