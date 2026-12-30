# CI/CD Pipelines for Terraform

Infrastructure changes should flow through the same rigorous review process as application code: propose a change in a pull request, generate a plan, review the diff, merge, and apply. Automating this workflow eliminates human error from manual `terraform apply` sessions, enforces policy checks before changes reach production, and creates an audit trail of every infrastructure modification. This guide covers the three dominant approaches -- GitHub Actions, Atlantis, and Terraform Cloud -- along with the practices that make any pipeline reliable.

---

## The GitOps Model for Infrastructure

```html preview title="The GitOps Model for Infrastructure"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The GitOps Model for Infrastructure</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Backend Cloud</p>
    <h1>The GitOps Model for Infrastructure</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 612" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="12-cicd-0-0-title 12-cicd-0-0-desc">
        <title id="12-cicd-0-0-title">The GitOps Model for Infrastructure</title>
        <desc id="12-cicd-0-0-desc">Sequence diagram for The GitOps Model for Infrastructure illustrating relationships across Developer, GitHub PR, CI/CD (Atlantis / Actions), Cloud Provider API.</desc>
        <defs>
          <pattern id="12-cicd-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="12-cicd-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="12-cicd-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="12-cicd-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="12-cicd-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#12-cicd-0-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="150" y1="108" x2="150" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="346" y1="108" x2="346" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="542" y1="108" x2="542" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="748" y1="108" x2="748" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Developer to GitHub PR">
          <line class="dd-line-link" x1="150" y1="152" x2="346" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#12-cicd-0-0-arrow-link)"/>
          <rect class="dd-mask" x="186" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="248" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUSH BRANCH AND OPE…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: GitHub PR to CI/CD">
          <line class="dd-line-muted" x1="346" y1="200" x2="542" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-cicd-0-0-arrow)"/>
          <rect class="dd-mask" x="396" y="181" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="444" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBHOOK TRIGGER</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: CI/CD to Cloud Provider API">
          <line class="dd-line-muted" x1="542" y1="248" x2="748" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-cicd-0-0-arrow)"/>
          <rect class="dd-mask" x="583" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="645" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TERRAFORM PLAN (WIT…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: CI/CD to GitHub PR">
          <line class="dd-line-muted" x1="542" y1="296" x2="346" y2="296" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#12-cicd-0-0-arrow)"/>
          <rect class="dd-mask" x="382" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="444" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST PLAN DIFF AS P…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Developer to GitHub PR">
          <line class="dd-line-link" x1="150" y1="344" x2="346" y2="344" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#12-cicd-0-0-arrow-link)"/>
          <rect class="dd-mask" x="186" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="248" y="334" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REVIEW PLAN AND APP…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: GitHub PR to CI/CD">
          <line class="dd-line-muted" x1="346" y1="392" x2="542" y2="392" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-cicd-0-0-arrow)"/>
          <rect class="dd-mask" x="402" y="373" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="444" y="382" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MERGE TRIGGER</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: CI/CD to Cloud Provider API">
          <line class="dd-line-muted" x1="542" y1="440" x2="748" y2="440" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#12-cicd-0-0-arrow)"/>
          <rect class="dd-mask" x="583" y="421" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="645" y="430" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TERRAFORM APPLY (WI…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: CI/CD to GitHub PR">
          <line class="dd-line-accent" x1="542" y1="488" x2="346" y2="488" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-cicd-0-0-arrow-accent)"/>
          <rect class="dd-mask" x="386" y="469" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="444" y="478" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REPORT APPLY STATUS</text>
        </g>
        <rect class="dd-mask" x="80" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="80" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="88" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="106" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="150" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Developer</text>
        <rect class="dd-mask" x="276" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="276" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="284" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="300" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="346" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GitHub PR</text>
        <rect class="dd-mask" x="472" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="472" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="480" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="494" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="542" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CI/CD</text>
        <text class="dd-txt-muted" x="542" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Atlantis / Actions</text>
        <rect class="dd-mask" x="668" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="668" y="32" width="160" height="76" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <rect class="dd-tag-soft" x="676" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="690" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="748" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cloud Provider API</text>
        <line class="dd-rule" x1="40" y1="560" x2="920" y2="560" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="576" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="592" x2="68" y2="592" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#12-cicd-0-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="592" x2="212" y2="592" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#12-cicd-0-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="592" x2="352" y2="592" stroke="#bf4520" stroke-width="1.4" marker-end="url(#12-cicd-0-0-arrow-accent)"/>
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

The principle: **no human ever runs `terraform apply` from their laptop.** All changes go through version control and automated pipelines.

---

## GitHub Actions Workflow

### Complete Example

```yaml
# .github/workflows/terraform.yml
name: Terraform

on:
  pull_request:
    branches: [main]
    paths:
      - 'infrastructure/**'
  push:
    branches: [main]
    paths:
      - 'infrastructure/**'

permissions:
  id-token: write # Required for OIDC
  contents: read
  pull-requests: write # Required to post PR comments

env:
  TF_VERSION: '1.7.0'
  WORKING_DIR: 'infrastructure/environments/production'

jobs:
  plan:
    name: Terraform Plan
    runs-on: ubuntu-latest
    if: github.event_name == 'pull_request'
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Configure AWS Credentials (OIDC)
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/terraform-plan
          aws-region: us-west-2

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: ${{ env.TF_VERSION }}

      - name: Terraform fmt
        id: fmt
        run: terraform fmt -check -recursive
        working-directory: ${{ env.WORKING_DIR }}

      - name: Terraform Init
        id: init
        run: terraform init -input=false
        working-directory: ${{ env.WORKING_DIR }}

      - name: Terraform Validate
        id: validate
        run: terraform validate -no-color
        working-directory: ${{ env.WORKING_DIR }}

      - name: Terraform Plan
        id: plan
        run: |
          set +e
          terraform plan -detailed-exitcode -no-color -input=false \
            -out=tfplan 2>&1 | tee plan_output.txt
          PLAN_EXIT=${PIPESTATUS[0]}
          echo "exitcode=$PLAN_EXIT" >> "$GITHUB_OUTPUT"
          if [ "$PLAN_EXIT" -eq 1 ]; then
            exit 1
          fi
        working-directory: ${{ env.WORKING_DIR }}
        continue-on-error: true

      - name: Post Plan to PR
        uses: actions/github-script@v7
        with:
          script: |
            const fs = require('fs');
            const plan = fs.readFileSync(
              '${{ env.WORKING_DIR }}/plan_output.txt', 'utf8'
            );
            const truncated = plan.length > 60000
              ? plan.substring(0, 60000) + '\n... (truncated)'
              : plan;

            const body = `### Terraform Plan
            | Step | Status |
            |------|--------|
            | Format | \`${{ steps.fmt.outcome }}\` |
            | Init | \`${{ steps.init.outcome }}\` |
            | Validate | \`${{ steps.validate.outcome }}\` |
            | Plan | \`${{ steps.plan.outcome }}\` |

            <details><summary>Plan Output</summary>

            \`\`\`
            ${truncated}
            \`\`\`

            </details>`;

            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: body
            });

      - name: Plan Status
        if: steps.plan.outcome == 'failure'
        run: exit 1

  apply:
    name: Terraform Apply
    runs-on: ubuntu-latest
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Configure AWS Credentials (OIDC)
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/terraform-apply
          aws-region: us-west-2

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: ${{ env.TF_VERSION }}

      - name: Terraform Init
        run: terraform init -input=false
        working-directory: ${{ env.WORKING_DIR }}

      - name: Terraform Apply
        run: terraform apply -auto-approve -input=false
        working-directory: ${{ env.WORKING_DIR }}
```

### OIDC Authentication (No Long-Lived Credentials)

Never store AWS access keys as GitHub secrets. Use OIDC federation instead.

```hcl
# Terraform to create the OIDC provider and role
resource "aws_iam_openid_connect_provider" "github" {
  url             = "https://token.actions.githubusercontent.com"
  client_id_list  = ["sts.amazonaws.com"]
  thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1"]
}

resource "aws_iam_role" "terraform_plan" {
  name = "terraform-plan"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = {
        Federated = aws_iam_openid_connect_provider.github.arn
      }
      Action = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
        }
        StringLike = {
          "token.actions.githubusercontent.com:sub" =
            "repo:my-org/my-repo:pull_request"
        }
      }
    }]
  })
}
```

The plan role gets read-only access. The apply role gets write access and is restricted to `refs/heads/main`.

### Multi-Environment Strategy

**Option A: Matrix strategy** (same workflow, multiple environments)

```yaml
jobs:
  plan:
    strategy:
      matrix:
        environment: [dev, staging, production]
    steps:
      - name: Terraform Plan
        working-directory: infrastructure/environments/${{ matrix.environment }}
        run: terraform plan -no-color -input=false
```

**Option B: Separate workflows** (different triggers per environment)

```yaml
# deploy-dev.yml -- triggers on push to main
# deploy-staging.yml -- triggers on release candidate tags
# deploy-production.yml -- triggers on release tags with manual approval
```

**Option C: Same config, different .tfvars**

```yaml
- name: Terraform Plan
  run: |
    terraform plan -no-color -input=false \
      -var-file=environments/${{ matrix.environment }}.tfvars
```

---

## Atlantis

### What It Is

Atlantis is a self-hosted Go application that listens for GitHub/GitLab webhooks and runs `terraform plan` and `terraform apply` in response to PR comments. It brings the plan/apply workflow directly into the PR conversation.

### How It Works

```
1. Developer opens PR with Terraform changes
2. Atlantis detects changed files, runs `terraform plan`
3. Atlantis posts plan output as PR comment
4. Reviewer examines plan, approves PR
5. Developer comments: "atlantis apply"
6. Atlantis runs `terraform apply`, posts result
7. PR is merged
```

### atlantis.yaml

```yaml
version: 3
automerge: false
parallel_plan: true
parallel_apply: false

projects:
  - name: networking
    dir: infrastructure/networking
    workspace: default
    terraform_version: v1.7.0
    autoplan:
      when_modified:
        - '*.tf'
        - '*.tfvars'
      enabled: true
    apply_requirements:
      - approved
      - mergeable

  - name: application
    dir: infrastructure/application
    workspace: default
    terraform_version: v1.7.0
    autoplan:
      when_modified:
        - '*.tf'
        - '*.tfvars'
      enabled: true
    apply_requirements:
      - approved
      - mergeable
```

### PR Comment Commands

```
atlantis plan                    # Re-run plan
atlantis plan -d infrastructure/ # Plan specific directory
atlantis apply                   # Apply all planned projects
atlantis apply -p networking     # Apply specific project
atlantis unlock                  # Unlock state (if stuck)
```

### Atlantis vs GitHub Actions

| Aspect             | Atlantis                           | GitHub Actions            |
| ------------------ | ---------------------------------- | ------------------------- |
| Hosting            | Self-hosted (you manage it)        | Managed by GitHub         |
| Plan/apply trigger | PR comments                        | PR events / merge         |
| State locking      | Built-in per-project               | You must handle it        |
| Multi-repo         | Supports multiple repos            | Per-repo workflows        |
| Cost               | Server cost                        | GitHub Actions minutes    |
| Customization      | Workflow hooks, custom scripts     | Full workflow flexibility |
| Setup complexity   | Moderate (deploy server, webhooks) | Low (YAML in repo)        |
| Approval flow      | `atlantis apply` after approval    | Merge triggers apply      |

Use Atlantis when you want plan/apply tightly integrated into PR comments, need built-in state locking, or manage many Terraform repos from a central server.

---

## Terraform Cloud / HCP Terraform

### VCS-Driven Workflow

Terraform Cloud connects directly to your VCS (GitHub, GitLab, Bitbucket). When a PR is opened, it runs a plan. When the PR is merged, it runs apply. No CI/CD pipeline configuration needed.

### Key Features

| Feature           | Description                                                  |
| ----------------- | ------------------------------------------------------------ |
| Remote Execution  | Plan and apply run on Terraform Cloud, not in CI runners     |
| State Management  | Built-in remote state with locking, versioning, encryption   |
| Cost Estimation   | Shows estimated monthly cost change before apply             |
| Sentinel Policies | Policy-as-code evaluated between plan and apply              |
| Private Registry  | Host private modules and providers for your organization     |
| Run Triggers      | Chain workspaces (networking applies triggers app workspace) |
| Variable Sets     | Share variables across multiple workspaces                   |

### Configuration

```hcl
terraform {
  cloud {
    organization = "my-org"

    workspaces {
      name = "production-infrastructure"
    }
  }
}
```

### When to Use Terraform Cloud vs Self-Managed CI/CD

| Use Terraform Cloud When   | Use Self-Managed CI/CD When                   |
| -------------------------- | --------------------------------------------- |
| You want minimal setup     | You need full pipeline control                |
| Cost estimation matters    | You already have CI/CD infrastructure         |
| You need Sentinel policies | You use OPA/Conftest for policies             |
| Small-medium team          | Large team with custom requirements           |
| Single Terraform workflow  | Terraform is part of a larger deploy pipeline |
| You want managed state     | You manage state in S3/GCS already            |

---

## Pipeline Best Practices

### Credential Management

```yaml
# WRONG: Long-lived credentials as secrets
env:
  AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
  AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}

# CORRECT: OIDC / workload identity federation
- uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: ${{ vars.TERRAFORM_ROLE_ARN }}
    aws-region: us-west-2
```

### Separate Plan and Apply

Never combine plan and apply in a single step. The plan output must be reviewable before apply runs.

```yaml
# WRONG: Plan and apply together
- run: terraform apply -auto-approve

# CORRECT: Saved plan file
- run: terraform plan -out=tfplan # Plan stage
- run: terraform apply tfplan # Apply stage (after approval)
```

Using a saved plan file guarantees that exactly what was reviewed gets applied. Without it, the infrastructure could change between plan and apply.

### State Locking in CI/CD

Terraform backends (S3 + DynamoDB, GCS) provide state locking. Ensure your CI/CD pipeline does NOT disable locking:

```bash
# NEVER do this
terraform apply -lock=false

# Terraform locks state by default -- let it
terraform apply tfplan
```

If a CI run is interrupted and leaves a stale lock, use:

```bash
terraform force-unlock LOCK_ID
```

### Post Plan as PR Comment

Always make the plan visible in the PR. Reviewers should see exactly what will change without opening CI logs.

Key elements to include in the PR comment:

- Format/validate/plan status
- Number of resources to add, change, destroy
- Full plan output (in a collapsible details block)
- Link to the full CI run

---

## Drift Detection

Schedule periodic plan runs to detect infrastructure drift -- changes made outside Terraform (console clicks, other tools, manual API calls).

```yaml
# .github/workflows/drift-detection.yml
name: Drift Detection

on:
  schedule:
    - cron: '0 8 * * 1-5' # Weekdays at 8 AM UTC

jobs:
  detect-drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.TERRAFORM_PLAN_ROLE }}
          aws-region: us-west-2

      - uses: hashicorp/setup-terraform@v3

      - name: Terraform Init
        run: terraform init -input=false
        working-directory: infrastructure/

      - name: Detect Drift
        id: drift
        run: |
          # GitHub Actions runs bash with -eo pipefail; disable -e and read PIPESTATUS[0]
          set +e
          terraform plan -detailed-exitcode -input=false \
            -out=tfplan 2>&1 | tee drift_output.txt
          PLAN_EXIT=${PIPESTATUS[0]}
          echo "exitcode=$PLAN_EXIT" >> "$GITHUB_OUTPUT"
          if [ "$PLAN_EXIT" -eq 1 ]; then
            exit 1
          fi
        working-directory: infrastructure/

      # Exit code 2 means changes detected (drift)
      - name: Alert on Drift
        if: steps.drift.outputs.exitcode == '2'
        run: |
          # Send to Slack, PagerDuty, email, etc.
          curl -X POST "${{ secrets.SLACK_WEBHOOK }}" \
            -H 'Content-Type: application/json' \
            -d '{"text": "Infrastructure drift detected. Review plan output."}'
```

`terraform plan -detailed-exitcode` returns:

- `0` = no changes (no drift)
- `1` = error
- `2` = changes detected (drift exists)

---

## Common Gotchas

**Concurrent runs on the same state.** Two PRs modifying the same Terraform root module can conflict. State locking prevents corruption, but one run will fail waiting for the lock. Solutions: queue CI runs, use Atlantis (built-in locking per project), or split into smaller root modules.

**Plan/apply gap.** The infrastructure can change between when a plan runs (on PR) and when apply runs (on merge). Another PR might merge first, a manual change might happen, or an auto-scaler might modify resources. Always use saved plan files, and consider re-planning on merge before applying.

**Credentials in CI logs.** Terraform can print sensitive values in plan output and error messages. Use `sensitive = true` on variables and outputs. Review your CI logs to confirm secrets are masked.

**Branch protection rules are mandatory.** Without branch protection, anyone can push directly to main and trigger `terraform apply`. Require PR reviews, status checks passing, and no direct pushes to main.

**Large plans overflow PR comments.** GitHub has a 65,536 character limit on PR comments. Truncate plan output and link to the full CI log for large changes.

**State locking timeout.** Long-running applies can hold locks for minutes. Set appropriate `-lock-timeout` values in CI, and monitor for stale locks from interrupted runs.
