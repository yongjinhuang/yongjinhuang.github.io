# Data Model: Authentication & SSO (OAuth/OIDC)

An authentication system manages user identity, credentials, sessions, and authorization. This model implements OAuth 2.0 / OpenID Connect with support for social login, multi-factor authentication (MFA), and role-based access control (RBAC). Every security-sensitive field uses hashing or encryption, and every action is audit-logged. The design prioritizes defense in depth: even if one layer is compromised, others still protect the user.

## High-Level Architecture

```html preview title="High-Level Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Level Architecture</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 992" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-auth-sso-system-0-0-title 27-auth-sso-system-0-0-desc">
        <title id="27-auth-sso-system-0-0-title">High-Level Architecture</title>
        <desc id="27-auth-sso-system-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across User / Browser, Client Application SPA / Mobile, Auth Service, API Gateway and 9 related components.</desc>
        <defs>
          <pattern id="27-auth-sso-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-auth-sso-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-auth-sso-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-auth-sso-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-auth-sso-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-auth-sso-system-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 612,112 V 124 Q 612,132 620,132 H 630 Q 638,132 638,140 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 590,260 V 272 Q 590,280 582,280 H 558 Q 550,280 550,288 V 372" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-auth-sso-system-0-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 642,260 V 288 Q 642,296 650,296 H 732 Q 740,296 740,304 V 372" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 434,436 V 448 Q 434,456 426,456 H 206 Q 198,456 198,464 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 455,436 V 464 Q 455,472 447,472 H 436 Q 428,472 428,480 V 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 516,436 V 480 Q 516,488 524,488 H 994 Q 1002,488 1002,496 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 475,436 V 496 Q 475,504 483,504 H 612 Q 620,504 620,512 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 496,436 V 512 Q 496,520 504,520 H 614 a 6,6 0 0,1 12,0 H 804 Q 812,520 812,528 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 536,436 V 528 Q 536,536 544,536 H 614 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 996 a 6,6 0 0,1 12,0 H 1156 Q 1164,536 1164,544 V 740 Q 1164,748 1156,748 H 332 Q 324,748 324,756 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 557,436 V 544 Q 557,552 565,552 H 614 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 996 a 6,6 0 0,1 12,0 H 1172 Q 1180,552 1180,560 V 756 Q 1180,764 1172,764 H 528 Q 520,764 520,772 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 482,372 V 320 Q 482,312 474,312 H 72 Q 64,312 64,304 V 156 Q 64,148 72,148 H 578 Q 586,148 586,156 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 705,372 V 336 Q 705,328 713,328 H 734 a 6,6 0 0,1 12,0 H 767 Q 775,328 775,336 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 744,436 V 560 Q 744,568 752,568 H 806 a 6,6 0 0,1 12,0 H 996 a 6,6 0 0,1 12,0 H 1062 Q 1070,568 1070,576 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 577,436 V 576 Q 577,584 585,584 H 614 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 996 a 6,6 0 0,1 12,0 H 1064 a 6,6 0 0,1 12,0 H 1158 a 6,6 0 0,1 12,0 H 1188 Q 1196,584 1196,592 V 772 Q 1196,780 1188,780 H 716 Q 708,780 708,788 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 598,436 V 592 Q 598,600 606,600 H 614 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 996 a 6,6 0 0,1 12,0 H 1064 a 6,6 0 0,1 12,0 H 1158 a 6,6 0 0,1 12,0 H 1174 a 6,6 0 0,1 12,0 H 1204 Q 1212,600 1212,608 V 788 Q 1212,796 1204,796 H 908 Q 900,796 900,804 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 590,260 V 272 Q 590,280 582,280 H 558 Q 550,280 550,288 V 372"/>
        <rect class="dd-mask" x="558" y="320" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="608" y="329" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOGIN / REGISTER</text>
        <rect class="dd-mask" x="645" y="277" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="691" y="286" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">API REQS + JWT</text>
        <rect class="dd-mask" x="614" y="501" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="654" y="510" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SOCIAL LOGIN</text>
        <rect class="dd-mask" x="704" y="729" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="744" y="738" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SOCIAL LOGIN</text>
        <rect class="dd-mask" x="810" y="745" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="850" y="754" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SOCIAL LOGIN</text>
        <rect class="dd-mask" x="293" y="129" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="325" y="138" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ISSUE JWT</text>
        <rect class="dd-mask" x="690" y="309" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="740" y="318" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VALIDATE JWT SI…</text>
        <rect class="dd-mask" x="857" y="549" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="907" y="558" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHECK PERMISSIO…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User / Browser">
          <rect class="dd-mask" x="536" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="536" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="544" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="560" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="612" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User / Browser</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Client Application">
          <rect class="dd-mask" x="528" y="192" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="528" y="192" width="168" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="536" y="198" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="552" y="207" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="612" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Application</text>
          <text class="dd-txt-muted" x="612" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SPA / Mobile</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Auth Service, API Gateway">
          <rect class="dd-mask" x="408" y="372" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="408" y="372" width="216" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="416" y="378" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="387" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="516" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Auth Service</text>
          <text class="dd-wm-accent" x="616" y="430" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="664" y="372" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="664" y="372" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="672" y="378" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="688" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="740" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: PostgreSQL, PostgreSQL, PostgreSQL">
          <rect class="dd-mask" x="84" y="652" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="84" y="652" width="228" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="92" y="658" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="106" y="667" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="198" y="689" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="198" y="707" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">users, sessions, · mfa_credentials</text>
          <rect class="dd-mask" x="352" y="644" width="152" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="352" y="644" width="152" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="360" y="650" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="374" y="659" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="428" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="428" y="701" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">oauth_clients, ·</text>
          <text class="dd-txt-muted" x="428" y="714" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">authorization_codes</text>
          <rect class="dd-mask" x="928" y="652" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="928" y="652" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="936" y="658" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="950" y="667" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1036" y="689" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="1036" y="707" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">roles, permissions, · user_roles</text>
          <rect class="dd-mask" x="544" y="652" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="544" y="652" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="552" y="658" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="566" y="667" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="620" y="689" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="620" y="707" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">audit_logs</text>
          <rect class="dd-mask" x="736" y="652" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="736" y="652" width="152" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="744" y="658" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="760" y="667" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="812" y="695" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Google OAuth</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: GitHub OAuth, Apple OAuth, KMS">
          <rect class="dd-mask" x="248" y="840" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="248" y="840" width="152" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="256" y="846" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="272" y="855" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="324" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GitHub OAuth</text>
          <rect class="dd-mask" x="440" y="840" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="440" y="840" width="152" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="448" y="846" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="464" y="855" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="516" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apple OAuth</text>
          <rect class="dd-mask" x="632" y="840" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="632" y="840" width="152" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="640" y="846" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="656" y="855" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="708" y="877" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">KMS</text>
          <text class="dd-txt-muted" x="708" y="895" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Encryption Keys</text>
          <rect class="dd-mask" x="824" y="840" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="824" y="840" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="832" y="846" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="850" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="900" y="877" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="900" y="895" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">JWT Blocklist</text>
        </g>
        <line class="dd-rule" x1="40" y1="940" x2="1240" y2="940" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="956" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="968" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="976" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="968" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="976" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="968" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="976" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="385" y="968" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="976" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="495" y="968" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="515" y="976" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

## Table Responsibilities

| Table                   | Purpose                                                       | Storage                   | Key Characteristic                                               |
| ----------------------- | ------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------- |
| **users**               | Core identity record, Argon2id hash, lockout & MFA flags      | PostgreSQL                | Never stores plaintext passwords; brute-force protected          |
| **mfa_credentials**     | Enrolled second factors (TOTP secrets, WebAuthn keys, backups)| PostgreSQL (KMS-encrypted)| Secrets envelope-encrypted via KMS; tracks WebAuthn `sign_count` |
| **social_identities**   | Federated OAuth/OIDC links (Google, GitHub, Apple, SAML)      | PostgreSQL                | Many-to-one mapping allowing multiple IdPs per `user_id`         |
| **oauth_clients**       | Registered relying-party apps, redirect URIs, and scopes      | PostgreSQL + Cache        | Enforces exact `redirect_uri` matching to prevent open redirects |
| **authorization_codes** | Short-lived (60s) one-time OAuth 2.0 + PKCE codes             | PostgreSQL / Redis        | Hashed at rest, single-use (`consumed_at`), bound to `S256` PKCE |
| **sessions**            | Long-lived refresh-token state and device metadata            | PostgreSQL                | Stores only `refresh_token_hash`; supports instant revocation    |
| **roles / permissions** | RBAC role definitions, `(resource, action)` grants & bindings | PostgreSQL + Cache        | Normalized `user_roles` & `role_permissions` join tables         |
| **audit_logs**          | Immutable security event trail across every auth flow         | PostgreSQL (partitioned)  | Append-only forensic record of logins, failures, and revocations |

---

## Detailed Field Descriptions

### users (PostgreSQL)

| Column                | Type                                        | Constraints              | Why It Exists                                                                                           |
| --------------------- | ------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| user_id               | UUID                                        | PK                       | Globally unique subject identifier (`sub` claim in issued OIDC ID tokens and JWTs).                     |
| email                 | VARCHAR(255)                                | UNIQUE, NOT NULL         | Normalized lowercase login identifier and recovery address.                                             |
| password_hash         | VARCHAR(255)                                | NULLABLE                 | Argon2id hash (with embedded random salt & memory/iteration params); `NULL` for pure social/SSO users.  |
| email_verified        | BOOLEAN                                     | NOT NULL, DEFAULT false  | Blocks sensitive actions and prevents pre-hijacking account-linking attacks until ownership is proven.  |
| mfa_enabled           | BOOLEAN                                     | NOT NULL, DEFAULT false  | Fast boolean gate during step 6 of login before querying `mfa_credentials`.                             |
| status                | ENUM('active', 'suspended', 'deactivated')  | NOT NULL                 | Administrative lifecycle state checked before password hashing to reject banned accounts cheaply.       |
| failed_login_attempts | INT                                         | NOT NULL, DEFAULT 0      | Consecutive bad-password/MFA counter; reset to `0` on successful login.                                 |
| locked_until          | TIMESTAMP                                   | NULLABLE                 | Temporary lockout deadline set when `failed_login_attempts` crosses threshold, throttling brute force.  |
| created_at            | TIMESTAMP                                   | NOT NULL                 | Account creation timestamp.                                                                             |

**Why Argon2id for `password_hash` but SHA-256 for `refresh_token_hash`?** User passwords have low entropy and must resist offline GPU cracking via a slow, memory-hard KDF (Argon2id, ~64 MB RAM per hash). Refresh tokens and authorization codes are 256-bit cryptographically random strings generated by the server—brute-forcing `2^256` possibilities is physically impossible, so a fast single-pass SHA-256 hash protects against DB leaks without burning CPU on every token refresh.

### mfa_credentials (PostgreSQL)

| Column           | Type                                         | Constraints            | Why It Exists                                                                                           |
| ---------------- | -------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------- |
| credential_id    | UUID                                         | PK                     | Unique factor identifier (a user can register a primary YubiKey, backup Passkey, and TOTP app).         |
| user_id          | UUID                                         | FK -> users, INDEX     | Owner of the MFA factor.                                                                                |
| factor_type      | ENUM('totp', 'webauthn', 'backup_codes')     | NOT NULL               | Selects verification path: RFC 6238 HMAC-OTP, FIDO2 asymmetric signature, or one-time recovery hashes.  |
| secret_encrypted | BYTEA                                        | NOT NULL               | TOTP shared secret envelope-encrypted with KMS (since the server needs plaintext secret to compute OTP), or WebAuthn public key.|
| sign_count       | BIGINT                                       | NOT NULL, DEFAULT 0    | Monotonic WebAuthn authenticator counter; a regression indicates a cloned hardware token.               |
| last_used_at     | TIMESTAMP                                    | NULLABLE               | Helps users identify unused authenticators in security settings.                                        |
| created_at       | TIMESTAMP                                    | NOT NULL               | Factor enrollment timestamp.                                                                            |

### social_identities (PostgreSQL)

| Column           | Type                                    | Constraints                         | Why It Exists                                                                                  |
| ---------------- | --------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| identity_id      | UUID                                    | PK                                  | Surrogate primary key.                                                                         |
| user_id          | UUID                                    | FK -> users, INDEX                  | Local account linked to this external IdP identity.                                            |
| provider         | ENUM('google', 'github', 'apple', 'oidc')| NOT NULL, UNIQUE (with provider_id)| Upstream identity provider namespace.                                                          |
| provider_user_id | VARCHAR(255)                            | NOT NULL, UNIQUE (with provider)    | Immutable upstream `sub` claim (never match solely on mutable email, which users can change!). |
| provider_email   | VARCHAR(255)                            | NULLABLE                            | Email reported by IdP at link time for display and initial account-linking prompts.            |
| linked_at        | TIMESTAMP                               | NOT NULL                            | Audit timestamp when the federated link was established.                                       |

### oauth_clients & authorization_codes (PostgreSQL / Redis)

| Column                                    | Type                          | Constraints              | Why It Exists                                                                                           |
| ----------------------------------------- | ----------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| oauth_clients.client_id                   | VARCHAR(64)                   | PK                       | Public OAuth 2.0 application identifier included in `/authorize` URLs.                                  |
| oauth_clients.client_secret_hash          | VARCHAR(255)                  | NULLABLE                 | Hashed secret for confidential backend clients; `NULL` for public SPAs/mobile apps using PKCE.          |
| oauth_clients.client_type                 | ENUM('public', 'confidential')| NOT NULL                 | Enforces PKCE requirement on public clients that cannot safely hold a secret.                           |
| oauth_clients.redirect_uris               | `TEXT[]`                      | NOT NULL                 | Exact-match allowlist preventing authorization-code interception via open redirects.                    |
| oauth_clients.allowed_scopes              | `VARCHAR[]`                   | NOT NULL                 | Maximum scopes (`openid`, `profile`, `orders:write`) this client is allowed to request.                 |
| authorization_codes.code_hash             | VARCHAR(128)                  | PK                       | SHA-256 hash of the one-time authorization code issued on redirect.                                     |
| authorization_codes.client_id             | VARCHAR(64)                   | FK -> oauth_clients      | Binds code to the exact client that initiated the flow.                                                 |
| authorization_codes.user_id               | UUID                          | FK -> users              | Authenticated user who granted consent.                                                                 |
| authorization_codes.redirect_uri          | TEXT                          | NOT NULL                 | Must match the `/token` exchange `redirect_uri` verbatim per RFC 6749.                                  |
| authorization_codes.scopes                | `VARCHAR[]`                   | NOT NULL                 | Consented scopes to embed into the resulting session and JWT.                                           |
| authorization_codes.code_challenge        | VARCHAR(128)                  | NOT NULL                 | PKCE `BASE64URL(SHA256(code_verifier))` preventing authorization-code injection on mobile/SPA clients.  |
| authorization_codes.consumed_at           | TIMESTAMP                     | NULLABLE                 | Set atomically on exchange; a second exchange attempt detects replay and revokes issued tokens.         |
| authorization_codes.expires_at            | TIMESTAMP                     | NOT NULL                 | Ultra-short TTL (60-120 seconds) minimizing exposure window in browser history/logs.                    |

### sessions (PostgreSQL)

| Column             | Type         | Constraints              | Why It Exists                                                                                            |
| ------------------ | ------------ | ------------------------ | -------------------------------------------------------------------------------------------------------- |
| session_id         | UUID         | PK                       | Server-side session record backing "Active Devices" UI and remote sign-out.                              |
| user_id            | UUID         | FK -> users, INDEX       | Owner of the session.                                                                                    |
| client_id          | VARCHAR(64)  | FK -> oauth_clients      | Relying-party app holding this refresh session.                                                          |
| refresh_token_hash | VARCHAR(128) | UNIQUE, NOT NULL         | SHA-256 hash of the opaque refresh token; rotated on every `/token` refresh call.                        |
| ip_address         | INET         | NOT NULL                 | Last seen client IP for anomaly detection and session management display.                                |
| user_agent         | TEXT         | NOT NULL                 | Device/browser string shown in "Where you're logged in."                                                 |
| expires_at         | TIMESTAMP    | NOT NULL, INDEX          | Absolute/sliding session expiration (e.g., 30 days).                                                     |
| revoked_at         | TIMESTAMP    | NULLABLE                 | Set to `NOW()` on logout, password reset, or refresh-token reuse detection; non-null rejects refreshes.  |
| created_at         | TIMESTAMP    | NOT NULL                 | Session start time.                                                                                      |

### RBAC Tables (`roles`, `permissions`, `role_permissions`, `user_roles`) & `audit_logs`

| Column                           | Type        | Constraints                  | Why It Exists                                                                                   |
| -------------------------------- | ----------- | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| roles.role_id                    | UUID        | PK                           | Named role bundle (e.g., `billing_admin`, `support_viewer`).                                    |
| roles.name                       | VARCHAR(64) | UNIQUE, NOT NULL             | Stable role key referenced by policy definitions.                                               |
| permissions.permission_id        | UUID        | PK                           | Atomic capability identifier.                                                                   |
| permissions.resource             | VARCHAR(64) | UNIQUE (with action)         | Protected domain noun (e.g., `invoices`, `users`, `webhooks`).                                  |
| permissions.action               | VARCHAR(64) | UNIQUE (with resource)       | Allowed verb (`read`, `write`, `delete`, `approve`).                                            |
| role_permissions.role_id         | UUID        | PK (composite), FK -> roles  | Many-to-many mapping assigning permissions to roles.                                            |
| role_permissions.permission_id   | UUID        | PK (composite), FK           | Linked permission in the role bundle.                                                           |
| user_roles.user_id               | UUID        | PK (composite), FK -> users  | Many-to-many assignment of roles to users.                                                      |
| user_roles.role_id               | UUID        | PK (composite), FK -> roles  | Assigned role.                                                                                  |
| audit_logs.log_id                | UUID        | PK                           | Immutable security event ID.                                                                    |
| audit_logs.user_id               | UUID        | NULLABLE, INDEX              | Target/acting user (`NULL` when an unknown email fails login).                                  |
| audit_logs.event_type            | VARCHAR(64) | NOT NULL, INDEX              | Structured event (`login_success`, `login_failed`, `mfa_enrolled`, `session_revoked`).          |
| audit_logs.ip_address            | INET        | NOT NULL                     | Client IP for SIEM correlation and credential-stuffing detection.                               |
| audit_logs.user_agent            | TEXT        | NOT NULL                     | Client fingerprint context.                                                                     |
| audit_logs.metadata_json         | JSONB       | NOT NULL                     | Failure reason, `client_id`, MFA `factor_type`, or geo-IP details.                              |
| audit_logs.created_at            | TIMESTAMP   | NOT NULL, INDEX              | Partition key for retention compliance (SOC2 / GDPR).                                           |

---

## ER Diagram

```html preview title="ER Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ER Diagram</title>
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
      max-width: 1000px;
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
    svg { width: 100%; min-width: 992px; display: block; }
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
    <p class="eyebrow">Data Model · Interviews</p>
    <h1>ER Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 992 1584" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-auth-sso-system-1-1-title 27-auth-sso-system-1-1-desc">
        <title id="27-auth-sso-system-1-1-title">ER Diagram</title>
        <desc id="27-auth-sso-system-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across users, mfa_credentials, social_identities, sessions and 7 related components.</desc>
        <defs>
          <pattern id="27-auth-sso-system-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-auth-sso-system-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-auth-sso-system-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-auth-sso-system-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-auth-sso-system-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-auth-sso-system-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 100,252 V 264 Q 100,272 108,272 H 740 Q 748,272 748,280 V 584 Q 748,592 740,592 H 168 Q 160,592 160,600 V 708" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 125,252 V 280 Q 125,288 133,288 H 756 Q 764,288 764,296 V 600 Q 764,608 756,608 H 400 Q 392,608 392,616 V 716" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 151,252 V 296 Q 151,304 159,304 H 742 a 6,6 0 0,1 12,0 H 772 Q 780,304 780,312 V 616 Q 780,624 772,624 H 605 Q 597,624 597,632 V 700" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 177,252 V 312 Q 177,320 185,320 H 742 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 788 Q 796,320 796,328 V 916 Q 796,924 788,924 H 142 Q 134,924 134,932 V 1048" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 366,224 V 328 Q 366,336 374,336 H 742 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 804 Q 812,336 812,344 V 932 Q 812,940 804,940 H 202 Q 194,940 194,948 V 1048" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 426,224 V 344 Q 426,352 434,352 H 742 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 790 a 6,6 0 0,1 12,0 H 820 Q 828,352 828,360 V 632 Q 828,640 820,640 H 818 a 6,6 0 0,0 -12,0 H 802 a 6,6 0 0,0 -12,0 H 667 Q 659,640 659,648 V 700" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 203,252 V 360 Q 203,368 211,368 H 742 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 790 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 836 Q 844,368 844,376 V 948 Q 844,956 836,956 H 378 Q 370,956 370,964 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 602,200 V 376 Q 602,384 610,384 H 742 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 790 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 822 a 6,6 0 0,1 12,0 H 852 Q 860,384 860,392 V 964 Q 860,972 852,972 H 438 Q 430,972 430,980 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 662,200 V 392 Q 662,400 670,400 H 742 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 790 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 822 a 6,6 0 0,1 12,0 H 838 a 6,6 0 0,1 12,0 H 868 Q 876,400 876,408 V 980 Q 876,988 868,988 H 602 Q 594,988 594,996 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 396,572 V 648 Q 396,656 404,656 H 591 a 6,6 0 0,1 12,0 H 653 a 6,6 0 0,1 12,0 H 790 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 838 a 6,6 0 0,1 12,0 H 854 a 6,6 0 0,1 12,0 H 884 Q 892,656 892,664 V 996 Q 892,1004 884,1004 H 662 Q 654,1004 654,1012 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 228,252 V 408 Q 228,416 236,416 H 742 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 774 a 6,6 0 0,1 12,0 H 790 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 822 a 6,6 0 0,1 12,0 H 838 a 6,6 0 0,1 12,0 H 854 a 6,6 0 0,1 12,0 H 870 a 6,6 0 0,1 12,0 H 900 Q 908,416 908,424 V 1264 Q 908,1272 900,1272 H 408 Q 400,1272 400,1280 V 1316" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#27-auth-sso-system-1-1-arrow)"/>
        <rect class="dd-mask" x="374" y="253" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="424" y="262" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ENROLLS SECON…</text>
        <rect class="dd-mask" x="394" y="269" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="444" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· LINKS EXTERNA…</text>
        <rect class="dd-mask" x="418" y="285" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="466" y="294" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HOLDS ACTIVE…</text>
        <rect class="dd-mask" x="415" y="905" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="465" y="914" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONSENTS TO O…</text>
        <rect class="dd-mask" x="453" y="921" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="503" y="930" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· REQS ONE-TIME…</text>
        <rect class="dd-mask" x="577" y="333" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="627" y="342" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ISSUED REFRES…</text>
        <rect class="dd-mask" x="474" y="349" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="524" y="358" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ASSIGNED ROLES</text>
        <rect class="dd-mask" x="868" y="672" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="918" y="681" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· GRANTED TO US…</text>
        <rect class="dd-mask" x="884" y="688" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="934" y="697" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· BUNDLES PERMI…</text>
        <rect class="dd-mask" x="594" y="637" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="644" y="646" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· INCLUDED IN R…</text>
        <rect class="dd-mask" x="800" y="838" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="850" y="847" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· GENERATES SEC…</text>
        <rect class="dd-mask" x="68" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="68" y="48" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="68" y1="92" x2="260" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="80" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="80" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">users</text>
        <text class="dd-txt-ink" x="80" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id PK</text>
        <text class="dd-txt-ink" x="80" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR email UK</text>
        <text class="dd-txt-ink" x="80" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR password_hash</text>
        <text class="dd-txt-ink" x="80" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN email_verified</text>
        <text class="dd-txt-ink" x="80" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN mfa_enabled</text>
        <text class="dd-txt-ink" x="80" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="80" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT failed_login_attempts</text>
        <text class="dd-txt-ink" x="80" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="64" y="708" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="64" y="708" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="64" y1="752" x2="256" y2="752" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="76" y="723" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="76" y="742" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">mfa_credentials</text>
        <text class="dd-txt-ink" x="76" y="768" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID credential_id PK</text>
        <text class="dd-txt-ink" x="76" y="786" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="76" y="804" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM factor_type</text>
        <text class="dd-txt-ink" x="76" y="822" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BYTEA secret_encrypted</text>
        <text class="dd-txt-ink" x="76" y="840" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT sign_count</text>
        <text class="dd-txt-ink" x="76" y="858" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP last_used_at</text>
        <text class="dd-txt-ink" x="76" y="876" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="296" y="716" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="296" y="716" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="296" y1="760" x2="488" y2="760" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="308" y="731" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="308" y="750" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">social_identities</text>
        <text class="dd-txt-ink" x="308" y="776" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID identity_id PK</text>
        <text class="dd-txt-ink" x="308" y="794" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="308" y="812" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM provider</text>
        <text class="dd-txt-ink" x="308" y="830" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR provider_user_id</text>
        <text class="dd-txt-ink" x="308" y="848" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR provider_email</text>
        <text class="dd-txt-ink" x="308" y="866" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP linked_at</text>
        <rect class="dd-mask" x="528" y="700" width="200" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="528" y="700" width="200" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="528" y1="744" x2="728" y2="744" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="540" y="715" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="540" y="734" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">sessions</text>
        <text class="dd-txt-ink" x="540" y="760" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID session_id PK</text>
        <text class="dd-txt-ink" x="540" y="778" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="540" y="796" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR client_id FK</text>
        <text class="dd-txt-ink" x="540" y="814" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR refresh_token_hash UK</text>
        <text class="dd-txt-ink" x="540" y="832" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INET ip_address</text>
        <text class="dd-txt-ink" x="540" y="850" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT user_agent</text>
        <text class="dd-txt-ink" x="540" y="868" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP expires_at</text>
        <text class="dd-txt-ink" x="540" y="886" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="68" y="1048" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="68" y="1048" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="68" y1="1092" x2="260" y2="1092" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="80" y="1063" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="80" y="1082" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">authorization_codes</text>
        <text class="dd-txt-ink" x="80" y="1108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR code_hash PK</text>
        <text class="dd-txt-ink" x="80" y="1126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR client_id FK</text>
        <text class="dd-txt-ink" x="80" y="1144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="80" y="1162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT redirect_uri</text>
        <text class="dd-txt-ink" x="80" y="1180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY scopes</text>
        <text class="dd-txt-ink" x="80" y="1198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR code_challenge</text>
        <text class="dd-txt-ink" x="80" y="1216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP consumed_at</text>
        <text class="dd-txt-ink" x="80" y="1234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="300" y="76" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="300" y="76" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="300" y1="120" x2="492" y2="120" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="312" y="91" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="312" y="110" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">oauth_clients</text>
        <text class="dd-txt-ink" x="312" y="136" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR client_id PK</text>
        <text class="dd-txt-ink" x="312" y="154" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR client_secret_hash</text>
        <text class="dd-txt-ink" x="312" y="172" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM client_type</text>
        <text class="dd-txt-ink" x="312" y="190" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY redirect_uris</text>
        <text class="dd-txt-ink" x="312" y="208" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY allowed_scopes</text>
        <rect class="dd-mask" x="300" y="1104" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="300" y="1104" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="300" y1="1148" x2="492" y2="1148" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="312" y="1119" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="312" y="1138" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">user_roles</text>
        <text class="dd-txt-ink" x="312" y="1164" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id PK, FK</text>
        <text class="dd-txt-ink" x="312" y="1182" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID role_id PK, FK</text>
        <rect class="dd-mask" x="532" y="104" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="532" y="104" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="532" y1="148" x2="724" y2="148" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="544" y="119" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="544" y="138" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">roles</text>
        <text class="dd-txt-ink" x="544" y="164" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID role_id PK</text>
        <text class="dd-txt-ink" x="544" y="182" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name UK</text>
        <rect class="dd-mask" x="532" y="1104" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="532" y="1104" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="532" y1="1148" x2="724" y2="1148" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="544" y="1119" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="544" y="1138" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">role_permissions</text>
        <text class="dd-txt-ink" x="544" y="1164" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID role_id PK, FK</text>
        <text class="dd-txt-ink" x="544" y="1182" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID permission_id PK, FK</text>
        <rect class="dd-mask" x="300" y="460" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="300" y="460" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="300" y1="504" x2="492" y2="504" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="312" y="475" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="312" y="494" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">permissions</text>
        <text class="dd-txt-ink" x="312" y="520" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID permission_id PK</text>
        <text class="dd-txt-ink" x="312" y="538" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR resource</text>
        <text class="dd-txt-ink" x="312" y="556" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR action</text>
        <rect class="dd-mask" x="300" y="1316" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="300" y="1316" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="300" y1="1360" x2="492" y2="1360" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="312" y="1331" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="312" y="1350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">audit_logs</text>
        <text class="dd-txt-ink" x="312" y="1376" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID log_id PK</text>
        <text class="dd-txt-ink" x="312" y="1394" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="312" y="1412" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR event_type</text>
        <text class="dd-txt-ink" x="312" y="1430" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INET ip_address</text>
        <text class="dd-txt-ink" x="312" y="1448" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT user_agent</text>
        <text class="dd-txt-ink" x="312" y="1466" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB metadata_json</text>
        <text class="dd-txt-ink" x="312" y="1484" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <line class="dd-rule" x1="40" y1="1532" x2="952" y2="1532" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1548" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1558" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1566" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1558" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1566" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

### Registration Flow

1. **User registers** -- A new `users` row is created with email, password_hash (Argon2id), email_verified=false, status=active.

2. **Email verification** -- A signed verification token is emailed to the user. On click, email_verified is set to true. Unverified users may have limited access.

3. **MFA enrollment (optional)** -- User enrolls a TOTP app or WebAuthn key. A `mfa_credentials` row is created with the encrypted secret. `users.mfa_enabled` is set to true.

```html preview title="Registration Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Registration Flow</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Registration Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1256" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-auth-sso-system-2-2-title 27-auth-sso-system-2-2-desc">
        <title id="27-auth-sso-system-2-2-title">Registration Flow</title>
        <desc id="27-auth-sso-system-2-2-desc">Architecture diagram for Registration Flow illustrating relationships across User submits registration email + password, Create users row password_hash = Argon2id email_verified = false, Send signed verification token vi</desc>
        <defs>
          <pattern id="27-auth-sso-system-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-auth-sso-system-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-auth-sso-system-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-auth-sso-system-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-auth-sso-system-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-auth-sso-system-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 472,108 V 128 H 476 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 468,244 V 261 Q 468,264 465,264 H 465 Q 462,264 462,267 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 480,368 V 388 H 484 V 432" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-auth-sso-system-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,500 V 512 Q 449,520 441,520 H 388 Q 380,520 380,528 V 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 495,500 V 528 Q 495,536 503,536 H 590 Q 598,536 598,544 V 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 384,636 V 648 Q 384,656 392,656 H 457 Q 465,656 465,664 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 453,764 V 776 Q 453,784 461,784 H 464 Q 472,784 472,792 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,916 V 929 Q 472,936 465,936 H 465 Q 458,936 458,943 V 980" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 499,764 V 792 Q 499,800 507,800 H 680 Q 688,800 688,808 V 1048 Q 688,1056 680,1056 H 511 Q 503,1056 503,1064 V 1116" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,1036 V 1064 Q 470,1072 462,1072 H 453 Q 445,1072 445,1080 V 1116" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,368 V 388 H 484 V 432"/>
        <rect class="dd-mask" x="398" y="527" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="536" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="534" y="517" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="526" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="480" y="808" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="496" y="817" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="696" y="922" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="708" y="931" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User submits registration, Create users row">
          <rect class="dd-mask" x="364" y="48" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="48" width="216" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User submits registration</text>
          <text class="dd-txt-muted" x="472" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">email + password</text>
          <rect class="dd-mask" x="380" y="172" width="184" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="380" y="172" width="184" height="72" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create users row</text>
          <text class="dd-txt-muted" x="472" y="216" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">password_hash = Argon2id ·</text>
          <text class="dd-txt-muted" x="472" y="229" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">email_verified = false</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Send signed verification">
          <rect class="dd-mask" x="364" y="308" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="308" width="212" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send signed verification</text>
          <text class="dd-txt-muted" x="470" y="352" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">token via email</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: User clicks">
          <rect class="dd-mask" x="396" y="432" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="432" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="438" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="424" y="447" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="469" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User clicks</text>
          <text class="dd-txt-muted" x="472" y="487" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">verification link?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Set email_verified = true, Limited access">
          <rect class="dd-mask" x="272" y="580" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="580" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="380" y="612" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set email_verified = true</text>
          <rect class="dd-mask" x="528" y="580" width="140" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="580" width="140" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="598" y="612" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Limited access</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Enroll MFA?">
          <rect class="dd-mask" x="396" y="700" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="700" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="706" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="715" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="743" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Enroll MFA?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Create mfa_credentials">
          <rect class="dd-mask" x="360" y="844" width="224" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="360" y="844" width="224" height="72" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="472" y="870" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create mfa_credentials</text>
          <text class="dd-txt-muted" x="472" y="888" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">encrypted TOTP secret or WebAuthn</text>
          <text class="dd-txt-muted" x="472" y="901" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">key</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Set mfa_enabled = true">
          <rect class="dd-mask" x="372" y="980" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="980" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1012" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set mfa_enabled = true</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Registration complete">
          <rect class="dd-mask" x="376" y="1116" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1116" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1148" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Registration complete</text>
        </g>
        <line class="dd-rule" x1="40" y1="1204" x2="920" y2="1204" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1220" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1232" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1240" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1232" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1240" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1232" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1240" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-security" x="385" y="1232" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="405" y="1240" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

### Login Flow

4. **Credential check** -- User submits email and password. The system loads the user, checks `status` (not suspended/deactivated), checks `locked_until` (not locked). If `failed_login_attempts` exceeds threshold (e.g., 5), the account is locked for a duration.

5. **Password verification** -- The submitted password is hashed with Argon2id and compared to `password_hash`. On failure, `failed_login_attempts` is incremented and an audit_log entry is created (event_type=login_failed).

6. **MFA challenge** -- If `mfa_enabled=true`, the user must provide a second factor. The system loads `mfa_credentials` and verifies the TOTP code, WebAuthn assertion, or backup code. Audit logged.

7. **Session creation** -- On success, a `sessions` row is created. The refresh token is generated, hashed, and stored as `refresh_token_hash`. An access token (JWT, short-lived, 15-minute TTL) is issued. `failed_login_attempts` is reset to 0.

```html preview title="Login Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login Flow</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Login Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1796" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-auth-sso-system-3-3-title 27-auth-sso-system-3-3-desc">
        <title id="27-auth-sso-system-3-3-title">Login Flow</title>
        <desc id="27-auth-sso-system-3-3-desc">Architecture diagram for Login Flow illustrating relationships across User submits email + password, Account status active?, Reject: account suspended/deactivated, Account locked? locked_until &gt; now and 14 related compon</desc>
        <defs>
          <pattern id="27-auth-sso-system-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-auth-sso-system-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-auth-sso-system-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-auth-sso-system-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-auth-sso-system-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-auth-sso-system-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 462,104 V 121 Q 462,124 459,124 H 459 Q 456,124 456,127 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-auth-sso-system-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 437,236 V 248 Q 437,256 429,256 H 372 Q 364,256 364,264 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 483,236 V 264 Q 483,272 491,272 H 572 Q 580,272 580,280 V 316" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 557,384 V 396 Q 557,404 549,404 H 334 Q 326,404 326,412 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 603,384 V 412 Q 603,420 595,420 H 592 Q 584,420 584,428 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 576,524 V 536 Q 576,544 568,544 H 476 Q 468,544 468,552 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 487,656 V 668 Q 487,676 495,676 H 748 Q 756,676 756,684 V 1092 Q 756,1100 748,1100 H 411 Q 403,1100 403,1108 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 374,1268 V 1280 Q 374,1288 366,1288 H 356 Q 348,1288 348,1296 V 1348" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 321,1416 V 1428 Q 321,1436 313,1436 H 264 Q 256,1436 256,1444 V 1512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 367,1416 V 1444 Q 367,1452 375,1452 H 424 Q 432,1452 432,1460 V 1512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 441,656 V 687 Q 441,692 446,692 H 447 Q 452,692 452,697 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 491,800 V 812 Q 491,820 499,820 H 764 Q 772,820 772,828 V 1108 Q 772,1116 764,1116 H 603 Q 595,1116 595,1124 V 1200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 445,800 V 828 Q 445,836 453,836 H 464 Q 472,836 472,844 V 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 465,952 V 964 Q 465,972 457,972 H 456 Q 448,972 448,980 V 1016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 429,1080 V 1124 Q 429,1132 421,1132 H 409 a 6,6 0 0,0 -12,0 H 353 Q 345,1132 345,1140 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 475,1080 V 1140 Q 475,1148 483,1148 H 545 Q 553,1148 553,1156 V 1200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 570,1256 V 1300 Q 570,1304 566,1304 H 566 Q 562,1304 562,1308 V 1352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 566,1412 V 1460 Q 566,1468 574,1468 H 630 Q 638,1468 638,1476 V 1512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 642,1572 V 1584 Q 642,1592 634,1592 H 468 Q 460,1592 460,1600 V 1636" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-3-3-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 462,104 V 121 Q 462,124 459,124 H 459 Q 456,124 456,127 V 168"/>
        <rect class="dd-mask" x="388" y="263" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="272" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="516" y="253" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="532" y="262" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="426" y="385" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="442" y="394" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="592" y="436" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="604" y="445" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="764" y="882" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="776" y="891" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="264" y="1468" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="280" y="1477" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="388" y="1433" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="1442" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="460" y="708" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="476" y="717" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="780" y="962" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="792" y="971" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="480" y="852" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="496" y="861" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="375" y="1113" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="387" y="1122" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="498" y="1129" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="1138" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User submits email + password, Account status">
          <rect class="dd-mask" x="372" y="48" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="372" y="48" width="180" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User submits email +</text>
          <text class="dd-txt-ink" x="462" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">password</text>
          <rect class="dd-mask" x="384" y="168" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="168" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="412" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Account status</text>
          <text class="dd-txt-muted" x="460" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">active?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Reject, Account locked?">
          <rect class="dd-mask" x="264" y="320" width="200" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="320" width="200" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="364" y="346" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reject</text>
          <text class="dd-txt-muted" x="364" y="364" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">account suspended/deactivated</text>
          <rect class="dd-mask" x="504" y="316" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="316" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="322" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="532" y="331" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="580" y="353" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Account locked?</text>
          <text class="dd-txt-muted" x="580" y="371" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">locked_until &gt; now</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Reject: account locked, Hash password with Argon2id, Password">
          <rect class="dd-mask" x="228" y="464" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="228" y="464" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="326" y="496" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reject: account locked</text>
          <rect class="dd-mask" x="464" y="464" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="464" width="232" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="580" y="490" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hash password with Argon2id</text>
          <text class="dd-txt-muted" x="580" y="508" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Compare to password_hash</text>
          <rect class="dd-mask" x="384" y="588" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="588" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="594" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="603" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Password</text>
          <text class="dd-txt-muted" x="460" y="643" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">matches?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: mfa_enabled?">
          <rect class="dd-mask" x="384" y="736" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="736" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="742" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="751" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="779" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">mfa_enabled?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: MFA challenge:, MFA valid?">
          <rect class="dd-mask" x="356" y="880" width="212" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="356" y="880" width="212" height="72" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="462" y="906" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MFA challenge:</text>
          <text class="dd-txt-muted" x="462" y="924" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">verify TOTP / WebAuthn / backup</text>
          <text class="dd-txt-muted" x="462" y="937" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">code</text>
          <rect class="dd-mask" x="384" y="1016" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1016" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="1022" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="1031" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="1059" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MFA valid?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Increment failed_login_attempts, Create session">
          <rect class="dd-mask" x="280" y="1192" width="188" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="280" y="1192" width="188" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="374" y="1219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Increment</text>
          <text class="dd-txt-ink" x="374" y="1234" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">failed_login_attempts</text>
          <text class="dd-txt-muted" x="374" y="1252" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Log audit: login_failed</text>
          <rect class="dd-mask" x="508" y="1200" width="140" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="1200" width="140" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="578" y="1232" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create session</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Attempts &gt;, Lock account, Return error">
          <rect class="dd-mask" x="268" y="1348" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="1348" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="276" y="1354" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="296" y="1363" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="344" y="1385" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Attempts &gt;</text>
          <text class="dd-txt-muted" x="344" y="1403" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">threshold?</text>
          <rect class="dd-mask" x="188" y="1512" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="188" y="1512" width="136" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="256" y="1538" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lock account</text>
          <text class="dd-txt-muted" x="256" y="1556" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Set locked_until</text>
          <rect class="dd-mask" x="364" y="1512" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="1512" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="432" y="1544" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return error</text>
          <rect class="dd-mask" x="460" y="1352" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="460" y="1352" width="196" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="558" y="1378" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generate refresh token</text>
          <text class="dd-txt-muted" x="558" y="1396" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Store hash in sessions</text>
          <rect class="dd-mask" x="540" y="1512" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="540" y="1512" width="196" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="638" y="1538" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Issue JWT access token</text>
          <text class="dd-txt-muted" x="638" y="1556" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">15-min TTL</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Reset failed_login_attempts = 0">
          <rect class="dd-mask" x="344" y="1636" width="232" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="344" y="1636" width="232" height="76" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="1663" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reset failed_login_attempts</text>
          <text class="dd-txt-ink" x="460" y="1678" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">= 0</text>
          <text class="dd-txt-muted" x="460" y="1696" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Log audit: login_success</text>
        </g>
        <line class="dd-rule" x1="40" y1="1744" x2="920" y2="1744" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1760" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1772" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1780" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1772" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1780" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="1772" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1780" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="385" y="1772" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="405" y="1780" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="515" y="1772" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1780" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Social Login Flow

8. **OAuth redirect** -- User clicks "Login with Google." The system redirects to Google with client_id, redirect_uri, scope, and a PKCE code_challenge.

9. **Authorization callback** -- Google redirects back with an authorization code. The system exchanges it for tokens, extracts the provider_user_id, and looks up `social_identities`. If found, log in the linked user. If not found, create a new user and social_identity.

```html preview title="Social Login Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Social Login Flow</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Social Login Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1268" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-auth-sso-system-4-4-title 27-auth-sso-system-4-4-desc">
        <title id="27-auth-sso-system-4-4-title">Social Login Flow</title>
        <desc id="27-auth-sso-system-4-4-desc">Architecture diagram for Social Login Flow illustrating relationships across User clicks Login with Google, Redirect to Google with client_id, redirect_uri, scope, PKCE code_challenge, User authorizes at Google, Google r</desc>
        <defs>
          <pattern id="27-auth-sso-system-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-auth-sso-system-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-auth-sso-system-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-auth-sso-system-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-auth-sso-system-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-auth-sso-system-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 470,104 V 121 Q 470,124 473,124 H 473 Q 476,124 476,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 480,240 V 252 Q 480,260 472,260 H 472 Q 464,260 464,268 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 484,360 V 372 Q 484,380 476,380 H 468 Q 460,380 460,388 V 424" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 473,484 V 501 Q 473,504 470,504 H 470 Q 467,504 467,507 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-accent" d="M 470,608 V 628 H 472 V 672" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-auth-sso-system-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 497,740 V 752 Q 497,760 505,760 H 684 Q 692,760 692,768 V 1040 Q 692,1048 684,1048 H 519 Q 511,1048 511,1056 V 1124" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 447,740 V 768 Q 447,776 455,776 H 464 Q 472,776 472,784 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 457,888 V 900 Q 457,908 449,908 H 378 Q 370,908 370,916 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 503,888 V 916 Q 503,924 511,924 H 584 Q 592,924 592,932 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 374,1028 V 1056 Q 374,1064 382,1064 H 425 Q 433,1064 433,1072 V 1124" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 596,1028 V 1072 Q 596,1080 588,1080 H 517 a 6,6 0 0,0 -12,0 H 480 Q 472,1080 472,1088 V 1124" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-4-4-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 470,608 V 628 H 472 V 672"/>
        <rect class="dd-mask" x="700" y="898" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="716" y="907" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="480" y="792" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="492" y="801" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="398" y="915" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="924" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="536" y="905" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="548" y="914" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User clicks Login with Google, Redirect to Google with">
          <rect class="dd-mask" x="372" y="48" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="48" width="196" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User clicks Login with</text>
          <text class="dd-txt-ink" x="470" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Google</text>
          <rect class="dd-mask" x="360" y="168" width="224" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="360" y="168" width="224" height="72" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="194" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redirect to Google with</text>
          <text class="dd-txt-muted" x="472" y="212" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">client_id, redirect_uri, · scope,</text>
          <text class="dd-txt-muted" x="472" y="225" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PKCE code_challenge</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: User authorizes at Google">
          <rect class="dd-mask" x="364" y="304" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="364" y="304" width="216" height="56" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="472" y="336" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User authorizes at Google</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Google redirects back">
          <rect class="dd-mask" x="376" y="424" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="376" y="424" width="188" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="470" y="450" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Google redirects back</text>
          <text class="dd-txt-muted" x="470" y="468" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with authorization code</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Exchange code for tokens">
          <rect class="dd-mask" x="364" y="548" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="548" width="212" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="574" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Exchange code for tokens</text>
          <text class="dd-txt-muted" x="470" y="592" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Extract provider_user_id</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: social_identities">
          <rect class="dd-mask" x="392" y="672" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="672" width="160" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="678" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="687" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="709" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">social_identities</text>
          <text class="dd-txt-muted" x="472" y="727" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">record exists?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Email matches">
          <rect class="dd-mask" x="396" y="820" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="396" y="820" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="404" y="826" width="40" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="424" y="835" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="857" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Email matches</text>
          <text class="dd-txt-muted" x="472" y="875" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">existing user?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Prompt to link accounts, Create new user +">
          <rect class="dd-mask" x="268" y="968" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="268" y="968" width="204" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="370" y="994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prompt to link accounts</text>
          <text class="dd-txt-muted" x="370" y="1012" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Create social_identity row</text>
          <rect class="dd-mask" x="512" y="968" width="160" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="512" y="968" width="160" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create new user +</text>
          <text class="dd-txt-muted" x="592" y="1012" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">social_identity row</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Log in linked user">
          <rect class="dd-mask" x="388" y="1124" width="168" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="1124" width="168" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="1150" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Log in linked user</text>
          <text class="dd-txt-muted" x="472" y="1168" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Create session</text>
        </g>
        <line class="dd-rule" x1="40" y1="1216" x2="920" y2="1216" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1232" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="1244" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1252" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="150" y="1244" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1252" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="260" y="1244" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="280" y="1252" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="390" y="1244" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="410" y="1252" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### API Authorization Flow

10. **Token validation** -- Each API request includes an access token (JWT). The system validates the signature, checks expiry, and extracts user_id and scopes.

11. **Permission check** -- The system loads the user's roles (via `user_roles`), resolves permissions (via `role_permissions` and `permissions`), and checks if the required resource+action is granted.

12. **Token refresh** -- When the access token expires, the client sends the refresh token. The system hashes it, looks up the matching session, verifies it is not revoked or expired, and issues a new access token.

### Logout Flow

13. **Session revocation** -- The session's `revoked_at` is set to NOW(). Subsequent refresh attempts with this session's token are rejected. The client discards its tokens.

14. **All events audit-logged** -- Every step above generates an `audit_logs` entry with event_type, user context, IP, and user_agent.

```html preview title="Logout Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Logout Flow</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Logout Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1112" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-auth-sso-system-5-5-title 27-auth-sso-system-5-5-desc">
        <title id="27-auth-sso-system-5-5-title">Logout Flow</title>
        <desc id="27-auth-sso-system-5-5-desc">Architecture diagram for Logout Flow illustrating relationships across API request with access token JWT, Validate JWT signature Check expiry, Token valid?, Refresh token available? and 12 related components.</desc>
        <defs>
          <pattern id="27-auth-sso-system-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-auth-sso-system-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-auth-sso-system-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-auth-sso-system-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-auth-sso-system-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-auth-sso-system-5-5-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 384,108 V 120 Q 384,128 376,128 H 354 Q 346,128 346,136 V 188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-accent" d="M 350,248 V 260 Q 350,268 358,268 H 360 Q 368,268 368,276 V 328" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-auth-sso-system-5-5-arrow-accent)"/>
        <path class="dd-line-muted" d="M 341,392 V 412 H 336 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 325,540 V 552 Q 325,560 333,560 H 356 Q 364,560 364,568 V 636" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 360,696 V 716 H 356 V 776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 328,844 V 856 Q 328,864 320,864 H 192 Q 184,864 184,872 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 380,844 V 874 Q 380,880 386,880 H 387 Q 393,880 393,886 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 371,540 V 568 Q 371,576 379,576 H 884 Q 892,576 892,584 V 888 Q 892,896 884,896 H 443 Q 435,896 435,904 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 387,392 V 420 Q 387,428 395,428 H 558 Q 566,428 566,436 V 480" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 570,536 V 592 H 574 V 636" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 578,696 V 729 Q 578,732 581,732 H 581 Q 584,732 584,735 V 776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 549,844 V 904 Q 549,912 557,912 H 580 Q 588,912 588,920 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 603,844 V 920 Q 603,928 611,928 H 774 Q 782,928 782,936 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 560,104 V 136 Q 560,144 568,144 H 586 Q 594,144 594,152 V 188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 598,244 V 276 Q 598,284 590,284 H 564 Q 556,284 556,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-auth-sso-system-5-5-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 350,248 V 260 Q 350,268 358,268 H 360 Q 368,268 368,276 V 328"/>
        <rect class="dd-mask" x="344" y="436" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="356" y="445" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="372" y="592" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="388" y="601" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="240" y="845" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="256" y="854" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="401" y="920" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="413" y="929" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="620" y="557" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="632" y="566" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="460" y="409" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="476" y="418" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="557" y="872" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="573" y="881" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="680" y="909" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="692" y="918" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: API request with, User logs out">
          <rect class="dd-mask" x="308" y="48" width="152" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="308" y="48" width="152" height="60" rx="20" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="384" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API request with</text>
          <text class="dd-txt-muted" x="384" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">access token JWT</text>
          <rect class="dd-mask" x="500" y="48" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="48" width="136" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User logs out</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Validate JWT signature, Set session.revoked_at = NOW">
          <rect class="dd-mask" x="248" y="188" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="248" y="188" width="196" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="346" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Validate JWT signature</text>
          <text class="dd-txt-muted" x="346" y="232" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Check expiry</text>
          <rect class="dd-mask" x="484" y="188" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="188" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="590" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set session.revoked_at =</text>
          <text class="dd-txt-ink" x="590" y="228" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NOW</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Token valid?, Subsequent refresh">
          <rect class="dd-mask" x="292" y="328" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="328" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="334" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="320" y="343" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="368" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Token valid?</text>
          <rect class="dd-mask" x="484" y="328" width="168" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="328" width="168" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="354" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Subsequent refresh</text>
          <text class="dd-txt-muted" x="568" y="372" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">attempts rejected</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Refresh token, Extract user_id + scopes">
          <rect class="dd-mask" x="268" y="472" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="472" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="276" y="478" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="296" y="487" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="344" y="509" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Refresh token</text>
          <text class="dd-txt-muted" x="344" y="527" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">available?</text>
          <rect class="dd-mask" x="460" y="480" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="460" y="480" width="212" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="566" y="512" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Extract user_id + scopes</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Hash refresh token, Load user_roles">
          <rect class="dd-mask" x="280" y="636" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="636" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="364" y="662" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hash refresh token</text>
          <text class="dd-txt-muted" x="364" y="680" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Look up session</text>
          <rect class="dd-mask" x="488" y="636" width="172" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="488" y="636" width="172" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="574" y="662" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load user_roles</text>
          <text class="dd-txt-muted" x="574" y="680" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Resolve role_permissions</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Session active?, Required resource +">
          <rect class="dd-mask" x="280" y="776" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="776" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="782" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="308" y="791" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="364" y="813" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Session active?</text>
          <text class="dd-txt-muted" x="364" y="831" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Not revoked or expired?</text>
          <rect class="dd-mask" x="488" y="776" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="776" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="782" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="516" y="791" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="576" y="813" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Required resource +</text>
          <text class="dd-txt-muted" x="576" y="831" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">action granted?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Issue new access token JWT, Force re-login, Allow request">
          <rect class="dd-mask" x="72" y="972" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="72" y="972" width="224" height="56" rx="20" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="184" y="1004" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Issue new access token JWT</text>
          <rect class="dd-mask" x="336" y="972" width="140" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="336" y="972" width="140" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="406" y="1004" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Force re-login</text>
          <rect class="dd-mask" x="516" y="972" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="516" y="972" width="136" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="584" y="1004" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Allow request</text>
          <rect class="dd-mask" x="692" y="972" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="692" y="972" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="782" y="1004" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return 403 Forbidden</text>
        </g>
        <line class="dd-rule" x1="40" y1="1060" x2="920" y2="1060" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1076" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-security" x="40" y="1088" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="60" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="170" y="1088" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="190" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="280" y="1088" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="395" y="1088" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="515" y="1088" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

## Interview Discussion Points

**Q: Why not store the access token in the database?**
Access tokens are JWTs that are validated by signature, not by database lookup. This is stateless verification -- every API request does NOT hit the database. Only refresh tokens (long-lived) are tracked in sessions for revocation.

**Q: How do you handle token revocation if JWTs are stateless?**
Short TTL (15 minutes) means revocation takes effect within 15 minutes at most. For immediate revocation, maintain a small in-memory blocklist (Redis) of revoked JWT IDs (jti) that is checked on each request. The blocklist only needs to hold tokens for their remaining TTL.

**Q: Why RBAC instead of ABAC (Attribute-Based Access Control)?**
RBAC is simpler to reason about and audit. For most applications, the combination of roles and fine-grained permissions (resource + action) is sufficient. ABAC adds context-aware rules (e.g., "can edit only their own orders") which can be layered on top of RBAC at the application level.

**Q: How do you handle account linking (user has both password and Google login)?**
The `social_identities` table supports multiple providers per user. When a user with an existing password account logs in via Google for the first time, and the email matches, prompt them to link accounts (after verifying ownership of both). This creates a social_identities row linked to their existing user_id.
