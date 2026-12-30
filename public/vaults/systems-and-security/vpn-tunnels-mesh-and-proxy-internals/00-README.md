# VPN, Virtual Tunneling & Programmable Proxy Architecture

## Why Virtualized Packet Engineering Matters

In everyday developer shorthand, "VPN" conflates three fundamentally different packet-switching machines spanning OSI Layers 2 through 7: kernel-resident **encrypted packet tunnels** (`WireGuard`, `IPsec`), **identity-aware peer-to-peer mesh overlays** (`Tailscale`, `Nebula`), and **programmable split-routing TUN proxy engines** (`sing-box`, `Clash Mihomo`, `Surge`). Treating these stacks as interchangeable black boxes breeds production incidents that baffle application engineers: `TCP SYN` handshakes succeed while `16 KiB` TLS records hang forever behind a silent `1420 B` Path MTU blackhole, a missing `0xca6c` socket mark (`fwmark`) traps a daemon into encrypting its own encrypted UDP packets at `100%` CPU, or tunneling TCP inside TCP collapses a `500 Mbps` WAN link to `3 Mbps` under `1.5%` packet loss. Mastering virtual NICs (`TUN/TAP 虚拟网卡`), kernel policy routing (`策略路由 Policy Routing`), and encapsulation congestion physics turns opaque connectivity bugs into deterministic wire-level invariants.

---

## 1. Taxonomy of What Programmers Call "VPNs"

Modern virtual networking software cleanly partitions into three architectural families based on **where inner transport state is terminated** and **how forwarding decisions are computed**:

1. **Family A — L2/L3 Encrypted Packet Tunnels (`IPsec/IKEv2`, `OpenVPN`, `WireGuard`, `Cloudflare WARP MASQUE`)**: Operates purely on raw Layer 3 IP packets (`TUN`) or Layer 2 Ethernet frames (`TAP`). Neither client nor gateway reconstructs inner TCP streams or parses TLS/HTTP headers. Forwarding is driven strictly by destination CIDR prefixes—such as Linux `XFRM` Security Policies in IPsec or **Cryptokey Routing** (`AllowedIPs` radix trie mapping `{CIDR -> Peer Curve25519 Public Key}`) in WireGuard.
2. **Family B — Identity-Aware Zero-Trust Mesh Overlays (`Tailscale` / `Headscale`, `NetBird`, `Nebula`, `ZeroTier`)**: Decouples an OIDC/SSO-authenticated **control plane** (coordinating node public keys, ephemeral NAT endpoints, and Fine-Grained ACL graphs) from a peer-to-peer **data plane** (`WireGuard` or Noise `IK`). Instead of tromboning East-West traffic through a central corporate concentrator, nodes punch direct UDP pinholes across symmetric/cone NATs via **STUN + ICE-lite + birthday-paradox probing**, falling back to encrypted relay servers (`DERP`) only while direct path discovery converges.
3. **Family C — Programmable L3-to-L7 Split-Routing TUN Engines (`sing-box`, `Clash Mihomo`, `Surge`, `Shadowrocket`, `Xray/VLESS`, `Hysteria 2`)**: Captures raw IP packets from a `TUN` interface (or Linux `nftables` `TPROXY` 透明代理 / 旁路由), **terminates** inner TCP/UDP sessions locally inside an in-process **userspace TCP/IP stack** (`gVisor netstack` or `lwIP`), recovers target domain names via **Fake-IP** (`RFC 2544` `198.18.0.0/15` synthetic DNS mapping) or TLS `ClientHello` SNI sniffing, evaluates a **DAG of split-routing rules** (`分流 Split-Tunneling` by domain suffix trie, GeoIP MMDB, BGP ASN, or process path/UID), and multiplexes outbound byte streams over Direct sockets, WireGuard, TLS/Reality, or HTTP/3 QUIC.

```html preview title="Taxonomy of What Programmers Call 'VPNs'"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Taxonomy of What Programmers Call &#x27;VPNs&#x27;</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 2800ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1220px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 1220px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Systems And Security</p>
    <h1>Taxonomy of What Programmers Call &#x27;VPNs&#x27;</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1220 1072" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Taxonomy of What Programmers Call &#x27;VPNs&#x27;</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 1. Taxonomy of What Programmers Call &quot;VPNs&quot; illustrating relationships across App Socket (TCP/UDP), Kernel FIB -&gt; tun0 / wg0, AEAD Seal Raw IP Packet (No L4 Termination), Single VPN Concentrator </desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 202,140 V 172 Q 202,180 210,180 H 322 Q 330,180 330,188 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 334,360 V 392 Q 334,400 342,400 H 352 Q 360,400 360,408 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 364,584 V 612 Q 364,620 356,620 H 216 Q 208,620 208,628 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 212,820 V 848 Q 212,856 220,856 H 592 Q 600,856 600,864 V 924" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 456,144 V 188 Q 456,196 464,196 H 557 Q 565,196 565,204 V 296" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 722,140 V 204 Q 722,212 714,212 H 643 Q 635,212 635,220 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 639,364 V 408 Q 639,416 647,416 H 1124 Q 1132,416 1132,424 V 628 Q 1132,636 1124,636 H 509 Q 501,636 501,644 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 569,364 V 424 Q 569,432 577,432 H 596 Q 604,432 604,440 V 516" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 608,580 V 644 Q 608,652 600,652 H 507 a 6,6 0 0,0 -12,0 H 447 Q 439,652 439,660 V 752" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 982,144 V 220 Q 982,228 974,228 H 878 Q 870,228 870,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 874,364 V 440 Q 874,448 866,448 H 852 Q 844,448 844,456 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 809,584 V 660 Q 809,668 801,668 H 736 Q 728,668 728,676 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 879,584 V 676 Q 879,684 887,684 H 992 Q 1000,684 1000,692 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 722,140 V 204 Q 722,212 714,212 H 643 Q 635,212 635,220 V 296"/>
        <rect class="dd-mask" x="462" y="177" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="510" y="186" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SIGNALING ONLY…</text>
        <rect class="dd-mask" x="766" y="617" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="816" y="626" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DIRECT UDP HOLE…</text>
        <rect class="dd-mask" x="612" y="468" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="660" y="477" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ENCRYPTED DERP…</text>
        <rect class="dd-mask" x="736" y="704" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="786" y="713" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DIRECT (DOMESTI…</text>
        <rect class="dd-mask" x="890" y="665" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="940" y="674" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PROXY (L4 STREA…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: App Socket (TCP/UDP), Control Plane (OIDC Keys + ACLs + Endpoints), App">
          <rect class="dd-mask" x="112" y="76" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="112" y="76" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="120" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="136" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="202" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">App Socket (TCP/UDP)</text>
          <rect class="dd-mask" x="344" y="76" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="344" y="76" width="224" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="352" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="368" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="456" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Control Plane (OIDC Keys +</text>
          <text class="dd-txt-ink" x="456" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ACLs + Endpoints)</text>
          <rect class="dd-mask" x="620" y="76" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="76" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="628" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="644" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="722" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">App Socket (100.64.x.y)</text>
          <rect class="dd-mask" x="876" y="76" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="876" y="76" width="212" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="884" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="900" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="982" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">App Socket + Fake-IP DNS</text>
          <text class="dd-txt-ink" x="982" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(198.18.x.y)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Kernel FIB -&gt; tun0 / wg0, Userspace/Kernel WireGuard + STUN/ICE Agent, ">
          <rect class="dd-mask" x="224" y="296" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="296" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="232" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="246" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="330" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kernel FIB -&gt; tun0 / wg0</text>
          <rect class="dd-mask" x="488" y="296" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="488" y="296" width="224" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="496" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="510" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="600" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Userspace/Kernel WireGuard</text>
          <text class="dd-txt-ink" x="600" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">+ STUN/ICE Agent</text>
          <text class="dd-wm-accent" x="704" y="358" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="764" y="296" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="764" y="296" width="212" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="772" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="788" y="311" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="870" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TUN Capture -&gt; Userspace</text>
          <text class="dd-txt-ink" x="870" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Netstack (gVisor / lwIP)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: AEAD Seal Raw IP Packet (No L4 Termination), DERP Relay, Domain / SNI /">
          <rect class="dd-mask" x="244" y="516" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="244" y="516" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="252" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="266" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AEAD Seal Raw IP Packet (No</text>
          <text class="dd-txt-ink" x="360" y="569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L4 Termination)</text>
          <rect class="dd-mask" x="528" y="516" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="516" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="550" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="604" y="559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DERP Relay</text>
          <rect class="dd-mask" x="732" y="516" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="732" y="516" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="740" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="754" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="844" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Domain / SNI / GeoIP / ASN</text>
          <text class="dd-txt-ink" x="844" y="569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ Process Rule DAG</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Single VPN Concentrator (UDP :51820 / :4500 / :443), Peer Node (100.64.">
          <rect class="dd-mask" x="88" y="752" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="752" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="758" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="767" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="204" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Single VPN Concentrator (UDP</text>
          <text class="dd-txt-ink" x="204" y="805" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">:51820 / :4500 / :443)</text>
          <rect class="dd-mask" x="372" y="752" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="752" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="758" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="767" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="795" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Peer Node (100.64.z.w)</text>
          <rect class="dd-mask" x="620" y="752" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="752" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="628" y="758" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="642" y="767" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="728" y="795" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Physical NIC (eth0 / en0)</text>
          <rect class="dd-mask" x="888" y="752" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="888" y="752" width="224" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="896" y="758" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="910" y="767" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="1000" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VLESS-TLS / Hysteria2 QUIC</text>
          <text class="dd-txt-ink" x="1000" y="805" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ Trojan Outbound</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Target Host / Corp Subnet">
          <rect class="dd-mask" x="492" y="924" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="924" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="930" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="939" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="600" y="967" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Target Host / Corp Subnet</text>
        </g>
        <line class="dd-rule" x1="40" y1="1020" x2="1180" y2="1020" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1036" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1048" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1048" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-external" x="285" y="1048" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="405" y="1048" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="525" y="1048" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="545" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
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
