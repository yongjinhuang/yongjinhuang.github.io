# AWS CodePipeline, CodeBuild & CodeDeploy (CI/CD)

AWS provides a fully managed CI/CD toolchain: CodePipeline orchestrates the pipeline, CodeBuild compiles and tests your code, and CodeDeploy handles deployment to compute targets. Together they replace Jenkins, CircleCI, or GitHub Actions with native AWS integrations. CodeCommit (the managed Git repo) was deprecated in 2024 -- use GitHub, GitLab, or Bitbucket as your source. The entire stack is pay-per-use with no servers to manage.

---

## 1. The AWS CI/CD Ecosystem

```html preview title="The AWS CI/CD Ecosystem"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The AWS CI/CD Ecosystem</title>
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
      max-width: 1292px;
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
    svg { display: block; width: 100%; min-width: 1292px; }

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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>The AWS CI/CD Ecosystem</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1292 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="23-codepipeline-0-0-title 23-codepipeline-0-0-desc">
        <title id="23-codepipeline-0-0-title">The AWS CI/CD Ecosystem</title>
        <desc id="23-codepipeline-0-0-desc">Architecture diagram for 1. The AWS CI/CD Ecosystem illustrating relationships across 1. Source (GitHub / S3 / ECR), 2. Build CodeBuild (Compile &amp; Package), 3. Test CodeBuild (Unit &amp; Integration), 4. Deploy CodeDeploy (E</desc>
        <defs>
          <pattern id="23-codepipeline-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="23-codepipeline-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="23-codepipeline-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="23-codepipeline-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="23-codepipeline-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#23-codepipeline-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="116" width="1196" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="120" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="134" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">AWS CODEPIPELINE (ORC…</text>
        <path class="dd-line-accent" d="M 224,178 H 260 V 182 H 356" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#23-codepipeline-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 556,174 H 586 Q 592,174 592,180 V 180 Q 592,186 598,186 H 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-codepipeline-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 892,170 H 920 Q 928,170 928,178 V 182 Q 928,190 936,190 H 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-codepipeline-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,178 H 260 V 182 H 356"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. Source">
          <rect class="dd-mask" x="72" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="72" y="144" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="80" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="98" y="159" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="148" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Source</text>
          <text class="dd-txt-muted" x="148" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(GitHub / S3 / ECR)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. Build">
          <rect class="dd-mask" x="356" y="144" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="356" y="144" width="200" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="364" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="380" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="456" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Build</text>
          <text class="dd-txt-muted" x="456" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CodeBuild (Compile &amp; Package)</text>
          <text class="dd-wm-accent" x="548" y="206" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 3. Test">
          <rect class="dd-mask" x="688" y="144" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="688" y="144" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="696" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="710" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="790" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Test</text>
          <text class="dd-txt-muted" x="790" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CodeBuild (Unit &amp; Integration)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 4. Deploy">
          <rect class="dd-mask" x="1024" y="144" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1024" y="144" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1032" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1046" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1130" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Deploy</text>
          <text class="dd-txt-muted" x="1130" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CodeDeploy (EC2 / ECS / Lambda)</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="1252" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="392" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

---

## 2. CodePipeline

CodePipeline is the orchestrator. It defines a sequence of **stages**, each containing one or more **actions**. When source code changes, the pipeline triggers automatically.

### 2.1 Pipeline Structure

```
Pipeline
  |-- Stage: Source (GitHub, S3, ECR)
  |-- Stage: Build (CodeBuild)
  |-- Stage: Test (CodeBuild)
  |-- Stage: Approval (Manual)
  |-- Stage: Deploy (CodeDeploy, CloudFormation, ECS, S3)
```

Each stage must complete all actions before the next stage begins. Actions within a stage can run in parallel (using `runOrder`).

### 2.2 Source Stage Providers

| Provider        | Trigger                           | Notes                                      |
| --------------- | --------------------------------- | ------------------------------------------ |
| **GitHub (v2)** | Webhook via CodeStar Connections  | Recommended. Uses app-based auth.          |
| **S3**          | CloudTrail event on object change | Good for artifact-triggered pipelines      |
| **ECR**         | Image push                        | Triggers when a new Docker image is pushed |
| **CodeCommit**  | CloudWatch Event                  | Deprecated -- migrate away                 |

### 2.3 Artifacts

Each stage produces and consumes **artifacts** stored in an S3 bucket. The source stage outputs source code as an artifact. The build stage consumes it and outputs compiled artifacts. The deploy stage consumes build artifacts.

```bash
# Create a pipeline from JSON definition
aws codepipeline create-pipeline --cli-input-json file://pipeline.json

# Start a pipeline execution manually
aws codepipeline start-pipeline-execution --name my-pipeline

# Get pipeline status
aws codepipeline get-pipeline-state --name my-pipeline

# List pipelines
aws codepipeline list-pipelines
```

### 2.4 Manual Approval Actions

Insert a manual approval stage to gate deployments to production:

```json
{
  "name": "ApproveDeployment",
  "actionTypeId": {
    "category": "Approval",
    "owner": "AWS",
    "provider": "Manual",
    "version": "1"
  },
  "configuration": {
    "NotificationArn": "arn:aws:sns:us-east-1:123456789012:approvals",
    "CustomData": "Review staging deployment before promoting to prod"
  }
}
```

### 2.5 Cross-Account and Cross-Region

CodePipeline supports cross-account deployments using IAM roles and KMS keys. Cross-region actions require an artifact store (S3 bucket) in each region. The pipeline replicates artifacts automatically.

---

## 3. CodeBuild

CodeBuild is a fully managed build service. You provide a `buildspec.yml` and CodeBuild spins up a container, runs your build, and produces artifacts. No build servers to maintain.

### 3.1 buildspec.yml

```yaml
version: 0.2

env:
  variables:
    NODE_ENV: 'production'
  parameter-store:
    DB_PASSWORD: '/myapp/db/password'
  secrets-manager:
    API_KEY: 'myapp/api-key:API_KEY'

phases:
  install:
    runtime-versions:
      nodejs: 20
    commands:
      - npm ci
  pre_build:
    commands:
      - echo "Running lint..."
      - npm run lint
  build:
    commands:
      - echo "Building..."
      - npm run build
  post_build:
    commands:
      - echo "Running tests..."
      - npm test

artifacts:
  files:
    - '**/*'
  base-directory: dist

cache:
  paths:
    - 'node_modules/**/*'

reports:
  test-results:
    files:
      - 'junit.xml'
    base-directory: test-reports
    file-format: JUNITXML
```

### 3.2 Compute Types

| Compute Type           | vCPU | Memory  | Use Case                           |
| ---------------------- | ---- | ------- | ---------------------------------- |
| BUILD_GENERAL1_SMALL   | 2    | 3 GB    | Small projects, linting            |
| BUILD_GENERAL1_MEDIUM  | 4    | 7 GB    | Standard builds                    |
| BUILD_GENERAL1_LARGE   | 8    | 15 GB   | Large compilations, Docker builds  |
| BUILD_GENERAL1_2XLARGE | 72   | 145 GB  | Huge monorepos, ML model packaging |
| BUILD_LAMBDA_1GB-10GB  | 1-10 | 1-10 GB | Fast, lightweight builds           |

### 3.3 Key Features

- **Docker support**: Build Docker images inside CodeBuild (enable privileged mode)
- **Build caching**: Cache dependencies in S3 or local cache to speed up builds
- **Custom images**: Use any Docker image as your build environment
- **VPC support**: Run builds inside a VPC to access private resources
- **Concurrent builds**: Default limit of 60 concurrent builds (adjustable)
- **Lambda compute**: Faster startup, lower cost for lightweight builds

```bash
# Start a build
aws codebuild start-build --project-name my-project

# Start build with environment variable overrides
aws codebuild start-build \
  --project-name my-project \
  --environment-variables-override name=BRANCH,value=feature-x,type=PLAINTEXT

# View build logs
aws codebuild batch-get-builds --ids my-project:build-id

# List build projects
aws codebuild list-projects
```

---

## 4. CodeDeploy

CodeDeploy automates deployments to EC2 instances, ECS services, Lambda functions, and on-premises servers. It handles rolling updates, blue/green deployments, and automatic rollback.

### 4.1 Deployment Strategies

| Strategy       | Target       | How It Works                                                                  |
| -------------- | ------------ | ----------------------------------------------------------------------------- |
| **In-Place**   | EC2, On-prem | Stop app, deploy new version, restart. One host at a time or batch.           |
| **Blue/Green** | EC2          | Provision new instances, shift traffic, terminate old ones.                   |
| **Blue/Green** | ECS          | Create new task set, shift traffic via ALB, drain old tasks.                  |
| **Canary**     | Lambda, ECS  | Shift X% of traffic, wait, then shift 100%. (e.g., `Canary10Percent5Minutes`) |
| **Linear**     | Lambda, ECS  | Shift X% every N minutes. (e.g., `Linear10PercentEvery1Minute`)               |
| **AllAtOnce**  | Lambda, ECS  | Shift 100% immediately.                                                       |

### 4.2 AppSpec File

The AppSpec file tells CodeDeploy what to deploy and which lifecycle hooks to run.

**For EC2/On-Prem (appspec.yml):**

```yaml
version: 0.0
os: linux
files:
  - source: /
    destination: /opt/myapp
hooks:
  BeforeInstall:
    - location: scripts/stop-server.sh
      timeout: 300
  AfterInstall:
    - location: scripts/install-deps.sh
      timeout: 300
  ApplicationStart:
    - location: scripts/start-server.sh
      timeout: 300
  ValidateService:
    - location: scripts/health-check.sh
      timeout: 60
```

**For ECS (appspec.yaml):**

```yaml
version: 0.0
Resources:
  - TargetService:
      Type: AWS::ECS::Service
      Properties:
        TaskDefinition: 'arn:aws:ecs:us-east-1:123456789012:task-definition/my-app:2'
        LoadBalancerInfo:
          ContainerName: 'my-container'
          ContainerPort: 8080
Hooks:
  - BeforeAllowTraffic: 'arn:aws:lambda:us-east-1:123456789012:function:pre-traffic-hook'
  - AfterAllowTraffic: 'arn:aws:lambda:us-east-1:123456789012:function:post-traffic-hook'
```

**For Lambda (appspec.yaml):**

```yaml
version: 0.0
Resources:
  - MyFunction:
      Type: AWS::Lambda::Function
      Properties:
        Name: 'my-function'
        Alias: 'live'
        CurrentVersion: '1'
        TargetVersion: '2'
Hooks:
  - BeforeAllowTraffic: 'arn:aws:lambda:us-east-1:123456789012:function:pre-hook'
  - AfterAllowTraffic: 'arn:aws:lambda:us-east-1:123456789012:function:post-hook'
```

### 4.3 CodeDeploy Agent

For EC2/on-prem deployments, the CodeDeploy agent must be installed and running on target instances.

```bash
# Install CodeDeploy agent on Amazon Linux 2
sudo yum install -y ruby wget
wget https://aws-codedeploy-us-east-1.s3.amazonaws.com/latest/install
chmod +x ./install
sudo ./install auto

# Verify agent status
sudo service codedeploy-agent status
```

```bash
# Create a deployment
aws deploy create-deployment \
  --application-name my-app \
  --deployment-group-name prod \
  --s3-location bucket=my-artifacts,key=app.zip,bundleType=zip

# Get deployment status
aws deploy get-deployment --deployment-id d-ABC123

# Stop a deployment
aws deploy stop-deployment --deployment-id d-ABC123
```

---

## 5. CodePipeline vs GitHub Actions vs Jenkins

| Feature                | CodePipeline                          | GitHub Actions          | Jenkins                    |
| ---------------------- | ------------------------------------- | ----------------------- | -------------------------- |
| **Hosting**            | Fully managed                         | Fully managed           | Self-managed               |
| **Source integration** | GitHub, S3, ECR                       | GitHub native           | Any SCM                    |
| **Build service**      | CodeBuild                             | GitHub-hosted runners   | Agents/nodes               |
| **Deploy strategies**  | CodeDeploy (blue/green, canary)       | Manual or third-party   | Plugins                    |
| **AWS integration**    | Native (IAM roles, VPC)               | Via OIDC + IAM roles    | Via plugins/credentials    |
| **Pricing**            | $1/pipeline/month + CodeBuild minutes | Free tier + per-minute  | Free (infrastructure cost) |
| **Conditional logic**  | No native branching in pipeline       | Full expression support | Groovy scripting           |
| **Marketplace**        | Limited                               | 20,000+ actions         | 1,800+ plugins             |

**When to choose CodePipeline:** Deep AWS integration needed, blue/green ECS deployments, compliance requirements for AWS-native tooling.

**When to choose GitHub Actions:** Source is on GitHub, need complex workflow logic, broad ecosystem of actions.

**When to choose Jenkins:** Need full control, complex enterprise pipelines, existing Jenkins investment.

---

## 6. Common Gotchas

| Gotcha                                       | Details                                                                                             |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **CodeBuild timeout**                        | Max 8 hours (480 minutes). Set `timeoutInMinutes` in project config.                                |
| **No conditional branching in CodePipeline** | Cannot skip stages based on conditions. Use Lambda actions to control flow or separate pipelines.   |
| **Artifact size limits**                     | CodePipeline artifacts limited to 500 MB. Use S3 references for larger payloads.                    |
| **CodeDeploy agent required**                | For EC2/on-prem only. Must be running and have IAM permissions. Agent auto-update can break things. |
| **CodeBuild Docker builds**                  | Must enable `privilegedMode: true` to run Docker commands inside CodeBuild.                         |
| **Pipeline triggers**                        | GitHub v2 connections require CodeStar Connections setup. Old OAuth tokens are deprecated.          |
| **Build cache invalidation**                 | S3 cache is keyed by path. Changing `cache.paths` in buildspec invalidates everything.              |
| **CodeDeploy rollback**                      | Automatic rollback deploys the last successful revision as a _new_ deployment, not a revert.        |
| **Cross-account complexity**                 | Requires KMS key sharing, S3 bucket policies, and cross-account IAM roles. Plan for this upfront.   |
