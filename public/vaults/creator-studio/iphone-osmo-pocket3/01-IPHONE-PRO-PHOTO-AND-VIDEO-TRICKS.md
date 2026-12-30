# iPhone Pro Camera Mastery: Focal Lengths, Exposure Control, Apple Log & Blackmagic Camera

The iPhone Pro carries one of the most sophisticated multi-camera optical arrays ever miniaturized into a consumer device—yet 90% of people point it on factory defaults and get brittle, overly bright, hyper-sharpened images that scream "shot on a smartphone."

Mastering the iPhone Pro is not about buying clip-on anamorphic lenses. It is about **defeating aggressive computational tone-mapping**, **staying strictly on optical/sensor-binned sweet spots**, and **taking manual control of exposure, shutter angle, and color space**.

*(For how the iPhone Pro pairs with the DJI Osmo Pocket 3 in a unified carry kit, start at [00-README.md](00-README.md).)*

---

## 1. Deconstructing the "Smartphone Look" (Why Defaults Fail)

When you press the shutter or record button in the default iOS Camera app, you are not capturing a linear optical photograph. Apple's Image Signal Processor (ISP) fuses 8 to 12 bracketed frames via **Smart HDR** and **Deep Fusion**, applying three aggressive transformations optimized for viewing on a small screen outdoors at noon:

1. **Shadow Crushing Elimination (Over-Lifted Shadows)**: Dark cozy corners in a dimly lit ramen shop or jazz bar get boosted up to middle gray (`45–60 IRE`), destroying atmosphere, mystery, and lighting directionality.
2. **Local Tone-Mapping Flattening**: Bright windows and faces in shade are compressed toward the exact same brightness level, producing an unnatural "HDR halo" around hairlines and rooftops.
3. **High-Frequency Unsharp Masking**: Dark 1-pixel and 2-pixel contrast outlines are drawn around foliage, brick, facial pores, and stubble—creating harsh "crunchy" video texture.

Every technique in this playbook directly neutralizes one or more of those three ISP behaviors.

---

## 2. Mastering the Optical Focal Length Sweet Spots

An iPhone Pro (15 Pro Max, 16 Pro / Pro Max, and newer) is **not** a continuous optical zoom lens. It is three discrete prime cameras (`13mm`, `24mm`, `120mm`) supplemented by lossless center-sensor Quad-Bayer readout modes on the `48MP` main sensor. Zooming to arbitrary intermediate numbers like `2.4x` or `3.8x` forces the phone to upscale cropped `12MP` pixels—turning fine detail into watercolor mush.

### How the 48MP Main Sensor Creates 24mm, 28mm, and 35mm

The main `1/1.28-inch` Quad-Bayer sensor contains $8064 \times 6048$ photosites (`48MP`):
- **`1x` (`24mm`, `24MP` / `48MP`)**: Reads the full sensor area, combining $2\times 2$ binned `12MP` dynamic range with full-resolution `48MP` luminance detail.
- **`1.2x` (`28mm`, `24MP`)**: Crops gently into the sweet center of the `48MP` array while fusing high-density center photosites—far cleaner than post-cropping a `12MP` JPEG.
- **`1.5x` (`35mm`, `24MP`)**: Crops to an approximately `20MP–24MP` native center readout region, giving classic photojournalistic framing with noticeably less wide-angle edge stretching than `24mm`.
- **`2x` (`48mm`, `12MP`)**: Reads the exact central $4032 \times 3024$ (`12MP`) unbinned pixel area (`1:1` pixel readout without digital upscaling, though individual `1.22 µm` unbinned pixels gather $4\times$ less light per pixel in dim interiors).

### Complete iPhone Pro Focal Length Architecture

| UI Button | Full-Frame Equiv. | Physical Sensor Used | Optical Quality | Ideal Subject & Visual Emotion | Strictly Avoid When |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`0.5x`** | **13 mm** (`f/2.2`) | Ultra-Wide (`1/2.55"`) | Good in bright sun; soft corners | Grand cathedral ceilings, cramped interiors, dramatic leading lines, macro `2cm` | Human faces near frame edges (severe skull stretching); dim night scenes |
| **`1x`** | **24 mm** (`f/1.78`) | Main Full (`1/1.28"`) | **Maximum sensor light & dynamic range** | Night scenes, environmental context, tabletop group dinners | Tight headshots closer than `0.8m` (enlarges noses by ~25% vs ears) |
| **`1.2x`** | **28 mm** (`f/1.78`) | Main Sensor Fusion | **Near-peak (`24MP` output)** | Street photography, travel walking shots (Ricoh GR / Leica Q classic FOV) | Pitch-black night scenes where full `24mm` pixel binning helps slightly |
| **`1.5x`** | **35 mm** (`f/1.78`) | Main Sensor Fusion | **Excellent (`24MP` output)** | **Best everyday human-eye documentary lens**; half-body portraits, food plates | Ultra-tight macro (minimum focus distance on main lens is ~`20cm`) |
| **`2x`** | **48 mm** (`f/1.78`) | Main `12MP` 1:1 Center | Clean in daylight; noisier at night | Across-the-table portraits, overhead 45-degree food framing | Low-light interiors (iOS may secretly fall back to cropping `24mm` `12MP`!) |
| **`2.1x–4.9x`** | **50–118 mm** | **Digital upscale** | **POOR — Dead Zone** | **Never use intentionally** | **Always step forward with `2x` or step back to use native `5x` (`120mm`)** |
| **`5x`** | **120 mm** (`f/2.8`) | Tetraprism Telephoto | **True Optical Telephoto** | Architectural geometry, compressed street candids, mountain layers, distant details | Subjects closer than `1.0m–1.2m` or dim interiors (iOS hijacks to `1x` digital crop!) |

### Field Focal-Length Selection Decision Tree

```html preview title="Field Focal-Length Selection Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Field Focal-Length Selection Decision Tree</title>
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
      max-width: 1152px;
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
    svg { display: block; width: 100%; min-width: 1152px; }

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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>Field Focal-Length Selection Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1152 864" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-iphone-pro-photo-and-video-tricks-0-title 01-iphone-pro-photo-and-video-tricks-0-desc">
        <title id="01-iphone-pro-photo-and-video-tricks-0-title">Field Focal-Length Selection Decision Tree</title>
        <desc id="01-iphone-pro-photo-and-video-tricks-0-desc">Architecture diagram for Field Focal-Length Selection Decision Tree illustrating relationships across Framing a Shot on iPhone Pro, Subject Category?, Available Working Distance?, Use 1.5x (35mm) or 2x (48mm) Zero nose d</desc>
        <defs>
          <pattern id="01-iphone-pro-photo-and-video-tricks-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-iphone-pro-photo-and-video-tricks-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-iphone-pro-photo-and-video-tricks-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-iphone-pro-photo-and-video-tricks-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-iphone-pro-photo-and-video-tricks-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-iphone-pro-photo-and-video-tricks-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 558,104 V 121 Q 558,124 561,124 H 561 Q 564,124 564,127 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 531,232 V 244 Q 531,252 523,252 H 340 Q 332,252 332,260 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path class="dd-line-muted" d="M 295,392 V 404 Q 295,412 287,412 H 184 Q 176,412 176,420 V 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path class="dd-line-muted" d="M 369,392 V 420 Q 369,428 377,428 H 436 Q 444,428 444,436 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,232 V 260 Q 568,268 576,268 H 578 Q 586,268 586,276 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path class="dd-line-muted" d="M 555,392 V 436 Q 555,444 563,444 H 690 Q 698,444 698,452 V 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path class="dd-line-muted" d="M 617,392 V 452 Q 617,460 625,460 H 692 a 6,6 0 0,1 12,0 H 936 Q 944,460 944,468 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path class="dd-line-muted" d="M 605,232 V 276 Q 605,284 613,284 H 806 Q 814,284 814,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path class="dd-line-muted" d="M 786,392 V 468 Q 786,476 794,476 H 938 a 6,6 0 0,1 12,0 H 1064 Q 1072,476 1072,484 V 636 Q 1072,644 1064,644 H 436 Q 428,644 428,652 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path class="dd-line-muted" d="M 842,392 V 484 Q 842,492 850,492 H 938 a 6,6 0 0,1 12,0 H 1080 Q 1088,492 1088,500 V 652 Q 1088,660 1080,660 H 688 Q 680,660 680,668 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-iphone-pro-photo-and-video-tricks-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 558,104 V 121 Q 558,124 561,124 H 561 Q 564,124 564,127 V 168"/>
        <rect class="dd-mask" x="382" y="259" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="432" y="268" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PORTRAIT / FRIE…</text>
        <rect class="dd-mask" x="184" y="468" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="234" y="477" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TIGHT TABLE (0.…</text>
        <rect class="dd-mask" x="452" y="484" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="502" y="493" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OUTDOOR / STREE…</text>
        <rect class="dd-mask" x="594" y="292" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="640" y="301" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FOOD / COFFEE…</text>
        <rect class="dd-mask" x="578" y="425" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="626" y="434" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">45-DEGREE HERO…</text>
        <rect class="dd-mask" x="730" y="441" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="780" y="450" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FULL TABLE SPRE…</text>
        <rect class="dd-mask" x="660" y="265" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="710" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRAVEL / STREET…</text>
        <rect class="dd-mask" x="700" y="625" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="750" y="634" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DAYLIGHT / GOLD…</text>
        <rect class="dd-mask" x="834" y="641" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="884" y="650" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NIGHT / DIM INT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Framing a Shot on iPhone Pro">
          <rect class="dd-mask" x="452" y="48" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="452" y="48" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="558" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Framing a Shot on iPhone</text>
          <text class="dd-txt-ink" x="558" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pro</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Subject Category?">
          <rect class="dd-mask" x="480" y="168" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="480" y="168" width="160" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="488" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="508" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="560" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Subject Category?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Available Working Distance?, Overhead or 45-Degree?, Ambient Light Leve">
          <rect class="dd-mask" x="216" y="328" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="216" y="328" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="224" y="334" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="244" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="332" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Available Working Distance?</text>
          <rect class="dd-mask" x="488" y="328" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="328" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="334" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="516" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="586" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Overhead or 45-Degree?</text>
          <rect class="dd-mask" x="724" y="328" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="724" y="328" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="732" y="334" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="752" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="814" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ambient Light Level?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Use 1.5x (35mm) or 2x (48mm), Use 5x (120mm Optical), Use 1.5x (35mm) o">
          <rect class="dd-mask" x="64" y="536" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="536" width="224" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="176" y="562" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use 1.5x (35mm) or 2x</text>
          <text class="dd-txt-ink" x="176" y="577" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(48mm)</text>
          <text class="dd-txt-muted" x="176" y="595" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Zero nose distortion + flattering</text>
          <text class="dd-txt-muted" x="176" y="608" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">proportions</text>
          <rect class="dd-mask" x="328" y="552" width="232" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="552" width="232" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="444" y="578" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use 5x (120mm Optical)</text>
          <text class="dd-txt-muted" x="444" y="596" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">True optical background compression</text>
          <rect class="dd-mask" x="600" y="544" width="196" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="544" width="196" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="698" y="571" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use 1.5x (35mm) or 2x</text>
          <text class="dd-txt-ink" x="698" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(48mm)</text>
          <text class="dd-txt-muted" x="698" y="604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Eliminates warped plate rims</text>
          <rect class="dd-mask" x="836" y="552" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="836" y="552" width="216" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="944" y="578" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use 1.2x (28mm) Held High</text>
          <text class="dd-txt-muted" x="944" y="596" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Clean geometry + Level indicator</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Alternate 28mm / 35mm Context, Stick to 1x (24mm) or 1.2x (28mm)">
          <rect class="dd-mask" x="328" y="704" width="200" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="704" width="200" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="428" y="731" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Alternate 28mm / 35mm</text>
          <text class="dd-txt-ink" x="428" y="746" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Context</text>
          <text class="dd-txt-muted" x="428" y="764" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with 120mm Compressed Details</text>
          <rect class="dd-mask" x="568" y="704" width="224" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="568" y="704" width="224" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="680" y="731" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stick to 1x (24mm) or 1.2x</text>
          <text class="dd-txt-ink" x="680" y="746" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(28mm)</text>
          <text class="dd-txt-muted" x="680" y="764" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Largest f/1.78 entrance pupil</text>
        </g>
        <line class="dd-rule" x1="40" y1="812" x2="1112" y2="812" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="828" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="840" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="848" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="840" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="848" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

> **Enable 28mm and 35mm Fast Tap**: Go to `Settings > Camera > Formats > Main Camera` (or `Fusion Camera`), turn ON **28 mm** and **35 mm**, and set your **Default Lens** to **28 mm** or **35 mm** instead of `24 mm`. Simply tapping the `1x` circle in the viewfinder now cycles cleanly through `24mm -> 28mm -> 35mm`!

---

## 3. Stock Camera App Mastery: Day-1 Settings & Rapid Field Tricks

Even when you need 1-second draw speed from the lock screen without opening a third-party app, proper configuration transforms stock Camera output immediately.

### Essential `Settings > Camera` Checklist

| Menu Path | Setting | Value | Engineering Rationale |
| :--- | :--- | :--- | :--- |
| `Camera > Composition` | **Grid** & **Level** | **ON** | Prevents 1.5-degree crooked horizons and aligns vertical architectural lines |
| `Camera > Formats` | **Camera Capture** | **High Efficiency** | Required for 10-bit HEIF, 24MP Fusion stills, and 4K60 / Log codecs |
| `Camera > Formats` | **Photo Mode** | **24 MP** | Doubles spatial detail over 12MP at ~2.5MB file size |
| `Camera > Formats` | **ProRAW & Resolution Control** | **ON** (`JPEG-XL Lossy` or `ProRAW Max`) | Puts instant `RAW` toggle in top corner for hero sunset/night frames |
| `Camera > Formats` | **Apple ProRes** -> **Log** | **ON** (`Log` selected) | Unlocks Apple Log recording when needed |
| `Camera > Record Video` | **Lock Camera** | **ON** | Stops iPhone from jarring mid-shot lens jumps (`1x` to `5x` shift) while zooming |
| `Camera > Record Video` | **Lock White Balance** | **ON** | **Critical**: locks Kelvin tint the instant you hit Record so skin never shifts green-to-orange |
| `Camera > Record Video` | **Enhanced Stabilization** | **OFF** (default) | Prevents unnecessary `10%+` crop and low-light shutter boosting on gentle pans |
| `Camera > Preserve Settings` | **Exposure Adjustment** | **ON** | Displays permanent EV gauge in top corner and remembers your `-0.3` / `-0.5 EV` bias |
| `Camera > Preserve Settings` | **Macro Control** | **ON** | Stops jarring automatic jump to the inferior Ultra-Wide lens when moving near coffee/food |
| `Camera > Macro Control` | **Show Flower Icon** | **ON** | Lets you manually tap the yellow flower icon *only* when you truly want `2cm` macro |

### Trick 1: The `AE/AF Lock` + `-0.5 EV` Reflex (Instant Cinema Contrast)

This single 1.5-second habit improves 90% of iPhone photos and stock videos:
1. Frame your shot at `28mm`, `35mm`, or `120mm`.
2. **Long-press (`1.2 seconds`)** on your subject's lit cheek or the brightest important texture until the yellow **`AE/AF LOCK`** banner pulses at the top.
3. **Slide your finger downward** alongside the yellow sun icon to **`-0.3 EV` to `-0.7 EV`** (`-1.0 EV` in dramatic directional sunlight or neon night streets).
4. Shoot.

**Why this works**: Pulling exposure down by half a stop prevents highlight clipping on skin foreheads, porcelain plates, and clouds, while forcing dark shadows back down to `10–20 IRE` where shadow noise stays invisible and natural chiaroscuro contrast returns.

### Trick 2: Photographic Styles Tone Pad (`Tone -40`) for Permanent Anti-HDR Stills

On iPhone 16 Pro (and Photographic Styles on 15 Pro):
- Set **Tone** to **`-35` to `-50`** (on 16 Pro, drag the 2D control pad slightly **down** on the vertical Tone axis to deepen shadows, while keeping Undertone neutral).
- Unlike a post-capture filter, Photographic Styles execute **inside the semantic ISP pipeline** before HEIF encoding—protecting skin warmth while letting background shadows fall naturally dark without editing a 75MB ProRAW file.

### Trick 3: Handheld Live Photo Long-Exposure (No Tripod, No ND Filter)

Want silky motion-blurred waterfalls, rushing subway trains behind a sharp commuter, or blurred tourist crowds in front of a monument in broad daylight?
1. Turn **Live Photo ON** (concentric circle icon top right).
2. Brace both elbows tightly against your ribs, exhale halfway, and hold completely still for **1.5 seconds before** and **1.5 seconds after** tapping the shutter.
3. Open the photo in **Photos**, tap the **`LIVE`** dropdown badge in the top-left corner, and choose **`Long Exposure`**.
4. iOS aligns the static architecture across ~45 frames using gyroscopic telemetry and stacks the moving water/trains/crowds into a smooth 2-second silk exposure—even at midday without carrying a tripod or ND1000 filter!

---

## 4. Blackmagic Camera App: True Manual Cinema Physics

Even with `Lock White Balance` enabled, the stock iOS Camera app still **refuses to lock shutter speed**. Step outside into sunshine at `24fps`, and stock iOS spikes the electronic shutter to `1/1500s` or `1/3000s`—freezing every water droplet and hand gesture into brittle, jittery `Saving Private Ryan` staccato motion.

Install the free **Blackmagic Camera** app from Blackmagic Design to turn the iPhone Pro into a manual cinema B-cam.

### The 180-Degree Shutter Angle Rule

To replicate natural human retinal motion blur, exposure time $T_{\text{shutter}}$ should equal half the frame interval ($180^\circ$ of a $360^\circ$ rotary cinema shutter):

$$T_{\text{shutter}} = \frac{\theta}{360^\circ \times \text{FPS}}$$

- At **`24 fps`**: $T_{\text{shutter}} = \frac{180}{360 \times 24} = \frac{1}{48}\text{ s}$ (use `1/50s` in 50Hz AC countries like Mainland China, Europe, and Eastern Japan to prevent indoor LED banding).
- At **`30 fps`**: $T_{\text{shutter}} = \frac{180}{360 \times 30} = \frac{1}{60}\text{ s}$.
- At **`60 fps`**: $T_{\text{shutter}} = \frac{180}{360 \times 60} = \frac{1}{120}\text{ s}$ (or `1/100s` under 50Hz lighting).

> **Important Optical Catch**: Because the iPhone Pro has a **fixed physical aperture** (`f/1.78` on `1x`, `f/2.8` on `5x`), locking shutter speed to `1/48s` in outdoor daylight **will overexpose the image solid white** even at base ISO (`ISO 55`), *unless* you snap a **Magnetic Variable ND Filter (`ND8–ND64`)** onto a MagSafe filter mount! Without an ND filter outdoors, leave Shutter on Auto and rely on Apple Log for highlight recovery; indoors or at golden hour/night, **always lock `1/48s` or `1/50s`**.

### Optimal Blackmagic Camera Menu Setup (Set Once)

1. **`Settings > Record`**:
   - **Codec**: **`HEVC (H.265)`** (delivers **10-bit 4:2:0 Apple Log** straight to internal storage at ~`60–110 Mbps`—roughly **1/12th the file size** of ProRes 422 HQ with 95% of the visual grading latitude for personal vlogs!) OR **`Apple ProRes 422 LT`** when connected to an external SSD for heavy VFX/grading.
   - **Resolution**: `4K` (`3840x2160`).
   - **Color Space**: **`Apple Log - HDR`** (`Apple Log`).
   - **Time Lapse / Frame Drop Warning**: Enable **Drop Frame Alert** so you know immediately if storage slows down.
2. **`Settings > Camera`**:
   - **Shutter Measurement**: `Shutter Speed` (easier to verify `1/50s` vs `1/60s` anti-flicker) or `Shutter Angle` (`180°`).
   - **Stabilization**: **`Standard`** (never `Extreme` unless running handheld—`Standard` preserves wider FOV and minimal low-light warp).
   - **Lock White Balance on Record**: **ON**.
3. **`Settings > Monitor` & `LUTs`**:
   - **Zebra**: **`95%`** (warns right before Apple Log specular highlights clip).
   - **Focus Assist**: `Colored Lines` (Green or Red peaking when pulling manual focus on `120mm`).
   - **Display LUT**: **ON** -> Select built-in **`Apple Log to Rec.709`**.
   - **Record LUT to Clip**: **OFF** (crucial: lets you monitor rich, normal contrast on screen while recording flat 10-bit Apple Log data onto disk!).
4. **`Settings > Audio`**:
   - **Audio Source**: `iPhone Microphone` (set to `Back` or `Stereo` for ambient B-roll) or `USB` when a DJI Mic 2 receiver is plugged in.
   - **Format**: `Linear PCM` (`48 kHz`).

---

## 5. Shooting ProRes & HEVC Apple Log (Internal vs MagSafe NVMe SSD)

Apple Log is transformative not merely because it records 10-bit color (`1,024` tonal steps per channel vs `256` in 8-bit), but because **enabling Apple Log completely bypasses Apple's aggressive sharpening and Smart HDR local tone-mapping**. Edges look silky, highlights roll off like celluloid, and skin tones lose that orange/plastic digital cast.

### Codec Bitrate & Storage Math (`4K 24fps` / `30fps`)

| Recording Method | Codec & Bit Depth | Approx. Data Rate | Storage per 10 Mins | Requires External USB-C SSD? | Recommended Use Case |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Blackmagic App Internal** | **HEVC 10-bit 4:2:0 Apple Log** | ~75 Mbps (`9.4 MB/s`) | **~5.6 GB** | **No** (records to internal iPhone storage!) | **90% of daily life & travel B-roll** |
| **External NVMe (Sweet Spot)** | **ProRes 422 LT 10-bit Apple Log** | ~410 Mbps (`51 MB/s`) | ~30.5 GB | Required at `4K60` (optional at `4K24/30`) | Paid client work, heavy color grading, fast NLE scrubbing |
| **External NVMe (Standard)** | **ProRes 422 10-bit Apple Log** | ~590 Mbps (`74 MB/s`) | ~44.0 GB | Recommended (`4K60` mandatory) | Hero commercial / documentary interviews |
| **External NVMe (Max)** | **ProRes 422 HQ 10-bit Apple Log** | ~885 Mbps (`110 MB/s`) | ~66.0 GB | Mandatory for practical capacity | Overkill for personal vlogs; wastes 6x disk space |

> **Key Engineering Insight**: Stock iOS Camera locks Apple Log exclusively behind massive **ProRes** files (`~6 GB per minute` in 4K30 HQ). **Blackmagic Camera** unlocks **Apple Log inside 10-bit HEVC**, shrinking files by **10x** with zero umbilical SSD cable required for everyday `4K24/30` shooting!

### Ultra-Clean MagSafe External SSD Rigging (When Shooting ProRes `4K60`)

When you do want zero-compression ProRes `4K 60fps` Apple Log (which writes up to `220 MB/s` and requires an external USB 3.2 Gen 2 `10Gbps` drive formatted as **`exFAT`** or **`APFS`**):

```html preview title="Ultra-Clean MagSafe External SSD Rigging"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ultra-Clean MagSafe External SSD Rigging</title>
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
    <p class="eyebrow">Steps · Creator Studio</p>
    <h1>Ultra-Clean MagSafe External SSD Rigging</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-iphone-pro-photo-and-video-tricks-1-title 01-iphone-pro-photo-and-video-tricks-1-desc">
        <title id="01-iphone-pro-photo-and-video-tricks-1-title">Ultra-Clean MagSafe External SSD Rigging</title>
        <desc id="01-iphone-pro-photo-and-video-tricks-1-desc">Steps diagram for Ultra-Clean MagSafe External SSD Rigging (When Shooting Pr illustrating relationships across 58mm / 67mm Magnetic VND Filter (2 to 5 Stops), Slim MagSafe Filter Adapter Ring, iPhone Pro (USB-C 10Gbps Po</desc>
        <defs>
          <pattern id="01-iphone-pro-photo-and-video-tricks-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-iphone-pro-photo-and-video-tricks-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-iphone-pro-photo-and-video-tricks-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-iphone-pro-photo-and-video-tricks-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-iphone-pro-photo-and-video-tricks-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-iphone-pro-photo-and-video-tricks-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: 58mm / 67mm Magnetic">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">58mm / 67mm Magnetic</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">VND Filter (2 to 5 Stops)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Slim MagSafe Filter">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Slim MagSafe Filter</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Adapter Ring</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: iPhone Pro">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">iPhone Pro</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(USB-C 10Gbps Port)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: MagSafe M.2 2230 NVMe">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MagSafe M.2 2230 NVMe</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Enclosure (1TB to 2TB exFAT)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: External Power Bank">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">External Power Bank</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Long Tripod Takes)</text>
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

**Hardware Selection Rules for External SSDs**:
1. **Sustained Write Speed, Not Peak Cache Speed**: Cheap thumb drives advertise `1000 MB/s` burst speed, then thermal-throttle to `40 MB/s` after 45 seconds when SLC cache fills—dropping frames mid-take. Choose sustained-write M.2 2230 NVMe enclosures (with low power draw `< 4.5W`, e.g., Lexar SL500 Portable Magnetic SSD or WD SN770M inside an aluminum MagSafe heatsink enclosure).
2. **Cable Rating**: The included white Apple charging cable inside the iPhone box is **USB 2.0 (`480 Mbps`)**—it **cannot** record `4K60` ProRes! Always use a certified `10 Gbps` (USB 3.2 Gen 2) short U-bend ribbon cable so nothing snags your fingers.

### Two-Click Apple Log Color Conversion in DaVinci Resolve

Never manually drag Contrast and Saturation sliders to grade Apple Log—log curves are mathematical logarithmic encodings that require a proper Color Space Transform (CST):
1. Drop your iPhone Apple Log clip onto a DaVinci Resolve timeline.
2. Add a **`Color Space Transform`** effect on Node 2 (reserving Node 1 *before* it for Exposure/Offset and White Balance adjustments):
   - **Input Color Space**: `Apple Log`
   - **Input Gamma**: `Apple Log`
   - **Output Color Space**: `Rec.709`
   - **Output Gamma**: `Rec.709` (or `Gamma 2.4`)
   - **Tone Mapping Method**: `DaVinci` (Luminance Mapping ON)
3. Adjust Offset/Lift/Gain gently on Node 1—because Node 1 sits in linear/log space *upstream* of the Rec.709 clamp, you can pull down blown sunlit clouds by 2 full stops cleanly!

---

## 6. Field Failure Modes & Instant Fixes

### 1. Indoor LED Banding / Rolling Black Bars (`50Hz` vs `60Hz`)
- **Symptom**: Horizontal dark bands roll across restaurant walls or shop signs in video.
- **Physics**: Mains AC power and cheap PWM-dimmed LEDs pulse at $2 \times f_{\text{mains}}$ (`100 Hz` in `50 Hz` grids: Mainland China, Hong Kong, Europe, UK, Australia, Tokyo/Eastern Japan; `120 Hz` in `60 Hz` grids: USA, Canada, Taiwan, Korea, Osaka/Kyoto/Western Japan!).
- **Fix**: Set shutter speed to an exact integer divisor of pulse frequency:
  - In **50Hz grids (China / Europe / Tokyo)**: Use **`1/50s`** or **`1/100s`**.
  - In **60Hz grids (USA / Osaka-Kyoto / Taiwan)**: Use **`1/60s`** or **`1/120s`**.

### 2. The `5x` (`120mm`) Secretly Falling Back to `1x` Digital Zoom
- **Symptom**: You tap `5x` inside a museum or close to a plate of food, and the resulting photo/video looks blocky and pixelated.
- **Root Cause**: Whenever light is dim or the subject sits closer than `~1.1 meters`, the stock Camera app silently ignores the `f/2.8` tetraprism lens and digitally zooms `500%` into the `24mm` `1x` sensor!
- **Fix**: Step back past `1.2 meters` in stock Camera, OR shoot in **Blackmagic Camera** / **Halide**, where selecting the **`120mm` Telephoto** physical hardware lens guarantees zero secret sensor-swapping.

### 3. Night-Time Floating Green Orbs (Internal Ghosting)
- **Symptom**: Pointing toward bright streetlamps or neon signs at night produces inverted green dots floating in the dark sky.
- **Root Cause**: Specular internal reflection bouncing between the flat sapphire lens cover and the sensor's IR-cut filter.
- **Fix**:
  1. Wipe skin grease off the lens cover horizontally in one direction with a dry microfiber cloth (radial wiping creates star-burst streaks).
  2. Tilt the phone by 2–3 degrees so those green ghost reflections land *on top of* bright buildings or textured pavement where they vanish visually, rather than floating in empty black sky.

---

## Next Step in the System

Whenever the camera needs to **walk smoothly, track you hands-free while talking, or glide through low-light evening streets** without electronic stabilization shimmer, put the iPhone back in your pocket and draw the Pocket 3. Proceed to **[02-DJI-OSMO-POCKET-3-COMPLETE-MASTERY.md](02-DJI-OSMO-POCKET-3-COMPLETE-MASTERY.md)**.
