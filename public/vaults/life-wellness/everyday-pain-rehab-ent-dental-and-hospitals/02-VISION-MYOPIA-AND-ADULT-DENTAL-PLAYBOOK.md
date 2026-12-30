# Vision, High-Myopia Retina Defense & Adult Dental Playbook

> **Core Thesis**: Eyes and adult teeth share one harsh biological law—**human retinal photoreceptors and dental enamel never regenerate**. Yet `90%` of marketing aimed at tired programmers ("anti-blue-light miracle glasses," "cooling Japanese eye drops," "`RMB 80` probiotic whitening toothpastes") either misses the real pathophysiology or actively damages tissue.

---

## Part I: Programmer Vision & High-Myopia Retina Protection

### 1. Why Your Eyes Burn at 8 PM: Evaporative Dry Eye (`睑板腺功能障碍 MGD`)

Normal human blink rate is `15–20 blinks/min`. Staring at IDE code or terminals drops your blink rate by **`65%` down to `4–6 incomplete blinks/min`**. Without full eyelid closure squeezing the **Meibomian glands (`睑板腺`)**, your tear film loses its outer lipid oil seal (`脂质层`), causing tears to evaporate in `< 5 seconds` (`蒸发过强型干眼`).

#### Zero-IQ-Tax Daily Eye Maintenance
1. **BANNED: Viral Menthol/Vasoconstrictor Japanese Eye Drops (`网红清凉去红血丝眼药水`)**: Over-the-counter drops containing **tetrahydrozoline / naphazoline (`四氢唑啉 / 萘甲唑啉`)** + **benzalkonium chloride (`苯扎氯铵 BAK` preservative)** artificially constrict conjunctival vessels (`反弹充血更红`) while stripping corneal epithelial microvilli!
2. **ONLY Safe Daily Lubricant**: Single-dose **preservative-free `0.1%` or `0.3%` Sodium Hyaluronate (`不含防腐剂单支装玻璃酸钠滴眼液`, e.g., Hylo-Comod / 海露 or single-vial 爱丽)**.
3. **The `42°C` Meibomian Melting Protocol**: Lipid meibum solidifies like butter around `35–38°C` when blocked, and melts back into clear oil at **`40–42°C`**. Every night before sleep, wear a constant-temperature `41°C` steam/USB heated eye mask for `12 minutes`, followed by `10` deliberate **2-second full-squeeze blinks (`用力闭眼两秒挤睑板腺`)**.
4. **The `20-20-20` Ciliary Muscle Reset**: Every `20–30 minutes` of close screen focus, look out a window at a building `> 6 meters` (`20 feet`) away for `20 seconds` so the ciliary muscle (`睫状肌`) fully relaxes accommodation. *(Note: Blue-light blocking lenses do almost nothing for eye strain—distance accommodation lock + blink suppression are the real culprits; warm Night Shift `2 hours` before bed only matters for melatonin.)*

### 2. High Myopia (`>= -5.00 D / 500度以上` or Axial Length `>= 26.0 mm`) Red Lines

High myopia doesn't just blur distant street signs—it physically stretches the eyeball from a `24 mm` sphere into a `26–28 mm` elongated oval, thinning the peripheral **retina (`视网膜变薄格子样变性`)** like an over-inflated balloon.

```html preview title="High Myopia"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High Myopia</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>High Myopia</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 504" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-vision-myopia-and-adult-dental-pl-0-title 02-vision-myopia-and-adult-dental-pl-0-desc">
        <title id="02-vision-myopia-and-adult-dental-pl-0-title">High Myopia</title>
        <desc id="02-vision-myopia-and-adult-dental-pl-0-desc">2. High Myopia (&gt;= -5.00 D / 500度以上 or Axial Length &gt;= 26.：Architecture图，展示 Myopia &gt;= -5.00 D (Axial Length &gt;= 26mm), Mandatory Annual Check: Dilated Ultra-Widefield Fundus Exam (散瞳欧堡超广角眼底照相 + OCT), Sports &amp; Valsalva Pre</desc>
        <defs>
          <pattern id="02-vision-myopia-and-adult-dental-pl-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-vision-myopia-and-adult-dental-pl-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-vision-myopia-and-adult-dental-pl-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-vision-myopia-and-adult-dental-pl-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-vision-myopia-and-adult-dental-pl-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-vision-myopia-and-adult-dental-pl-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 208,195 H 220 Q 228,195 228,187 V 94 Q 228,86 236,86 H 312" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-vision-myopia-and-adult-dental-pl-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 208,216 H 238 Q 244,216 244,210 V 210 Q 244,204 250,204 H 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-vision-myopia-and-adult-dental-pl-0-arrow)"/>
        <path class="dd-line-muted" d="M 208,237 H 252 Q 260,237 260,245 V 328 Q 260,336 268,336 H 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-vision-myopia-and-adult-dental-pl-0-arrow)"/>
        <path class="dd-line-muted" d="M 540,340 H 552 Q 560,340 560,332 V 230 Q 560,222 568,222 H 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-vision-myopia-and-adult-dental-pl-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 208,195 H 220 Q 228,195 228,187 V 94 Q 228,86 236,86 H 312"/>
        <rect class="dd-mask" x="568" y="275" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="584" y="284" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Myopia &gt;= -5.00 D">
          <rect class="dd-mask" x="48" y="168" width="160" height="96" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="168" width="160" height="96" rx="20" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="128" y="212" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Myopia &gt;= -5.00 D</text>
          <text class="dd-txt-muted" x="128" y="230" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Axial Length &gt;= 26mm)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Mandatory Annual Check:, Sports &amp; Valsalva Precautions:, Sudden Shower ">
          <rect class="dd-mask" x="312" y="48" width="224" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="48" width="224" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="424" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mandatory Annual Check:</text>
          <text class="dd-txt-muted" x="424" y="92" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Dilated Ultra-Widefield</text>
          <text class="dd-txt-muted" x="424" y="107" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Fundus Exam · (散瞳欧堡超广角…</text>
          <rect class="dd-mask" x="308" y="160" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="160" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="424" y="186" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sports &amp; Valsalva</text>
          <text class="dd-txt-ink" x="424" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Precautions:</text>
          <text class="dd-txt-muted" x="424" y="219" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Avoid Bungee Jumping, Boxing, ·</text>
          <text class="dd-txt-muted" x="424" y="232" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Rollercoasters &amp; Extreme Breath-Hold…</text>
          <rect class="dd-mask" x="308" y="284" width="232" height="104" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="308" y="284" width="232" height="104" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="316" y="290" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="336" y="299" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="424" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sudden Shower of Black</text>
          <text class="dd-txt-ink" x="424" y="338" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Floaters,</text>
          <text class="dd-txt-muted" x="424" y="356" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Peripheral Lightning Flashes</text>
          <text class="dd-txt-muted" x="424" y="371" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(&#x27;闪电感&#x27;), · or Dark Curtai…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: EMERGENCY Within 12-24 Hours:">
          <rect class="dd-mask" x="632" y="172" width="232" height="92" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="632" y="172" width="232" height="92" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="748" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EMERGENCY Within 12-24</text>
          <text class="dd-txt-ink" x="748" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hours:</text>
          <text class="dd-txt-muted" x="748" y="231" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Fudan Eye and ENT Hospital</text>
          <text class="dd-txt-muted" x="748" y="246" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">ER! · (激光封闭裂孔 vs 拖晚了网…</text>
        </g>
        <line class="dd-rule" x1="40" y1="452" x2="920" y2="452" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="468" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="480" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="480" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="275" y="480" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="295" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

- **Why Annual Ultra-Widefield Fundus Screening (`欧堡免散瞳/散瞳眼底检查`, `~RMB 200`) Saves Sight**: If an ophthalmologist spots a tiny peripheral lattice hole (`视网膜干性裂孔`) early, a `5-minute` outpatient **Argon Laser Retinopexy (`眼底激光打桩加固`, `~RMB 600` covered by医保)** spot-welds it shut with zero downtime. Waiting until fluid seeps underneath into a macula-off retinal detachment requires `RMB 20,000+` vitrectomy surgery (`玻切硅油填充`), weeks sleeping face-down, and permanent visual loss!

---

## Part II: Evidence-Based Adult Dental Playbook (`护牙是最高 ROI 投资`)

A single neglected cavity progresses geometrically in cost and pain:
- **Daily Floss + Fluoride (`RMB 1/day`)** -> **Resin Filling (`补牙 RMB 350–600`)** -> **Microscopic Root Canal + All-Ceramic Crown (`显微根管 + 全瓷冠 RMB 6,000–9,000`)** -> **Swiss ITI / Nobel Implant (`种植牙 RMB 8,000–16,000` even post-centralized-procurement `集采`)**.

### 1. The Daily 3-Piece Mechanical & Chemical Stack

1. **Modified Bass Brushing + Sonic/Oscillating Electric Brush (`巴氏刷牙法`)**:
   - Angle bristles **`45°` into the gumline sulcus (`牙龈沟`)**—not flat `90°` scrubbing across crowns! Let the electric brush (`Sonicare` or `Oral-B iO` with pressure sensor) dwell `2–3 seconds` per tooth surface for a full `2 minutes` morning and night.
   - Replace brush heads every `90 days` unconditionally.
2. **Toothpaste Truth (`只看一个核心指标：有效氟 1100–1450 ppm`)**:
   - Ignore `RMB 90` "stem-cell / enzyme / whitening / bleeding-stop" claims! In fact, toothpastes laced with **tranexamic acid (`凝血酸/氨甲环酸`)** mask periodontal gum bleeding (`掩盖牙周炎出血警报`) while alveolar bone silently resorbs underneath!
   - Pick any reputable paste containing **`0.11%–0.145%` Fluoride (`Sodium Fluoride / Stannous Fluoride`)** + optional **NovaMin / Potassium Nitrate** for cold sensitivity. **Pro Tip**: After spitting out foam at night, **spit thoroughly and DO NOT rinse with mouthfuls of tap water** (`刷完吐净泡沫不漱口` or rinse with just `5 ml` tiny sip) so fluoride ions remineralize enamel overnight!
3. **Physical String Floss > Water Flosser (`牙线绝不可被冲牙器替代`)**:
   - Toothbrush bristles only clean `60%` of tooth surfaces; the tight **interproximal contact point (`两牙邻接点`)** where `80%` of adult interdental cavities (`邻面龋`) start has sticky bacterial biofilm (`牙菌斑生物膜`) that a water flosser (`冲牙器`) **cannot shear off**—just as hosing down a muddy car without a sponge leaves a grey film!
   - **Optimal Combo**: Water flosser after meals to flush meat fibers/braces + **physical PTFE/expanding dental floss (`C-shape` hugging each tooth wall into the gum sulcus)** **every single night before brushing**.

### 2. Biannual Scaling, Wisdom Teeth & `九院` vs. Private Clinics

| Dental Procedure | Clinical Rule & Smart Venue Choice |
| :--- | :--- |
| **Ultrasonic Scaling (`超声波洗牙`, Every `6–12 Months`)** | **Myth Busting**: Scaling NEVER widens tooth gaps! Calculus (`牙结石`) had already eaten away the pink gum papilla and occupied the gap; removing calculus simply exposes the true state so gums can heal. Book clean corporate dental packages (`瑞尔 / 马泷 / 极橙 / 泰康拜博`, `RMB 200–400` gentle EMS Sandblasting `瑞士舒适洁牙`) for zero wait and 45-minute thoroughness. |
| **Impacted Wisdom Teeth (`阻生智齿拔除`)** | **Never wait until pain strikes—and for couples planning pregnancy, extract problematic wisdom teeth `6+ months` BEFORE conception** (hormonal shifts trigger severe pregnancy pericoronitis when X-rays and antibiotics are restricted!). If a lower horizontal wisdom tooth (`水平中低位阻生`) leans into the #7 second molar, leaving it destroys *both* teeth! |
| **Public Grade-3A (`上海九院 / 同济口腔 / 市口腔医院`) vs. Quality Private Clinic** | **Go to Shanghai Ninth People's Hospital (`九院口腔外科 / 牙体牙髓科`)** for: high-risk impacted wisdom teeth hugging the **inferior alveolar nerve (`贴近下牙槽神经管`)**, jaw cysts, orthognathic evaluation, or complex calcified microscopic root canals. **Go to reputable private clinics** for: routine ultrasonic scaling, simple `3M Z350` resin fillings, and nightguards (`夜磨牙颌垫`). |
