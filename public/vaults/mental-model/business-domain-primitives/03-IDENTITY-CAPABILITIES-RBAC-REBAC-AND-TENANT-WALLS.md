# Who Can Touch What: Capabilities, Zanzibar Graphs & Tenant Firewalls

> [!IMPORTANT] Mental Model Thesis
> Peel back every framework decorator and authorization boils down to two orthogonal invariants: **graph reachability** from a principal (or an **attenuated capability token**) to a resource along canonical relation tuples, bounded **under the hood** by an unforgiving **storage-layer tenant firewall**.

---

## 1. Beyond `isAdmin`: Why Flat Roles Fracture at Scale

Scattered `if (user.role === 'admin')` checks masquerade as security in early prototypes, yet they paper over structural hierarchy. Once nested workspaces, cross-team document sharing, and autonomous AI agents arrive, flat roles suffer a combinatorial explosion—spawning hundreds of ad-hoc labels like `q4_finance_eu_contractor_readonly` whose blast radius nobody can audit.

Mature authorization separates **who you are** (Identity), **how relationships connect objects** (ReBAC / Google Zanzibar), **what narrowed authority you delegate** (Capabilities), and **which organization owns the bytes** (Tenant Isolation).

```html preview title="From Flat ACLs & Role Explosion to ReBAC + Capabilities"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>From Flat ACLs &amp; Role Explosion to ReBAC + Capabilities</title>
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
      max-width: 1184px;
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
    svg { display: block; width: 100%; min-width: 1184px; }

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
    <p class="eyebrow">AUTHORIZATION ARCHITECTURE · PROGRESSION</p>
    <h1>From Flat ACLs &amp; Role Explosion to ReBAC + Capabilities</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1184 464" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="authz-acl-rbac-rebac-title authz-acl-rbac-rebac-desc">
        <title id="authz-acl-rbac-rebac-title">From Flat ACLs &amp; Role Explosion to ReBAC + Capabilities</title>
        <desc id="authz-acl-rbac-rebac-desc">Architectural progression from O(U x R) direct ACL edges and bloated RBAC role funnels to Zanzibar relation graphs paired with attenuated capability tokens.</desc>
        <defs>
          <pattern id="authz-acl-rbac-rebac-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="authz-acl-rbac-rebac-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="authz-acl-rbac-rebac-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="authz-acl-rbac-rebac-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="authz-acl-rbac-rebac-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#authz-acl-rbac-rebac-dots)" opacity="0.55"/>
<g data-motion-item data-step="1" aria-label="Step 1: Direct ACL Matrix with O(U x R) edge sprawl">
<rect class="dd-zone" x="32" y="24" width="356" height="368" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<rect class="dd-mask" x="48" y="30" width="144" height="14" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-soft" x="56" y="40" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.12em">1 · DIRECT ACL MATRIX</text>
<text class="dd-txt-muted" x="48" y="64" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">O(Users x Resources) edge sprawl</text>
<line class="dd-line-muted" x1="164" y1="98" x2="254" y2="98" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<path class="dd-line-muted" d="M 164,114 H 200 Q 208,114 208,122 V 162 Q 208,170 216,170 H 254" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<line class="dd-line-muted" x1="164" y1="186" x2="254" y2="186" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<line class="dd-line-muted" x1="164" y1="250" x2="254" y2="250" stroke="#4f5d75" stroke-width="1.0" stroke-dasharray="4,3" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<rect class="dd-mask" x="48" y="84" width="116" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="48" y="84" width="116" height="44" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="106" y="110" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">user:alice</text>
<rect class="dd-mask" x="48" y="156" width="116" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="48" y="156" width="116" height="44" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="106" y="182" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">user:chen</text>
<rect class="dd-mask" x="48" y="228" width="116" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="48" y="228" width="116" height="44" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="106" y="254" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">agent:bot</text>
<rect class="dd-mask" x="256" y="84" width="116" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="256" y="84" width="116" height="44" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<text class="dd-txt-ink" x="314" y="110" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">doc:q4-plan</text>
<rect class="dd-mask" x="256" y="156" width="116" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="256" y="156" width="116" height="44" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<text class="dd-txt-ink" x="314" y="182" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">doc:spec</text>
<rect class="dd-mask" x="256" y="228" width="116" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="256" y="228" width="116" height="44" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<text class="dd-txt-ink" x="314" y="254" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">doc:budget</text>
<rect class="dd-mask" x="48" y="324" width="324" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="48" y="324" width="324" height="48" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1.2"/>
<text class="dd-txt-ink" x="210" y="344" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Zero inheritance</text>
<text class="dd-txt-muted" x="210" y="360" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Orphaned stale grants per resource</text>
</g>
<g data-motion-item data-step="2" aria-label="Step 2: RBAC Role Funnel causing coarse role explosion">
<rect class="dd-zone" x="416" y="24" width="356" height="368" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<rect class="dd-mask" x="432" y="30" width="144" height="14" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-soft" x="440" y="40" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.12em">2 · RBAC ROLE FUNNEL</text>
<text class="dd-txt-muted" x="432" y="64" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Coarse buckets spawn role explosion</text>
<path class="dd-line-muted" d="M 520,122 H 524 Q 532,122 532,114 V 114 Q 532,106 540,106 H 542" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<path class="dd-line-muted" d="M 520,218 H 524 Q 532,218 532,210 V 186 Q 532,178 540,178 H 542" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<path class="dd-line-muted" d="M 520,234 H 524 Q 532,234 532,242 V 242 Q 532,250 540,250 H 542" fill="none" stroke="#4f5d75" stroke-width="1.0" stroke-dasharray="4,3" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<path class="dd-line-muted" d="M 656,106 H 660 Q 668,106 668,114 V 114 Q 668,122 676,122 H 678" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<path class="dd-line-muted" d="M 656,178 H 660 Q 668,178 668,186 V 210 Q 668,218 676,218 H 678" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<path class="dd-line-muted" d="M 656,250 H 660 Q 668,250 668,242 V 242 Q 668,234 676,234 H 678" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#authz-acl-rbac-rebac-arrow)"/>
<rect class="dd-mask" x="432" y="108" width="88" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="432" y="108" width="88" height="44" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="476" y="134" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Alice</text>
<rect class="dd-mask" x="432" y="204" width="88" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="432" y="204" width="88" height="44" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="476" y="230" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Contractor</text>
<rect class="dd-mask" x="544" y="84" width="112" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="544" y="84" width="112" height="44" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="600" y="110" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">role:editor</text>
<rect class="dd-mask" x="544" y="156" width="112" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="544" y="156" width="112" height="44" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="600" y="182" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">role:q4_guest</text>
<rect class="dd-mask" x="544" y="228" width="112" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="544" y="228" width="112" height="44" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="600" y="254" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">role:eu_ro_v2</text>
<rect class="dd-mask" x="680" y="108" width="76" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="680" y="108" width="76" height="44" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<text class="dd-txt-ink" x="718" y="134" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">All Docs</text>
<rect class="dd-mask" x="680" y="204" width="76" height="44" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="680" y="204" width="76" height="44" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<text class="dd-txt-ink" x="718" y="230" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Q4 Docs</text>
<rect class="dd-mask" x="432" y="324" width="324" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="432" y="324" width="324" height="48" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1.2"/>
<text class="dd-txt-ink" x="594" y="344" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">No folder hierarchy</text>
<text class="dd-txt-muted" x="594" y="360" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Over-broad role blast radius</text>
</g>
<g data-motion-item data-step="3" aria-label="Step 3: ReBAC Zanzibar Graph paired with Attenuated Capability Token">
<rect class="dd-zone" x="800" y="24" width="356" height="368" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<rect class="dd-mask" x="816" y="30" width="204" height="14" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-accent" x="824" y="40" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.12em">3 · REBAC GRAPH + CAPABILITY</text>
<text class="dd-txt-muted" x="816" y="64" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Zanzibar tuples + attenuated token</text>
<line class="dd-line-link" x1="908" y1="108" x2="930" y2="108" stroke="#2e5aa8" stroke-width="1.3" marker-end="url(#authz-acl-rbac-rebac-arrow-link)"/>
<line class="dd-line-link" x1="1024" y1="108" x2="1046" y2="108" stroke="#2e5aa8" stroke-width="1.3" marker-end="url(#authz-acl-rbac-rebac-arrow-link)"/>
<line class="dd-line-link" x1="1094" y1="132" x2="1094" y2="194" stroke="#2e5aa8" stroke-width="1.3" marker-end="url(#authz-acl-rbac-rebac-arrow-link)"/>
<rect class="dd-mask" x="1020" y="156" width="60" height="16" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-link" x="1050" y="167" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">PARENT</text>
<line class="dd-line-accent" x1="1008" y1="228" x2="1046" y2="228" stroke="#bf4520" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#authz-acl-rbac-rebac-arrow-accent)"/>
<rect class="dd-mask" x="816" y="84" width="92" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="816" y="84" width="92" height="48" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<text class="dd-txt-ink" x="862" y="112" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">user:alice</text>
<rect class="dd-mask" x="932" y="84" width="92" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="932" y="84" width="92" height="48" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="978" y="112" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">acme#eng</text>
<rect class="dd-mask" x="1048" y="84" width="92" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="1048" y="84" width="92" height="48" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<text class="dd-txt-ink" x="1094" y="112" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">folder:q4</text>
<rect class="dd-mask" x="816" y="196" width="192" height="64" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-focal" x="816" y="196" width="192" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
<rect class="dd-tag-focal" x="826" y="204" width="34" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
<text class="dd-txt-accent" x="843" y="214" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle">CAP</text>
<text class="dd-txt-accent" x="826" y="234" fill="#bf4520" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600">agent:bot [Macaroon]</text>
<text class="dd-txt-muted" x="826" y="250" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">op=view · ttl=5m</text>
<rect class="dd-mask" x="1048" y="196" width="92" height="64" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="1048" y="196" width="92" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<rect class="dd-tag-muted" x="1058" y="204" width="34" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
<text class="dd-txt-muted" x="1075" y="214" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle">DOC</text>
<text class="dd-txt-ink" x="1058" y="234" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600">doc:spec</text>
<text class="dd-txt-muted" x="1058" y="250" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">target</text>
<rect class="dd-mask" x="816" y="324" width="324" height="48" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-store" x="816" y="324" width="324" height="48" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
<text class="dd-txt-ink" x="978" y="344" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Natural hierarchy</text>
<text class="dd-txt-muted" x="978" y="360" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Narrowed agent delegation</text>
</g>
<line class="dd-rule" x1="32" y1="416" x2="1152" y2="416" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<text class="dd-txt-soft" x="32" y="440" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.14em">LEGEND</text>
<rect class="dd-box-input" x="104" y="430" width="16" height="12" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
<text class="dd-txt-muted" x="128" y="439" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Principal / actor</text>
<rect class="dd-box-backend" x="252" y="430" width="16" height="12" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
<text class="dd-txt-muted" x="276" y="439" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Role or group relation</text>
<rect class="dd-box-store" x="428" y="430" width="16" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
<text class="dd-txt-muted" x="452" y="439" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Protected resource</text>
<rect class="dd-box-focal" x="584" y="430" width="16" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
<text class="dd-txt-muted" x="608" y="439" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Attenuated capability token</text>
<line class="dd-line-muted" x1="788" y1="436" x2="808" y2="436" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="4,3"/>
<text class="dd-txt-muted" x="816" y="439" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Scoped / delegated grant</text>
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

---

## 2. Live Zanzibar Graph & Tenant Firewall Visualizer

Google Zanzibar reifies every permission into a uniform relation tuple: `object#relation@subject` (for example, `doc:spec#parent@folder:q4` and `folder:q4#viewer@group:acme#eng`). Checking access becomes a breadth-first graph traversal—yet before a single tuple is walked, an orthogonal **Tenant Firewall** verifies `tenant_id` congruence so cross-tenant bugs hit an impenetrable wall.

Click any scenario preset—or combine **Principal**, **Action**, and **Resource** below (or click nodes on the canvas)—to watch the permission pulse traverse relation tuples or slam into the Tenant Isolation Firewall:

```html preview title="Interactive Relationship Graph (ReBAC / Zanzibar) & Tenant Wall Visualizer"
<style>
  :root {
    --card-bg: rgba(248, 250, 252, 0.92);
    --panel-bg: #ffffff;
    --node-bg: #f8fafc;
    --ink: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #020617);
    --muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, #e2e8f0);
    --accent: var(--docs-accent, #0ea5e9);
    --acme-zone: rgba(14, 165, 233, 0.055);
    --globex-zone: rgba(244, 63, 94, 0.05);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --card-bg: rgba(15, 23, 42, 0.78);
      --panel-bg: #0b1120;
      --node-bg: #111827;
      --acme-zone: rgba(14, 165, 233, 0.08);
      --globex-zone: rgba(244, 63, 94, 0.075);
    }
  }
  :root[data-theme="dark"], .dark {
    --card-bg: rgba(15, 23, 42, 0.78);
    --panel-bg: #0b1120;
    --node-bg: #111827;
    --acme-zone: rgba(14, 165, 233, 0.08);
    --globex-zone: rgba(244, 63, 94, 0.075);
  }
  .rebac-wrap {
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--card-bg);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .preset-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .preset-btn {
    border: 1px solid var(--line);
    background: var(--panel-bg);
    color: var(--ink);
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .preset-btn:hover {
    border-color: var(--accent);
  }
  .preset-btn.active {
    background: rgba(14, 165, 233, 0.15);
    border-color: #0ea5e9;
    color: #0ea5e9;
  }
  .preset-btn.danger.active {
    background: rgba(244, 63, 94, 0.16);
    border-color: #f43f5e;
    color: #f43f5e;
  }
  .query-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    background: var(--panel-bg);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 8px 10px;
  }
  @media (max-width: 620px) {
    .query-strip { grid-template-columns: 1fr; }
  }
  .q-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .q-label {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .chip {
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    font-size: 11px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    padding: 3px 7px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .chip.sel {
    border-color: #0ea5e9;
    background: rgba(14, 165, 233, 0.16);
    color: var(--head);
    font-weight: 700;
  }
  .stage-box {
    border: 1px solid var(--line);
    border-radius: 11px;
    background: var(--panel-bg);
    overflow: hidden;
    position: relative;
  }
  svg.graph-svg {
    display: block;
    width: 100%;
    height: 276px;
    user-select: none;
  }
  .g-node {
    cursor: pointer;
    transition: transform 0.18s ease;
  }
  .edge-base {
    stroke: var(--muted);
    stroke-opacity: 0.35;
    stroke-width: 1.7;
    fill: none;
  }
  .edge-active {
    stroke: #0ea5e9;
    stroke-width: 3;
    fill: none;
    stroke-dasharray: 8 5;
    animation: dashFlow 0.65s linear infinite;
  }
  .edge-cap {
    stroke: #10b981;
    stroke-width: 3;
    fill: none;
    stroke-dasharray: 7 4;
    animation: dashFlow 0.6s linear infinite;
  }
  .edge-blocked {
    stroke: #f43f5e;
    stroke-width: 3.2;
    fill: none;
  }
  @keyframes dashFlow {
    to { stroke-dashoffset: -26; }
  }
  .wall-line {
    stroke: #f43f5e;
    stroke-width: 2.2;
    stroke-dasharray: 6 4;
    transition: stroke-width 0.2s ease, filter 0.2s ease;
  }
  .wall-line.slam {
    stroke-width: 5;
    stroke-dasharray: none;
    filter: drop-shadow(0 0 10px #f43f5e);
  }
  .trace-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--panel-bg);
    padding: 8px 11px;
    min-height: 44px;
  }
  .hops-list {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
  }
  .hop-pill {
    padding: 2px 7px;
    border-radius: 5px;
    background: rgba(14, 165, 233, 0.12);
    border: 1px solid rgba(14, 165, 233, 0.35);
    color: var(--head);
  }
  .hop-pill.err {
    background: rgba(244, 63, 94, 0.14);
    border-color: rgba(244, 63, 94, 0.45);
    color: #f43f5e;
  }
  .hop-pill.warn {
    background: rgba(245, 158, 11, 0.15);
    border-color: rgba(245, 158, 11, 0.45);
    color: #d97706;
  }
  .verdict-badge {
    font-size: 11.5px;
    font-weight: 800;
    letter-spacing: 0.04em;
    padding: 4px 10px;
    border-radius: 999px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .verdict-allow {
    background: rgba(16, 185, 129, 0.16);
    color: #10b981;
    border: 1px solid rgba(16, 185, 129, 0.45);
  }
  .verdict-deny {
    background: rgba(245, 158, 11, 0.16);
    color: #f59e0b;
    border: 1px solid rgba(245, 158, 11, 0.45);
  }
  .verdict-wall {
    background: rgba(244, 63, 94, 0.18);
    color: #f43f5e;
    border: 1px solid rgba(244, 63, 94, 0.55);
  }
</style>

<div class="rebac-wrap">
  <div class="preset-bar" id="presets">
    <button type="button" class="preset-btn active" data-p="alice" data-a="view" data-r="doc:spec">1. Zanzibar 3-Hop Allow (Alice -> Doc:Spec)</button>
    <button type="button" class="preset-btn" data-p="bot" data-a="delete" data-r="doc:spec">2. Capability Caveat Deny (Agent-Bot -> delete)</button>
    <button type="button" class="preset-btn" data-p="bot" data-a="view" data-r="doc:spec">3. Scoped Capability Allow (Agent-Bot -> view)</button>
    <button type="button" class="preset-btn danger" data-p="bob" data-a="view" data-r="doc:spec">4. Tenant Firewall Breach! (Bob -> Doc:Spec)</button>
  </div>

  <div class="query-strip">
    <div class="q-group">
      <span class="q-label">Principal (Click node or chip)</span>
      <div class="chip-row" id="principal-chips">
        <button type="button" class="chip sel" data-val="alice">user:alice</button>
        <button type="button" class="chip" data-val="bot">agent:bot</button>
        <button type="button" class="chip" data-val="bob">user:bob</button>
      </div>
    </div>
    <div class="q-group">
      <span class="q-label">Action</span>
      <div class="chip-row" id="action-chips">
        <button type="button" class="chip sel" data-val="view">view</button>
        <button type="button" class="chip" data-val="edit">edit</button>
        <button type="button" class="chip" data-val="delete">delete</button>
      </div>
    </div>
    <div class="q-group">
      <span class="q-label">Target Resource</span>
      <div class="chip-row" id="resource-chips">
        <button type="button" class="chip sel" data-val="doc:spec">doc:spec</button>
        <button type="button" class="chip" data-val="folder:q4">folder:q4</button>
        <button type="button" class="chip" data-val="doc:globex">doc:globex</button>
      </div>
    </div>
  </div>

  <div class="stage-box">
    <svg class="graph-svg" viewBox="0 0 780 276" id="zanzibar-svg">
      <defs>
        <filter id="glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-red" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <!-- Tenant Zones -->
      <rect x="8" y="8" width="548" height="260" rx="10" fill="var(--acme-zone)" stroke="rgba(14,165,233,0.25)" stroke-width="1" />
      <text x="22" y="27" font-size="10.5" font-weight="800" fill="#0ea5e9" letter-spacing="0.06em">TENANT A — ORG:ACME (tenant_id = t_acme)</text>

      <rect x="580" y="8" width="192" height="260" rx="10" fill="var(--globex-zone)" stroke="rgba(244,63,94,0.25)" stroke-width="1" />
      <text x="594" y="27" font-size="10.5" font-weight="800" fill="#f43f5e" letter-spacing="0.06em">TENANT B — ORG:GLOBEX</text>

      <!-- Tenant Isolation Firewall -->
      <rect x="560" y="8" width="16" height="260" rx="4" fill="rgba(244,63,94,0.10)" id="wall-band" />
      <line x1="568" y1="12" x2="568" y2="264" class="wall-line" id="wall-line" />
      <text x="568" y="142" font-size="9" font-weight="800" fill="#f43f5e" text-anchor="middle" transform="rotate(-90 568 142)" letter-spacing="0.1em">POSTGRES RLS TENANT FIREWALL</text>

      <!-- Base Tuple Edges -->
      <path id="e-alice-eng" class="edge-base" d="M 128 84 L 222 84" />
      <text x="175" y="76" font-size="9.5" fill="var(--muted)" text-anchor="middle" font-family="monospace">#member</text>

      <path id="e-eng-folder" class="edge-base" d="M 340 84 L 418 84" />
      <text x="379" y="76" font-size="9.5" fill="var(--muted)" text-anchor="middle" font-family="monospace">#editor</text>

      <path id="e-folder-doc" class="edge-base" d="M 476 110 L 476 178" />
      <text x="512" y="147" font-size="9.5" fill="var(--muted)" text-anchor="middle" font-family="monospace">#parent_folder</text>

      <path id="e-bot-doc" class="edge-base" d="M 148 204 L 414 204" />
      <text x="280" y="195" font-size="9.5" fill="#10b981" text-anchor="middle" font-family="monospace">Macaroon caveat: op IN [view]</text>

      <path id="e-bob-globex" class="edge-base" d="M 676 110 L 676 178" />
      <text x="712" y="147" font-size="9.5" fill="var(--muted)" text-anchor="middle" font-family="monospace">#owner</text>

      <!-- Dynamic Active Overlay Layer -->
      <g id="active-edges"></g>
      <g id="fx-layer"></g>

      <!-- Nodes -->
      <g class="g-node" data-kind="p" data-id="alice">
        <rect x="24" y="58" width="104" height="50" rx="10" fill="var(--node-bg)" stroke="#0ea5e9" stroke-width="1.8" id="node-alice" />
        <text x="76" y="80" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">user:alice</text>
        <text x="76" y="96" font-size="9.5" fill="var(--muted)" text-anchor="middle">Principal • Acme</text>
      </g>

      <g class="g-node" data-kind="g" data-id="eng">
        <rect x="222" y="58" width="118" height="50" rx="10" fill="var(--node-bg)" stroke="var(--line)" stroke-width="1.6" id="node-eng" />
        <text x="281" y="80" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Org:Acme#eng</text>
        <text x="281" y="96" font-size="9.5" fill="var(--muted)" text-anchor="middle">Group Tuple Set</text>
      </g>

      <g class="g-node" data-kind="r" data-id="folder:q4">
        <rect x="418" y="58" width="116" height="50" rx="10" fill="var(--node-bg)" stroke="var(--line)" stroke-width="1.6" id="node-folder:q4" />
        <text x="476" y="80" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Folder:Q4</text>
        <text x="476" y="96" font-size="9.5" fill="var(--muted)" text-anchor="middle">Resource • Acme</text>
      </g>

      <g class="g-node" data-kind="p" data-id="bot">
        <rect x="24" y="178" width="124" height="52" rx="10" fill="var(--node-bg)" stroke="#10b981" stroke-width="1.8" id="node-bot" />
        <text x="86" y="200" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Agent-Bot</text>
        <text x="86" y="216" font-size="9.5" fill="#10b981" text-anchor="middle">Capability: view-only</text>
      </g>

      <g class="g-node" data-kind="r" data-id="doc:spec">
        <rect x="414" y="178" width="124" height="52" rx="10" fill="var(--node-bg)" stroke="#0ea5e9" stroke-width="1.8" id="node-doc:spec" />
        <text x="476" y="200" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Doc:Spec</text>
        <text x="476" y="216" font-size="9.5" fill="var(--muted)" text-anchor="middle">Resource • Acme</text>
      </g>

      <g class="g-node" data-kind="p" data-id="bob">
        <rect x="618" y="58" width="116" height="50" rx="10" fill="var(--node-bg)" stroke="#f43f5e" stroke-width="1.8" id="node-bob" />
        <text x="676" y="80" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">user:bob</text>
        <text x="676" y="96" font-size="9.5" fill="#f43f5e" text-anchor="middle">Principal • Globex</text>
      </g>

      <g class="g-node" data-kind="r" data-id="doc:globex">
        <rect x="618" y="178" width="116" height="52" rx="10" fill="var(--node-bg)" stroke="var(--line)" stroke-width="1.6" id="node-doc:globex" />
        <text x="676" y="200" font-size="11.5" font-weight="700" fill="var(--head)" text-anchor="middle">Doc:Globex</text>
        <text x="676" y="216" font-size="9.5" fill="var(--muted)" text-anchor="middle">Resource • Globex</text>
      </g>
    </svg>
  </div>

  <div class="trace-bar">
    <div class="hops-list" id="hops-list"></div>
    <span class="verdict-badge verdict-allow" id="verdict-badge">EVALUATING...</span>
  </div>
</div>

<script>
(function () {
  var state = { p: 'alice', a: 'view', r: 'doc:spec' };
  var animFrame = 0;
  var loopTimer = 0;

  var TENANT_OF = {
    'alice': 't_acme',
    'bot': 't_acme',
    'bob': 't_globex',
    'folder:q4': 't_acme',
    'doc:spec': 't_acme',
    'doc:globex': 't_globex'
  };

  var COORDS = {
    'alice': [76, 83],
    'eng': [281, 83],
    'folder:q4': [476, 83],
    'bot': [86, 204],
    'doc:spec': [476, 204],
    'bob': [676, 83],
    'doc:globex': [676, 204],
    'wall_top': [568, 120],
    'wall_mid': [568, 155]
  };

  var activeEdges = document.getElementById('active-edges');
  var fxLayer = document.getElementById('fx-layer');
  var wallLine = document.getElementById('wall-line');
  var hopsList = document.getElementById('hops-list');
  var verdictBadge = document.getElementById('verdict-badge');

  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) el.setAttribute(k, String(attrs[k]));
    return el;
  }

  function evaluateCheck(p, a, r) {
    var pTenant = TENANT_OF[p];
    var rTenant = TENANT_OF[r];

    if (pTenant !== rTenant) {
      var startPt = COORDS[p];
      var impactY = Math.round((startPt[1] + COORDS[r][1]) * 0.5);
      return {
        kind: 'wall',
        verdict: 'HARD BLOCK • TENANT FIREWALL',
        points: [startPt, [568, impactY]],
        hops: [
          { text: 'RLS check: ' + pTenant + ' != ' + rTenant, cls: 'err' },
          { text: '0 Zanzibar tuples scanned (halted at boundary)', cls: 'err' }
        ]
      };
    }

    if (p === 'bot') {
      if (r === 'doc:spec' && a === 'view') {
        return {
          kind: 'cap-allow',
          verdict: 'ALLOW • CAPABILITY CAVEAT OK (0.5ms)',
          points: [COORDS['bot'], COORDS['doc:spec']],
          hops: [
            { text: 'HMAC sig: valid', cls: '' },
            { text: 'caveat(op=view): PASS', cls: '' },
            { text: 'target(doc:spec): ALLOW', cls: '' }
          ]
        };
      }
      if (r === 'doc:spec' && a !== 'view') {
        return {
          kind: 'deny',
          verdict: 'DENY • CAVEAT ATTENUATION',
          points: [COORDS['bot'], [280, 204]],
          hops: [
            { text: 'Macaroon target: doc:spec', cls: '' },
            { text: 'caveat(op IN [view]) != ' + a, cls: 'warn' }
          ]
        };
      }
      return {
        kind: 'deny',
        verdict: 'DENY • UNREACHABLE RESOURCE',
        points: [COORDS['bot'], [235, 145]],
        hops: [
          { text: 'Capability scoped strictly to doc:spec', cls: 'warn' },
          { text: 'No tuple path to ' + r, cls: 'warn' }
        ]
      };
    }

    if (p === 'alice') {
      if (a === 'delete') {
        var ptsDel = r === 'folder:q4'
          ? [COORDS['alice'], COORDS['eng'], COORDS['folder:q4']]
          : [COORDS['alice'], COORDS['eng'], COORDS['folder:q4'], COORDS['doc:spec']];
        return {
          kind: 'deny',
          verdict: 'DENY • RELATION #owner MISSING',
          points: ptsDel,
          hops: [
            { text: 'user:alice -> #member -> acme#eng', cls: '' },
            { text: 'acme#eng -> #editor (not #owner)', cls: 'warn' }
          ]
        };
      }
      if (r === 'folder:q4') {
        return {
          kind: 'allow',
          verdict: 'ALLOW • 2-HOP BFS (0.9ms)',
          points: [COORDS['alice'], COORDS['eng'], COORDS['folder:q4']],
          hops: [
            { text: 'alice@acme#eng#member', cls: '' },
            { text: 'acme#eng@folder:q4#editor (>= ' + a + ')', cls: '' }
          ]
        };
      }
      return {
        kind: 'allow',
        verdict: 'ALLOW • 3-HOP BFS (1.4ms)',
        points: [COORDS['alice'], COORDS['eng'], COORDS['folder:q4'], COORDS['doc:spec']],
        hops: [
          { text: 'alice -> acme#eng#member', cls: '' },
          { text: 'acme#eng -> folder:q4#editor', cls: '' },
          { text: 'folder:q4 -> doc:spec#parent', cls: '' }
        ]
      };
    }

    // bob inside t_globex -> doc:globex
    return {
      kind: 'allow',
      verdict: 'ALLOW • DIRECT OWNER (0.4ms)',
      points: [COORDS['bob'], COORDS['doc:globex']],
      hops: [
        { text: 'RLS: t_globex == t_globex', cls: '' },
        { text: 'user:bob -> #owner -> doc:globex', cls: '' }
      ]
    };
  }

  function syncButtons() {
    document.querySelectorAll('#principal-chips .chip').forEach(function (b) {
      b.classList.toggle('sel', b.getAttribute('data-val') === state.p);
    });
    document.querySelectorAll('#action-chips .chip').forEach(function (b) {
      b.classList.toggle('sel', b.getAttribute('data-val') === state.a);
    });
    document.querySelectorAll('#resource-chips .chip').forEach(function (b) {
      b.classList.toggle('sel', b.getAttribute('data-val') === state.r);
    });
    document.querySelectorAll('#presets .preset-btn').forEach(function (b) {
      var match = b.getAttribute('data-p') === state.p &&
                  b.getAttribute('data-a') === state.a &&
                  b.getAttribute('data-r') === state.r;
      b.classList.toggle('active', match);
    });
  }

  function runSimulation() {
    if (animFrame) cancelAnimationFrame(animFrame);
    if (loopTimer) { clearTimeout(loopTimer); loopTimer = 0; }
    activeEdges.innerHTML = '';
    fxLayer.innerHTML = '';
    wallLine.classList.remove('slam');

    var res = evaluateCheck(state.p, state.a, state.r);

    hopsList.innerHTML = '';
    res.hops.forEach(function (h) {
      var s = document.createElement('span');
      s.className = 'hop-pill' + (h.cls ? ' ' + h.cls : '');
      s.textContent = h.text;
      hopsList.appendChild(s);
    });

    verdictBadge.textContent = res.verdict;
    verdictBadge.className = 'verdict-badge ' + (
      res.kind === 'wall' ? 'verdict-wall' :
      res.kind === 'deny' ? 'verdict-deny' : 'verdict-allow'
    );

    var pts = res.points;
    var dStr = 'M ' + pts.map(function (pt) { return pt[0] + ' ' + pt[1]; }).join(' L ');
    var edgeCls = res.kind === 'wall' ? 'edge-blocked' :
                  res.kind === 'cap-allow' ? 'edge-cap' :
                  res.kind === 'deny' ? 'edge-blocked' : 'edge-active';
    var pathEl = svgEl('path', { d: dStr, 'class': edgeCls });
    activeEdges.appendChild(pathEl);

    var orbColor = res.kind === 'wall' ? '#f43f5e' :
                   res.kind === 'deny' ? '#f59e0b' :
                   res.kind === 'cap-allow' ? '#10b981' : '#0ea5e9';
    var orb = svgEl('circle', {
      cx: pts[0][0],
      cy: pts[0][1],
      r: 6.5,
      fill: orbColor,
      filter: res.kind === 'wall' ? 'url(#glow-red)' : 'url(#glow-cyan)'
    });
    fxLayer.appendChild(orb);

    var segs = [];
    var totalLen = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var dx = pts[i + 1][0] - pts[i][0];
      var dy = pts[i + 1][1] - pts[i][1];
      var l = Math.hypot(dx, dy);
      segs.push({ a: pts[i], b: pts[i + 1], len: l, start: totalLen });
      totalLen += l;
    }

    var duration = res.kind === 'wall' ? 430 : Math.max(480, segs.length * 290);
    var t0 = performance.now();
    var slammed = false;

    function tick(now) {
      var u = Math.min(1, (now - t0) / duration);
      var eased = 1 - Math.pow(1 - u, 2.2);
      var dist = eased * totalLen;
      var cx = pts[pts.length - 1][0];
      var cy = pts[pts.length - 1][1];

      for (var j = 0; j < segs.length; j++) {
        var sg = segs[j];
        if (dist <= sg.start + sg.len || j === segs.length - 1) {
          var f = sg.len > 0 ? Math.min(1, (dist - sg.start) / sg.len) : 1;
          cx = sg.a[0] + (sg.b[0] - sg.a[0]) * f;
          cy = sg.a[1] + (sg.b[1] - sg.a[1]) * f;
          break;
        }
      }
      orb.setAttribute('cx', cx.toFixed(1));
      orb.setAttribute('cy', cy.toFixed(1));

      if (u >= 1 && res.kind === 'wall' && !slammed) {
        slammed = true;
        wallLine.classList.add('slam');
        spawnShockwave(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        return;
      }
      if (u < 1) {
        animFrame = requestAnimationFrame(tick);
      } else {
        loopTimer = setTimeout(function () {
          loopTimer = 0;
          if (res.kind !== 'wall') runPulseLoop(pts, segs, totalLen, orbColor);
        }, 350);
      }
    }
    animFrame = requestAnimationFrame(tick);
  }

  function spawnShockwave(x, y) {
    var ring1 = svgEl('circle', { cx: x, cy: y, r: 6, fill: 'none', stroke: '#f43f5e', 'stroke-width': 3 });
    var ring2 = svgEl('circle', { cx: x, cy: y, r: 4, fill: 'rgba(244,63,94,0.35)', stroke: '#fb7185', 'stroke-width': 1.5 });
    fxLayer.appendChild(ring1);
    fxLayer.appendChild(ring2);
    var start = performance.now();
    function expand(now) {
      var p = Math.min(1, (now - start) / 620);
      ring1.setAttribute('r', (6 + p * 38).toFixed(1));
      ring1.setAttribute('stroke-opacity', (1 - p).toFixed(2));
      ring2.setAttribute('r', (4 + p * 22).toFixed(1));
      ring2.setAttribute('fill-opacity', ((1 - p) * 0.45).toFixed(2));
      ring2.setAttribute('stroke-opacity', (1 - p).toFixed(2));
      if (p < 1) animFrame = requestAnimationFrame(expand);
    }
    animFrame = requestAnimationFrame(expand);
  }

  function runPulseLoop(pts, segs, totalLen, color) {
    var pulse = svgEl('circle', { cx: pts[0][0], cy: pts[0][1], r: 4.5, fill: color, opacity: '0.85' });
    fxLayer.appendChild(pulse);
    var start = performance.now();
    var dur = Math.max(900, segs.length * 420);
    function step(now) {
      var u = ((now - start) % dur) / dur;
      var dist = u * totalLen;
      for (var j = 0; j < segs.length; j++) {
        var sg = segs[j];
        if (dist <= sg.start + sg.len || j === segs.length - 1) {
          var f = sg.len > 0 ? Math.min(1, (dist - sg.start) / sg.len) : 1;
          pulse.setAttribute('cx', (sg.a[0] + (sg.b[0] - sg.a[0]) * f).toFixed(1));
          pulse.setAttribute('cy', (sg.a[1] + (sg.b[1] - sg.a[1]) * f).toFixed(1));
          break;
        }
      }
      animFrame = requestAnimationFrame(step);
    }
    animFrame = requestAnimationFrame(step);
  }

  document.getElementById('presets').addEventListener('click', function (e) {
    var btn = e.target.closest('.preset-btn');
    if (!btn) return;
    state.p = btn.getAttribute('data-p');
    state.a = btn.getAttribute('data-a');
    state.r = btn.getAttribute('data-r');
    syncButtons();
    runSimulation();
  });

  ['principal', 'action', 'resource'].forEach(function (kind) {
    var key = kind.charAt(0);
    document.getElementById(kind + '-chips').addEventListener('click', function (e) {
      var c = e.target.closest('.chip');
      if (!c) return;
      state[key] = c.getAttribute('data-val');
      syncButtons();
      runSimulation();
    });
  });

  document.getElementById('zanzibar-svg').addEventListener('click', function (e) {
    var g = e.target.closest('.g-node');
    if (!g) return;
    var kind = g.getAttribute('data-kind');
    var id = g.getAttribute('data-id');
    if (kind === 'p') state.p = id;
    if (kind === 'r') state.r = id;
    syncButtons();
    runSimulation();
  });

  syncButtons();
  runSimulation();
})();
</script>
```

---

## 3. Surface Syntax Illusion vs. Underlying Invariant Reality

Ad-hoc controller booleans turn every endpoint into a potential **Confused Deputy**—especially when an AI agent inherits a user's ambient session cookie without narrowing scope, or an ORM query omits `WHERE tenant_id = ?`.

<tabs>
<tab title="Surface Syntax Illusion (Scattered Identity Checks)">

Controller-level role checks scatter policy across dozens of handlers and leave database queries vulnerable whenever a single join forgets the tenant filter:

```typescript
// ANTI-PATTERN: Ambient authority + missing storage-layer tenant wall
app.delete('/api/docs/:id', async (req, res) => {
  const doc = await db.query('SELECT * FROM docs WHERE id = $1', [req.params.id]);
  if (!req.user.isAdmin && doc.ownerId !== req.user.id) {
    return res.status(403).end(); // Ignores folder inheritance & tenant_id!
  }
  await db.query('DELETE FROM docs WHERE id = $1', [req.params.id]);
});
```

</tab>
<tab title="Underlying Invariant Reality (Capability + Zanzibar + RLS)">

Centralize policy in a single source of truth: verify attenuated capability caveats first, check Zanzibar tuple reachability at a causal consistency watermark, and pin `app.tenant_id` inside PostgreSQL Row-Level Security:

```typescript
// INVARIANT: 1) Caveat attenuation -> 2) Tuple graph -> 3) Storage RLS wall
await db.transaction(async (tx) => {
  verifyMacaroonCaveats(req.token, { op: 'delete', resource: `doc:${id}` });
  await authz.check(`principal:${req.sub}`, 'owner', `doc:${id}`, { atLeastAsFresh: zookie });
  await tx.exec(`SET LOCAL app.tenant_id = $1`, [req.tenantId]); // Enforces RLS on every row
  await tx.exec(`DELETE FROM docs WHERE id = $1`, [id]);
});
```

</tab>
</tabs>

---

## 4. Defense-in-Depth Pipeline & Paradigm Trade-Offs

```html preview title="Defense-in-Depth Pipeline & Paradigm Trade-Offs"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Defense-in-Depth Pipeline &amp; Paradigm Trade-Offs</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Mental Model</p>
    <h1>Defense-in-Depth Pipeline &amp; Paradigm Trade-Offs</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-identity-capabilities-rbac-rebac-0-title 03-identity-capabilities-rbac-rebac-0-desc">
        <title id="03-identity-capabilities-rbac-rebac-0-title">Defense-in-Depth Pipeline &amp; Paradigm Trade-Offs</title>
        <desc id="03-identity-capabilities-rbac-rebac-0-desc">Steps diagram for 4. Defense-in-Depth Pipeline &amp; Paradigm Trade-Offs illustrating relationships across Incoming Request + Token, 1. Edge Capability Check (Macaroon HMAC caveats), 2. Zanzibar Graph Check (Tuple BFS + Zook</desc>
        <defs>
          <pattern id="03-identity-capabilities-rbac-rebac-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-identity-capabilities-rbac-rebac-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-identity-capabilities-rbac-rebac-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-identity-capabilities-rbac-rebac-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-identity-capabilities-rbac-rebac-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-identity-capabilities-rbac-rebac-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Incoming Request + Token">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming Request + Token</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Edge Capability Check (Mac…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge Capability Check (Mac…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Zanzibar Graph Check (Tupl…">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Zanzibar Graph Check (Tupl…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Postgres RLS Firewall (SET…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Postgres RLS Firewall (SET…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Canonical Domain Mutation">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Canonical Domain Mutation</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

| Dimension | RBAC (Static Roles) | ReBAC (Zanzibar Tuples) | Object Capabilities (Macaroons / UCAN) |
| :--- | :--- | :--- | :--- |
| **Canonical Unit** | `user -> role -> permission` | `(object#relation@subject)` tuple | Cryptographically signed token + caveats |
| **Nested Hierarchy** | Brittle; forces role explosion | Native `parent_folder` graph reachability | Scoped per resource URI prefix |
| **AI Agent Delegation** | Unsafe ambient user credentials | Ephemeral service-principal tuples | Offline monotonic attenuation (`op=view, ttl=5m`) |
| **Revocation & Freshness** | Session cache TTL drift | Causal **Zookie** token prevents stale reads | Short TTL or revocation bloom filter |

<cards cols="2">
<card title="Defeating the Confused Deputy" icon="shield" badge="Capabilities">

Never hand an autonomous agent your raw session cookie. Mint an ephemeral **Macaroon** whose HMAC-chained caveats monotonically narrow authority (`op = view`, `doc = spec`, `ttl = 300s`) so prompt injection cannot widen its blast radius.

</card>
<card title="Solving the New Enemy Anomaly" icon="clock" badge="Zookies">

If Alice revokes Bob from `Folder:Q4` and immediately posts sensitive acquisition terms in `Doc:Spec`, an out-of-lockstep replica must never grant Bob one final read. Store a causal **Zookie** watermark alongside every mutation to force fresh tuple evaluation.

</card>
<card title="Irreducible Tenant Walls via RLS" icon="bolt" badge="Zero-Trust DB">

Application `WHERE tenant_id = ?` filters are a leaky abstraction. Binding `SET LOCAL app.tenant_id` per transaction activates PostgreSQL Row-Level Security (`USING (tenant_id = current_setting('app.tenant_id'))`), turning the database into an orthogonal bulkhead.

</card>
<card title="Audited Break-Glass & Domain Gates" icon="check" badge="Cross-Domain" href="./04-TIME-ZONES-BILLING-PRORATION-AND-ENTITLEMENT-GATES.md">

Production support escape hatches should issue short-lived, dual-approved impersonation capabilities tied to [Finite State Machines](../ai-era-code-xray/02-STATE-SPACE-EXPLOSION-AND-IMPOSSIBLE-STATES.md) and runtime [Subscription Entitlement Gates](./04-TIME-ZONES-BILLING-PRORATION-AND-ENTITLEMENT-GATES.md).

</card>
</cards>
