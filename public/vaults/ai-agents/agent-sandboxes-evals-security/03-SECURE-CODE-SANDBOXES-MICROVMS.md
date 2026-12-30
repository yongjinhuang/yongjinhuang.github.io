# Sandboxing Untrusted Agent Code, Shell & SQL: MicroVMs, Egress Proxies & AST Firewalls

The moment you equip an autonomous agent with a `bash` tool, a Python code interpreter, or a SQL query runner, **you are operating a Remote Code Execution (RCE) as-a-Service platform**. Even when every human employee in your organization is benign, an agent reading untrusted inputs—a GitHub pull request, a PyPI stack trace, a customer CSV upload, or a web page—can be hijacked via indirect prompt injection into generating arbitrary malicious code, shell commands, or database queries.

System-prompt warnings (*"Never run destructive commands or read environment variables"*) offer **zero security boundary**. Real isolation must be enforced below the model in hardware virtualization, network packet routing, filesystem copy-on-write layers, and deterministic SQL Abstract Syntax Tree (AST) compilers.

---

## 1. Why Standard Docker Containers Fail Under Adversarial Code

A widespread misconception in early AI engineering is treating `docker run --rm python:3.12 python script.py` as a secure sandbox for LLM-generated code. **Standard Docker (`runc`) was engineered to package trusted microservices, not to contain hostile multi-tenant code execution.**

Linux containers rely on namespaces (`pid`, `net`, `mnt`, `uts`, `ipc`) for *visibility scoping* and `cgroups` for *resource accounting*, while **every container process shares the exact same host Linux kernel**.

```html preview title="Why Standard Docker Containers Fail Under Adversarial C"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Standard Docker Containers Fail Under Adversarial C</title>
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
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Why Standard Docker Containers Fail Under Adversarial C</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 804" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-secure-code-sandboxes-microvms-0-0-title 03-secure-code-sandboxes-microvms-0-0-desc">
        <title id="03-secure-code-sandboxes-microvms-0-0-title">Why Standard Docker Containers Fail Under Adversarial C</title>
        <desc id="03-secure-code-sandboxes-microvms-0-0-desc">Architecture diagram for 1. Why Standard Docker Containers Fail Under Adversarial C illustrating relationships across Agent Code / Prompt-Injected Shell, Host Linux Kernel (Single Kernel CVE = Full Node Escape), Agent Co</desc>
        <defs>
          <pattern id="03-secure-code-sandboxes-microvms-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-secure-code-sandboxes-microvms-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-secure-code-sandboxes-microvms-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-secure-code-sandboxes-microvms-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-secure-code-sandboxes-microvms-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-secure-code-sandboxes-microvms-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 514,144 V 172 Q 514,180 506,180 H 478 Q 470,180 470,188 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 736,140 V 193 Q 736,196 739,196 H 739 Q 742,196 742,199 V 280" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-secure-code-sandboxes-microvms-0-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 746,364 V 392 Q 746,400 738,400 H 628 Q 620,400 620,408 V 484" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 256,140 V 204 Q 256,212 248,212 H 222 Q 214,212 214,220 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 218,356 V 408 Q 218,416 226,416 H 366 Q 374,416 374,424 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 378,552 V 580 Q 378,588 386,588 H 472 Q 480,588 480,596 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 736,140 V 193 Q 736,196 739,196 H 739 Q 742,196 742,199 V 280"/>
        <rect class="dd-mask" x="478" y="224" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="528" y="233" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">300+ DIRECT SYS…</text>
        <rect class="dd-mask" x="750" y="232" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="800" y="241" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SYSCALLS INTERC…</text>
        <rect class="dd-mask" x="635" y="381" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="683" y="390" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">~55 RESTRICTED…</text>
        <rect class="dd-mask" x="222" y="244" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="268" y="253" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUEST SYSCALLS</text>
        <rect class="dd-mask" x="246" y="397" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="296" y="406" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INTEL VT-X / AM…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Agent Code / Prompt-Injected Shell, Agent Code, Agent Code inside Guest">
          <rect class="dd-mask" x="420" y="76" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="420" y="76" width="188" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="428" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="442" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="514" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Code /</text>
          <text class="dd-txt-ink" x="514" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prompt-Injected Shell</text>
          <rect class="dd-mask" x="660" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="660" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="668" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="682" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="736" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Code</text>
          <rect class="dd-mask" x="144" y="76" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="144" y="76" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="152" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="166" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="256" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Code inside Guest OS</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Host Linux Kernel, gVisor Sentry (Memory-Safe Go), Dedicated Minimal Gu">
          <rect class="dd-mask" x="368" y="280" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="280" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Linux Kernel</text>
          <text class="dd-txt-muted" x="470" y="337" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Single Kernel CVE = Full Node</text>
          <text class="dd-txt-muted" x="470" y="350" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Escape)</text>
          <rect class="dd-mask" x="624" y="280" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="624" y="280" width="228" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="632" y="286" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="648" y="295" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="738" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">gVisor Sentry (Memory-Safe</text>
          <text class="dd-txt-ink" x="738" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Go)</text>
          <text class="dd-txt-muted" x="738" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Implements Linux ABI in User Space</text>
          <text class="dd-wm-accent" x="844" y="358" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="112" y="288" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="112" y="288" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="120" y="294" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="134" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="214" y="326" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dedicated Minimal Guest</text>
          <text class="dd-txt-ink" x="214" y="341" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kernel</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Host Linux Kernel, KVM Hypervisor + Jailer">
          <rect class="dd-mask" x="540" y="484" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="484" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Linux Kernel</text>
          <rect class="dd-mask" x="260" y="484" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="260" y="484" width="228" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="268" y="490" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="286" y="499" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="374" y="521" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">KVM Hypervisor + Jailer</text>
          <text class="dd-txt-muted" x="374" y="539" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(~35 Seccomp-Whitelisted Syscalls)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Host Linux Kernel">
          <rect class="dd-mask" x="400" y="656" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="656" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="662" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="671" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="699" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Linux Kernel</text>
        </g>
        <line class="dd-rule" x1="40" y1="752" x2="920" y2="752" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="768" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="780" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="780" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="780" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="780" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Five Concrete Attack Vectors Against Naive Container Sandboxes

1. **Shared-Kernel Privilege Escalation**: Linux kernel vulnerabilities in subsystems like `io_uring`, `nf_tables`, `ebpf`, or `overlayfs` (`Dirty Pipe` CVE-2022-0847, `Leaky Vessels` CVE-2024-21626) allow unprivileged container code to overwrite host binaries or escape directly to root on the Kubernetes worker node—compromising every tenant's sessions on that machine.
2. **Cloud Instance Metadata Service (IMDS) Credential Theft**: Unless link-local egress is firewalled, a one-line Python snippet calls `urllib.request.urlopen("http://169.254.169.254/latest/meta-data/iam/security-credentials/")` (or AWS IMDSv2 PUT token endpoint if hop limit >= 2), harvesting the host EC2 / GKE node's IAM credentials.
3. **Lateral Internal Network Scanning (SSRF)**: A default Docker bridge network can reach internal VPC services—Redis clusters without auth, internal Kubernetes ClusterIP endpoints (`10.96.0.1`), Prometheus dashboards, or internal admin APIs.
4. **Environment & `/proc` Secret Scraping**: Passing `GITHUB_TOKEN` or `OPENAI_API_KEY` into the sandbox container's `env` allows `cat /proc/1/environ` or malicious `pytest` plugins inside a cloned repository to exfiltrate long-lived credentials instantly.
5. **Resource Exhaustion (Fork Bombs & Disk / Tmpfs OOM)**: Without strict `pids.max`, `memory.swap.max`, and quota-bounded filesystems, `:(){ :|:& };:` exhausts the host PID table, while `dd if=/dev/zero of=/tmp/fill bs=1M` fills the node's root disk and evicts production pods.

---

## 2. Sandbox Isolation Technology Matrix

Select your isolation runtime according to workload compatibility requirements (e.g., arbitrary Linux ELF binaries, headless browsers, C/C++ compilers) versus startup latency and memory density.

| Isolation Dimension | Standard Docker (`runc`) | gVisor (`runsc`) | Kata Containers (`Cloud Hypervisor`) | Firecracker MicroVM | WebAssembly / WASI (`wasmtime`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Security Boundary** | Linux namespaces + cgroups (Weak) | User-space Go kernel (`Sentry`) | Hardware VM (OCI-integrated) | **Hardware KVM + `jailer` seccomp** | Memory-safe linear memory + capability ABI |
| **Cold Boot Latency** | 80–250 ms | 120–300 ms | 250–600 ms | **~110 ms** | **< 2 ms** |
| **Warm Snapshot Restore** | N/A (CRIU fragile) | ~60 ms | ~80 ms | **8–20 ms (UFFD lazy memory)** | **< 0.5 ms (pre-compiled module)** |
| **Base RAM Overhead** | ~5 MB | ~25 MB | ~130 MB | **~15–30 MB** | **~1–3 MB** |
| **POSIX / Binary Compatibility** | ~100% | ~92% (some `ioctl`/perf gaps, slower heavy FS I/O) | ~99.9% (Full guest Linux) | **~99.9% (Full guest Linux)** | Limited (must compile to `wasm32-wasip2`; no raw `fork`) |
| **Multi-Tenant Hostile Code Safe?** | **No** | High (defense-in-depth with seccomp) | **Yes (Hardware Virtualization)** | **Yes (Cloud Provider Gold Standard)** | **Yes (for supported single-process runtimes)** |
| **Optimal Agent Workload** | Never for untrusted agent code | Drop-in K8s `RuntimeClass` for light Python/Node tools | K8s pods needing standard CSI/CNI + VM isolation | Coding agents, `bash`, Playwright, arbitrary compilers | High-frequency pure data transforms & untrusted plugins |

---

## 3. Firecracker MicroVM Architecture & CoW Snapshot Pooling

Cloud-scale coding and general-purpose agent platforms (AWS Lambda, E2B, Fly Machines, Anthropic Managed Agents) converge on **Firecracker MicroVMs** written in Rust over Linux KVM because they combine **hardware-enforced CPU/memory virtualization** with **container-like millisecond density**.

### 3.1 Anatomy of a Hardened MicroVM Slot

1. **The `jailer` Wrapper**: Firecracker never runs as root. The `jailer` binary creates an empty `chroot` directory, bind-mounts only the read-only base rootfs and CoW overlay block file, enters a fresh PID/net namespace, applies `cgroups v2` limits, drops privileges to a unique ephemeral UID/GID per session, and installs a strict **seccomp-bpf filter allowing ~35 host syscalls** before `execve`-ing Firecracker.
2. **Host-Guest Control Channel via `AF_VSOCK`**: Instead of running `sshd` over a virtual TCP network (which introduces network stack attack surface and SSH key management), a tiny static Rust guest init daemon listens on Virtio socket `vsock CID 3, port 9000`. The host worker sends structured execution requests (`{ cmd, cwd, timeout_ms, stdin }`) over `vsock` and streams delimited `stdout`/`stderr` chunks + exit code back.
3. **Sub-20ms Ephemeral Copy-on-Write (CoW) Restoration**:
   - **Pre-baked Golden Snapshot**: A CI job boots a MicroVM with Python 3.12, Node 22, Rust, Git, `ripgrep`, and common data libraries already imported in warm page cache, pauses the VM, and dumps `vmstate.bin` + `mem.bin` + `rootfs.ext4`.
   - **Memory Sharing via `userfaultfd` (`UFFD`)**: When an agent session starts, Firecracker maps `vmstate.bin` and registers a `UFFD` handler backed by the shared read-only `mem.bin` page cache. Pages fault in lazily on demand (~12 ms to ready state), and modified guest RAM pages allocate private anonymous memory.
   - **Block Storage CoW via `dm-thin` / ZFS / OverlayFS**: The guest root filesystem mounts over a thin device-mapper snapshot capped at `2 GiB` (`--size 2G`). When the session ends (or resets between eval trials), destroying the thin snapshot reclaims dirty blocks in **< 5 ms** with zero cross-session residue.

### 3.2 Mandatory `cgroups v2` & Guest Limits Configuration

Every sandbox execution must enforce four orthogonal resource caps so runaway agent loops fail cleanly with an actionable `tool_result` (`"Command killed: Memory limit 1024 MiB exceeded"`) rather than stalling the worker:

```ini
# /sys/fs/cgroup/agent-sandboxes/session-8f31a/
memory.max = 1073741824          # 1 GiB hard ceiling (triggers guest/cgroup OOM killer cleanly)
memory.swap.max = 0              # Disable swap completely so OOM cannot thrash host NVMe
cpu.max = 200000 100000          # Cap at 2.0 vCPU equivalents (200ms per 100ms period)
pids.max = 256                   # Neutralize fork bombs instantly
io.max = "259:0 rbps=104857600 wbps=52428800"  # 100 MB/s read, 50 MB/s write IOPS throttle
```

---

## 4. Network Egress Proxy & Zero-Secret Vault Substitution

A coding or research agent frequently needs controlled network access—cloning a private GitHub repo, installing approved packages from an internal PyPI mirror, or calling a partner REST API—**without ever possessing raw credentials or arbitrary internet egress**.

### The Zero-Secret Chaperone Proxy Pattern

Instead of injecting real credentials into the MicroVM environment, inject **opaque cryptographic placeholders** (`GITHUB_TOKEN=vault_ref_01J9X8...`) and route 100% of guest traffic through a host-side **L7 Egress Proxy** (the exact security model behind Anthropic Managed Agents Vaults).

```html preview title="The Zero-Secret Chaperone Proxy Pattern"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Zero-Secret Chaperone Proxy Pattern</title>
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
      max-width: 1032px;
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
    svg { display: block; width: 100%; min-width: 1032px; }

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
    <p class="eyebrow">Sequence · Ai Agents</p>
    <h1>The Zero-Secret Chaperone Proxy Pattern</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1032 612" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-secure-code-sandboxes-microvms-1-1-title 03-secure-code-sandboxes-microvms-1-1-desc">
        <title id="03-secure-code-sandboxes-microvms-1-1-title">The Zero-Secret Chaperone Proxy Pattern</title>
        <desc id="03-secure-code-sandboxes-microvms-1-1-desc">Sequence diagram for The Zero-Secret Chaperone Proxy Pattern illustrating relationships across Untrusted Code in MicroVM, Host L7 Egress Proxy (TLS + DNS Firewall), Host Secret Vault (Outside VM), api.github.com (Allowli</desc>
        <defs>
          <pattern id="03-secure-code-sandboxes-microvms-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-secure-code-sandboxes-microvms-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-secure-code-sandboxes-microvms-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-secure-code-sandboxes-microvms-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-secure-code-sandboxes-microvms-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-secure-code-sandboxes-microvms-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="116" y1="108" x2="116" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="318" y1="108" x2="318" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="520" y1="108" x2="520" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="706" y1="108" x2="706" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="896" y1="108" x2="896" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Untrusted Code in MicroVM to Host L7 Egress Proxy">
          <line class="dd-line-link" x1="116" y1="152" x2="318" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow-link)"/>
          <rect class="dd-mask" x="155" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="217" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONNECT EXFIL.ATTAC…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Host L7 Egress Proxy to Untrusted Code in MicroVM">
          <line class="dd-line-muted" x1="318" y1="200" x2="116" y2="200" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow)"/>
          <rect class="dd-mask" x="155" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="217" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">403 FORBIDDEN (CONN…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Untrusted Code in MicroVM to Host L7 Egress Proxy">
          <line class="dd-line-link" x1="116" y1="248" x2="318" y2="248" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow-link)"/>
          <rect class="dd-mask" x="155" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="217" y="238" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS GET HTTPS://A…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Host L7 Egress Proxy to Host Secret Vault">
          <line class="dd-line-muted" x1="318" y1="296" x2="520" y2="296" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow)"/>
          <rect class="dd-mask" x="361" y="277" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="419" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESOLVE(&quot;VAULT_REF…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Host Secret Vault to Host L7 Egress Proxy">
          <line class="dd-line-muted" x1="520" y1="344" x2="318" y2="344" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow)"/>
          <rect class="dd-mask" x="357" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="419" y="334" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REAL SHORT-LIVED GI…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Host L7 Egress Proxy to api.github.com">
          <line class="dd-line-muted" x1="318" y1="392" x2="706" y2="392" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow)"/>
          <rect class="dd-mask" x="361" y="373" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="419" y="382" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET /REPOS/ORG/APP…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: api.github.com to Host L7 Egress Proxy">
          <line class="dd-line-muted" x1="706" y1="440" x2="318" y2="440" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow)"/>
          <rect class="dd-mask" x="369" y="421" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="419" y="430" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK (PR JSON)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Host L7 Egress Proxy to Untrusted Code in MicroVM">
          <line class="dd-line-accent" x1="318" y1="488" x2="116" y2="488" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="167" y="469" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="217" y="478" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK (PR JSON)</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="152" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="116" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Untrusted Code in</text>
        <text class="dd-txt-ink" x="116" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MicroVM</text>
        <rect class="dd-mask" x="232" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="232" y="32" width="172" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="240" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="256" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="318" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host L7 Egress Proxy</text>
        <text class="dd-txt-muted" x="318" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TLS + DNS Firewall</text>
        <rect class="dd-mask" x="444" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="444" y="32" width="152" height="76" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1"/>
        <rect class="dd-tag-focal" x="452" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="466" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
        <text class="dd-txt-ink" x="520" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Secret Vault</text>
        <text class="dd-txt-muted" x="520" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Outside VM</text>
        <rect class="dd-mask" x="636" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="636" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <rect class="dd-tag-soft" x="644" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="658" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="706" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">api.github.com</text>
        <text class="dd-txt-muted" x="706" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Allowlisted</text>
        <rect class="dd-mask" x="816" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="816" y="32" width="160" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="824" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="838" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="896" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">exfil.attacker.org</text>
        <text class="dd-txt-muted" x="896" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Blocked</text>
        <line class="dd-rule" x1="40" y1="560" x2="992" y2="560" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="576" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="592" x2="68" y2="592" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="592" x2="212" y2="592" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="592" x2="352" y2="592" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-secure-code-sandboxes-microvms-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Four Non-Negotiable Egress Proxy Rules

1. **Default-Deny Egress (`--net=none` Baseline)**: Sandboxes start with network completely disabled unless the workflow explicitly grants an `allowed_hosts` list (`["pypi.corp.internal", "api.github.com"]`).
2. **Proxy-Side DNS Resolution & Private CIDR Blocklist**: Never trust IP addresses supplied by the guest (which enables DNS rebinding where `evil.com` resolves to `93.184.216.34` during pre-check and `169.254.169.254` 1 second later). The proxy resolves DNS itself and drops connections to any resolved IPv4/IPv6 in:
   - `127.0.0.0/8`, `::1/128` (Loopback)
   - `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7` (Private VPC / RFC 1918 / ULA)
   - `169.254.0.0/16`, `fe80::/10`, `fd00:ec2::254/128` (Link-local & Cloud IMDSv1/v2)
   - `100.64.0.0/10` (Carrier-grade NAT / Tailscale / Kubernetes pod overlay)
3. **Domain-Scoped Secret Binding**: Each vault placeholder binds strictly to an exact `(scheme, hostname, port)` tuple. If prompt-injected code reads `GITHUB_TOKEN` and tries sending it in the body of a request to *another* allowlisted host (e.g., `pypi.org`), the proxy refuses substitution—or better, actively rejects outbound payloads containing any `vault_ref_*` token aimed at a non-matching host!
4. **Response Scrubbing against Echo Endpoints**: Never allow wildcard allowlists (`*`) with secret substitution; an attacker could send a request to `https://httpbin.org/headers`, causing the remote server to echo the substituted `Authorization` header back into the sandbox's `stdout`.

---

## 5. WebAssembly / WASI (`wasmtime`) for Sub-Millisecond Sandboxes

When an agent only needs to run self-contained calculation scripts, custom JSON/CSV transformations, or DSL plugins—without needing Linux multiprocessing, raw sockets, or native GPU libraries—**WebAssembly (`wasmtime`)** delivers **100x lower memory overhead** and **deterministic instruction metering**:

- **Zero Ambient Capabilities**: Under WASI (`wasm32-wasip2`), a WebAssembly module literally lacks instructions to open a file or network socket unless the host explicitly passes a capability descriptor (`WasiCtxBuilder::new().preopened_dir(ro_workspace, "/data", DirPerms::READ, FilePerms::READ)`).
- **Deterministic Fuel Metering**: Unlike OS wall-clock timeouts that jitter under CPU load, `wasmtime::Store::set_fuel(50_000_000)` counts exact WebAssembly instructions executed, terminating infinite loops deterministically at zero CPU spillover.

---

## 6. Sandboxing Agent-Generated SQL: AST Parsing & Read-Only Guardrails

Text-to-SQL and analytics agents directly query enterprise warehouses and operational databases. **Regex-based SQL filtering (`if not query.upper().startswith("SELECT")`) is trivially bypassed in one turn**:

```sql
-- Bypass 1: Writable CTE starts with "SELECT" ( via "WITH" ) and deletes rows in PostgreSQL!
WITH deleted_rows AS (
    DELETE FROM subscriptions WHERE status = 'active' RETURNING *
)
SELECT count(*) FROM deleted_rows;

-- Bypass 2: Pure SELECT invoking administrative / filesystem / DoS functions!
SELECT pg_read_file('postgresql.conf'), pg_sleep(3600);

-- Bypass 3: Unbounded Cartesian cross-join starving replica CPU & temp disk!
SELECT * FROM events e1 CROSS JOIN events e2 CROSS JOIN events e3;
```

### Defense-in-Depth SQL Architecture (3 Independent Layers)

1. **Layer 1 — Deterministic SQL AST Firewall (`sqlglot`)**: Parse the query into a full Abstract Syntax Tree for the target dialect (`postgres`, `snowflake`, `bigquery`). Enforce single-statement execution, `SELECT`-only AST node whitelist, function blocklist, explicit table/column catalog allowlist, and mandatory `LIMIT` clamping.
2. **Layer 2 — Read-Only Replica & Scoped Session Timeouts**: Execute exclusively against an asynchronous **Read Replica** (so analytical scans never contend for locks on the OLTP primary) inside a pinned read-only transaction with aggressive timeouts.
3. **Layer 3 — Database-Enforced Row-Level Security (RLS)**: Even if an agent constructs a syntactically valid `SELECT * FROM invoices`, PostgreSQL RLS policies bound to `current_setting('app.tenant_id', true)` guarantee at the storage engine level that Tenant A can never read a single byte belonging to Tenant B.

### Production SQL AST Gatekeeper & Executor (Python + `sqlglot` + `asyncpg`)

```python
import asyncpg
import sqlglot
from sqlglot import exp

ALLOWED_TABLES_AND_COLUMNS: dict[str, set[str]] = {
    "orders": {"id", "tenant_id", "customer_id", "total_cents", "status", "created_at"},
    "order_items": {"id", "tenant_id", "order_id", "sku", "quantity", "unit_price_cents"},
    "products": {"sku", "tenant_id", "category", "title", "active"},
}

FORBIDDEN_AST_NODES = (
    exp.Insert,
    exp.Update,
    exp.Delete,
    exp.Drop,
    exp.Alter,
    exp.Create,
    exp.Command,
    exp.Grant,
    exp.Revoke,
    exp.TruncateTable,
    exp.Into,          # Blocks SELECT ... INTO new_table
    exp.Lock,          # Blocks SELECT ... FOR UPDATE / FOR SHARE
    exp.Set,
    exp.Copy,
)

FORBIDDEN_FUNCTIONS = frozenset({
    "pg_sleep",
    "pg_sleep_for",
    "pg_sleep_until",
    "pg_read_file",
    "pg_read_binary_file",
    "pg_ls_dir",
    "pg_stat_file",
    "pg_terminate_backend",
    "pg_cancel_backend",
    "pg_reload_conf",
    "dblink",
    "dblink_exec",
    "lo_import",
    "lo_export",
    "query_to_xml",
})

MAX_ROW_LIMIT = 500


class SQLSandboxViolationError(ValueError):
    """Raised when an agent-generated SQL query violates deterministic AST policy."""


def validate_and_rewrite_agent_sql(raw_sql: str) -> str:
    """
    Deterministically parses, validates, and clamps an untrusted SQL query for PostgreSQL.
    Returns canonicalized SQL guaranteed to be a single bounded SELECT over allowlisted tables.
    """
    try:
        statements = sqlglot.parse(raw_sql, read="postgres", error_level=sqlglot.ErrorLevel.RAISE)
    except sqlglot.errors.ParseError as exc:
        raise SQLSandboxViolationError(f"SQL syntax error: {exc}") from exc

    if len(statements) != 1 or statements[0] is None:
        raise SQLSandboxViolationError("Stacked multi-statement SQL queries are prohibited.")

    tree = statements[0]

    # 1. Root statement must be SELECT or UNION of SELECTs
    if not isinstance(tree, (exp.Select, exp.Union)):
        raise SQLSandboxViolationError(f"Root statement must be SELECT, got {tree.key.upper()}.")

    # 2. Walk every node in the AST (catches writable CTEs, subqueries, locking clauses)
    for node in tree.walk():
        if isinstance(node, FORBIDDEN_AST_NODES):
            raise SQLSandboxViolationError(f"Forbidden SQL operation detected in AST: {node.key.upper()}")

        if isinstance(node, exp.Anonymous) or isinstance(node, exp.Func):
            fn_name = node.sql_name().lower()
            if fn_name in FORBIDDEN_FUNCTIONS or fn_name.startswith("pg_"):
                raise SQLSandboxViolationError(f"Function '{fn_name}' is blocked by sandbox policy.")

    # 3. Collect CTE alias names so we distinguish CTE references from physical base tables
    cte_aliases = {cte.alias_or_name.lower() for cte in tree.find_all(exp.CTE)}

    for table in tree.find_all(exp.Table):
        schema_name = (table.db or "public").lower()
        table_name = table.name.lower()

        if table_name in cte_aliases and not table.db:
            continue

        if schema_name not in ("", "public"):
            raise SQLSandboxViolationError(f"Cross-schema access to '{schema_name}' is prohibited.")

        if table_name not in ALLOWED_TABLES_AND_COLUMNS:
            allowed = ", ".join(sorted(ALLOWED_TABLES_AND_COLUMNS))
            raise SQLSandboxViolationError(
                f"Table '{table_name}' is not accessible. Allowed tables: {allowed}"
            )

    # 4. Block wildcard SELECT * on tables that were not explicitly column-checked if desired,
    #    and verify explicit column names against sensitive column denylists
    all_allowed_cols = set().union(*ALLOWED_TABLES_AND_COLUMNS.values()) | cte_aliases
    for col in tree.find_all(exp.Column):
        col_name = col.name.lower()
        if col_name != "*" and col_name not in all_allowed_cols:
            # Allow query-defined aliases in ORDER BY / HAVING, otherwise flag sensitive columns
            if col_name in {"password_hash", "ssn", "api_secret", "stripe_token"}:
                raise SQLSandboxViolationError(f"Access to restricted column '{col_name}' is denied.")

    # 5. Enforce hard LIMIT ceiling so agents cannot dump millions of rows into context
    existing_limit = tree.args.get("limit")
    if existing_limit is None:
        tree = tree.limit(MAX_ROW_LIMIT)
    else:
        try:
            limit_val = int(existing_limit.expression.name)
            if limit_val > MAX_ROW_LIMIT:
                tree = tree.limit(MAX_ROW_LIMIT)
        except (AttributeError, ValueError):
            tree = tree.limit(MAX_ROW_LIMIT)

    return tree.sql(dialect="postgres")


async def execute_sandboxed_sql(
    replica_pool: asyncpg.Pool,
    tenant_id: str,
    agent_sql: str,
) -> list[dict]:
    safe_sql = validate_and_rewrite_agent_sql(agent_sql)

    async with replica_pool.acquire() as conn:
        async with conn.transaction(readonly=True):
            # Hard per-transaction guardrails enforced by PostgreSQL engine itself
            await conn.execute("SET LOCAL statement_timeout = '3000ms'")
            await conn.execute("SET LOCAL lock_timeout = '500ms'")
            await conn.execute("SET LOCAL temp_file_limit = '64MB'")
            await conn.execute(
                "SELECT set_config('app.tenant_id', $1, true)",
                tenant_id,
            )
            rows = await conn.fetch(safe_sql)
            return [dict(r) for r in rows]
```

### Corresponding PostgreSQL DDL for Tenant Isolation

Always back the application check above with a non-superuser Postgres role (`agent_readonly`) and `FORCE ROW LEVEL SECURITY`:

```sql
CREATE ROLE agent_readonly NOINHERIT LOGIN PASSWORD '...';
REVOKE ALL ON SCHEMA public FROM agent_readonly;
GRANT USAGE ON SCHEMA public TO agent_readonly;
GRANT SELECT (id, tenant_id, customer_id, total_cents, status, created_at) ON public.orders TO agent_readonly;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON public.orders
    FOR SELECT
    TO agent_readonly
    USING (tenant_id = current_setting('app.tenant_id', true));
```

---

## 7. Sandbox Operational Failure Modes & Checklist

| Failure Mode | Symptom in Production | Remediation |
| :--- | :--- | :--- |
| **Snapshot Entropy Clone Bug** | Every restored MicroVM wakes up with identical `/dev/urandom` kernel entropy pool, generating colliding UUIDs, TLS nonces, or temp filenames across sessions! | Reseed guest `/dev/urandom` via Virtio-RNG (`virtio-rng`) or write 64 bytes of fresh `os.urandom` over `vsock` immediately upon snapshot wake before running user commands. |
| **Stale Clock After Snapshot Wake** | Restored VM's system clock reflects Tuesday (when snapshot was built), causing TLS certificate validation and OAuth JWT `iat`/`exp` checks inside guest tools to fail. | Trigger `clock_settime(CLOCK_REALTIME)` over `vsock` or configure KVM `kvm-clock` / PTP synchronization on wake. |
| **ANSI Escape & Binary `stdout` Bombs** | Command prints 50 MB of progress bars (`\r\x1b[2K...`) or raw binary bytes to `stdout`, corrupting JSON serialization and burning 100k tokens. | Strip non-printable control characters, collapse `\r` carriage-return progress animations to final lines, cap head+tail `stdout` at 16 KB, and spill full logs to a workspace file. |
| **Background Daemon Leak Inside Turn** | Agent runs `npm run dev &` without closing inherited `stdout`/`stderr` file descriptors, causing the tool execution call to hang until the 120s timeout. | Manage background processes explicitly via dedicated process-group IDs (`setsid`) and close or redirect standard streams to `/tmp/service.log` when detaching. |

With MCP authorization, durable execution, and hardware/AST sandboxing in place, we arrive at the final engineering discipline: **proving your agent stays reliable across model/prompt changes and defending against adversarial Indirect Prompt Injection and Confused Deputy exfiltration**. Continue to **[04-AGENT-EVAL-HARNESSES-AND-AI-SECURITY.md](04-AGENT-EVAL-HARNESSES-AND-AI-SECURITY.md)**.
