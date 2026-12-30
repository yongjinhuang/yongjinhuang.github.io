# Sustainable Personal Life Vlogging: Capturing Memories Without Living Behind a Screen

Personal life vlogging has an unfortunate reputation because commercial YouTube culture turned the word "vlog" into an exhausting performance: talking loudly into a wide-angle lens in public, staging fake morning routines, obsessing over click-through rates, and spending 20 hours every weekend editing a 10-minute video. Under that model, 95% of software engineers who buy a nice camera quit within six weeks. The camera collects dust in a drawer, and five years of their thirties pass with nothing left behind except scattered, unsearchable phone photos of receipts and lunch plates.

This curriculum designs the exact opposite system: **low-friction, cinema-inspired personal memory capture built for a full-time engineer who wants to sustain the habit for 10 to 30 years**. Your primary audience is not an algorithm. Your primary audience is your 50-year-old self, your parents as they grow older, your partner, and the handful of close friends who shared those years with you.

---

## 1. The Core Philosophy: Memory Architecture vs Content Treadmill

When you approach personal filmmaking as an engineer, your first step is defining the system's objective function. Commercial creators optimize for **viewer retention per impression**. Personal life archivists optimize for **emotional recall per unit of life disruption**.

| Dimension | Commercial Content Treadmill | Sustainable Personal Life Archive |
| :--- | :--- | :--- |
| **Primary Audience** | Strangers scrolling an algorithmic feed | Future self (5, 10, 30 years out), family, close friends |
| **Success Metric** | Views, first-30-second retention, sponsorships | Rewatchability in 2040, authenticity of voice and place |
| **Shooting Footprint** | 2 to 4 hours of staging, retakes, lighting setup | Under 15 minutes of cumulative recording per day |
| **Camera Rig** | Heavy mirrorless body, gimbal, shotgun mic, VND rig | Pocket-sized kit: iPhone Pro + DJI Osmo Pocket 3 |
| **Pacing Style** | Hyper-cut every 1.5 seconds, loud sound effects | Breathing room, J/L-cuts, ambient soundscapes, natural rhythm |
| **Publishing Cadence** | Strict weekly upload schedule or channel dies | Event-driven and seasonal; zero guilt during busy sprints |
| **Archive Longevity** | Raw files deleted or lost on random portable drives | Structured 3-2-1 NAS + offsite cloud vault with clean masters |

### The Presence Paradox (And How to Solve It)

The most common objection to recording your life is: *"If I am filming the moment, I am not living the moment."*

That happens only when your shooting workflow requires **continuous cognitive decision-making**—fiddling with ISO, balancing a 3-axis gimbal, checking focus peaking, or asking friends to "do that again." When you strip camera operation down to pre-configured hardware presets and instinctive 6-second micro-habits, filming a dinner with friends takes **45 seconds out of a 3-hour evening**:

1. **10 seconds walking up to the restaurant**: One establishing wide shot of the street sign and warm window light.
2. **15 seconds when dishes arrive**: Three 5-second close-ups of steam, chopsticks, and hands pouring tea.
3. **20 seconds mid-dinner**: Set the Osmo Pocket 3 unobtrusively at the corner of the table capturing ambient laughter while you eat and talk with zero screen interaction.

For the remaining 2 hours and 59 minutes, the camera is off and in your pocket. Five years later, that 45-second cluster edits into a 25-second scene that brings back the exact smell, voices, and atmosphere of that night.

---

## 2. System Architecture & Curriculum Map

A sustainable creator workflow is a four-stage pipeline: **Intention & Capture -> Fast Ingest -> 2-Hour Assembly Edit -> 30-Year Vault**. Friction at any single stage causes a backlog of unedited SD cards, which creates psychological guilt, which stops you from picking up the camera next weekend.

```html preview title="System Architecture & Curriculum Map"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>System Architecture &amp; Curriculum Map</title>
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
      max-width: 3064px;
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
    svg { display: block; width: 100%; min-width: 3064px; }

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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>System Architecture &amp; Curriculum Map</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 3064 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">System Architecture &amp; Curriculum Map</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 2. System Architecture &amp; Curriculum Map illustrating relationships across Pocket Kit Ready iPhone Pro + Osmo Pocket 3, 5-Shot B-Roll Clusters Under 15 min filming / day, Diegetic Soundscapes and </desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="116" width="856" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="120" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="134" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">STAGE 1: LOW-FRICTION…</text>
        <rect class="dd-zone" x="1012" y="116" width="508" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="1024" y="120" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1090" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">STAGE 2: VERIFIED ING…</text>
        <rect class="dd-zone" x="1620" y="116" width="760" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="1632" y="120" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1694" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">STAGE 3: 2-HOUR EDIT</text>
        <rect class="dd-zone" x="2480" y="116" width="544" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="2492" y="120" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="2558" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">STAGE 4: 30-YEAR ARCH…</text>
        <path class="dd-line-accent" d="M 256,178 H 292 V 182 H 388" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 584,174 H 614 Q 620,174 620,180 V 180 Q 620,186 626,186 H 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1196,170 H 1224 Q 1232,170 1232,178 V 182 Q 1232,190 1240,190 H 1328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1796,166 H 1826 Q 1832,166 1832,172 V 172 Q 1832,178 1838,178 H 1928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 2080,178 H 2212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 2672,178 H 2804" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 896,178 H 1028" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1504,178 H 1636" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 2364,178 H 2496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 256,178 H 292 V 182 H 388"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Pocket Kit Ready, 5-Shot B-Roll Clusters">
          <rect class="dd-mask" x="72" y="144" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="144" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pocket Kit Ready</text>
          <text class="dd-txt-muted" x="164" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">iPhone Pro + Osmo Pocket 3</text>
          <rect class="dd-mask" x="388" y="144" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="388" y="144" width="196" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="396" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="412" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="486" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5-Shot B-Roll Clusters</text>
          <text class="dd-txt-muted" x="486" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Under 15 min filming / day</text>
          <text class="dd-wm-accent" x="576" y="206" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Diegetic Soundscapes">
          <rect class="dd-mask" x="716" y="144" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="716" y="144" width="180" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="724" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="740" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="806" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Diegetic Soundscapes</text>
          <text class="dd-txt-muted" x="806" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Authentic Moments</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Post-Shoot Offload">
          <rect class="dd-mask" x="1028" y="144" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1028" y="144" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1036" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1050" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1112" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Post-Shoot Offload</text>
          <text class="dd-txt-muted" x="1112" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">NVMe Working SSD</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: YYYY-MM-DD Taxonomy">
          <rect class="dd-mask" x="1328" y="144" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1328" y="144" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1336" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1350" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1416" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">YYYY-MM-DD Taxonomy</text>
          <text class="dd-txt-muted" x="1416" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Aggressive Culling</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Selects Stringout, J/L-Cuts, B-Roll">
          <rect class="dd-mask" x="1636" y="144" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1636" y="144" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1644" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1658" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1716" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Selects Stringout</text>
          <text class="dd-txt-muted" x="1716" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Radio Edit Spine</text>
          <rect class="dd-mask" x="1928" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1928" y="144" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1936" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1954" y="159" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="2004" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">J/L-Cuts, B-Roll</text>
          <text class="dd-txt-muted" x="2004" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and 2-Node Log Grade</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Mix to -14 LUFS">
          <rect class="dd-mask" x="2212" y="144" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="2212" y="144" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="2220" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="2234" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="2288" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mix to -14 LUFS</text>
          <text class="dd-txt-muted" x="2288" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Master Export</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: NAS RAID Warm Vault">
          <rect class="dd-mask" x="2496" y="144" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="2496" y="144" width="176" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="2504" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="2518" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="2584" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NAS RAID Warm Vault</text>
          <text class="dd-txt-muted" x="2584" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Btrfs / ZFS Scrubbing</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Encrypted Offsite Cloud">
          <rect class="dd-mask" x="2804" y="144" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="2804" y="144" width="204" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="2812" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="2826" y="159" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="2906" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Encrypted Offsite Cloud</text>
          <text class="dd-txt-muted" x="2906" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Annual Highlight Reel</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="3024" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="392" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-security" x="275" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="295" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="405" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="515" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### Clickable Curriculum Table of Contents

Work through the modules in sequence. Each guide is designed as a standalone operational reference with checklists, exact metrics, and failure recovery protocols:

1. **[01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md](01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md) — How to Structure & Shoot a Compelling Personal Vlog**
   - The 3 timeless personal vlog archetypes: *Story-Driven Day/Weekend*, *Quiet Cinematic/ASMR Life Log*, and *Travel Chapter Film*.
   - The **5-Shot B-Roll Cluster Method** so your editing self never runs out of cutaways or suffers awkward jump cuts.
   - Capturing seamless in-camera transitions, ambient room tone, and unforced human moments in under 15 minutes of filming per day.
2. **[02-FAST-VIDEO-EDITING-WORKFLOW.md](02-FAST-VIDEO-EDITING-WORKFLOW.md) — The 2-Hour Vlog Edit: CapCut Pro, DaVinci Resolve & Final Cut Pro Workflows**
   - The **5-Stage Assembly Line** (Stringout -> Radio Edit A-Roll -> J/L-Cut Pacing -> B-Roll & Match Cuts -> Color & Audio Polish) that prevents perfectionist paralysis.
   - Side-by-side NLE selection guide (CapCut Desktop Pro vs Final Cut Pro vs DaVinci Resolve) and high-velocity `J-K-L` + ripple-trim keyboard muscle memory.
   - Reproducible 2-node color grading for **DJI D-Log M** and **Apple Log**, plus clean `-14 LUFS` audio mixing and understated editorial typography.
3. **[03-MEDIA-MANAGEMENT-NAS-AND-LIFE-ARCHIVE.md](03-MEDIA-MANAGEMENT-NAS-AND-LIFE-ARCHIVE.md) — Bulletproof 3-2-1 Media Backup, NAS Setup & 30-Year Memory Archiving**
   - Post-shoot SD card and iPhone SSD ingest checklists, bit-rate storage math, and a future-proof `YYYY/YYYY-MM-DD_Event` folder taxonomy.
   - Smart pruning: what raw footage to delete, how to export archival clean masters, and how to prevent multi-terabyte bloat.
   - Full hardware and software blueprint: NVMe working SSD + 2/4-bay NAS RAID + client-side encrypted cloud backup + the **Annual Highlight Reel** ritual.

```html preview title="Clickable Curriculum Table of Contents"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Clickable Curriculum Table of Contents</title>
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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>Clickable Curriculum Table of Contents</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1032" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Clickable Curriculum Table of Contents</title>
        <desc id="00-readme-1-1-desc">Architecture diagram for Clickable Curriculum Table of Contents illustrating relationships across Start Here: 00-README.md, What is your current bottleneck?, 01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md Archetypes, 5-Shot</desc>
        <defs>
          <pattern id="00-readme-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 460,108 V 125 Q 460,128 463,128 H 463 Q 466,128 466,131 V 172" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 428,240 V 252 Q 428,260 436,260 H 448 Q 456,260 456,268 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 470,240 V 268 Q 470,276 478,276 H 588 Q 596,276 596,284 V 544 Q 596,552 588,552 H 505 Q 497,552 497,560 V 612" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 512,240 V 284 Q 512,292 520,292 H 604 Q 612,292 612,300 V 696 Q 612,704 604,704 H 501 Q 493,704 493,712 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 452,408 V 420 Q 452,428 460,428 H 466 Q 474,428 474,436 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 462,532 V 560 Q 462,568 454,568 H 431 Q 423,568 423,576 V 612" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 448,684 V 712 Q 448,720 440,720 H 427 Q 419,720 419,728 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 460,824 V 844 H 462 V 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 460,108 V 125 Q 460,128 463,128 H 463 Q 466,128 466,131 V 172"/>
        <rect class="dd-mask" x="464" y="292" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="301" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MY FOOTAGE FEEL…</text>
        <rect class="dd-mask" x="604" y="408" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="654" y="417" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">I HAVE 200 CLIP…</text>
        <rect class="dd-mask" x="620" y="492" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="670" y="501" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MY PHONE AND DR…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Start Here:">
          <rect class="dd-mask" x="392" y="48" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="48" width="136" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Start Here:</text>
          <text class="dd-txt-muted" x="460" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">00-README.md</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: What is your current">
          <rect class="dd-mask" x="372" y="172" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="172" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="178" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="187" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="462" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">What is your current</text>
          <text class="dd-txt-muted" x="462" y="227" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">bottleneck?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 01-VLOG-STORYTELLING-AND-SH…">
          <rect class="dd-mask" x="344" y="336" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="344" y="336" width="232" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01-VLOG-STORYTELLING-AND-SH…</text>
          <text class="dd-txt-muted" x="460" y="380" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Archetypes, 5-Shot Clusters, 15-Min</text>
          <text class="dd-txt-muted" x="460" y="393" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Habit</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Shoot One Weekend Log">
          <rect class="dd-mask" x="356" y="472" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="472" width="212" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="498" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shoot One Weekend Log</text>
          <text class="dd-txt-muted" x="462" y="516" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Max 40 Clips (Under 10 Min Raw)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 02-FAST-VIDEO-EDITING-WORKF…">
          <rect class="dd-mask" x="344" y="612" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="344" y="612" width="232" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="638" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02-FAST-VIDEO-EDITING-WORKF…</text>
          <text class="dd-txt-muted" x="460" y="656" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">5-Stage 2-Hour Pipeline, Log Color,</text>
          <text class="dd-txt-muted" x="460" y="669" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">-14 LUFS</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 03-MEDIA-MANAGEMENT-NAS-AND…">
          <rect class="dd-mask" x="344" y="764" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="344" y="764" width="232" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="460" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03-MEDIA-MANAGEMENT-NAS-AND…</text>
          <text class="dd-txt-muted" x="460" y="808" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">3-2-1 Backup, NAS RAID, 30-Year Vault</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Annual December Ritual:">
          <rect class="dd-mask" x="360" y="888" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="888" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="914" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Annual December Ritual:</text>
          <text class="dd-txt-muted" x="462" y="932" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">15-Minute Year-in-Review Film</text>
        </g>
        <line class="dd-rule" x1="40" y1="980" x2="920" y2="980" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="996" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1008" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1008" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1008" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="385" y="1008" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="405" y="1016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

## 3. Designing a 10-Year Cadence Alongside a Software Engineering Career

A demanding engineering job moves in cycles: calm feature weeks, intense architecture sprints, on-call rotations, public holidays, and international trips. A rigid rule like *"publish a 10-minute vlog every Sunday"* fails the first time production breaks or a deadline hits.

Instead, adopt a **tiered cadence architecture** where different energy levels map to different film formats:

| Format Tier | Target Frequency | Raw Footage Shot | Edit Time Budget | Final Runtime | Best Used When... |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 0: 10-Second Vault Clips** | 2 to 3x per week | 30 seconds total | 0 min (archived raw) | Stored for year-end | Busy sprint weeks; cooking dinner, gym PR, rainy commute |
| **Tier 1: Quiet Weekend Vignette** | 1 to 2x per month | 8 to 12 minutes | 45 to 75 minutes | 2 to 4 minutes | Slow Saturday coffee, hike, cooking a new dish, bookshop visit |
| **Tier 2: Story / Chapter Vlog** | Quarterly or per trip | 25 to 45 minutes | 2 to 3 hours | 6 to 12 minutes | 3-day trip, birthday, moving apartment, visiting parents |
| **Tier 3: Annual Life Film** | Once a year (late Dec) | Pulled from Vault | 4 to 6 hours | 12 to 20 minutes | Year-end reflection combining Tier 0-2 highlights + voiceover |

### The Shooting Ratio Law

In documentary filmmaking, the **shooting ratio** is defined as:

$$\text{Shooting Ratio} = \frac{\text{Total Raw Footage Duration}}{\text{Final Edited Film Duration}}$$

- Hollywood documentaries often shoot at $40:1$ to $100:1$ because they employ full-time assistant editors.
- Beginning vloggers accidentally shoot at $20:1$—recording 3 hours of walking footage for a 9-minute video—and then drown in review fatigue.
- **Your target personal vlog shooting ratio is $3:1$ to $5:1$.** For a crisp 6-minute weekend film, you should return home with **18 to 30 minutes of raw footage** (roughly 120 to 180 intentional 6-to-10-second clips plus 2 or 3 short voice notes). Keep your raw capture disciplined, and editing shrinks from a weekend chore into a relaxing two-hour evening session with tea or coffee.

---

## 4. Friction Elimination: The "Zero-Setup" Everyday Kit

Every extra zipper, cable, lens cap, or Bluetooth pairing step adds **activation energy**. In physics and behavioral psychology alike, doubling activation energy cuts habit frequency by an order of magnitude.

### The Two-Camera Pocket Ecosystem

For 98% of personal life scenarios, the combination of an **iPhone Pro** and a **DJI Osmo Pocket 3** beats a USD 3,500 full-frame mirrorless setup because **the best camera is the one that does not make your friends feel like they are on a television set**:

1. **iPhone Pro (Always on Body — Zero-Second Draw)**
   - **Strengths**: Weather-sealed (rain, kitchen steam, beach), true multi-focal-length framing (13mm ultra-wide, 24mm main, 48mm/77mm/120mm telephoto compression), superior HDR preview, Apple Log 10-bit flexibility.
   - **Role**: Spontaneous moments, rainy streets, cooking close-ups, architectural telephoto shots (`3x` or `5x` lens), Tier 0 daily vault clips.
2. **DJI Osmo Pocket 3 (Jacket Pocket / Small Sling — 2-Second Flip-to-Record)**
   - **Strengths**: 1-inch CMOS sensor (real low-light depth and natural optical roll-off), mechanical 3-axis gimbal stabilization without micro-jitter, effortless active-track face framing when solo, instant wireless connection to **DJI Mic 2**, and ultra-discreet form factor.
   - **Role**: Walking shots, night markets, indoor warm restaurants, sit-down reflections, placing on a counter to film yourself cooking or working hands-free.

### Pre-Flight Hardware Defaults (Set Once, Forget Forever)

Configure both devices once so turning them on immediately records matching footage:

- **Frame Rate**: Pick **one base frame rate** and stick to it across all cameras (`24 fps` or `30 fps` in 60Hz regions like North America/Japan/Taiwan; `25 fps` in 50Hz PAL regions like Mainland China/Europe if indoor LED flicker occurs, or adjust anti-flicker shutter). Use `60 fps` (`50 fps` in 50Hz regions) **only** when you consciously want $40\%$ to $50\%$ slow motion.
- **Resolution & Bit Depth**: `4K` (`3840x2160`), `10-bit HEVC (H.265)`. Avoid shooting uncompressed Apple ProRes 422 HQ for casual vlogging unless connected to an external SSD for a specific short project—a single 60-minute ProRes 422 HQ stream consumes roughly `790 GB`, whereas 10-bit HEVC Log or D-Log M consumes ~`40 to 55 GB/hr` with virtually indistinguishable Rec.709 grading latitude for personal films.
- **Color Profile**:
  - *Fastest turnaround (CapCut / zero-grade)*: Standard `Rec.709` / Normal color with `-1` sharpness and `-0.3 EV` exposure compensation to protect bright sky highlights.
  - *Best cinematic consistency (2-node LUT workflow)*: **DJI D-Log M (10-bit)** on Pocket 3 + **Apple Log (HEVC or ProRes LT)** on iPhone Pro.
- **White Balance Rule**: Never leave White Balance on `Auto (AWB)` once you start filming a scene—otherwise grass, skin tones, and walls shift from warm amber to cold cyan mid-clip. Tap to lock WB (`5500K` daylight, `4300K` shade/mixed indoor, `3200K` warm tungsten dinner) before hitting record.

### Gear Discipline: What Actually Moves the Needle vs Marketing Traps

Camera brands release new bodies every 12 months designed to trigger upgrade anxiety. Use this engineering ROI table before spending money:

| Upgrade Category | Real Impact on Personal Films | Buy / Skip Verdict |
| :--- | :--- | :--- |
| **Clean Wireless / Pocket Audio (DJI Mic 2)** | **Massive** — warm, intimate voice + wind protection | **Buy Once**; audio ages far better than resolution |
| **Snap-On Magnetic ND Filters (Pocket 3)** | **High** outdoors — preserves natural `1/50s` or `1/60s` motion blur in bright sun | **Buy** a simple `ND16 / ND64` magnetic set |
| **Fast NVMe Editing SSD + Home NAS** | **Massive** — removes ingest friction and storage anxiety | **Prioritize**; see [03-MEDIA-MANAGEMENT-NAS-AND-LIFE-ARCHIVE.md](03-MEDIA-MANAGEMENT-NAS-AND-LIFE-ARCHIVE.md) |
| **Upgrading `4K` Camera Body to `8K` Mirrorless** | **Near Zero** — adds `3x` weight, scares friends, quadruples file bloat | **Skip** unless shooting paid commercial client work |
| **Full-Size 3-Axis Mirrorless Gimbal** | **Negative** — 15-minute balancing setup kills spontaneity | **Skip**; Pocket 3 fits in your jeans pocket |

---

## 5. Privacy, Engineer OPSEC & The 4-Ring Sharing Model

You do **not** have to become a public internet personality to make vlogs. In fact, separating *making films* from *broadcasting publicly* removes 90% of creative self-consciousness. Decide every film's audience deliberately using the **4-Ring Distribution Model**:

| Sharing Ring | Audience | Delivery Channel | Editorial Freedom |
| :--- | :--- | :--- | :--- |
| **Ring 0: Personal Vault** | Only yourself (future 40/50/70-year-old you) | Local NAS + encrypted backup | 100% unfiltered honesty, career reflections, raw voice memos |
| **Ring 1: Family Cinema** | Partner, parents, siblings | Private Jellyfin / Immich album or AirDrop | Warm family dinners, hometown visits, uncut parent stories |
| **Ring 2: Inner Circle** | 5 to 15 close friends | **Unlisted** YouTube link or private cloud link | Group trips, hikes, housewarmings, annual highlight reels |
| **Ring 3: Public Portfolio** | General public | Public YouTube / Bilibili / Xiaohongshu | Curated travel chapters, desk/cooking craft, strict OPSEC |

### Mandatory OPSEC Check Before Sharing Any Ring 2 or Ring 3 Video

Modern `4K` sensors resolve tiny text across a room. Before uploading anything outside Ring 0/1, scan every desk, airport, and apartment clip for five accidental leaks:

1. **Work Screens & Employer IP**: Never film your company laptop screen showing proprietary source code, internal Slack channels, Jira tickets, internal `.corp` URLs, SSH keys, or `.env` files. Angle the camera from behind the monitor lid or blur the display in post.
2. **Home Address Geo-Markers**: Avoid filming the exact exterior entrance of your apartment building paired with visible street-number plaques or distinct window views facing identifiable intersections.
3. **Travel Barcodes & Passports**: Boarding pass QR/Aztec barcodes and visible `6-character PNR` booking codes allow strangers to look up your full legal name, passport details, and cancel return flights. Keep passports closed and boarding passes face-down.
4. **Badges & Credit Cards**: Tuck away corporate ID badges on lanyards and blur payment screens or shipping labels on kitchen packages.
5. **Bystander & Friend Consent**: Ask friends before posting candid conversations to public Ring 3 channels; default group dinners to **Ring 1/2 Unlisted** links so everyone can relax completely around you.

---

## 6. Failure Modes & Anti-Burnout Protocols

Even experienced creators hit predictable failure modes. Treat these as engineering incidents with concrete runbooks:

### Failure Mode 1: The "Unedited SD Card Backlog" Spiral
- **Symptom**: You return from a 10-day trip to Japan with 380 GB of footage, feel overwhelmed, put off editing for three months, and stop filming new weekends because you "haven't finished the Japan edit yet."
- **Root Cause**: Coupling *archival ingest* with *creative editing*, and attempting to edit a 40-minute chronological monster film.
- **Recovery Runbook**:
  1. **Decouple Ingest from Editing**: Offload and back up footage on the night you return (15 minutes). Once backed up in your `YYYY-MM-DD` vault, the memories are safe—even if you edit them two years from now.
  2. **Declare Vlog Bankruptcy Without Guilt**: Never block *today's* weekend vignette on *last quarter's* unfinished trip edit. Always edit the freshest memory first while emotional energy is high.
  3. **Shrink the Scope**: Instead of a 30-minute "All of Japan" documentary, cut a 3-minute single-song montage of your top 35 clips in 60 minutes. Done beats abandoned.

### Failure Mode 2: Over-Directing Real Life
- **Symptom**: Your partner, parents, or friends tense up or sigh whenever you pull out your camera.
- **Root Cause**: Asking non-creators to repeat actions, wait before eating hot food, or speak artificially "to the audience."
- **Recovery Runbook**:
  - **The One-Take Rule**: Real life gets **zero retakes**. If you missed the cheers at dinner, let it go and enjoy the drink.
  - **Hot Food First**: Never hold up a shared meal for more than 5 seconds. Shoot one fast close-up while chopsticks are already moving.
  - **Shoot Below Eye Level**: Hold the Pocket 3 at sternum/waist height rather than shoving a lens at eye level. People forget a chest-level pocket camera within seconds.

### Failure Mode 3: Perfectionist Timeline Paralysis
- **Symptom**: Spending 90 minutes auditioning 45 lo-fi tracks and tweaking color curves on Clip #3 before the rest of the timeline is even assembled.
- **Root Cause**: Violating stage separation—mixing *editorial architecture* (macro decisions) with *finishing polish* (micro decisions).
- **Recovery Runbook**: Enforce strict time-boxed stages from [02-FAST-VIDEO-EDITING-WORKFLOW.md](02-FAST-VIDEO-EDITING-WORKFLOW.md). Maintain a pre-curated local folder of 15 go-to instrumental tracks so music selection takes under 3 minutes, and lock your 2-node LUT preset so color grading takes 10 minutes across the entire timeline.

---

## 7. Quick-Start Weekend Challenge (Your First Iteration)

Before buying any new storage hardware or memorizing 50 keyboard shortcuts, execute one complete end-to-end loop this coming Saturday:

1. **Pick one ordinary 3-hour window**: Making Saturday lunch at home, visiting a local market, or taking an afternoon walk.
2. **Constraint**: Shoot **exactly 25 clips**, each **5 to 8 seconds long**, using the 5-Shot Cluster habit in [01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md](01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md). Total filming time: **under 4 minutes**.
3. **Record one 30-second voice memo** on your phone before bed answering one honest question: *"What has been on my mind this week?"*
4. **Edit in 60 minutes** on Sunday evening using the 5-Stage Assembly Line in [02-FAST-VIDEO-EDITING-WORKFLOW.md](02-FAST-VIDEO-EDITING-WORKFLOW.md) to produce a **90-to-120-second film**.
5. **Store the master and selects** in your clean `YYYY/YYYY-MM-DD_Event` structure from [03-MEDIA-MANAGEMENT-NAS-AND-LIFE-ARCHIVE.md](03-MEDIA-MANAGEMENT-NAS-AND-LIFE-ARCHIVE.md).

Once you complete that single 90-second film without stress, you own a repeatable creative skill that will preserve the richest decades of your life.
