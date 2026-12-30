# Cloudflare CDN & DNS

Cloudflare operates the fastest DNS resolver (1.1.1.1) and one of the largest CDN networks in the world. Understanding how Anycast routing, caching tiers, and cache invalidation work is essential for backend engineers building performant, globally distributed applications.

---

## Table of Contents

1. [Anycast Network](#anycast-network)
2. [DNS](#dns)
3. [CDN Architecture](#cdn-architecture)
4. [Caching Tiers](#caching-tiers)
5. [Cache Rules and Configuration](#cache-rules-and-configuration)
6. [Cache Invalidation](#cache-invalidation)
7. [Comparison with AWS CloudFront](#comparison-with-aws-cloudfront)
8. [Common Interview Questions](#common-interview-questions)

---

## Anycast Network

Unlike traditional CDNs that use DNS-based routing (return different IP per region), Cloudflare uses **Anycast** -- the same IP address is announced from every data center worldwide.

```
Traditional CDN (Unicast/DNS-based):
  User in Tokyo -> DNS resolves to 1.2.3.4 (Tokyo server IP)
  User in London -> DNS resolves to 5.6.7.8 (London server IP)

Cloudflare (Anycast):
  User in Tokyo -> routes to 104.16.0.1 -> arrives at Tokyo PoP (nearest)
  User in London -> routes to 104.16.0.1 -> arrives at London PoP (nearest)
  Same IP, BGP routing picks nearest data center
```

### Benefits of Anycast

| Benefit | How |
| ------- | --- |
| **Automatic failover** | If a PoP goes down, BGP reroutes to next nearest |
| **DDoS absorption** | Attack traffic distributed across all 300+ PoPs |
| **No DNS propagation delay** | No need to update DNS records on failover |
| **Lower latency** | BGP naturally routes to nearest PoP |

---

## DNS

Cloudflare is both a **recursive resolver** (1.1.1.1 for consumers) and an **authoritative DNS** service (for your domains).

### Authoritative DNS Features

| Feature | Details |
| ------- | ------- |
| **Speed** | Fastest authoritative DNS (global Anycast) |
| **DNSSEC** | One-click DNSSEC signing |
| **Proxy mode** | Orange cloud: traffic goes through Cloudflare (CDN + security). Grey cloud: DNS only |
| **TTL** | Auto (300s when proxied), or custom (60s - 1 day) |
| **Record types** | A, AAAA, CNAME, MX, TXT, SRV, HTTPS, SVCB |
| **CNAME flattening** | Returns A record for CNAME at zone apex (standards-compliant) |

### Proxy Mode (Orange Cloud vs Grey Cloud)

```
Orange Cloud (Proxied):
  User -> Cloudflare PoP (CDN + WAF + DDoS) -> Origin
  - Origin IP hidden
  - All Cloudflare features active
  - SSL terminated at Cloudflare edge

Grey Cloud (DNS Only):
  User -> Origin directly
  - Origin IP exposed
  - No Cloudflare features
  - Use for: mail servers, non-HTTP services
```

---

## CDN Architecture

```html preview title="CDN Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CDN Architecture</title>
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
      max-width: 1020px;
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
    svg { display: block; width: 100%; min-width: 1020px; }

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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>CDN Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1020 632" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-cdn-dns-0-0-title 02-cdn-dns-0-0-desc">
        <title id="02-cdn-dns-0-0-title">CDN Architecture</title>
        <desc id="02-cdn-dns-0-0-desc">Architecture diagram for CDN Architecture illustrating relationships across Tokyo L1 Edge&quot;] &amp; E2[&quot;London L1 Edge&quot;] &amp; E3[&quot;NYC L1 Edge&quot;] &amp; E4[&quot;Sydney L1 Edge, US Upper-Tier Regional Cache (L2), EU Upper-Tier Regional Cache</desc>
        <defs>
          <pattern id="02-cdn-dns-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-cdn-dns-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-cdn-dns-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-cdn-dns-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-cdn-dns-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-cdn-dns-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="876" height="332" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CLOUDFLARE TIERED CDN…</text>
        <path class="dd-line-accent" d="M 204,144 V 172 Q 204,180 212,180 H 347 Q 355,180 355,188 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-cdn-dns-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 448,140 V 188 Q 448,196 440,196 H 425 Q 417,196 417,204 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-cdn-dns-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 652,140 V 204 Q 652,212 644,212 H 611 Q 603,212 603,220 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-cdn-dns-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 856,140 V 220 Q 856,228 848,228 H 673 Q 665,228 665,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-cdn-dns-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 386,364 V 392 Q 386,400 394,400 H 471 Q 479,400 479,408 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-cdn-dns-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 634,364 V 408 Q 634,416 626,416 H 549 Q 541,416 541,424 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-cdn-dns-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 204,144 V 172 Q 204,180 212,180 H 347 Q 355,180 355,188 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Tokyo L1 Edge&quot;] &amp; E2[&quot;London L1 Edge&quot;] &amp; E3[&quot;NYC L1 Edge…, E3, E2">
          <rect class="dd-mask" x="88" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="76" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="204" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tokyo L1 Edge&quot;] &amp; E2[&quot;London</text>
          <text class="dd-txt-ink" x="204" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L1 Edge&quot;] &amp; E3[&quot;NYC L1 Edge…</text>
          <rect class="dd-mask" x="372" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="448" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">E3</text>
          <rect class="dd-mask" x="576" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="652" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">E2</text>
          <rect class="dd-mask" x="780" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">E4</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: US Upper-Tier Regional Cache (L2), EU Upper-Tier Regional Cache (L2)">
          <rect class="dd-mask" x="288" y="296" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="288" y="296" width="196" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="296" y="302" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="314" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="386" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">US Upper-Tier Regional</text>
          <text class="dd-txt-ink" x="386" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache (L2)</text>
          <text class="dd-wm-accent" x="476" y="358" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="536" y="296" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="536" y="296" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="544" y="302" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="562" y="311" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="634" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EU Upper-Tier Regional</text>
          <text class="dd-txt-ink" x="634" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache (L2)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Customer Origin Server">
          <rect class="dd-mask" x="412" y="484" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="412" y="484" width="196" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="420" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="434" y="499" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="510" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer Origin Server</text>
        </g>
        <line class="dd-rule" x1="40" y1="580" x2="980" y2="580" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="596" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="608" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="616" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="608" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="616" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="608" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="616" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="385" y="608" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="616" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

### Tiered Cache (Argo Tiered Cache)

Without tiered cache: Each of 300+ PoPs independently requests from origin on cache miss. Origin gets hammered.

With tiered cache: Cache misses at edge PoPs go to a regional "upper-tier" cache first. Only if the regional cache misses does it go to origin. Dramatically reduces origin load.

---

## Caching Tiers

### What Gets Cached by Default

| Content Type | Cached? | Details |
| ------------ | ------- | ------- |
| Static files (.js, .css, .jpg, .png, .svg, .woff2) | Yes | Based on file extension |
| HTML | No (by default) | Must explicitly enable with Cache Rules |
| API responses | No (by default) | Must explicitly enable with Cache Rules |
| POST/PUT/DELETE | Never | Only GET and HEAD are cacheable |

### Cache-Control Header

Cloudflare respects `Cache-Control` from your origin:

```
Cache-Control: public, max-age=3600
  -> Cloudflare caches for 3600s, browser caches for 3600s

Cache-Control: public, s-maxage=86400, max-age=3600
  -> Cloudflare caches for 86400s (1 day), browser caches for 3600s (1 hour)

Cache-Control: private, no-store
  -> Cloudflare does NOT cache, browser does NOT cache

Cloudflare-CDN-Cache-Control: max-age=86400
  -> Cloudflare-specific header (not forwarded to browser)
```

### Cache Status Headers

```
cf-cache-status: HIT        -- Served from Cloudflare edge cache
cf-cache-status: MISS       -- Fetched from origin, now cached
cf-cache-status: EXPIRED    -- Was cached but TTL expired, re-fetched
cf-cache-status: DYNAMIC    -- Not eligible for caching
cf-cache-status: BYPASS     -- Explicitly bypassed (Cache Rules or cookie)
cf-cache-status: REVALIDATED -- Conditional request (304 from origin)
```

---

## Cache Rules and Configuration

### Cache Rules (replacing legacy Page Rules)

```
Cache Rules (priority order):
  1. Match: hostname = api.example.com AND path = /v1/public/*
     Action: Cache (TTL = 1 hour, browser TTL = 5 min)

  2. Match: hostname = example.com AND path = /blog/*
     Action: Cache (TTL = 1 day, browser TTL = 1 hour)

  3. Match: hostname = example.com AND cookie contains "session"
     Action: Bypass Cache

  4. Match: hostname = example.com
     Action: Cache (use origin Cache-Control headers)
```

### Cache Key Customization

The cache key determines what counts as a "different" cached resource:

```
Default cache key: scheme + host + path + query string
  https://example.com/api/users?page=1   -> cache key A
  https://example.com/api/users?page=2   -> cache key B (different)

Custom cache key options:
  - Include/exclude query parameters
  - Include headers (e.g., Accept-Language for per-language caching)
  - Include cookies
  - Include device type (mobile/desktop)
```

---

## Cache Invalidation

### Purge Methods

| Method | Scope | Speed | Use Case |
| ------ | ----- | ----- | -------- |
| **Purge Everything** | All cached content | ~30 seconds globally | Emergency, major deploy |
| **Purge by URL** | Single URL | ~30 seconds globally | Updated specific page |
| **Purge by Tag** | All URLs with a Cache-Tag header | ~30 seconds globally | Updated product category |
| **Purge by Prefix** | All URLs under a path prefix | ~30 seconds globally | Updated /blog/* |
| **Purge by Hostname** | All URLs for a hostname | ~30 seconds globally | Updated api.example.com |

### Cache-Tag Based Purging

```
Origin response:
  Cache-Tag: product-123, category-electronics, homepage

API call:
  POST /zones/{zone_id}/purge_cache
  { "tags": ["product-123"] }

  -> Purges ALL URLs that included "product-123" in their Cache-Tag header
```

This is the most powerful and precise invalidation method. Tag your responses at the origin, then purge by tag when content changes.

---

## Comparison with AWS CloudFront

| Feature | Cloudflare CDN | AWS CloudFront |
| ------- | -------------- | -------------- |
| **PoPs** | 300+ cities | ~600+ PoPs (more locations) |
| **Routing** | Anycast (same IP everywhere) | DNS-based (different IPs per region) |
| **SSL** | Free universal SSL + auto-renewal | Free ACM certificate + manual setup |
| **DDoS** | Always-on, unmetered, free | Shield Standard (free), Advanced ($3k/mo) |
| **WAF** | Included in paid plans | Separate pricing per rule |
| **Edge compute** | Workers (V8 isolates, <5ms cold start) | Lambda@Edge (containers, 100ms+ cold start) |
| **Pricing** | Flat-rate plans, no egress fees to origin | Per-request + per-GB egress |
| **Cache invalidation** | Free, unlimited, by URL/tag/prefix | $0.005 per path, 1000 free/month |
| **HTTP/3 + QUIC** | Enabled by default | Supported |
| **Tiered cache** | Argo Tiered Cache (paid) | Origin Shield (paid) |

---

## Common Interview Questions

1. **What is Anycast and why does Cloudflare use it?** Anycast announces the same IP from all data centers. BGP routing directs users to the nearest PoP. Benefits: automatic failover, DDoS absorption, no DNS propagation delay.

2. **How does Cloudflare's caching differ from CloudFront?** Cloudflare uses Anycast routing (same IP globally), free unlimited cache purges, cache-tag-based purging, and no egress fees. CloudFront has more PoPs and tighter AWS integration.

3. **Explain Tiered Cache.** Without it, each of 300+ PoPs independently requests origin on miss. With it, edge PoPs route misses through a regional upper-tier cache, dramatically reducing origin load.

4. **How would you cache dynamic API responses on Cloudflare?** Use Cache Rules to match specific paths, set s-maxage, add Cache-Tag headers for targeted purging, use stale-while-revalidate for latency, and implement cache key customization to vary by relevant parameters.

5. **What is CNAME flattening?** RFC requires the zone apex (example.com without www) to have an A record, not a CNAME. Cloudflare "flattens" a CNAME at the apex by resolving it and returning the resulting A record, allowing you to point your apex to another hostname.

6. **How does cache invalidation work at scale?** Use Cache-Tag headers on responses, then purge by tag via API when content changes. This is more precise than purging by URL and more targeted than purging everything.
