# Evidence-Based Skincare, Dental Care, Grooming & Clean Wardrobe

At 32, personal presentation and biological maintenance are no longer about vanity—they are preventative engineering for organs you cannot easily replace (enamel, alveolar bone, dermal collagen, hair follicles) and high-leverage social signaling in senior technical roles. This module strips away beauty-industry pseudoscience and fast-fashion clutter, replacing them with clinical dermatology, preventive dentistry, five-minute grooming checklists, and fabric-first wardrobe rules.

> **Navigation**: Return to [00-README.md](00-README.md) | Next: [02-HIGH-ROI-HOME-APPLIANCES-AND-TECH.md](02-HIGH-ROI-HOME-APPLIANCES-AND-TECH.md) | Services & Finance: [03-SERVICES-INSURANCE-AND-PERSONAL-FINANCE.md](03-SERVICES-INSURANCE-AND-PERSONAL-FINANCE.md)

---

## 1. Evidence-Based Skincare Protocol (科学精简护肤)

### Skin Physiology & The 80% Photoaging Reality

Your outermost skin layer, the **stratum corneum** (角质层), functions as a microscopic brick-and-mortar wall: flattened dead keratinocyte "bricks" embedded in an intercellular lipid "mortar" composed of roughly **50% ceramides, 25% cholesterol, and 15% free fatty acids** at a slightly acidic pH of 4.7 to 5.5.

Two mechanisms drive nearly all preventable skin degradation in your thirties:
1. **Barrier Stripping**: Washing with alkaline soap-base cleansers, hot shower water, or daily sheet masks disrupts the lipid mortar, triggering trans-epidermal water loss (TEWL), reactive sebum overproduction ("oily outside, tight inside" 外油内干), redness, and sensitivity.
2. **Photoaging (光老化)**: Up to **80% of visible facial aging**—coarse wrinkles, leathery texture, enlarged-looking pores from perifollicular collagen loss, and uneven pigmentation—is caused by ultraviolet radiation rather than chronological age. Crucially, while UVB (280–320 nm) peaks in summer and causes sunburn, **UVA (320–400 nm) maintains high intensity year-round, penetrates clouds and standard office/car window glass**, and reaches the deep dermis to upregulate matrix metalloproteinases (MMPs) that shred collagen.

### 60-Minute Bare-Face Skin Type Diagnostic

Before buying products, wash your face once in the evening with a gentle amino-acid cleanser, pat dry with a clean paper towel, apply **nothing**, and inspect your skin in a mirror after 60 minutes in a normal room (20–24 deg C):

| Observation at 60 Minutes | Skin Classification | Core Formulation Strategy |
| :--- | :--- | :--- |
| Tight, flaky, zero shine anywhere | **Dry (干性)** | AM water-only rinse; ceramide + squalane cream; moisturizing chemical/hybrid SPF |
| Visible shine on forehead, nose, AND cheeks | **Oily (油性)** | AM/PM amino cleanser; lightweight oil-free gel-lotion (niacinamide/B5); matte fluid SPF; BHA 2x/wk |
| Shine on forehead/nose (T-zone), normal/dry cheeks (U-zone) | **Combination (混合性)** | Zone-specific care: lightweight lotion overall, thicker cream on cheeks in winter, BHA on T-zone only |
| Comfortable, neither tight nor shiny | **Normal (中性)** | Minimalist C-M-S baseline; light lotion + daily SPF + low-dose PM retinol |
| Frequent stinging, flushing, visible capillaries | **Sensitive / Barrier-Impaired (敏感肌)** | Zero fragrance/alcohol/essential oils; pause all acids/retinoids; ceramide + panthenol repair only |

### Morning & Evening Clinical Routine Architecture

```html preview title="Morning & Evening Clinical Routine Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Morning &amp; Evening Clinical Routine Architecture</title>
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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Morning &amp; Evening Clinical Routine Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1476" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-skin-dental-grooming-and-wardrobe-0-title 01-skin-dental-grooming-and-wardrobe-0-desc">
        <title id="01-skin-dental-grooming-and-wardrobe-0-title">Morning &amp; Evening Clinical Routine Architecture</title>
        <desc id="01-skin-dental-grooming-and-wardrobe-0-desc">Architecture diagram for Morning &amp; Evening Clinical Routine Architecture illustrating relationships across Cleanse: Lukewarm Water Only (Dry/Normal) or Gentle Amino Cleanser (Oily), Optional Antioxidant?, 10-15% L-Ascorb</desc>
        <defs>
          <pattern id="01-skin-dental-grooming-and-wardrobe-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-skin-dental-grooming-and-wardrobe-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-skin-dental-grooming-and-wardrobe-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-skin-dental-grooming-and-wardrobe-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-skin-dental-grooming-and-wardrobe-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-skin-dental-grooming-and-wardrobe-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 314,160 V 200 H 310 V 284" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 281,348 V 380 Q 281,388 273,388 H 222 Q 214,388 214,396 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 339,348 V 396 Q 339,404 347,404 H 804 Q 812,404 812,412 V 624 Q 812,632 804,632 H 358 Q 350,632 350,640 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 218,596 V 640 Q 218,648 226,648 H 270 Q 278,648 278,656 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 318,852 V 880 Q 318,888 326,888 H 444 Q 452,888 452,896 V 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 426,1024 V 1052 Q 426,1060 434,1060 H 448 Q 456,1060 456,1068 V 1144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 478,1024 V 1068 Q 478,1076 486,1076 H 820 Q 828,1076 828,1084 V 1244 Q 828,1252 820,1252 H 481 Q 473,1252 473,1260 V 1336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 448,1216 V 1260 Q 448,1268 440,1268 H 439 Q 431,1268 431,1276 V 1336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-accent" d="M 584,164 V 210 Q 584,216 578,216 H 578 Q 572,216 572,222 V 284" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 521,352 V 412 Q 521,420 513,420 H 452 Q 444,420 444,428 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 576,352 V 428 Q 576,436 584,436 H 676 Q 684,436 684,444 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 631,352 V 444 Q 631,452 639,452 H 678 a 6,6 0 0,1 12,0 H 806 a 6,6 0 0,1 12,0 H 836 Q 844,452 844,460 V 656 Q 844,664 836,664 H 653 Q 645,664 645,672 V 772" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 440,596 V 672 Q 440,680 448,680 H 531 Q 539,680 539,688 V 772" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,588 V 688 Q 688,696 680,696 H 651 a 6,6 0 0,0 -12,0 H 600 Q 592,696 592,704 V 772" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 584,164 V 210 Q 584,216 578,216 H 578 Q 572,216 572,222 V 284"/>
        <rect class="dd-mask" x="222" y="448" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="272" y="457" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EXPERIENCED USER</text>
        <rect class="dd-mask" x="526" y="385" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="576" y="394" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MINIMALIST BASE…</text>
        <rect class="dd-mask" x="464" y="1096" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="480" y="1105" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="600" y="1233" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="650" y="1242" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (INDOORS / N…</text>
        <rect class="dd-mask" x="452" y="464" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="500" y="473" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MON / WED / FRI</text>
        <rect class="dd-mask" x="580" y="417" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="630" y="426" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TUE OR SAT (OIL…</text>
        <rect class="dd-mask" x="690" y="433" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="738" y="442" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RECOVERY NIGHTS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Cleanse: Lukewarm Water Only (Dry/Normal), Cleanse: Gentle Amino-Acid C">
          <rect class="dd-mask" x="208" y="84" width="212" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="208" y="84" width="212" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="314" y="111" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cleanse: Lukewarm Water</text>
          <text class="dd-txt-ink" x="314" y="126" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Only (Dry/Normal)</text>
          <text class="dd-txt-muted" x="314" y="144" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or Gentle Amino Cleanser (Oily)</text>
          <rect class="dd-mask" x="472" y="76" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="76" width="224" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="584" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cleanse: Gentle Amino-Acid</text>
          <text class="dd-txt-ink" x="584" y="117" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cleanser</text>
          <text class="dd-txt-muted" x="584" y="135" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(30s lukewarm massage, cleanses</text>
          <text class="dd-txt-muted" x="584" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">non-waterproof SPF)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Optional Antioxidant?, Active Night? (Only After 4 Wks Stable Barrier)">
          <rect class="dd-mask" x="216" y="284" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="216" y="284" width="188" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="224" y="290" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="244" y="299" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="310" y="327" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Optional Antioxidant?</text>
          <rect class="dd-mask" x="456" y="284" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="456" y="284" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="464" y="290" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="484" y="299" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="572" y="322" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Active Night? (Only After 4</text>
          <text class="dd-txt-ink" x="572" y="337" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Wks Stable Barrier)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 10-15% L-Ascorbic Acid (Vitamin C), Pea-Sized Retinol (0.1%-0.3%), 1-2%">
          <rect class="dd-mask" x="116" y="520" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="116" y="520" width="196" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="214" y="547" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">10-15% L-Ascorbic Acid</text>
          <text class="dd-txt-ink" x="214" y="562" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Vitamin C)</text>
          <text class="dd-txt-muted" x="214" y="580" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or 2-5% Niacinamide Serum</text>
          <rect class="dd-mask" x="364" y="520" width="160" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="520" width="160" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="444" y="547" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pea-Sized Retinol</text>
          <text class="dd-txt-ink" x="444" y="562" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(0.1%-0.3%)</text>
          <text class="dd-txt-muted" x="444" y="580" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on completely dry skin</text>
          <rect class="dd-mask" x="576" y="528" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="528" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="684" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1-2% Salicylic Acid (BHA)</text>
          <text class="dd-txt-muted" x="684" y="572" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">targeted on nose and forehead</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Moisturizer: Lightweight Barrier Lotion, Barrier Moisturizer">
          <rect class="dd-mask" x="200" y="764" width="228" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="200" y="764" width="228" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="314" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Moisturizer: Lightweight</text>
          <text class="dd-txt-ink" x="314" y="805" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Barrier Lotion</text>
          <text class="dd-txt-muted" x="314" y="823" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Skip in humid summer if sunscreen</text>
          <text class="dd-txt-muted" x="314" y="836" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">is moisturizing)</text>
          <rect class="dd-mask" x="480" y="772" width="224" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="772" width="224" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="798" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Barrier Moisturizer</text>
          <text class="dd-txt-muted" x="592" y="816" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Ceramides + Squalane + Panthenol</text>
          <text class="dd-txt-muted" x="592" y="829" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">B5)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Daily UV Index 3+">
          <rect class="dd-mask" x="368" y="956" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="956" width="168" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="962" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="396" y="971" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="452" y="993" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Daily UV Index 3+</text>
          <text class="dd-txt-muted" x="452" y="1011" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or Sitting Near Window?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Broad-Spectrum Sunscreen">
          <rect class="dd-mask" x="336" y="1144" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="1144" width="232" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="452" y="1170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Broad-Spectrum Sunscreen</text>
          <text class="dd-txt-muted" x="452" y="1188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SPF 30-50+, PA++++ (Coin-Sized ~1g,</text>
          <text class="dd-txt-muted" x="452" y="1201" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Wait 3 Min)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Ready for Day">
          <rect class="dd-mask" x="384" y="1336" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1336" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="452" y="1368" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ready for Day</text>
        </g>
        <line class="dd-rule" x1="40" y1="1424" x2="920" y2="1424" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1440" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1452" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="155" y="1452" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="175" y="1460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="280" y="1452" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="400" y="1452" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="420" y="1460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Decoding the Core Three (C-M-S) Ingredients

1. **Gentle Cleanser (氨基酸洁面)**:
   - **Look for on INCI label**: `Sodium Cocoyl Glycinate` (椰油酰甘氨酸钠), `Potassium Cocoyl Glutamate` (椰油酰谷氨酸钾), `Sodium Lauroyl Glutamate` (月桂酰谷氨酸钠), or `Sodium Methyl Cocoyl Taurate` paired with `Cocamidopropyl Betaine` or `Decyl Glucoside` (APG).
   - **Avoid daily**: Soap-base formulas listing `Myristic Acid` (肉豆蔻酸) + `Lauric Acid` (月桂酸) + `Potassium Hydroxide` (氢氧化钾) in the top five ingredients, as well as `Sodium Lauryl Sulfate` (SLS) and physical walnut/apricot scrubs.
2. **Barrier Moisturizer (保湿修护乳/霜)**:
   - **Look for**: Physiological lipids (`Ceramide NP/AP/EOP` + `Cholesterol` + `Phytosphingosine`), `Squalane` (角鲨烷), `Panthenol` (维生素B5), `Niacinamide` (烟酰胺 2–5%, regulates sebum and strengthens barrier), `Glycerin`, and `Ectoin` (依克多因).
   - **Budget reality**: A well-formulated CNY 80–220 dermatological moisturizer (e.g., CeraVe PM/Lotion, La Roche-Posay B5/Toleriane, Winona, Curel, Vanicream) delivers 100% of the barrier science of a CNY 2,500 luxury jar.
3. **Broad-Spectrum Sunscreen (广谱防晒)**:
   - **Specs**: Commuting requires `SPF 30–50, PA+++` or `PA++++`; outdoor hiking/beach requires water-resistant `SPF 50+, PA++++`.
   - **Dosage math**: SPF lab testing uses $\sigma = 2.0\text{ mg/cm}^2$. An adult male face + ears measures roughly $400\text{--}450\text{ cm}^2$, requiring **0.8 to 1.0 grams** (a full 1-RMB coin puddle or two full finger-lengths). Applying half the dose drops effective protection exponentially, not linearly.
   - **Application rule**: Dot evenly across forehead, cheeks, nose, chin, and neck; spread gently in one direction rather than rubbing back and forth like lotion, then wait 3–5 minutes for the polymer film to set.

### Introducing Active Ingredients Safely (`早C晚A` & Acids)

Never introduce actives until your C-M-S baseline has run smoothly for 4 weeks with zero stinging. Introduce **one active at a time**:

| Active Ingredient | Primary Mechanism | Starting Concentration | Safe Ramp Protocol | Critical Contraindications |
| :--- | :--- | :--- | :--- | :--- |
| **Retinol (视黄醇)** / **Adapalene 0.1%** | Binds nuclear RAR receptors; accelerates cell turnover, stimulates dermal collagen, shrinks sebaceous activity | 0.1% Retinol (cosmetic) or 0.1% Adapalene (for comedonal acne) | Wk 1–2: Every 3rd night using **Sandwich Method** (thin moisturizer -> pea-sized retinol -> moisturizer). Wk 3–4: Every other night. Wk 5+: Nightly as tolerated | **PM only** (photolabile); strict AM SPF; never combine on same night with AHA/BHA; contraindicated in pregnancy |
| **Salicylic Acid (水杨酸 BHA)** | Lipophilic beta-hydroxy acid; penetrates sebum-filled pores to dissolve keratin/oil plugs and reduce inflammation | 0.5% – 2.0% leave-on pad/serum | 1x–2x per week at night on oily T-zone or blackhead-prone nose; never on dry cheeks | Avoid stacking with Retinol or Vitamin C in the same session; stop if skin flakes excessively |
| **Azelaic Acid (壬二酸)** | Inhibits *C. acnes*, normalizes follicular keratinization, blocks tyrosinase in hyperactive melanocytes | 10% – 15% gel/suspension | Pea-sized amount spot-applied or thin layer PM (transient 10-min itching is normal initially) | Excellent gentle alternative for rosacea, red/brown post-acne marks (`痘印`) |
| **Vitamin C (原型VC)** | Scavenges UV-induced reactive oxygen species (ROS), co-factor for collagen synthesis, inhibits melanin | 10% – 15% L-Ascorbic Acid + Vit E + Ferulic Acid | 3–4 drops in AM on dry skin before moisturizer and sunscreen; store cool/dark; discard if oxidized dark orange | Low pH (~3.0) can sting compromised barriers—use 3-O-Ethyl Ascorbic Acid or Ascorbyl Glucoside if sensitive |

### Skincare IQ-Tax Traps to Reject
- **Daily Sheet Masks (天天敷面膜)**: Soaking skin for 20 minutes daily causes corneocyte swelling and lipid disruption (**overhydration / maceration 水合过度**), leading to contact dermatitis and acne flares. Limit hydrating masks to post-sun or occasional pre-event use (<= 1x/week).
- **Tear-Off Pore Strips (撕拉鼻贴)**: Mechanically rips sebaceous filaments AND healthy stratum corneum off the nose without changing oil production; pores refill within 48 hours and stretch wider over time. Use 2% BHA + mineral oil/cleansing oil gentle massage instead.
- **"Pore-Shrinking" Toners & Ice Rubbing**: Pores have no arrector pili muscle around their opening—they cannot "open and close" with hot/cold water. Apparent pore size depends on sebum output (controlled by niacinamide/BHA/retinoids) and dermal collagen elasticity (protected by SPF + retinoids).

---

## 2. Complete Clinical Dental Protocol (全周期口腔防御体系)

Dental neglect is one of the highest negative-ROI mistakes a thirty-something adult can make. Tooth enamel has **zero living cells and cannot regenerate** once cavitated, and alveolar bone lost to chronic periodontitis never grows back naturally.

### The Dental Cost Escalation Curve

| Stage | Pathology | Clinical Symptom | Approximate Cost in China (Per Tooth) | Time & Pain Cost |
| :--- | :--- | :--- | :--- | :--- |
| **0. Prevention** | Unmineralized plaque biofilm | None | **CNY 400 – 800 / year** (Floss + Heads + 2x Scaling) | 4 mins/day + 2x 45-min visits/yr |
| **1. Shallow/Mid Caries** | Enamel / outer dentin demineralization | None, or mild cold/sweet twinge | **CNY 300 – 800** (3M Z350/P60 composite resin filling) | Single 30-min painless visit |
| **2. Pulpitis** | Bacterial invasion of pulp nerve | Spontaneous throbbing night pain | **CNY 4,000 – 8,000** (Microscopic Root Canal + All-Ceramic Crown) | 3–4 visits over 1 month |
| **3. Extraction & Loss** | Root fracture or severe periodontitis | Loose tooth, abscess, inability to chew | **CNY 8,000 – 18,000** (Titanium Implant + Abutment + Crown; even post-VBP集采) | 3–6 months surgical osseointegration |

### Daily Biofilm Physics & 4-Part Defense Loop

Oral bacteria organize into sticky **dental plaque biofilm** within 4–12 hours after brushing. If undisturbed for **24 to 72 hours**, calcium and phosphate ions in saliva mineralize soft plaque into rock-hard **calculus / tartar (牙结石)**, which no toothbrush can ever remove. Furthermore, toothbrush bristles physically reach only **60% of tooth surface area** (outer, inner, biting surfaces), leaving the **40% interproximal contact walls (牙缝邻面)** completely untouched—where adult cavities (`邻面龋`) and periodontal pockets predominantly start.

```html preview title="Daily Biofilm Physics & 4-Part Defense Loop"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Daily Biofilm Physics &amp; 4-Part Defense Loop</title>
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
      max-width: 1620px;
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
    svg { display: block; width: 100%; min-width: 1620px; }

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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Daily Biofilm Physics &amp; 4-Part Defense Loop</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1620 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-skin-dental-grooming-and-wardrobe-1-title 01-skin-dental-grooming-and-wardrobe-1-desc">
        <title id="01-skin-dental-grooming-and-wardrobe-1-title">Daily Biofilm Physics &amp; 4-Part Defense Loop</title>
        <desc id="01-skin-dental-grooming-and-wardrobe-1-desc">Architecture diagram for Daily Biofilm Physics &amp; 4-Part Defense Loop illustrating relationships across Step 1: Nightly String Floss C-shape hug 1-2mm into gum sulcus Shears sticky interproximal plaque, Step 2: Optional W</desc>
        <defs>
          <pattern id="01-skin-dental-grooming-and-wardrobe-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-skin-dental-grooming-and-wardrobe-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-skin-dental-grooming-and-wardrobe-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-skin-dental-grooming-and-wardrobe-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-skin-dental-grooming-and-wardrobe-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-skin-dental-grooming-and-wardrobe-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 300,166 H 320 V 170 H 392" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-skin-dental-grooming-and-wardrobe-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 624,162 H 638 Q 644,162 644,168 V 168 Q 644,174 650,174 H 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-1-arrow)"/>
        <path class="dd-line-muted" d="M 920,158 H 932 Q 940,158 940,166 V 170 Q 940,178 948,178 H 1012" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-1-arrow)"/>
        <path class="dd-line-muted" d="M 1240,154 H 1252 Q 1260,154 1260,162 V 173 Q 1260,181 1268,181 H 1332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-1-arrow)"/>
        <path class="dd-line-muted" d="M 1332,151 H 1284 Q 1276,151 1276,143 V 104 Q 1276,96 1268,96 H 32 Q 24,96 24,104 V 158 Q 24,166 32,166 H 68" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-skin-dental-grooming-and-wardrobe-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 300,166 H 320 V 170 H 392"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Step 1: Nightly String Floss">
          <rect class="dd-mask" x="68" y="124" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="68" y="124" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="76" y="130" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="92" y="139" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="184" y="163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 1: Nightly String Floss</text>
          <text class="dd-txt-muted" x="184" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">C-shape hug 1-2mm into gum sulcus ·</text>
          <text class="dd-txt-muted" x="184" y="194" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Shears sticky interproximal plaque</text>
          <text class="dd-wm-accent" x="292" y="202" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Step 2: Optional Water Flosser">
          <rect class="dd-mask" x="392" y="116" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="392" y="116" width="232" height="100" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="400" y="122" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="418" y="131" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="508" y="155" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 2: Optional Water</text>
          <text class="dd-txt-ink" x="508" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flosser</text>
          <text class="dd-txt-muted" x="508" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">60-90 PSI warm water pulse · Flushes</text>
          <text class="dd-txt-muted" x="508" y="201" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">wisdom-tooth pockets and debris</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Step 3: Sonic Brush + Fluoride Paste">
          <rect class="dd-mask" x="716" y="116" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="716" y="116" width="204" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="724" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="738" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="818" y="155" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 3: Sonic Brush +</text>
          <text class="dd-txt-ink" x="818" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fluoride Paste</text>
          <text class="dd-txt-muted" x="818" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Modified Bass 45-deg, 2 mins ·</text>
          <text class="dd-txt-muted" x="818" y="201" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1,100-1,450 ppm Fluoride</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Step 4: Spit Foam, DO NOT Rinse">
          <rect class="dd-mask" x="1012" y="116" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1012" y="116" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1020" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1034" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1126" y="155" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 4: Spit Foam, DO NOT</text>
          <text class="dd-txt-ink" x="1126" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rinse</text>
          <text class="dd-txt-muted" x="1126" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Leaves topical fluoride film · 30+</text>
          <text class="dd-txt-muted" x="1126" y="201" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">mins enamel remineralization</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Step 5: Biannual Clinical Scaling">
          <rect class="dd-mask" x="1332" y="116" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="1332" y="116" width="232" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="1340" y="122" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1356" y="131" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="1448" y="155" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 5: Biannual Clinical</text>
          <text class="dd-txt-ink" x="1448" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scaling</text>
          <text class="dd-txt-muted" x="1448" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Every 6-12 months ultrasonic scaling</text>
          <text class="dd-txt-muted" x="1448" y="201" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· and Bitewing X-ray caries check</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1580" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="160" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="180" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-backend" x="285" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="400" y="360" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="420" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

### Exact Execution Specs for Each Dental Step

1. **Nightly String Floss BEFORE Brushing**:
   - Flossing *before* brushing clears interdental channels so fluoride toothpaste foam can penetrate between teeth, increasing interproximal fluoride retention by ~30–40%.
   - **Floss selection**: Choose smooth **PTFE flat ribbon floss (扁线)** if you have tight contacts (e.g., Oral-B Glide), or **expanding woven polyester floss (膨胀水洗线)** (e.g., Dr. Tung's / Jordan Expand) for standard contacts—woven fibers expand on saliva contact and wipe far more plaque than cheap waxed nylon picks. Beginners can use Y-shaped or bow floss picks (`牙线棒`) for back molars, then transition to spool floss.
   - **C-Shape Technique**: Ease the floss gently past the contact point using a tiny horizontal sawing motion (**never snap straight down** onto the gum papilla). Wrap the floss into a **"C" hugging one tooth**, slide 1–2 mm into the painless gingival crevice, wipe upward 3 times, then wrap into a reverse "C" hugging the neighboring tooth and wipe 3 times.
   - **Never use wooden/bamboo toothpicks (`牙签`)**: Rigid wedges crush the triangular gum papilla, creating irreversible **black triangles (`黑三角`)** that trap even more food.
2. **Water Flosser (`冲牙器`) — Role & Limits**:
   - Keep a countertop or cordless water flosser for quick post-lunch rinsing, around crowns/retainers, or flushing partially erupted wisdom teeth. Understand the fluid mechanics: high-pressure water flushes loose food and planktonic bacteria, **but cannot strip adherent biofilm off tight enamel contact points**. Treat it as a car wash hose—you still need the mechanical sponge (string floss).
3. **Electric Toothbrush & Modified Bass Technique**:
   - **Hardware**: Either a high-frequency sonic brush (31,000–38,000 strokes/min, e.g., Philips Sonicare / Laifen / Usmile flagship with **visible pressure sensor**) or a 3D oscillating-rotating brush (e.g., Oral-B iO series). **Pressure sensor is mandatory**—over-brushing horizontally causes wedge-shaped cervical abrasion (`楔状缺损`) and irreversible gum recession.
   - **Technique**: Angle bristles at **45 degrees toward the gumline** so bristle tips sit right at the gingival sulcus. Hold lightly in place for 2–3 seconds per 2-tooth pair without aggressive scrubbing, letting the sonic vibration do the work across all 4 quadrants (outer -> inner -> chewing surfaces, 30s each = 2 minutes). Replace heads every **3 months** before bristles splay.
4. **Toothpaste Chemistry & The "Spit, Don't Rinse" Habit**:
   - **Active ingredient**: `Sodium Fluoride` (氟化钠) or `Stannous Fluoride` (氟化亚锡, adds antibacterial anti-gingivitis action) at **1,100 to 1,450 ppm fluoride** (`0.11% – 0.145%`). For cold sensitivity, choose pastes with `Calcium Sodium Phosphosilicate` (NovaMin) or `5% Potassium Nitrate`.
   - **Spit, Don't Rinse**: After 2 minutes of brushing at night, **spit out the excess foam thoroughly and do not rinse with water** (wipe your lips only). Leaving trace fluoride in saliva overnight continuously remineralizes early sub-surface enamel lesions.
   - **Avoid**: `Tranexamic acid` (`凝血酸/传明酸`) toothpastes if your gums bleed—bleeding gums indicate bacterial gingivitis, and hemostatic agents mask the warning alarm while alveolar bone continues eroding underneath! Also avoid abrasive charcoal/baking-soda whitening pastes for daily use.
5. **Clinical Dental Checkup & Wisdom Teeth Strategy**:
   - **Every 6–12 months**: Visit a public stomatology hospital (`口腔医院牙周科`) or trusted private clinic for **ultrasonic supragingival scaling (`超声波洁牙`) + air polishing (`喷砂` removes tea/coffee stain smoothly)**. Ask for **bitewing X-rays (`咬翼片`)** every 12–24 months—visual mirror exams miss up to 50% of early interproximal cavities!
   - **Note on "Teeth Feeling Loose or Gaps Widening After Scaling"**: Scaling does *not* widen gaps; tartar had previously eaten away your gum papilla and filled the empty space like dirty cement. Removing the cement reveals the pre-existing recession and stops further bone loss.
   - **Impacted Wisdom Teeth (`阻生智齿`)**: Take a panoramic X-ray (`曲面断层片`). Horizontally or mesially tilted wisdom teeth lean directly into the distal root of your vital 2nd molar—trapping food invisibly until *both* teeth decay beyond saving. Extract problematic wisdom teeth **before age 35** while jawbone elasticity is higher and post-op healing is 2x faster.

---

## 3. High-Precision Grooming & Personal Hygiene Systems

People form subconscious impressions of competence and self-respect from micro-hygiene cues within 1.5 meters. Automate these low-effort habits so they never slip.

### Hair, Scalp & Hairline Defense
- **3.5-Week Barber Cadence**: Men's side/neck hair grows ~1.2 cm per month; waiting 7 weeks creates a cycle of looking overgrown for 3 weeks and freshly buzzed for 1 week. Book every 24–28 days. **Pro tip**: Immediately after your best haircut, shoot 4 clear photos (front, left, right, back) under bright light and save them in a dedicated `Barber` phone album along with clipper guard notes (e.g., *"Sides 6mm natural taper, keep parietal ridge weight so sides don't stick out, scissor-trim top 1.5 cm, natural neckline"*).
- **Clinical Dandruff / Oily Scalp Control**: Flaking accompanied by scalp itching or redness is usually *Malassezia* yeast overgrowth (seborrheic dermatitis `脂溢性皮炎`), not "dry scalp". Keep a bottle of **2% Ketoconazole lotion/shampoo (`2%酮康唑洗剂`)** or **1% Selenium Sulfide (`二硫化硒`)**: massage foam onto the scalp, **leave on for 4–5 minutes** before rinsing, 2x/week for 3 weeks, then 1x every 1–2 weeks for maintenance, using a gentle amino-acid/sulfate-free shampoo on normal days.
- **Early Hairline / Crown Thinning (`雄激素性脱发` AGA)**: At 32, watch for progressive temple recession (`M型发际线`) or vertex thinning (`地中海`). **Ginger shampoos (`生姜洗发水`), black sesame paste, and scalp laser combs sold on livestreaming are near-total IQ taxes for AGA** (gingerol has even shown hair-follicle inhibition in lab studies). If thinning begins, visit a public hospital dermatology hair clinic (`三甲皮肤科毛发专病门诊`) early—topical **5% Minoxidil foam** and physician-prescribed **1mg Finasteride** only rescue miniaturizing follicles *before* they permanently fibrose.

### The Sunday Night 5-Minute Grooming Checklist
1. **Nose Hair**: Run a dual-edge rotary electric nose-hair trimmer (`电动鼻毛修剪器`) around the lower nostril rim (**never pluck nose hairs with tweezers**—folliculitis inside the nasal vestibule connects via valveless veins to the cavernous sinus, the medical "danger triangle of the face" `面部危险三角区`).
2. **Eyebrows & Ears**: Pluck stray hairs between the eyebrows (glabella) and trim overly long outlier brow hairs using a brow comb + small scissors.
3. **Nails & Cuticles**: Clip fingernails following the natural curve leaving 0.5–1 mm white edge; clip **toenails straight across (`一字平剪`)** rather than rounding deep into the corners to prevent painful ingrown toenails (`甲沟炎`). Apply urea/glycerin hand cream if cuticles split (`倒刺` comes from friction and dryness, NOT vitamin deficiency—clip `倒刺` cleanly at the base with nail clippers, never rip!).
4. **Breath & Tongue Hygiene**: Gently scrape the back third of your tongue 3 times each night with a stainless-steel or medical plastic **tongue scraper (`刮舌器`)**—anaerobic bacteria on the posterior tongue coating generate ~85% of non-systemic morning breath volatile sulfur compounds (VSCs). Persistent halitosis despite flossing + tongue scraping warrants checking for **tonsil stones (`扁桃体结石`)**, periodontal pockets, or *H. pylori* gastritis.

### Odor Chemistry & Subtle Fragrance Etiquette
- **Antiperspirant vs. Deodorant**: Sweat from eccrine glands is odorless; body odor occurs when axillary *Corynebacterium* metabolizes apocrine lipids. **Deodorants (`体香剂`)** only mask odor or inhibit bacteria. **Antiperspirants (`止汗露`, containing Aluminum Zirconium / Aluminum Chlorohydrate)** form temporary gel plugs inside sweat ducts. **Physics hack**: Apply roll-on antiperspirant **at night before bed onto completely dry underarms**, when sweat glands are inactive so plugs set properly—applying right after a hot morning shower washes straight off!
- **Office Fragrance Rule**: Fragrance should be **discovered at hug distance, never announced across a conference room**. Choose fresh, clean Eau de Toilette (EDT) or light Eau de Parfum (EDP) built around bergamot, neroli, vetiver, cedarwood, tea, or clean musk. Maximum **1 to 2 sprays** under your shirt on the chest/collarbone.

---

## 4. Smart-Casual Capsule Wardrobe for Engineers

Most thirty-something engineers fall into one of two wardrobe traps: wearing faded conference swag T-shirts with stretched collars and baggy athletic sneakers everywhere, or panic-buying stiff, shiny polyester suits that sit unworn in the closet. The optimal solution is an **interchangeable, logo-free, natural-fiber smart-casual capsule**.

### Rule 1: Anatomical Fit Beats Every Luxury Logo

A CNY 199 Uniqlo U / Muji / tailored cotton shirt that hits your exact anatomical landmarks looks ten times sharper than an ill-fitting CNY 4,500 designer piece. Verify these six checkpoints in the fitting room:

| Garment Zone | Exact Fit Checkpoint | Common Mistake to Reject | Tailor Fixability |
| :--- | :--- | :--- | :--- |
| **Shoulder Seam** | Seam sits squarely on the outer edge of your acromion bone (shoulder corner) | Drooping 3 cm down the biceps (unless intentional boxy heavyweight tee) or pulling tight | **Hard/Expensive** — always nail shoulders off the rack |
| **Collar & Neckline** | 1–2 fingers slide comfortably inside buttoned shirt collar; crew neck sits flush against collarbone | Stretched, wavy "bacon neck" (`荷叶边`) exposing undershirt | Unfixable on tees — buy ribbed 2-ply collars |
| **Chest & Torso** | Skims torso with 4–6 cm ease when pinched per side; zero button-pulling "X" creases | Skin-tight gym compression look OR billowing tent fabric around waist | Easy (CNY 40–80 dart/side-seam taper) |
| **Shirt / Jacket Sleeve** | Long-sleeve cuff ends precisely at the **ulnar wrist bone** (base of thumb); jacket shows 1 cm shirt cuff | Covering half the palm or riding 4 cm up forearm | Easy on shirts/unfunctional cuffs |
| **Trouser Rise & Thigh** | Mid-rise or mid-high rise sitting naturally above hip bone; straight-tapered leg with clean drape | Ultra-low rise cutting torso in half + skinny calves hugging calves tightly | Buy mid-rise straight-tapered (`直筒微锥`) |
| **Trouser Hem (Break)** | **No break (`九分/无堆叠`)** skimming top of shoe, or **slight quarter break** touching shoe vamp once | 5–8 cm of fabric accordion-bunching above sneakers (`裤脚堆叠显矮显邋遢`) | **Easiest CNY 20 fix** — hem EVERY pair of trousers! |

### Rule 2: Fabric Engineering Spec Sheet

Read garment care labels (`水洗标成分表`) exactly like hardware datasheets:

| Category | Winning Spec to Buy | Inferior Spec to Avoid | Why It Matters |
| :--- | :--- | :--- | :--- |
| **Base T-Shirts** | **220–260 gsm** 100% Extra-Long Staple cotton (Supima / Xinjiang ELS), combed compact-spun, high-density ribbed collar | Thin <160 gsm carded cotton or high-polyester blends | Heavyweight ELS cotton drapes cleanly over chest/midsection, **eliminates nipple projection (`防激凸`)**, and survives 50+ washes without collar warping |
| **Knitwear (Spring/Autumn/Winter)** | **100% Extra-Fine Merino Wool (`超细美丽诺羊毛`, <= 19.5 micron)** crewnecks, polos, and cardigans | Acrylic (`腈纶`) / cheap nylon blends that pill (`起球`) after 3 wears and trap static/sweat | Merino wool naturally regulates temperature, resists bacterial odor for days, breathes indoors, and looks refined solo or layered |
| **Casual Shirts** | **100% Cotton Oxford (OCBD)**, chambray, Tencel-cotton, or **55% Linen / 45% Cotton** (summer) | Shiny 100% polyester "non-iron" dress shirts worn untucked with jeans | Matte natural texture bridges casual trousers and chinos without looking like a bank teller or real-estate agent |
| **Everyday Trousers** | **Cotton twill chinos (2% elastane)**, **technical 4-way stretch elastomultiester** (e.g., Lululemon ABC / Commission Warpstreme style), **tropical wool trousers**, dark un-distressed raw/rinse selvedge denim | Ripped/acid-wash skinny jeans, saggy fleece sweatpants outside the gym | Technical stretch chinos and wool trousers feel like sweatpants on 8-hour flights or desk days while looking tailored |
| **Outerwear** | Unstructured navy/charcoal hopsack blazer, water-repellent field/Harrington jacket, 90% goose-down clean-baffle coat (`700+ Fill Power`), double-faced wool overcoat | Loud neon outdoor logos in formal settings, faux-leather (`PU皮` peels in 2 years) | Clean, matte, unbranded silhouettes stay timeless for 8–10 years |
| **Socks & Underwear** | Mid-calf solid navy/charcoal ribbed cotton or Merino socks; **MicroModal (兰精莫代尔 90%+)** boxer briefs | White athletic ankle socks with dark trousers; 100% cotton briefs that stay damp | MicroModal breathes 50% better than cotton and resists shrinking/hardening |

### The 16-Piece Combinatorial Capsule Matrix

Stick to a cohesive neutral palette—**Navy, Charcoal, Olive, Off-White, Heather Grey, Light Blue**—where literally every top pairs cleanly with every bottom and outer layer:

- **Tops (7)**: 2x Off-white heavyweight 240g crew tees, 1x Navy heavyweight tee, 1x Light-blue cotton Oxford button-down, 1x White linen-cotton casual shirt, 1x Charcoal extra-fine Merino crewneck sweater, 1x Navy Merino knit polo.
- **Bottoms (4)**: 1x Navy technical stretch tapered trousers, 1x Khaki/Olive cotton twill chinos, 1x Medium-charcoal wool-blend trousers, 1x Dark indigo rinse straight-tapered jeans (zero rips/whiskers).
- **Outerwear (3)**: 1x Navy/Olive Harrington or overshirt jacket, 1x Unstructured charcoal/navy hopsack blazer, 1x Winter clean matte down jacket or wool balmacaan coat.
- **Footwear Rotation (3)**:
  1. **Minimalist Full-Grain White/Off-White Leather Sneakers** (zero giant logos; clean rubber midsole wiped weekly).
  2. **Dark Brown Suede Loafer / Chelsea Boot / Goodyear-Welted Derby** (elevates chinos/wool trousers instantly for dinners, interviews, or presentations).
  3. **Ergonomic Cushioned Walking / Running Shoes** (e.g., Asics Kayano/Nimbus, New Balance 990v6, Hoka Clifton—dedicated to 10,000+ step commutes, workouts, and travel days).

### Garment & Shoe Longevity Protocol
- **Cold Wash + Mesh Bags**: Wash clothes inside-out at **30 deg C** on gentle cycle (`冷水轻柔洗`). Put knits and shirts in zippered laundry mesh bags (`洗衣袋`) so zippers/buttons never abrade fibers.
- **Skip Fabric Softener (`柔顺剂`) on Towels & Technical Wear**: Cationic surfactants coat fibers in waxy film, destroying moisture-wicking performance and locking body odor into gym clothes and bath towels.
- **Cedar Shoe Trees & 24-Hour Rotation**: Human feet perspire ~100–200 mL of moisture per day. Wearing the same leather sneakers two days straight rots the insole lining and breeds odor. Insert **unvarnished red cedar shoe trees (`雪松木鞋撑`)** immediately after taking off leather shoes to absorb moisture, neutralize odor, and flatten toe-box creases.
