# Chapter 10: Smart Contract Security

## Introduction

Smart contract security is unlike any other domain of software security. Traditional software bugs cause inconvenience; smart contract bugs cause irreversible financial loss. There is no "patch Friday" — once a contract is deployed, its code is permanent. Attackers monitor the mempool 24/7 with automated bots that can drain vulnerable contracts within minutes of deployment. The total value lost to smart contract exploits exceeds $6 billion.

This chapter covers the most common vulnerabilities, real-world attack case studies, security tools, and the auditing methodology used by professional security firms.

```html preview title="Introduction"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Introduction</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1260px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 1260px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Introduction</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1260 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="10-smart-contract-security-0-0-title 10-smart-contract-security-0-0-desc">
        <title id="10-smart-contract-security-0-0-title">Introduction</title>
        <desc id="10-smart-contract-security-0-0-desc">Architecture diagram for Introduction illustrating relationships across COMMON VULNERABILITIES Reentrancy, Access control, Integer overflow, Front-running, DoS, Logic errors, ECONOMIC &amp; PROTOCOL ATTACK VECTORS Flash loan</desc>
        <defs>
          <pattern id="10-smart-contract-security-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="10-smart-contract-security-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="10-smart-contract-security-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="10-smart-contract-security-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="10-smart-contract-security-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#10-smart-contract-security-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1116" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SMART CONTRACT SECURI…</text>
          <rect class="dd-mask" x="88" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="84" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="99" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="204" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">COMMON VULNERABILITIES</text>
          <text class="dd-txt-muted" x="204" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reentrancy, Access control, Integer</text>
          <text class="dd-txt-muted" x="204" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">overflow, Front-running, DoS, Logic…</text>
          <text class="dd-wm-accent" x="312" y="162" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="76" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="488" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ECONOMIC &amp; PROTOCOL ATTACK</text>
          <text class="dd-txt-ink" x="488" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VECTORS</text>
          <text class="dd-txt-muted" x="488" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Flash loan attacks, Price oracle</text>
          <text class="dd-txt-muted" x="488" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">manipulation, Sandwich attacks (MEV)…</text>
          <rect class="dd-mask" x="656" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="84" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="772" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SECURITY TOOLS</text>
          <text class="dd-txt-muted" x="772" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Slither (static), Mythril (symbolic),</text>
          <text class="dd-txt-muted" x="772" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Echidna &amp; Foundry (fuzz/invariant)…</text>
          <rect class="dd-mask" x="940" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="940" y="84" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="948" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="962" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="1056" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AUDIT METHODOLOGY</text>
          <text class="dd-txt-muted" x="1056" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Manual line-by-line review, Automated</text>
          <text class="dd-txt-muted" x="1056" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">analysis, Formal verification, Econo…</text>
        <line class="dd-rule" x1="40" y1="208" x2="1220" y2="208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="236" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="270" y="236" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 1. Reentrancy

### 1.1 The Classic Attack

Reentrancy is the most infamous smart contract vulnerability. It occurs when a contract makes an external call before updating its own state, allowing the callee to re-enter the calling function.

```html preview title="1 The Classic Attack"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 The Classic Attack</title>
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
    <p class="eyebrow">Sequence · Frontier Tech</p>
    <h1>1 The Classic Attack</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="10-smart-contract-security-1-1-title 10-smart-contract-security-1-1-desc">
        <title id="10-smart-contract-security-1-1-title">1 The Classic Attack</title>
        <desc id="10-smart-contract-security-1-1-desc">Sequence diagram for 1.1 The Classic Attack illustrating relationships across Attacker Contract, Victim Contract.</desc>
        <defs>
          <pattern id="10-smart-contract-security-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="10-smart-contract-security-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="10-smart-contract-security-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="10-smart-contract-security-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="10-smart-contract-security-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#10-smart-contract-security-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="356" y1="92" x2="356" y2="328" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="558" y1="92" x2="558" y2="328" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Attacker Contract to Victim Contract">
          <line class="dd-line-link" x1="356" y1="136" x2="558" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#10-smart-contract-security-1-1-arrow-link)"/>
          <rect class="dd-mask" x="415" y="117" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="457" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. WITHDRAW()</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Victim Contract to Attacker Contract">
          <line class="dd-line-muted" x1="558" y1="184" x2="356" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#10-smart-contract-security-1-1-arrow)"/>
          <rect class="dd-mask" x="395" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="457" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. SEND 1 ETH (TRIG…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Attacker Contract to Victim Contract">
          <line class="dd-line-link" x1="356" y1="232" x2="558" y2="232" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#10-smart-contract-security-1-1-arrow-link)"/>
          <rect class="dd-mask" x="395" y="213" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="457" y="222" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. RE-ENTER WITHDRA…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Victim Contract to Attacker Contract">
          <line class="dd-line-accent" x1="558" y1="280" x2="356" y2="280" stroke="#bf4520" stroke-width="1.4" marker-end="url(#10-smart-contract-security-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="395" y="261" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="457" y="270" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. SEND ANOTHER 1 E…</text>
        </g>
        <rect class="dd-mask" x="280" y="32" width="152" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="280" y="32" width="152" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="288" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="304" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="356" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Attacker Contract</text>
        <rect class="dd-mask" x="488" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="488" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="496" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="510" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="558" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Victim Contract</text>
        <line class="dd-rule" x1="40" y1="352" x2="920" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="368" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="384" x2="68" y2="384" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#10-smart-contract-security-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="387" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="384" x2="212" y2="384" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#10-smart-contract-security-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="387" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="384" x2="352" y2="384" stroke="#bf4520" stroke-width="1.4" marker-end="url(#10-smart-contract-security-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="387" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### 1.2 The DAO Hack (2016)

The most famous reentrancy attack drained 3.6 million ETH (~$60M at the time) from "The DAO." This led to the Ethereum hard fork that created Ethereum Classic.

### 1.3 Prevention

```solidity
// VULNERABLE
contract Vulnerable {
    mapping(address => uint256) public balances;

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        (bool success,) = msg.sender.call{value: amount}(""); // INTERACTION
        require(success);
        balances[msg.sender] = 0; // EFFECT (too late!)
    }
}

// FIX 1: Checks-Effects-Interactions pattern
contract FixedCEI {
    mapping(address => uint256) public balances;

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "No balance");     // CHECK
        balances[msg.sender] = 0;               // EFFECT (before call!)
        (bool success,) = msg.sender.call{value: amount}(""); // INTERACTION
        require(success);
    }
}

// FIX 2: Reentrancy guard (mutex)
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract FixedGuard is ReentrancyGuard {
    mapping(address => uint256) public balances;

    function withdraw() external nonReentrant {
        uint256 amount = balances[msg.sender];
        balances[msg.sender] = 0;
        (bool success,) = msg.sender.call{value: amount}("");
        require(success);
    }
}
```

### 1.4 Cross-Function and Cross-Contract Reentrancy

```solidity
// Cross-function reentrancy: attacker re-enters a DIFFERENT function
contract CrossFunction {
    mapping(address => uint256) public balances;

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        (bool success,) = msg.sender.call{value: amount}("");
        require(success);
        balances[msg.sender] = 0;
    }

    function transfer(address to, uint256 amount) external {
        // Attacker re-enters HERE during withdraw's external call
        // balances[msg.sender] is not yet 0!
        require(balances[msg.sender] >= amount);
        balances[msg.sender] -= amount;
        balances[to] += amount;
    }
}
```

---

## 2. Access Control Vulnerabilities

```solidity
// VULNERABLE: Missing access control
contract Vulnerable {
    address public owner;

    // Anyone can call this and become owner!
    function setOwner(address newOwner) external {
        owner = newOwner;
    }

    // Missing onlyOwner modifier
    function withdrawAll() external {
        (bool s,) = msg.sender.call{value: address(this).balance}("");
        require(s);
    }
}

// REAL CASE: Parity Wallet hack (2017)
// The wallet library's initialize function was public
// An attacker called it, became owner, and drained 150,000 ETH ($30M)
// Later, another attacker "accidentally" killed the library contract,
// freezing 513,000 ETH ($150M) permanently

// FIX: Always use access control
import "@openzeppelin/contracts/access/Ownable.sol";

contract Fixed is Ownable {
    constructor() Ownable(msg.sender) {}

    function withdrawAll() external onlyOwner {
        (bool s,) = owner().call{value: address(this).balance}("");
        require(s);
    }
}
```

---

## 3. Oracle Manipulation

### 3.1 Spot Price Manipulation

```
ORACLE MANIPULATION ATTACK

Protocol uses Uniswap spot price as oracle:
  price = reserveUSDC / reserveETH

Attack (single transaction):
1. Flash loan 10,000 ETH
2. Swap 10,000 ETH for USDC on Uniswap
   -> ETH reserve drops, USDC reserve rises
   -> Spot price of ETH drops dramatically
3. Use manipulated low price to borrow cheap from victim protocol
4. Swap USDC back to ETH (restoring Uniswap price)
5. Repay flash loan
6. Profit from undercollateralized borrow

Prevention:
- Use Chainlink oracles (resistant to single-tx manipulation)
- Use TWAP (Time-Weighted Average Price) over 30+ minutes
- NEVER use spot DEX prices for critical operations
```

### 3.2 Safe Oracle Usage

```solidity
import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

contract SafeOracle {
    AggregatorV3Interface internal priceFeed;

    error StalePrice();
    error InvalidPrice();
    error RoundIncomplete();

    function getPrice() public view returns (uint256) {
        (
            uint80 roundId,
            int256 price,
            ,
            uint256 updatedAt,
            uint80 answeredInRound
        ) = priceFeed.latestRoundData();

        // Check 1: Price is positive
        if (price <= 0) revert InvalidPrice();

        // Check 2: Price is not stale (updated within last hour)
        if (block.timestamp - updatedAt > 3600) revert StalePrice();

        // Check 3: Round is complete
        if (answeredInRound < roundId) revert RoundIncomplete();

        return uint256(price);
    }
}
```

---

## 4. Flash Loan Attacks

```
REAL-WORLD FLASH LOAN ATTACK: bZx (2020, ~$1M stolen)

1. Flash borrow 10,000 ETH from dYdX
2. Deposit 5,500 ETH into Compound as collateral
3. Borrow 112 WBTC from Compound
4. Swap 1,300 ETH for WBTC on Uniswap (pushes WBTC price up)
5. Sell 112 WBTC on Uniswap at inflated price
6. Repay Compound loan
7. Repay flash loan
8. Profit: ~$350K

The attack exploited the dependency between a lending protocol's
price oracle and a DEX's spot price.
```

---

## 5. Common Vulnerability Patterns

### 5.1 Checklist of Vulnerabilities

```
+------------------------------------------------------------------------+
|                VULNERABILITY CHECKLIST                                   |
+------------------------------------------------------------------------+
| Vulnerability              | Impact    | Prevention                     |
|----------------------------|-----------|--------------------------------|
| Reentrancy                 | Critical  | CEI pattern, ReentrancyGuard   |
| Access control missing     | Critical  | Ownable, AccessControl         |
| Oracle manipulation        | Critical  | Chainlink, TWAP, no spot price |
| Unchecked return values    | High      | SafeERC20, check call results  |
| Front-running              | High      | Commit-reveal, private mempool |
| Integer overflow (pre-0.8) | High      | Use Solidity 0.8+ or SafeMath  |
| Denial of service          | High      | Pull over push, gas limits     |
| Signature replay           | High      | Nonces, EIP-712, chain ID      |
| tx.origin authentication   | High      | Use msg.sender, never tx.origin|
| Delegatecall to untrusted  | Critical  | Only delegatecall to known code|
| Uninitialized proxy        | Critical  | Use initializers, not constr.  |
| Storage collision (proxy)  | Critical  | EIP-1967 slots, append-only    |
| Selfdestruct forwarding    | Medium    | Check for code at address      |
| Block.timestamp dependence | Low       | Don't use for randomness       |
| Centralization risk        | Medium    | Multisig, timelock, governance |
+------------------------------------------------------------------------+
```

### 5.2 tx.origin Phishing

```solidity
// VULNERABLE: Uses tx.origin for authentication
contract Wallet {
    address public owner;

    function transfer(address to, uint256 amount) external {
        // tx.origin is the original transaction sender (EOA)
        // NOT the immediate caller (msg.sender)
        require(tx.origin == owner, "Not owner"); // BUG!
        payable(to).transfer(amount);
    }
}

// ATTACK: Trick owner into calling attacker's contract
contract Attacker {
    Wallet public wallet;

    // If owner calls ANY function on this contract,
    // tx.origin will be the owner, and the transfer succeeds!
    receive() external payable {
        wallet.transfer(address(this), address(wallet).balance);
    }
}

// FIX: Always use msg.sender
require(msg.sender == owner, "Not owner");
```

---

## 6. Security Tools

### 6.1 Slither (Static Analysis)

```bash
# Install
pip3 install slither-analyzer

# Run on a project
slither .

# Output example:
# MyContract.withdraw() (src/MyContract.sol#45-52)
#   sends eth to arbitrary user
#   Dangerous calls:
#     - (success) = msg.sender.call{value: amount}()
#   State variables written after the call:
#     - balances[msg.sender] = 0
#   -> Reentrancy vulnerability detected!
```

### 6.2 Foundry Fuzz Testing

```solidity
// Fuzz testing: Foundry generates random inputs to find edge cases
contract TokenFuzzTest is Test {
    MyToken token;

    function setUp() public {
        token = new MyToken();
        token.mint(address(this), 1_000_000e18);
    }

    // Foundry calls this with hundreds of random (to, amount) values
    function testFuzz_TransferNeverExceedsBalance(
        address to,
        uint256 amount
    ) public {
        vm.assume(to != address(0));
        vm.assume(to != address(this));

        uint256 balanceBefore = token.balanceOf(address(this));

        if (amount > balanceBefore) {
            vm.expectRevert();
            token.transfer(to, amount);
        } else {
            token.transfer(to, amount);
            assertEq(token.balanceOf(address(this)), balanceBefore - amount);
            assertEq(token.balanceOf(to), amount);
        }
    }
}
```

### 6.3 Invariant Testing

```solidity
// Invariant: totalSupply must always equal sum of all balances
contract TokenInvariantTest is Test {
    MyToken token;
    Handler handler;

    function setUp() public {
        token = new MyToken();
        handler = new Handler(token);
        targetContract(address(handler));
    }

    function invariant_TotalSupplyMatchesBalances() public view {
        assertEq(
            token.totalSupply(),
            token.balanceOf(address(handler)) +
            token.balanceOf(address(this))
        );
    }
}
```

### 6.4 Echidna (Property-Based Fuzzing)

```solidity
// Echidna test: property that should ALWAYS hold
contract EchidnaTest {
    MyToken token;

    constructor() {
        token = new MyToken();
        token.mint(address(this), 1000e18);
    }

    // Echidna tries to break this property with random transactions
    function echidna_total_supply_never_exceeds_cap() public view returns (bool) {
        return token.totalSupply() <= 1_000_000e18;
    }
}
```

```bash
# Run Echidna
echidna . --contract EchidnaTest --config echidna.yaml
```

### 6.5 Tool Comparison

| Tool         | Type                | Language       | Best For                        |
| ------------ | ------------------- | -------------- | ------------------------------- |
| Slither      | Static analysis     | Python         | Quick vulnerability scan        |
| Mythril      | Symbolic execution  | Python         | Deep bug finding                |
| Echidna      | Property fuzzing    | Haskell        | Invariant testing               |
| Foundry fuzz | Fuzz testing        | Rust           | Fast fuzzing, integrated        |
| Certora      | Formal verification | Certora Prover | Mathematical correctness proofs |
| Tenderly     | Simulation          | Cloud          | Transaction debugging           |

---

## 7. Audit Methodology

### 7.1 Professional Audit Process

```
SMART CONTRACT AUDIT PROCESS

Phase 1: SCOPING (1-2 days)
  - Define scope: which contracts, which functions
  - Review documentation and specifications
  - Understand the protocol's intended behavior
  - Identify key assets and attack surfaces

Phase 2: AUTOMATED ANALYSIS (1-2 days)
  - Run Slither, Mythril, Echidna
  - Review compiler warnings
  - Check test coverage
  - Run gas analysis

Phase 3: MANUAL REVIEW (5-15 days)
  - Line-by-line code review
  - Check access control on every function
  - Trace fund flows (where does money go?)
  - Check all external interactions
  - Review math (overflow, rounding, precision loss)
  - Check upgrade safety (storage layout)
  - Review economic attack surfaces

Phase 4: REPORT (2-3 days)
  - Classify findings: Critical / High / Medium / Low / Info
  - Write proof-of-concept exploits for critical findings
  - Recommend fixes
  - Deliver report to client

Phase 5: FIX REVIEW (2-3 days)
  - Verify fixes are correct
  - Check for regressions
  - Final sign-off
```

### 7.2 Bug Bounty Programs

```
BUG BOUNTY PLATFORMS

Immunefi:    Largest Web3 bug bounty platform
             $150M+ paid out, bounties up to $10M
             Used by: Wormhole, Optimism, MakerDAO

Code4rena:   Competitive audit contests
             Auditors compete to find bugs
             Fixed-price audits with prize pools

Sherlock:    Audit marketplace + bug bounty
             Backed by insurance for protocols

HackerOne:   Traditional platform, some Web3 programs
```

---

## 8. Worked Problems

### Problem 1: Find the Bug

```solidity
contract Auction {
    address public highestBidder;
    uint256 public highestBid;

    function bid() external payable {
        require(msg.value > highestBid, "Bid too low");

        // Refund previous highest bidder
        if (highestBidder != address(0)) {
            payable(highestBidder).transfer(highestBid); // BUG!
        }

        highestBidder = msg.sender;
        highestBid = msg.value;
    }
}

// BUG: If highestBidder is a contract that reverts on receive(),
// no one can ever outbid them (DOS attack).
// transfer() reverts on failure, blocking all future bids.

// FIX: Use pull-over-push pattern
mapping(address => uint256) public pendingReturns;

function bid() external payable {
    require(msg.value > highestBid);
    pendingReturns[highestBidder] += highestBid;
    highestBidder = msg.sender;
    highestBid = msg.value;
}

function withdraw() external {
    uint256 amount = pendingReturns[msg.sender];
    pendingReturns[msg.sender] = 0;
    payable(msg.sender).transfer(amount);
}
```

### Problem 2: Signature Replay Attack

```solidity
// VULNERABLE: Signature can be replayed
contract VulnerableRelay {
    function execute(address to, uint256 amount, bytes calldata sig) external {
        bytes32 hash = keccak256(abi.encodePacked(to, amount));
        address signer = ECDSA.recover(hash, sig);
        require(signer == owner, "Invalid signer");
        payable(to).transfer(amount);
        // BUG: Same signature can be submitted again!
    }
}

// FIX: Include nonce and chain ID
contract FixedRelay {
    mapping(address => uint256) public nonces;

    function execute(address to, uint256 amount, uint256 nonce, bytes calldata sig) external {
        require(nonce == nonces[owner], "Invalid nonce");
        bytes32 hash = keccak256(abi.encodePacked(to, amount, nonce, block.chainid, address(this)));
        address signer = ECDSA.recover(hash, sig);
        require(signer == owner, "Invalid signer");
        nonces[owner]++;
        payable(to).transfer(amount);
    }
}
```

---

## Appendix: Security Cheat Sheet

```
SMART CONTRACT SECURITY CHEAT SHEET

Before Every Function:
  [ ] Who can call this? (access control)
  [ ] What state does it read/write?
  [ ] Does it make external calls? (reentrancy risk)
  [ ] Can inputs cause overflow/underflow?
  [ ] Can it be front-run?

Before Every Deploy:
  [ ] Run Slither (zero high/critical findings)
  [ ] Run fuzz tests (1000+ runs)
  [ ] 100% test coverage on critical paths
  [ ] Professional audit for >$100K TVL
  [ ] Bug bounty program set up
  [ ] Emergency pause mechanism
  [ ] Timelock on admin functions
  [ ] Multisig for admin keys (NOT a single EOA)

Top Attack Patterns:
  1. Reentrancy -> CEI + ReentrancyGuard
  2. Oracle manipulation -> Chainlink, never spot price
  3. Flash loan price manipulation -> TWAP, oracle checks
  4. Access control -> Ownable/AccessControl on all admin funcs
  5. Signature replay -> Nonces + chain ID + contract address
  6. Front-running -> Commit-reveal or private mempool
```
