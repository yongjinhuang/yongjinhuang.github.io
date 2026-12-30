# Kubernetes Cluster Architecture — Deep-Dive

A Kubernetes cluster is a distributed system with a clear separation between the **control plane** (brain) and the **data plane** (muscle). Understanding this architecture at depth — not just "what are the components" but how they interact, fail, and recover — is what separates surface-level knowledge from real expertise.

---

## Mental Model

Think of Kubernetes as a **database-backed control loop system**:

```html preview title="Mental Model"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mental Model</title>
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
      max-width: 1088px;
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
    svg { display: block; width: 100%; min-width: 1088px; }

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
    <h1>Mental Model</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1088 652" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-architecture-0-0-title 01-architecture-0-0-desc">
        <title id="01-architecture-0-0-title">Mental Model</title>
        <desc id="01-architecture-0-0-desc">Architecture diagram for Mental Model illustrating relationships across kubectl (HTTPS REST), kube-apiserver (AuthN -&gt; AuthZ -&gt; Admission), etcd (Raft Key-Value Store), kube-controller-manager (Reconciliation Loops) and </desc>
        <defs>
          <pattern id="01-architecture-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-architecture-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-architecture-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-architecture-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-architecture-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-architecture-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="384" y="472" width="532" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="396" y="476" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="462" y="485" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">DATA PLANE (WORKER NO…</text>
        <path class="dd-line-accent" d="M 178,140 V 172 Q 178,180 186,180 H 480 Q 488,180 488,188 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-architecture-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 497,364 V 392 Q 497,400 489,400 H 276 Q 268,400 268,408 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 422,144 V 188 Q 422,196 430,196 H 482 a 6,6 0 0,1 12,0 H 517 Q 525,196 525,204 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 656,144 V 204 Q 656,212 648,212 H 571 Q 563,212 563,220 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 894,144 V 220 Q 894,228 886,228 H 608 Q 600,228 600,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 544,364 V 408 Q 544,416 536,416 H 520 Q 512,416 512,424 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 591,364 V 424 Q 591,432 599,432 H 780 Q 788,432 788,440 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-architecture-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 178,140 V 172 Q 178,180 186,180 H 480 Q 488,180 488,188 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: kubectl (HTTPS REST), kube-controller-manager, kube-scheduler">
          <rect class="dd-mask" x="88" y="76" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="76" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="178" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">kubectl (HTTPS REST)</text>
          <rect class="dd-mask" x="320" y="76" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="320" y="76" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="328" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="342" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="422" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">kube-controller-manager</text>
          <text class="dd-txt-muted" x="422" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Reconciliation Loops)</text>
          <rect class="dd-mask" x="576" y="76" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="76" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="656" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">kube-scheduler</text>
          <text class="dd-txt-muted" x="656" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Filter &amp; Score Nodes)</text>
          <rect class="dd-mask" x="788" y="76" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="788" y="76" width="212" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="796" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="812" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="894" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">cloud-controller-manager</text>
          <text class="dd-txt-muted" x="894" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cloud LB / Node / Route APIs)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: kube-apiserver">
          <rect class="dd-mask" x="444" y="296" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="444" y="296" width="200" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="452" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="468" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="544" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">kube-apiserver</text>
          <text class="dd-txt-muted" x="544" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(AuthN -&gt; AuthZ -&gt; Admission)</text>
          <text class="dd-wm-accent" x="636" y="358" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: etcd, Worker Node 1, Worker Node 2">
          <rect class="dd-mask" x="188" y="500" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="188" y="500" width="160" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="196" y="506" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="210" y="515" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="268" y="537" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">etcd</text>
          <text class="dd-txt-muted" x="268" y="555" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Raft Key-Value Store)</text>
          <rect class="dd-mask" x="400" y="500" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="500" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="506" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="515" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="512" y="537" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Node 1</text>
          <text class="dd-txt-muted" x="512" y="555" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">kubelet + kube-proxy + containerd</text>
          <rect class="dd-mask" x="676" y="500" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="676" y="500" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="684" y="506" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="700" y="515" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="788" y="537" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Node 2</text>
          <text class="dd-txt-muted" x="788" y="555" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">kubelet + kube-proxy + containerd</text>
        </g>
        <line class="dd-rule" x1="40" y1="600" x2="1048" y2="600" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="616" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="628" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="155" y="628" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="275" y="628" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="395" y="628" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

**Key insight:** The kube-apiserver is the ONLY component that talks to etcd. Every other component (scheduler, controllers, kubelet) communicates exclusively through the API server. This is a deliberate design decision — it enforces a single point of authentication, authorization, and audit logging.

---

## 1. Control Plane Components

### 1.1 kube-apiserver

The API server is the **front door** to the entire cluster. It is a REST API server that exposes the Kubernetes API. Everything — kubectl, controllers, kubelet, external tools — talks to the API server via HTTPS.

**What it does:**

- Serves the Kubernetes REST API (CRUD on all resources)
- Authenticates and authorizes every request
- Runs admission controllers (mutating and validating)
- Persists state to etcd
- Serves as the hub for watch notifications (list-watch pattern)

**API structure:**

```
/api/v1/                          # Core API group (pods, services, configmaps)
/apis/apps/v1/                    # apps group (deployments, statefulsets)
/apis/batch/v1/                   # batch group (jobs, cronjobs)
/apis/networking.k8s.io/v1/       # networking (ingress, networkpolicy)
/apis/rbac.authorization.k8s.io/  # RBAC (roles, bindings)
```

**The list-watch pattern** is how the entire system stays synchronized:

```
1. Controller starts: GET /api/v1/pods?watch=true
2. API server sends current state + resourceVersion
3. API server streams changes as they happen:
   {"type":"ADDED","object":{"kind":"Pod",...}}
   {"type":"MODIFIED","object":{"kind":"Pod",...}}
   {"type":"DELETED","object":{"kind":"Pod",...}}
4. Controller acts on each event
5. If connection drops, controller reconnects from last resourceVersion
```

**HA deployment:** Run 3+ API server instances behind a load balancer. They are stateless — all state is in etcd.

```bash
# Inspect the API server configuration (kubeadm cluster)
kubectl -n kube-system get pod kube-apiserver-controlplane -o yaml

# Key flags to understand:
# --etcd-servers=https://127.0.0.1:2379
# --service-cluster-ip-range=10.96.0.0/12
# --enable-admission-plugins=NodeRestriction,MutatingAdmissionWebhook,...
# --authorization-mode=Node,RBAC
# --tls-cert-file, --tls-private-key-file
```

### 1.2 etcd

etcd is a **distributed, strongly consistent key-value store** that serves as the single source of truth for the entire cluster. If etcd is lost and unrecoverable, the cluster is gone.

**How data is stored:**

```
/registry/pods/default/nginx-abc123
/registry/deployments/default/web
/registry/services/specs/default/my-service
/registry/secrets/default/my-secret
/registry/configmaps/kube-system/coredns
```

Every Kubernetes resource is stored as a serialized Protocol Buffers object under `/registry/<resource-type>/<namespace>/<name>`.

**Raft consensus protocol:**

etcd uses Raft to maintain consistency across multiple nodes. Here is how it works:

```
  ┌──────────┐     ┌──────────┐     ┌──────────┐
  │  etcd-1   │     │  etcd-2   │     │  etcd-3   │
  │ (LEADER)  │────>│(FOLLOWER) │     │(FOLLOWER) │
  │           │────>│           │     │           │
  │           │────────────────────>│           │
  └──────────┘     └──────────┘     └──────────┘

  Write flow:
  1. Client sends write to leader
  2. Leader appends to its log
  3. Leader replicates log entry to followers
  4. Majority (2 of 3) acknowledge
  5. Leader commits and responds to client
  6. Followers commit on next heartbeat
```

**Why 3 or 5 nodes:**

- 3 nodes: tolerates 1 failure (quorum = 2)
- 5 nodes: tolerates 2 failures (quorum = 3)
- 7 nodes: tolerates 3 failures but higher write latency — rarely used
- Even numbers are NEVER recommended (split-brain risk with no benefit)

**Performance requirements:**

- Disk latency: < 10ms for 99th percentile (SSD strongly recommended)
- Network latency: < 10ms between etcd members
- Database size: default limit 2GB (can increase to 8GB, but reconsider your approach)

```bash
# etcd health check
etcdctl endpoint health --cluster \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key

# Backup etcd (CRITICAL for disaster recovery)
ETCDCTL_API=3 etcdctl snapshot save /backup/etcd-snapshot.db \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key

# Verify backup
ETCDCTL_API=3 etcdctl snapshot status /backup/etcd-snapshot.db --write-table

# Restore from backup (destructive — all members must be stopped)
ETCDCTL_API=3 etcdctl snapshot restore /backup/etcd-snapshot.db \
  --data-dir=/var/lib/etcd-restore

# Check etcd database size
etcdctl endpoint status --write-table
# +------------------+---------+-----------+---------+-----------+
# |     ENDPOINT     |   ID    |  VERSION  | DB SIZE | IS LEADER |
# +------------------+---------+-----------+---------+-----------+
# | https://...:2379 | 8e9e... |   3.5.9   |  45 MB  |    true   |
# +------------------+---------+-----------+---------+-----------+

# Defragment etcd (reclaim space after compaction)
etcdctl defrag --cluster
```

**etcd compaction and snapshots:**

- Kubernetes automatically compacts etcd (removes old revisions)
- Default: retains 5 minutes of history
- Snapshots are periodic disk writes of the entire database
- Both are essential to prevent etcd from running out of space

### 1.3 kube-scheduler

The scheduler watches for newly created pods that have no node assigned (spec.nodeName is empty) and selects a node for them to run on.

**Scheduling pipeline:**

```html preview title="3 kube-scheduler"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3 kube-scheduler</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Backend Cloud</p>
    <h1>3 kube-scheduler</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-architecture-1-1-title 01-architecture-1-1-desc">
        <title id="01-architecture-1-1-title">3 kube-scheduler</title>
        <desc id="01-architecture-1-1-desc">Steps diagram for 1.3 kube-scheduler illustrating relationships across Unscheduled Pod (spec.nodeName = empty), 1. Filtering (Predicates) Eliminate nodes failing resource requests, taints/tolerations, nodeSelector/affini</desc>
        <defs>
          <pattern id="01-architecture-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-architecture-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-architecture-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-architecture-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-architecture-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-architecture-1-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="192" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="416" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="640" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="864" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="864" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="864" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Unscheduled Pod (spec.node…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="304" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="304" y1="128" x2="304" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="304" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="304" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="292" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="304" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Unscheduled Pod (spec.node…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Filtering (Predicates)">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="528" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="528" y1="128" x2="528" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="528" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="528" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="516" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="528" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Filtering (Predicates)</text>
          <text class="dd-txt-muted" x="528" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Eliminate nodes failing resource</text>
          <text class="dd-txt-muted" x="528" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">requests, taints/tolerations, · no…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Scoring (Priorities)">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="752" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="752" y1="128" x2="752" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="752" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="752" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="740" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="752" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scoring (Priorities)</text>
          <text class="dd-txt-muted" x="752" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Score feasible nodes (0-100) on</text>
          <text class="dd-txt-muted" x="752" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">topology spread, · bin-packing vs…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Binding">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="976" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="976" y1="128" x2="976" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="976" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="976" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="964" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="976" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Binding</text>
          <text class="dd-txt-muted" x="976" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Select highest-scoring node, set</text>
          <text class="dd-txt-muted" x="976" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">pod.spec.nodeName via API server…</text>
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

**Scheduling Profiles (1.18+):** You can configure multiple profiles in a single scheduler, each with different plugins for different use cases (e.g., one profile for batch jobs that prefers bin-packing, another for services that prefers spreading).

**Custom schedulers:** You can run your own scheduler alongside the default one. Pods specify which scheduler to use via `spec.schedulerName`.

```yaml
# Pod requesting a custom scheduler
apiVersion: v1
kind: Pod
metadata:
  name: my-pod
spec:
  schedulerName: my-custom-scheduler
  containers:
    - name: app
      image: nginx
```

### 1.4 kube-controller-manager

The controller manager runs **dozens of independent control loops** (controllers), each watching specific resource types and reconciling state. It is a single binary that embeds all built-in controllers.

**The control loop pattern (the heart of Kubernetes):**

```
while true:
    desired = read desired state from API server
    actual  = observe actual state (from API server / kubelet reports)
    if desired != actual:
        take action to move actual → desired
    sleep(sync period)
```

**Key controllers and what they do:**

| Controller        | Watches          | Creates/Manages         |
| ----------------- | ---------------- | ----------------------- |
| Deployment        | Deployments      | ReplicaSets             |
| ReplicaSet        | ReplicaSets      | Pods                    |
| StatefulSet       | StatefulSets     | Pods + PVCs             |
| DaemonSet         | DaemonSets       | Pods (one per node)     |
| Job               | Jobs             | Pods                    |
| CronJob           | CronJobs         | Jobs                    |
| Node              | Nodes            | Node status, eviction   |
| EndpointSlice     | Services + Pods  | EndpointSlices          |
| ServiceAccount    | Namespaces       | Default ServiceAccounts |
| Namespace         | Namespaces       | Cleanup on deletion     |
| PV Binder         | PVCs             | PV-PVC bindings         |
| Garbage Collector | Owner references | Cascading deletions     |

**Leader election:** In HA setups, only one controller manager instance is active (the leader). Others are on standby. Leader election uses a Lease object in kube-system.

```bash
# Check which instance is the current leader
kubectl -n kube-system get lease kube-controller-manager -o yaml
# holderIdentity shows the current leader
```

### 1.5 cloud-controller-manager

Separates cloud-specific logic from core Kubernetes controllers. It runs controllers that interact with the cloud provider API:

- **Node controller**: Checks if a cloud VM still exists when a node becomes unresponsive
- **Route controller**: Sets up routes in the cloud network for pod CIDR
- **Service controller**: Creates/updates/deletes cloud load balancers for LoadBalancer services

This separation allows cloud providers to develop and release their controllers independently from Kubernetes core.

---

## 2. Node Components

### 2.1 kubelet

The kubelet is an **agent that runs on every node**. It is NOT a pod — it runs as a systemd service directly on the host. It ensures that containers described in PodSpecs are running and healthy.

**What the kubelet does:**

- Registers the node with the API server
- Watches the API server for pods assigned to its node
- Pulls container images via the container runtime
- Starts/stops containers via the CRI (Container Runtime Interface)
- Reports node and pod status back to the API server
- Executes liveness, readiness, and startup probes
- Manages volumes (mount/unmount)
- Runs static pods (from local manifest directory)
- Handles resource enforcement (cgroups), eviction (disk/memory pressure)

**CRI (Container Runtime Interface):**

```
kubelet ──── CRI gRPC ────> containerd ──── OCI ────> runc (creates container)
                              or
kubelet ──── CRI gRPC ────> CRI-O ──── OCI ────> runc (creates container)
```

Since Kubernetes 1.24, Docker is no longer supported as a runtime. containerd and CRI-O are the standard runtimes. They both use runc under the hood to actually create containers via Linux namespaces and cgroups.

**Static pods:** Defined by files on a node's filesystem (typically `/etc/kubernetes/manifests/`). The kubelet watches this directory and manages these pods directly, without the API server. The control plane components themselves (API server, controller manager, scheduler, etcd) run as static pods in kubeadm clusters.

```bash
# Check kubelet status
systemctl status kubelet

# View kubelet logs
journalctl -u kubelet -f

# kubelet configuration
cat /var/lib/kubelet/config.yaml
# Key settings:
#   clusterDNS: [10.96.0.10]
#   clusterDomain: cluster.local
#   evictionHard:
#     memory.available: 100Mi
#     nodefs.available: 10%
#   maxPods: 110
```

### 2.2 kube-proxy

kube-proxy maintains **network rules on each node** that implement Services. When you create a Service, kube-proxy ensures that traffic to the Service's ClusterIP is forwarded to the correct pod endpoints.

**Three modes:**

| Mode                   | Mechanism                  | Performance                                   | When to Use                     |
| ---------------------- | -------------------------- | --------------------------------------------- | ------------------------------- |
| **iptables** (default) | iptables NAT rules         | O(n) rules, random backend selection          | Default, works everywhere       |
| **IPVS**               | Linux IPVS (kernel module) | O(1) lookup, multiple algorithms (rr, lc, sh) | Large clusters (1000+ services) |
| **nftables** (1.31+)   | nftables rules             | Modern replacement for iptables               | New clusters on modern kernels  |

```bash
# Check kube-proxy mode
kubectl -n kube-system get cm kube-proxy -o yaml | grep mode

# View iptables rules created by kube-proxy (on a node)
iptables -t nat -L KUBE-SERVICES -n
```

**eBPF replacement:** Cilium can replace kube-proxy entirely using eBPF programs attached to the kernel. This eliminates iptables overhead and provides better performance at scale.

### 2.3 Container Runtime

The container runtime is responsible for pulling images, creating containers, and managing their lifecycle. It implements the CRI interface.

| Runtime             | Description                              | Used By                                   |
| ------------------- | ---------------------------------------- | ----------------------------------------- |
| **containerd**      | Industry standard, extracted from Docker | Most K8s distributions, EKS, GKE, AKS     |
| **CRI-O**           | Purpose-built for Kubernetes             | OpenShift, some bare-metal deployments    |
| **gVisor (runsc)**  | Sandboxed runtime (application kernel)   | GKE Sandbox, security-sensitive workloads |
| **Kata Containers** | Lightweight VM-based isolation           | High-security, multi-tenant environments  |

---

## 3. API Request Lifecycle

When you run `kubectl apply -f deployment.yaml`, here is exactly what happens:

```
┌──────────────────────────────────────────────────────────────┐
│                    API REQUEST LIFECYCLE                      │
│                                                              │
│  kubectl apply -f deployment.yaml                            │
│       │                                                      │
│       v                                                      │
│  1. kubectl reads YAML, determines:                          │
│     - API group: apps/v1                                     │
│     - Resource: deployments                                  │
│     - Verb: PATCH (apply uses server-side apply)             │
│       │                                                      │
│       v                                                      │
│  2. HTTPS request to API server:                             │
│     PATCH /apis/apps/v1/namespaces/default/deployments/web   │
│       │                                                      │
│       v                                                      │
│  3. AUTHENTICATION: Who are you?                             │
│     - X.509 client certificate?                              │
│     - Bearer token?                                          │
│     - OIDC token?                                            │
│     → Result: authenticated identity                         │
│       │                                                      │
│       v                                                      │
│  4. AUTHORIZATION: Are you allowed?                          │
│     - RBAC: does any RoleBinding grant this verb on          │
│       this resource to this identity?                        │
│     → Result: allowed or denied                              │
│       │                                                      │
│       v                                                      │
│  5. MUTATING ADMISSION CONTROLLERS:                          │
│     - Add default values (e.g., default service account)     │
│     - Inject sidecars (Istio, Vault)                         │
│     - Set resource defaults (LimitRanger)                    │
│     → Result: potentially modified object                    │
│       │                                                      │
│       v                                                      │
│  6. SCHEMA VALIDATION:                                       │
│     - Is the resource valid per the OpenAPI schema?          │
│       │                                                      │
│       v                                                      │
│  7. VALIDATING ADMISSION CONTROLLERS:                        │
│     - ResourceQuota: do you have budget?                     │
│     - PodSecurity: does the pod spec meet policy?            │
│     - Custom webhooks: OPA/Gatekeeper, Kyverno              │
│     → Result: approved or rejected                           │
│       │                                                      │
│       v                                                      │
│  8. PERSIST TO etcd:                                         │
│     - Object serialized as protobuf                          │
│     - Written to /registry/deployments/default/web           │
│       │                                                      │
│       v                                                      │
│  9. RESPONSE sent back to kubectl                            │
│       │                                                      │
│       v                                                      │
│  10. WATCH NOTIFICATIONS fire:                               │
│      - Deployment controller: "new Deployment, create RS"    │
│      - Other watchers notified                               │
└──────────────────────────────────────────────────────────────┘
```

---

## 4. How a Deployment Rollout Actually Works

This is one of the most asked interview questions. Let us trace every step:

```
kubectl apply -f deployment.yaml (replicas: 3, image: app:v2)
│
├─ API server persists Deployment object to etcd
│
├─ Deployment controller (watching Deployments) notices the change:
│  │
│  ├─ Current ReplicaSet (app:v1) has 3 pods running
│  │
│  ├─ Desired image changed to app:v2
│  │
│  ├─ Creates NEW ReplicaSet (app:v2) with replicas=0
│  │
│  ├─ Rolling update begins (default: maxSurge=25%, maxUnavailable=25%)
│  │  For 3 replicas: maxSurge=1, maxUnavailable=1
│  │
│  ├─ Scale up new RS to 1 (now: 3 old + 1 new = 4 total, 1 surge)
│  │
│  └─ Scale down old RS to 2 (now: 2 old + 1 new = 3 total)
│     │
│     ├─ Repeat: scale up new to 2, scale down old to 1
│     │
│     ├─ Repeat: scale up new to 3, scale down old to 0
│     │
│     └─ Rollout complete
│
├─ ReplicaSet controller (watching ReplicaSets) notices new RS:
│  │
│  └─ Creates Pod objects (spec.nodeName is empty)
│
├─ Scheduler (watching unscheduled Pods) notices new pods:
│  │
│  ├─ Runs filtering: which nodes can run this pod?
│  │
│  ├─ Runs scoring: which node is the best fit?
│  │
│  └─ Creates Binding: assigns pod to a node (sets spec.nodeName)
│
├─ kubelet (watching for pods on its node) notices new pod:
│  │
│  ├─ Pulls container image (if not cached)
│  │
│  ├─ Creates sandbox (pause container, sets up networking)
│  │
│  ├─ Starts init containers (sequentially)
│  │
│  ├─ Starts app containers (in parallel)
│  │
│  ├─ Runs startup probe (if defined)
│  │
│  ├─ Begins liveness and readiness probes
│  │
│  └─ Reports pod status back to API server
│
├─ EndpointSlice controller notices pod is Ready:
│  │
│  └─ Adds pod IP to EndpointSlice for the Service
│
└─ kube-proxy / CNI updates routing rules:
   │
   └─ Traffic now reaches the new pod
```

**Key ownership chain:**

```
Deployment
  └── owns → ReplicaSet (old)   [scaled to 0]
  └── owns → ReplicaSet (new)   [scaled to 3]
                └── owns → Pod 1
                └── owns → Pod 2
                └── owns → Pod 3
```

Deleting the Deployment cascades down: ReplicaSets are garbage collected, which cascades to Pods. This is managed by the garbage collector controller via ownerReferences.

---

## 5. Node Lifecycle

```
Node starts kubelet
      │
      v
kubelet registers with API server
      │
      v
Node controller sets conditions:
  - Ready: True
  - MemoryPressure: False
  - DiskPressure: False
  - PIDPressure: False
  - NetworkUnavailable: False
      │
      v
Scheduler considers node for pod placement
      │
      v
If heartbeat stops (node-monitor-grace-period: 40s default):
  - Node status: Ready → Unknown
      │
      v
If Unknown persists (pod-eviction-timeout: 5m default):
  - Node controller taints node: node.kubernetes.io/unreachable
  - Pods are evicted (rescheduled to other nodes)
```

---

## 6. Taints and Tolerations

Taints are applied to nodes, tolerations are applied to pods. They work together to **repel** pods from nodes unless the pod explicitly tolerates the taint.

```bash
# Taint a node
kubectl taint nodes node1 key=value:NoSchedule

# Remove a taint
kubectl taint nodes node1 key=value:NoSchedule-
```

**Taint effects:**

| Effect             | Behavior                                                 |
| ------------------ | -------------------------------------------------------- |
| `NoSchedule`       | New pods without toleration will not be scheduled here   |
| `PreferNoSchedule` | Scheduler tries to avoid but may place if no alternative |
| `NoExecute`        | Existing pods without toleration are evicted             |

**Built-in taints (set automatically by Kubernetes):**

```
node.kubernetes.io/not-ready           # Node is not ready
node.kubernetes.io/unreachable         # Node is unreachable
node.kubernetes.io/memory-pressure     # Node has memory pressure
node.kubernetes.io/disk-pressure       # Node has disk pressure
node.kubernetes.io/pid-pressure        # Node has PID pressure
node.kubernetes.io/unschedulable       # Node is cordoned
node.kubernetes.io/network-unavailable # Node network not configured
```

Control plane nodes are tainted with `node-role.kubernetes.io/control-plane:NoSchedule` to prevent workload pods from running on them.

---

## 7. Admission Controllers

Admission controllers intercept requests to the API server **after** authentication and authorization but **before** persistence to etcd.

**Order:** Mutating → Schema Validation → Validating

| Controller                 | Type       | What It Does                                    |
| -------------------------- | ---------- | ----------------------------------------------- |
| NamespaceLifecycle         | Validating | Rejects requests to non-existent namespaces     |
| LimitRanger                | Mutating   | Sets default resource requests/limits           |
| ServiceAccount             | Mutating   | Adds default SA and token mount                 |
| ResourceQuota              | Validating | Enforces namespace resource quotas              |
| PodSecurity                | Validating | Enforces pod security standards                 |
| MutatingAdmissionWebhook   | Mutating   | Calls external webhooks that can modify objects |
| ValidatingAdmissionWebhook | Validating | Calls external webhooks that can reject objects |
| NodeRestriction            | Validating | Limits what kubelets can modify                 |

**Dynamic admission webhooks** are how external tools (Istio sidecar injection, Vault agent injection, OPA Gatekeeper) hook into the API request lifecycle.

---

## 8. Common Gotchas

### 8.1 etcd is the Single Point of Failure

If etcd is lost and you have no backup, the cluster state is irrecoverable. Back up etcd regularly and test your restore procedure. Many teams learn this the hard way.

### 8.2 API Server Overload from Too Many Watches

Each watch is a long-lived HTTP connection. Thousands of controllers, operators, and custom tools watching resources can overload the API server. Use informers with shared caches, not raw watches.

### 8.3 Scheduler Cannot See Runtime Metrics

The scheduler makes decisions based on **requested** resources, not **actual** usage. A node can be "full" according to the scheduler (all CPU requested) but actually idle, or vice versa. This is why right-sizing resource requests matters enormously.

### 8.4 etcd Performance Degrades on Slow Disks

etcd is extremely sensitive to disk latency. Running etcd on network-attached spinning disks will cause leader elections, write timeouts, and cluster instability. Always use local SSDs.

### 8.5 Controller Manager Leader Election Gap

During leader election (when the leader crashes), there is a brief period (default lease duration: 15s) where no controller is processing changes. Understand this gap exists; do not assume instant reconciliation.

### 8.6 Static Pod Confusion

Static pods cannot be managed by Deployments or ReplicaSets. They appear in `kubectl get pods` but deleting them via kubectl does nothing — the kubelet recreates them immediately from the manifest file.

### 8.7 kubelet Certificate Rotation

kubelet client and serving certificates expire (typically 1 year). If certificate rotation is not configured, nodes will lose API server communication on expiry. Ensure `rotateCertificates: true` is set.

### 8.8 Default Namespace Trap

Resources without a namespace specification go to `default`. In production, always specify namespaces explicitly. Many incidents start with resources accidentally deployed to the wrong namespace.

### 8.9 API Deprecation Surprise

Kubernetes aggressively deprecates APIs. A manifest that works on 1.25 may fail on 1.26 because an API version was removed. Always check the deprecation guide before upgrading.

### 8.10 etcd Quorum Loss

If more than half of etcd members go down simultaneously (e.g., 2 of 3), the cluster becomes read-only. No writes (no new pods, no updates) until quorum is restored. This is why multi-AZ etcd distribution matters.

---

## 9. Interview Questions

### Q1: "Walk me through what happens when you run `kubectl apply -f deployment.yaml`"

**Deep answer:** kubectl reads the YAML file, determines the API group (apps/v1), resource (deployments), and verb (PATCH for server-side apply). It sends an HTTPS request to the API server. The API server processes it through a pipeline: (1) Authentication — verifies the client identity via X.509 cert, bearer token, or OIDC. (2) Authorization — checks RBAC rules to see if this identity can create/update deployments in this namespace. (3) Mutating admission — webhooks and built-in controllers may modify the object (e.g., add default service account, inject sidecars). (4) Schema validation — ensures the object conforms to the OpenAPI schema. (5) Validating admission — webhooks and built-in controllers check constraints (resource quotas, pod security standards). (6) Object is serialized and persisted to etcd. (7) Response returned to kubectl. (8) The Deployment controller, watching via the list-watch pattern, notices the new/updated Deployment and begins the reconciliation loop: creating a new ReplicaSet if the template changed, or scaling existing ones. The ReplicaSet controller then creates Pods. The scheduler assigns each Pod to a node. The kubelet on each node pulls the image and starts the containers. The EndpointSlice controller adds ready pods to the service endpoints. The whole flow is asynchronous — each component acts independently.

### Q2: "How does the Kubernetes scheduler decide which node to place a pod on?"

**Deep answer:** The scheduler runs a two-phase pipeline. Phase 1 is Filtering: it eliminates nodes that cannot run the pod. This includes checking resource availability (do requests fit?), node selectors, node affinity, taints/tolerations, pod affinity/anti-affinity, volume topology, and max pods per node. Phase 2 is Scoring: feasible nodes are scored 0-100 on multiple priorities — LeastRequestedPriority (spread load), BalancedResourceAllocation (balance CPU/memory usage ratio), ImageLocalityPriority (prefer nodes that already have the image cached), PodTopologySpreadPriority (honor topology spread constraints), and more. Each priority has a configurable weight. The scores are summed and the highest-scoring node wins. In case of a tie, a random selection is made. Since 1.18, the scheduler framework allows plugins at multiple extension points (PreFilter, Filter, PostFilter, PreScore, Score, Reserve, Permit, PreBind, Bind, PostBind), making it fully extensible.

### Q3: "Explain etcd's role and how you would handle etcd failure in production."

**Deep answer:** etcd is the only persistent state store in Kubernetes. It stores all cluster state — every pod, service, secret, configmap, RBAC rule. It uses the Raft consensus protocol for consistency across members. In production, you run 3 or 5 etcd members spread across availability zones. For disaster recovery: (1) Automated periodic snapshots using `etcdctl snapshot save`, stored off-cluster (S3, GCS). (2) Monitor etcd health metrics: leader changes, proposal failures, fsync latency, database size. (3) If a single member fails: replace it using `etcdctl member add` without cluster downtime. (4) If quorum is lost: restore from the latest snapshot using `etcdctl snapshot restore` — this creates a new single-member cluster, then add members back. (5) Never run etcd on network-attached storage — use local SSDs. (6) Set up compaction and defragmentation to manage database size. The key insight is that etcd backup is the single most critical operational task in Kubernetes.

### Q4: "What is the difference between the control plane and data plane? How do they communicate?"

**Deep answer:** The control plane is the brain — it makes all decisions about what should be running and where. It consists of the API server, etcd, scheduler, and controller manager. The data plane is the muscle — it does the actual work of running containers. It consists of kubelets and kube-proxy on each worker node. Communication is through the API server — always. The kubelet on each node watches the API server for pods assigned to its node and reports status back. kube-proxy watches for Service changes and updates routing rules. There is no direct communication between control plane components and nodes except through the API server, which serves as the authentication and authorization boundary. The API server can also initiate connections to kubelets (for `kubectl exec`, `kubectl logs`, metrics), but even these are proxied through the API server.

### Q5: "How would you design a highly available Kubernetes control plane?"

**Deep answer:** (1) Run 3 API server instances behind a load balancer (they are stateless). (2) Run 3 or 5 etcd members on dedicated machines with local SSDs, spread across availability zones. (3) Run 3 controller-manager and scheduler instances — only one is active (leader election), others are standby. (4) Use stacked etcd topology (etcd on same machines as control plane) for simplicity, or external etcd topology for isolation. (5) Load balancer should health-check the API servers on the `/readyz` endpoint. (6) Ensure certificates have adequate validity and rotation is configured. (7) Monitor all control plane components: API server request latency, etcd leader elections, scheduler queue depth, controller manager work queue length. (8) Back up etcd to external storage every 30 minutes minimum. (9) Keep the control plane in a separate failure domain from worker nodes. (10) Test failure scenarios: kill one API server, kill one etcd member, simulate network partition.

### Q6: "What are admission controllers and why do they matter?"

**Deep answer:** Admission controllers are plugins that intercept API requests after authentication and authorization but before persistence. They come in two flavors: mutating (can modify the request object) and validating (can only accept or reject). They execute in order: mutating first, then validating. This is critical because it means validating controllers see the final, mutated object. Built-in examples: LimitRanger sets default resource limits, ServiceAccount adds the default service account, ResourceQuota enforces namespace budgets, PodSecurity enforces security standards. Dynamic admission webhooks allow external tools to hook in — this is how Istio injects sidecar proxies, how Vault injects secrets, and how OPA Gatekeeper enforces custom policies. In production, admission controllers are your last line of defense before something gets written to etcd. They are also the mechanism for policy-as-code: you can reject any deployment that does not have resource limits, or any pod that runs as root.

---

## 10. Quick Reference

| Component                | Runs On                      | Stateless? | HA Method                          | Failure Impact                        |
| ------------------------ | ---------------------------- | ---------- | ---------------------------------- | ------------------------------------- |
| kube-apiserver           | Control plane                | Yes        | Load balancer + multiple instances | No API access                         |
| etcd                     | Control plane (or dedicated) | No         | Raft consensus (3 or 5 members)    | No state persistence                  |
| kube-scheduler           | Control plane                | Yes        | Leader election                    | No new pod scheduling                 |
| kube-controller-manager  | Control plane                | Yes        | Leader election                    | No reconciliation                     |
| cloud-controller-manager | Control plane                | Yes        | Leader election                    | No cloud resource management          |
| kubelet                  | Every node                   | Yes        | One per node                       | Node's pods are not managed           |
| kube-proxy               | Every node                   | Yes        | One per node                       | Service routing breaks on that node   |
| Container runtime        | Every node                   | Yes        | One per node                       | Cannot create containers on that node |
