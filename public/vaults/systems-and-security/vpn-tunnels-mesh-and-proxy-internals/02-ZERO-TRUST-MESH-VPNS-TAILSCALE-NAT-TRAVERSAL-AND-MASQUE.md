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

```html preview title="Control Plane vs. Data Plane Split"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Control Plane vs. Data Plane Split</title>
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
      --motion-total: 2240ms;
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
      max-width: 1000px;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Systems And Security</p>
    <h1>Control Plane vs. Data Plane Split</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 920" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-zero-trust-mesh-vpns-tailscale-na-0-title 02-zero-trust-mesh-vpns-tailscale-na-0-desc">
        <title id="02-zero-trust-mesh-vpns-tailscale-na-0-title">Control Plane vs. Data Plane Split</title>
        <desc id="02-zero-trust-mesh-vpns-tailscale-na-0-desc">Architecture diagram for Control Plane vs. Data Plane Split (Tailscale / Headscale illustrating relationships across OIDC / SAML IdP (Okta / GitHub / Passkeys), Control Server (Noise over HTTP/2) Pubkey Registry + ACL Gr Key terms: unlinkable.</desc>
        <defs>
          <pattern id="02-zero-trust-mesh-vpns-tailscale-na-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-zero-trust-mesh-vpns-tailscale-na-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-zero-trust-mesh-vpns-tailscale-na-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-zero-trust-mesh-vpns-tailscale-na-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-zero-trust-mesh-vpns-tailscale-na-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-zero-trust-mesh-vpns-tailscale-na-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 312,144 V 172 Q 312,180 320,180 H 696 Q 704,180 704,188 V 628 Q 704,636 696,636 H 460 Q 452,636 452,644 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-0-arrow)"/>
        <path class="dd-line-accent" d="M 570,144 V 188 Q 570,196 578,196 H 712 Q 720,196 720,204 V 644 Q 720,652 712,652 H 513 Q 505,652 505,660 V 736" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 456,600 V 660 Q 456,668 448,668 H 407 Q 399,668 399,676 V 736" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 516,144 V 204 Q 516,212 508,212 H 470 Q 462,212 462,220 V 296" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-0-arrow)"/>
        <path class="dd-line-muted" d="M 446,396 V 424 Q 446,432 438,432 H 426 Q 418,432 418,440 V 516" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-0-arrow)"/>
        <path class="dd-line-muted" d="M 624,144 V 220 Q 624,228 632,228 H 698 a 6,6 0 0,1 12,0 H 728 Q 736,228 736,236 V 440 Q 736,448 728,448 H 726 a 6,6 0 0,0 -12,0 H 710 a 6,6 0 0,0 -12,0 H 494 Q 486,448 486,456 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 570,144 V 188 Q 570,196 578,196 H 712 Q 720,196 720,204 V 644 Q 720,652 712,652 H 513 Q 505,652 505,660 V 736"/>
        <rect class="dd-mask" x="712" y="402" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="762" y="411" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">IDENTITY CLAIMS…</text>
        <rect class="dd-mask" x="728" y="418" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="778" y="427" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NOISE HTTP/2 MA…</text>
        <rect class="dd-mask" x="464" y="628" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="514" y="637" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NOISE HTTP/2 MA…</text>
        <rect class="dd-mask" x="470" y="248" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="520" y="257" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. DISCO CALL-M…</text>
        <rect class="dd-mask" x="426" y="468" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="472" y="477" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. DISCO RELAY</text>
        <rect class="dd-mask" x="561" y="429" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="611" y="438" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. DIRECT P2P W…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: OIDC / SAML IdP, Peer A (macOS Laptop)">
          <rect class="dd-mask" x="220" y="76" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="220" y="76" width="184" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="228" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="244" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="312" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OIDC / SAML IdP</text>
          <text class="dd-txt-muted" x="312" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Okta / GitHub / Passkeys)</text>
          <rect class="dd-mask" x="456" y="76" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="456" y="76" width="228" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="464" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="480" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="570" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Peer A (macOS Laptop)</text>
          <text class="dd-txt-muted" x="570" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">100.64.0.12 · MachineKey + NodeKey</text>
          <text class="dd-wm-accent" x="676" y="138" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Anycast DERP Relay (:443 TLS)">
          <rect class="dd-mask" x="348" y="296" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="348" y="296" width="212" height="100" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="356" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="372" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="454" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Anycast DERP Relay (:443</text>
          <text class="dd-txt-ink" x="454" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TLS)</text>
          <text class="dd-txt-muted" x="454" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ciphertext-Only Fallback &amp; NAT</text>
          <text class="dd-txt-muted" x="454" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Side-Channel</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Peer B (Prod DB Sidecar · tsnet)">
          <rect class="dd-mask" x="344" y="516" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="344" y="516" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="352" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="366" y="531" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="452" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Peer B (Prod DB Sidecar ·</text>
          <text class="dd-txt-ink" x="452" y="569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">tsnet)</text>
          <text class="dd-txt-muted" x="452" y="587" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">100.64.0.89 · Ephemeral NodeKey</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Control Server (Noise over HTTP/2)">
          <rect class="dd-mask" x="340" y="736" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="340" y="736" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="348" y="742" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="362" y="751" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="452" y="775" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Control Server (Noise over</text>
          <text class="dd-txt-ink" x="452" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HTTP/2)</text>
          <text class="dd-txt-muted" x="452" y="808" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pubkey Registry + ACL Graph</text>
          <text class="dd-txt-muted" x="452" y="821" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Compiler</text>
        </g>
        <line class="dd-rule" x1="40" y1="868" x2="920" y2="868" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="884" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-security" x="40" y="896" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="60" y="904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="170" y="896" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="190" y="904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="290" y="896" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="310" y="904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="400" y="896" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="420" y="904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

```html preview title="Apple iCloud Private Relay: Two-Hop Oblivious MASQUE Archi"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Apple iCloud Private Relay: Two-Hop Oblivious MASQUE Archi</title>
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
      --motion-total: 1680ms;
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
      max-width: 1000px;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Systems And Security</p>
    <h1>Apple iCloud Private Relay: Two-Hop Oblivious MASQUE Archi</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-zero-trust-mesh-vpns-tailscale-na-1-title 02-zero-trust-mesh-vpns-tailscale-na-1-desc">
        <title id="02-zero-trust-mesh-vpns-tailscale-na-1-title">Apple iCloud Private Relay: Two-Hop Oblivious MASQUE Archi</title>
        <desc id="02-zero-trust-mesh-vpns-tailscale-na-1-desc">Sequence diagram for Apple iCloud Private Relay: Two-Hop Oblivious MASQUE Archi illustrating relationships across iOS / macOS Client, Hop 1: Ingress Proxy (Apple) Knows Client IP · Blind to Target, Hop 2: Egress Proxy (C</desc>
        <defs>
          <pattern id="02-zero-trust-mesh-vpns-tailscale-na-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-zero-trust-mesh-vpns-tailscale-na-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-zero-trust-mesh-vpns-tailscale-na-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-zero-trust-mesh-vpns-tailscale-na-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-zero-trust-mesh-vpns-tailscale-na-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-zero-trust-mesh-vpns-tailscale-na-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="120" y1="108" x2="120" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="346" y1="108" x2="346" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="582" y1="108" x2="582" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="798" y1="108" x2="798" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: iOS / macOS Client to Hop 1: Ingress Proxy (Apple) Knows Client…">
          <line class="dd-line-link" x1="120" y1="152" x2="346" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-1-arrow-link)"/>
          <rect class="dd-mask" x="171" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="233" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OUTER QUIC :443 + T…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: iOS / macOS Client to Hop 2: Egress Proxy (Cloudflare / Akamai)…">
          <line class="dd-line-link" x1="120" y1="200" x2="582" y2="200" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-1-arrow-link)"/>
          <rect class="dd-mask" x="171" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="233" y="190" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NESTED MASQUE CONNE…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Hop 2: Egress Proxy (Cloudflare / Akamai)… to Target Server">
          <line class="dd-line-accent" x1="582" y1="248" x2="798" y2="248" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-1-arrow-accent)"/>
          <rect class="dd-mask" x="628" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="690" y="238" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALLOCATES GEO-PRESE…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="40" y="32" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="48" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="64" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="120" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">iOS / macOS Client</text>
        <rect class="dd-mask" x="256" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="256" y="32" width="180" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="264" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="280" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="346" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hop 1: Ingress Proxy</text>
        <text class="dd-txt-ink" x="346" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Apple) Knows Client…</text>
        <rect class="dd-mask" x="492" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="492" y="32" width="180" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="500" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="516" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="582" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hop 2: Egress Proxy</text>
        <text class="dd-txt-ink" x="582" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Cloudflare / Akamai)…</text>
        <rect class="dd-mask" x="728" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="728" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="736" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="750" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="798" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Target Server</text>
        <text class="dd-txt-muted" x="798" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">example.com:443</text>
        <line class="dd-rule" x1="40" y1="320" x2="920" y2="320" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="336" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="352" x2="68" y2="352" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="352" x2="212" y2="352" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="352" x2="352" y2="352" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-zero-trust-mesh-vpns-tailscale-na-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

