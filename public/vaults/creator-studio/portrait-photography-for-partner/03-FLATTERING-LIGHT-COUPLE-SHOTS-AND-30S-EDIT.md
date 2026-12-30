# Reading Light in 3 Seconds, Aesthetic Couple Two-Shots and Natural 30-Second Retouching

## 1. Reading Any Light Environment in 3 Seconds

Optical focal length shapes proportions ([01-FOCAL-LENGTHS-ANGLES-AND-PROPORTIONS.md](01-FOCAL-LENGTHS-ANGLES-AND-PROPORTIONS.md)) and playful motion prompts unlock expression ([02-FIFTEEN-NATURAL-CANDID-POSES-AND-PROMPTS.md](02-FIFTEEN-NATURAL-CANDID-POSES-AND-PROMPTS.md)), but **light direction determines 90% of skin luminosity and eye sparkle (*眼神光*)**. Train yourself to evaluate any indoor or outdoor location in three seconds simply by looking at **her eye sockets and the shadow beneath her nose**.

### Public Enemy #1: Overhead Noon Sun and Ceiling Downlights (`顶光熊猫眼`)

Between `11:00 and 14:30` under clear skies—or indoors directly beneath recessed restaurant/mall ceiling spotlights—light falls vertically at a `75 to 90 degree` elevation angle ($\phi \approx 85^\circ$). Steep vertical light ruins even flawless skin in four simultaneous ways:

1. **Dark Raccoon Eye Sockets**: Brow bones block light from reaching the irises, killing eye catchlights completely.
2. **Harsh Nose-Tip Mustache Shadow**: A sharp dark triangle drops across the upper lip (*philtrum*).
3. **3x Deeper Under-Eye Bags and Nasolabial Folds**: Grazing vertical rays turn tiny `0.5 mm` skin contours into deep dark creases (`泪沟与法令纹放大三倍`).
4. **Oily Forehead & Nose Hotspots**: Specular glare clips the T-zone white while cheeks go muddy.

### Three Instant Rescues When Overhead Light Is Terrible

- **Rescue 1 — The Open-Shade Boundary Rule (`明暗交界向光处`, Best Outdoor Trick)**:
  - Walk her **`0.8 m to 1.5 m` inside the shadow edge** of a building overhang, colonnade, tree canopy, or café umbrella, and turn her **facing OUTWARD toward the bright sunlit street or open sky**. Her skin sits in clean, even shade while the bright `45-degree` sky acts as a giant `10-meter` studio softbox—smoothing skin texture optically and placing crisp white catchlights in both eyes!
- **Rescue 2 — Natural Bounce Reflectors (`白墙与白色餐巾补光`)**:
  - In sunlit alleys (such as Rabat's limewashed white walls) or outdoor brunch patios, stand her `60 cm` beside a sunlit cream/white wall, or lay a white paper menu/linen napkin flat on the table just below frame edge—bouncing `+0.7 EV` of clean upward fill into under-eye shadows.
- **Rescue 3 — The 60-cm Indoor Downlight Step-Back (`避开射灯正下方`)**:
  - In restaurants, museums, or hotel bars, check the ceiling **before** sitting or shooting. If a spotlight beam hits the top of her head, have her slide her chair or step **`60 cm` backward** so the ceiling fixture shifts to a `45-degree` frontal-top angle, illuminating her eyes instead of her forehead.

```html preview title="Three Instant Rescues When Overhead Light Is Terrible"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Three Instant Rescues When Overhead Light Is Terrible</title>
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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>Three Instant Rescues When Overhead Light Is Terrible</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 692" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-flattering-light-couple-shots-and-0-title 03-flattering-light-couple-shots-and-0-desc">
        <title id="03-flattering-light-couple-shots-and-0-title">Three Instant Rescues When Overhead Light Is Terrible</title>
        <desc id="03-flattering-light-couple-shots-and-0-desc">Architecture diagram for Three Instant Rescues When Overhead Light Is Terrible illustrating relationships across 3-Second Pre-Shot Light Scan Look at her irises and nose shadow, Dark Eye Sockets or Sharp Shadow Under Nos</desc>
        <defs>
          <pattern id="03-flattering-light-couple-shots-and-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-flattering-light-couple-shots-and-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-flattering-light-couple-shots-and-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-flattering-light-couple-shots-and-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-flattering-light-couple-shots-and-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-flattering-light-couple-shots-and-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 482,108 V 125 Q 482,128 479,128 H 479 Q 476,128 476,131 V 172" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-flattering-light-couple-shots-and-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 447,240 V 252 Q 447,260 439,260 H 268 Q 260,260 260,268 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-flattering-light-couple-shots-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,240 V 268 Q 488,276 496,276 H 508 Q 516,276 516,284 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-flattering-light-couple-shots-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 529,240 V 284 Q 529,292 537,292 H 728 Q 736,292 736,300 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-flattering-light-couple-shots-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 703,412 V 436 Q 703,444 695,444 H 216 Q 208,444 208,452 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-flattering-light-couple-shots-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 740,412 V 452 Q 740,460 732,460 H 480 Q 472,460 472,468 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-flattering-light-couple-shots-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 777,412 V 468 Q 777,476 769,476 H 760 Q 752,476 752,484 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-flattering-light-couple-shots-and-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,108 V 125 Q 482,128 479,128 H 479 Q 476,128 476,131 V 172"/>
        <rect class="dd-mask" x="304" y="267" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="354" y="276" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES: OUTDOOR MI…</text>
        <rect class="dd-mask" x="524" y="304" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="574" y="313" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES: INDOOR CEI…</text>
        <rect class="dd-mask" x="582" y="273" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="632" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO: DIRECTIONAL…</text>
        <rect class="dd-mask" x="406" y="425" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="456" y="434" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CAFE / ROOM WIN…</text>
        <rect class="dd-mask" x="558" y="441" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="606" y="450" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOW GOLDEN SUN…</text>
        <rect class="dd-mask" x="785" y="438" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="825" y="447" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NIGHT STREET</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 3-Second Pre-Shot Light Scan">
          <rect class="dd-mask" x="368" y="48" width="228" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="368" y="48" width="228" height="60" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="482" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3-Second Pre-Shot Light Scan</text>
          <text class="dd-txt-muted" x="482" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Look at her irises and nose shadow</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Dark Eye Sockets or">
          <rect class="dd-mask" x="392" y="172" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="172" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="178" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="187" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dark Eye Sockets or</text>
          <text class="dd-txt-muted" x="480" y="227" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sharp Shadow Under Nose?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Move 1m Inside Open Shade Edge, Step 60cm Back From Downlight Cone, Whe">
          <rect class="dd-mask" x="144" y="336" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="144" y="336" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="260" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Move 1m Inside Open Shade</text>
          <text class="dd-txt-ink" x="260" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edge</text>
          <text class="dd-txt-muted" x="260" y="395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Turn her FACING bright street/sky ·</text>
          <text class="dd-txt-muted" x="260" y="408" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for softbox skin and eye catchlights</text>
          <rect class="dd-mask" x="416" y="344" width="200" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="344" width="200" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="516" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 60cm Back From</text>
          <text class="dd-txt-ink" x="516" y="386" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Downlight Cone</text>
          <text class="dd-txt-muted" x="516" y="404" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or move within 1.5m of window</text>
          <rect class="dd-mask" x="656" y="344" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="344" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="350" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="684" y="359" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="736" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Where Is the Main</text>
          <text class="dd-txt-muted" x="736" y="399" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Light Source?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Angle Face 30 to 45 Degrees to Window, Place Sun Behind Hair Shoulder, ">
          <rect class="dd-mask" x="92" y="520" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="92" y="520" width="232" height="88" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="208" y="546" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Angle Face 30 to 45 Degrees</text>
          <text class="dd-txt-ink" x="208" y="561" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">to Window</text>
          <text class="dd-txt-muted" x="208" y="579" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Shoot from shadow-cheek side · for</text>
          <text class="dd-txt-muted" x="208" y="592" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">15% optical face slimming</text>
          <rect class="dd-mask" x="364" y="520" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="520" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="546" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Place Sun Behind Hair</text>
          <text class="dd-txt-ink" x="480" y="561" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shoulder</text>
          <text class="dd-txt-muted" x="480" y="579" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tap cheek + Lock Exposure -0.5 EV ·</text>
          <text class="dd-txt-muted" x="480" y="592" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Shade top of iPhone lens with left h…</text>
          <rect class="dd-mask" x="636" y="528" width="232" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="528" width="232" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="752" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use Warm 3000K Bakery or</text>
          <text class="dd-txt-ink" x="752" y="570" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shop Window</text>
          <text class="dd-txt-muted" x="752" y="588" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">at 45 Degrees (NEVER use LED flash)</text>
        </g>
        <line class="dd-rule" x1="40" y1="640" x2="920" y2="640" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="656" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-optional" x="40" y="668" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="60" y="676" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="165" y="668" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="185" y="676" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="285" y="668" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="676" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### The Four Flattering Portrait Light Setups

| Light Setup | Subject-to-Light Geometry | iPhone / Pocket 3 EV | Visual Effect on Face & Vibe |
| :--- | :--- | :--- | :--- |
| **Window 45-Deg Loop / Rembrandt** | `0.8m–1.8m` from window, face angled `30–45 deg` toward glass | `-0.2 to -0.3 EV` | Catchlights in both eyes; soft shadow on camera-side cheek slims face width `15%` |
| **Open-Shade Butterfly Frontal** | Inside shade edge facing bright sky/street straight on (`0 deg`) | `0.0 EV` | Zero lateral pore or laugh-line shadows; luminous, smooth "effortless skin" glow |
| **Golden-Hour Rim Backlight** | Sun `10–25 deg` high behind her hair/shoulder | **Lock `-0.3 to -0.7 EV` on cheek** | Glowing golden hair halo (`逆光发丝光`); creamy cinematic contrast |
| **Blue-Hour Shopfront Practical** | `1.2m` beside warm bakery/florist glass against twilight street | `-0.5 EV` (`1.5x/2x` Main sensor) | Warm `3200K` skin tone against deep `7500K` cobalt street backdrop |

> **The Left-Hand Lens Hood Trick (`手掌遮光罩`)**: Shooting into golden-hour backlight on small sapphire phone lenses often creates milky haze or green internal reflection dots across her chin. Hold your free left palm flat `5 cm` above the top edge of the iPhone (just outside the frame) until the haze snaps back into rich contrast!

### Handling Tough Weather and Tricky Light Traps

| Tricky Light Condition | Why Portraits Usually Fail Here | Exact Field Fix |
| :--- | :--- | :--- |
| **Dappled Tree-Leaf Sun (`斑驳树影花脸`)** | Bright sun spots splatter irregularly across nose and cheeks like skin blotches | Step her `50 cm` into **100% solid leaf shade**, keeping the pretty dappled sun pattern *on the wall behind her* |
| **Flat Grey Overcast Sky (`阴天灰暗脸`)** | Tilting upward includes a blinding white cloud ceiling that forces her face dark grey | Shoot from chest/eye height tilted `-2 deg` downward against brick, trees, or ocean water—exclude the white sky! |
| **Blinding Beach / Coastal Glare (`强光眯眼`)** | Bright sand/water makes her squint tightly within `0.8 seconds` | **Eyes-Closed Burst Trick**: Have her close eyes facing the view; say *"Open and look at me!"* while already firing 8 frames |
| **Green Mall / Subway Fluorescents** | Low-CRI ceiling tubes cast sickly olive-green shadows onto skin | Stand `1m` from a warm lit display case at `2x`; add **`Tint +10` and `Saturation -5`** in post |
| **Mixed Blue Window + Orange Tungsten** | Half her face turns cyan `6500K` while the inner cheek turns orange `2800K` | Switch off the weak table/ceiling bulb for 15 seconds OR turn her fully toward the window so one color temperature dominates |

### Emergency Pitch-Dark Fill: The Warm OLED Screen Softbox Trick (`手机屏幕暖光补光法`)

What if you are at a dim rooftop bar, night beach, or birthday cake table with **zero candles and zero warm shopfront windows**? Still **never fire the rear LED camera flash**. Softness of light depends on the **apparent emitting area** relative to her face:
- **Rear LED Flash (`2 mm` point source)**: Casts razor-sharp black shadows behind her nose and reflects off skin oil like sweat.
- **Second-Phone Warm OLED Screen (`6.7-inch` panel = `80x` larger surface area)**:
  1. On a second phone (hers, or an Apple Watch set to warm screen torch for ultra-tight table shots), open a solid **warm peach/amber screen** (`#FFB878`, or a blank white Notes page with Night Shift warmth dragged to `100%`) at maximum screen brightness.
  2. Hold that glowing warm screen **`30 cm to 40 cm` from her face at a `45-degree` off-axis angle** (`15 cm` slightly above eye level) while shooting with your own iPhone on **`1.5x` or `2x` (`f/1.78` Main sensor, `-0.4 EV`)**.
  3. Result: Creamy, wraparound `3200K` portrait lighting and soft rectangular eye catchlights that look indistinguishable from a portable studio LED panel!
- **Optional Dedicated `60-g` Pocket Magnetic Bi-Color LED (`CRI 96+`)**: If carrying a slim MagSafe frosted fill light on winter night trips, dial color temperature to **`3000K–3400K`** at **`10% to 18%` gentle brightness** (never `100%` blinding white `5600K`) so she never squints and background twilight stays visible.

---

## 2. Framing Aesthetic Couple Two-Shots Without Ruined Stranger Snaps

Front-camera arm's-length selfies place the closest person at `45 cm` ($+35\%$ nose distortion), show a giant extended bicep in the corner, and block 70% of the scenery you traveled to see. Upgrade to these **four high-taste couple two-shot workflows** so both of you exist inside the frame naturally:

### Workflow 1 — DJI Osmo Pocket 3 Solo-Crew Setup (`ActiveTrack 6.0` + 4K Roll)
The Osmo Pocket 3 (`179 g`) with its screw-on Mini Tripod is the ultimate inconspicuous third wheel:
1. Set the Pocket 3 on a café corner table, park bench, stone wall, or bridge ledge (`1.2 m to 2.5 m` away) at chest/waist height; select `1x (20mm)` for full scenery or `1.4x–2.0x` lossless crop for tight table two-shots (`Sharpness -1`, `EV -0.3`).
2. Draw a green tracking box on the `2-inch` screen to engage **`ActiveTrack 6.0`** (or verify composition in 3 seconds on DJI Mimo, then **pocket your phone immediately** so nobody stares awkwardly at a remote screen).
3. Press record (`4K 24/30fps`) and **interact naturally for 20 seconds**—walk past holding hands, clink glasses, brush stray hair off her cheek, or share a real joke. Later, export crisp `3840 x 2160` (`8.3 MP`) candid frame grabs *plus* a living 6-second video clip!

### Workflow 2 — Pocket MagSafe Stand + Rear `1.5x / 2x` + Apple Watch Remote
- Keep a credit-card-thin folding MagSafe stand (`under 85 g`, `5 mm` folded thickness) attached to your iPhone Pro, or snap a magnetic ring mount onto metal lampposts/railings.
- **Elevate Above Table Level**: Setting a mini stand flat on a low café table shoots upward at nostrils; prop the MagSafe stand atop your hardcover menu, camera case, or water glass edge so the lens reaches **chin/collarbone height**.
- Always shoot with the **rear `1.5x (35mm)` or `2x (48mm)` Main camera** (4x sharper and cleaner in low light than the front selfie camera).
- Open **Camera Remote on Apple Watch** to check live framing on your wrist, tap the **`3s` shutter button** (which automatically captures a **10-photo burst**!), lower your wrist naturally during the 3-second countdown, and look at your partner rather than the lens.

### Workflow 3 — The Zero-Fail Stranger Hand-Off Protocol (`路人代拍零翻车公式`)
Handing an unlocked `1x` phone blindly to a random passerby fails 80% of the time. Raise your stranger keeper rate above 90% with three steps:
1. **Pick the Right Photographer**: Look for someone carrying a mirrorless/film camera, or a young friend/couple actively crouching to take aesthetic outfit shots for each other.
2. **Compose and Shoot 1 Template Frame Yourself First**: Place your partner in the exact spot, dial **`1.5x (35mm)`**, align her shoes near the bottom `8%` border with the landmark cleanly framed above, and take **1 reference shot**.
3. **Show the Template + Ask for 5 Taps**: Hand the phone over showing your reference shot for two seconds: *"Excuse me! Could you match this exact framing with our shoes near the bottom edge and tap the button 5 or 6 times? Thank you so much!"* Step right next to her—zero chopped ankles, zero crooked towers.

### Workflow 4 — Natural Couple Interaction Prompts (Zero Rigid Side-by-Side Soldier Pose)

| Couple Scene | Stiff Tourist Pose to Avoid | Natural High-Chemistry Interaction Cue |
| :--- | :--- | :--- |
| **Café / Restaurant** | Sitting 1.2m apart across opposite sides of a wide table | Sit **`90 degrees` adjacent on a corner table (L-shape)** leaning shoulders lightly together |
| **City Street Walk** | Standing frozen side-by-side staring at camera | Walk slowly toward Pocket 3 / stand at `1.5x`, **looking sideways at each other mid-laugh** instead of lens |
| **Ocean / Skyline View** | Double peace-signs blocking scenery | Stand behind/beside her in a warm back-hug (`3/4` profile), both looking out toward sunset water |
| **Boutique / Street Corner** | Awkward stretched-arm front selfie | Shoot rear **`2x (48mm)` into a round street convex mirror** or café window reflection together |

### Couple Wardrobe Color Echoing and Depth-Plane Balance (`情侣合照显和谐三细节`)

1. **Color Echoing Over Identical Uniforms (`同色系呼应胜过同款情侣装`)**: Identical matching graphic tees look dated; instead, **cross-echo one palette tone**—for example, her cream linen dress paired with your off-white shirt + olive trousers, or her burgundy scarf echoed by your warm leather jacket.
2. **Never Let Her Stand `25 cm` Closer to a Wide Lens Than You**: Remember axial perspective math from [01-FOCAL-LENGTHS-ANGLES-AND-PROPORTIONS.md](01-FOCAL-LENGTHS-ANGLES-AND-PROPORTIONS.md)—whoever stands closer to the lens looks wider! Stand in the **exact same focal plane** (or step `8 cm` subtly closer to the lens yourself when hugging from the side) so her face and shoulders stay slender.
3. **Bridging Large Height Differences (`15 cm to 25 cm+` Gap)**: Have her stand **one curb or stair step higher** on street corners, lean together against a bridge railing (which brings heads closer naturally), or frame seated L-corner café shots where eye heights converge effortlessly.

### Pulling Razor-Sharp Stills From Osmo Pocket 3 Couple Video

When pulling `8.3 MP` (`3840 x 2160`) photo stills out of a Pocket 3 `4K` couple video clip, shutter speed determines whether hands and faces look tack-sharp or cinema-blurred:
- **Daylight Without ND Filter (`Auto Shutter 1/250s to 1/1000s`)**: Every single video frame is crisp enough to export directly as a standalone still photograph via DJI Mimo or Final Cut / CapCut *Freeze Frame*.
- **With Magnetic ND Filter On (`180-Degree Cinema Shutter 1/50s`) or Evening Indoor Clips**: Walking strides have smooth cinema motion blur at `1/50s`. Include **two 2-second "micro-pause beats"** inside your 20-second clip (for example, pausing cheek-to-cheek looking at the river, or holding a toast), so those paused frames extract at `100%` razor sharpness while the full clip retains silky cinema motion!
- **Vertical vs Horizontal Framing on Pocket 3**: If she posts primarily to vertical carousels (`3:4` / `9:16`), toggle the Pocket 3 screen into **`3K 9:16 Vertical` mode** (or mount sideways) for dedicated vertical couple rolls, or shoot **`4K 16:9` horizontal** standing 20% wider so center-cropping still leaves full headroom.

---

## 3. Natural 30-Second Retouching: Luminous Polish Without Plastic AI Skin

### Cardinal Rule: Never Apply Heavy AI Beauty Filters Unilaterally

Slapping aggressive third-party "one-click beauty" presets onto your partner's portrait blurs skin pores into wax, erases nose-bridge highlights, warps background tiles around her jawline, and cheapens an expensive optical lens into a 2014 webcam look.

- **Your Job**: Deliver **clean expression rescue, level architectural geometry, and luminous film-like color tone** in 30 seconds inside the native iOS Photos app—preserving 100% of real eyelash sharpness and natural skin texture.
- **Delivery Etiquette**: Always share via **AirDrop** (not compressed chat thumbnails!). If she likes doing subtle personal touch-ups herself afterward, AirDrop gives her full unclipped dynamic range and Live Photo motion data.

### `24MP HEIF + Live Photo` vs `48MP Apple ProRAW`: When to Toggle Each

Many photography guides blindly tell iPhone Pro owners to leave `48MP ProRAW` enabled permanently—a painful mistake for partner date photography:

| Capture Format | File Size & Speed | Live Photo Support | Best Partner Portrait Use Case |
| :--- | :--- | :--- | :--- |
| **`24MP HEIF + Photographic Style`** *(Default 95%)* | `2.5 MB to 4 MB`; instant `4 taps/sec` bursts | **Full `3-second` Live Photo ON** (rescues blinks!) | **Everyday cafés, walking candids, dinner, 15-frame bursts, instant AirDrop** |
| **`48MP ProRAW` (`JPEG-XL Lossless` or `DNG`)** *(Hero 5%)* | `20 MB to 75 MB`; `0.8s` buffer delay per shot | **Disabled** (turning on RAW turns OFF Live Photo!) | **1 or 2 static sunset silhouettes, extreme night dynamic range, or Lightroom prints** |

> **Practical Rule**: Leave **`RAW` toggled OFF** during candid bursts so you never lose `Live Photo` blink-rescue frames or wait 30 seconds AirDropping ten `75 MB` DNG files at dinner. Tap `RAW Max` in the top-right corner **only** for a deliberate, posed landscape-portrait hero frame where you plan a custom Lightroom Mobile grade.

```html preview title="24MP HEIF + Live Photo vs 48MP Apple ProRAW: When to Toggl"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>24MP HEIF + Live Photo vs 48MP Apple ProRAW: When to Toggl</title>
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
    <p class="eyebrow">Steps · Creator Studio</p>
    <h1>24MP HEIF + Live Photo vs 48MP Apple ProRAW: When to Toggl</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-flattering-light-couple-shots-and-1-title 03-flattering-light-couple-shots-and-1-desc">
        <title id="03-flattering-light-couple-shots-and-1-title">24MP HEIF + Live Photo vs 48MP Apple ProRAW: When to Toggl</title>
        <desc id="03-flattering-light-couple-shots-and-1-desc">Steps diagram for 24MP HEIF + Live Photo vs 48MP Apple ProRAW: When to Toggl illustrating relationships across Phase 1 (5s): Live Key Photo Open Edit, tap Live, scrub 45 frames Rescue blink and catch best smile, Phase 2 </desc>
        <defs>
          <pattern id="03-flattering-light-couple-shots-and-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-flattering-light-couple-shots-and-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-flattering-light-couple-shots-and-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-flattering-light-couple-shots-and-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-flattering-light-couple-shots-and-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-flattering-light-couple-shots-and-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="192" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="416" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="640" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="864" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="864" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="864" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Phase 1 (5s): Live Key Pho…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="304" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="304" y1="128" x2="304" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="304" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="304" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="292" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="304" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 1 (5s): Live Key Pho…</text>
          <text class="dd-txt-muted" x="304" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Open Edit, tap Live, scrub 45</text>
          <text class="dd-txt-muted" x="304" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">frames · Rescue blink and catch be…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Phase 2 (5s): Geometry Crop">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="528" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="528" y1="128" x2="528" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="528" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="528" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="516" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="528" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 2 (5s): Geometry Crop</text>
          <text class="dd-txt-muted" x="528" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Level horizon 0.0 deg plus ·</text>
          <text class="dd-txt-muted" x="528" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Vertical +2 to +4 leg polish</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Phase 3 (15s): Luminous To…">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="752" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="752" y1="128" x2="752" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="752" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="752" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="740" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="752" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 3 (15s): Luminous To…</text>
          <text class="dd-txt-muted" x="752" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Highlights -28, Shadows +22, ·</text>
          <text class="dd-txt-muted" x="752" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Contrast -10, Brightness +10, Tint…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Phase 4 (5s): Batch Sync a…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="976" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="976" y1="128" x2="976" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="976" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="976" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="964" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="976" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 4 (5s): Batch Sync a…</text>
          <text class="dd-txt-muted" x="976" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Copy Edits then Paste across scene</text>
          <text class="dd-txt-muted" x="976" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· AirDrop full-res originals</text>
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

### Step-by-Step 30-Second Native iOS Photos Recipe

1. **Seconds 0 to 5 — Live Photo Blink & Micro-Expression Rescue**:
   - Tap `Edit` -> tap the concentric **`Live`** icon at the bottom -> drag your finger slowly across the 45-frame strip (`1.5s` before and after shutter). Pick the exact `0.03s` frame where eyes sparkle, jawline is crisp, and stray hair clears her face -> tap **`Make Key Photo`**.
2. **Seconds 5 to 10 — Perspective Straighten & Subtle Vertical Lift**:
   - Tap `Crop` -> level crooked street horizons to `0.0 degrees`. On full-body shots, nudge **`Vertical` perspective `+2 to +4`** (subtle architectural keystone correction that adds `3%` clean leg length without visibly distorting pavement).
3. **Seconds 10 to 25 — Universal Luminous Portrait Tone (`清透胶片感参数公式`)**:
   - Apple's default Deep Fusion / Smart HDR pipeline often makes skin look overly contrasty, slightly grey-yellow indoors, or shadowed under the eyes. Apply this balanced baseline curve (adjusting `+/- 5` per scene):

| iOS Photos Slider | Target Value | Exact Optical & Skin-Tone Purpose |
| :--- | :--- | :--- |
| **Exposure (`曝光`)** | `+5 to +12` | Restores airy brightness after shooting safely at `-0.3 EV` |
| **Brilliance (`鲜明度`)** | `+10 to +18` | Gently lifts midtone face clarity (never exceed `+25`, which creates HDR halos) |
| **Highlights (`高光`)** | **`-22 to -35`** | Recovers creamy sky detail, white dress texture, and forehead specular roll-off |
| **Shadows (`阴影`)** | **`+18 to +28`** | Opens up dark hair detail and softens under-eye/neck shadows naturally |
| **Contrast (`对比度`)** | **`-8 to -14`** | Cancels harsh smartphone micro-contrast for a soft, editorial film roll-off |
| **Brightness (`亮度`)** | **`+8 to +14`** | Brightens skin midtones luminously *without* clipping white highlights |
| **Black Point (`黑点`)** | `+4 to +8` | Re-anchors eyelashes, pupils, and dark coats so negative contrast never looks milky |
| **Saturation / Vibrance** | `Sat -4`; `Vib +8` | Prevents orange oversaturated skin while keeping blue skies and foliage rich |
| **Warmth & Tint (`色温/色调`)** | `Warmth -3 to +5`; **`Tint +6 to +11`** | Slight positive magenta `Tint` cancels green tree/LED casts for rosy, healthy skin |
| **Sharpness / Definition** | **`0` (Leave untouched)** | Never add digital edge sharpening to female skin! |

4. **Seconds 25 to 30 — Clean Up Distractions, Batch Paste, and AirDrop**:
   - If a bright neon exit sign, trash bin, or stray passerby photobombs the corner, tap **`Clean Up`** (iOS native object eraser) or Snapseed `Healing` and brush it away in two seconds.
   - Tap top-right `...` -> **`Copy Edits`**, select all remaining keeper frames from the same café or golden-hour spot, tap **`Paste Edits`**, and **AirDrop** the curated gallery while you are still enjoying coffee or dessert together.

### Three Ready-to-Dial Scene Color Variations

Swap the universal slider values slightly when matching three distinct date atmospheres:

| Aesthetic Preset | Key Slider Adjustments (Native iOS Photos) | Ideal Date Scene |
| :--- | :--- | :--- |
| **1. Warm French Café Film (`法式暖调胶片`)** | `Exposure +6`; `Highlights -32`; `Shadows +22`; `Contrast -12`; `Brightness +10`; `Black Point +7`; `Warmth +8`; `Tint +6`; `Saturation -4` | Afternoon specialty cafés, wooden tables, golden plane-tree streets, stone arches |
| **2. Crisp Coastal Clean (`清透冷白海风感`)** | `Exposure +10`; `Brilliance +16`; `Highlights -25`; `Shadows +26`; `Contrast -8`; `Brightness +14`; `Warmth -6`; `Tint +9`; `Vibrance +10` | Rabat Atlantic oceanfront, white medina walls, bright blue skies, summer linen outfits |
| **3. Moody Candlelight Cinema (`暗调烛光电影感`)** | `Exposure -4`; `Highlights -35`; `Shadows +12`; `Contrast +4`; `Black Point +10`; `Warmth +6`; `Tint +5`; `Noise Reduction +15` | Evening bistro dinners, wine bars, warm shopfront windows at twilight |

### The 5-Second Snapseed "Selective" Rescue for Backlit Dark Faces

Sometimes a gorgeous sunset rim-light shot leaves her face `0.7 stops` darker than the glowing sky behind her, and raising global `Exposure` blows out the sunset clouds. Skip global sliders and use **Snapseed (`Tools -> Selective`)** in five seconds:
1. Tap **`+`** and drop a single control point (`B`) right on the center of her cheek; pinch with two fingers so the red radius circle covers **only her face and neck** (excluding the sky).
2. Swipe right to lift **`Brightness +14 to +20`** and **`Structure -5`** (ultra-subtle micro-contrast softening with zero waxy blur).
3. Export as lossless copy—her skin glows as if lit by an invisible cinema bounce board while the golden sky behind her keeps 100% rich orange saturation.

### Six Retouching Mistakes That Ruin Great Portraits

Knowing where to **stop** moving sliders separates high-taste film color from amateur over-processing:

| Over-Editing Mistake | Ugly Artifact Created | Clean Guardrail Limit |
| :--- | :--- | :--- |
| **Cranking `Brilliance` past `+35`** | Radioactive HDR halo around hair; flat grey skin without 3D cheekbone contour | Keep `Brilliance` strictly within **`+8 to +20`**; use `Brightness` for skin glow instead |
| **Pulling Night `Shadows` to `+75`** | Turns rich black evening streets into blotchy purple/green ISO digital noise | At night, cap `Shadows` at **`+12 to +18`** and anchor `Black Point` at **`+6 to +12`** |
| **Pushing `Warmth` past `+25`** | Turns porcelain or olive skin jaundiced yellow-orange; white dresses turn dirty beige | Keep `Warmth` within **`-8 to +10`**; add rosy health via **`Tint +6 to +11`** instead |
| **Global `Saturation +25`** | Lipstick and cheeks clip into neon red while street signs scream louder than her face | Set **`Saturation -4`** paired with **`Vibrance +8 to +12`** (protects skin tones automatically!) |
| **Adding `Sharpness` or `Definition`** | Emphasizes every pore, dry lip line, and stray eyebrow shadow harshly | Keep `Sharpness = 0` and `Definition = 0` on 100% of portraits |
| **Extreme `Vertical` Keystone (`+18`)** | Stretches calves into stilts while tilting floor tiles and café chairs into trapezoids | Cap `Vertical` perspective adjustment at **`+2 to +5`**; get long legs in-camera at navel height! |

---

## 4. End-to-End Boyfriend Camera Pocket Card

Keep these five habits wired together across all four modules ([00-README.md](00-README.md), [01-FOCAL-LENGTHS-ANGLES-AND-PROPORTIONS.md](01-FOCAL-LENGTHS-ANGLES-AND-PROPORTIONS.md), [02-FIFTEEN-NATURAL-CANDID-POSES-AND-PROMPTS.md](02-FIFTEEN-NATURAL-CANDID-POSES-AND-PROMPTS.md), and this guide):

1. **Wipe Lens & Pre-Set Before Calling Her**: Clean rear glass, enable `Live Photo`, lock `2x (48mm)` for cafés/half-body or `1.5x (35mm)` at navel height (`+3 deg` tilt, shoes `6%` above bottom edge) for full-body long legs.
2. **Read Light in 3 Seconds**: Escape `90-degree` overhead raccoon shadows into `1m` open shade facing bright sky, `45-degree` window light, or `-0.5 EV` golden rim backlight.
3. **3-Second Praise-and-Burst**: Peek smiling eyes above the phone, name one specific visual compliment, give a playful motion verb (never finger micromanagement!), and tap **10 to 15 Live Photos** through the post-laugh exhale.
4. **Include Yourself in the Story**: Drop the Osmo Pocket 3 on its Mini Tripod (`ActiveTrack 6.0`) or hand a pre-composed `1.5x` template shot to a camera-carrying passerby for genuine couple two-shots.
5. **Pre-Select, Polish in 30 Seconds, and AirDrop**: Favorite the top 2 winners before handing over the screen, apply the luminous `-Highlights / +Shadows / -Contrast / +Tint` curve, and AirDrop full-resolution Live Photos before dessert arrives.

### Pre-AirDrop Export Verification (3-Second Final Check)

- **Live Photo Badge Active**: Confirm you did not accidentally mute or disable the `Live` toggle if she enjoys picking alternate motion frames or posting Live Photos to Xiaohongshu/RED.
- **Zero Crooked Horizons or Cut Shoes**: Glance at all four frame corners—sky/water horizon at `0.0 deg`, no bright background exit signs touching her head, and full shoe soles cleanly inside the bottom border.
- **Full-Resolution AirDrop Delivery**: Share directly from the iOS Photos share sheet via **AirDrop** (`HEIF / Live Photo` preserved intact) so every date builds a timeless, cinema-grade visual archive of your life together.
