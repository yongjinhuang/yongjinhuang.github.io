# Zero-Port-Forward Networking, Split-Horizon DNS & Automatic TLS

A self-hosted personal cloud fails the moment its networking layer forces a false choice between **convenience** (opening router ports `80/443` and praying) and **usability** (typing raw IP addresses like `http://192.168.20.20:2283` and clicking through browser TLS warnings). Both paths collapse under real-world household and travel constraints.

Production-grade personal infrastructure enforces four non-negotiable network invariants:

1. **Zero Open Inbound WAN Ports**: Your residential firewall drops 100% of unsolicited ingress traffic. Your home IPv4/IPv6 address presents zero attack surface to internet-wide scanners.
2. **Encrypted Mesh Overlay**: Remote devices reach internal services over a peer-to-peer WireGuard mesh (Tailscale or self-hosted Headscale) that punches through ISP CGNAT without manual router configuration.
3. **Public-CA Wildcard TLS Over Private IPs**: Every internal web UI, API, and mobile app endpoint (`https://photos.home.example.com`, `https://vault.home.example.com`) terminates valid, auto-renewing Let's Encrypt HTTPS via `DNS-01` challenges—with zero custom root CAs installed on family phones.
4. **Deterministic Split-Horizon DNS & VLAN Isolation**: The exact same domain resolves directly to a local RFC 1918 IP at 1–10 Gbps while on home Wi-Fi (surviving ISP outages) and transparently routes over WireGuard while roaming—while untrusted IoT cameras and guest devices remain strictly jailed on non-routable VLANs.

---

## 1. The Golden Rule: Zero Open WAN Ports

For twenty years, homelab tutorials began with the same ritual: log into your consumer router, configure Dynamic DNS (`DDNS`), and forward WAN TCP ports `80` and `443` to a reverse proxy. In modern residential networking, port forwarding is not merely insecure—it is structurally broken across four distinct failure planes.

### Why Residential Port Forwarding Fails

- **ISP CGNAT (`RFC 6598`, `100.64.0.0/10`)**: Exhaustion of the global IPv4 address pool has pushed fiber, cable, Starlink, and 5G home ISPs to place residential subscribers behind Carrier-Grade NAT. Your router's WAN interface receives a shared non-routable IP (`100.64.x.x`), while dozens of households share one public egress IPv4 address. Inbound port forwarding rules configured on your home router never receive a single packet because the ISP's upstream NAT gateway drops unsolicited inbound connections before they reach your modem.
- **Upstream Residential Port Blocking**: Even when an ISP assigns a public IPv4 address, residential service agreements frequently drop ingress `TCP/80`, `TCP/443`, `TCP/25`, and `TCP/445` at the Broadband Network Gateway (BNG) to enforce upsells to business-tier static IP plans and suppress residential spam/botnet hosting.
- **Automated Botnet Scanning & Zero-Day Velocity**: Internet-wide scanners (`Masscan`, `ZMap`, `Shodan`, `Censys`) sweep the entire IPv4 space in minutes. Exposing a self-hosted application directly to WAN means every authentication bypass, deserialization bug, or path-traversal CVE in an upstream open-source project becomes an immediate emergency. Unlike an enterprise SOC, you do not have 24/7 WAF tuning or on-call patch rotation; an unpatched service exposed on `443/tcp` is compromised in hours.
- **Dynamic IP Churn & IPv6 Prefix Instability**: Residential PPPoE and DHCP leases rotate unpredictably after router reboots or ISP maintenance windows. DDNS updates lag behind DNS caching TTLs, breaking active mobile sync sessions (Immich background uploads, CalDAV, Bitwarden sync). Even IPv6 is rarely static on residential lines; ISPs routinely rotate delegated `/56` or `/60` prefixes, invalidating hardcoded AAAA records and static firewall allowlists.

### Architectural Comparison of Ingress Patterns

Choosing the right ingress pattern depends on whether a service is **private** (only for you and household members) or **public** (shared with unauthenticated external visitors, webhooks, or OAuth callbacks).

| Dimension | Residential Port Forwarding (`80/443`) | Cloudflare Tunnel (`cloudflared`) | Tailscale / WireGuard Mesh | Self-Managed VPS Reverse Proxy (`WG/FRP` + Caddy) |
| :--- | :--- | :--- | :--- | :--- |
| **Inbound WAN Ports Required** | Yes (`80`, `443` exposed) | **Zero** (outbound QUIC/HTTP2 tunnel) | **Zero** (outbound UDP hole-punching) | **Zero** at home (`443` open on VPS only) |
| **Works Behind ISP CGNAT** | No (fails completely) | Yes | Yes (direct P2P or DERP relay) | Yes (home initiates outbound tunnel to VPS) |
| **TLS Termination & Privacy** | Home proxy (End-to-End) | **Cloudflare Edge** (MITM decryption at L7) | **Home proxy** (True End-to-End WireGuard + TLS) | VPS proxy (or TCP SNI passthrough to home) |
| **Public Unauthenticated Access** | Yes | Yes (with Cloudflare Access / WAF) | No (requires tailnet client; Funnel limited) | Yes (full control, custom rate-limiting) |
| **Client Software Required** | None | None | Yes (Tailscale / WireGuard app on roaming devices) | None |
| **Heavy Media / Large Uploads** | Full ISP upload line rate | Violates free-tier non-HTML caching/streaming expectations; `100 MB` upload cap per request on Free plan | **Full line rate** (LAN 1–10 Gbps; remote direct P2P) | Limited by VPS bandwidth cap (e.g., 1–20 TB/mo) |
| **Latency & Hop Path** | Direct to home WAN | Extra hop via nearest Cloudflare PoP | **Direct LAN** at home; direct P2P UDP remote | Extra hop via VPS datacenter region |
| **Blast Radius on Compromise** | Full residential LAN exposure if proxy/app exploited | Mitigated by Cloudflare Access pre-auth, but relies on Cloudflare trust | **Minimal** (unauthenticated internet cannot send a single TCP SYN) | Public attack surface isolated to disposable `$4/mo` VPS |
| **Best-Fit Workload** | Legacy / avoid entirely | Low-bandwidth public blogs, GitHub webhooks, friend-shared status pages | **95% of personal cloud** (Vaultwarden, Immich, Proxmox, NAS, AI UI) | High-bandwidth public sharing, Jellyfin for non-tech family, SMTP/Matrix |

> [!IMPORTANT]
> **The L7 Privacy Boundary of Cloudflare Tunnels**: `cloudflared` terminates TLS at Cloudflare's edge PoP, inspects the decrypted HTTP request (to apply WAF and Access rules), and re-encrypts it over the tunnel to your origin. While Cloudflare is a reputable provider, routing your password manager (`Vaultwarden`), raw medical archives (`Paperless-ngx`), or private LLM chats through a third-party L7 proxy contradicts the core principle of digital sovereignty. Use **Tailscale/WireGuard** as your primary private backbone, and reserve **Cloudflare Tunnel** or a **VPS reverse proxy with TCP SNI passthrough** strictly for services that genuinely require unauthenticated public internet reachability.

---

## 2. Tailscale / Headscale & WireGuard Mesh Topologies

WireGuard solves the cryptography and kernel data-plane problem (modern Noise protocol framework, `ChaCha20-Poly1305`, `Curve25519`, ~4,000 lines of auditable kernel code), but raw WireGuard still requires at least one static public IP/port and manual peer key/endpoint distribution. **Tailscale** (and its open-source self-hosted control-plane counterpart **Headscale**) layers automated key exchange, ACL distribution, and aggressive NAT traversal atop WireGuard while keeping the data plane strictly peer-to-peer.

### Reference Addressing & Control vs. Data Plane Architecture

Throughout this guide, we use a unified, collision-resistant addressing scheme:

- **Internal Domain**: `home.example.com` (publicly registered domain managed on Cloudflare DNS; zero public A/AAAA records).
- **Private LAN Subnets (RFC 1918)**: `192.168.10.0/24` (VLAN 10 Management), `192.168.20.0/24` (VLAN 20 Trusted LAN & Services), `192.168.30.0/24` (VLAN 30 No-WAN IoT/Cameras), `192.168.40.0/24` (VLAN 40 Guest/DMZ).
- **Tailnet Overlay CIDR (RFC 6598)**: `100.64.0.0/10` (managed by Tailscale/Headscale).
- **Core Nodes**:
  - `edge-proxy` (Caddy + Tailscale Subnet Router): `192.168.20.10` (LAN) / `100.64.20.10` (Tailscale)
  - `dns01` (AdGuard Home + Unbound): `192.168.20.53` (LAN) / `100.64.20.53` (Tailscale)
  - `app01` (Docker Compose Services VM): `192.168.20.20`
  - `mac-studio` (Local AI Inference): `192.168.20.30`
  - `pve01` (Proxmox VE Hypervisor): `192.168.10.10`

```mermaid
flowchart LR
    subgraph Remote["Roaming Network (Hotel Wi-Fi / 5G CGNAT)"]
        Client["Roaming Client<br/>MacBook / iPhone<br/>100.64.1.15"]
    end

    subgraph Control["Coordination & Relay Plane"]
        Coord["Control Server<br/>Tailscale / Headscale<br/>(Key & ACL Exchange Only)"]
        DERP["DERP Relay<br/>HTTPS TCP/443 Fallback<br/>(End-to-End Encrypted)"]
    end

    subgraph Home["Home Network (Zero Open WAN Ports)"]
        NAT["Residential Router<br/>ISP CGNAT / SPI Firewall<br/>(All Inbound Dropped)"]
        Edge["edge-proxy LXC<br/>Tailscale Subnet Router + Caddy<br/>192.168.20.10 / 100.64.20.10"]
        App["app01 VM<br/>Immich / Vaultwarden<br/>192.168.20.20"]
        AI["mac-studio<br/>vLLM / Open WebUI<br/>192.168.20.30"]
        NAS["nas01 / ZFS<br/>No Agent Installed<br/>192.168.20.40"]
    end

    Client -. "HTTPS Key Exchange + STUN" .-> Coord
    Edge -. "HTTPS Key Exchange + STUN" .-> Coord
    Client == "1. Direct WireGuard UDP<br/>(STUN + Disco Hole Punch)" ==> NAT
    NAT == "Stateful Outbound Mapping" ==> Edge
    Client -. "2. Fallback if Symmetric NAT" .-> DERP
    DERP -. "Encrypted WG Frames" .-> Edge
    Edge --> App
    Edge --> AI
    Edge --> NAS
```

### Subnet Routers: Reaching Agentless Appliances

Installing a Tailscale daemon on every device in your house is operationally brittle and often impossible (IPMI/BMC cards, UPS SNMP interfaces, managed switches, network printers, TrueNAS appliances, or immutable hypervisors). Instead, deploy a dedicated **Subnet Router** on `edge-proxy` (a lightweight Debian LXC or VM with 512 MB RAM and 2 vCPUs) that advertises your internal VLAN CIDRs into the tailnet.

Before advertising routes, tune the Linux kernel on `edge-proxy` for IP forwarding and **UDP Generic Receive Offload (GRO) forwarding**, which aggregates WireGuard UDP packets inside the kernel and increases routed throughput by 2–4x on Linux kernels `>= 6.2`:

```bash
# 1. Enable IPv4 and IPv6 packet forwarding persistently
cat <<'EOF' | sudo tee /etc/sysctl.d/99-tailscale-router.conf
net.ipv4.ip_forward = 1
net.ipv6.conf.all.forwarding = 1
EOF
sudo sysctl -p /etc/sysctl.d/99-tailscale-router.conf

# 2. Enable UDP GRO forwarding on the primary NIC (replace eth0 with your interface)
NETDEV=$(ip -o route get 8.8.8.8 | cut -f 5 -d " ")
sudo ethtool -K "$NETDEV" rx-udp-gro-forwarding on rx-gro-list off

# 3. Advertise Trusted Services and Management subnets + Exit Node capability
sudo tailscale up \
  --advertise-routes=192.168.10.0/24,192.168.20.0/24 \
  --advertise-exit-node \
  --accept-dns=false
```

> [!TIP]
> **SNAT vs. Non-SNAT Subnet Routing (`--snat-subnet-routes`)**: By default, Tailscale enables Source NAT (`--snat-subnet-routes=true`), rewriting the source IP of incoming tailnet packets to `192.168.20.10` before forwarding them to `app01`. This works zero-touch on every router without static routes, at the cost of hiding the roaming client's `100.64.x.y` source IP from backend logs. If you control your LAN router (OPNsense/OpenWrt/UniFi) and want true source-IP visibility for Caddy access logs or firewall rules, pass `--snat-subnet-routes=false` and add one static route on your LAN router: **Destination `100.64.0.0/10` -> Gateway `192.168.20.10`**.

### Exit Nodes: Full-Tunnel Privacy on Hostile Networks

An **Exit Node** routes *all* default internet traffic (`0.0.0.0/0` and `::/0`) from a roaming laptop or phone through your home ISP connection before egressing to the public internet. Unlike a subnet router (which only tunnels private home CIDRs), an exit node solves three concrete travel problems:

1. **Hostile Public Wi-Fi**: Prevents airport, café, and hotel networks from performing DNS hijacking, transparent HTTP injection, or traffic metadata harvesting.
2. **Residential IP Reputation**: Financial institutions, tax portals, and geo-restricted streaming platforms routinely block commercial VPN datacenter ASNs (Mullvad, NordVPN, AWS). Egressing from your home fiber connection carries a clean residential ASN.
3. **Bandwidth Asymmetry Caveat**: Your remote download speed while using a home Exit Node is strictly capped by your home ISP's **upload** bandwidth. If your residential cable connection only has 35 Mbps upload, enable the Exit Node selectively when needed rather than leaving it permanently engaged for routine 4K streaming.

### MagicDNS vs. Custom Split Domains

Tailscale's built-in **MagicDNS** assigns names like `app01.tail1a2b3c.ts.net`. While convenient for quick SSH sessions, MagicDNS breaks down as a primary service namespace for three reasons:

- **LAN Parity Failure**: Devices on your home Wi-Fi without the Tailscale client (smart TVs, guest laptops, IoT dashboards) cannot resolve `.ts.net` domains.
- **No Wildcard Certificates on `.ts.net`**: Tailscale's `tailscale cert` only issues individual per-node Let's Encrypt certificates, which leak node names to public Certificate Transparency logs and require separate listeners per virtual host.
- **Portability & Lock-In**: Hardcoding `immich.tail1a2b3c.ts.net` across family mobile apps binds your household configuration to a single tailnet identifier.

Instead, keep MagicDNS enabled for raw host SSH, and configure **Tailscale Split DNS** (in Admin Console -> DNS -> Nameservers -> Add Nameserver -> Restrict to domain `home.example.com`) pointing `home.example.com` exclusively to your internal DNS server (`100.64.20.53`). Section 4 details the full Split-Horizon DNS flow.

### Tailscale vs. Self-Hosted Headscale

Engineers prioritizing absolute sovereignty often consider **Headscale** (an open-source reimplementation of the Tailscale control server). Evaluate the operational trade-off honestly before committing:

- **What Tailscale SaaS Actually Sees**: Tailscale's coordination servers exchange public WireGuard keys, node IPs, and ACL policies. Private WireGuard keys are generated locally on each endpoint and never leave the device; Tailscale cannot decrypt your WireGuard payloads, even when traffic transits a DERP relay.
- **The Bootstrap Paradox of Headscale**: If you host Headscale *inside* your home lab and your home power or ISP drops, you cannot rotate keys or re-authenticate devices. Production Headscale requires running it on a small external VPS (`$4/mo`) with automated SQLite/PostgreSQL backups, reverse-proxy TLS, and tracking Tailscale client protocol changes across upgrades.
- **Pragmatic Recommendation**: Start on managed Tailscale (free personal tier covers 3 users and 100 devices) with hardware-key-protected OIDC login and **Tailnet Lock** (cryptographic node-key signing so even a compromised coordination server cannot inject a rogue peer). Migrate to Headscale only if your threat model explicitly prohibits third-party control-plane metadata.

### Zero-Trust Microsegmentation via Tailscale ACLs (`policy.hujson`)

A flat tailnet where every device can reach every port on every host recreates the exact lateral-movement risk of a flat LAN. Replace the default `"allow all"` rule with tag-based RBAC using `tagOwners`, `autogroups`, and explicit port-level grants:

```jsonc
{
  "tagOwners": {
    "tag:edge-router": ["autogroup:admin"],
    "tag:dns":         ["autogroup:admin"],
    "tag:infra":       ["autogroup:admin"],
    "tag:ai-compute":  ["autogroup:admin"],
    "tag:family-dev":  ["autogroup:admin"],
    "tag:untrusted":   ["autogroup:admin"]
  },

  "groups": {
    "group:household": ["alice@example.com", "bob@example.com"]
  },

  "hosts": {
    "edge-proxy":  "100.64.20.10",
    "dns01":       "100.64.20.53",
    "vlan10-mgmt": "192.168.10.0/24",
    "vlan20-lan":  "192.168.20.0/24"
  },

  "autoApprovers": {
    "routes": {
      "192.168.10.0/24": ["tag:edge-router"],
      "192.168.20.0/24": ["tag:edge-router"]
    },
    "exitNode": ["tag:edge-router"]
  },

  "acls": [
    // 1. Admins: full management access to VLAN 10 (Proxmox/Switches), VLAN 20, and infra tags
    {
      "action": "accept",
      "src": ["autogroup:admin"],
      "dst": [
        "tag:edge-router:*",
        "tag:dns:*",
        "tag:infra:*",
        "tag:ai-compute:*",
        "vlan10-mgmt:*",
        "vlan20-lan:*"
      ]
    },

    // 2. Household members: HTTPS to reverse proxy + DNS + Exit Node ONLY (no SSH, no Proxmox :8006)
    {
      "action": "accept",
      "src": ["group:household", "tag:family-dev"],
      "dst": [
        "edge-proxy:443",
        "dns01:53",
        "autogroup:internet:*"
      ]
    },

    // 3. Untrusted / Guest / Travel burner devices: Exit Node + DNS only, zero access to home LAN
    {
      "action": "accept",
      "src": ["tag:untrusted"],
      "dst": [
        "dns01:53",
        "autogroup:internet:*"
      ]
    }
  ],

  "ssh": [
    // Passwordless, short-lived Tailscale SSH for admins into infra nodes only
    {
      "action": "check",
      "src": ["autogroup:admin"],
      "dst": ["tag:edge-router", "tag:infra", "tag:ai-compute"],
      "users": ["root", "ops"]
    }
  ]
}
```

### NAT Traversal Internals (STUN / Disco vs. DERP) & MTU/MSS Math

Understanding *why* a remote Tailscale connection runs at 450 Mbps on one Wi-Fi network and crawls at 25 Mbps on another comes down to NAT mapping behavior and packet sizing.

1. **Direct UDP Hole Punching (STUN + Disco)**: Each Tailscale node sends STUN probes to learn its NAT's external IP:port mapping. If at least one side sits behind an **Endpoint-Independent Mapping (Cone NAT)** firewall, both peers exchange candidate endpoints via the coordination server and simultaneously fire short, Curve25519-encrypted **Disco** UDP probes at each other (plus birthday-paradox port spraying if one side is hard NAT). Once a bidirectional UDP pinhole opens, WireGuard frames flow directly peer-to-peer with minimal latency.
2. **DERP Relay Fallback (`TCP/443`)**: If *both* peers sit behind **Endpoint-Dependent Mapping (Symmetric NAT)**—common on enterprise firewalls and strict mobile CGNAT—or if a corporate firewall blocks all outbound UDP, hole punching fails. Tailscale immediately falls back to a **DERP (Designated Encrypted Relay for Packets)** server over standard `TCP/443` (looks like HTTPS to firewalls). While DERP guarantees connectivity, tunneling TCP traffic inside a TCP/443 relay introduces **TCP-over-TCP congestion meltdown** under packet loss and adds relay RTT.
3. **WireGuard Encapsulation Overhead & MTU/MSS Math**: Every packet traversing WireGuard adds an outer IP header, UDP header, and WireGuard cryptographic framing:
   - **IPv4 Outer Overhead**: `20 B` (IPv4) + `8 B` (UDP) + `32 B` (WireGuard: 4 B type/reserved + 4 B receiver index + 8 B nonce counter + 16 B Poly1305 AEAD tag) = **`60 bytes`**.
   - **IPv6 Outer Overhead**: `40 B` (IPv6) + `8 B` (UDP) + `32 B` (WireGuard) = **`80 bytes`**.

| Link / Tunnel Layer | Outer Link MTU | Encapsulation Overhead | Effective Tunnel MTU | Max IPv4 TCP MSS (`MTU - 40`) | Max IPv6 TCP MSS (`MTU - 60`) | Operational Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Standard Ethernet LAN** | `1500 B` | `0 B` | `1500 B` | `1460 B` | `1440 B` | Baseline local LAN frame payload |
| **PPPoE Residential Fiber** | `1492 B` | `8 B` (PPPoE) | `1492 B` | `1452 B` | `1432 B` | Common fiber ISP trap causing silent fragmentation |
| **Raw WireGuard (IPv4 WAN)** | `1500 B` | `60 B` | `1440 B` (`1420 B` safe) | `1380 B` | `1360 B` | Standard `wg-quick` assumes `1420 B` (IPv6-safe) |
| **Raw WireGuard (PPPoE + IPv6)** | `1492 B` | `80 B` | `1412 B` | `1372 B` | `1352 B` | Exceeding `1412 B` breaks on PPPoE IPv6 endpoints |
| **Tailscale Default (`tailscale0`)** | Variable (5G / Hotel) | `60–80 B` + mobile GTP | **`1280 B`** | **`1240 B`** | **`1220 B`** | RFC 8200 IPv6 minimum MTU; eliminates PMTUD blackholes |

When `edge-proxy` acts as a Subnet Router forwarding packets between `tailscale0` (`MTU 1280`) and `eth0` (`MTU 1500`), LAN servers send `1500 B` packets back with the Don't Fragment (`DF`) bit set. If ICMP `Fragmentation Needed` packets are dropped by a host firewall, TCP connections establish (`SYN`/`SYN-ACK`/`ACK` are tiny) and then **hang permanently on the first large payload** (e.g., TLS `ServerHello` certificate chain or `ls -la` over SSH). Clamp TCP MSS automatically on the Subnet Router:

```bash
# Clamp forwarded TCP SYN MSS to the outgoing path MTU on edge-proxy
sudo nft add table inet mssclamp
sudo nft add chain inet mssclamp forward '{ type filter hook forward priority mangle; policy accept; }'
sudo nft add rule inet mssclamp forward tcp flags syn / syn,rst tcp option maxseg size set rt mtu
```

---

## 3. Automatic Wildcard HTTPS via Let's Encrypt DNS-01 Challenge

Modern browsers, password managers (`Bitwarden`/`Vaultwarden`), and mobile apps (`Immich`, `Home Assistant`, `Nextcloud`) strictly enforce valid HTTPS—rejecting WebCrypto APIs, Passkeys/WebAuthn, PWA service workers, and biometric autofill over plain HTTP or self-signed certificates.

Maintaining a private PKI (e.g., `step-ca` or OpenSSL root CA) sounds appealing until you have to manually install and trust a custom root profile on every iOS device, Android work profile, Apple TV, guest laptop, and hardened browser—and re-trust it after OS updates. The superior solution is **publicly trusted Let's Encrypt wildcard certificates minted via ACME `DNS-01` validation**.

### Why `DNS-01` Unlocks Zero-Port-Forward HTTPS

Standard ACME `HTTP-01` validation requires Let's Encrypt's validation servers to make an inbound HTTP request to `http://<your-domain>/.well-known/acme-challenge/...` on public port `80/tcp`. That fails completely behind zero open ports and cannot issue wildcard (`*.home.example.com`) certificates.

ACME **`DNS-01`** decouples certificate issuance from network reachability:

1. Your internal reverse proxy (**Caddy** or **Traefik**) calls Let's Encrypt over outbound `TCP/443` requesting a certificate for `*.home.example.com` and `home.example.com`.
2. Let's Encrypt replies with a cryptographic challenge token.
3. Caddy calls the **Cloudflare DNS API** (outbound `TCP/443`) using a scoped API token to publish a temporary `TXT` record at `_acme-challenge.home.example.com`.
4. Let's Encrypt validates the `TXT` record from multiple geographically diverse vantage points, confirms domain ownership, and signs a publicly trusted 90-day X.509 wildcard certificate (auto-renewed at day 60).
5. Caddy deletes the temporary `TXT` record and serves valid HTTPS for `*.home.example.com` on `192.168.20.10:443` and `100.64.20.10:443`. Let's Encrypt **never connects to your home IP** and does not care that your domain resolves to RFC 1918 private addresses internally.

> [!WARNING]
> **Certificate Transparency (CT) Log Leakage**: Every certificate issued by Let's Encrypt is permanently appended to public Certificate Transparency logs (searchable via `crt.sh`). If you mint individual certificates for `proxmox.home.example.com`, `vault.home.example.com`, `frigate-nvr.home.example.com`, and `nas-backup.home.example.com`, you publish a complete blueprint of your internal infrastructure stack to the public internet. Always mint a **single wildcard certificate (`*.home.example.com`)** so CT logs reveal only the opaque wildcard domain and zero internal hostnames.

### Building Caddy with the Cloudflare DNS Plugin

The stock Caddy binary omits third-party DNS provider modules to stay minimal. Build a pinned, reproducible container image using `xcaddy` (always pin exact module versions in production):

```dockerfile
# Dockerfile.caddy
FROM caddy:2.9.1-builder-alpine AS builder

RUN xcaddy build \
    --with github.com/caddy-dns/cloudflare@v0.2.1

FROM caddy:2.9.1-alpine
COPY --from=builder /usr/bin/caddy /usr/bin/caddy
```

Create a **least-privilege Cloudflare API Token** (never use your Global API Key):
- **Permissions**: `Zone` -> `DNS` -> `Edit` (and `Zone` -> `Zone` -> `Read`)
- **Zone Resources**: `Include` -> `Specific zone` -> `example.com`
- Inject the token via Docker secrets or a `chmod 600` `.env` file (`CF_API_TOKEN=...`).

### Production `Caddyfile` with Wildcard TLS, Security Headers & Streaming Passthrough

This production `Caddyfile` demonstrates reusable snippets, defense-in-depth source-IP restrictions, WebSocket passthrough (for Proxmox noVNC and Immich live sync), and unbuffered Server-Sent Events (`SSE`) streaming for local LLM interfaces:

```caddyfile
{
    email ops@example.com

    # Force DNS-01 globally for all ACME challenges
    acme_dns cloudflare {env.CF_API_TOKEN}

    # Optional: test against Let's Encrypt staging first to avoid rate limits (50 certs/week)
    # acme_ca https://acme-staging-v02.api.letsencrypt.org/directory

    servers {
        timeouts {
            read_body   30s
            read_header 10s
            write       5m   # Generous write timeout for large photo uploads / LLM streams
            idle        5m
        }
    }
}

# Reusable security headers snippet
(security_headers) {
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "SAMEORIGIN"
        Referrer-Policy "strict-origin-when-cross-origin"
        -Server
    }
}

# Defense-in-depth: permit only Trusted LAN (VLAN 20) and Tailscale CGNAT overlay
(private_access) {
    @blocked not remote_ip 192.168.20.0/24 100.64.0.0/10 127.0.0.1/8
    abort @blocked
}

# Single wildcard TLS block prevents CT log enumeration of internal hostnames
*.home.example.com {
    import security_headers
    import private_access

    tls {
        dns cloudflare {env.CF_API_TOKEN}
        # Query public resolvers to verify TXT propagation rather than local Split-Horizon DNS
        resolvers 1.1.1.1 8.8.8.8
    }

    # 1. Immich (Photos & Video): WebSocket support + large multi-GB video uploads
    @photos host photos.home.example.com
    handle @photos {
        reverse_proxy 192.168.20.20:2283 {
            flush_interval -1
            transport http {
                read_timeout  10m
                write_timeout 10m
            }
        }
    }

    # 2. Vaultwarden (Password Manager): block /admin panel from non-admin LAN IPs
    @vault host vault.home.example.com
    handle @vault {
        @vault_admin {
            path /admin*
            not remote_ip 192.168.20.100 100.64.1.15
        }
        respond @vault_admin "Forbidden" 403

        reverse_proxy 192.168.20.20:8080 {
            header_up X-Real-IP {remote_host}
        }
    }

    # 3. Open WebUI / Local LLM Inference (Mac Studio): unbuffered SSE token streaming
    @ai host ai.home.example.com
    handle @ai {
        reverse_proxy 192.168.20.30:3000 {
            flush_interval -1
            transport http {
                response_header_timeout 5m
                keepalive 120s
            }
        }
    }

    # 4. Proxmox VE Hypervisor: self-signed backend TLS + noVNC WebSocket console
    @pve host pve.home.example.com
    handle @pve {
        @pve_denied not remote_ip 192.168.20.100 100.64.1.15
        respond @pve_denied "Admin Workstation Required" 403

        reverse_proxy https://192.168.10.10:8006 {
            transport http {
                tls_insecure_skip_verify
            }
        }
    }

    # 5. AdGuard Home Admin UI
    @dns host dns.home.example.com
    handle @dns {
        reverse_proxy 192.168.20.53:3000
    }

    # Fallback for unmapped subdomains
    handle {
        respond "Unknown internal service" 404
    }
}
```

> [!TIP]
> **Why `resolvers 1.1.1.1 8.8.8.8` Matters Inside `tls {}`**: When Caddy runs inside a Split-Horizon DNS environment, its default OS resolver points to your local AdGuard Home / Unbound instance. If AdGuard rewrites `*.home.example.com` locally, Caddy's pre-check for the `_acme-challenge.home.example.com` TXT record can hit your internal override instead of Cloudflare's authoritative public DNS—causing ACME propagation timeouts. Explicitly setting `resolvers 1.1.1.1 8.8.8.8` inside the `tls` block forces propagation checks against public resolvers without altering host DNS resolution.

### Caddy vs. Traefik v3 for Personal Infrastructure

Both Caddy and Traefik support automated `DNS-01` wildcard certificates and native WebSocket proxying. Choose based on topology:

- **Prefer Caddy** when proxying a **heterogeneous homelab** (Proxmox UI on VLAN 10, Mac Studio AI on bare metal, TrueNAS on another box, plus Docker containers on `app01`). Caddy's single declarative `Caddyfile` is ~80 lines, requires zero Docker socket mounting (`docker.sock` exposure is a root-equivalent privilege escalation vector), and handles HTTP/3, WebSockets, and TLS ciphers cleanly by default.
- **Prefer Traefik v3** when running a **single-host Docker-only stack** where you want automatic service discovery via container labels (`traefik.http.routers.immich.rule=Host(...)`), provided you isolate Docker socket access behind a read-only socket proxy (`tecnativa/docker-socket-proxy`).

---

## 4. Split-Horizon DNS & Recursive Ad-Blocking

Without Split-Horizon DNS, self-hosted services suffer from a split-personality UX: you either access `https://photos.home.example.com` via a slow hairpinned WAN path at home, or you maintain two separate bookmarks and mobile app server URLs—one for LAN and one for remote travel. **Split-Horizon DNS** (also called Split-Brain DNS) returns different answers for the same domain depending on *where* the query originates, while presenting the **exact same wildcard TLS certificate** on both paths.

### How Split-Horizon Resolution Works Across Three Views

```mermaid
flowchart TD
    subgraph LAN["View 1: Home Wi-Fi / Wired LAN (192.168.20.0/24)"]
        LanClient["LAN Client<br/>MacBook / Apple TV"]
    end

    subgraph Remote["View 2: Roaming Tailnet Client (100.64.0.0/10)"]
        TsClient["Roaming Phone / Laptop<br/>Tailscale Split DNS: home.example.com"]
    end

    subgraph Public["View 3: Public Internet"]
        PubClient["External Scanner / Public Resolver"]
    end

    subgraph DNSLayer["Local DNS & Recursive Resolution Stack"]
        AGH["AdGuard Home (dns01)<br/>192.168.20.53 / 100.64.20.53<br/>DNS Rewrites + Ad/Tracker Filter"]
        Unbound["Unbound Recursive Resolver<br/>127.0.0.1:5335<br/>DNSSEC + QNAME Minimization"]
        Roots["DNS Root & Authoritative Servers<br/>(Direct Recursion, Zero 3rd-Party Logs)"]
    end

    CF["Cloudflare Public DNS<br/>(Zone: example.com)<br/>No A/AAAA for *.home"]
    Caddy["edge-proxy (Caddy Wildcard TLS)<br/>LAN: 192.168.20.10:443<br/>Tailscale: 100.64.20.10:443"]

    LanClient -- "Query: photos.home.example.com" --> AGH
    TsClient -- "WireGuard Query: photos.home.example.com" --> AGH
    PubClient -- "Query: photos.home.example.com" --> CF
    CF -- "NXDOMAIN (Zero Public Leak)" --> PubClient

    AGH -- "Rewrite: 192.168.20.10<br/>(or 100.64.20.10 via TS View)" --> LanClient
    AGH -- "Rewrite: 100.64.20.10<br/>(or 192.168.20.10 via Subnet Router)" --> TsClient

    AGH -- "External Domains<br/>(e.g., github.com)" --> Unbound
    Unbound --> Roots

    LanClient == "Direct 1-10 Gbps L2/L3 HTTPS<br/>(Works Offline if ISP Down)" ==> Caddy
    TsClient == "Encrypted WireGuard HTTPS<br/>(Same Valid Wildcard Cert)" ==> Caddy
```

### Two Clean Designs for Returning the Proxy IP to Remote Clients

When a roaming Tailscale client queries `dns01` (`100.64.20.53`) for `photos.home.example.com`, there are two clean engineering patterns for which IP AdGuard Home should return:

| Pattern | Returned A Record | How Remote Traffic Reaches Caddy | Pros | Caveats / Trade-Offs |
| :--- | :--- | :--- | :--- | :--- |
| **A. Subnet-Router-Unified IP** | `192.168.20.10` (for both LAN & Tailscale clients) | Roaming client connects to `192.168.20.10:443` via Tailscale Subnet Router (`edge-proxy`). | Single wildcard rewrite rule (`*.home.example.com -> 192.168.20.10`); zero dual-view DNS complexity; mobile OS DNS cache survives seamless Wi-Fi <-> 5G handoffs without stale IPs. | Fails if a hotel/coffee-shop Wi-Fi also uses `192.168.20.0/24` (mitigated by avoiding common `192.168.0.0/24` and `192.168.1.0/24` subnets, or choosing an obscure `10.173.20.0/24`). |
| **B. Dual-View / Tailscale-Native IP** | `192.168.20.10` on LAN; `100.64.20.10` on Tailscale | Roaming client connects directly to `edge-proxy`'s Tailscale IP (`100.64.20.10:443`) without subnet routing. | **Zero RFC 1918 subnet collision** on any hotel or corporate Wi-Fi worldwide; does not require advertising LAN subnet routes to family members. | Requires two DNS listeners (e.g., AdGuard Home bound to `192.168.20.53` rewriting to `192.168.20.10`, and a lightweight CoreDNS/dnsmasq listener on `100.64.20.53` rewriting to `100.64.20.10`); short `TTL=60` needed for Wi-Fi <-> 5G transitions. |

> [!TIP]
> **Choosing Between Pattern A and Pattern B**: If you travel frequently and connect to unpredictable corporate or hotel Wi-Fi networks, **Pattern B** (or Pattern A combined with an uncommon RFC 1918 subnet like `10.84.20.0/24`) eliminates subnet overlap bugs entirely. Notice that with Pattern B, a minimalist 6-line `CoreDNS` container bound exclusively to `100.64.20.53:53` can return `100.64.20.10` with a `30s` TTL for `*.home.example.com` while forwarding everything else to AdGuard Home for ad-blocking.

### AdGuard Home + Unbound Recursive Resolver Stack

Pointing AdGuard Home or Pi-hole upstream at `1.1.1.1` or `8.8.8.8` blocks ads but still hands every household DNS query (banking visits, health portals, IoT check-ins, sleep schedules) to a single commercial third-party resolver. Pairing **AdGuard Home** (for filtering, wildcard rewrites, and DoH/DoT metrics) with a local **Unbound** recursive resolver eliminates third-party DNS aggregation entirely:

1. **AdGuard Home (`dns01`, `192.168.20.53:53`)**:
   - **Upstream DNS servers**: `127.0.0.1:5335` (local Unbound instance only—no external forwarders).
   - **DNS Rewrites** (`Filters -> DNS rewrites`):
     - Domain: `*.home.example.com` -> Answer: `192.168.20.10`
     - Domain: `home.example.com` -> Answer: `192.168.20.10`
   - **Blocklists**: Curated, low-false-positive lists (e.g., `HaGeZi Multi PRO` + `OISD Big`) rather than 40 overlapping lists that break banking apps and smart TVs.
   - **Cache**: Enable `Optimistic caching` so stale cached entries are served instantaneously while refreshed asynchronously in the background.

2. **Unbound (`/etc/unbound/unbound.conf.d/homelab.conf`)**:
   Unbound queries the 13 authoritative DNS root servers directly using **QNAME Minimization (`RFC 7816`)**—sending only `.com` to root servers and `example.com` to `.com` TLD servers—while validating cryptographic **DNSSEC** signatures locally:

```yaml
server:
    verbosity: 0
    interface: 127.0.0.1
    port: 5335
    do-ip4: yes
    do-udp: yes
    do-tcp: yes
    do-ip6: no

    # Root hints (refresh semi-annually from https://www.internic.net/domain/named.root)
    root-hints: "/var/lib/unbound/root.hints"
    auto-trust-anchor-file: "/var/lib/unbound/root.key"

    # Security & DNSSEC hardening
    harden-glue: yes
    harden-dnssec-stripped: yes
    harden-below-nxdomain: yes
    use-caps-for-id: no
    qname-minimisation: yes
    rrset-roundrobin: yes
    minimal-responses: yes

    # Performance tuning
    num-threads: 2
    prefetch: yes
    prefetch-key: yes
    msg-cache-size: 64m
    rrset-cache-size: 128m
    so-rcvbuf: 1m

    # DNS Rebinding Protection (RFC 1918 & CGNAT ranges)
    private-address: 192.168.0.0/16
    private-address: 169.254.0.0/16
    private-address: 172.16.0.0/12
    private-address: 10.0.0.0/8
    private-address: 100.64.0.0/10
    private-address: fd00::/8
    private-address: fe80::/10

    # CRITICAL: Exempt your internal domain from DNS rebinding stripping
    private-domain: "home.example.com"
```

### Avoiding DNS Rebinding Traps & Eliminating Hairpin NAT

Two subtle failure modes routinely trip up engineers deploying Split-Horizon DNS for the first time:

1. **The DNS Rebinding Trap**: Hardened routers (OPNsense, pfSense, OpenWrt `dnsmasq --stop-dns-rebind`, Fritz!Box, Ubiquiti) enforce **DNS Rebinding Protection**, which silently discards any upstream DNS response that maps a public domain name to a private RFC 1918 IP (`192.168.x.y`). If your router forwards queries to AdGuard Home—or if you ever place a private IP in Cloudflare public DNS—clients receive `REFUSED`, `SERVFAIL`, or an empty `NOERROR` answer with `0` records. Fix this cleanly by (a) handing out `192.168.20.53` directly to LAN clients via **DHCP Option 6** (so clients bypass the router's forwarder entirely), and (b) explicitly whitelisting `home.example.com` in `private-domain` on Unbound/OPNsense.
2. **Eliminating Hairpin NAT (NAT Reflection)**: In naive port-forwarded setups, when your phone on home Wi-Fi uploads a 4 GB 4K video to `https://photos.home.example.com`, public DNS resolves to your WAN IP. The packet hits the router, triggers **Hairpin NAT** (double-rewriting both destination and source IPs so return traffic loops back through the router instead of going directly over L2), saturates the router's CPU and conntrack state table, and erases the real client IP in Caddy's logs. With Split-Horizon DNS, LAN clients resolve `192.168.20.10` directly on the local switch at wire speed (`1–10 Gbps`)—bypassing the router CPU altogether and continuing to work seamlessly even if your neighborhood fiber line is cut.

> [!WARNING]
> **Never Single-Point-of-Failure Household DNS**: If `dns01` runs as an LXC on `pve01` and is the *sole* DNS server distributed by DHCP, rebooting `pve01` for a Linux kernel upgrade takes down internet resolution for every phone, TV, and thermostat in the house within seconds. Always run a secondary `dns02` (`192.168.20.54`) on physically separate low-power hardware (a Raspberry Pi, spare N100 mini-PC, or the router itself), advertise **both** via DHCP Option 6 (`192.168.20.53, 192.168.20.54`), and replicate AdGuard rewrites and blocklists automatically every 15 minutes using `adguardhome-sync`. Also block outbound `UDP/53`, `TCP/53`, and `TCP/853` (`DoT`) from VLAN 30 IoT devices at the firewall to stop hardcoded `8.8.8.8` queries from bypassing local controls.

---

## 5. Proxmox VE Networking & VLAN Segmentation

Perimeter security (zero open WAN ports) protects you from the outside internet, but it does nothing against **east-west lateral movement** inside your house. Consumer Wi-Fi cameras, `$15` smart plugs, robotic vacuums, and smart TVs routinely ship with ancient Linux 3.x kernels, hardcoded telemetry beacons, and unpatched UPnP/HTTP daemons. Placing them in the same flat `/24` broadcast domain as your Proxmox hypervisor, ZFS NAS, and personal workstation lets a single compromised IoT device ARP-spoof your gateway, scan internal ports, or exploit unauthenticated local APIs.

### Four-Zone VLAN Segmentation Architecture

Enforce Layer-2 isolation using **802.1Q VLANs** on a managed switch (e.g., UniFi, MikroTik CRS/CSS, TP-Link Omada) connected to your stateful firewall router (OPNsense / OpenWrt) and your Proxmox host via a single tagged **trunk port**.

| VLAN ID | Name / Zone | Subnet (CIDR) | Gateway | Devices & Workloads | Internet (WAN) Access | Inter-VLAN Access Posture |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **VLAN 10** | `MGMT` (Management) | `192.168.10.0/24` | `192.168.10.1` | Proxmox VE hosts (`pve01`), IPMI/BMC, managed switch admin, Wi-Fi AP management | Restricted (OS/package updates via explicit proxy/allowlist only) | **Admin-only ingress** from dedicated admin workstation / Tailscale `autogroup:admin`; zero ingress from VLAN 20/30/40. |
| **VLAN 20** | `TRUSTED` (LAN & Core) | `192.168.20.0/24` | `192.168.20.1` | Personal laptops/phones, `edge-proxy`, `dns01`, `app01`, `mac-studio`, `nas01` | Full WAN egress (DNS forced through `dns01`/`dns02`) | May initiate sessions to VLAN 30 (e.g., Home Assistant controlling bulbs, Frigate pulling RTSP); return packets allowed via stateful tracking. |
| **VLAN 30** | `IOT-NOWAN` (IoT & Cameras) | `192.168.30.0/24` | `192.168.30.1` | PoE IP cameras, Zigbee/Matter coordinators, smart switches, smart TVs, printers | **DENIED (Zero WAN)** — prevents cloud phone-home and botnet C2 | **Deny all RFC 1918 initiation**; only permit `ESTABLISHED,RELATED` replies and explicitly whitelisted flows (e.g., NTP `UDP/123` to gateway, MQTT `TCP/1883` to Home Assistant). |
| **VLAN 40** | `GUEST-DMZ` (Guest & Untrusted) | `192.168.40.0/24` | `192.168.40.1` | Visitor phones/laptops, work-issued corporate laptops, untrusted test VMs | Full WAN egress (with AP client isolation enabled) | **Strict RFC 1918 block** (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`); DNS forced to `192.168.40.1` or `1.1.1.1`. |

### Proxmox VE VLAN-Aware Linux Bridge (`/etc/network/interfaces`)

Rather than creating four separate Linux bridges (`vmbr10`, `vmbr20`, `vmbr30`, `vmbr40`) and juggling messy sub-interfaces, configure a **single VLAN-aware kernel Linux Bridge (`vmbr0`)** connected to your switch trunk port. Enable `bridge-vlan-aware yes`, keep the hypervisor's own management IP isolated on a dedicated Switch Virtual Interface (`vmbr0.10`), and assign per-VM/LXC VLAN tags directly in the Proxmox Web UI or `qm`/`pct` CLI (`net0: virtio=...,bridge=vmbr0,tag=20`).

Prefer the native Linux kernel bridge over Open vSwitch (`OVS`) in personal clouds: it consumes negligible RAM, never breaks across Debian/Proxmox kernel upgrades, and integrates natively with `nftables` and Proxmox's built-in firewall.

```ini
# /etc/network/interfaces on Proxmox VE host (pve01)
# Physical NIC enp2s0 is connected to a managed switch TRUNK port tagging VLANs 10, 20, 30, 40.

auto lo
iface lo inet loopback

# Physical trunk uplink (no IP assigned directly to the raw interface)
iface enp2s0 inet manual

# Dedicated physical fallback NIC for emergency direct-cable local recovery (optional but recommended)
auto enp3s0
iface enp3s0 inet static
    address 192.168.99.10/24

# Single VLAN-aware Linux Bridge carrying all tagged VLAN traffic for VMs and LXCs
auto vmbr0
iface vmbr0 inet manual
    bridge-ports enp2s0
    bridge-stp off
    bridge-fd 0
    bridge-vlan-aware yes
    bridge-vids 10 20 30 40

# Proxmox VE Management Interface isolated on VLAN 10
auto vmbr0.10
iface vmbr0.10 inet static
    address 192.168.10.10/24
    gateway 192.168.10.1
    dns-nameservers 192.168.20.53 192.168.20.54
    dns-search home.example.com
```

With this configuration in place, provisioning isolated guests requires zero host network edits:
- `edge-proxy` (LXC): `net0: name=eth0,bridge=vmbr0,tag=20,ip=192.168.20.10/24,gw=192.168.20.1`
- `app01` (VM): `net0: virtio=...,bridge=vmbr0,tag=20`
- `frigate-cam-vlan` (secondary NIC on NVR VM for direct L2 RTSP ingestion without traversing the router CPU): `net1: virtio=...,bridge=vmbr0,tag=30` (configured with **no default gateway** on the VLAN 30 interface so routing stays strictly deterministic).

> [!WARNING]
> **Preventing Remote Management Lockout During Bridge Cutover**: Moving `pve01`'s management address from untagged `vmbr0` to tagged `vmbr0.10` over SSH will instantly sever your session if the managed switch port is not already tagging VLAN 10. Before running `ifreload -a`, either connect a physical monitor/PiKVM, configure a dedicated untagged fallback port (`enp3s0` above), or arm a dead-man's-switch rollback timer:
> `systemd-run --on-active=180 /bin/bash -c "cp /etc/network/interfaces.bak /etc/network/interfaces && ifreload -a"`
> Once you confirm SSH and `:8006` reachability on `192.168.10.10`, cancel the rollback unit.

### Inter-VLAN Stateful Firewall Matrix

Enforce default-deny at the router (`OPNsense` / `OpenWrt` / `UniFi Zone-Based Firewall`) and permit only explicit stateful flows:

| Rule Priority | Source Zone | Destination Zone | Protocol / Port | Action & State | Engineering Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | Any | Any | Any | **ALLOW** (`ESTABLISHED, RELATED`) | Permits return traffic for explicitly initiated sessions without opening reverse initiation paths. |
| **2** | Admin IP (`192.168.20.100`) & `edge-proxy` (`192.168.20.10`) | `VLAN 10 (MGMT)` | `TCP/22`, `TCP/8006`, `TCP/443` | **ALLOW** (`NEW`) | Admin SSH/Proxmox access and reverse-proxy forwarding to `pve01`. |
| **3** | `VLAN 20 (TRUSTED)` | `VLAN 30 (IOT-NOWAN)` | Any (or scoped `TCP/554` RTSP, `TCP/80,443`) | **ALLOW** (`NEW`) | Allows Home Assistant, phones, and Frigate NVR to control IoT devices and pull camera streams. |
| **4** | `VLAN 30 (IOT-NOWAN)` | `192.168.30.1` (Gateway) | `UDP/123` (NTP), `UDP/67-68` (DHCP) | **ALLOW** (`NEW`) | Keeps offline PoE cameras time-synced (critical for security footage timestamps) without WAN access. |
| **5** | `VLAN 30 (IOT-NOWAN)` | `app01` (`192.168.20.20`) | `TCP/1883` (MQTT) | **ALLOW** (`NEW`) | Optional narrow pinhole for Zigbee/Tasmota sensors pushing state to local MQTT broker. |
| **6** | `VLAN 30 (IOT-NOWAN)` | `RFC 1918` + `WAN` | Any | **DROP & LOG** | Hard kill-switch: prevents camera cloud exfiltration, botnet C2, and lateral LAN scanning. |
| **7** | `VLAN 40 (GUEST-DMZ)` | `RFC 1918` (`10/8`, `172.16/12`, `192.168/16`) | Any | **REJECT** | Isolates visitors and corporate laptops from all home infrastructure. |
| **8** | `VLAN 40 (GUEST-DMZ)` | `WAN` | Any | **ALLOW** (`NEW`) | Normal guest internet access. |
| **9** | `WAN` (Inbound) | All Internal VLANs | Any | **DROP** (Silent) | **The Golden Rule**: zero open inbound WAN ports. |

---

## 6. End-to-End Troubleshooting Runbook

When a self-hosted service fails to load (`ERR_CONNECTION_TIMED_OUT`, `SSL_ERROR_BAD_CERT_DOMAIN`, `502 Bad Gateway`, or sluggish 5 Mbps transfers), resist the temptation to restart containers blindly. Isolate the exact OSI layer—from **WireGuard transport** -> **DNS resolution** -> **TLS handshake** -> **L7 reverse proxy** -> **MTU/fragmentation** -> **L2/L3 VLAN frames**—using this deterministic six-step runbook.

<doc-steps>

<doc-step title="1. Verify Tailscale Mesh State & Direct UDP vs. DERP Relay">

Run `tailscale status`, `tailscale ping`, and `tailscale netcheck` on the roaming client to confirm whether traffic is flowing directly peer-to-peer over UDP or falling back to a throttled TCP/443 DERP relay:

```bash
# Check peer reachability, active path (direct vs relay), and byte counters
tailscale status

# Actively trigger STUN/Disco hole-punching and inspect exact RTT & endpoint
tailscale ping --c 5 edge-proxy

# Diagnose NAT type (Symmetric vs Cone), UDP reachability, and nearest DERP RTT
tailscale netcheck
```

**What to look for**:
- **Healthy**: `pong from edge-proxy (100.64.20.10) via 203.0.113.45:41641 in 18ms` (`direct` UDP connection).
- **Degraded**: `via DERP(sjc)` persisting after 3–4 pings, coupled with `MappingVariesByDestIP: true` (Hard/Symmetric NAT) in `tailscale netcheck`.
- **Remediation**: On your home router (`OPNsense`/`OpenWrt`), ensure **Endpoint-Independent Mapping (EIM)** is enabled for outbound NAT from `192.168.20.10` (or assign a static outbound NAT port mapping for `UDP/41641`) so at least your home end behaves as an easy Cone NAT. Never open an unsolicited inbound WAN port—outbound stateful EIM NAT is sufficient for direct hole punching.

</doc-step>

<doc-step title="2. Audit Split-Horizon DNS, DNSSEC & Rebinding Behavior">

Verify that internal queries return your private proxy IP, external public resolvers return `NXDOMAIN`, and Unbound DNSSEC recursion succeeds cleanly:

```bash
# 1. Confirm LAN AdGuard Home rewrites *.home.example.com to the local proxy IP
dig @192.168.20.53 photos.home.example.com +short
# Expected: 192.168.20.10

# 2. Confirm ZERO public DNS leakage on Cloudflare/public internet
dig @1.1.1.1 photos.home.example.com +noall +comments +answer
# Expected: status: NXDOMAIN

# 3. Trace full recursive resolution & verify DNSSEC 'ad' (Authenticated Data) flag
dig @192.168.20.53 cloudflare.com +dnssec +multi
dig @192.168.20.53 +trace example.com

# 4. Verify DNSSEC validation actively rejects a deliberately broken signature
dig @192.168.20.53 dnssec-failed.org
# Expected: status: SERVFAIL
```

**Common traps caught here**:
- **Empty `NOERROR` answer (`ANSWER: 0`)**: Your router's DNS Rebinding Protection stripped the `192.168.20.10` reply. Exempt `private-domain: "home.example.com"`.
- **Browser ignores AdGuard Home**: Chrome, Firefox, iOS Private Relay, and Android `Private DNS (DoT)` silently bypass DHCP Option 6 DNS servers using encrypted DNS-over-HTTPS (`DoH`). Disable browser DoH for your home SSID or set your AdGuard Home DoH endpoint (`https://dns.home.example.com/dns-query`) explicitly.
- **Stale OS cache after switching 5G <-> Wi-Fi**: Flush on macOS with `sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder`.

</doc-step>

<doc-step title="3. Inspect Wildcard TLS Certificate Chain & SNI Selection">

Bypass the browser and inspect the raw TLS handshake, SNI routing, certificate issuer, SAN wildcard coverage, and expiry directly against Caddy:

```bash
# Test TLS handshake against LAN IP (or swap 100.64.20.10 when roaming)
openssl s_client \
  -servername photos.home.example.com \
  -connect 192.168.20.10:443 \
  -showcerts </dev/null 2>/dev/null \
| openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```

**What to look for**:
- **Subject / SAN**: `DNS:*.home.example.com` (confirms wildcard certificate, zero hostname leakage).
- **Issuer**: `Let's Encrypt` (`E5`/`E6` or `R10`/`R11` intermediate)—NOT `(STAGING) Artificial Apricot` and NOT `Caddy Local Authority` (which means Caddy fell back to an internal self-signed cert because `DNS-01` failed).
- **If `DNS-01` failed**: Check Caddy logs (`docker logs caddy` or `journalctl -u caddy -n 100`) for `403 Forbidden` (insufficient Cloudflare token scope—must include `Zone:DNS:Edit`) or propagation timeout (missing `resolvers 1.1.1.1 8.8.8.8` inside `tls {}`).

</doc-step>

<doc-step title="4. Validate Reverse Proxy Routing, Headers & Streaming">

Confirm Caddy's L7 routing, HSTS headers, WebSocket upgrade support, and backend reachability without browser cache interference:

```bash
# Validate Caddyfile syntax before reloading production
caddy validate --config /etc/caddy/Caddyfile

# Inspect HTTP/2 response headers, HSTS, and verify no 'Server: Caddy' banner leaks
curl -I --resolve photos.home.example.com:443:192.168.20.10 https://photos.home.example.com

# Verify SSE / LLM streaming flushes immediately without proxy buffering
curl -N -sS https://ai.home.example.com/api/version
```

**Diagnosing HTTP status codes**:
- **`403 Forbidden` / Connection Reset**: Client source IP fell outside Caddy's `(private_access)` allowlist (`192.168.20.0/24`, `100.64.0.0/10`)—check whether Tailscale SNAT or an unintended VLAN gateway rewrote the source address.
- **`502 Bad Gateway`**: Caddy reached the TLS handshake successfully, but the upstream backend (`192.168.20.20:2283` or `192.168.10.10:8006`) refused TCP connection or failed backend TLS verification. Test directly from inside `edge-proxy` with `nc -zv 192.168.20.20 2283`.

</doc-step>

<doc-step title="5. Diagnose WireGuard MTU Blackholes & TCP MSS Clamping">

If small packets (`ping`, DNS, SSH login banner) succeed over Tailscale, but large responses (TLS certificate chains, Immich thumbnails, `ls -la` over SSH) hang indefinitely, you have a **Path MTU Discovery (PMTUD) blackhole**:

```bash
# Test max unfragmented ICMP payload over Tailscale (1280 MTU - 20 IP - 8 ICMP = 1252 B)
# Linux:
ping -M do -s 1252 -c 4 100.64.20.10

# macOS:
ping -D -s 1252 -c 4 100.64.20.10

# Verify nftables TCPMSS clamping rule is active on edge-proxy
sudo nft list table inet mssclamp
```

If `-s 1252` fails with `Message too long` or 100% packet loss while `-s 1200` succeeds, an intermediate carrier/PPPoE link has a sub-1280 effective MTU or drops ICMP Type 3 Code 4 (`Fragmentation Needed`). Lower the tunnel MSS clamp or verify `nftables` `tcp option maxseg size set rt mtu` counters are incrementing.

</doc-step>

<doc-step title="6. Capture Live Packets Across Bridges, VLANs & Tailscale with tcpdump">

When firewall rules, asymmetric routing, or 802.1Q VLAN tags are suspect, inspect wire-level frames directly on `pve01` and `edge-proxy`:

```bash
# 1. On pve01: verify 802.1Q VLAN tags (-e prints Ethernet + VLAN IDs) on the trunk bridge
sudo tcpdump -i vmbr0 -nne 'vlan and (port 53 or port 443)' -c 20

# 2. On edge-proxy: watch Tailscale overlay packets vs LAN-forwarded packets simultaneously
sudo tcpdump -i tailscale0 -n 'port 443 or port 53' -c 20
sudo tcpdump -i eth0 -n 'host 192.168.20.20 and port 2283' -c 20

# 3. Detect asymmetric routing drops (SYN arrives on eth0, SYN-ACK exits a different route)
sudo tcpdump -i any -n 'tcp[tcpflags] & (tcp-syn|tcp-rst) != 0 and host 192.168.20.20'
```

**What to look for**:
- **Missing `vlan 20` / `vlan 30` tag on `vmbr0`**: Managed switch port is configured as an untagged `Access` port instead of a tagged `Trunk` port.
- **`SYN` seen on `eth0` with zero `SYN-ACK` returning through `edge-proxy`**: Classic asymmetric routing caused by disabling Tailscale SNAT (`--snat-subnet-routes=false`) without adding the static return route (`100.64.0.0/10 -> 192.168.20.10`) on the LAN default gateway.

</doc-step>

</doc-steps>

### Pre-Migration Production Readiness Gate

Before migrating household phones, password vaults, and photo libraries onto this network architecture, verify all six invariants pass simultaneously:

| Verification Gate | Pass Criterion | Verification Method |
| :--- | :--- | :--- |
| **Zero Open WAN Ports** | 0 open TCP/UDP ports on residential WAN IP | External `nmap -sS -Pn <wan-ip>` from cellular hotspot / VPS |
| **Zero Public DNS / CT Leakage** | `NXDOMAIN` for `photos.home.example.com`; only `*.home.example.com` in CT logs | `dig @1.1.1.1` + search `example.com` on `crt.sh` |
| **LAN Wire-Speed + Offline Survival** | Full 1–10 Gbps transfer to `photos.home.example.com` with WAN fiber unplugged | Temporarily unplug WAN cable; verify `immich` + `vault` remain live on LAN |
| **Direct P2P Remote Path** | `direct` UDP path from cellular 5G to `edge-proxy` (non-DERP) | `tailscale ping edge-proxy` on 5G with Wi-Fi disabled |
| **Dual-DNS Failover** | Household internet & `*.home.example.com` stay up when `dns01` is shut down | Stop `dns01` LXC; verify seamless failover to `dns02` (`192.168.20.54`) |
| **IoT VLAN Containment** | Host on VLAN 30 cannot ping `1.1.1.1` or `192.168.10.10` / `192.168.20.20` | Connect test laptop to VLAN 30 port; confirm 100% drop + firewall log hit |

