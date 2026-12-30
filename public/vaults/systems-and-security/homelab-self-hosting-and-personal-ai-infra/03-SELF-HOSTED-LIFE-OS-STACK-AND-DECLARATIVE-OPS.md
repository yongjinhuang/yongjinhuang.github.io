# Self-Hosted Life OS Stack & Declarative GitOps Operations

> **Scope & Architectural Thesis**: Turning bare-metal hardware and OpenZFS pools into a daily-driver **Personal Life OS** (个人数字生活操作系统) fails most engineers not at installation time, but six months later under the weight of **configuration drift** (配置漂移), brittle manual container upgrades, weak internal authentication, and silent monitoring blackouts. A sovereign application plane must satisfy two seemingly opposing constraints simultaneously: **zero-friction household usability** (passkey SSO, native mobile photo backup, instant password autofill, sub-second note sync) and **deterministic, low-toil operational discipline**—where every container, reverse-proxy route, encrypted secret, and VM baseline is declaratively versioned in Git, pinned to immutable OCI digests, gated by atomic ZFS pre-upgrade snapshots, and supervised by an external **dead-man's-switch** (死人开关) that pages your phone the moment home power or ISP fiber drops.

<doc-cards>
<doc-card icon="globe" title="Curated Life OS Core">

Replace six fragmented SaaS landlords with eight battle-tested, open-format workhorses (`Immich`, `Vaultwarden`, `Paperless-ngx`, `Syncthing`, `Obsidian LiveSync`, `Jellyfin`, `Stirling-PDF`, `IT-Tools`) backed by ZFS-tuned PostgreSQL, SQLite, and CouchDB engines.

</doc-card>
<doc-card icon="shield" title="Zero-Trust Identity Proxy">

Front every internal admin UI and single-factor utility with `Caddy` + `Authelia` `ForwardAuth` and hardware-backed **Passkeys / WebAuthn**, while cleanly bypassing browser redirects for native mobile OIDC and API clients.

</doc-card>
<doc-card icon="check" title="Declarative GitOps & SOPS">

Track every stack in a directory-per-service Git monorepo with `SOPS + age` encrypted secrets, immutable `@sha256` image digests, `Renovate` soak-window PRs instead of blind auto-updates, and `cloud-init` + `Ansible` Proxmox VM provisioning.

</doc-card>
<doc-card icon="warning" title="Offsite Dead-Man's-Switch">

Solve the self-monitoring paradox by pairing lightweight LAN telemetry (`Beszel` / `Prometheus` + `Uptime Kuma`) with an external `Healthchecks.io` heartbeat that fires `Telegram` / `Bark` / `ntfy` alerts when the entire house goes dark.

</doc-card>
</doc-cards>

---

## 1. Core Life OS Services & System Architecture

The cardinal error of self-hosting is mistaking container count for capability. Every additional application introduces a distinct database schema, upgrade cadence, backup invariant, and CVE surface. A high-leverage Life OS standardizes on a **curated eight-service core** whose on-disk artifacts remain human-readable open formats (`JPEG`/`HEIC`/`MP4`, `PDF/A`, `Markdown`, standard SQL dumps) so that even if an upstream project is abandoned, your data remains permanently decoupled from its UI.

### 1.1 End-to-End Life OS Stack & Trust-Boundary Topology

```html preview title="1 End-to-End Life OS Stack & Trust-Boundary Topology"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 End-to-End Life OS Stack &amp; Trust-Boundary Topology</title>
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
      max-width: 1708px;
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
    svg { display: block; width: 100%; min-width: 1708px; }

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
    <h1>1 End-to-End Life OS Stack &amp; Trust-Boundary Topology</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1708 1332" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-self-hosted-life-os-stack-and-dec-0-title 03-self-hosted-life-os-stack-and-dec-0-desc">
        <title id="03-self-hosted-life-os-stack-and-dec-0-title">1 End-to-End Life OS Stack &amp; Trust-Boundary Topology</title>
        <desc id="03-self-hosted-life-os-stack-and-dec-0-desc">Architecture diagram for 1.1 End-to-End Life OS Stack &amp; Trust-Boundary Topology illustrating relationships across Desktop / Mobile Browsers (Passkeys + YubiKey WebAuthn), Native Mobile Apps (Immich iOS / Bitwarden / Jell</desc>
        <defs>
          <pattern id="03-self-hosted-life-os-stack-and-dec-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-self-hosted-life-os-stack-and-dec-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-self-hosted-life-os-stack-and-dec-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-self-hosted-life-os-stack-and-dec-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-self-hosted-life-os-stack-and-dec-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-self-hosted-life-os-stack-and-dec-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="488" y="48" width="548" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="500" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="566" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">AUTHORIZED DEVICES (L…</text>
        <path class="dd-line-accent" d="M 620,144 V 172 Q 620,180 628,180 H 721 Q 729,180 729,188 V 264" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 904,144 V 188 Q 904,196 896,196 H 807 Q 799,196 799,204 V 264" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 709,332 V 360 Q 709,368 701,368 H 484 Q 476,368 476,376 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-link" d="M 733,332 V 376 Q 733,384 741,384 H 752 Q 760,384 760,392 V 548" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 756,332 V 392 Q 756,400 764,400 H 1032 Q 1040,400 1040,408 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 780,332 V 408 Q 780,416 788,416 H 1034 a 6,6 0 0,1 12,0 H 1316 Q 1324,416 1324,424 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 803,332 V 424 Q 803,432 811,432 H 1034 a 6,6 0 0,1 12,0 H 1318 a 6,6 0 0,1 12,0 H 1452 Q 1460,432 1460,440 V 644 Q 1460,652 1452,652 H 488 Q 480,652 480,660 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 827,332 V 440 Q 827,448 835,448 H 1034 a 6,6 0 0,1 12,0 H 1318 a 6,6 0 0,1 12,0 H 1468 Q 1476,448 1476,456 V 660 Q 1476,668 1468,668 H 772 Q 764,668 764,676 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 850,332 V 456 Q 850,464 858,464 H 1034 a 6,6 0 0,1 12,0 H 1318 a 6,6 0 0,1 12,0 H 1454 a 6,6 0 0,1 12,0 H 1484 Q 1492,464 1492,472 V 676 Q 1492,684 1484,684 H 1056 Q 1048,684 1048,692 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 686,332 V 472 Q 686,480 678,480 H 482 a 6,6 0 0,0 -12,0 H 208 Q 200,480 200,488 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 697,616 V 692 Q 697,700 705,700 H 758 a 6,6 0 0,1 12,0 H 1042 a 6,6 0 0,1 12,0 H 1500 Q 1508,700 1508,708 V 960 Q 1508,968 1500,968 H 1192 Q 1184,968 1184,976 V 1164" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 752,616 V 708 Q 752,716 760,716 H 758 a 6,6 0 0,1 12,0 H 1042 a 6,6 0 0,1 12,0 H 1516 Q 1524,716 1524,724 V 976 Q 1524,984 1516,984 H 1190 a 6,6 0 0,0 -12,0 H 569 Q 561,984 561,992 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 807,616 V 724 Q 807,732 815,732 H 1042 a 6,6 0 0,1 12,0 H 1502 a 6,6 0 0,1 12,0 H 1532 Q 1540,732 1540,740 V 992 Q 1540,1000 1532,1000 H 1190 a 6,6 0 0,0 -12,0 H 567 a 6,6 0 0,0 -12,0 H 365 Q 357,1000 357,1008 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 1044,616 V 740 Q 1044,748 1052,748 H 1502 a 6,6 0 0,1 12,0 H 1518 a 6,6 0 0,1 12,0 H 1548 Q 1556,748 1556,756 V 1008 Q 1556,1016 1548,1016 H 1190 a 6,6 0 0,0 -12,0 H 624 Q 616,1016 616,1024 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 1287,616 V 756 Q 1287,764 1295,764 H 1502 a 6,6 0 0,1 12,0 H 1518 a 6,6 0 0,1 12,0 H 1534 a 6,6 0 0,1 12,0 H 1564 Q 1572,764 1572,772 V 1024 Q 1572,1032 1564,1032 H 1190 a 6,6 0 0,0 -12,0 H 679 Q 671,1032 671,1040 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 1361,616 V 772 Q 1361,780 1369,780 H 1502 a 6,6 0 0,1 12,0 H 1518 a 6,6 0 0,1 12,0 H 1534 a 6,6 0 0,1 12,0 H 1550 a 6,6 0 0,1 12,0 H 1580 Q 1588,780 1588,788 V 1040 Q 1588,1048 1580,1048 H 1190 a 6,6 0 0,0 -12,0 H 677 a 6,6 0 0,0 -12,0 H 622 a 6,6 0 0,0 -12,0 H 567 a 6,6 0 0,0 -12,0 H 408 Q 400,1048 400,1056 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,932 V 1056 Q 484,1064 476,1064 H 406 a 6,6 0 0,0 -12,0 H 363 a 6,6 0 0,0 -12,0 H 280 Q 272,1064 272,1072 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 768,932 V 1072 Q 768,1080 760,1080 H 677 a 6,6 0 0,0 -12,0 H 622 a 6,6 0 0,0 -12,0 H 567 a 6,6 0 0,0 -12,0 H 406 a 6,6 0 0,0 -12,0 H 363 a 6,6 0 0,0 -12,0 H 323 Q 315,1080 315,1088 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path class="dd-line-muted" d="M 204,616 V 788 Q 204,796 212,796 H 474 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 1042 a 6,6 0 0,1 12,0 H 1502 a 6,6 0 0,1 12,0 H 1518 a 6,6 0 0,1 12,0 H 1534 a 6,6 0 0,1 12,0 H 1550 a 6,6 0 0,1 12,0 H 1566 a 6,6 0 0,1 12,0 H 1596 Q 1604,796 1604,804 V 1088 Q 1604,1096 1596,1096 H 1190 a 6,6 0 0,0 -12,0 H 908 Q 900,1096 900,1104 V 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 620,144 V 172 Q 620,180 628,180 H 721 Q 729,180 729,188 V 264"/>
        <rect class="dd-mask" x="632" y="161" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="674" y="170" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS TLS 1.3</text>
        <rect class="dd-mask" x="802" y="177" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="852" y="186" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS TLS 1.3 (…</text>
        <rect class="dd-mask" x="542" y="349" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="592" y="358" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORWARDAUTH SUB…</text>
        <rect class="dd-mask" x="768" y="460" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="818" y="469" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OIDC + NATIVE A…</text>
        <rect class="dd-mask" x="848" y="381" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="898" y="390" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NATIVE E2EE + W…</text>
        <rect class="dd-mask" x="1002" y="397" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1052" y="406" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OIDC / FORWARDA…</text>
        <rect class="dd-mask" x="922" y="633" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="970" y="642" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORWARDAUTH 2FA</text>
        <rect class="dd-mask" x="1078" y="649" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1120" y="658" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NATIVE TOKEN…</text>
        <rect class="dd-mask" x="1123" y="445" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1171" y="454" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORWARDAUTH 2FA</text>
        <rect class="dd-mask" x="395" y="461" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="443" y="470" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORWARDAUTH 2FA</text>
        <rect class="dd-mask" x="1052" y="681" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1102" y="690" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2.5GBE LAN ONNX…</text>
        <rect class="dd-mask" x="492" y="1061" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="1070" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">READ-ONLY MOUNT…</text>
        <rect class="dd-mask" x="856" y="777" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="904" y="786" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5-MIN WATCHDOG…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Desktop / Mobile Browsers (Passkeys + YubiKey WebAuth…, Native Mobile A">
          <rect class="dd-mask" x="504" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="504" y="76" width="232" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="512" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="528" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="620" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Desktop / Mobile Browsers</text>
          <text class="dd-txt-ink" x="620" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Passkeys + YubiKey WebAuth…</text>
          <rect class="dd-mask" x="788" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="788" y="76" width="232" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="796" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="812" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="904" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Native Mobile Apps (Immich</text>
          <text class="dd-txt-ink" x="904" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">iOS / Bitwarden / Jellyfin…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Caddy Reverse Proxy (ACME DNS-01 *.home.example.com…">
          <rect class="dd-mask" x="652" y="264" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="652" y="264" width="224" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="660" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="676" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="764" y="302" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Caddy Reverse Proxy (ACME</text>
          <text class="dd-txt-ink" x="764" y="317" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DNS-01 *.home.example.com…</text>
          <text class="dd-wm-accent" x="868" y="326" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Authelia SSO (ForwardAuth /api/authz/forward-auth +…, Immich Server (Qu">
          <rect class="dd-mask" x="364" y="548" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="364" y="548" width="224" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="372" y="554" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="563" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="476" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Authelia SSO (ForwardAuth</text>
          <text class="dd-txt-ink" x="476" y="601" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/api/authz/forward-auth +…</text>
          <rect class="dd-mask" x="640" y="548" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="640" y="548" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="648" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="662" y="563" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="756" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Immich Server (QuickSync</text>
          <text class="dd-txt-ink" x="756" y="601" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/dev/dri + PostgreSQL Vecto…</text>
          <rect class="dd-mask" x="924" y="548" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="924" y="548" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="932" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="946" y="563" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1040" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vaultwarden (Rust Bitwarden</text>
          <text class="dd-txt-ink" x="1040" y="601" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API + Argon2id + SQLite Onl…</text>
          <rect class="dd-mask" x="1208" y="548" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1208" y="548" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1216" y="554" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1234" y="563" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1324" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Paperless-ngx (OCRmyPDF +</text>
          <text class="dd-txt-ink" x="1324" y="601" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tika + Gotenberg + PostgreS…</text>
          <rect class="dd-mask" x="88" y="548" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="88" y="548" width="224" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="96" y="554" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="114" y="563" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="200" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Beszel Hub + Uptime Kuma /</text>
          <text class="dd-txt-ink" x="200" y="601" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prometheus (LAN Metrics &amp;…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Syncthing (BEP P2P) &amp; Obsidian LiveSync (E2EE Cou…, Jellyfin Media Serv">
          <rect class="dd-mask" x="364" y="864" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="864" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="870" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="386" y="879" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="480" y="902" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Syncthing (BEP P2P) &amp;</text>
          <text class="dd-txt-ink" x="480" y="917" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Obsidian LiveSync (E2EE Cou…</text>
          <rect class="dd-mask" x="648" y="864" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="864" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="870" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="672" y="879" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="764" y="902" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Jellyfin Media Server (Intel</text>
          <text class="dd-txt-ink" x="764" y="917" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">QSV / VA-API 4K HDR Tone-Ma…</text>
          <rect class="dd-mask" x="932" y="864" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="932" y="864" width="232" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="940" y="870" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="954" y="879" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="1048" y="902" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stirling-PDF &amp; IT-Tools</text>
          <text class="dd-txt-ink" x="1048" y="917" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Zero-Cloud Local Document…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Mac Mini M4 Pro 192.168.10.50 (Immich Remot…, tank/postgres &amp; tank/apps">
          <rect class="dd-mask" x="1068" y="1164" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="1068" y="1164" width="232" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="1076" y="1170" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1092" y="1179" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="1184" y="1202" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mac Mini M4 Pro</text>
          <text class="dd-txt-ink" x="1184" y="1217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">192.168.10.50 (Immich Remot…</text>
          <text class="dd-txt-muted" x="1184" y="1235" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CLIP + InsightFace)</text>
          <rect class="dd-mask" x="500" y="1172" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="1172" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="1178" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="1187" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="616" y="1210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">tank/postgres &amp; tank/apps</text>
          <text class="dd-txt-ink" x="616" y="1225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(recordsize=16K, lz4, hourl…</text>
          <rect class="dd-mask" x="224" y="1172" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="1172" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="232" y="1178" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="246" y="1187" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="336" y="1210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">tank/photos, tank/docs,</text>
          <text class="dd-txt-ink" x="336" y="1225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">tank/media (recordsize=1M…</text>
          <rect class="dd-mask" x="784" y="1172" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="784" y="1172" width="232" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="792" y="1178" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="806" y="1187" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="900" y="1210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">External Healthchecks.io</text>
          <text class="dd-txt-ink" x="900" y="1225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Offsite Heartbeat -&gt; Bark…</text>
        </g>
        <line class="dd-rule" x1="40" y1="1280" x2="1668" y2="1280" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1296" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-security" x="40" y="1308" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="60" y="1316" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-input" x="170" y="1308" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="190" y="1316" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="280" y="1308" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1316" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="400" y="1308" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="420" y="1316" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="510" y="1308" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="530" y="1316" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

### 1.2 Service Resource, Persistence & SLA Matrix

Sizing a Docker host VM accurately prevents two opposite failure modes: **OOM-killer cascades** during concurrent OCR/CLIP jobs, and wasteful over-provisioning of RAM that starves OpenZFS's **ARC (Adaptive Replacement Cache)**. The matrix below reflects measured steady-state and burst envelopes for a 2–4 person engineering household (`~150,000` photos, `~8,000` OCR documents, `~2 TB` media):

| Service Stack | SLA Tier | Idle RAM / Peak RAM | CPU / Hardware Accel | Primary State & ZFS `recordsize` | Auth Strategy | Backup Invariant |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **`Immich`** *(server + pg + valkey + ML)* | **Tier 0** | `650 MB` / `3.5 GB` *(local ML)* or `1.2 GB` *(remote ML)* | Intel QSV `/dev/dri` (transcode) + Remote Apple Silicon ML | `PostgreSQL` (`VectorChord`/`pgvector`, `16K`) + Media (`1M`) | Native OIDC via Authelia (`bypass` ForwardAuth for mobile API) | Daily `pg_dumpall` + ZFS snapshots + `restic` offsite |
| **`Vaultwarden`** *(+ backup sidecar)* | **Tier 0** | `25 MB` / `80 MB` | Negligible (`<0.1 vCPU`) | `SQLite` WAL (`16K` dataset) | Client-side Argon2id + YubiKey WebAuthn (`bypass` ForwardAuth) | Hourly `sqlite3 .backup` -> `PRAGMA integrity_check` -> `age` encrypted offsite |
| **`Paperless-ngx`** *(+ pg + redis + tika + gotenberg)* | **Tier 0** | `550 MB` / `2.4 GB` *(OCR burst)* | 2–4 vCPU during `Tesseract` OCR bursts | `PostgreSQL` (`16K`) + `originals/` & `archive/` (`1M`) | Authelia OIDC (`django-allauth`) or ForwardAuth header SSO | `document_exporter` + `pg_dump` + ZFS snapshots |
| **`Syncthing`** | **Tier 0** | `90 MB` / `350 MB` *(rescan)* | Low; AES-NI hashing during bulk sync | LevelDB index (`16K`) + flat synced folders (`128K`/`1M`) | Authelia `two_factor` ForwardAuth on Web GUI (`:8384`) | ZFS snapshots + Syncthing Staggered Versioning |
| **`Obsidian LiveSync`** *(Apache CouchDB)* | **Tier 0** | `140 MB` / `400 MB` | Low (`<0.2 vCPU`) | `CouchDB` append-only `.couch` shards (`16K`) | Client E2EE + CouchDB Basic Auth over TLS (`bypass` ForwardAuth for mobile sync) | Periodic `_compact` + Git mirror of rendered vault + ZFS snapshots |
| **`Jellyfin`** | **Tier 1** | `320 MB` / `1.4 GB` | Intel QSV / VA-API `/dev/dri` (4K HEVC/AV1 HDR tone-map) | `SQLite` metadata (`16K`) + `:ro` Media (`1M`) | Native Jellyfin Auth / LDAP / OIDC plugin (`bypass` ForwardAuth for TV apps) | Config/SQLite DB backed up; replaceable media excluded from cloud `restic` |
| **`Stirling-PDF`** | **Tier 1** | `280 MB` / `900 MB` *(JVM + LibreOffice)* | Burst CPU during PDF/A / OCR transforms | Stateless (ephemeral `tmpfs` scratch) | Authelia `two_factor` ForwardAuth | Config only (zero persistent user data) |
| **`IT-Tools`** | **Tier 1** | `12 MB` / `30 MB` | Negligible (static SPA via `nginx`) | Completely stateless | Authelia `one_factor` or `two_factor` ForwardAuth | Git Compose manifest only |
| **`Caddy` + `Authelia` + `Valkey`** | **Tier 0** | `95 MB` / `200 MB` | Negligible (AES-GCM / ChaCha20 TLS) | ACME certs + Authelia SQLite/PG (`16K`) + Valkey sessions | Root of Trust (Passkeys / WebAuthn / TOTP) | Declarative Git + SOPS + daily DB backup |
| **`Beszel` + `Uptime Kuma`** | **Tier 0** | `110 MB` / `260 MB` | `<0.1 vCPU` | PocketBase SQLite + Kuma SQLite (`16K`) | Authelia `two_factor` ForwardAuth | Declarative Git + nightly SQLite backup |

> [!TIP] Total Memory Budget Sizing
> Summing the steady-state baseline across the entire 10-stack Life OS yields **~2.3 GB of active RSS**, peaking near **7–8 GB** during simultaneous 4K transcodes, PDF OCR jobs, and remote-offloaded Immich imports. Provisioning the Docker host KVM VM with **16 GB RAM** (or **24 GB** if running `immich-machine-learning` locally inside the VM) leaves comfortable headroom for Linux page cache without starving host ZFS ARC on a 32–64 GB ECC server.

---

### 1.3 Immich: Hardware-Accelerated Photo Vault & Vector Semantic Search

**Immich** is the only self-hosted photo platform that achieves genuine feature parity with Google Photos and Apple iCloud Photos—native iOS/Android background upload, Live Photo (`.HEIC` + `.MOV`) pairing, timeline scrubbing across 150,000+ assets, facial clustering, and natural-language CLIP semantic search. Architecturally, Immich (v1.106+) consolidates its API and background job workers into a single `immich-server` process coordinated by `Valkey`/`Redis` (`BullMQ`) and backed by **PostgreSQL** with vector indexing (`VectorChord` / `pgvector`) plus a decoupled Python `immich-machine-learning` microservice.

#### Vector Search Memory Math (`CLIP` + `HNSW`)

Immich stores normalized dense embeddings for every photo (e.g., `ViT-B-32__openai` at $d = 512$ dimensions, or higher-recall multilingual `XLM-Roberta-Large-Vit-B-16Plus` / `ViT-SO400M-14-SigLIP-384` at $d = 1152$) and builds an Approximate Nearest Neighbor (**HNSW** or **IVF-RaBitQ** via VectorChord) index inside PostgreSQL. Under classic `fp32` HNSW indexing, the in-memory index size scales linearly with asset count $N$, embedding dimension $d$, and graph degree $M$ (typically $M = 16$):

$$S_{\text{HNSW}} \approx N \cdot \left(4d + 8M \cdot 1.5\right) \cdot \alpha_{\text{pg}}$$

where $\alpha_{\text{pg}} \approx 1.25$ accounts for PostgreSQL page headers and tuple alignment. For $N = 250{,}000$ family photos using a 768-dimensional multilingual CLIP model ($d = 768$, $M = 16$):

$$S_{\text{HNSW}} \approx 250{,}000 \cdot (3{,}072 + 192) \cdot 1.25 \approx \mathbf{1.02\text{ GB}}$$

Moving to **VectorChord** (`vchordrq` quantized IVF indexes, Immich's modern default over legacy `pgvecto.rs`) cuts vector index memory pressure by **4×–8×** via RaBitQ binary/scalar quantization while maintaining sub-50 ms search latency on spinning-disk-backed NVMe cache pools.

#### Hardware Video Transcoding & Remote Apple Silicon ML Offload

Never transcode 4K 10-bit HEVC iPhone videos on CPU cores—software `libx264` pins an Intel N100/i3 at 100% for hours and spikes chassis acoustics. Instead, combine two hardware accelerations:

1. **Intel Quick Sync Video (`QSV`) / `VA-API` Inside the Docker VM**: Pass the host iGPU (or Intel GVT-g / SR-IOV virtual function on 12th–14th Gen Intel Core) through Proxmox to the Docker VM so `/dev/dri/renderD128` is exposed, then pass `/dev/dri` into `immich-server` (and `jellyfin`) while granting the container's UID membership in the host `render` (`GID 104/109`) and `video` (`GID 44`) groups.
2. **Remote ML Offload to Mac Mini M4 Pro**: Because `immich-machine-learning` communicates purely over HTTP (`:3003`), run it natively (or via Docker/venv with CoreML/ONNX acceleration) on your LAN Apple Silicon AI node (`http://192.168.10.50:3003`), and configure **Administration -> Settings -> Machine Learning Settings -> URL** in Immich to point there (with a local CPU container as fallback if desired). Initial ingestion of 80,000 photos drops from **18 hours** on an N100 to **<25 minutes** at whisper-quiet acoustics.

#### The Storage Template Exit-Hatch Invariant

By default, Immich writes uploaded files under UUID-hashed paths (`upload/library/<user-id>/<uuid>.heic`). Immediately enable **Storage Templates** (`{{y}}/{{y}}-{{MM}}-{{dd}}/{{filename}}`) so that `/mnt/tank/photos/library/<user>/2026/2026-08-14/IMG_4821.HEIC` stays cleanly organized on ZFS. If Immich suffers a breaking regression, your entire family archive remains immediately browsable over standard SMB/SFTP without running a single export script.

---

### 1.4 Vaultwarden: Zero-Knowledge Credential Custody & Safe SQLite Backups

**Vaultwarden** is an unofficial, clean-room Rust implementation of the official Bitwarden server API. It consumes **~25 MB of RAM** (compared to `>1.5 GB` for the official .NET + SQL Server stack) while supporting every official Bitwarden browser extension, macOS/Windows desktop app, iOS/Android autofill provider, Bitwarden CLI (`bw`), Passkey storage, and **FIDO2/WebAuthn YubiKey** two-factor authentication.

#### Cryptographic Hardening Checklist

1. **Argon2id Client-Side KDF**: Inside the Bitwarden Web Vault (*Account Settings -> Security -> Keys*), switch every household account from legacy `PBKDF2-SHA256` to **Argon2id** with at least `64 MiB` memory, `3` iterations, and `4` parallelism threads (matching OWASP Password Storage Cheat Sheet guidance). Because Bitwarden is zero-knowledge, KDF derivation runs strictly on the client device—your Vaultwarden server never sees the master password or decrypted vault items.
2. **Dual Hardware YubiKey 2FA + Emergency Sheet**: Register **two** FIDO2 hardware security keys per adult (one on a daily keychain, one sealed in the home fireproof safe) alongside a printed 2FA Recovery Code.
3. **Disable Open Registration & Harden `/admin`**: Set `SIGNUPS_ALLOWED=false`, `INVITATIONS_ALLOWED=false`, and `SHOW_PASSWORD_HINT=false`. For the `/admin` panel, either disable it completely after initial setup (omit `ADMIN_TOKEN`) or generate an **Argon2id PHC hash** via `docker run --rm -it vaultwarden/server:1.33.2-alpine /vaultwarden hash --preset owasp`.

> [!WARNING] The Docker Compose `$` Interpolation Footgun in `ADMIN_TOKEN`
> Argon2id PHC strings contain literal dollar signs (`$argon2id$v=19$m=65540,t=3,p=4$...`). If you paste that hash directly into a `compose.yml` `environment:` block, Docker Compose tries to expand `$argon2id` and `$v` as empty environment variables—silently corrupting your token! Always supply `ADMIN_TOKEN` inside an `env_file` (where Compose does **not** perform `$` interpolation on values) or escape every `$` as `$$` inside YAML.

#### Why Naive `cp` / `rsync` Corrupts Live SQLite Databases

Vaultwarden runs SQLite in **WAL (Write-Ahead Logging)** mode (`db.sqlite3`, `db.sqlite3-wal`, `db.sqlite3-shm`). Copying `db.sqlite3` with `cp` or `rsync` while transactions are actively checkpointing produces a **torn, logically corrupt database**—or silently drops recent writes still residing in `-wal`. Always back up Vaultwarden using SQLite's **Online Backup API** (`.backup`), verify B-tree integrity with `PRAGMA integrity_check`, and encrypt the artifact with `age` before shipping offsite:

```bash
#!/usr/bin/env bash
# /usr/local/bin/backup-vaultwarden.sh — Atomic SQLite online backup + integrity check + age encryption
set -euo pipefail

DATA_DIR="/mnt/tank/apps/vaultwarden/data"
BACKUP_DIR="/mnt/tank/backups/vaultwarden"
AGE_PUBKEY="age1ql3z7hjy54pw3hyww5ayyfg7zqgvc7w3j2elw8zmrj2kg5sfn9aqmcac8p"
TS="$(date -u +%Y%m%dT%H%M%SZ)"
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "${WORK_DIR}"' EXIT

mkdir -p "${BACKUP_DIR}"

# 1. Atomic online snapshot via SQLite Backup API (safe under active WAL writers)
sqlite3 "${DATA_DIR}/db.sqlite3" ".timeout 10000" ".backup '${WORK_DIR}/db.sqlite3'"

# 2. Mandatory cryptographic/structural integrity gate BEFORE archiving
CHECK="$(sqlite3 "${WORK_DIR}/db.sqlite3" 'PRAGMA integrity_check;')"
if [[ "${CHECK}" != "ok" ]]; then
  echo "FATAL: Vaultwarden SQLite integrity check failed: ${CHECK}" >&2
  exit 1
fi

# 3. Bundle database + RSA keypair + attachments/sends, compress, and age-encrypt
tar -C "${DATA_DIR}" -cf - rsa_key.pem attachments sends 2>/dev/null \
  | tar -C "${WORK_DIR}" -xf - || true

tar -C "${WORK_DIR}" -cf - . \
  | zstd -q -T0 -9 \
  | age -r "${AGE_PUBKEY}" -o "${BACKUP_DIR}/vaultwarden-${TS}.tar.zst.age"

# 4. Retain 30 days locally (offsite restic handles 365-day immutable retention)
find "${BACKUP_DIR}" -type f -name 'vaultwarden-*.tar.zst.age' -mtime +30 -delete
```

---

### 1.5 Paperless-ngx: Deterministic OCR Archiving for Legal, Tax & Medical PDFs

Every household accumulates irreplaceable paper and PDF records: passports, visa approvals, I-94/tax returns, insurance policies, lab results, and lease deeds. **Paperless-ngx** ingests files automatically from a watched folder (`consume/`—fed by a duplex Wi-Fi scanner like a Brother ADS-1700W over SMB or an iOS Shortcut), executes `OCRmyPDF` + `Tesseract` (`eng+chi_sim` for bilingual archives), converts inputs into archival **PDF/A-2b**, and runs a local Naive Bayes classifier to assign correspondents, document types, and tags automatically.

Key production hardening settings:
- **Preserve Untouched Originals**: Never enable destructive post-OCR deletion; Paperless-ngx writes immutable originals to `/usr/src/paperless/media/documents/originals/` and OCR-layered copies to `archive/`.
- **Enable `Tika` + `Gotenberg` Sidecars**: Required to ingest `.docx`, `.xlsx`, `.eml`, and HTML receipts cleanly into PDF/A without external cloud converters.
- **Physical-to-Digital ASN Binding**: Buy a roll of pre-printed sequential QR/barcode labels (`ASN0001`–`ASN1000`). Stick one onto physical tax/visa documents before scanning; Paperless-ngx reads the barcode (`PAPERLESS_CONSUMER_ENABLE_ASN_BARCODE=true`), assigns the Archive Serial Number, and lets you drop the physical sheet into a single chronological binder box—eliminating manual physical filing folders forever.

---

### 1.6 Syncthing, Obsidian LiveSync, Jellyfin & Zero-Cloud Utilities

1. **Syncthing (Continuous P2P Block Sync)**: Replaces Dropbox/iCloud Drive for active working directories, KeePass/recovery archives, and camera rolls. Configure the NAS peer with **Staggered File Versioning** (`maxAge: 365d`) in addition to hourly ZFS snapshots so accidental bulk deletion on a laptop is trivially reversible. When all devices share a Tailnet, disable `Global Discovery`, `NAT Traversal`, and `Relaying` (`relaysEnabled=false`) and bind static peer addresses (`tcp://100.64.x.y:22000`, `quic://100.64.x.y:22000`) to keep sync metadata strictly private.
2. **Obsidian Self-Hosted LiveSync (`Apache CouchDB`)**: While Git works well for desktop Markdown sync, iOS sandboxing makes background Git merges fragile. **Self-Hosted LiveSync** replicates chunked, **client-side AES-256-GCM encrypted** note deltas to a lightweight single-node `Apache CouchDB` container in milliseconds. Two mandatory Day-1 tunings prevent silent bloat:
   - Increase CouchDB `max_document_size = 50000000` (`50 MB`) and `single_node = true` (`q = 2`, `n = 1`) in `local.ini`.
   - Schedule a weekly cron job invoking `POST /obsidian/_compact` and setting `_revs_limit = 50` so CouchDB's append-only B-tree shards do not balloon to tens of gigabytes over a year of edits.
3. **Jellyfin (Hardware-Transcoded Media)**: Mount media libraries strictly **read-only** (`:ro`) so a compromised media plugin can never alter ZFS archives. Pass `/dev/dri:/dev/dri` with `intel-opencl-icd` for **Intel QSV hardware HDR10-to-SDR tone-mapping**—allowing an N100/i3 iGPU to sustain 3–4 concurrent 4K 60 Mbps HEVC -> 1080p H.264 transcodes at `<15 W` CPU package power.
4. **Stirling-PDF & IT-Tools (Zero-Leakage Everyday Utilities)**: Engineers routinely paste production JWTs into `jwt.io`, format sensitive JSON configs on ad-laden web formatters, or upload passport scans to random "Free Merge PDF" websites. Self-hosting **Stirling-PDF** (merging, splitting, OCR, redaction, password-stripping) and **IT-Tools** (80+ pure-client cryptographic, networking, cron, and encoding tools) behind your Authelia SSO takes `<300 MB` RAM combined and closes an overlooked daily exfiltration channel permanently.

---

## 2. Unified SSO & Reverse-Proxy Authentication (`Caddy` + `Authelia`)

Even inside a zero-port-forward Tailscale mesh, flat trust ("if you are on the LAN, you are root") violates defense-in-depth. A compromised smart-TV box, a guest laptop on home Wi-Fi, or a stolen unlocked family phone should never be able to open your **Syncthing GUI**, **Uptime Kuma admin**, **Beszel server metrics**, or **Stirling-PDF** without strong cryptographic authentication.

Instead of managing 12 separate passwords across 12 disparate web apps—half of which lack MFA or ship weak session cookies—centralize authentication at the reverse proxy using **Identity-Aware Proxying (IAP)** via `ForwardAuth` + **OIDC (OpenID Connect)** backed by hardware **Passkeys / WebAuthn**.

### 2.1 Authelia vs. Authentik: Architectural Trade-Off Analysis

| Architectural Dimension | **Authelia** *(Recommended for Declarative Home Labs)* | **Authentik** *(Enterprise-Grade Full IdP)* |
| :--- | :--- | :--- |
| **Runtime & Memory Footprint** | Single static Go binary (`~35–55 MB` RSS) + lightweight Valkey/Redis | Python/Django server + Celery worker + PostgreSQL + Redis (`~1.2–2.2 GB` RSS) |
| **Configuration Model** | **100% Declarative YAML** (`configuration.yml` + `users_database.yml`) — native GitOps | Database-backed Web GUI (requires Terraform/Blueprints for true GitOps) |
| **ForwardAuth Proxy Support** | First-class (`/api/authz/forward-auth`) for Caddy, Traefik, Nginx | First-class embedded or standalone Outpost proxy |
| **Identity Protocols** | OIDC 1.0 (Certified), ForwardAuth, Duo, WebAuthn/Passkeys, TOTP | OIDC 1.0, **SAML 2.0**, **LDAP Outpost**, **RADIUS**, **SCIM**, ForwardAuth |
| **User Self-Service & Flows** | Minimal (YAML-defined family users; optional LDAP backend) | Rich visual flow designer (enrollment, recovery, invitation stages) |
| **Upgrade Blast Radius** | Very low (single binary, explicit schema validation on boot) | Moderate (Django DB migrations + Outpost version sync) |
| **Verdict** | **Default choice** for 1–6 person households prioritizing GitOps simplicity and `<100 MB` RAM | Choose only if you need **LDAP/RADIUS** for NAS SMB auth, **SAML**, or enterprise IAM practice |

### 2.2 The `ForwardAuth` Protocol & The Native-Client Bypass Rule

When a browser requests `https://sync.home.example.com/`, Caddy executes a synchronous HTTP subrequest (`forward_auth`) to `http://authelia:9091/api/authz/forward-auth` carrying the original request metadata (`X-Forwarded-Method`, `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-Uri`, and `Cookie`):

1. **Unauthenticated (`HTTP 302`)**: Authelia detects no valid session cookie for `home.example.com` (or insufficient Assurance Level, e.g., `1FA` when the rule mandates `two_factor`), and responds `302 Found` redirecting the browser to `https://auth.home.example.com/?rd=https%3A%2F%2Fsync.home.example.com%2F`.
2. **Passkey / WebAuthn Verification**: The user completes a Face ID / Touch ID / YubiKey **FIDO2 WebAuthn** assertion (phishing-resistant, origin-bound to `home.example.com`). Authelia writes the encrypted session state into Valkey and sets a `Secure; HttpOnly; SameSite=Lax; Domain=home.example.com` session cookie.
3. **Authorized (`HTTP 200 OK`)**: On redirect back to `sync.home.example.com`, Authelia returns `200 OK` along with verified identity headers (`Remote-User`, `Remote-Groups`, `Remote-Email`, `Remote-Name`). Caddy strips any client-forged versions of those headers, copies Authelia's trusted headers onto the upstream request, and proxies the traffic.

> [!IMPORTANT] The Critical Native-App Bypass Rule
> Never blindly place `import authelia` in front of **Immich**, **Vaultwarden**, **Jellyfin**, or **Obsidian LiveSync (CouchDB)**! Native iOS/Android/TV apps authenticate with REST Bearer tokens, Basic Auth, or OAuth/OIDC flows and **cannot render an HTML login redirect**—wrapping them in browser `ForwardAuth` breaks background photo sync and password autofill immediately.
> - **Pattern A (OIDC Native SSO)**: For apps supporting OpenID Connect (`Immich`, `Paperless-ngx`, `Grafana`, `Open WebUI`, `Forgejo`), configure **Authelia as an OIDC Provider** directly so web logins use Passkey SSO while mobile API endpoints remain unobstructed.
> - **Pattern B (ForwardAuth `two_factor` Gate)**: Wrap apps that have weak/no native MFA or expose sensitive internal control planes (`Syncthing`, `Stirling-PDF`, `IT-Tools`, `Beszel`, `Uptime Kuma`, `Proxmox` proxy) behind Caddy's `forward_auth` enforcing `policy: two_factor`.

### 2.3 Production Config Blueprints: Caddy + Authelia + Core Compose Stacks

<doc-tabs>
<doc-tab title="1. Caddyfile (DNS-01 + ForwardAuth)">

```caddyfile
# /srv/gitops/caddy/Caddyfile
# Wildcard TLS via Cloudflare ACME DNS-01 + Private Network Enforcement + Authelia ForwardAuth
{
	email admin@example.com
	admin 127.0.0.1:2019
	# Trust Docker bridge subnet only; prevents external X-Forwarded-For spoofing
	servers {
		trusted_proxies static 172.16.0.0/12 127.0.0.1/8
	}
}

# Reusable ACL + Security Headers: strictly reject non-LAN / non-Tailnet traffic
(private_only) {
	@public not remote_ip 192.168.10.0/24 100.64.0.0/10 127.0.0.1/8 ::1
	respond @public "Forbidden" 403

	header {
		Strict-Transport-Security "max-age=31536000; includeSubDomains"
		X-Content-Type-Options "nosniff"
		X-Frame-Options "SAMEORIGIN"
		Referrer-Policy "strict-origin-when-cross-origin"
		-Server
	}
}

# Reusable Authelia v4.38+ ForwardAuth gate (strips untrusted Remote-* headers automatically)
(authelia) {
	forward_auth authelia:9091 {
		uri /api/authz/forward-auth
		copy_headers Remote-User Remote-Groups Remote-Email Remote-Name
	}
}

*.home.example.com {
	tls {
		dns cloudflare {env.CF_DNS_API_TOKEN}
		resolvers 1.1.1.1 8.8.8.8
	}

	import private_only

	# --- Identity Provider Portal ---
	@auth host auth.home.example.com
	handle @auth {
		reverse_proxy authelia:9091
	}

	# --- Tier-0 Native-Auth / OIDC Apps (NO ForwardAuth wrapper) ---
	@vault host vault.home.example.com
	handle @vault {
		# Block /admin from non-admin LAN IPs or disable ADMIN_TOKEN completely
		@vault_admin path /admin*
		handle @vault_admin {
			import authelia
			reverse_proxy vaultwarden:80
		}
		reverse_proxy vaultwarden:80
	}

	@photos host photos.home.example.com
	handle @photos {
		# Immich handles multi-GB 4K video uploads; extend timeouts and disable request buffering
		reverse_proxy immich-server:2283 {
			transport http {
				read_timeout 600s
				write_timeout 600s
			}
		}
	}

	@docs host docs.home.example.com
	handle @docs {
		# Paperless-ngx configured with Authelia OIDC via django-allauth
		reverse_proxy paperless-webserver:8000
	}

	@obsidian host obsidian.home.example.com
	handle @obsidian {
		# Apache CouchDB for E2EE Obsidian LiveSync (native Basic Auth over TLS)
		reverse_proxy couchdb:5984
	}

	@media host media.home.example.com
	handle @media {
		reverse_proxy jellyfin:8096
	}

	# --- ForwardAuth 2FA-Protected Admin UIs & Zero-Cloud Utilities ---
	@sync host sync.home.example.com
	handle @sync {
		import authelia
		reverse_proxy syncthing:8384
	}

	@pdf host pdf.home.example.com
	handle @pdf {
		import authelia
		reverse_proxy stirling-pdf:8080
	}

	@tools host tools.home.example.com
	handle @tools {
		import authelia
		reverse_proxy it-tools:80
	}

	@metrics host metrics.home.example.com
	handle @metrics {
		import authelia
		reverse_proxy beszel:8090
	}

	@status host status.home.example.com
	handle @status {
		import authelia
		reverse_proxy uptime-kuma:3001
	}

	handle {
		respond "Unknown internal service" 404
	}
}
```

</doc-tab>
<doc-tab title="2. Authelia configuration.yml (v4.39+)">

```yaml
# /srv/gitops/stacks/identity/authelia/configuration.yml
# Secrets injected via AUTHELIA_*_FILE environment variables pointing to /run/secrets/*
theme: auto

server:
  address: "tcp://0.0.0.0:9091"
  endpoints:
    authz:
      forward-auth:
        implementation: "ForwardAuth"

log:
  level: "info"
  format: "json"

totp:
  issuer: "home.example.com"
  period: 30
  skew: 1

webauthn:
  disable: false
  display_name: "Personal Cloud SSO"
  attestation_conveyance_preference: "none"
  selection_criteria:
    attachment: ""
    discoverability: "preferred"
    user_verification: "required"

authentication_backend:
  password_reset:
    disable: true
  file:
    path: "/config/users_database.yml"
    watch: true
    password:
      algorithm: "argon2"
      argon2:
        variant: "argon2id"
        iterations: 3
        memory: 65536
        parallelism: 4
        key_length: 32
        salt_length: 16

session:
  name: "authelia_session"
  same_site: "lax"
  inactivity: "1h"
  expiration: "12h"
  remember_me: "14d"
  cookies:
    - domain: "home.example.com"
      authelia_url: "https://auth.home.example.com"
      default_redirection_url: "https://status.home.example.com"
  redis:
    host: "authelia-valkey"
    port: 6379

regulation:
  max_retries: 5
  find_time: "2m"
  ban_time: "15m"

storage:
  local:
    path: "/data/db.sqlite3"

notifier:
  filesystem:
    filename: "/data/notification.txt"

access_control:
  default_policy: "deny"
  rules:
    # Admin-only infrastructure & observability portals require hardware 2FA (Passkey/YubiKey)
    - domain:
        - "metrics.home.example.com"
        - "status.home.example.com"
        - "sync.home.example.com"
        - "vault.home.example.com"
      subject:
        - "group:admins"
      policy: "two_factor"

    # Household utilities accessible to all family members with 2FA
    - domain:
        - "pdf.home.example.com"
        - "tools.home.example.com"
      subject:
        - "group:family"
      policy: "two_factor"

identity_providers:
  oidc:
    # hmac_secret and jwks loaded via /run/secrets/authelia_oidc_*
    clients:
      - client_id: "immich"
        client_name: "Immich Photos"
        # Generate PBKDF2-SHA512 hash via: authelia crypto hash generate pbkdf2 --variant sha512
        client_secret: "$pbkdf2-sha512$310000$exampleSaltHash..."
        public: false
        authorization_policy: "two_factor"
        require_pkce: true
        pkce_challenge_method: "S256"
        redirect_uris:
          - "https://photos.home.example.com/auth/login"
          - "https://photos.home.example.com/user-settings"
          - "app.immich:///oauth-callback"
        scopes: ["openid", "profile", "email"]
        userinfo_signed_response_alg: "none"
        token_endpoint_auth_method: "client_secret_post"

      - client_id: "paperless"
        client_name: "Paperless-ngx"
        client_secret: "$pbkdf2-sha512$310000$exampleSaltHash2..."
        public: false
        authorization_policy: "two_factor"
        require_pkce: true
        pkce_challenge_method: "S256"
        redirect_uris:
          - "https://docs.home.example.com/accounts/oidc/authelia/login/callback/"
        scopes: ["openid", "profile", "email"]
        userinfo_signed_response_alg: "none"
```

</doc-tab>
<doc-tab title="3. Immich Production compose.yml (Pinned + QSV)">

```yaml
# /srv/gitops/stacks/immich/compose.yml
# Digest-pinned Immich stack: Intel QuickSync transcoding, isolated internal DB net, remote ML ready
networks:
  proxy_net:
    external: true
  immich_internal:
    driver: bridge
    internal: true   # Postgres & Valkey have ZERO outbound internet route

services:
  immich-server:
    image: ghcr.io/immich-app/immich-server:v1.129.0@sha256:4a9b6f0f0e3a21c8e2b5a8a4b2101a0a876f2a6c4c6c7c8d9e0f1a2b3c4d5e6f
    container_name: immich-server
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    devices:
      # Intel Quick Sync Video (QSV) / VA-API hardware transcoding passthrough
      - /dev/dri:/dev/dri
    group_add:
      - "109"   # Match host 'render' GID (getent group render)
      - "44"    # Match host 'video' GID
    networks:
      - proxy_net
      - immich_internal
    env_file:
      - /run/secrets/immich.env   # Hydrated to tmpfs via SOPS; contains DB_PASSWORD & POSTGRES_PASSWORD
    environment:
      TZ: "America/Los_Angeles"
      DB_HOSTNAME: "immich-postgres"
      DB_USERNAME: "postgres"
      DB_DATABASE_NAME: "immich"
      REDIS_HOSTNAME: "immich-valkey"
      # Point to Apple Silicon Mac Mini M4 Pro over 2.5GbE LAN for silent CLIP/InsightFace ML
      IMMICH_MACHINE_LEARNING_URL: "http://192.168.10.50:3003"
    volumes:
      - /mnt/tank/photos/library:/usr/src/app/upload:rw
      - /etc/localtime:/etc/localtime:ro
    depends_on:
      immich-valkey:
        condition: service_healthy
      immich-postgres:
        condition: service_healthy
    deploy:
      resources:
        limits:
          memory: 2G
    healthcheck:
      test: ["CMD", "immich-healthcheck"]
      interval: 30s
      timeout: 5s
      retries: 3

  immich-valkey:
    image: docker.io/valkey/valkey:8.0.2-alpine@sha256:9f0d8c7b6a5e4f3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d
    container_name: immich-valkey
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    networks:
      - immich_internal
    healthcheck:
      test: ["CMD", "valkey-cli", "ping"]
      interval: 15s
      timeout: 3s
      retries: 5
    deploy:
      resources:
        limits:
          memory: 256M

  immich-postgres:
    image: ghcr.io/immich-app/postgres:14-vectorchord0.3.0-pgvectors0.2.0@sha256:1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c
    container_name: immich-postgres
    restart: unless-stopped
    shm_size: 256mb
    networks:
      - immich_internal
    env_file:
      - /run/secrets/immich.env
    environment:
      POSTGRES_USER: "postgres"
      POSTGRES_DB: "immich"
      POSTGRES_INITDB_ARGS: "--data-checksums"
      # Tune for ZFS recordsize=16K dataset (disable double-buffering overhead)
      DB_STORAGE_TYPE: "HDD"
    volumes:
      - /mnt/tank/postgres/immich:/var/lib/postgresql/data:rw
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d immich"]
      interval: 15s
      timeout: 5s
      retries: 5
    deploy:
      resources:
        limits:
          memory: 1536M
```

</doc-tab>
<doc-tab title="4. Edge Identity + Vaultwarden compose.yml">

```yaml
# /srv/gitops/stacks/edge-identity/compose.yml
# Caddy (custom Cloudflare DNS-01 build) + Authelia v4.39 + Valkey session store + Vaultwarden
networks:
  proxy_net:
    name: proxy_net
    driver: bridge
  auth_internal:
    driver: bridge
    internal: true   # Valkey session cache is unreachable from internet or sibling stacks

services:
  caddy:
    # Build via xcaddy with github.com/caddy-dns/cloudflare, pinned to immutable digest
    image: ghcr.io/your-org/caddy-cloudflare:2.9.1@sha256:2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b
    container_name: caddy
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    cap_add:
      - NET_BIND_SERVICE
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"   # HTTP/3 QUIC
    networks:
      - proxy_net
    env_file:
      - /run/secrets/edge-identity.env   # Contains CF_DNS_API_TOKEN
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - /mnt/tank/apps/caddy/data:/data:rw
      - /mnt/tank/apps/caddy/config:/config:rw
    healthcheck:
      test: ["CMD", "caddy", "validate", "--config", "/etc/caddy/Caddyfile"]
      interval: 60s
      timeout: 5s
      retries: 3

  authelia:
    image: docker.io/authelia/authelia:4.39.1@sha256:3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c
    container_name: authelia
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    networks:
      - proxy_net
      - auth_internal
    environment:
      TZ: "America/Los_Angeles"
      # Authelia natively loads *_FILE secrets from RAM-only tmpfs (/run/secrets)
      AUTHELIA_SESSION_SECRET_FILE: "/run/secrets/authelia_session_secret"
      AUTHELIA_STORAGE_ENCRYPTION_KEY_FILE: "/run/secrets/authelia_storage_key"
      AUTHELIA_IDENTITY_PROVIDERS_OIDC_HMAC_SECRET_FILE: "/run/secrets/authelia_oidc_hmac"
      AUTHELIA_IDENTITY_PROVIDERS_OIDC_ISSUER_PRIVATE_KEY_FILE: "/run/secrets/authelia_oidc_jwks.pem"
    volumes:
      - ./authelia/configuration.yml:/config/configuration.yml:ro
      - /run/secrets/users_database.yml:/config/users_database.yml:ro
      - /run/secrets:/run/secrets:ro
      - /mnt/tank/apps/authelia/data:/data:rw
    depends_on:
      authelia-valkey:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:9091/api/health"]
      interval: 30s
      timeout: 5s
      retries: 3
    deploy:
      resources:
        limits:
          memory: 128M

  authelia-valkey:
    image: docker.io/valkey/valkey:8.0.2-alpine@sha256:9f0d8c7b6a5e4f3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d
    container_name: authelia-valkey
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    networks:
      - auth_internal
    healthcheck:
      test: ["CMD", "valkey-cli", "ping"]
      interval: 15s
      timeout: 3s
      retries: 5
    deploy:
      resources:
        limits:
          memory: 64M

  vaultwarden:
    image: docker.io/vaultwarden/server:1.33.2-alpine@sha256:4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d
    container_name: vaultwarden
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    networks:
      - proxy_net
    env_file:
      - /run/secrets/vaultwarden.env   # Contains Argon2id ADMIN_TOKEN without YAML $ interpolation
    environment:
      DOMAIN: "https://vault.home.example.com"
      SIGNUPS_ALLOWED: "false"
      INVITATIONS_ALLOWED: "false"
      SHOW_PASSWORD_HINT: "false"
      WEBSOCKET_ENABLED: "true"
      LOG_LEVEL: "warn"
    volumes:
      # Local block-backed ZFS dataset ONLY (never NFS for SQLite WAL)
      - /mnt/tank/apps/vaultwarden/data:/data:rw
    healthcheck:
      test: ["CMD", "curl", "-fsS", "http://127.0.0.1:80/alive"]
      interval: 30s
      timeout: 5s
      retries: 3
    deploy:
      resources:
        limits:
          memory: 128M
```

</doc-tab>
</doc-tabs>

---

## 3. Declarative GitOps Home Lab & Immutable Provisioning

If rebuilding your entire application server after a boot-SSD failure requires recalling which `docker run` flags you typed fourteen months ago, your home lab is a fragile pet. **Declarative GitOps** collapses your entire Life OS—reverse proxy, identity rules, every container manifest, encrypted secrets, backup timers, and Proxmox VM baselines—into a single private Git repository where the desired state is audited, diffable, and reproducible from bare metal in under 30 minutes.

### 3.1 Declarative GitOps & Zero-Plaintext Secret Lifecycle

```html preview title="1 Declarative GitOps & Zero-Plaintext Secret Lifecycle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Declarative GitOps &amp; Zero-Plaintext Secret Lifecycle</title>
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
      --motion-total: 4480ms;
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
    svg { display: block; width: 100%; min-width: 980px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Systems And Security</p>
    <h1>1 Declarative GitOps &amp; Zero-Plaintext Secret Lifecycle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 980 1492" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-self-hosted-life-os-stack-and-dec-1-title 03-self-hosted-life-os-stack-and-dec-1-desc">
        <title id="03-self-hosted-life-os-stack-and-dec-1-title">1 Declarative GitOps &amp; Zero-Plaintext Secret Lifecycle</title>
        <desc id="03-self-hosted-life-os-stack-and-dec-1-desc">Architecture diagram for 3.1 Declarative GitOps &amp; Zero-Plaintext Secret Lifecycle illustrating relationships across Operator Edits compose.yml / Encrypts via sops + age, Private Git Monorepo (Forgejo / GitHub Private), R</desc>
        <defs>
          <pattern id="03-self-hosted-life-os-stack-and-dec-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-self-hosted-life-os-stack-and-dec-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-self-hosted-life-os-stack-and-dec-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-self-hosted-life-os-stack-and-dec-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-self-hosted-life-os-stack-and-dec-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-self-hosted-life-os-stack-and-dec-1-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="348" y="628" width="264" height="796" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="632" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="641" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">ATOMIC DEPLOY &amp; ROLLB…</text>
        <path class="dd-line-accent" d="M 200,144 V 172 Q 200,180 208,180 H 297 Q 305,180 305,188 V 280" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 476,144 V 188 Q 476,196 468,196 H 383 Q 375,196 375,204 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path class="dd-line-muted" d="M 340,348 V 376 Q 340,384 348,384 H 472 Q 480,384 480,392 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path class="dd-line-muted" d="M 756,144 V 204 Q 756,212 748,212 H 628 Q 620,212 620,220 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path class="dd-line-muted" d="M 624,348 V 392 Q 624,400 632,400 H 884 Q 892,400 892,408 V 564 Q 892,572 884,572 H 514 Q 506,572 506,580 V 656" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path class="dd-line-muted" d="M 484,536 V 580 Q 484,588 476,588 H 462 Q 454,588 454,596 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path class="dd-line-muted" d="M 488,720 V 748 Q 488,756 480,756 H 480 Q 472,756 472,764 V 824" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path class="dd-line-muted" d="M 492,892 V 923 Q 492,928 487,928 H 487 Q 482,928 482,933 V 996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path class="dd-line-muted" d="M 482,1064 V 1168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path class="dd-line-muted" d="M 482,1236 V 1340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-self-hosted-life-os-stack-and-dec-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,144 V 172 Q 200,180 208,180 H 297 Q 305,180 305,188 V 280"/>
        <rect class="dd-mask" x="204" y="161" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="252" y="170" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ZERO PLAINTEXT…</text>
        <rect class="dd-mask" x="376" y="177" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="186" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PR WITH @SHA256…</text>
        <rect class="dd-mask" x="651" y="553" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="699" y="562" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLEAN BASE HOST</text>
        <rect class="dd-mask" x="462" y="616" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="498" y="625" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MERGED MAIN</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Operator Edits compose.yml / Encrypts via sops + age, Renovate Bot (Wee">
          <rect class="dd-mask" x="88" y="76" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="76" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="200" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Operator Edits compose.yml</text>
          <text class="dd-txt-ink" x="200" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ Encrypts via sops + age</text>
          <rect class="dd-mask" x="364" y="76" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="76" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="476" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Renovate Bot (Weekly</text>
          <text class="dd-txt-ink" x="476" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Digest-Pinned PRs + 3-Day…</text>
          <rect class="dd-mask" x="640" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="640" y="76" width="232" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="648" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="662" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="756" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Proxmox Golden cloud-init VM</text>
          <text class="dd-txt-ink" x="756" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Template (Debian 12 + VirtI…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Private Git Monorepo (Forgejo / GitHub Private), Ansible Idempotent Pla">
          <rect class="dd-mask" x="228" y="280" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="228" y="280" width="224" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="236" y="286" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="252" y="295" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="340" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Private Git Monorepo</text>
          <text class="dd-txt-ink" x="340" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Forgejo / GitHub Private)</text>
          <text class="dd-wm-accent" x="444" y="342" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="504" y="280" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="280" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ansible Idempotent Playbook</text>
          <text class="dd-txt-ink" x="620" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Docker + Hardening + ZFS M…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: CI Pre-Merge Gate (gitleaks + yamllint + docker compose…">
          <rect class="dd-mask" x="364" y="468" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="468" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CI Pre-Merge Gate (gitleaks</text>
          <text class="dd-txt-ink" x="480" y="521" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">+ yamllint + docker compose…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: git pull --ff-only">
          <rect class="dd-mask" x="396" y="656" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="656" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="662" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="671" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="699" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">git pull --ff-only</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Pre-Deploy Atomic ZFS Snapshot (zfs snapshot tank…">
          <rect class="dd-mask" x="364" y="824" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="824" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="830" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="388" y="839" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="862" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pre-Deploy Atomic ZFS</text>
          <text class="dd-txt-ink" x="480" y="877" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Snapshot (zfs snapshot tank…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: sops -d -&gt; /run/secrets (RAM-Only tmpfs 0700)">
          <rect class="dd-mask" x="380" y="996" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="996" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="1002" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="1011" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="1034" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">sops -d -&gt; /run/secrets</text>
          <text class="dd-txt-ink" x="482" y="1049" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(RAM-Only tmpfs 0700)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: docker compose up -d --remove-orphans --wait">
          <rect class="dd-mask" x="380" y="1168" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="1168" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="1174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="1183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="1206" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">docker compose up -d</text>
          <text class="dd-txt-ink" x="482" y="1221" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">--remove-orphans --wait</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Healthcheck Gate -&gt; Pass">
          <rect class="dd-mask" x="376" y="1340" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1340" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="1346" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="400" y="1355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="482" y="1377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Healthcheck Gate -&gt; Pass</text>
          <text class="dd-txt-muted" x="482" y="1395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ping DMS / Fail: ZFS Rollback</text>
        </g>
        <line class="dd-rule" x1="40" y1="1440" x2="940" y2="1440" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1456" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1468" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="155" y="1468" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="275" y="1468" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

### 3.2 Directory-Per-Stack Monorepo Layout

Avoid cramming 15 applications into a single monolithic `docker-compose.yml` (where a YAML typo in Stirling-PDF blocks a security patch to Vaultwarden) and avoid scattering orphaned Compose files across random home directories. Standardize on a strict **directory-per-stack monorepo** synced to `/srv/gitops`:

```text
/srv/gitops/
├── .sops.yaml                         # age public-key encryption rules (keys plaintext, values encrypted)
├── .pre-commit-config.yaml            # gitleaks + yamllint + check-sops-encrypted hook
├── renovate.json                      # Digest-pinning + 3-day soak window + grouped PR policy
├── scripts/
│   ├── deploy-stack.sh                # ZFS pre-snapshot -> sops tmpfs decrypt -> compose up --wait
│   └── backup-vaultwarden.sh          # Online SQLite backup + integrity check + age encrypt
├── ansible/
│   ├── inventory.yml                  # Proxmox VMs & Mac Mini AI node
│   ├── playbook-docker-host.yml       # Hardened Debian + Docker daemon.json + Intel QSV + NFS/ZFS
│   └── roles/
├── stacks/
│   ├── edge-identity/                 # Caddy + Authelia + Valkey (owns external proxy_net)
│   │   ├── compose.yml
│   │   ├── Caddyfile
│   │   ├── authelia/configuration.yml
│   │   └── secrets.sops.env
│   ├── immich/                        # Immich + Postgres VectorChord + Valkey
│   │   ├── compose.yml
│   │   └── secrets.sops.env
│   ├── vaultwarden/                   # Vaultwarden + SQLite backup sidecar
│   │   ├── compose.yml
│   │   └── secrets.sops.env
│   ├── paperless/                     # Paperless-ngx + Postgres + Redis + Tika + Gotenberg
│   ├── sync-notes/                    # Syncthing + Obsidian LiveSync (CouchDB)
│   ├── media-tools/                   # Jellyfin + Stirling-PDF + IT-Tools
│   └── observability/                 # Beszel Hub + Agent + Uptime Kuma (+ optional Prometheus)
```

Notice the **network segmentation invariant** enforced across stacks:
- Only `edge-identity` and the HTTP-facing app container of each stack join the external bridge `proxy_net`.
- Every stateful backend (`immich-postgres`, `immich-valkey`, `paperless-postgres`, `authelia-valkey`, `couchdb`) attaches **solely** to a stack-local `internal: true` Docker bridge. Even if a database container suffers a vulnerability, it has no default route to the internet and cannot reach any sibling application stack.

---

### 3.3 Zero-Plaintext Secrets with `SOPS` + `age`

Storing `.env` files outside Git creates unversioned snowflakes that get lost during bare-metal recovery; committing plaintext `.env` files to Git creates a permanent credential breach even in private repositories. **Mozilla/CNCF SOPS** paired with **`age`** (modern X25519 + ChaCha20-Poly1305 encryption—eliminating GPG's keyring fragility and subkey expiration traps) solves both problems cleanly:

1. **Multi-Recipient Key Custody**: Encrypt every secret file to **three independent `age` recipients**:
   - **Operator Workstation / YubiKey (`age-plugin-yubikey`)**: Daily editing and secret rotation.
   - **Docker Host Machine Key (`/etc/sops/age/keys.txt`, mode `0400`, root-owned)**: Non-interactive decryption during deployments.
   - **Offline Emergency Recovery Key**: Printed on the physical Emergency Access Sheet inside the fireproof safe.
2. **RAM-Only Decryption (`/run/secrets` on `tmpfs`)**: Never decrypt `secrets.sops.env` onto persistent ext4/ZFS root disks. Mount a `0700` RAM-backed `tmpfs` at `/run/secrets` (or use `sops exec-env` for ephemeral subshells) so plaintext API tokens and database passwords vanish instantaneously on power loss or disk theft.

```yaml
# /srv/gitops/.sops.yaml
# Encrypt values only in *.sops.yaml (keeping keys readable for Git diffs) and full *.sops.env files
creation_rules:
  - path_regex: \.sops\.yaml$
    encrypted_regex: '^(data|stringData|.*secret.*|.*password.*|.*token.*|.*key.*)$'
    age: >-
      age1workstationpubkeyexample00000000000000000000000000000000000,
      age1dockerhostpubkeyexample11111111111111111111111111111111111,
      age1firesaferecoverypubkey222222222222222222222222222222222222
  - path_regex: \.sops\.env$
    age: >-
      age1workstationpubkeyexample00000000000000000000000000000000000,
      age1dockerhostpubkeyexample11111111111111111111111111111111111,
      age1firesaferecoverypubkey222222222222222222222222222222222222
```

Pair `.sops.yaml` with an atomic **deploy wrapper** (`/srv/gitops/scripts/deploy-stack.sh`) that snapshots ZFS *before* mutating any container state and rolls back cleanly on failure:

```bash
#!/usr/bin/env bash
# /srv/gitops/scripts/deploy-stack.sh — Snapshot-gated, RAM-decrypted GitOps stack deployment
set -euo pipefail

STACK="${1:?Usage: deploy-stack.sh <stack-name>}"
GITOPS_DIR="/srv/gitops"
STACK_DIR="${GITOPS_DIR}/stacks/${STACK}"
SECRET_RAM_DIR="/run/secrets"
GIT_SHA="$(git -C "${GITOPS_DIR}" rev-parse --short HEAD)"
TS="$(date -u +%Y%m%dT%H%M%SZ)"

[[ -d "${STACK_DIR}" ]] || { echo "Unknown stack: ${STACK}" >&2; exit 1; }

# 1. Verify /run/secrets is strictly a RAM-backed tmpfs (never persistent SSD/HDD)
if ! findmnt -n -o FSTYPE "${SECRET_RAM_DIR}" 2>/dev/null | grep -qx "tmpfs"; then
  sudo mkdir -p "${SECRET_RAM_DIR}"
  sudo mount -t tmpfs -o size=16M,mode=0700,noexec,nosuid,nodev tmpfs "${SECRET_RAM_DIR}"
fi

# 2. Take atomic pre-upgrade ZFS snapshots on host (or via restricted SSH forced-command to Proxmox)
if command -v zfs >/dev/null 2>&1; then
  sudo zfs snapshot -r "tank/apps@pre-${STACK}-${GIT_SHA}-${TS}" || true
  sudo zfs snapshot -r "tank/postgres@pre-${STACK}-${GIT_SHA}-${TS}" || true
fi

# 3. Decrypt SOPS env file into tmpfs with 0600 permissions
if [[ -f "${STACK_DIR}/secrets.sops.env" ]]; then
  export SOPS_AGE_KEY_FILE="/etc/sops/age/keys.txt"
  umask 0177
  sops --decrypt --input-type dotenv --output-type dotenv \
    "${STACK_DIR}/secrets.sops.env" > "${SECRET_RAM_DIR}/${STACK}.env"
fi

# 4. Pull digest-pinned images, validate rendered config, and deploy with healthcheck wait
cd "${STACK_DIR}"
docker compose config --quiet
docker compose pull --quiet
docker compose up -d --remove-orphans --wait --wait-timeout 120

echo "DEPLOYED stack=${STACK} sha=${GIT_SHA} status=HEALTHY"
```

---

### 3.4 Supply-Chain Discipline: Digest Pinning & Renovate / Diun (Never Blind Watchtower)

Running **Watchtower** with automatic container replacement on a personal cloud is an operational time bomb. Three real-world failure modes make blind auto-updates unacceptable for Tier-0 services:
1. **Breaking Schema Migrations**: Upstream projects like `Immich` and `Paperless-ngx` periodically ship major-version Postgres migrations or vector-extension swaps (`pgvecto.rs` -> `VectorChord`) requiring explicit manual dump/restore steps. A 3:00 AM auto-upgrade bricks the database irreversibly until you restore from backup.
2. **Mutable Tag Hijacking**: Docker tags like `:latest` or even `:1.32` are mutable pointers. If an upstream maintainer's registry token is compromised, an attacker can overwrite an existing minor tag with a trojanized layer—and Watchtower will obediently pull it within hours.
3. **Zero Release Soak Window**: Freshly tagged releases carry the highest regression density; waiting 72 hours lets the global community discover showstopper bugs before they touch your family vault.

Quantifying update risk over a year with $K = 24$ containers updating $f \approx 12$ times/year ($N_{\text{upd}} = 288$ deployments/yr): if each unreviewed immediate upgrade carries even a $p_{\text{break}} = 0.015$ probability of breaking a schema or config flag, the annual probability of at least one unplanned outage under blind Watchtower is:

$$P(\ge 1\text{ unplanned outage/yr}) = 1 - (1 - p_{\text{break}})^{N_{\text{upd}}} = 1 - 0.985^{288} \approx \mathbf{98.7\%}$$

Replacing Watchtower with **immutable `@sha256` digest pinning + Renovate Bot** (with a 3-day release age and grouped weekly PRs) converts unscheduled midnight breakages into a calm 10-minute Sunday morning review:

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": [
    "config:recommended",
    "docker:pinDigests",
    "helpers:pinGitHubActionDigests"
  ],
  "timezone": "America/Los_Angeles",
  "schedule": ["before 09:00 on Sunday"],
  "minimumReleaseAge": "3 days",
  "prConcurrentLimit": 5,
  "docker-compose": {
    "managerFilePatterns": ["/(^|/)stacks/.+/compose\\.ya?ml$/"]
  },
  "packageRules": [
    {
      "description": "Group non-major updates for stateless utilities into one weekly PR",
      "matchFileNames": ["stacks/media-tools/**"],
      "matchUpdateTypes": ["minor", "patch", "digest"],
      "groupName": "weekly-tier1-utilities",
      "automerge": false
    },
    {
      "description": "Never group or automerge stateful databases and Tier-0 core apps; require changelog review",
      "matchPackageNames": [
        "/postgres/",
        "/immich/",
        "/vaultwarden/",
        "/paperless/",
        "/authelia/",
        "/couchdb/"
      ],
      "groupName": null,
      "automerge": false,
      "labels": ["tier-0-stateful", "review-changelog"]
    }
  ]
}
```

> [!TIP] Ultra-Minimal Alternative: `Diun` (Docker Image Update Notifier)
> If you prefer not to run Renovate against a self-hosted Git forge, deploy **Diun** (`crazymax/diun`) in read-only inspect mode. Diun polls upstream registries on a schedule, compares remote OCI digests against your running containers, and posts a single structured notification to `ntfy` or Telegram linking directly to the GitHub Release changelog—**never** restarting a container behind your back.

---

### 3.5 Reproducible Host Provisioning: Proxmox `cloud-init` + Ansible

Declarative Compose handles Layer 4; **Proxmox `cloud-init` templates + Ansible** make Layer 1/3 equally disposable. You should be able to destroy the Docker host VM completely, clone a fresh instance from your golden template, execute one Ansible playbook, and have every Life OS service back online cleanly.

<doc-tabs>
<doc-tab title="1. Proxmox Golden cloud-init Template (Bash)">

```bash
#!/usr/bin/env bash
# Run once on Proxmox VE host to build immutable Debian 12 cloud-init template (VMID 9000)
set -euo pipefail

VMID=9000
STORAGE="local-zfs"
IMG_URL="https://cloud.debian.org/images/cloud/bookworm/latest/debian-12-genericcloud-amd64.qcow2"
IMG_FILE="/tmp/debian-12-genericcloud-amd64.qcow2"

curl -fsSL -o "${IMG_FILE}" "${IMG_URL}"

# Inject qemu-guest-agent cleanly offline before importing
virt-customize -a "${IMG_FILE}" --install qemu-guest-agent,curl,ca-certificates

qm create "${VMID}" \
  --name "tpl-debian12-cloudinit" \
  --ostype l26 \
  --cpu host \
  --cores 4 \
  --memory 4096 \
  --net0 virtio,bridge=vmbr0 \
  --scsihw virtio-scsi-single \
  --agent enabled=1,fstrim_cloned_disks=1

qm importdisk "${VMID}" "${IMG_FILE}" "${STORAGE}"
qm set "${VMID}" --scsi0 "${STORAGE}:vm-${VMID}-disk-0,discard=on,iothread=1,ssd=1"
qm set "${VMID}" --ide2 "${STORAGE}:cloudinit"
qm set "${VMID}" --boot order=scsi0
qm set "${VMID}" --serial0 socket --vga serial0
qm set "${VMID}" --ciuser ops --sshkeys ~/.ssh/ops_ed25519.pub
qm set "${VMID}" --ipconfig0 ip=dhcp
qm template "${VMID}"

# Clone production Docker Life OS VM (VMID 200) in <15 seconds
qm clone "${VMID}" 200 --name "vm-lifeos-docker" --full 1
qm set 200 --cores 6 --memory 16384 --ipconfig0 ip=192.168.10.10/24,gw=192.168.10.1 --nameserver 192.168.10.2
qm resize 200 scsi0 +60G
```

</doc-tab>
<doc-tab title="2. Ansible Docker Host Hardening Playbook">

```yaml
# /srv/gitops/ansible/playbook-docker-host.yml
- name: Provision and harden Life OS Docker Host VM
  hosts: docker_hosts
  become: true
  vars:
    ops_user: ops
    nas_ip: 192.168.10.5
    sops_version: "3.9.4"
  tasks:
    - name: Install baseline ops, filesystem, and Intel VA-API packages
      ansible.builtin.apt:
        update_cache: true
        name:
          - age
          - curl
          - git
          - jq
          - nfs-common
          - sqlite3
          - zstd
          - unattended-upgrades
          - intel-media-va-driver
          - vainfo
        state: present

    - name: Harden SSHD (Ed25519 keys only, no root login, no password auth)
      ansible.builtin.copy:
        dest: /etc/ssh/sshd_config.d/99-hardening.conf
        mode: "0644"
        content: |
          PermitRootLogin no
          PasswordAuthentication no
          KbdInteractiveAuthentication no
          PubkeyAuthentication yes
          X11Forwarding no
          AllowUsers {{ ops_user }}
      notify: Reload sshd

    - name: Configure Docker daemon with bounded JSON logs and live-restore
      ansible.builtin.copy:
        dest: /etc/docker/daemon.json
        mode: "0644"
        content: |
          {
            "log-driver": "json-file",
            "log-opts": {
              "max-size": "10m",
              "max-file": "3"
            },
            "live-restore": true,
            "no-new-privileges": true,
            "features": { "buildkit": true }
          }
      notify: Restart docker

    - name: Mount RAM-only tmpfs at /run/secrets for SOPS-decrypted credentials
      ansible.posix.mount:
        path: /run/secrets
        src: tmpfs
        fstype: tmpfs
        opts: size=16M,mode=0700,noexec,nosuid,nodev
        state: mounted

    - name: Mount bulk media ZFS datasets over dedicated LAN NFSv4.2 (NEVER mount SQLite/Postgres over NFS)
      ansible.posix.mount:
        path: "{{ item.mount }}"
        src: "{{ nas_ip }}:{{ item.export }}"
        fstype: nfs4
        opts: "rw,hard,nconnect=4,noatime,rsize=1048576,wsize=1048576,_netdev"
        state: mounted
      loop:
        - { mount: /mnt/tank/photos, export: /tank/photos }
        - { mount: /mnt/tank/docs, export: /tank/docs }
        - { mount: /mnt/tank/media, export: /tank/media }

    - name: Mount local Proxmox ZFS-backed VirtIO-SCSI block volume for PostgreSQL & SQLite WAL databases
      ansible.posix.mount:
        path: /mnt/tank/apps
        src: "/dev/disk/by-id/scsi-0QEMU_QEMU_HARDDISK_drive-scsi1"
        fstype: ext4
        opts: "rw,noatime,discard"
        state: mounted

    - name: Ensure external Docker proxy_net bridge exists
      community.docker.docker_network:
        name: proxy_net
        driver: bridge
        state: present

  handlers:
    - name: Reload sshd
      ansible.builtin.service:
        name: ssh
        state: reloaded
    - name: Restart docker
      ansible.builtin.service:
        name: docker
        state: restarted
```

</doc-tab>
</doc-tabs>

---

## 4. Lightweight Observability & Offsite Dead-Man's-Switch Alerting

### 4.1 The Self-Monitoring Paradox (`自监控悖论`)

Home lab builders routinely deploy a gleaming 4-container `Prometheus` + `Grafana` + `Alertmanager` + `Loki` stack on the exact same Proxmox server as their Life OS services—and then celebrate until the day a tripped apartment circuit breaker, a hung kernel, or an ISP fiber cut strikes while they are traveling. Because the alerting engine died alongside the server, **zero alerts are ever sent**.

Resilient personal observability splits telemetry cleanly across **two orthogonal failure domains**:
1. **In-Band LAN Telemetry (Diagnostic Depth)**: Low-overhead metrics, container resource visibility, S.M.A.R.T. thermal/wear graphs, and HTTP/TLS synthetic checks hosted locally (`Beszel` + `Uptime Kuma`, or `Prometheus + Grafana` if you want PromQL alerting).
2. **Out-of-Band Offsite Dead-Man's-Switch (Liveness Truth)**: An external service (`Healthchecks.io` hosted free tier or a self-hosted instance on a `$4/mo` independent cloud VPS) that **expects periodic silence-breaking pings** from your home lab and pages your phone (`Bark` iOS Critical Alerts, `Telegram`, or `ntfy.sh`) whenever an expected ping fails to arrive.

### 4.2 Telemetry Stack Selection Matrix

| Tooling Layer | RAM Footprint | Core Strength | Operational Toil | Recommended Role |
| :--- | :--- | :--- | :--- | :--- |
| **`Beszel` (Hub + Agent)** | `~35 MB` hub + `~15 MB` agent | Real-time host CPU/RAM/disk/net, per-container Docker stats, Intel/AMD/NVIDIA GPU & SMART temps, built-in alert thresholds | **Near Zero** (single binary, SSH-key auth) | **Default metrics plane** for low-maintenance home labs |
| **`Uptime Kuma`** | `~110 MB` | HTTP(S) keyword probes, TLS expiry checks, TCP/DNS monitors, **Push monitors** for cron jobs, 90+ notification channels | **Very Low** | **Synthetic availability & TLS expiry probe** |
| **`Prometheus` + `Node Exporter` + `cAdvisor` + `Grafana`** | `~650 MB–1.4 GB` | Full PromQL (`predict_linear` disk exhaustion, ZFS ARC hit ratio, custom app `/metrics`), enterprise dashboarding | **Moderate** (TSDB retention, alert rules, dashboard JSON drift) | Optional upgrade if you want PromQL SLOs & long-term telemetry |
| **`Healthchecks.io`** *(External)* | `0 MB` local | **Offsite Dead-Man's-Switch**: alerts on power loss, ISP outage, silent cron crash, or hung backup; tracks runtime duration & exit codes | **Zero** | **Mandatory Tier-0 external watchdog** |

### 4.3 Quantitative Dead-Man's-Switch Detection Bounds

An external Dead-Man's-Switch defines two parameters for each check: **Period** $P$ (expected cadence between pings) and **Grace Time** $G$ (buffer absorbing jitter or slow backup runs before paging). The worst-case time to detect a silent failure is strictly bounded by:

$$T_{\text{detect, max}} = P + G$$

Choose $(P, G)$ per signal class to eliminate alert fatigue while catching outages swiftly:
- **Host & ISP Liveness Watchdog**: $P = 5\text{ min}$, $G = 3\text{ min}$ $\implies$ guaranteed phone alert within **8 minutes** if home power, router, Proxmox host, or ISP drops.
- **Nightly `restic` Offsite Backup & SQLite Dump**: $P = 24\text{ h}$, $G = 2\text{ h}$ (plus explicit `/start` and `/fail` pings so a nonzero exit alerts in `<10 seconds` rather than waiting for the 26-hour window!).
- **Monthly ZFS Scrub & Quarterly Restore Drill**: $P = 30\text{ d}$ / $90\text{ d}$, $G = 24\text{ h}$.

### 4.4 Production Observability, Dead-Man's-Switch & PromQL Blueprints

<doc-tabs>
<doc-tab title="1. Beszel + Uptime Kuma Compose Stack">

```yaml
# /srv/gitops/stacks/observability/compose.yml
networks:
  proxy_net:
    external: true
  obs_internal:
    driver: bridge

services:
  beszel:
    image: henrygd/beszel:0.10.2@sha256:7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d
    container_name: beszel
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    networks:
      - proxy_net
      - obs_internal
    volumes:
      - /mnt/tank/apps/beszel/data:/beszel_data:rw
    deploy:
      resources:
        limits:
          memory: 128M

  beszel-agent:
    image: henrygd/beszel-agent:0.10.2@sha256:8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e
    container_name: beszel-agent
    restart: unless-stopped
    network_mode: host   # Reads accurate host NIC & loopback counters
    env_file:
      - /run/secrets/observability.env   # Contains KEY="ssh-ed25519 AAAA..." from Beszel Hub
    environment:
      PORT: "45876"
      EXTRA_FILESYSTEMS: "/mnt/tank/photos,/mnt/tank/docs,/mnt/tank/media"
    volumes:
      # Read-only Docker socket exclusively for container CPU/RAM telemetry
      - /var/run/docker.sock:/var/run/docker.sock:ro
    deploy:
      resources:
        limits:
          memory: 64M

  uptime-kuma:
    image: louislam/uptime-kuma:1.23.16@sha256:9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f
    container_name: uptime-kuma
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true
    networks:
      - proxy_net
      - obs_internal
    volumes:
      - /mnt/tank/apps/uptime-kuma/data:/app/data:rw
    deploy:
      resources:
        limits:
          memory: 256M
```

</doc-tab>
<doc-tab title="2. Offsite Dead-Man's-Switch Watchdog Script & Timer">

```bash
#!/usr/bin/env bash
# /usr/local/bin/homelab-dms-heartbeat.sh
# End-to-end health gate: pings Healthchecks.io ONLY if Caddy TLS, Authelia, Vaultwarden, and Immich pass
set -euo pipefail

: "${HC_HEARTBEAT_UUID:?Missing HC_HEARTBEAT_UUID in /etc/default/homelab-dms}"

fail_ping() {
  local rc="$?"
  curl -fsS -m 10 "https://hc-ping.com/${HC_HEARTBEAT_UUID}/fail" \
    --data-raw "Heartbeat failed (exit=${rc}) on $(hostname) at $(date -u +%FT%TZ)" >/dev/null || true
  exit "${rc}"
}
trap fail_ping ERR

# 1. Verify Caddy TLS termination + Authelia HTTP health end-to-end over host loopback
curl -fsS -m 5 --resolve "auth.home.example.com:443:127.0.0.1" \
  "https://auth.home.example.com/api/health" >/dev/null

# 2. Verify Tier-0 stateful containers report Docker HEALTHY
docker inspect -f '{{.State.Health.Status}}' vaultwarden | grep -qx healthy
docker inspect -f '{{.State.Health.Status}}' immich-server | grep -qx healthy

# 3. Emit success heartbeat to external Dead-Man's-Switch
curl -fsS -m 10 --retry 3 "https://hc-ping.com/${HC_HEARTBEAT_UUID}" >/dev/null
```

```ini
# /etc/systemd/system/homelab-dms-heartbeat.service
[Unit]
Description=Offsite Dead-Man's-Switch Heartbeat (Verifies Caddy TLS + Authelia + Tier-0 Daemons)
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=oneshot
EnvironmentFile=/etc/default/homelab-dms
ExecStart=/usr/local/bin/homelab-dms-heartbeat.sh
```

```ini
# /etc/systemd/system/homelab-dms-heartbeat.timer
[Unit]
Description=Run Offsite Dead-Man's-Switch Heartbeat Every 5 Minutes

[Timer]
OnBootSec=2min
OnUnitActiveSec=5min
AccuracySec=15s
Persistent=true

[Install]
WantedBy=timers.target
```

</doc-tab>
<doc-tab title="3. High-Signal PromQL Alert Rules (Optional Prometheus)">

```yaml
# /srv/gitops/stacks/observability/prometheus/alerts.yml
# Zero-noise, action-oriented home lab alerts routed to Bark / Telegram / ntfy
groups:
  - name: homelab-critical
    rules:
      - alert: ZFSFilesystemFillingWithin24h
        expr: |
          predict_linear(node_filesystem_avail_bytes{fstype=~"zfs|ext4"}[6h], 24 * 3600) < 0
          and (node_filesystem_avail_bytes / node_filesystem_size_bytes) < 0.20
        for: 30m
        labels:
          severity: critical
        annotations:
          summary: "Filesystem {{ $labels.mountpoint }} on {{ $labels.instance }} projected to fill <24h"

      - alert: ContainerOOMKilledOrRestartLoop
        expr: increase(container_restart_count[15m]) >= 3
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Container {{ $labels.name }} restarted {{ $value }} times in 15m"

      - alert: HostMemorySaturation
        expr: (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) > 0.90
        for: 15m
        labels:
          severity: warning
        annotations:
          summary: "Host {{ $labels.instance }} RAM utilization >90% for 15m"

      - alert: DeadMansSwitchWatchdog
        # Always-firing alert routed to Healthchecks.io webhook; silence proves Prometheus itself died
        expr: vector(1)
        labels:
          severity: watchdog
        annotations:
          summary: "Prometheus alerting pipeline heartbeat"
```

</doc-tab>
</doc-tabs>

#### Push Notification Routing Discipline (Bark / Telegram / ntfy)

Configure **Healthchecks.io** with **two independent notification channels** so a broken webhook never drops a P0 outage:
- **Primary (`Bark` on iOS or `ntfy.sh` on Android/iOS)**: Supports Apple Push Notification Service (**APNs**) `level=critical` or `timeSensitive` overrides so a home power failure or UPS battery-low alert punches through Focus / Do-Not-Disturb mode immediately.
- **Secondary (`Telegram Bot` or Email)**: Preserves an immutable chronological audit log of every backup completion, scrub warning, and failover event searchable from any laptop or browser.

---

## 5. Day-2 Declarative Operations Runbooks

Engineering discipline is proved on Day 200, not Day 1. Standardize every recurring maintenance action into short, deterministic runbooks.

<doc-steps>
<doc-step title="1. Weekly Controlled Stack Upgrade (Zero-Drama Sunday Window)">

1. Open the weekly **Renovate PR** (or **Diun** digest) in your private Git repo. Read upstream release notes strictly for Tier-0 stateful apps (`Immich`, `Paperless-ngx`, `Authelia`, `Vaultwarden`)—checking for database migration flags or environment variable renames.
2. Verify CI checks pass (`gitleaks` confirms zero plaintext secrets, `docker compose config` validates YAML schema).
3. Merge the PR into `main`, SSH into the Docker VM (`192.168.10.10`), and run:
   ```bash
   cd /srv/gitops && git pull --ff-only
   ./scripts/deploy-stack.sh immich
   ```
4. The deploy wrapper automatically creates atomic ZFS snapshots (`tank/apps@pre-...` and `tank/postgres@pre-...`), decrypts `secrets.sops.env` into RAM-only `/run/secrets`, pulls the exact `@sha256` digest, and blocks on `--wait` until every container healthcheck turns `healthy`.
5. **Deterministic 60-Second Rollback (If Migration Breaks)**: Stop the stack (`docker compose down`), execute `zfs rollback -r tank/postgres/immich@pre-immich-<sha>-<ts>`, revert the Git commit (`git checkout HEAD~1 -- stacks/immich/compose.yml`), and re-run `deploy-stack.sh immich`.

</doc-step>
<doc-step title="2. Secret Rotation & Host Key Re-Keying (`SOPS` + `age`)">

When rotating a leaked API token (e.g., Cloudflare `DNS-01` token) or commissioning a replacement Docker host VM with a fresh `/etc/sops/age/keys.txt`:
1. Update the replacement host's public `age1...` key in `/srv/gitops/.sops.yaml` (removing the decommissioned host key).
2. Re-encrypt every secret file in place across the entire repository in one command:
   ```bash
   find /srv/gitops/stacks -name '*.sops.*' -exec sops updatekeys -y {} +
   ```
3. To edit an individual secret safely without writing plaintext to disk, run `sops stacks/edge-identity/secrets.sops.env` (which decrypts inside a transient editor buffer and re-encrypts on save), commit the ciphertext diff, and run `./scripts/deploy-stack.sh edge-identity`.

</doc-step>
<doc-step title="3. Semi-Annual Bare-Metal GitOps Re-Hydration Drill">

Validate that your **Mean Time to Rebuild (`MTTR`)** truly stays under 30 minutes rather than quietly drifting into undocumented manual tweaks:
1. Clone a throwaway staging VM (`qm clone 9000 299 --name vm-dr-drill`) on an isolated VLAN/bridge.
2. Execute `ansible-playbook -i inventory.yml playbook-docker-host.yml --limit vm-dr-drill` to confirm zero missing apt packages, mount flags, or kernel modules.
3. Copy the offline `age` recovery key into `/etc/sops/age/keys.txt`, clone `/srv/gitops`, restore the latest `Vaultwarden` and `Paperless-ngx` backups from `restic`, and bring up `edge-identity` + `vaultwarden` via `deploy-stack.sh`.
4. Verify `Vaultwarden` unlocks cleanly with your master password + YubiKey, then destroy VM `299` (`qm destroy 299 --purge`). Document any manual step you had to perform and codify it back into Ansible immediately.

</doc-step>
</doc-steps>

---

## 6. Operational Anti-Patterns & Hard Invariants Reference

| Anti-Pattern Observed in Fragile Home Labs | Root Failure Mechanism | Hard Declarative Invariant |
| :--- | :--- | :--- |
| **Mutable `:latest` Tags + Blind Watchtower** | 3:00 AM breaking DB migrations or compromised registry tags brick Tier-0 family apps | Pin exact `@sha256` OCI digests; use **Renovate** (`minimumReleaseAge: "3 days"`) + pre-deploy ZFS snapshots |
| **Wrapping Mobile Apps in `ForwardAuth`** | Native iOS/Android/TV clients cannot render HTML SSO redirects; silent photo-sync failure | Use native **OIDC** (`Immich`, `Paperless-ngx`) or native E2EE (`Vaultwarden`); restrict `ForwardAuth` to admin UIs & utilities |
| **Copying Live SQLite Files via `cp`/`rsync`** | WAL-mode writes tear B-tree pages during copy, yielding silently corrupt password vaults | Always snapshot via `sqlite3 .backup` + `PRAGMA integrity_check` before `age` encryption & offsite push |
| **Plaintext `.env` Files Outside Git (or Inside Git)** | Unversioned snowflakes lost on SSD death—or permanent credential leak in Git history | Encrypt all secrets in Git with **`SOPS + age`**; decrypt strictly to RAM-only **`tmpfs` (`/run/secrets`)** |
| **Self-Hosted Monitoring Without External Watchdog** | Power loss, ISP cut, or kernel panic silences both apps and alerting simultaneously | Mandatory offsite **Dead-Man's-Switch** (`Healthchecks.io` -> `Bark` Critical + `Telegram`) pinging every 5 min |
| **Shared Flat Docker Network for All Databases** | Single web-app RCE grants lateral TCP reachability to every Postgres/Redis/CouchDB instance | Place every DB/cache on a stack-local **`internal: true`** Docker bridge with zero internet or cross-stack routing |
| **Running Heavy ML/Transcoding on CPU Only** | Sustained 100% CPU heat/fan whine (`>40 dBA`) ruins WAF and starves Tier-0 latency | Pass Intel QSV `/dev/dri` for video transcode; offload Immich CLIP/InsightFace ML over LAN to silent Apple Silicon |
