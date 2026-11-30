# Cross-Platform OS Kernel Hooks, eBPF/TPROXY Gateways & Leak-Proof Security

Shipping a cryptographic tunnel or user-space network stack is only half the engineering battle; binding that stack cleanly into five wildly divergent operating system kernels—without creating routing loops, blowing mobile memory ceilings, or leaking cleartext packets on untrusted Wi-Fi—is where production VPN and Zero-Trust clients succeed or fail. Every major OS exposes a distinct virtual network interface (虚拟网卡), routing table API, DNS resolver hierarchy, and firewall hook model.

---

## 1. Cross-Platform VPN Client Engineering Across 5 Operating Systems

While WireGuard, Tailscale, Sing-box, and Clash share core Go/Rust packet engines, their OS integration glue differs fundamentally across desktop and mobile kernels.

| OS Platform | Virtual NIC Primitive | Kernel-User Datapath | Routing Loop Prevention | Split-Tunnel & Kill-Switch Hook | Hardest Production Constraint |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Linux** | `/dev/net/tun` (`IFF_TUN \| IFF_NO_PI \| IFF_MULTI_QUEUE`) or `wireguard.ko` | `readv`/`writev` on TUN fd, or kernel NAPI gro/gso | `SO_MARK` (`fwmark`) + `ip rule` policy routing (`rtnetlink`), or physical `ip netns` | `nftables` `meta mark` / `cgroupv2` (`socket cgroupv2`) | Competing DNS managers (`systemd-resolved`, NetworkManager, `/etc/resolv.conf`) |
| **macOS** | `utun` via `NetworkExtension` (`NEPacketTunnelProvider`) or root `PF_SYSTEM` socket | `packetFlow.readPacketObjects()` / `utun` fd | `NECP` (Network Extension Control Policy) scoped socket binding | `NEPacketTunnelNetworkSettings` + `pf` (Packet Filter) anchor rules | System Extension notarization, MDM profiles & App Sandbox entitlements |
| **iOS** | `NEPacketTunnelProvider` (`NetworkExtension.framework`) | `NEPacketTunnelFlow` IPC batching over XPC/mach ports | Automatic NECP tunnel exclusion for provider's `NWTCPConnection` / `NWUDPSession` or scoped BSD socket | `includedRoutes` / `excludedRoutes` + iOS `onDemandRules` (`Disconnect` block) | **50 MiB Jetsam hard memory ceiling** on the Network Extension process |
| **Windows** | **WinTun** (Layer-3 NDIS Miniport) vs legacy TAP-Windows6 | Lockless shared-memory ring buffers (`WintunAllocateSendPacket`) | `IP_UNICAST_IF` interface binding + WFP callout/filter exclusion | **Windows Filtering Platform (WFP)** `FwpmFilterAdd0` (`FWPM_LAYER_ALE_AUTH_CONNECT_V4`) | NDIS driver signing (WHQL/EV), AV filter conflicts & SMHNR parallel DNS |
| **Android** | `VpnService.Builder.establish()` returning `ParcelFileDescriptor` | Blocking/non-blocking JNI `read()`/`write()` on TUN fd | `VpnService.protect(socketFd)` sets `netd` `fwmark` (`0x20000`) | `addAllowedApplication()` / `addDisallowedApplication()` + Android Always-On Lockdown | OEM battery killers, single active `VpnService` slot & no root `ioctl` access |

### Deep-Dive Across the 5 OS Datapaths

<doc-cards cols="1">
<doc-card icon="cpu" title="1. Linux: Multi-Queue TUN, systemd-resolved & Physical Network Namespace Confinement">

On Linux, high-throughput user-space daemons open `/dev/net/tun` with `IFF_TUN | IFF_NO_PI | IFF_MULTI_QUEUE` and `IFF_VNET_HDR`, attaching one TUN file descriptor per CPU core and leveraging `virtio_net_hdr` for Generic Segmentation Offload (GSO) and Generic Receive Offload (GRO)—coalescing 64 KiB TCP super-packets across a single syscall. Routes and `ip rule` entries are programmed atomically via `rtnetlink` (`RTM_NEWROUTE`, `RTM_NEWRULE`) using `fwmark` policy routing (策略路由). For leak-free DNS on modern distros, clients register the tunnel interface with `systemd-resolved` over D-Bus (`SetLinkDNS` + `SetLinkDomains([("~.", true)])`), where the `~.` routing domain acts as a catch-all wildcard directing all DNS lookups to the VPN's resolver rather than fighting over `/etc/resolv.conf`.

Even cleaner than `fwmark` is **WireGuard's cross-namespace socket persistence** (`ip netns`): when `wg0` is created inside `init_net` (the physical host namespace where `eth0`/`wlan0` reside) and then moved via `ip link set wg0 netns app_vault` into an isolated network namespace, the WireGuard kernel module **retains its outer UDP socket inside `init_net`**. Applications spawned inside `app_vault` see *only* `lo` and `wg0`—`eth0` and `wlan0` literally do not exist in their kernel network stack, making cleartext bypass mathematically impossible even if `wg0` crashes.

</doc-card>

<doc-card icon="bolt" title="2. macOS & iOS: NetworkExtension Sandbox & Surviving the 50 MiB iOS Jetsam Limit">

Apple mandates `NetworkExtension.framework` (`NEPacketTunnelProvider`) signed with the restricted `com.apple.developer.networking.networkextension` (`packet-tunnel-provider`) entitlement. The UI app runs in one process while the tunnel engine runs in a separate, tightly sandboxed background extension process communicating via `NETunnelProviderSession` IPC.

On **iOS**, the kernel's **Jetsam** memory killer enforces a brutal **50 MiB physical dirty-memory ceiling** (historically 15 MiB on older iOS releases) on `NEPacketTunnelProvider`. A naive Go runtime (`wireguard-go`, Sing-box, Tailscale) coupled with a user-space TCP/IP stack (`gVisor netstack`) will trigger `EXC_RESOURCE (HIGH_WATERMARK)` crashes within seconds of opening heavy BitTorrent or QUIC streams unless engineered defensively:
- **Pin Go's GC Target**: Set `debug.SetMemoryLimit(32 * 1024 * 1024)` (`GOMEMLIMIT=32MiB`) and `GOGC=20` so the garbage collector sweeps aggressively before touching 45 MiB RSS, paired with periodic `debug.FreeOSMemory()` (`madvise(MADV_FREE)`) on idle transitions.
- **Shrink gVisor Socket Buffers**: Clamp `netstack` TCP receive/send window maximums from multi-megabyte desktop defaults down to `64 KiB–128 KiB` per flow and cap concurrent NAT/UDP state-table entries (e.g., max 512 active flows with a 30-second idle UDP eviction timer).
- **Zero-Copy Packet Batching**: Read batches via `packetFlow.readPacketObjects` and recycle `[]byte` slabs through `sync.Pool` instead of allocating per-MTU slices on the heap.

</doc-card>

<doc-card icon="shield" title="3. Windows: WinTun Shared-Memory Rings & WFP Persistent Kill Switch">

Historically, OpenVPN relied on **TAP-Windows6**, an NDIS 6 Layer-2 Ethernet emulator that wrapped every IP packet in fake Ethernet headers, ran synthetic ARP state machines, and marshaled `IRP` I/O requests per packet—peaking around 300–400 Mbps. The WireGuard project replaced this with **WinTun**, a minimal Layer-3 NDIS Miniport driver exposing **pair-wise lockless shared-memory ring buffers** mapped directly into the user-space process's virtual address space. User-space writers append raw IPv4/IPv6 packets into the Tx ring and signal a kernel `KEVENT` only when the ring transitions from empty, pushing multi-gigabit throughput with minimal context-switch overhead.

For leak prevention and per-application split tunneling, production Windows clients bypass fragile route metrics and program the **Windows Filtering Platform (WFP)** kernel engine (`FwpmEngineOpen0`, `FwpmFilterAdd0`) at `FWPM_LAYER_ALE_AUTH_CONNECT_V4` and `_V6`:
- **Per-Executable Split Tunneling**: WFP natively matches `FWPM_CONDITION_ALE_APP_ID` (the canonical NT device path of the executable, e.g., `\Device\HarddiskVolume3\...\chrome.exe`), permitting the VPN service binary to egress on physical NICs while forcing or excluding specific apps cleanly.
- **Crash-Proof Boot/Persistent Sublayer**: By creating a WFP sublayer with `FWPM_SUBLAYER_FLAG_PERSISTENT` (plus `FWPM_FILTER_FLAG_BOOTTIME` filters), the block-all-except-WireGuard-endpoint rules survive VPN client crashes, BSODs, and pre-login Windows boot windows where user-space services have not yet initialized.

</doc-card>

<doc-card icon="globe" title="4. Android: VpnService ParcelFileDescriptor, protect(fd) & App UID Routing">

Unrooted Android apps cannot invoke `ioctl(TUNSETIFF)` or `ip rule`. Instead, `android.net.VpnService.Builder` configures virtual addresses, routes, DNS servers, and per-app UID filters (`addAllowedApplication(pkg)` / `addDisallowedApplication(pkg)`), then calls `establish()` to receive a `ParcelFileDescriptor` whose raw integer `fd` is passed over JNI to Rust/Go. Behind the scenes, Android's `ConnectivityService` and `netd` program UID-ranged `ip rule` tables (`uidrange`) in the Linux kernel. To prevent the VPN's own outer encrypted UDP/TCP socket from looping back into the TUN `fd`, the client *must* pass every outbound socket descriptor to **`VpnService.protect(socketFd)`** before `connect()`/`sendto()`—which instructs `netd` over a local UNIX control socket to stamp the socket with the system bypass `fwmark` (`protectedFromVpn` bit `0x20000` in AOSP `Fwmark.h`).

</doc-card>
</doc-cards>

---

## 2. Transparent Gateways & Sidecar Routers (旁路由 / K8s Mesh): REDIRECT vs TPROXY vs eBPF

When deploying a LAN transparent gateway (旁路由透明代理, e.g., an OpenWrt/Debian box acting as the default gateway for Apple TV, game consoles, and IoT devices) or a Kubernetes service-mesh node proxy, you are not originating traffic locally via a TUN card—you are intercepting transit packets whose source and destination IPs belong to *other* hosts, or hijacking local pod sockets without virtual NIC overhead.

### Why `DNAT`/`REDIRECT` Breaks UDP vs How `TPROXY` Preserves Headers

1. **Legacy `iptables REDIRECT` / `nftables redirect` (NAT Engine)**: Rewrites the packet's destination IP/port in-place (`dst=1.1.1.1:443 -> dst=127.0.0.1:7892`) inside Netfilter `conntrack`. For **TCP**, the user-space proxy recovers the pre-NAT destination via `getsockopt(fd, SOL_IP, SO_ORIGINAL_DST)`. For **UDP** (QUIC, gaming, DNS, WebRTC), connectionless `REDIRECT` is fundamentally crippled: `SO_ORIGINAL_DST` does not work on unconnected UDP listener sockets, and when the proxy replies from `127.0.0.1:7892`, source-address spoofing back to `1.1.1.1:443` for arbitrary multi-destination UDP sockets (`FullCone NAT`) breaks down.
2. **Linux `TPROXY` (`IP_TRANSPARENT` + Policy Routing)**: Intercepts both TCP and UDP in `prerouting` **without mutating a single byte of the IP or L4 header**. It works via a three-piece handshake between `nftables`, policy routing, and BSD socket options:
   - `nftables` matches transit packets in `prerouting`, executes `tproxy to :7893 meta mark set 0x1`, and associates the skb with the local listener socket while leaving `ip.daddr = 1.1.1.1`.
   - Policy routing (`ip rule add fwmark 0x1 lookup 100` + `ip route add local 0.0.0.0/0 dev lo table 100`) tricks the Linux FIB into delivering the foreign-destination packet (`1.1.1.1`) up the local input path (`lo`) instead of forwarding it out `eth0`.
   - The user-space proxy binds `:7893` with `setsockopt(SOL_IP, IP_TRANSPARENT, 1)` (and `IP_RECVORIGDSTADDR` / `IPV6_RECVORIGDSTADDR` for UDP `recvmsg` ancillary `cmsg` inspection), allowing it to `accept()` TCP connections and `recvmsg()`/`sendmsg()` UDP datagrams pretending to *be* `1.1.1.1:443` directly!

### Zero-TUN eBPF Socket Acceleration (`dae`, Cilium, Istio Ambient)

Even `TPROXY` and `TUN` still pay the tax of building full IP headers, traversing Netfilter hooks, and (for TUN) running a duplicate user-space TCP state machine (`gVisor`). Next-generation Linux transparent proxies (**`dae`**) and Kubernetes CNI/meshes (**Cilium** kube-proxy replacement, **Istio** cgroup mode) short-circuit the packet path entirely using **eBPF socket hooks**:
- **`BPF_PROG_TYPE_CGROUP_SOCK_ADDR` (`cgroup/connect4`, `cgroup/sendmsg4`)**: Fires right inside the `connect()` or `sendto()` syscall *before* the kernel allocates an ephemeral source port or constructs a `SYN` skb. The eBPF program records `(cookie/src -> real_dst)` inside a `BPF_MAP_TYPE_LRU_HASH` map and rewrites `ctx->user_ip4 = 127.0.0.1; ctx->user_port = bpf_htons(12345)` in-kernel.
- **`BPF_PROG_TYPE_SOCK_OPS` + `BPF_PROG_TYPE_SK_MSG` (`sk_msg_verdict`)**: Once two local sockets (application <-> local proxy) are established, `bpf_msg_redirect_hash()` splices payload bytes directly from one socket's send buffer into the peer socket's receive queue—bypassing TCP/IP framing, checksums, Netfilter, and loopback scheduling altogether.

<doc-tabs>
<doc-tab title="nftables Dual-Stack TPROXY">

```nft
#!/usr/sbin/nft -f
# Companion shell setup required once at boot:
#   ip rule add fwmark 0x1 table 100
#   ip route add local 0.0.0.0/0 dev lo table 100
#   ip -6 rule add fwmark 0x1 table 100
#   ip -6 route add local ::/0 dev lo table 100

table inet tproxy_gateway {
    set bypass_v4 {
        type ipv4_addr; flags interval;
        elements = { 0.0.0.0/8, 10.0.0.0/8, 100.64.0.0/10, 127.0.0.0/8,
                     169.254.0.0/16, 172.16.0.0/12, 192.168.0.0/16, 224.0.0.0/3 }
    }
    set bypass_v6 {
        type ipv6_addr; flags interval;
        elements = { ::1/128, fc00::/7, fe80::/10, ff00::/8 }
    }

    chain prerouting {
        type filter hook prerouting priority mangle; policy accept;

        # Fast-path already bound transparent sockets (socket-lookup optimization)
        meta l4proto { tcp, udp } socket transparent 1 meta mark set 0x1 accept

        # Skip local/private/multicast, gateway-local WAN addresses & proxy-marked packets (0xff)
        iifname != "lo" fib daddr type local return
        ip daddr @bypass_v4 return
        ip6 daddr @bypass_v6 return
        meta mark 0xff return

        # Intercept transit TCP & UDP without mutating IP headers
        meta l4proto { tcp, udp } tproxy ip to 127.0.0.1:7893 meta mark set 0x1 accept
        meta l4proto { tcp, udp } tproxy ip6 to [::1]:7893 meta mark set 0x1 accept
    }

    chain output {
        type route hook output priority mangle; policy accept;
        # Re-route host-originated traffic into prerouting unless sent by proxy (0xff) or IP_TRANSPARENT reply
        meta mark 0xff return
        meta l4proto { tcp, udp } socket transparent 1 return
        ip daddr @bypass_v4 return
        ip6 daddr @bypass_v6 return
        meta l4proto { tcp, udp } meta mark set 0x1
    }
}
```

</doc-tab>
<doc-tab title="eBPF cgroup/connect4 Hook (C)">

```c
// SPDX-License-Identifier: GPL-2.0
#include <linux/bpf.h>
#include <bpf/bpf_helpers.h>
#include <bpf/bpf_endian.h>

struct orig_dst {
    __be32 ip4;
    __be16 port;
    __u16  pad;
};

struct {
    __uint(type, BPF_MAP_TYPE_LRU_HASH);
    __uint(max_entries, 65536);
    __type(key, __u64);              // Client socket cookie from bpf_get_socket_cookie(ctx)
    __type(value, struct orig_dst);  // Bridged via SEC("sockops") ACTIVE_ESTABLISHED -> client 4-tuple map
} cookie_orig_dst SEC(".maps");

#define PROXY_SO_MARK 0xff
#define PROXY_PORT    7894

SEC("cgroup/connect4")
int cg_connect4_redirect(struct bpf_sock_addr *ctx) {
    // 1. Never intercept the proxy's own outbound connections (prevent loop)
    struct bpf_sock *sk = ctx->sk;
    if (sk && sk->mark == PROXY_SO_MARK)
        return 1;

    // 2. Ignore loopback (127.0.0.0/8)
    __u32 dst_host = bpf_ntohl(ctx->user_ip4);
    if ((dst_host >> 24) == 127)
        return 1;

    // 3. Persist real destination keyed by immutable kernel socket cookie
    __u64 cookie = bpf_get_socket_cookie(ctx);
    struct orig_dst orig = {
        .ip4  = ctx->user_ip4,
        .port = (__be16)ctx->user_port,
    };
    bpf_map_update_elem(&cookie_orig_dst, &cookie, &orig, BPF_ANY);

    // 4. Steer connect() syscall straight to local user-space proxy—zero TUN, zero NAT!
    ctx->user_ip4  = bpf_htonl(0x7f000001); // 127.0.0.1
    ctx->user_port = bpf_htons(PROXY_PORT);
    return 1;
}
char _license[] SEC("license") = "GPL";
```

</doc-tab>
<doc-tab title="Linux wg0 Physical ip netns">

```bash
#!/usr/bin/env bash
set -euo pipefail

# 1. Create wg0 in init_net (where physical wlan0/eth0 live!) so its UDP socket binds physical routing
ip link add wg0 type wireguard
wg setconf wg0 /etc/wireguard/wg0-crypt.conf

# 2. Create isolated network namespace and move ONLY wg0 inside it
#    CRITICAL: wg0's encrypted outer UDP socket stays anchored in init_net!
ip netns add vault
ip link set wg0 netns vault

# 3. Configure addresses & true 0.0.0.0/0 + ::/0 inside vault (wlan0 does NOT exist here)
ip -n vault link set lo up
ip -n vault addr add 10.66.66.2/32 dev wg0
ip -n vault -6 addr add fd42:66:66::2/128 dev wg0
ip -n vault link set wg0 up
ip -n vault route add default dev wg0
ip -n vault -6 route add default dev wg0

# 4. Bind namespace-scoped DNS (/etc/netns/vault/resolv.conf auto-bind-mounted by ip netns exec)
mkdir -p /etc/netns/vault
printf "nameserver 10.66.66.1\nnameserver fd42:66:66::1\n" > /etc/netns/vault/resolv.conf

# 5. Launch sensitive workload: physical NIC leak is structurally impossible!
ip netns exec vault sudo -u "${SUDO_USER:-$(id -un)}" curl -sS https://1.1.1.1/cdn-cgi/trace
```

</doc-tab>
</doc-tabs>

---

## 3. De-Anonymization Attacks & Leak Vectors (CVE-2024-3661 TunnelVision, IPv6, DNS, WebRTC)

A cryptographically sound ChaCha20-Poly1305 or TLS 1.3 tunnel offers zero anonymity if an untrusted coffee-shop or airport Wi-Fi access point can trick the host OS into routing packets around the virtual NIC. Routing-table precedence—not cipher strength—is the weakest link in modern VPN clients.

### Anatomy of CVE-2024-3661 ("TunnelVision"): Weaponizing RFC 3442 Option 121

Every POSIX and Windows IP stack selects outbound routes via **Longest Prefix Match (LPM)** before consulting administrative metrics:

$$\text{Selected Route}(d) = \arg\max_{r \in \text{FIB},\; d \in r.\text{prefix}} \operatorname{prefix\_len}(r)$$

To capture default traffic without deleting the user's original gateway route (`0.0.0.0/0 dev wlan0`), OpenVPN (`redirect-gateway def1`) installs two `/1` routes (`0.0.0.0/1` and `128.0.0.0/1` via `tun0`), relying on `/1 > /0`. Meanwhile, Linux `wg-quick` installs its default route in custom table `51820` and prepends two policy rules:

```text
32764:  from all lookup main suppress_prefixlength 0
32765:  not from all fwmark 0xca6c lookup 51820
```

Rule `32764` is meant to preserve local LAN reachability (`192.168.1.0/24 dev wlan0`, prefix length `24 > 0`) while ignoring the physical default gateway (`0.0.0.0/0 dev wlan0`, prefix length `0`).

<doc-cards cols="1">
<doc-card icon="warning" title="How Rogue DHCP Option 121 Defeats Both /1 Split Routes AND suppress_prefixlength 0">

**RFC 3442 DHCP Option 121 (Classless Static Routes)**—universally honored out-of-the-box by `dhclient`, `systemd-networkd`, `NetworkManager`, macOS, iOS, and Windows DHCP clients—allows any local Wi-Fi DHCP server to push arbitrary CIDR routes into the victim's `main` routing table on `wlan0`.

When a malicious AP responds to a standard DHCP renewal with four `/2` classless routes (`0.0.0.0/2`, `64.0.0.0/2`, `128.0.0.0/2`, `192.0.0.0/2 via 192.168.1.1 dev wlan0`):
1. **Against `/1` LPM VPNs (OpenVPN `def1`, naive TUN clients)**: Prefix length `/2` strictly beats `/1` ($2 > 1$). Every single IPv4 packet bypasses `tun0` and exits `wlan0` in cleartext directly into the attacker's sniffer—while the VPN UI still displays a green "Connected" badge!
2. **Against `wg-quick` (`suppress_prefixlength 0`)**: Because the injected routes have prefix length `2` ($2 > 0$), rule `32764` (`lookup main suppress_prefixlength 0`) **does not suppress them**! The kernel matches `0.0.0.0/2 dev wlan0` inside `main` and never even evaluates rule `32765` (`lookup 51820` -> `wg0`). Only strict firewall egress locking (`oifname "wg0"`), ignoring DHCP Option 121, or `ip netns` physical isolation stops TunnelVision.

</doc-card>
</doc-cards>

### Comprehensive De-Anonymization & Leak Matrix

| Leak Vector | Kernel / Application Root Cause | Attacker Trigger / Failure Mode | Architectural Remediation |
| :--- | :--- | :--- | :--- |
| **CVE-2024-3661 (TunnelVision)** | DHCP client installs RFC 3442 Option 121 routes (`/2`–`/32`) into `main` on `wlan0` | Rogue Wi-Fi AP pushes four `/2` routes covering `0.0.0.0/0` | Firewall Kill Switch locking non-`fwmark` egress strictly to `oifname "wg0"` + ignore DHCP Option 121 |
| **IPv6 Dual-Stack SLAAC Bypass** | VPN configures IPv4-only `0.0.0.0/0` while physical NIC accepts ICMPv6 Router Advertisements (RA) | Dual-stack sites (`AAAA` records) or rogue AP sending IPv6 RA route natively over `wlan0` | Route `::/0` (`2000::/3`) into `wg0` OR drop all non-loopback `ip6` output in `nftables`/WFP |
| **Windows SMHNR Parallel DNS** | Windows *Smart Multi-Homed Name Resolution* blasts UDP/53 queries across **all** active adapters simultaneously | Fastest reply wins; ISP/LAN Wi-Fi router logs every queried hostname in cleartext | Block UDP/TCP/53 + DoT/853 on all physical adapters via WFP (`FWPM_LAYER_ALE_AUTH_CONNECT_V4`) |
| **WebRTC ICE `srflx` / `host` Leak** | Browser `RTCPeerConnection` enumerates all OS NICs and sends STUN Binding Requests (打洞穿透) | JavaScript harvests RFC 1918 LAN IPs, IPv6 GUA addresses, or ISP WAN IP if STUN bypasses TUN | Enforce `force_webrtc_ip_handling_policy = disable_non_proxied_udp` + interface-locked firewall |
| **Daemon Crash / Boot Window** | User-space `wireguard-go` / Sing-box panics or OS boots NTP/telemetry before VPN starts | Kernel deletes `utun`/`tun0` routes automatically on fd close, failing **open** onto `wlan0` | Atomic persistent firewall table (`nftables.service` / WFP `BOOTTIME` + `PERSISTENT` sublayer) |

### Production Atomic `nftables` Dual-Stack Kill-Switch & Verification Playbook

Unlike legacy `iptables` scripts that flush tables first and add rules one-by-one (creating a multi-millisecond cleartext race window), `nft -f` compiles and swaps the entire `inet` ruleset in a single atomic kernel netlink transaction. By matching **outbound interface** (`oifname "wg0"`) and **WireGuard socket `fwmark` (`0xca6c`)** rather than destination prefixes, even a rogue `/32` DHCP Option 121 route on `wlan0` fails **closed** (`drop`) instead of leaking cleartext packets.

<doc-tabs>
<doc-tab title="Atomic nftables Kill Switch">

```nft
#!/usr/sbin/nft -f
# Load atomically via: sudo nft -f /etc/nftables.d/vpn-killswitch.nft
table inet vpn_killswitch
delete table inet vpn_killswitch

table inet vpn_killswitch {
    chain output {
        type filter hook output priority filter; policy drop;

        # 1. Always permit loopback & established/related kernel flows
        oifname "lo" accept
        ct state established,related accept

        # 2. Permit all traffic exiting inside the encrypted WireGuard tunnel
        oifname "wg0" accept

        # 3. Permit ONLY WireGuard's outer encrypted UDP socket (FwMark = 0xca6c) on physical NICs
        meta l4proto udp meta mark 0xca6c accept

        # 4. Permit minimal DHCPv4 lease renewal on physical Wi-Fi/Ethernet (no arbitrary Option 121 routing leaks!)
        ip daddr { 255.255.255.255, 192.168.0.0/16, 10.0.0.0/8, 172.16.0.0/12, 100.64.0.0/10 } \
            udp sport 68 udp dport 67 accept

        # 5. Permit essential link-local IPv6 Neighbor Discovery (NDP) for L2 gateway MAC resolution only
        ip6 saddr fe80::/10 ip6 daddr { fe80::/10, ff02::/16 } \
            icmpv6 type { nd-neighbor-solicit, nd-neighbor-advert, nd-router-solicit } accept

        # 6. Everything else (TunnelVision /2 hijacks, IPv6 GUA bypass, stray UDP/53 DNS) hits policy DROP
        counter drop
    }
}
```

</doc-tab>
<doc-tab title="CLI Leak Audit Playbook">

```bash
#!/usr/bin/env bash
set -euo pipefail

echo "=== [1] FIB Route Precedence Simulation (Normal vs Option 121 Target) ==="
ip route get 1.1.1.1
ip -6 route get 2606:4700:4700::1111

echo "=== [2] Physical NIC Cleartext Sniffer (Must show ZERO non-WireGuard packets!) ==="
# Replace wlan0 and 51820 with your physical NIC and WireGuard endpoint port
sudo timeout 8 tcpdump -ni wlan0 'not (udp port 51820 or arp or (udp port 67 or udp port 68))' &
SNIFF_PID=$!

# Trigger IPv4, IPv6, and direct UDP/53 probes concurrently
curl -4 -sS --max-time 4 https://1.1.1.1/cdn-cgi/trace | grep -E '^(ip|warp|loc)=' || true
curl -6 -sS --max-time 4 https://[2606:4700:4700::1111]/cdn-cgi/trace | grep -E '^(ip|warp)=' || true
dig +short +time=2 @9.9.9.9 whoami.akamai.net || true
wait "$SNIFF_PID" || true

echo "=== [3] systemd-resolved Catch-All Domain (~.) Verification ==="
resolvectl domain
resolvectl query example.com
```

</doc-tab>
</doc-tabs>

---

## 4. Interactive Auditor: CVE-2024-3661 TunnelVision & Kill-Switch Simulator

Toggle realistic hostile-network attack vectors against four progressive OS client defense architectures below to inspect live kernel **FIB Longest-Prefix-Match (LPM) route resolution**, **firewall verdict enforcement**, and whether packets exit safely inside `wg0`, fail closed (`DROP`), or leak in cleartext over `wlan0`.

```html preview title="CVE-2024-3661 TunnelVision Route-Hijack & Kill-Switch Security Auditor"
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
      --ok: #10b981;
      --warn: #f59e0b;
      --bad: #ef4444;
      --card: color-mix(in srgb, var(--fg) 4%, var(--bg));
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
      background: var(--bg); color: var(--fg); padding: 16px; line-height: 1.45;
    }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
    @media (max-width: 680px) { .grid { grid-template-columns: 1fr; } }
    .panel {
      border: 1px solid var(--border); border-radius: 10px;
      padding: 12px; background: var(--card);
    }
    .label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); margin-bottom: 8px; }
    .btn-col { display: flex; flex-direction: column; gap: 6px; }
    button.opt {
      display: flex; justify-content: space-between; align-items: center; text-align: left;
      padding: 8px 10px; border-radius: 7px; border: 1px solid var(--border);
      background: var(--bg); color: var(--fg); font-size: 12.5px; cursor: pointer; transition: 0.15s;
    }
    button.opt.active {
      border-color: var(--accent);
      background: color-mix(in srgb, var(--accent) 13%, var(--bg));
      font-weight: 600; color: var(--head);
    }
    .pill { font-size: 10.5px; font-family: ui-monospace, monospace; padding: 2px 6px; border-radius: 99px; border: 1px solid var(--border); color: var(--muted); }
    button.opt.active .pill { border-color: var(--accent); color: var(--accent); }
    .flow {
      border: 1px solid var(--border); border-radius: 10px; padding: 12px;
      margin-bottom: 12px; background: var(--bg);
    }
    .nodes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; align-items: stretch; margin-top: 8px; }
    @media (max-width: 640px) { .nodes { grid-template-columns: 1fr 1fr; } }
    .node {
      border: 1px solid var(--border); border-radius: 8px; padding: 9px;
      font-size: 12px; background: var(--card); display: flex; flex-direction: column; gap: 3px;
    }
    .node strong { color: var(--head); font-size: 12px; }
    .node code { font-family: ui-monospace, monospace; font-size: 11px; color: var(--accent); word-break: break-all; }
    .node.leak { border-color: var(--bad); background: color-mix(in srgb, var(--bad) 11%, var(--bg)); }
    .node.safe { border-color: var(--ok); background: color-mix(in srgb, var(--ok) 10%, var(--bg)); }
    .node.drop { border-color: var(--warn); background: color-mix(in srgb, var(--warn) 11%, var(--bg)); }
    .verdict {
      border-radius: 9px; padding: 11px 13px; border: 1px solid var(--border);
      display: flex; flex-direction: column; gap: 4px; font-size: 12.5px;
    }
    .verdict.safe { border-color: var(--ok); background: color-mix(in srgb, var(--ok) 9%, var(--bg)); }
    .verdict.drop { border-color: var(--warn); background: color-mix(in srgb, var(--warn) 9%, var(--bg)); }
    .verdict.leak { border-color: var(--bad); background: color-mix(in srgb, var(--bad) 10%, var(--bg)); }
    .verdict-title { font-weight: 700; font-size: 13.5px; color: var(--head); }
    .fib { font-family: ui-monospace, monospace; font-size: 11.5px; margin-top: 6px; padding: 7px 9px; border-radius: 6px; background: var(--bg); border: 1px dashed var(--border); }
  </style>
</head>
<body>
  <div class="grid">
    <div class="panel">
      <div class="label">1. Hostile Network Attack Vector (Select Multiple)</div>
      <div class="btn-col" id="attacks"></div>
    </div>
    <div class="panel">
      <div class="label">2. Client OS Defense Architecture</div>
      <div class="btn-col" id="defenses"></div>
    </div>
  </div>

  <div class="flow">
    <div class="label">Live Kernel FIB Resolution &amp; Egress Packet Path</div>
    <div class="nodes" id="nodes"></div>
    <div class="fib" id="fib"></div>
  </div>

  <div class="verdict" id="verdict"></div>

  <script>
    const ATTACKS = [
      { id: 'opt121', name: 'DHCP Option 121 (/2 Routes)', tag: 'CVE-2024-3661' },
      { id: 'ipv6ra', name: 'Rogue IPv6 Router Advertisement', tag: 'SLAAC ::/0' },
      { id: 'smhnr',  name: 'Parallel Split-DNS Probe', tag: 'UDP/53 wlan0' },
      { id: 'webrtc', name: 'WebRTC STUN NIC Enumeration', tag: 'ICE srflx' }
    ];
    const DEFENSES = [
      { id: 1, name: '1. Naive 0.0.0.0/1 + 128.0.0.0/1 Split', tag: 'LPM Only' },
      { id: 2, name: '2. wg-quick Policy Routing (table 51820)', tag: 'suppress /0' },
      { id: 3, name: '3. Atomic nftables / WFP Kill Switch', tag: 'oifname+mark' },
      { id: 4, name: '4. Linux Physical ip netns Vault', tag: 'Zero wlan0' }
    ];

    let activeAttacks = new Set(['opt121']);
    let activeDefense = 1;

    function evaluate() {
      const hasOpt121 = activeAttacks.has('opt121');
      const hasV6     = activeAttacks.has('ipv6ra');
      const hasDns    = activeAttacks.has('smhnr');
      const hasRtc    = activeAttacks.has('webrtc');

      if (activeDefense === 4) {
        return {
          state: 'safe',
          fibMatch: 'netns "vault" FIB: default dev wg0 (wlan0 absent from namespace kernel stack)',
          fwAction: 'N/A — Physical NIC unreachable inside app_vault',
          egress: 'Protected wg0 -> Outer UDP 0xca6c in init_net',
          title: 'AUDIT PASS — Mathematically Immune (Physical Namespace Confinement)',
          detail: 'Because wlan0 resides exclusively in init_net while applications execute inside netns "vault" seeing only lo and wg0, DHCP Option 121 routes on wlan0, IPv6 RAs, parallel DNS, and WebRTC interface scans cannot see or touch the physical Wi-Fi card.'
        };
      }

      const leaks = [];
      let fibMatch = activeDefense === 1
        ? 'main FIB: 0.0.0.0/1 dev tun0 (beats 0.0.0.0/0 dev wlan0)'
        : 'rule 32765: lookup 51820 -> default dev wg0';

      if (hasOpt121) {
        fibMatch = activeDefense === 1
          ? 'main FIB: 0.0.0.0/2 via 192.168.1.1 dev wlan0 (prefix /2 > /1 tun0!)'
          : 'rule 32764: lookup main suppress_prefixlength 0 -> MATCHES 0.0.0.0/2 dev wlan0 (/2 > 0)!';
        leaks.push('TunnelVision /2 route hijacks IPv4 FIB onto wlan0');
      }
      if (hasV6 && activeDefense === 1) {
        leaks.push('IPv6 AAAA traffic exits ::/0 on wlan0 (IPv4-only /1 tunnel)');
      }
      if (hasDns && activeDefense < 3) {
        leaks.push('Explicit interface-bound UDP/53 DNS query exits wlan0');
      }
      if (hasRtc && activeDefense < 3) {
        leaks.push('WebRTC STUN socket binds wlan0 IP directly, exposing WAN/LAN identity');
      }

      if (activeDefense === 3) {
        if (hasOpt121) {
          return {
            state: 'drop',
            fibMatch,
            fwAction: 'nftables output: oifname "wlan0" meta mark != 0xca6c -> DROP (Fail-Closed)',
            egress: 'BLOCKED at Netfilter Output (Zero Cleartext Bytes Sent)',
            title: 'AUDIT PASS (FAIL-CLOSED) — Kill Switch Blocked TunnelVision Route Hijack',
            detail: 'DHCP Option 121 tricked the kernel FIB into selecting wlan0 (/2 > 0), but the atomic nftables / WFP Kill Switch rejected the skb because oifname != "wg0" and fwmark != 0xca6c. No cleartext leaked; ignore DHCP Option 121 to restore tunnel connectivity.'
          };
        }
        return {
          state: 'safe',
          fibMatch: 'table 51820: default dev wg0 + ::/0 dev wg0',
          fwAction: 'nftables output: oifname "wg0" ACCEPT | stray wlan0 DNS/STUN/IPv6 DROP',
          egress: 'Encrypted ChaCha20-Poly1305 inside wg0',
          title: 'AUDIT PASS — Full Dual-Stack Tunnel + Atomic Egress Kill Switch',
          detail: 'All application TCP/UDP/DNS flows traverse wg0, while stray interface-bound DNS (SMHNR), WebRTC STUN probes on wlan0, and unencrypted IPv6 packets are deterministically dropped by the firewall.'
        };
      }

      if (leaks.length > 0) {
        return {
          state: 'leak',
          fibMatch,
          fwAction: 'NONE — No egress interface firewall lock configured!',
          egress: 'CLEARTEXT LEAK ON wlan0 -> Rogue Wi-Fi AP Sniffer!',
          title: 'CRITICAL LEAK DETECTED — Cleartext De-Anonymization on wlan0',
          detail: leaks.join(' • ') + '. Without an atomic oifname+fwmark firewall or ip netns isolation, routing precedence and multi-homed socket bindings silently bypass the VPN.'
        };
      }

      return {
        state: 'safe',
        fibMatch,
        fwAction: 'None (Relies purely on benign LAN routing table)',
        egress: 'Encrypted Tunnel (Fragile — Vulnerable if AP turns hostile)',
        title: 'CONDITIONAL PASS — Encrypted Under Benign DHCP Only',
        detail: 'Traffic currently enters the tunnel, but with zero firewall enforcement: toggle DHCP Option 121, Parallel DNS, or WebRTC above to watch cleartext packets bypass the tunnel.'
      };
    }

    function render() {
      const atkEl = document.getElementById('attacks');
      atkEl.innerHTML = ATTACKS.map(a => `
        <button class="opt ${activeAttacks.has(a.id) ? 'active' : ''}" data-atk="${a.id}">
          <span>${a.name}</span><span class="pill">${a.tag}</span>
        </button>`).join('');

      const defEl = document.getElementById('defenses');
      defEl.innerHTML = DEFENSES.map(d => `
        <button class="opt ${activeDefense === d.id ? 'active' : ''}" data-def="${d.id}">
          <span>${d.name}</span><span class="pill">${d.tag}</span>
        </button>`).join('');

      const res = evaluate();
      const cls = res.state;
      document.getElementById('nodes').innerHTML = `
        <div class="node"><strong>1. App Socket</strong><code>connect(1.1.1.1:443)</code><span>${activeAttacks.size || 0} active vector(s)</span></div>
        <div class="node"><strong>2. Kernel FIB LPM</strong><code>${activeDefense === 4 ? 'netns vault' : 'ip rule / main'}</code><span>Selects next-hop</span></div>
        <div class="node ${cls}"><strong>3. Firewall Hook</strong><code>${activeDefense >= 3 ? 'Enforced' : 'Unprotected'}</code><span>${res.fwAction}</span></div>
        <div class="node ${cls}"><strong>4. Physical Wire</strong><code>${cls === 'leak' ? 'wlan0 CLEARTEXT' : cls === 'drop' ? 'DROPPED' : 'wg0 ENCRYPTED'}</code><span>${res.egress}</span></div>
      `;
      document.getElementById('fib').textContent = 'Resolved Route: ' + res.fibMatch;

      const vEl = document.getElementById('verdict');
      vEl.className = 'verdict ' + cls;
      vEl.innerHTML = `<div class="verdict-title">${res.title}</div><div>${res.detail}</div>`;

      atkEl.querySelectorAll('button').forEach(b => b.onclick = () => {
        const id = b.dataset.atk;
        activeAttacks.has(id) ? activeAttacks.delete(id) : activeAttacks.add(id);
        render();
      });
      defEl.querySelectorAll('button').forEach(b => b.onclick = () => {
        activeDefense = Number(b.dataset.def);
        render();
      });
    }

    window.addEventListener('message', function(e) {
      if (e.data && e.data.type === 'docs-host-theme') render();
    });
    render();
  </script>
</body>
</html>
```

