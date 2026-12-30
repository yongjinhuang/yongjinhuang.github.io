# DJI Osmo Pocket 3 Complete Field Playbook

The DJI Osmo Pocket 3 is the rarest category of consumer hardware: a palm-sized 179g tool whose mechanical 3-axis gimbal, `1-inch` stacked CMOS sensor (`20mm f/2.0` equivalent), and instant rotatable 2-inch OLED screen solve problems that even USD 4,000 mirrorless bodies struggle with when you are traveling, eating, or exploring solo.

Out of the box, however, the Pocket 3 ships with **over-sharpened consumer defaults, twitchy gimbal pan speed, auto-exposure pumping, and confusing tracking behaviors**. Configure it properly once on Day 1, and every clip looks damped, organic, and cinema-grade.

*(See [00-README.md](00-README.md) for how Pocket 3 pairs with iPhone Pro, and [01-IPHONE-PRO-PHOTO-AND-VIDEO-TRICKS.md](01-IPHONE-PRO-PHOTO-AND-VIDEO-TRICKS.md) for covering `35mm` and `120mm` telephoto shots.)*

---

## 1. Day-1 Optimal Menu & Image Engineering Setup

Before filming your first clip, swipe through the Pocket 3 touchscreen menus to lock in these permanent foundation settings.

### Step 1: Defeat Digital Crunchy Edges (`Image Adjustment`)
1. Swipe **left** from the right edge of the viewfinder to open shooting parameters.
2. Switch from `Auto` to **`PRO`** mode (top-right toggle badge).
3. Tap **`Image Adjustment`** (slider icon):
   - **Sharpness**: **`-1`** (or **`-2`** if cutting directly alongside soft cinema cameras / Black Mist filters). Factory `0` adds harsh digital edge ringing around hair, leaves, and building rooflines.
   - **Noise Reduction**: **`-2`**. Factory `0` smears fine skin texture into waxy plastic in dim rooms. Leaving fine monochromatic luma grain (`-2`) preserves micro-detail and allows vastly cleaner post-noise reduction in DaVinci Resolve if ever needed.

### Step 2: Color Profiles — `D-Log M (10-bit)` vs `HLG` vs `Normal`

While in **`PRO`** mode, tap **`Color`**:

| Color Mode | Bit Depth & Chroma | Dynamic Range & Tonality | Exposure Compensation Target | When to Choose |
| :--- | :--- | :--- | :--- | :--- |
| **Normal** | 8-bit `4:2:0` (`Rec.709`) | Baked contrast & punchy DJI color science | **`-0.3 EV`** (protects sky & forehead highlights) | Fast same-day edits, sharing straight via DJI Mimo app to phone |
| **HLG** | 10-bit `4:2:0` (`Rec.2020`) | High dynamic range with bright speculars | **`0.0` to `-0.3 EV`** | Editing HDR timelines for iPhone / iPad OLED & YouTube HDR |
| **D-Log M** | **10-bit `4:2:0` (`1.07B` colors)** | **Flat semi-log curve; smooth highlight roll-off** | **`0.0` to `-0.3 EV`** *(Never overexpose!)* | **Default choice for vlogs, travel films, and matching iPhone Apple Log** |

> **Critical D-Log M Exposure Rule (Do NOT ETTR!)**: Unlike Sony `S-Log3` (where cinematographers expose `+1.3` to `+1.7 EV` to the right), DJI `D-Log M` allocates most of its 10-bit code values around middle gray and clips highlights abruptly near `95 IRE`. **Expose D-Log M at `0.0 EV` or `-0.3 EV`**, and turn ON **`Color Recovery`** (in the pull-down quick menu, LUT icon) so your Pocket 3 screen previews normalized Rec.709 contrast while recording flat 10-bit D-Log M to the microSD card.

### Step 3: System & Gimbal Damping Settings (Swipe Down from Top)

| Menu Icon / Path | Setting | Optimal Value | Why It Matters |
| :--- | :--- | :--- | :--- |
| **Rotational Speed** (Gimbal dial icon) | Gimbal Follow Speed | **`Slow`** | Eliminates robotic micro-jerks; mimics a heavy fluid-head cinema tripod pan |
| **Settings (Gear) > Gimbal Startup Direction** | Lens Direction on Flip | **`Forward`** (or `Last Setting`) | Ensures flipping the screen open instantly points outward to capture fleeting street scenes |
| **Settings > Screen Off When Locked** | Rotate Screen to Power Off | **`2s`** (or `Immediately`) | Lets you snap the screen vertical to power down cleanly with one thumb |
| **Settings > Anti-Flicker** | Mains Frequency | **`50 Hz`** (China/EU/East JP) or **`60 Hz`** (US/West JP) | Prevents horizontal dark rolling bands under indoor LED/fluorescent tubes when Shutter is Auto |
| **Settings > Gridlines** | Framing Overlay | **`Grid + Diagonals`** (or `Grid`) | Essential for leveling horizons in `FPV` mode and placing faces on rule-of-thirds intersections |
| **Settings > Wireless Mic > LED** | TX Status Lights | **OFF** | Turns off bright blue/green/red lights on your chest when wearing DJI Mic 2 in public! |
| **Settings > Video Compression** | Codec | **`HEVC` (`H.265`)** | Required for 10-bit `D-Log M` and `HLG` recording |

### Step 4: Program Your 3 Custom Mode Slots (`C1`, `C2`, `C3`)

Fumbling with ISO, frame rate, and gimbal modes on a busy sidewalk guarantees missed moments. Swipe down -> tap the **`C` (Custom Mode)** icon to save three instant field profiles:

| Preset Slot | Mode & Resolution | Shutter / ISO | WB & Color | Gimbal Mode & Speed | Field Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`C1`: Everyday Vlog & A-Roll** | Video `4K 24fps` (or `30fps`) | Auto Shutter (with VND outdoors) or `1/50s`; ISO `50–800`; EV `-0.3` | `5600K` (or AWB Outdoors); `D-Log M` (`-1` Sharp, `-2` NR) | **`Follow`**, Speed `Slow` | Talking while walking, general daytime storytelling |
| **`C2`: Dreamy Slow-Mo B-Roll** | Video `4K 60fps` | `1/120s` (or `1/100s` in 50Hz); ISO `50–1600`; EV `-0.3` | `5600K`; `D-Log M` (`-1` Sharp, `-2` NR) | **`Tilt Locked`**, Speed `Slow` | Smooth slider reveals, parallax orbits, pouring coffee/cooking slowed to `40%` |
| **`C3`: Night Street & Cafe** | **Low-Light** `4K 24/30fps` *(or Video `PRO` `D-Log M`)* | Fixed **`1/50s`** (50Hz) / **`1/60s`** (60Hz); ISO `50–3200` | Locked **`4300K`** | **`Tilt Locked`**, Speed `Slow` | Neon night markets, dim izakayas, cozy evening walks with zero light-smear |

*Note on `4K 120fps`*: Access dedicated **Slow Motion** mode (`4K 120fps`) via the mode carousel for hero 5x slow-motion bursts (raindrops hitting puddles, wok flames, train passing). Note that `4K 120fps` records 8-bit Normal color with baked audio muted/separated—use `C2` (`4K 60fps`) when you want full 10-bit `D-Log M` color grading!

---

## 2. Mastering the 3 Gimbal Modes & Trigger Muscle Memory

Understanding *which physical axes are locked vs damped* separates intentional camera movement from seasick wandering. Every 3-axis gimbal controls three rotations:
- **Pan (Yaw)**: Turning left and right horizontally.
- **Tilt (Pitch)**: Looking up at the sky and down at the ground.
- **Roll (Horizon)**: Tilting your head ear-to-shoulder.

### The Three Gimbal Modes Deconstructed

1. **`Follow` (Pan Follows + Tilt Follows | Roll Locked Level)**
   - **Behavior**: Horizon stays dead level, while the camera smoothly follows both your left/right turns and your upward/downward hand tilts.
   - **Use For**: Solo vlogging (`A-roll`), POV storytelling (looking down at your boarding pass then tilting up to the departure gate), following children or pets.
2. **`Tilt Locked` (Pan Follows | Tilt Locked + Roll Locked)**
   - **Behavior**: The lens stares straight ahead at a fixed vertical angle (usually `0°` horizontal) **no matter how high or low you raise your arm** or tilt the handle!
   - **Use For**: **80% of cinematic B-roll**—linear hallway walks, low-to-high crane elevations, pushing over a dining table without accidentally pitching down at your shoes.
3. **`FPV` / `Perpetual FPV` (All 3 Axes Follow — Pan, Tilt, Roll)**
   - **Behavior**: Unlocking the roll motor lets the horizon bank smoothly like a banking aircraft wing as you twist your wrist.
   - **Use For**: Energetic transitions, winding spiral staircases, POV cycling, creative Dutch-angle reveals. *(Never leave `FPV` active during normal talking shots, or crooked horizons will make viewers dizzy.)*

### 5D Joystick Button Muscle Memory (Memorize Until Automatic)

The tiny clickable joystick on the handle is also your mechanical command trigger:

| Joystick Gesture | Mechanical Action | Critical Field Application |
| :--- | :--- | :--- |
| **Single Press** | Cancels `ActiveTrack` (if active) | Instant unlock when stepping out of solo tracking |
| **Double Press** | **Recenter Gimbal** | Always double-press with handle vertical *before* starting any move |
| **Triple Press** | **180° Selfie Flip** | Seamless mid-clip switch from showing your view to talking to camera (and back!) |
| **Press and Hold** | **FULL LOCK Mode (All 3 Axes Locked)** | **Secret Cinema Weapon**: Locks Pan, Tilt, and Roll completely parallel in space! Move your arm left, right, up, down, or diagonally to emulate a USD 2,000 mechanical camera slider or jib arm! |

### Gimbal Mode & Gesture Routing Diagram

```html preview title="Gimbal Mode & Gesture Routing Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Gimbal Mode &amp; Gesture Routing Diagram</title>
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
      max-width: 1120px;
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
    svg { display: block; width: 100%; min-width: 1120px; }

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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>Gimbal Mode &amp; Gesture Routing Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1120 504" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-dji-osmo-pocket-3-complete-master-0-title 02-dji-osmo-pocket-3-complete-master-0-desc">
        <title id="02-dji-osmo-pocket-3-complete-master-0-title">Gimbal Mode &amp; Gesture Routing Diagram</title>
        <desc id="02-dji-osmo-pocket-3-complete-master-0-desc">Architecture diagram for Gimbal Mode &amp; Gesture Routing Diagram illustrating relationships across Desired Camera Shot, What Kind of Motion?, Mode: Follow (Speed: Slow) Smooth Pan + Tilt, Level Horizon, Mode: Tilt Locked (</desc>
        <defs>
          <pattern id="02-dji-osmo-pocket-3-complete-master-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-dji-osmo-pocket-3-complete-master-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-dji-osmo-pocket-3-complete-master-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-dji-osmo-pocket-3-complete-master-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-dji-osmo-pocket-3-complete-master-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-dji-osmo-pocket-3-complete-master-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 560,104 V 121 Q 560,124 563,124 H 563 Q 566,124 566,127 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-dji-osmo-pocket-3-complete-master-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 512,232 V 244 Q 512,252 504,252 H 184 Q 176,252 176,260 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-dji-osmo-pocket-3-complete-master-0-arrow)"/>
        <path class="dd-line-muted" d="M 545,232 V 260 Q 545,268 537,268 H 444 Q 436,268 436,276 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-dji-osmo-pocket-3-complete-master-0-arrow)"/>
        <path class="dd-line-muted" d="M 579,232 V 276 Q 579,284 587,284 H 692 Q 700,284 700,292 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-dji-osmo-pocket-3-complete-master-0-arrow)"/>
        <path class="dd-line-muted" d="M 612,232 V 292 Q 612,300 620,300 H 694 a 6,6 0 0,1 12,0 H 948 Q 956,300 956,308 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-dji-osmo-pocket-3-complete-master-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 560,104 V 121 Q 560,124 563,124 H 563 Q 566,124 566,127 V 168"/>
        <rect class="dd-mask" x="302" y="233" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="344" y="242" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SOLO TALKING…</text>
        <rect class="dd-mask" x="440" y="249" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="490" y="258" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WALKING DOWN ST…</text>
        <rect class="dd-mask" x="590" y="265" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="640" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PURE SLIDER TRU…</text>
        <rect class="dd-mask" x="734" y="281" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="784" y="290" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DYNAMIC BANKING…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Desired Camera Shot">
          <rect class="dd-mask" x="472" y="48" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="48" width="176" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="560" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Desired Camera Shot</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: What Kind of Motion?">
          <rect class="dd-mask" x="472" y="168" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="472" y="168" width="180" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="480" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="500" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="562" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">What Kind of Motion?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Mode: Follow (Speed: Slow), Mode: Tilt Locked (Speed: Slow), Hold Down ">
          <rect class="dd-mask" x="64" y="352" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="352" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="176" y="378" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mode: Follow (Speed: Slow)</text>
          <text class="dd-txt-muted" x="176" y="396" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Smooth Pan + Tilt, Level Horizon</text>
          <rect class="dd-mask" x="328" y="344" width="216" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="344" width="216" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="436" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mode: Tilt Locked (Speed:</text>
          <text class="dd-txt-ink" x="436" y="386" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Slow)</text>
          <text class="dd-txt-muted" x="436" y="404" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Horizon + Vertical Pitch Locked</text>
          <rect class="dd-mask" x="584" y="344" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="584" y="344" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="700" y="370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hold Down Joystick Trigger!</text>
          <text class="dd-txt-muted" x="700" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Temporary Full 3-Axis Lock) · Zero</text>
          <text class="dd-txt-muted" x="700" y="401" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pan Drift While Translating</text>
          <rect class="dd-mask" x="856" y="352" width="200" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="856" y="352" width="200" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="956" y="378" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mode: FPV</text>
          <text class="dd-txt-muted" x="956" y="396" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Controlled Wrist Roll Banking</text>
        </g>
        <line class="dd-rule" x1="40" y1="452" x2="1080" y2="452" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="468" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="480" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="480" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## 3. ActiveTrack 6.0: Your Solo Robotic Camera Operator

When filming your own life, nobody is standing behind the camera to reframe as you chop vegetables, make coffee, or gesture at a whiteboard. `ActiveTrack 6.0` uses on-chip vision + mechanical gimbal motors to keep you framed smoothly without digital cropping.

### Three Pro ActiveTrack Techniques

1. **Dynamic Framing (Never Sit Dead Center Like a Passport Photo!)**:
   - Instead of simply double-tapping your face (which pins your nose dead center with wasted headroom above your hair), go to the **ActiveTrack settings** or **drag your finger on the joystick *after* locking ActiveTrack** to offset your face onto the **left-third or right-third upper grid intersection**!
   - Pocket 3's **Dynamic Framing** remembers that golden-ratio composition offset and pans smoothly to preserve your lead room as you lean across a desk or kitchen counter.
2. **Face Auto-Detect Mode for Zero-Touch Vlogging**:
   - Enable **Face Auto-Detect** when filming dedicated solo A-roll: the instant you triple-press into selfie orientation (or step in front of the lens), Pocket 3 locks onto your face automatically without tapping the tiny 2-inch glass.
3. **The Tabletop "Invisible Crew" Setup**:
   - Screw the included **Mini Tripod** onto the `1/4"-20` Battery Handle thread.
   - Place the Pocket 3 at the far corner of your kitchen counter, workbench, or restaurant booth (`1.2m` to `2.0m` away, slightly below or at eye level).
   - Draw a green tracking box over your upper torso, offset framing to the `1/3` grid line, and forget the camera exists for the next 10 minutes. As you walk from the cutting board to the stove, the mechanical head pans silently like a human camera operator.

---

## 4. Night & Low-Light Street Mastery (Zero Motion Smear)

Evenings—warm dinner tables, rainy neon crosswalks, lantern-lit alleys—hold the richest mood in personal life videos, yet most pocket cameras turn night walks into blurry smear.

### Why Gimbal Footwork Still Matters at Night (The Z-Axis Physics)

A 3-axis gimbal cancels **rotational angles** ($\theta_{\text{pan}}, \theta_{\text{tilt}}, \theta_{\text{roll}}$), **not linear vertical translation** ($\Delta Z$). If you stomp your heels at night while shooting `1/50s` shutter:
1. During the `20 ms` (`1/50s`) exposure window, the camera physically drops `8 mm` vertically.
2. Nearby foreground signs or table edges blur vertically by several pixels during that exposure, creating rhythmic "step-bounce pulsing" on every footstep!

### Two Proven Night Shooting Configurations

#### Option A: Dedicated `Low-Light` Mode (Fastest Plug-and-Play)
- Select **`Low-Light`** from the main mode carousel (`4K 24fps` or `30fps`).
- DJI switches to a multi-frame temporal denoising + expanded dynamic range pipeline engineered specifically for high-contrast night highlights (preventing neon signs from blowing out to white blobs while keeping alleys clean up to `ISO 6400`).
- *Tradeoff*: `Low-Light` mode outputs 8-bit `Normal` color (`D-Log M` is unavailable inside dedicated Low-Light mode).

#### Option B: Manual `PRO` `D-Log M` Night Setup (Best Color Control)
When you want 10-bit grading consistency with the rest of your film:
1. Stay in normal **`Video`** mode (`4K 24fps` or `30fps`), `Color: D-Log M`.
2. Switch Exposure from `Auto` to **`M` (Manual)** (or `Auto` with clamped ISO):
   - **Shutter Speed**: Lock strictly at **`1/50s`** (in 50Hz countries like China/Europe) or **`1/60s`** (in 60Hz countries). *Never let Auto Shutter drop to `1/25s` while walking, or every neon sign smears!*
   - **ISO Range**: Set `50–1600` for bustling lit streets, or `50–3200` for quieter residential lanes. On the `1-inch f/2.0` lens, `ISO 1600` at `1/50s` is remarkably clean!
   - **White Balance**: Lock **`4200K` to `4500K`**. At `4300K`, sodium/tungsten restaurant windows glow warm amber (`2800K`) while overhead street LEDs read crisp cool cyan (`5600K`)—giving instant *Blade Runner* / Wong Kar-wai color contrast right in camera!

---

## 5. The 8 Signature Gimbal Moves (Biomechanics & Execution)

Never wave a gimbal aimlessly. Every shot in an edit should execute **one deliberate geometric vector** for `4 to 6 seconds` (holding steady `1 second` before and after the move for clean edit handles).

```html preview title="The 8 Signature Gimbal Moves (Biomechanics & Execution)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The 8 Signature Gimbal Moves (Biomechanics &amp; Execution)</title>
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
    <h1>The 8 Signature Gimbal Moves (Biomechanics &amp; Execution)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-dji-osmo-pocket-3-complete-master-1-title 02-dji-osmo-pocket-3-complete-master-1-desc">
        <title id="02-dji-osmo-pocket-3-complete-master-1-title">The 8 Signature Gimbal Moves (Biomechanics &amp; Execution)</title>
        <desc id="02-dji-osmo-pocket-3-complete-master-1-desc">Steps diagram for 5. The 8 Signature Gimbal Moves (Biomechanics &amp; Execution) illustrating relationships across Beat 1: Wide Reveal (Inverted Crane or Occlusion Wipe), Beat 2: Medium Action (Ninja Walk Track or Parallax O</desc>
        <defs>
          <pattern id="02-dji-osmo-pocket-3-complete-master-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-dji-osmo-pocket-3-complete-master-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-dji-osmo-pocket-3-complete-master-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-dji-osmo-pocket-3-complete-master-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-dji-osmo-pocket-3-complete-master-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-dji-osmo-pocket-3-complete-master-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Beat 1: Wide Reveal">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Beat 1: Wide Reveal</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Inverted Crane or · Occlusion</text>
          <text class="dd-txt-muted" x="192" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Wipe)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Beat 2: Medium Action">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Beat 2: Medium Action</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Ninja Walk Track or · Parallax</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Orbit)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Beat 3: Tight Detail">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Beat 3: Tight Detail</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Hold-Trigger Linear · Push-In at</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">20cm)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Beat 4: Solo Reaction / St…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Beat 4: Solo Reaction / St…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ActiveTrack Rule-of-Thirds · + DJI</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Mic 2)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Beat 5: Scene Transition">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Beat 5: Scene Transition</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Whip Pan or · Walking Hyperlapse)</text>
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

### Move 1: The Ninja Walk (Z-Axis Isolation Foundation)
- **Mode**: `Tilt Locked` (`Speed: Slow`).
- **Biomechanics**: Bend both knees slightly (`15 degrees`), engage your core so your hips glide at a constant height above the pavement, and roll smoothly **heel-to-ball-of-foot** (walking forward) or **toe-to-heel** (walking backward). Tuck your shooting elbow softly (`45 degrees` bend) as a human shock absorber—never lock your arm straight out!

### Move 2: The Inverted Underslung Crane Reveal
- **Mode**: `Tilt Locked` (`Speed: Slow`).
- **Execution**: Flip the Pocket 3 **upside down (`180°` inverted)** so the camera head hangs just `5 cm` above cobblestones, tall grass, or a cafe tabletop. Double-tap the joystick to level the inverted head. Begin walking slowly forward while smoothly raising the camera from ankle height up to chest height behind a foreground object (a stone balustrade, flower bed, or coffee mug).
- **Visual Effect**: Mimics a Hollywood crane jib rising into a grand establishing view with rich foreground parallax.

### Move 3: The Press-and-Hold Linear Slider Push-In / Pull-Out
- **Mode**: Any mode -> **Press and HOLD the joystick button continuously**.
- **Execution**: Frame a close-up subject (`30 cm` from a steaming bowl of noodles, mechanical keyboard, or artisan hands). Hold the joystick button down to freeze all 3 axes, plant your front foot, and shift your body weight smoothly forward (`20 cm` closer) or backward (`30 cm` wider) over `4 seconds`.
- **Visual Effect**: Indistinguishable from a motorized Edelkrone rail slider because pan drift is mathematically zero.

### Move 4: The Parallax 180-Degree Orbit
- **Mode**: `Tilt Locked` + **`ActiveTrack 6.0` locked on center object/person** (no manual thumb pan needed!).
- **Execution**: Draw an ActiveTrack box around your friend, statue, or vintage car (`1.5m` to `3m` radius). Walk in a smooth semicircle sideways (`heel-over-toe` grapevine step) while ActiveTrack counter-rotates the gimbal head smoothly to keep the subject pinned in frame as the background spins behind them!

### Move 5: The Foreground Occlusion Wipe (Invisible Cut)
- **Mode**: **Press-and-Hold Full Lock** (`4K 60fps` recommended).
- **Execution**: Truck laterally left-to-right behind a dark vertical foreground element (a temple pillar, tree trunk, wall edge, or passing pedestrian's coat) until it fills `100%` of the frame in black/blur. Start the *next* location's clip emerging left-to-right from behind a dark doorframe or pillar. Splice the two clips on the dark middle frame in your NLE for a seamless time/location jump.

### Move 6: The Whip Pan Transition
- **Mode**: `Follow` or `Tilt Locked`.
- **Execution**: Hold steady on Subject A for `3 seconds`, then flick your wrist rapidly **horizontally right** (`90+ degrees` in `0.2 seconds`) so motion blur streaks across the sensor. At Location B, start pointing left, flick your wrist **rapidly right** onto Subject B, and hold steady for `3 seconds`. Cut right on the peak motion-blur frame (`add a subtle whoosh SFX` in post).

### Move 7: The 90-Degree Overhead Culinary Sweep
- **Mode**: `Follow` -> Tilt camera straight down (`-90°`), **then Press-and-Hold Joystick** to lock straight-down pitch!
- **Execution**: Raise the Pocket 3 `60 cm` directly above a spread of Chinese dishes, travel journal, or desk gear, and glide smoothly parallel to the table edge from one dish to the next. Locking the trigger prevents the gimbal from hitting pitch gimbal-lock singularities when pointing straight down.

### Move 8: Anchored Walking Hyperlapse & Waypoint Motionlapse
- **Walking Hyperlapse**: Select **`Hyperlapse`** (`4K`, `Rate: 10x` or `15x`). Tap a distant stationary architectural landmark (pagoda tower, clock tower, skyscraper tip) to engage **ActiveTrack**. Walk straight toward it for `2 to 3 minutes`—ActiveTrack keeps that landmark pinned dead-center across 400 footsteps!
- **Night Traffic Light-Trail Motionlapse**: Mount Pocket 3 on the Mini Tripod overlooking an intersection, select **`Motionlapse`**, tap `+` to set Waypoint A (left) and Waypoint B (right), set `Interval: 2s`, `Duration: 10m`, snap on an **`ND16` or `ND64` filter** (at twilight) or `ISO 50`, and set Manual Shutter to **`1/2s` or `1s`**. Every car headlight stretches into silky neon ribbons while the camera pans microscopically across the skyline.

---

## 6. Hardware Care, microSD Cards & Field Pitfalls

1. **microSD Specification**: Always use **UHS-I Speed Class 3 (`U3`), Video Speed Class `V30`, Application Class `A2`** (`128GB` or `256GB` sweet spot—e.g., SanDisk Extreme Pro, Samsung PRO Plus, or Lexar Silver Plus). Cheap `U1 / Class 10` cards choke on `130 Mbps` 4K60 10-bit streams and halt recording mid-take.
2. **Never Force or Pocket an Unprotected Gimbal**: Brushless gimbal ribbon cables are hair-thin. Always snap the Pocket 3 head-first into DJI's Protective Cover (aligning the screen inward) before tossing it into a jacket or bag.
3. **Remove Thick Stacked Filters Before Powering Down**: Thin single-layer magnetic ND or Black Mist filters usually fold flat when the gimbal parks, **but thick rotating VND + CPL combo filters will jam the gimbal arm during power-off parking**, straining the roll motor! Pop thick VND filters onto the magnetic slot inside the Protective Cover *before* rotating the screen shut.

---

## Next Step in the System

Smooth 10-bit gimbal footage still falls flat if wind buffets your audio, midday sun forces a `1/2000s` shutter, or self-consciousness makes you freeze up in cafes. Proceed to **[03-WIRELESS-AUDIO-LIGHTING-AND-ACCESSORIES.md](03-WIRELESS-AUDIO-LIGHTING-AND-ACCESSORIES.md)** to master DJI Mic 2 `32-bit float` audio, magnetic ND/Mist filtration, and low-profile public filming psychology.
