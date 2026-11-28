# OrbStack, Split-Horizon Local Proxies, FIDO2 SSH & DuckDB CLI

The final mile of macOS engineering friction lives in the infrastructure layer: bloated Linux VMs pinning $8\,\text{GB}$ of wired RAM, TUN proxies (`Surge`, `sing-box`, `Clash Mihomo`, corporate Zscaler) hijacking `localhost` gRPC and `.local` DNS, plaintext `~/.ssh/id_ed25519` keys exposed to malicious package postinstall scripts, and spinning up heavyweight Docker Postgres containers just to inspect a $2\,\text{GB}$ Parquet dump.

---

## 1. OrbStack: Dynamic-Memory Apple Silicon Containers & `*.orb.local`

Docker Desktop on macOS historically allocated a static memory slab inside `Virtualization.framework`, suffered slow `virtiofs` `stat()` storms on `node_modules` mounts, and forced developers to memorize arbitrary host port mappings (`localhost:54321`, `localhost:6380`).

**OrbStack** re-architects the macOS-to-Linux boundary around three mechanisms:
1. **Dynamic Virtio-Balloon Memory**: OrbStack shares a single lightweight Linux kernel across all Docker containers and Linux machines, dynamically inflating/deflating page-cache memory back to macOS within seconds. Idle footprint sits around **$180\text{--}250\,\text{MB}$** instead of $4\text{--}8\,\text{GB}$ wired RAM.
2. **Zero-Config `*.orb.local` Wildcard DNS & Keychain TLS**: Every Compose service automatically resolves at `https://<service>.<project>.orb.local` (with automatic HTTP/2 + WebSocket + gRPC reverse proxying and a locally trusted macOS System Keychain Root CA)—eliminating port collisions across microservices and `mkcert` boilerplate.
3. **Transparent Rosetta 2 `amd64` Execution**: Legacy `linux/amd64` vendor images (Oracle XE, older enterprise sidecars) run via Apple's Rosetta 2 AOT translation inside Linux namespaces at $75\text{--}85\%$ native speed without QEMU instruction-emulation stalls.

---

## 2. Taming macOS Proxies: TUN Fake-IP vs. `HTTP_PROXY` Split-Routing

Running a programmable proxy client (**`sing-box`**, **Surge**, **Clash Mihomo**) alongside corporate VPNs, OrbStack, and gRPC microservices is the #1 source of phantom networking bugs on macOS workstations.

### The Two Classic Failure Modes
1. **Fake-IP (`198.18.0.0/15` RFC 2544) DNS Hijacking**: In Fake-IP TUN mode, the virtual `utun` resolver intercepts *every* DNS query and immediately returns a synthetic IP like `198.18.0.42`. While fast for browsers, it **catastrophically breaks**:
   - **OrbStack `*.orb.local` & mDNS**: Traffic meant for OrbStack's local bridge gets routed into the proxy tunnel and fails with `502 Bad Gateway` or TLS SAN mismatch.
   - **SSH `CheckHostIP` & Corporate Split-VPNs**: `.internal` or `.corp` bastion hostnames resolve to `198.18.x.x` instead of the WireGuard/IPsec `10.x.0.0/8` interface.
2. **Inconsistent `HTTP_PROXY` / `NO_PROXY` Parsers**: `curl`, Python `httpx`, Node `undici`, Rust `reqwest`, and Go `grpc-go` parse `NO_PROXY` subtly differently:
   - Go and `curl` match `.orb.local` domain suffixes, whereas **CIDR blocks** (`10.0.0.0/8`) in `NO_PROXY` are ignored by `libcurl`!
   - If `NO_PROXY` omits `127.0.0.1` or `[::1]`, `grpc-go` sends an `HTTP/1.1 CONNECT localhost:50051` request to your local HTTP proxy, breaking HTTP/2 trailers (`rpc error: code = Unavailable`).

<doc-tabs>
  <doc-tab title="Canonical Shell NO_PROXY & Split-Horizon Rules">

```zsh
# ~/.zshenv — Canonical Cross-SDK Proxy Bypass (set BOTH lowercase & uppercase!)
local _no_proxy_list=(
  "localhost"
  "127.0.0.1"
  "::1"
  ".local"
  ".orb.local"
  ".internal"
  ".corp.example.com"
  "169.254.169.254"   # Cloud metadata / local link-local
)
export no_proxy="${(j:,:)_no_proxy_list}"
export NO_PROXY="$no_proxy"

# Verify macOS scoped DNS resolution order (never trust `dig` alone—macOS apps use mDNSResponder!):
# $ dscacheutil -q host -a name api.ledger.orb.local
# $ scutil --dns | rg -A 6 'resolver #'
```

**`sing-box` / Surge TUN Hardening Checklist**:
- Prefer **Real-IP + Domain Sniffing** (`route.auto_detect_interface = true`, `sniff = true`) over blanket Fake-IP, OR add explicit **`fake-ip-filter`** exclusions for `*.orb.local`, `*.local`, `*.internal`, `*.lan`, and `localhost`.
- Exclude RFC 1918 & OrbStack bridge subnets (`198.19.248.0/21`, `127.0.0.0/8`) via `inet4_route_exclude_address` so local container packets never enter userspace `utun` copying.

  </doc-tab>
  <doc-tab title="FIDO2 Hardware SSH (ed25519-sk) + Git Signing">

Plaintext `~/.ssh/id_ed25519` files—even passphrase-protected ones once loaded into an unrestricted `ssh-agent`—can be abused by malicious npm/PyPI build scripts. **OpenSSH 8.2+ FIDO2 (`ed25519-sk`)** keeps the private scalar permanently inside a **YubiKey 5** (or Apple Secure Enclave via **Secretive**), requiring a physical capacitive touch per session:

```zsh
# Generate hardware-bound resident FIDO2 key (always provision Primary + Backup YubiKey!)
ssh-keygen -t ed25519-sk -O resident -O verify-required -O application=ssh:prod-2027 \
  -C "yubikey-5c-nano" -f ~/.ssh/id_ed25519_sk
```

```sshconfig
# ~/.ssh/config — Multiplexing avoids touching YubiKey on every git fetch!
Host *.prod.internal github.com
    IdentityFile ~/.ssh/id_ed25519_sk
    IdentitiesOnly yes
    ControlMaster auto
    ControlPath ~/.ssh/cm-%r@%h:%p
    ControlPersist 15m
```

```ini
# ~/.gitconfig — Cryptographic SSH Commit Signing (Zero GPG Keyring Pain)
[gpg]
    format = ssh
[user]
    signingkey = ~/.ssh/id_ed25519_sk.pub
[commit]
    gpgsign = true
```

  </doc-tab>
  <doc-tab title="DuckDB + jq/yq Zero-Server Analytics">

```sql
-- Query remote S3 Parquet + local JSON logs directly inside Ghostty:
-- $ duckdb -c "..."
INSTALL httpfs; LOAD httpfs;

SELECT
  service_name,
  approx_quantile(latency_ms, 0.99) AS p99_ms,
  count(*) FILTER (WHERE status >= 500) AS err_5xx
FROM read_parquet('~/Downloads/traces_2026_11_*.parquet')
WHERE ts >= TIMESTAMP '2026-11-28 00:00:00'
GROUP BY ALL
ORDER BY p99_ms DESC
LIMIT 10;
```

  </doc-tab>
</doc-tabs>

---

## 3. DuckDB CLI: Vectorized Local OLAP Without a Database Server

Why does **`duckdb`** aggregate $50\,\text{million}$ Parquet rows on an M4 MacBook in **$240\,\text{ms}$** while `pandas` runs out of memory after $9\,\text{seconds}$?
1. **Projection & Row-Group Zone-Map Pruning**: Parquet stores min/max statistics (`zone maps`) per column chunk. Selecting 3 columns out of 80 with a `WHERE ts >= ...` predicate skips reading $>92\%$ of file bytes before decompression even starts:

$$
T_{\text{query}} = \frac{B_{\text{selected\_cols}} \cdot (1 - \sigma_{\text{zonemap}})}{\text{BW}_{\text{NVMe}}} + \frac{N_{\text{rows}} \cdot c_{\text{SIMD}}}{P_{\text{cores}}}
$$

2. **2048-Tuple L1-Cache Vectorized Execution**: DuckDB processes streaming batches of $2{,}048$ typed values that fit entirely inside Apple Silicon's $128\text{--}192\,\text{KB}$ L1 data cache per core, spilling gracefully to disk when joins exceed available unified memory. Pair `duckdb -json` with **`jq`** and **`yq`** for surgical Kubernetes manifest and JSON API transformations.

> [!IMPORTANT]
> **Diagnostic Rule on macOS**: Never debug DNS issues on macOS using `dig` or `nslookup`! Both tools bypass Apple's system `mDNSResponder` and ignore `/etc/resolver/*` scoped resolvers (used by OrbStack, Tailscale MagicDNS, and corporate VPNs). Always run **`dscacheutil -q host -a name <hostname>`** and **`scutil --dns`**.

---

## 4. Interactive Tracer: macOS Packet Routing & Split-Horizon Proxy TUI

Select a developer network destination and toggle the macOS proxy configuration mode to trace exact packet hops across `Process Env`, `mDNSResponder`, `utun / OrbStack bridge`, and `TLS / ALPN / FIDO2` handshakes.

```html preview title="Ghostty Packet-Routing & Split-Horizon Proxy Tracer TUI"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --p-bg: #0b1017;
    --p-chrome: #151c27;
    --p-border: #273346;
    --p-fg: #e2e8f0;
    --p-dim: #7f8ea3;
    --p-ok: #3fb950;
    --p-warn: #e3b341;
    --p-err: #f85149;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    background: transparent;
    padding: 6px;
    color: var(--p-fg);
  }
  .win {
    background: var(--p-bg);
    border: 1px solid var(--p-border);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: 0 12px 30px rgba(0,0,0,0.34);
  }
  .hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background: var(--p-chrome);
    border-bottom: 1px solid var(--p-border);
    font-size: 11.5px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .dots { display: flex; gap: 7px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .controls {
    padding: 9px 12px;
    background: #101722;
    border-bottom: 1px solid var(--p-border);
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    font-size: 11px;
  }
  @media (max-width: 680px) { .controls { grid-template-columns: 1fr; } }
  .ctrl-lbl { color: var(--p-dim); margin-bottom: 4px; font-size: 10.5px; }
  select {
    width: 100%;
    background: #172131;
    color: #fff;
    border: 1px solid var(--p-border);
    border-radius: 4px;
    padding: 5px 8px;
    font-family: inherit;
    font-size: 11px;
    outline: none;
  }
  select:focus { border-color: var(--docs-accent, #38bdf8); }
  .hops-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    padding: 12px;
    border-bottom: 1px solid var(--p-border);
    background: #090d13;
  }
  @media (max-width: 720px) { .hops-grid { grid-template-columns: repeat(2, 1fr); } }
  .hop-card {
    background: #111824;
    border: 1px solid var(--p-border);
    border-radius: 6px;
    padding: 8px 9px;
    font-size: 10.5px;
    line-height: 1.45;
  }
  .hop-card.ok { border-color: rgba(63,185,80,0.55); }
  .hop-card.err { border-color: rgba(248,81,73,0.75); background: rgba(248,81,73,0.06); }
  .hop-num { font-size: 9.5px; color: var(--p-dim); text-transform: uppercase; }
  .hop-title { font-weight: 700; color: #fff; margin: 2px 0 4px; }
  .hop-detail { color: #cbd5e1; }
  .diag-split {
    display: grid;
    grid-template-columns: 1.1fr 0.9fr;
    border-bottom: 1px solid var(--p-border);
  }
  @media (max-width: 680px) { .diag-split { grid-template-columns: 1fr; } }
  .diag-pane { padding: 10px 12px; font-size: 11px; line-height: 1.55; }
  .diag-pane + .diag-pane { border-left: 1px solid var(--p-border); background: #0d131d; }
  @media (max-width: 680px) { .diag-pane + .diag-pane { border-left: 0; border-top: 1px solid var(--p-border); } }
  .status-bar {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    background: #131b27;
    font-size: 10.5px;
    color: var(--p-dim);
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
</head>
<body>
<div class="win">
  <div class="hdr">
    <div class="dots">
      <span class="dot" style="background:#ff5f57"></span>
      <span class="dot" style="background:#febc2e"></span>
      <span class="dot" style="background:#28c840"></span>
    </div>
    <div><strong>ghostty</strong> &mdash; scutil-route-tracer &mdash; Apple Silicon Network Stack</div>
    <div id="verdictBadge"></div>
  </div>

  <div class="controls">
    <div>
      <div class="ctrl-lbl">1. Select Outbound CLI / SDK Probe:</div>
      <select id="probeSelect">
        <option value="orb">curl https://api.ledger.orb.local/health (OrbStack)</option>
        <option value="grpc">grpcurl -plaintext localhost:50051 (Go HTTP/2 gRPC)</option>
        <option value="ssh">ssh bastion.corp.internal (YubiKey ed25519-sk + VPN)</option>
        <option value="pypi">uv sync -&gt; https://pypi.org/simple/ (Geo-routed Registry)</option>
      </select>
    </div>
    <div>
      <div class="ctrl-lbl">2. Select macOS Proxy / TUN Architecture:</div>
      <select id="modeSelect">
        <option value="hardened" selected>Hardened 2027: Real-IP TUN + Split DNS + NO_PROXY</option>
        <option value="broken">Broken Default: Fake-IP 198.18.0.0/15 + Blind HTTP_PROXY</option>
        <option value="envonly">Partial: HTTP_PROXY=127.0.0.1:7890 Only (No TUN)</option>
      </select>
    </div>
  </div>

  <div class="hops-grid" id="hopsGrid"></div>

  <div class="diag-split">
    <div class="diag-pane">
      <div style="color:var(--docs-accent,#38bdf8);font-weight:700;margin-bottom:4px">&#10095; dscacheutil &amp; scutil --dns inspection</div>
      <pre id="dnsOutput" style="white-space:pre-wrap;color:#cbd5e1"></pre>
    </div>
    <div class="diag-pane">
      <div style="color:#e3b341;font-weight:700;margin-bottom:4px">Root-Cause &amp; Remediation</div>
      <div id="remedyText" style="color:#cbd5e1"></div>
    </div>
  </div>

  <div class="status-bar">
    <div>OrbStack VM: 210MB Balloon | SSH ControlPersist: 15m (ed25519-sk)</div>
    <div id="rttReadout"></div>
  </div>
</div>

<script>
(function() {
  var SCENARIOS = {
    orb: {
      hardened: {
        ok: true, rtt: "0.6 ms (direct bridge)",
        hops: [
          { t: "SDK / NO_PROXY", ok: true, d: "Matches .orb.local in NO_PROXY; skips HTTP_PROXY." },
          { t: "mDNSResponder", ok: true, d: "/etc/resolver/orb.local -> 198.19.249.2 (Real IP)." },
          { t: "Kernel Route", ok: true, d: "inet4_route_exclude bypasses utun; hits bridge100." },
          { t: "TLS Handshake", ok: true, d: "OrbStack Root CA valid; HTTP/2 200 OK." }
        ],
        dns: "resolver #8 (domain: orb.local)\n  nameserver[0] : 198.19.248.254\n  ip_address    : 198.19.249.2 (excluded from utun4)",
        fix: "Clean zero-hop path: fake-ip-filter excludes *.orb.local and NO_PROXY prevents HTTP CONNECT wrapping."
      },
      broken: {
        ok: false, rtt: "FAIL (502 / TLS Mismatch)",
        hops: [
          { t: "SDK / NO_PROXY", ok: false, d: "NO_PROXY unset -> sends CONNECT api.ledger.orb.local." },
          { t: "mDNSResponder", ok: false, d: "TUN Fake-IP hijacks query -> returns 198.18.0.77!" },
          { t: "Kernel Route", ok: false, d: "198.18.0.0/15 sucked into utun4 remote proxy rule." },
          { t: "TLS Handshake", ok: false, d: "Remote SOCKS node cannot resolve .orb.local -> 502." }
        ],
        dns: "resolver #1 (utun4 Fake-IP hijack)\n  nameserver[0] : 198.18.0.2\n  fake_ip       : 198.18.0.77  <-- HIJACKED!",
        fix: "Add '*.orb.local' to sing-box/Surge fake-ip-filter AND export NO_PROXY='.orb.local,localhost,127.0.0.1'."
      },
      envonly: {
        ok: true, rtt: "1.4 ms (via local proxy loopback)",
        hops: [
          { t: "SDK / NO_PROXY", ok: true, d: "If NO_PROXY includes .orb.local, bypasses 127.0.0.1:7890." },
          { t: "mDNSResponder", ok: true, d: "Native /etc/resolver/orb.local resolves 198.19.249.2." },
          { t: "Kernel Route", ok: true, d: "Direct macOS bridge interface delivery." },
          { t: "TLS Handshake", ok: true, d: "Keychain Root CA verified; HTTP/2 200 OK." }
        ],
        dns: "resolver #8 (domain: orb.local)\n  ip_address : 198.19.249.2 (No TUN hijack active)",
        fix: "Works for HTTP-aware CLIs, but CLIs ignoring HTTP_PROXY (like raw TCP/SSH) won't traverse external proxies when needed."
      }
    },
    grpc: {
      hardened: {
        ok: true, rtt: "0.3 ms (lo0 HTTP/2)",
        hops: [
          { t: "grpc-go Dialer", ok: true, d: "NO_PROXY matches localhost & 127.0.0.1; direct dial." },
          { t: "Loopback Resolve", ok: true, d: "localhost -> ::1 / 127.0.0.1 immediately." },
          { t: "lo0 Interface", ok: true, d: "Zero utun capture; kernel loopback fastpath." },
          { t: "HTTP/2 Trailers", ok: true, d: "gRPC status=0 OK; streaming frames intact." }
        ],
        dns: "host: localhost -> 127.0.0.1, ::1\ninterface: lo0 (MTU 16384)",
        fix: "Both lowercase no_proxy and uppercase NO_PROXY include localhost, 127.0.0.1, and ::1."
      },
      broken: {
        ok: false, rtt: "FAIL (rpc Unavailable)",
        hops: [
          { t: "grpc-go Dialer", ok: false, d: "HTTP_PROXY set without NO_PROXY -> issues HTTP/1.1 CONNECT!" },
          { t: "Proxy Listener", ok: false, d: "127.0.0.1:7890 rejects loopback or downgrades framing." },
          { t: "utun / Loopback", ok: false, d: "Proxy loop detection drops localhost:50051." },
          { t: "HTTP/2 Trailers", ok: false, d: "rpc error: code = Unavailable desc = Bad Gateway." }
        ],
        dns: "HTTP_PROXY=http://127.0.0.1:7890\nNO_PROXY=(empty)  <-- grpc-go tunnels localhost!",
        fix: "grpc-go honors HTTP_PROXY even for localhost unless NO_PROXY explicitly lists 'localhost,127.0.0.1,::1'."
      },
      envonly: {
        ok: true, rtt: "0.3 ms (with NO_PROXY)",
        hops: [
          { t: "grpc-go Dialer", ok: true, d: "NO_PROXY bypasses 127.0.0.1:7890 cleanly." },
          { t: "Loopback Resolve", ok: true, d: "127.0.0.1 resolved via /etc/hosts." },
          { t: "lo0 Interface", ok: true, d: "Direct kernel socket." },
          { t: "HTTP/2 Trailers", ok: true, d: "gRPC reflection & unary calls succeed." }
        ],
        dns: "NO_PROXY=localhost,127.0.0.1,::1 -> direct lo0 socket",
        fix: "Always pair HTTP_PROXY with NO_PROXY in ~/.zshenv so Go/Rust/Python gRPC clients skip proxy CONNECT."
      }
    },
    ssh: {
      hardened: {
        ok: true, rtt: "18 ms (Corp WireGuard + YubiKey)",
        hops: [
          { t: "OpenSSH Client", ok: true, d: "ControlMaster ~/.ssh/cm-* reuses mux socket." },
          { t: "Scoped Corp DNS", ok: true, d: "/etc/resolver/corp.internal -> 10.24.8.15." },
          { t: "utun2 Corp VPN", ok: true, d: "10.0.0.0/8 excluded from sing-box; enters Corp VPN." },
          { t: "FIDO2 ed25519-sk", ok: true, d: "Hardware signature verified (1 touch per 15m)." }
        ],
        dns: "resolver #4 (domain: corp.internal)\n  nameserver[0] : 10.24.0.2 (utun2 WireGuard)\n  address       : 10.24.8.15",
        fix: "10.0.0.0/8 route exclusion + *.corp.internal fake-ip-filter keeps corporate SSH strictly on the VPN interface."
      },
      broken: {
        ok: false, rtt: "FAIL (Connection Timed Out)",
        hops: [
          { t: "OpenSSH Client", ok: true, d: "Invokes getaddrinfo(bastion.corp.internal)." },
          { t: "Fake-IP Hijack", ok: false, d: "sing-box intercepts before utun2 -> 198.18.1.90!" },
          { t: "Wrong Interface", ok: false, d: "SSH SYN sent to public proxy instead of Corp VPN." },
          { t: "FIDO2 ed25519-sk", ok: false, d: "Never reached; TCP SYN timeout after 15s." }
        ],
        dns: "bastion.corp.internal -> 198.18.1.90 (Fake-IP)\nExpected 10.24.8.15 via utun2!",
        fix: "Never let consumer TUN proxies override corporate /etc/resolver/<domain> split-DNS or RFC 1918 routes."
      },
      envonly: {
        ok: true, rtt: "18 ms (Raw TCP ignores HTTP_PROXY)",
        hops: [
          { t: "OpenSSH Client", ok: true, d: "OpenSSH ignores HTTP_PROXY unless ProxyCommand set." },
          { t: "Scoped Corp DNS", ok: true, d: "mDNSResponder queries 10.24.0.2 cleanly." },
          { t: "utun2 Corp VPN", ok: true, d: "Routes over 10.24.0.0/16." },
          { t: "FIDO2 ed25519-sk", ok: true, d: "Touch ID / YubiKey hardware attestation OK." }
        ],
        dns: "bastion.corp.internal -> 10.24.8.15 (native mDNSResponder)",
        fix: "Clean corporate SSH, though non-HTTP CLIs needing external egress won't be proxied without TUN."
      }
    },
    pypi: {
      hardened: {
        ok: true, rtt: "34 ms (HTTP/2 Multiplexed Wheel)",
        hops: [
          { t: "uv Rust Client", ok: true, d: "reqwest pools HTTP/2 streams + ~/.cache/uv check." },
          { t: "DNS / Sniffing", ok: true, d: "TLS SNI pypi.org matched by domain rule." },
          { t: "utun4 Fast Egress", ok: true, d: "Routed via low-latency regional edge." },
          { t: "TLS 1.3 + SHA256", ok: true, d: "Wheel hash verified against uv.lock; APFS cloned." }
        ],
        dns: "domain_suffix: pypi.org, files.pythonhosted.org -> proxy-fast\nTLS 1.3 ALPN h2 verified",
        fix: "Domain-based SNI routing accelerates public package registries while keeping local/corp traffic untouched."
      },
      broken: {
        ok: true, rtt: "41 ms (Works, but fragile cert cache)",
        hops: [
          { t: "uv Rust Client", ok: true, d: "Connects via HTTP_PROXY CONNECT tunnel." },
          { t: "Fake-IP DNS", ok: true, d: "198.18.0.19 mapped inside proxy table." },
          { t: "Double Wrapping", ok: false, d: "HTTP_PROXY + TUN active simultaneously (extra hop)." },
          { t: "TLS 1.3 + SHA256", ok: true, d: "End-to-end TLS still validates pypi.org cert." }
        ],
        dns: "WARN: Both HTTP_PROXY and utun4 active -> redundant loopback copy",
        fix: "Works for public HTTPS, but double-wrapping wastes CPU and breaks localhost/VPN siblings."
      },
      envonly: {
        ok: true, rtt: "36 ms (HTTP CONNECT)",
        hops: [
          { t: "uv Rust Client", ok: true, d: "uv native reqwest respects HTTPS_PROXY." },
          { t: "Proxy DNS", ok: true, d: "Remote resolver resolves files.pythonhosted.org." },
          { t: "Loopback Tunnel", ok: true, d: "127.0.0.1:7890 -> upstream." },
          { t: "TLS 1.3 + SHA256", ok: true, d: "Wheel verified & unpacked into ~/.cache/uv." }
        ],
        dns: "HTTPS_PROXY=http://127.0.0.1:7890 -> remote DNS resolution",
        fix: "Clean for uv/curl/pnpm, provided NO_PROXY guards internal hosts."
      }
    }
  };

  function render() {
    var p = document.getElementById("probeSelect").value;
    var m = document.getElementById("modeSelect").value;
    var data = SCENARIOS[p][m];

    var vb = document.getElementById("verdictBadge");
    vb.innerHTML = data.ok
      ? "<span style='color:var(--p-ok);font-weight:700'>&#10003; ROUTE HEALTHY</span>"
      : "<span style='color:var(--p-err);font-weight:700'>&#10007; SPLIT-HORIZON FAILURE</span>";

    var hg = document.getElementById("hopsGrid");
    hg.innerHTML = data.hops.map(function(h, idx) {
      return "<div class='hop-card " + (h.ok ? "ok" : "err") + "'>" +
        "<div class='hop-num'>Hop " + (idx + 1) + " " + (h.ok ? "[PASS]" : "[BREAK]") + "</div>" +
        "<div class='hop-title'>" + h.t + "</div>" +
        "<div class='hop-detail'>" + h.d + "</div></div>";
    }).join("");

    document.getElementById("dnsOutput").textContent = data.dns;
    document.getElementById("remedyText").textContent = data.fix;
    document.getElementById("rttReadout").textContent = "Result: " + data.rtt;
  }

  document.getElementById("probeSelect").addEventListener("change", render);
  document.getElementById("modeSelect").addEventListener("change", render);
  render();
})();
</script>
</body>
</html>
```
