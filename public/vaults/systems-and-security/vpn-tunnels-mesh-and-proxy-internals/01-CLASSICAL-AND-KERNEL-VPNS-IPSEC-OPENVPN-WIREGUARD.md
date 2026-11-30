# Classical & Kernel VPN Protocols: IPsec/IKEv2, OpenVPN DCO & WireGuard Internals

> **Scope & Architectural Thesis**: Network tunneling protocols sit at the boundary between cryptographic state machines and high-throughput packet forwarding paths (内核数据平面). Over three decades, VPN engineering evolved from sprawling ASN.1-parsed negotiation suites (**IPsec/IKEv2**) and multi-context-switch TLS userland daemons (**Classic OpenVPN**) into auditable, cryptographically opinionated primitives (**WireGuard**) and Ring-0 Generic Netlink offloads (**Linux XFRM `esp4_offload`**, **`ovpn-dco`**). Understanding why packets stall, fragment, or saturate CPU cores requires tracing exact wire byte layouts, kernel policy lookups, and syscall boundaries.

<doc-cards>
<doc-card icon="shield" title="Cryptographic Opinionation">

Replacing ASN.1/X.509 parser sprawl and runtime cipher negotiation with fixed, versioned primitives (`Noise_IKpsk2`) eliminates downgrade attacks and collapses implementation size by two orders of magnitude (~4,000 LoC vs ~400,000 LoC).

</doc-card>
<doc-card icon="cpu" title="Zero-Switch Ring-0 Forwarding">

Moving symmetric AEAD encryption out of userspace `tun` read/write loops into kernel XFRM (`esp4_offload`), `ovpn-dco`, or `wg.ko` eliminates 4 user-kernel context switches per packet and unlocks NIC hardware crypto engines past 100 Gbps.

</doc-card>
<doc-card icon="globe" title="Stateless Roaming & NAT-T">

Modern mobile tunnels decouple peer identity from outer source IP:port tuples via IKEv2 MOBIKE (RFC 4555), OpenVPN 24-bit `P_DATA_V2` Peer-IDs, and WireGuard authenticated outer-endpoint roaming.

</doc-card>
<doc-card icon="bolt" title="Batched Userspace Offloads">

Where kernel modules are unavailable, modern userspace engines (`wireguard-go`, Tailscale) recover 10+ Gbps throughput by coalescing 64 segments per syscall via `UDP_GRO`, `UDP_GSO`, and `IFF_VNET_HDR` (`virtio_net_hdr`).

</doc-card>
</doc-cards>

---

## 1. Cipher Agility vs. Cryptographic Opinionation

Historically, enterprise VPN standards treated **cipher agility** (密码敏捷性)—the ability for two endpoints to dynamically negotiate encryption algorithms, integrity hashes, Diffie-Hellman groups, key lengths, and certificate formats on the fly—as a mandatory security feature. In practice, runtime negotiation proved to be one of the largest vulnerability surfaces in systems security.

When an initiator and responder exchange dozens of transform proposals before authenticating the channel, the pre-authentication parser must handle untrusted ASN.1 DER structures, X.509 certificate chains, PKCS#7 payloads, and fragmented handshake messages. Every historical downgrade class—from FREAK, Logjam, and Bleichenbacher padding oracles in TLS to weak DH group fallbacks and IKEv1 Aggressive Mode PSK离线爆破 in IPsec—stemmed from combinatorial state-machine complexity.

WireGuard inverted this paradigm through **cryptographic opinionation** (密码学固执设计): there is zero cipher negotiation. Every peer speaks a single fixed suite (`ChaCha20-Poly1305`, `Curve25519`, `BLAKE2s`, `SipHash24`, `HKDF`). If any primitive is ever weakened, the entire protocol increments its version number rather than negotiating fallback transforms at runtime.

| Architectural Dimension | IPsec (`strongSwan` + Linux XFRM) | OpenVPN (`openvpn` + `ovpn-dco`) | WireGuard (`wg.ko` / `wireguard-go`) |
| :--- | :--- | :--- | :--- |
| **Approximate Codebase Size** | ~400,000+ LoC (userspace IKE daemon + XFRM) | ~100,000+ LoC (+ OpenSSL / mbedTLS library) | ~4,000 LoC (auditable in a single afternoon) |
| **Control / Data Separation** | Strict split: IKEv2 (`charon` UDP `:500`/`:4500`) + ESP (Kernel XFRM) | Multiplexed single socket: `P_CONTROL_V1` (TLS) + `P_DATA_V2` (AEAD) | Unified UDP socket: Type 1–3 (`Noise_IKpsk2`) + Type 4 (`ChaCha20-Poly1305`) |
| **Cipher Negotiation Model** | Full transform negotiation (`SAi1`/`SAr1` proposals: AES-GCM, CBC, SHA2, ECP/MODP) | TLS 1.3 cipher negotiation + `NCP` (`data-ciphers AES-256-GCM:CHACHA20-POLY1305`) | Zero negotiation; fixed `Noise_IKpsk2_25519_ChaChaPoly_BLAKE2s` |
| **Pre-Auth Parser Surface** | ASN.1 DER, X.509 PKI, EAP state machines, vendor ID extensions | OpenSSL X.509/TLS record layer (`tls-crypt-v2` mitigates unauthenticated TLS) | Fixed-length 148-byte binary struct; Curve25519 + BLAKE2s MAC1 verification first |
| **Unauthenticated Probe Response** | Replies to `IKE_SA_INIT` (fingerprints endpoint via `nmap -sU -p 500`) | Replies to TLS `ClientHello` unless `tls-auth` / `tls-crypt` HMAC is configured | **0 bytes transmitted**; invalid `MAC1` packets silently dropped (stealth) |
| **Layering & Virtual Interface** | Policy-based XFRM hooks (`ip xfrm policy`) or route-based `xfrmi` L3 interface | L3 `tun` (IP routing 虚拟网卡) or L2 `tap` (Ethernet bridging) | Pure L3 virtual netdev (`wg0`) governed by **Cryptokey Routing** |
| **Peak Hardware Acceleration** | **100–400 Gbps** via SmartNIC / ConnectX inline `esp4_offload` | **10–40 Gbps** via AES-NI in kernel `ovpn-dco` (`~1.5 Gbps` in classic `tun`) | **15–50 Gbps** software SIMD (`AVX-512` ChaCha20); limited NIC inline silicon |

---

## 2. IPsec (Linux XFRM) & IKEv2 Internals (RFC 7296 / RFC 4303)

IPsec is not a single protocol; it is a bifurcated architecture separating userland key negotiation (**IKEv2**, RFC 7296) from kernel packet transformation (**ESP**, Encapsulating Security Payload, RFC 4303).

### Control Plane: IKEv2 2-RTT Handshake, NAT-T & MOBIKE

An IKEv2 daemon (such as `strongSwan`'s `charon` or `Libreswan`'s `pluto`) establishes two stacked Security Associations in **2 Round-Trip Times (4 messages)**:

1. **RTT 1 — `IKE_SA_INIT` (UDP `:500`)**: Initiator and responder exchange supported cryptographic proposals (`SAi1`/`SAr1`), ephemeral Diffie-Hellman public values (`KEi`/`KEr`), nonces (`Ni`/`Nr`), and **NAT Detection Notify payloads** (`NAT_DETECTION_SOURCE_IP` and `NAT_DETECTION_DESTINATION_IP`), which contain SHA-1 digests of `(SPI_i | SPI_r | IP | Port)`. If a middlebox translated the outer IP or port, the recomputed hash mismatches. Both peers immediately float subsequent traffic to **UDP `:4500`** (NAT Traversal / NAT-T, RFC 3948).
2. **RTT 2 — `IKE_AUTH` (UDP `:4500` if NATted, else `:500`)**: Encrypted and integrity-protected under keys derived from `SKEYSEED = prf(Ni | Nr, g^ir)`. Exchanges identities (`IDi`/`IDr`), X.509 certificates or EAP/PSK proofs (`AUTH`), traffic selectors (`TSi`/`TSr`), virtual IP configuration (`CP` payload for road-warrior IP assignment), and piggybacks creation of the first **Child SA** (the ESP data-plane keys).

Because both IKEv2 control messages and UDP-encapsulated ESP data packets share **UDP `:4500`** under NAT-T, the kernel socket demultiplexer (`UDP_ENCAP_ESPINUDP`) distinguishes them via the first 4 bytes after the UDP header:
- **IKEv2 Control Packet**: Prepends a **4-byte Non-ESP Marker (`0x00000000`)** immediately after the 8-byte UDP header. Because an ESP Security Parameter Index (`SPI`) is never zero (`0x00000001`–`0x000000FF` are reserved by IANA), the kernel punts packets starting with `0x00000000` up to the userspace socket owned by `charon`, while intercepting non-zero SPIs directly inside the kernel XFRM stack.
- **MOBIKE (RFC 4555)**: Enables hitless mobile roaming between Wi-Fi and cellular radios without tearing down Child SAs. When a client's IP changes, it sends an authenticated `INFORMATIONAL` exchange containing an `UPDATE_SA_ADDRESSES` notification alongside `COOKIE2` return-routability checks; `charon` then issues a Netlink `XFRM_MSG_UPDSA` / `XFRM_MSG_MIGRATE` message updating the outer tunnel endpoint in kernel space without rekeying ESP.

### Linux Kernel XFRM: SPD vs. SAD & Byte Layouts

Inside the Linux network stack (`net/xfrm/`), IPsec enforcement is split across two orthogonal kernel databases manipulated via `ip xfrm` Netlink messages (`NETLINK_XFRM`), historically distinct from standard `ip route` FIB tables (策略路由分离):

- **SPD (`ip xfrm policy` — Security Policy Database)**: Defines **what traffic must be protected and how**. Policies match 5-tuple selectors (`src`, `dst`, `proto`, `sport`, `dport`) across **three directions**: `out` (egress packets leaving local sockets or forwarded), `in` (ingress packets after decapsulation, verifying they actually arrived via IPsec rather than spoofed cleartext), and `fwd` (routed transit packets). Each policy binds a **template (`tmpl`)** specifying mode (`tunnel` vs `transport`), `reqid`, and protocol (`esp`).
- **SAD (`ip xfrm state` — Security Association Database)**: Stores **live unidirectional cryptographic state** keyed by `(dst_ip, SPI, proto)`. Contains the symmetric AEAD key (`rfc4106(gcm(aes))` with 128-bit key + 32-bit salt), anti-replay sliding bitmap (`replay-window 32` or ESN 64-bit Extended Sequence Numbers), `reqid` linking back to the SPD, and packet/byte hard lifetimes.

*(Note: Modern route-based IPsec deployments use **XFRM interfaces** (`ip link add ipsec0 type xfrm dev eth0 if_id 0x2a`), replacing sprawling per-subnet SPD selectors with clean BGP/OSPF routes over a virtual L3 interface matched via `if_id`.)*

```text
[1] IPsec Transport Mode (Host-to-Host: Original IP Header Preserved, No NAT-T)
+--------------------+------------------+---------------+--------------------+---------------+--------------+
| Orig IPv4 (20 B)   | ESP Header (8 B) | GCM IV (8 B)  | TCP/UDP + Payload  | ESP Pad + Hdr | ICV Tag      |
| proto = 50 (ESP)   | SPI (4B) Seq(4B) | Explicit Nonce| (Encrypted)        | PadLen|NxtHdr | (16 B GCM)   |
+--------------------+------------------+---------------+--------------------+---------------+--------------+
                     |<------- Authenticated (AAD) ---->|<----------- Encrypted ------------>|<-- Auth Tag ->

[2] IPsec Tunnel Mode + NAT-T UDP Encapsulation (Site-to-Site / Road-Warrior over UDP :4500)
+----------------+-------------+------------------+------------+--------------------+---------------+---------+
| Outer IPv4     | Outer UDP   | ESP Header (8 B) | GCM IV     | Inner IPv4 + L4    | ESP Pad + Hdr | ICV Tag |
| (20 B, proto17)| :4500 (8 B) | SPI != 0 | Seq   | (8 B)      | + Payload (Encr.)  | (2-5 B)       | (16 B)  |
+----------------+-------------+------------------+------------+--------------------+---------------+---------+
|<--- 28 B NAT-T Outer ------->|<------------------------ 34-37 B ESP AEAD Overhead ----------------------->|
(Total Tunnel + NAT-T IPv4 overhead: 62-65 B with RFC 4106 AES-GCM-16 4B alignment; up to 70-85 B for 16B AES-CBC)
```

### NIC Hardware ESP Offload (`esp4_offload` / `mlx5_core`)

IPsec's decisive advantage in hyperscale data centers and telco 5G N3/N6 backhaul is **Inline Hardware Crypto Offload** (`XFRM_OFFLOAD`). On NICs such as NVIDIA ConnectX-6 Dx / ConnectX-7 (`mlx5_core`) or Intel Columbiaville, configuring an SA with `ip xfrm state add ... offload dev eth0 dir out` programs the AES-GCM key and SPI directly into the NIC ASIC via `ndo_xfrm_add_state`.

During egress, the Linux kernel runs `esp4_offload.c` to push the ESP header and trailer while leaving the `sk_buff` payload **unencrypted in host DRAM**, passing `skb->sp` metadata in the TX descriptor ring. As DMA streams the packet across PCIe toward the Ethernet MAC, the NIC's inline AES-GCM pipeline encrypts the payload and computes the 16-byte ICV at **100–400 Gbps line rate** with near-zero host CPU cycles—while still permitting `tcpdump` on the host before NIC egress and preserving hardware TSO (TCP Segmentation Offload) across encrypted tunnels!

---

## 3. OpenVPN Dual-Channel Multiplexing & Data Channel Offload (`ovpn-dco`)

Classic OpenVPN gained ubiquity because it runs over a single configurable **UDP or TCP port** (even `TCP :443` through restrictive corporate HTTP proxies) and leverages standard X.509 PKI. Internally, OpenVPN multiplexes two completely separate protocols onto one outer 5-tuple using a **1-byte header**: `[5-bit Opcode | 3-bit Key-ID]`.

```text
OpenVPN P_DATA_V2 Wire Header (AEAD Mode: AES-256-GCM / ChaCha20-Poly1305)
 0                   1                   2                   3
 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|  Opcode |KeyID|              24-bit Peer-ID                   |  P_DATA_V2 = 0x09 << 3 (Bytes 0..3 of 8 B AAD)
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                     32-bit Packet-ID (Seq)                    |  Bytes 4..7 of 8 B AAD; XORed w/ 96-bit Salt IV
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                   128-bit AEAD Auth Tag (16 B)                |  GCM / Poly1305 Tag precedes Ciphertext
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|              Encrypted Inner IP Packet (Variable)             |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
```

- **Control Channel (`P_CONTROL_V1`, Opcode `0x04`)**: Carries a reliable, custom ACK-retransmitted TLS 1.2/1.3 stream over UDP. Performs X.509 mutual authentication, runs PAM/OIDC plugins, negotiates `NCP` (`Negotiable Crypto Parameters`), and derives symmetric AEAD keys via TLS Keying Material Exporters (RFC 5705). Wrapping the control channel with `--tls-crypt` or `--tls-crypt-v2` encrypts and authenticates the initial `P_CONTROL_HARD_RESET_CLIENT_V2` packet under a pre-shared key, blinding Deep Packet Inspection (DPI) middleboxes and dropping unauthenticated port scans.
- **Data Channel (`P_DATA_V2`, Opcode `0x09`)**: Carries actual inner user packets encrypted with `AES-256-GCM` or `ChaCha20-Poly1305` under the active 3-bit `Key-ID` (allowing seamless key rotation across IDs `1..7`). Crucially, `P_DATA_V2` embeds a **24-bit `Peer-ID`** in cleartext Authenticated Associated Data (AAD), enabling the server to identify a client and update its outer `sockaddr` immediately when the client roams across NAT gateways or cellular towers (**Float / Peer-ID Roaming**).

### Why Classic OpenVPN Bottlenecks: The 4-Context-Switch Tax

Historically, OpenVPN ran both control and data planes inside a **single-threaded userspace event loop** bridged to the kernel via `/dev/net/tun` (虚拟网卡字符设备). Every single packet traversing an OpenVPN gateway suffered **4 user-kernel ring transitions (`Ring 0 <-> Ring 3`)** and multiple memory copies, stalling a modern 3.5 GHz x86 core at **~800 Mbps to 1.5 Gbps**:

<doc-steps>
<doc-step title=" Classic OpenVPN Egress Path (4 Context Switches & 2 Socket/FD Copies)">

1. **Application `send()` -> `tun0` Queue**: User app writes to a TCP socket (`Ring 3 -> Ring 0`). Kernel TCP/IP stack builds an `sk_buff` and routes it into `tun0`'s character-device TX queue, waking the blocked `openvpn` process.
2. **Switch 1 & 2 — `read(tun_fd, buf, MTU)`**: `openvpn` wakes in `Ring 3`, invokes `read()` (`Ring 3 -> Ring 0`), copies the plaintext IP packet out of kernel `sk_buff` pages into a userspace heap buffer, and returns to `Ring 3`.
3. **Userspace AEAD Encryption**: `openvpn` calls OpenSSL `EVP_CipherUpdate` in `Ring 3` to prepend `P_DATA_V2` headers and AES-GCM encrypt the buffer (thrashing L1/L2 CPU instruction/data caches between kernel and userland, plus Spectre/KPTI page-table isolation penalties).
4. **Switch 3 & 4 — `sendto(udp_fd, enc_buf, len)`**: `openvpn` invokes `sendto()` (`Ring 3 -> Ring 0`), copying the encrypted buffer back into a fresh kernel `sk_buff`, traverses the outer UDP/IP routing stack, hands off to the NIC driver (`ndo_start_xmit`), and returns to `Ring 3`.

</doc-step>
<doc-step title=" OpenVPN Data Channel Offload (ovpn-dco — Zero Userspace Data Switches)">

Introduced in OpenVPN 2.6+ and upstreamed into the Linux kernel (`drivers/net/ovpn/`), **Data Channel Offload (`ovpn-dco`)** splits OpenVPN along the same architectural boundary as IPsec:

1. **Control Plane Stays in Userspace**: The `openvpn` daemon continues handling `P_CONTROL_V1` TLS handshakes, X.509 validation, `tls-crypt`, and OIDC MFA safely in `Ring 3`.
2. **Generic Netlink Key Installation (`OVPN_CMD_KEY_NEW`)**: Once TLS derives the `P_DATA_V2` AEAD keys and 24-bit `Peer-ID`, `openvpn` pushes them down into the `ovpn-dco` kernel module via Generic Netlink (`netlink` family `ovpn`).
3. **Pure Ring-0 Forwarding**: `ovpn-dco` registers a native kernel `net_device` (`tun0` without `/dev/net/tun` file-descriptor reads) and attaches a UDP encapsulation `sk_user_data` hook directly on the socket. Inner packets enter `ndo_start_xmit`, undergo multi-core parallel AES-NI / ChaCha20 encryption in-place inside `Ring 0`, and egress straight to the physical NIC. Only `P_CONTROL_V1` packets (a tiny trickle during hourly TLS rekeys) ever wake the userspace `openvpn` process—multiplying single-tunnel throughput from ~1.2 Gbps to **15–40 Gbps**.

</doc-step>
</doc-steps>

---

## 4. WireGuard Deep-Dive (`Noise_IKpsk2_25519_ChaChaPoly_BLAKE2s`)

Authored by Jason A. Donenfeld and merged into Linux 5.6 (`drivers/net/wireguard/`), WireGuard models a VPN not as a connection-oriented daemon, but as a stateless, connectionless **L3 network interface (`wg0`)** configured much like `ssh` authorized keys. Peers are identified strictly by **32-byte Curve25519 static public keys**.

### Exact Wire Frame Formats & Overhead Arithmetic

WireGuard defines only **four fixed-header message types** over UDP. Every multi-byte integer on the wire is **little-endian** (matching x86/ARM native byte order without `htonl()` swaps):

| Type | Name | Exact Size | Wire Fields & Cryptographic Composition |
| :--- | :--- | :--- | :--- |
| **`0x01`** | **Handshake Initiation** | **148 B** | `type(1) \| reserved(3) \| sender_idx(4) \| unenc_ephemeral(32) \| enc_static(48) \| enc_tai64n(28) \| mac1(16) \| mac2(16)` |
| **`0x02`** | **Handshake Response** | **92 B** | `type(1) \| reserved(3) \| sender_idx(4) \| receiver_idx(4) \| unenc_ephemeral(32) \| enc_empty(16) \| mac1(16) \| mac2(16)` |
| **`0x03`** | **Cookie Reply** | **64 B** | `type(1) \| reserved(3) \| receiver_idx(4) \| nonce(24) \| enc_cookie(32)` (`XChaCha20-Poly1305` stateless DoS challenge) |
| **`0x04`** | **Transport Data** | **32 B + Pad** | `type(1) \| reserved(3) \| receiver_idx(4) \| counter(8) \| enc_padded_packet(N + pad16) \| poly1305_tag(16)` |

Let us trace how `Noise_IKpsk2` achieves **1-RTT mutual authentication, identity hiding, replay defense, and DoS resilience**:

1. **Identity Hiding & 1-RTT Key Exchange (`IKpsk2`)**: In Type 1 (148 B), the initiator sends an unencrypted ephemeral Curve25519 key $E_i^{pub}$, then performs Diffie-Hellman $E_i^{priv} \times S_r^{pub}$ against the responder's known static public key to encrypt its own static public key $S_i^{pub}$ (`enc_static`, 32 B + 16 B Poly1305 tag = 48 B) and a 12-byte monotonic **TAI64N timestamp** (`enc_tai64n`, 12 B + 16 B tag = 28 B; prevents replay of captured Type 1 packets without responder state prior to seeing a newer timestamp per peer). Passive observers see only random-looking bytes and cannot identify either peer's static public key. Type 2 (92 B) mixes $E_r \times E_i$, $E_r \times S_i$, and an optional 256-bit Pre-Shared Key (`psk2` for post-quantum Grover resistance against "harvest now, decrypt later" attacks), deriving directional `ChaCha20-Poly1305` transport keys via `HKDF-BLAKE2s`.
2. **Stateless DoS Defense (`mac1` & `mac2` Cookie Mechanism)**: Computing Curve25519 scalar multiplication costs CPU cycles. Before touching Elliptic Curve math, a WireGuard responder verifies **`mac1 = BLAKE2s(HASH("mac1----" || S_r_pub), msg_up_to_mac1)`** (~nanoseconds).
   - **Stealth Against `nmap -sU`**: Any packet lacking a valid `mac1` proves the sender does not even know the server's Curve25519 public key! WireGuard **silently drops** the packet with **zero reply bytes**, making a WireGuard UDP port completely indistinguishable from a closed/filtered firewall port (`open|filtered`).
   - **Under CPU Flood (`mac2` + Type 3 Cookie Reply)**: If an attacker who *does* know $S_r^{pub}$ floods valid `mac1` Type 1 packets from spoofed source IPs, the responder enters "under load" mode and checks `mac2`. If `mac2` is zero or invalid, the responder allocates **zero state** and replies with a 64-byte **Type 3 Cookie Reply** encrypting $\tau = \text{BLAKE2s}_{R_m}(\text{src\_ip:port})$ (where secret $R_m$ rotates every 120 seconds). Only a client actually owning that return IP can decrypt $\tau$ and re-send Type 1 with `mac2 = BLAKE2s(cookie, msg_up_to_mac2)`, proving return routability before Curve25519 runs.
3. **Exact MTU & Transport Overhead**: A Type 4 Transport Data packet adds a **16-byte WireGuard header** (`type` + `receiver_idx` + 64-bit `counter`), zero-pads the inner IP packet length up to a **multiple of 16 bytes** for length-hiding alignment ($0\text{ B}$ added when $\text{len} \equiv 0 \pmod{16}$, e.g., $1420\text{ B}$ inner IPv6 MTU aligns to $1424\text{ B}$ only if capped below outer PMTU, whereas `wg-quick` reserves the full worst-case 80-byte IPv6 header budget), and appends a **16-byte Poly1305 tag**:

$$
\text{WG Overhead}_{\text{IPv4}} = 20\text{ B (IPv4)} + 8\text{ B (UDP)} + 16\text{ B (WG Hdr)} + 16\text{ B (Poly1305)} = 60\text{ B} \implies \text{MTU}_{\text{IPv4}} = 1500 - 60 = 1440\text{ B}
$$

$$
\text{WG Overhead}_{\text{IPv6}} = 40\text{ B (IPv6)} + 8\text{ B (UDP)} + 16\text{ B (WG Hdr)} + 16\text{ B (Poly1305)} = 80\text{ B} \implies \text{MTU}_{\text{IPv6}} = 1500 - 80 = 1420\text{ B}
$$

*(Because dual-stack tunnels carry WireGuard over both IPv4 and IPv6 endpoints seamlessly, `wg-quick` defaults interface MTU to **`1420` bytes** so neither outer family fragments.)*

### Cryptokey Routing, Forward Secrecy Timers & RFC 6479 Anti-Replay

WireGuard replaces IPsec's separate SPD and SAD with a unified primitive called **Cryptokey Routing** (密码路由绑定), backed by a compressed Longest-Prefix-Match **AllowedIPs Radix Trie** inside each `wg` interface:

- **Egress (`ndo_start_xmit`)**: Packet inner destination IP is looked up in the `AllowedIPs` radix trie $\to$ resolves `Peer P` $\to$ encrypts under `P`'s current symmetric session key $\to$ sends to `P`'s most recently authenticated outer `endpoint` (`IP:Port`).
- **Ingress (Reverse-Path Source Filter)**: Outer `receiver_idx` O(1) hash lookup $\to$ Poly1305 tag verification + **RFC 6479 `8128`-packet (`8192`-bit ring) sliding bitmap** anti-replay check in Linux 5.6+ and `wireguard-go` (expanded from `2048` bits in the 2017 whitepaper to absorb GSO bursts without costly per-packet bit-shifts) $\to$ updates `Peer P`'s outer `endpoint` if the source IP:Port changed (instant mobile roaming!) $\to$ checks that the decrypted **inner source IP** resolves back to **`Peer P`** in the `AllowedIPs` radix trie. If not, the packet is dropped immediately—enforcing strict cryptographic `rp_filter` without `iptables`.
- **Passive Zero-Config Key Rotation**: Ephemeral session keys are held strictly in RAM and automatically wiped on strict timers: **`REKEY_AFTER_TIME = 120s`** (or $2^{60}$ messages) triggers a background re-handshake when data is flowing; **`REJECT_AFTER_TIME = 180s`** hard-expires keys so stolen RAM snapshots cannot decrypt traffic older than 3 minutes. If a tunnel goes idle, WireGuard goes **completely silent** (0 keepalive packets unless `PersistentKeepalive = 25` is configured for stateful NAT pinholes 打洞保活), waking transparently on the next outbound data packet.

---

## 5. Pushing Userspace WireGuard Past 10 Gbps (`wireguard-go` & Tailscale)

On macOS (`utun`), iOS, Windows, FreeBSD, or unprivileged Linux containers where loading kernel `wg.ko` is impossible, mesh overlays such as **Tailscale** rely on **`wireguard-go`** in userspace. Naively reading and writing one 1420-byte packet per syscall hits the exact same 4-context-switch wall as Classic OpenVPN (~1.2 Gbps).

In 2022–2024, Tailscale and upstream Linux networking engineers broke past **10–13 Gbps in pure Go userspace** by amortizing syscall, scheduler, and Go garbage-collector overhead across **batches of up to 64 packets per syscall**:

1. **Ingress Socket Coalescing (`UDP_GRO` + `recvmmsg`)**: Enabling `setsockopt(fd, SOL_UDP, UDP_GRO, 1)` instructs the Linux UDP stack to coalesce bursts of incoming WireGuard UDP datagrams from the same flow into a single super-buffer up to 64 KB before waking `wireguard-go`.
2. **Parallel Worker Ring + `ChaCha20-Poly1305` SIMD**: `wireguard-go` slices the super-buffer into individual Type 4 frames, decrypts them in batches using `AVX2` / `AVX-512` / `ARMv8 Crypto` assembly, and re-coalesces sequential inner TCP segments belonging to the same 5-tuple.
3. **Zero-Split TUN Injection (`IFF_VNET_HDR` / `virtio_net_hdr` + `UDP_GSO`)**: By opening `/dev/net/tun` with `IFF_TUN | IFF_NO_PI | IFF_VNET_HDR`, `wireguard-go` prepends a 10-byte `struct virtio_net_hdr` (`VIRTIO_NET_HDR_GSO_TCPV4` / `TCPV6`) and writes a **single 64 KB TCP super-packet** into `tun0` in one `write()` syscall! Conversely, on egress, the kernel hands `wireguard-go` a 64 KB TSO super-segment from `tun0`; `wireguard-go` splits and encrypts 45 frames in userspace memory, then transmits all 45 encrypted WireGuard datagrams in **one single `sendmsg()` call** using `SOL_UDP` **`UDP_SEGMENT` (`UDP_GSO`)**, letting the NIC hardware segment them on the wire.

<doc-tabs>
<doc-tab title="Go Userspace Batching (UDP_GSO + IFF_VNET_HDR)">

```go
// Linux UDP_GSO +UDP_GRO + TUN virtio_net_hdr batching pattern (as used in wireguard-go / Tailscale)
package datapath

import (
	"encoding/binary"
	"syscall"
	"unsafe"
	"golang.org/x/sys/unix"
)

const (
	virtioNetHdrLen = 10
	maxBatchPkts    = 64
	wgSegmentSize   = 1420 + 32 // Inner MTU 1420 + 16B WG Hdr + 16B Poly1305 Tag = 1452B
)

// EnableOffloads activates UDP GRO on ingress socket and verifies TUN virtio_net_hdr support.
func EnableOffloads(udpFD int, tunName string) (int, error) {
	// 1. Coalesce incoming encrypted UDP packets in kernel before waking Go runtime
	if err := unix.SetsockoptInt(udpFD, unix.IPPROTO_UDP, unix.UDP_GRO, 1); err != nil {
		return -1, err
	}

	// 2. Open /dev/net/tun with IFF_VNET_HDR so kernel passes 64KB TCP TSO super-frames
	tunFD, err := unix.Open("/dev/net/tun", unix.O_RDWR|unix.O_CLOEXEC, 0)
	if err != nil {
		return -1, err
	}
	var ifr [unix.IFNAMSIZ + 64]byte
	copy(ifr[:unix.IFNAMSIZ], tunName)
	flags := uint16(unix.IFF_TUN | unix.IFF_NO_PI | unix.IFF_VNET_HDR)
	binary.LittleEndian.PutUint16(ifr[unix.IFNAMSIZ:unix.IFNAMSIZ+2], flags)

	if _, _, errno := syscall.Syscall(syscall.SYS_IOCTL, uintptr(tunFD), uintptr(unix.TUNSETIFF), uintptr(unsafe.Pointer(&ifr[0]))); errno != 0 {
		unix.Close(tunFD)
		return -1, errno
	}
	// Enable TUN->Userspace GSO (TUN_F_CSUM | TUN_F_TSO4 | TUN_F_TSO6)
	const tunOffloadFlags = 0x01 | 0x02 | 0x04
	_, _, _ = syscall.Syscall(syscall.SYS_IOCTL, uintptr(tunFD), uintptr(unix.TUNSETOFFLOAD), uintptr(tunOffloadFlags))
	return tunFD, nil
}

// SendCoalescedWG transmits up to 64 encrypted Type-4 frames in a SINGLE sendmsg() via UDP_SEGMENT.
func SendCoalescedWG(udpFD int, peerAddr *unix.SockaddrInet4, coalescedCiphertext []byte, gsoSize uint16) error {
	oob := make([]byte, unix.CmsgSpace(2))
	cmsg := (*unix.Cmsghdr)(unsafe.Pointer(&oob[0]))
	cmsg.Level = unix.SOL_UDP
	cmsg.Type = unix.UDP_SEGMENT // Kernel/NIC splits super-buffer into gsoSize UDP datagrams!
	cmsg.SetLen(unix.CmsgLen(2))
	binary.LittleEndian.PutUint16(oob[unix.CmsgLen(0):unix.CmsgLen(2)], gsoSize)

	return unix.Sendmsg(udpFD, coalescedCiphertext, oob, peerAddr, 0)
}
```

</doc-tab>
<doc-tab title="Kernel XFRM Hardware Offload & WireGuard Diagnostics">

```bash
# ==============================================================================
# 1. Inspect & Program Linux Kernel IPsec XFRM (Route-Based + NIC esp4_offload)
# ==============================================================================
# Create a clean route-based virtual XFRM L3 interface (if_id 42) bound to mlx5 NIC
ip link add ipsec0 type xfrm dev enp65s0f0np0 if_id 42
ip addr add 10.254.0.1/30 dev ipsec0
ip link set ipsec0 mtu 1438 up

# Inspect live Security Policy Database (SPD) and Security Association Database (SAD)
ip -s xfrm policy show
ip -s xfrm state show
# Look for: "crypto offload parameters: dev enp65s0f0np0 dir out" & zero replay-error drops
ethtool -S enp65s0f0np0 | grep -E 'tx_ipsec|rx_ipsec'

# ==============================================================================
# 2. Inspect WireGuard Cryptokey Routing, Handshake Timers & NAT-T Endpoints
# ==============================================================================
wg show wg0
# Verify exact 148B Type-1 / 92B Type-2 handshakes vs Type-4 data without decrypting
tcpdump -ni eth0 'udp port 51820' -vv -X -c 10

# Check OpenVPN Data Channel Offload (ovpn-dco) active kernel acceleration status
ip -d link show dev tun0   # Confirm link type "ovpn-dco" (NOT legacy tun character fd)
```

</doc-tab>
</doc-tabs>

---

## 6. Interactive Lab: WireGuard `Noise_IKpsk2`, Cryptokey Trie & Syscall Profiler

Use the interactive simulator below to step through four live wire scenarios (**1-RTT Authorized Handshake**, **Under-Load `MAC2` Cookie Challenge**, **Unauthorized `nmap -sU` Stealth Drop**, and **Hitless Mobile IP Roaming**), test Longest-Prefix-Match **Cryptokey Routing** with reverse-path source verification, and compare **context switches per Gbps** across all four kernel and userspace VPN architectures.

```html preview title="WireGuard Noise_IKpsk2 State Machine, Cryptokey Trie & Datapath Syscall Profiler"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  :root {
    --bg: var(--docs-bg, #ffffff);
    --fg: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, #cbd5e1);
    --accent: var(--docs-accent, #0ea5e9);
    --card: color-mix(in srgb, var(--bg) 93%, var(--fg) 7%);
    --ok: #10b981;
    --warn: #f59e0b;
    --err: #ef4444;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 16px; background: var(--bg); color: var(--fg);
    font: 13px/1.45 -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
  }
  h3 { margin: 0 0 4px; font-size: 15px; color: var(--head); }
  .sub { color: var(--muted); font-size: 12px; margin-bottom: 12px; }
  .modes { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  button {
    background: var(--card); color: var(--fg); border: 1px solid var(--border);
    border-radius: 6px; padding: 6px 10px; font-size: 12px; font-weight: 600;
    cursor: pointer; transition: all .15s ease;
  }
  button:hover { border-color: var(--accent); }
  button.active {
    background: color-mix(in srgb, var(--accent) 16%, var(--bg));
    border-color: var(--accent); color: var(--head);
  }
  .grid { display: grid; grid-template-columns: 1.25fr 1fr; gap: 12px; }
  @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
  .panel {
    background: var(--card); border: 1px solid var(--border);
    border-radius: 8px; padding: 12px;
  }
  .panel-title {
    font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: .05em; color: var(--muted); margin-bottom: 8px;
  }
  .frame {
    border-left: 3px solid var(--accent); background: var(--bg);
    border-radius: 5px; padding: 7px 9px; margin-bottom: 7px; font-size: 12px;
  }
  .frame.warn { border-left-color: var(--warn); }
  .frame.err { border-left-color: var(--err); }
  .frame.ok { border-left-color: var(--ok); }
  .fhead { display: flex; justify-content: space-between; font-weight: 700; color: var(--head); }
  .bytes { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--muted); margin-top: 3px; }
  .trie-row {
    display: flex; justify-content: space-between; align-items: center;
    padding: 5px 7px; border: 1px solid var(--border); border-radius: 5px;
    background: var(--bg); margin-bottom: 5px; font-family: ui-monospace, monospace; font-size: 11.5px;
  }
  .trie-row.match { border-color: var(--ok); background: color-mix(in srgb, var(--ok) 12%, var(--bg)); }
  .bar-wrap { margin-bottom: 8px; }
  .bar-lbl { display: flex; justify-content: space-between; font-size: 11.5px; margin-bottom: 3px; }
  .bar-track { height: 8px; background: var(--bg); border: 1px solid var(--border); border-radius: 99px; overflow: hidden; }
  .bar-fill { height: 100%; background: var(--accent); border-radius: 99px; transition: width .25s ease; }
  .ctrl-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: 12px; }
  input[type="range"] { flex: 1; accent-color: var(--accent); }
  select {
    background: var(--bg); color: var(--fg); border: 1px solid var(--border);
    border-radius: 5px; padding: 4px 6px; font-size: 12px; flex: 1;
  }
</style>
</head>
<body>
  <h3>WireGuard Protocol Trace, Cryptokey Routing &amp; Datapath Profiler</h3>
  <div class="sub">Inspect exact wire byte frames, AllowedIPs radix-trie RPF enforcement, and Ring-0 vs. batched Ring-3 syscall budgets.</div>

  <div class="modes" id="modeBtns"></div>

  <div class="grid">
    <div class="panel">
      <div class="panel-title" id="traceTitle">Wire Sequence &amp; State Machine</div>
      <div id="traceList"></div>
    </div>

    <div class="panel">
      <div class="panel-title">Cryptokey Routing Trie (Egress LPM + Ingress RPF)</div>
      <div class="ctrl-row">
        <span>Packet Check:</span>
        <select id="pktSelect"></select>
      </div>
      <div id="trieList"></div>
      <div id="rpfVerdict" class="bytes" style="margin-top:6px;font-weight:600;"></div>
    </div>
  </div>

  <div class="panel" style="margin-top:12px;">
    <div class="panel-title">Datapath Syscall &amp; Context-Switch Profiler (1420 B Inner Payload)</div>
    <div class="ctrl-row">
      <span>Target Tunnel Throughput: <strong id="gbpsVal">10</strong> Gbps</span>
      <input type="range" id="gbpsSlider" min="1" max="40" value="10">
    </div>
    <div id="barsContainer"></div>
  </div>

<script>
  var SCENARIOS = [
    {
      id: "handshake", label: "1. Authorized 1-RTT Handshake",
      steps: [
        { cls: "ok", dir: "Client (198.51.100.8:51820) -> Server", size: "148 B (Type 1: Initiation)",
          desc: "mac1 verified via BLAKE2s(Sr_pub) in ~80 ns. Decrypts enc_static (Si_pub) & TAI64N monotonic timestamp." },
        { cls: "ok", dir: "Server -> Client (198.51.100.8:51820)", size: "92 B (Type 2: Response)",
          desc: "Mixes Er*Ei, Er*Si, and 256-bit PSK2 via HKDF-BLAKE2s. Session keys armed (REKEY=120s, REJECT=180s)." },
        { cls: "ok", dir: "Client <-> Server Transport", size: "32 B WG + 1420 B Payload (1480 B IPv4)",
          desc: "Type 4 ChaCha20-Poly1305 frame. 60 B total IPv4 overhead (80 B IPv6). RFC 6479 8128-pkt replay window slides." }
      ]
    },
    {
      id: "cookie", label: "2. Under-Load Cookie Challenge (MAC2)",
      steps: [
        { cls: "warn", dir: "Client -> Busy Server (CPU Flood)", size: "148 B (Type 1: mac1 OK, mac2 = 0x00)",
          desc: "mac1 valid, but server queue is under DoS load. Skips Curve25519 scalar mult; allocates ZERO session RAM." },
        { cls: "warn", dir: "Server -> Client Return Routability", size: "64 B (Type 3: Cookie Reply)",
          desc: "XChaCha20-Poly1305 encrypts stateless cookie = BLAKE2s_Rm(198.51.100.8:51820). Rotating secret Rm (120s)." },
        { cls: "ok", dir: "Client -> Server Retry with MAC2", size: "148 B (Type 1: mac1 OK + mac2 OK)",
          desc: "Proves IP ownership in nanoseconds; prioritized ahead of unverified queue to complete 92 B Type 2 response." }
      ]
    },
    {
      id: "nmap", label: "3. Unauthorized nmap -sU Probe",
      steps: [
        { cls: "err", dir: "Scanner -> Server UDP :51820", size: "68 B Random / Malformed Probe",
          desc: "Scanner does not possess Server's 32-byte Curve25519 static public key. Length != 148/92/64 or mac1 mismatch." },
        { cls: "err", dir: "Kernel wg.ko Ingress Hook", size: "0 B Transmitted (Silent Stealth Drop)",
          desc: "No ICMP unreachable, no TLS alert, no IKE Notify. nmap reports port as open|filtered — full stealth." }
      ]
    },
    {
      id: "roam", label: "4. Mobile Wi-Fi -> 5G Roaming",
      steps: [
        { cls: "ok", dir: "Client Roams to 203.0.113.99:44102", size: "32 B WG + Data (Type 4, receiver_idx=0x7a12)",
          desc: "Client sends next Type 4 packet from new cellular NAT IP:Port without any re-handshake!" },
        { cls: "ok", dir: "Server Poly1305 + Replay Check", size: "0 RTT Endpoint Update",
          desc: "AEAD tag & counter #84921 verify. Server atomically updates Peer A outer endpoint -> 203.0.113.99:44102." }
      ]
    }
  ];

  var PEERS = [
    { prefix: "10.88.1.12/32", peer: "Peer A (Laptop: k9Qx...8F=)", ep: "203.0.113.99:44102" },
    { prefix: "10.88.2.0/24",  peer: "Peer B (Prod VPC: m3Lp...2A=)", ep: "198.51.100.40:51820" },
    { prefix: "0.0.0.0/0",     peer: "Peer C (Exit Node: z7Vw...9C=)", ep: "192.0.2.10:51820" }
  ];

  var PKT_TESTS = [
    { label: "Ingress from Peer A, Inner Src 10.88.1.12", matchIdx: 0, ok: true, msg: "PASS: Inner src 10.88.1.12 LPM matches Peer A -> Cryptokey RPF accepted." },
    { label: "Ingress from Peer A, Spoofed Src 10.88.2.55", matchIdx: 1, ok: false, msg: "DROP: Decrypted by Peer A, but 10.88.2.55 belongs to Peer B in trie! Spoof blocked." },
    { label: "Egress to 8.8.8.8 (Default Exit Route)", matchIdx: 2, ok: true, msg: "ROUTE: LPM falls through to 0.0.0.0/0 -> Encrypts with Peer C ChaCha20 key." }
  ];

  var ENGINES = [
    { name: "Classic OpenVPN (/dev/net/tun)", switchesPerPkt: 4.0, note: "4 ctx switches/pkt (stalls ~1.2 Gbps/core)" },
    { name: "wireguard-go + UDP_GSO/GRO (64x)", switchesPerPkt: 0.0625, note: "64-pkt virtio_net_hdr + UDP_SEGMENT batch" },
    { name: "Kernel wg.ko / ovpn-dco (Ring 0)", switchesPerPkt: 0.0, note: "0 userspace data switches (SIMD AES/ChaCha)" },
    { name: "Linux XFRM + NIC esp4_offload", switchesPerPkt: 0.0, note: "0 switches + inline ConnectX ASIC (100G+)" }
  ];

  var curScenario = 0, curTest = 0, curGbps = 10;

  function render() {
    var modeWrap = document.getElementById("modeBtns");
    modeWrap.innerHTML = "";
    SCENARIOS.forEach(function(s, idx) {
      var b = document.createElement("button");
      b.textContent = s.label;
      if (idx === curScenario) b.className = "active";
      b.onclick = function() { curScenario = idx; render(); };
      modeWrap.appendChild(b);
    });

    var sc = SCENARIOS[curScenario];
    var list = document.getElementById("traceList");
    list.innerHTML = "";
    sc.steps.forEach(function(st) {
      var d = document.createElement("div");
      d.className = "frame " + st.cls;
      d.innerHTML = '<div class="fhead"><span>' + st.dir + '</span><span>' + st.size + '</span></div>' +
                    '<div class="bytes">' + st.desc + '</div>';
      list.appendChild(d);
    });

    var sel = document.getElementById("pktSelect");
    if (!sel.options.length) {
      PKT_TESTS.forEach(function(t, i) {
        var o = document.createElement("option");
        o.value = i; o.textContent = t.label;
        sel.appendChild(o);
      });
      sel.onchange = function() { curTest = parseInt(sel.value, 10); render(); };
    }
    var trieWrap = document.getElementById("trieList");
    trieWrap.innerHTML = "";
    var activeTest = PKT_TESTS[curTest];
    PEERS.forEach(function(p, i) {
      var r = document.createElement("div");
      r.className = "trie-row" + (i === activeTest.matchIdx ? " match" : "");
      r.innerHTML = "<span><strong>" + p.prefix + "</strong> &rarr; " + p.peer + "</span><span>" + p.ep + "</span>";
      trieWrap.appendChild(r);
    });
    var v = document.getElementById("rpfVerdict");
    v.style.color = activeTest.ok ? "var(--ok)" : "var(--err)";
    v.textContent = activeTest.msg;

    document.getElementById("gbpsVal").textContent = curGbps;
    var pps = (curGbps * 1e9) / (1480 * 8); // packets/sec at 1480B outer wire frame
    var maxSw = pps * 4.0;
    var bars = document.getElementById("barsContainer");
    bars.innerHTML = "";
    ENGINES.forEach(function(e) {
      var swPerSec = pps * e.switchesPerPkt;
      var pct = e.switchesPerPkt === 0 ? 1.5 : Math.max(3, (swPerSec / maxSw) * 100);
      var fmt = swPerSec === 0 ? "0 Ring-3 transitions/s" : (swPerSec / 1e6).toFixed(2) + "M ctx-switches/s";
      var row = document.createElement("div");
      row.className = "bar-wrap";
      row.innerHTML = '<div class="bar-lbl"><span><strong>' + e.name + '</strong> (' + e.note + ')</span><span>' + fmt + '</span></div>' +
                      '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>';
      bars.appendChild(row);
    });
  }

  document.getElementById("gbpsSlider").oninput = function(e) {
    curGbps = parseInt(e.target.value, 10);
    render();
  };
  window.addEventListener("message", function(e) {
    if (e.data && e.data.type === "docs-host-theme") render();
  });
  render();
</script>
</body>
</html>
```

