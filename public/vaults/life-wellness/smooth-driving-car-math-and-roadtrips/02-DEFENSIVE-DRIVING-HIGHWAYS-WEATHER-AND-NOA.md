# Defensive Driving: Highways, Heavy Trucks, Weather & NOA Red Lines

> **Core Principle**: On public roads, being "legally 0% at fault" (`无责`) is meaningless if kinetic energy ($E_k = \frac{1}{2}mv^2$) enters your cabin. Defensive driving assumes every blind intersection hides a silent `50 km/h` food-delivery scooter, every highway exit hides a reversing driver who missed their ramp, and every semi-truck tire can delaminate at any second.

---

## 1. The Smith 5-Key Defensive Scanning Loop

1. **Aim High in Steering (`放眼远方 12–15 秒`)**: On `120 km/h` expressways (`G2 / G60`), look `400 m` ahead—three to four cars past the bumper immediately in front of you. Watch brake lights *through* glass windshields or beneath SUV chassis gaps so you lift off the throttle `2 seconds` before the car ahead even brakes.
2. **Keep Your Eyes Moving (`每 5–8 秒扫一次三面后视镜`)**: Never tunnel-vision. Maintain a live mental radar map of who is in your `4 o'clock`, `6 o'clock`, and `8 o'clock` slots so if an obstacle suddenly appears ahead, you already know whether an escape lane exists.
3. **Leave Yourself an Out (`永远留逃生通道`)**: Stagger your longitudinal position (`错位行驶`)—never drive boxed inside a 3-lane phalanx. In standstill highway traffic jams, stop far enough back (`4–5 meters`) that you can still see the rear tires of the car ahead touching asphalt **and** angles out to the shoulder if a distracted truck approaches behind you without braking.
4. **Brake Light Early Warning (`备刹与点刹示警`)**: Whenever approaching a sudden highway slowdown (`120 -> 40 km/h`), immediately tap hazard lights (`双闪`) for `3–5 blinks` while braking progressively, watching your **center rearview mirror** until at least two cars behind you have also slowed down with hazards on.
5. **Blind-Intersection Pre-Loaded Foot (`鬼探头备刹铁律`)**: Passing parked buses, greenbelt hedges, delivery vans near crosswalks, or dimmed suburban turns: **foot off accelerator, hovering `5 mm` above the brake pedal** (`备刹`), ready to shave `0.4 s` (`~8 meters` at `70 km/h`) off stopping distance.

---

## 2. Surviving 49-Ton Semi-Trucks (`大货车致命物理禁区`)

A fully loaded 6-axle semi-trailer weighs `49,000 kg`—roughly **25x the mass** of a `2,000 kg` passenger sedan or EV. Its stopping distance from `90 km/h` exceeds `95 meters`, and air-brake lag alone takes `0.6–0.8 s`.

```html preview title="Surviving 49-Ton Semi-Trucks (大货车致命物理禁区)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Surviving 49-Ton Semi-Trucks (大货车致命物理禁区)</title>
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
      --motion-total: 1600ms;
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
      max-width: 1168px;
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
    svg { display: block; width: 100%; min-width: 1168px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Surviving 49-Ton Semi-Trucks (大货车致命物理禁区)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1168 412" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-defensive-driving-highways-weathe-0-title 02-defensive-driving-highways-weathe-0-desc">
        <title id="02-defensive-driving-highways-weathe-0-title">Surviving 49-Ton Semi-Trucks (大货车致命物理禁区)</title>
        <desc id="02-defensive-driving-highways-weathe-0-desc">2. Surviving 49-Ton Semi-Trucks (大货车致命物理禁区)：Architecture图，展示 49-Ton Semi-Trailer Zone Audit, 1. NEVER Cut In Close Ahead Leave &gt;= 80m Clear Before Merging (Truck Cannot Stop in &lt; 90m), 2. NEVER Tailgate Behind Rear Under</desc>
        <defs>
          <pattern id="02-defensive-driving-highways-weathe-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-defensive-driving-highways-weathe-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-defensive-driving-highways-weathe-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-defensive-driving-highways-weathe-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-defensive-driving-highways-weathe-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-defensive-driving-highways-weathe-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 526,116 V 128 Q 526,136 518,136 H 188 Q 180,136 180,144 V 236" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-defensive-driving-highways-weathe-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 566,116 V 144 Q 566,152 558,152 H 460 Q 452,152 452,160 V 236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-defensive-driving-highways-weathe-0-arrow)"/>
        <path class="dd-line-muted" d="M 606,116 V 160 Q 606,168 614,168 H 712 Q 720,168 720,176 V 236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-defensive-driving-highways-weathe-0-arrow)"/>
        <path class="dd-line-muted" d="M 646,116 V 176 Q 646,184 654,184 H 714 a 6,6 0 0,1 12,0 H 980 Q 988,184 988,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-defensive-driving-highways-weathe-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 526,116 V 128 Q 526,136 518,136 H 188 Q 180,136 180,144 V 236"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 49-Ton Semi-Trailer Zone Audit">
          <rect class="dd-mask" x="480" y="48" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="480" y="48" width="212" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="488" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="504" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="586" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">49-Ton Semi-Trailer Zone</text>
          <text class="dd-txt-ink" x="586" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Audit</text>
          <text class="dd-wm-accent" x="684" y="110" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 1. NEVER Cut In Close Ahead, 2. NEVER Tailgate Behind, 3. NEVER Linger ">
          <rect class="dd-mask" x="64" y="236" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="236" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="242" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="251" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="180" y="275" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. NEVER Cut In Close Ahead</text>
          <text class="dd-txt-muted" x="180" y="293" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Leave &gt;= 80m Clear Before Merging ·</text>
          <text class="dd-txt-muted" x="180" y="306" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Truck Cannot Stop in &lt; 90m)</text>
          <rect class="dd-mask" x="336" y="236" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="236" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="242" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="358" y="251" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="452" y="275" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. NEVER Tailgate Behind</text>
          <text class="dd-txt-muted" x="452" y="293" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Rear Underride (&#x27;断头台&#x27;)</text>
          <text class="dd-txt-muted" x="452" y="308" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Risk · + Zero Forward Sight…</text>
          <rect class="dd-mask" x="608" y="236" width="224" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="236" width="224" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="242" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="251" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="720" y="275" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. NEVER Linger Alongside</text>
          <text class="dd-txt-muted" x="720" y="293" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">12-Bar Tire Blowout</text>
          <text class="dd-txt-muted" x="720" y="308" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Shockwave · + Inner-Wheel…</text>
          <rect class="dd-mask" x="872" y="228" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="872" y="228" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="880" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="894" y="243" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="988" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. ABSOLUTE TABOO: Sandwich</text>
          <text class="dd-txt-ink" x="988" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(&#x27;夹心饼干&#x27;)</text>
          <text class="dd-txt-muted" x="988" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Never Sit Between Two Trucks · in</text>
          <text class="dd-txt-muted" x="988" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Same Lane—Exit Immediately!</text>
        </g>
        <line class="dd-rule" x1="40" y1="360" x2="1128" y2="360" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="376" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="388" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="396" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="388" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="396" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

### Decisive Truck-Passing Protocol (`超货车四步法`)

1. Observe truck's front wheels relative to lane markings for `2 seconds`—confirm it isn't drifting around a slower truck ahead.
2. Day: quick double-flash high beams (`闪两下远光`); Night: flash high-low once; Rain/Fog: short horn tap + flash so the tired trucker sees you in their wet mirror.
3. Shift slightly toward the far side of your passing lane (accounting for aerodynamic suction-then-bow-wave push as you pass the cab), press throttle decisively (`70%+`), and clear the cab within `4–6 seconds`.
4. Wait until you can see **both headlights of the truck in your interior rearview mirror** before signaling back into its lane.

---

## 3. Extreme Weather & Optical Traps

### Hydroplaning Physics (`水滑效应`: Why Heavy Cars Still Float)

When standing water depth exceeds tire tread grooves (`< 3.0 mm` worn tread is dangerous; replace tires before `3.0 mm`, never wait for the `1.6 mm` legal minimum), hydrodynamic lift wedges water beneath the rubber contact patch. NASA's empirical hydroplaning speed formula (in `km/h` for tire pressure $p$ in `kPa`):

$$v_{\text{hydroplane}} \approx 6.36 \sqrt{p_{\text{kPa}}}$$

For a typical `250 kPa` (`2.5 bar`) passenger tire, $v_p \approx 100\text{ km/h}$—and in deeper highway ruts (`车辙积水`), partial hydroplaning starts at **`80–85 km/h`**!

- **What to Do If Hydroplaning Hits (`方向盘突然变轻发飘`)**:
  - **DO NOT** slam the brakes (`急刹必甩尾失控`) and **DO NOT** yank the steering wheel!
  - Hold the steering wheel dead straight with two firm hands, **smoothly lift off the accelerator** (if driving an EV in high-regen mode, ease off *gradually* so rear-wheel regen torque doesn't break rear traction!), and wait `1–2 seconds` for tire weight to cut back through the water film.

### Heavy Rain, 团雾 (`Advection Fog`) & Tunnel Transitions

| Hazard | Wrong Instinct | Correct Engineering Action |
| :--- | :--- | :--- |
| **Torrential Rain / Fog** | Turning on high beams (`远光灯` scatters off water droplets into a blinding white wall) or relying *only* on hazards (`双闪` disables turn-signal clarity in some older cars) | Turn on **Low Beams + Front & Rear Fog Lights (`近光灯 + 前后雾灯`)**; rear fog lamps (`后雾灯`) penetrate `3x` farther than standard brake lights. Drop speed to `<= 80 km/h` (or exit into the nearest service area if visibility `< 50 m`). |
| **Highway Ramp Missed (`错过高速出口`)** | Panic braking, straddling the gore zebra (`导流线急停`), or reversing (`高速倒车 = 扣12分 + 极高追尾致死率`) | **NEVER brake or swerve across solid ramp lines.** Keep driving `10–15 km` to the next exit and loop back—losing `12 minutes` beats losing your life. |
| **Mountain Tunnel Entry (`黑洞效应` in Zhejiang/Anhui)** | Entering a dark curved tunnel at `100 km/h` wearing polarized sunglasses while eyes take `3–5 s` to dark-adapt | Flip off sunglasses `200 m` before portal, confirm **Low Beams ON**, drop speed to posted `80 km/h` *before* entering, and anticipate stalled vehicles right inside the dark portal or bright exit (`白洞效应`). |

---

## 4. L2 / L2.9 NOA Smart Driving: Capability vs. Fatal Hallucinations

Modern LiDAR + End-to-End Vision NOA systems (`华为乾崑 ADS / 理想 / 小鹏 / Tesla FSD`) dramatically reduce ankle and cognitive fatigue on `300 km` highway cruises—**until the `0.01%` corner case arrives at `120 km/h`**.

### Where You MUST Override NOA Immediately (`人机共驾接管红线`)

1. **Static Small / Low-Profile Obstacles (`静态异形障碍物`)**: Fallen truck spare tires, wooden crates, dead animals, overturned dark vehicles perpendicular across lanes at night (`白色/深色横卧事故车`), or scattered orange cones (`雪糕筒改道`). Vision + radar fusion frequently filters stationary objects out to avoid phantom braking—take over `300 m` out!
2. **Heavy Rain, Standing Water & Snow**: ACC/NOA cannot see standing water puddles in wheel ruts; if NOA maintains `115 km/h` through an overpass puddle, it will induce hydroplaning. Disengage NOA whenever wipers hit fast continuous speed.
3. **Complex Merge / Split Zones (`汇入匝道与大曲率立交`)**: Aggressive human drivers cutting across solid lines at `< 5 m` gap can trigger sudden phantom braking (`幽灵刹车`) or delayed swerves.

---

## 5. The 9-Word Highway Breakdown & Crash Survival SOP

Secondary rear-end collisions (`二次事故`) kill far more people on Chinese expressways than initial fender-benders. Memorize China traffic police's golden 9-character law: **车靠边、人撤离、即报警**:

1. **车靠边 (Move to Emergency Shoulder if Drivable)**: Hazards ON immediately. If tires/drivetrain still roll after a minor scrape, snap a `3-second` dashcam/phone mental note and **coast onto the rightmost emergency lane (`应急车道`)**—never stand in the #1 fast lane arguing over a `RMB 2,000` bumper! (If immobilized in-lane, leave hazards + roof/interior lights on and evacuate *instantly*.)
2. **人撤离 (Evacuate Every Human Outside the Steel Guardrail)**: Unbuckle, exit from the **right-side doors** (away from traffic), and get every passenger **behind the outer corrugated steel guardrail (`护栏外侧斜后方`)**—*upstream* of your car (`来车方向后方`), never standing in front of or inside the disabled car. Place the reflective warning triangle **`150 meters` behind the car** (`200+ meters` at night/rain/curves) while walking **outside** the guardrail!
3. **即报警 (Dial `12122` Highway Rescue)**: Read the green milestone marker (`百米桩/公里牌`, e.g., `G60 沪昆高速往杭州方向 K142+300m`) on the guardrail—far faster and more accurate than phone GPS on stacked viaducts. Never hire unverified private tow trucks (`野鸡拖车`); `12122` dispatches official regulated highway rescue.
