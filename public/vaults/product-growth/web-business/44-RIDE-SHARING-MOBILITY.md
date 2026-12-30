# Ride-Hailing, Mobility Dispatch & Local O2O Platforms

## What Is It?

Ride-hailing, mobility dispatch, and local Online-to-Offline (O2O) platforms (Uber, Lyft, DiDi, Grab, Gojek, DoorDash, Meituan) orchestrate real-time physical transactions in the real world. Unlike traditional e-commerce where inventory sits in a deterministic warehouse rack, mobility supply consists of thousands of independent human drivers moving continuously through congested road networks, with perishable capacity that vanishes every second a car sits idle.

At its core, a mobility platform runs a continuous, city-scale control loop: ingesting millions of noisy GPS telemetry pings per second, indexing supply and demand onto **hierarchical hexagonal spatial grids (H3)**, computing **upfront guaranteed fares** with dynamic spatiotemporal surge multipliers, solving **micro-batch bipartite matching problems** every few seconds, arbitrating two-sided cancellations and GPS fraud, and ranking local O2O merchants using statistically sound confidence intervals.

## Why Should You Care?

Mobility and local O2O systems represent the gold standard for geospatial engineering, real-time marketplace economics, and adversarial anti-fraud design. Naive implementations fail immediately when exposed to real-world physics and human incentives:

- **The Greedy Nearest-Driver Trap**: Assigning the closest available driver immediately to each incoming ride request (First-Come, First-Served Greedy) frequently steals the *only* nearby driver from a second rider who requests a trip 2 seconds later — increasing total fleet deadhead (empty pickup) miles by 15–25%.
- **"Hexagon Hopping" at Surge Boundaries**: If Hex Cell A has a `2.5x` surge multiplier and adjacent Hex Cell B across the street has `1.0x`, price-sensitive riders walk 20 meters across the street to book at `1.0x`, while drivers parked in Cell B decline all `1.0x` pings waiting for Cell A traffic.
- **Upfront Fare vs. Traffic Gridlock Bankruptcy**: You quote a rider an upfront locked fare of `$22.00` for an airport run estimated at 20 minutes. A multi-car highway closure turns the trip into 75 minutes. If you pay the driver only `$22.00`, drivers revolt; if you always absorb the difference or unexpectedly bill the rider `$68.00` for minor traffic, trust collapses.
- **Accept-and-Drive-Away Cancellation Gaming**: To preserve a `90%+` Acceptance Rate required for a weekend `$150 Quest Bonus`, a driver accepts an undesirable trip and intentionally drives in the opposite direction until the frustrated rider cancels — collecting a `$5` cancellation fee on top of protecting their streak unless your arbitration engine verifies net ETA progress.

---

## How It Works (The Business Flow)

### 1. H3 Hexagonal Spatial Indexing

Why did Uber invent **H3 (Hierarchical Hexagonal Spatial Index)** instead of using standard latitude/longitude bounding boxes, PostGIS `ST_DWithin` queries, or rectangular Geohashes?

1. **Uniform Adjacency Distance**: A square grid cell has two types of neighbors — 4 edge-sharing neighbors (distance $1.0d$) and 4 corner-sharing diagonal neighbors (distance $\sqrt{2}d \approx 1.414d$). A **hexagon** has **6 neighbors**, and the center-to-center distance to every single neighbor is strictly identical. Moving or smoothing surge pricing radially across `k-rings` around a point has zero directional distortion.
2. **$O(1)$ Integer Bitwise Indexing**: Every H3 cell on Earth at a given resolution (Res `0` through `15`) is encoded as a single **64-bit integer** (`uint64`, e.g., `0x8828308281fffff`). Converting a driver's `(lat, lng)` ping into an H3 cell or traversing from child cell (Res 9, ~105m edge) to parent cell (Res 7, ~1.22km edge) is a pure CPU bitwise operation requiring zero database I/O.

| H3 Resolution | Average Edge Length | Average Hexagon Area | Primary Mobility & O2O Use Case |
| :--- | :--- | :--- | :--- |
| **Res 7** | `~1.22 km` | `~5.16 km²` | Macro-zone supply/demand forecasting, driver repositioning heatmaps |
| **Res 8** | `~461 m` | `~0.74 km²` | **Surge pricing calculation cell** & `k-ring = 1..2` Gaussian spatial smoothing |
| **Res 9** | `~174 m` | `~0.105 km²` | **Real-time driver candidate lookup** (`k-ring = 2..4` around rider pickup pin) |
| **Res 11** | `~25 m` | `~0.002 km²` | Curbside pickup pin snapping (airport terminals, mall entrances, geofence arrival) |

---

### 2. Why Greedy Nearest-Driver Loses to Micro-Batch Bipartite Matching

Suppose **Rider A** requests a ride at $T = 0\text{s}$ and **Rider B** requests a ride at $T = 2\text{s}$:
- **Driver 1** is `2 mins` from Rider A and `3 mins` from Rider B.
- **Driver 2** is `4 mins` from Rider A and `12 mins` from Rider B.

If your dispatch engine runs **Greedy First-Come, First-Served** at $T = 0\text{s}$:
- Rider A immediately grabs the closest car (**Driver 1**, `2 mins`), leaving Rider B stuck with **Driver 2** (`12 mins`). **Total Pickup Wait = $2 + 12 = 14\text{ mins}$**.
- If instead the engine buffers requests in a **3-second Micro-Batch Window** and solves the global assignment across `{Rider A, Rider B} × {Driver 1, Driver 2}`, it assigns **Driver 2 -> Rider A (`4 mins`)** and **Driver 1 -> Rider B (`3 mins`)**. **Total Pickup Wait drops from `14 mins` to `7 mins`** (a 50% fleet efficiency gain!).

#### Matching "Ending-Soon" Active Trips (On-Trip Dispatch)

The closest driver to Rider A is often **not** an idle driver parked three blocks away — it is an active driver currently `90 seconds` away from dropping off their current passenger directly in front of Rider A's building! Including **On-Trip Drivers with $\text{Remaining Dropoff ETA} \le 3\text{ mins}$** in the candidate pool dramatically increases effective supply density during rush hour:

$$\text{Effective Pickup ETA}(d_{\text{active}}, r) = \text{Remaining Dropoff Time}(d_{\text{active}}) + \text{Dropoff Buffer}(30\text{s}) + \text{Road Drive Time}(\text{Dropoff}_{d}, \text{Pickup}_{r})$$

```html preview title="Matching 'Ending-Soon' Active Trips (On-Trip Dispatch)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Matching &#x27;Ending-Soon&#x27; Active Trips (On-Trip Dispatch)</title>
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
      --motion-total: 3360ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Matching &#x27;Ending-Soon&#x27; Active Trips (On-Trip Dispatch)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1248" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="44-ride-sharing-mobility-0-0-title 44-ride-sharing-mobility-0-0-desc">
        <title id="44-ride-sharing-mobility-0-0-title">Matching &#x27;Ending-Soon&#x27; Active Trips (On-Trip Dispatch)</title>
        <desc id="44-ride-sharing-mobility-0-0-desc">Architecture diagram for Matching &quot;Ending-Soon&quot; Active Trips (On-Trip Dispatch) illustrating relationships across Open Rider Requests R1, R2, ... Rm, Idle Drivers in H3 k-ring D1, D2, ... Dn, Active Drivers (Dropoff ETA </desc>
        <defs>
          <pattern id="44-ride-sharing-mobility-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="44-ride-sharing-mobility-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="44-ride-sharing-mobility-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="44-ride-sharing-mobility-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="44-ride-sharing-mobility-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#44-ride-sharing-mobility-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="100" y="48" width="760" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="112" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="178" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">1. 3-SECOND MICRO-BAT…</text>
        <rect class="dd-zone" x="348" y="268" width="264" height="520" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="272" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="281" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">2. SPATIAL &amp; ROAD-NET…</text>
        <rect class="dd-zone" x="360" y="848" width="244" height="332" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="372" y="852" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="438" y="861" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">3. GLOBAL BIPARTITE O…</text>
        <path class="dd-line-accent" d="M 204,152 V 188 Q 204,196 212,196 H 421 Q 429,196 429,204 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#44-ride-sharing-mobility-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 452,152 V 204 Q 452,212 460,212 H 472 Q 480,212 480,220 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 728,160 V 220 Q 728,228 720,228 H 539 Q 531,228 531,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,380 V 412 Q 484,416 480,416 H 480 Q 476,416 476,420 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,584 V 612 Q 488,620 480,620 H 480 Q 472,620 472,628 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 492,772 V 803 Q 492,808 487,808 H 487 Q 482,808 482,813 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 482,960 V 1064" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 204,152 V 188 Q 204,196 212,196 H 421 Q 429,196 429,204 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Open Rider Requests, Idle Drivers in H3 k-ring, Active Drivers (Dropoff">
          <rect class="dd-mask" x="116" y="84" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="116" y="84" width="176" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="124" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="142" y="99" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="204" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Open Rider Requests</text>
          <text class="dd-txt-muted" x="204" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">R1, R2, ... Rm</text>
          <rect class="dd-mask" x="344" y="84" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="84" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="452" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Idle Drivers in H3 k-ring</text>
          <text class="dd-txt-muted" x="452" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">D1, D2, ... Dn</text>
          <rect class="dd-mask" x="612" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="620" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="634" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="728" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Active Drivers (Dropoff ETA</text>
          <text class="dd-txt-ink" x="728" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">&lt;= 180s)</text>
          <text class="dd-txt-muted" x="728" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">D_act1, D_act2</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: H3 Res-9 k-ring Candidate Filter">
          <rect class="dd-mask" x="372" y="296" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="296" width="216" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">H3 Res-9 k-ring Candidate</text>
          <text class="dd-txt-ink" x="480" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Filter</text>
          <text class="dd-txt-muted" x="480" y="367" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Prune Euclidean outliers)</text>
          <text class="dd-wm-accent" x="580" y="374" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Road-Network Routing Engine (OSRM / Valhalla)">
          <rect class="dd-mask" x="364" y="484" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="484" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="523" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Road-Network Routing Engine</text>
          <text class="dd-txt-ink" x="480" y="538" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(OSRM / Valhalla)</text>
          <text class="dd-txt-muted" x="480" y="556" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Account for one-way streets, U-turns,</text>
          <text class="dd-txt-muted" x="480" y="569" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">live traffic</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Build Cost Matrix C[i, j]:">
          <rect class="dd-mask" x="368" y="688" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="688" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="694" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="727" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Build Cost Matrix C[i, j]:</text>
          <text class="dd-txt-muted" x="480" y="745" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pickup_ETA + Wait_Penalty -</text>
          <text class="dd-txt-muted" x="480" y="758" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Driver_Streak_Fit</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Hungarian / Min-Cost Max-Flow Solver">
          <rect class="dd-mask" x="376" y="876" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="876" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="882" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="891" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="914" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hungarian / Min-Cost</text>
          <text class="dd-txt-ink" x="482" y="929" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Max-Flow Solver</text>
          <text class="dd-txt-muted" x="482" y="947" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Minimize SUM(C[i, j] * X[i, j])</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Atomic Redis Reservation Lock">
          <rect class="dd-mask" x="376" y="1064" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="1064" width="212" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="1070" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="402" y="1079" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="482" y="1103" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Atomic Redis Reservation</text>
          <text class="dd-txt-ink" x="482" y="1118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lock</text>
          <text class="dd-txt-muted" x="482" y="1136" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Send 15s Offer Card to Matched</text>
          <text class="dd-txt-muted" x="482" y="1149" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Drivers</text>
        </g>
        <line class="dd-rule" x1="40" y1="1196" x2="920" y2="1196" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1212" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1224" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1224" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1224" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1224" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

> **Why Haversine (Straight-Line) Distance Fails in Dispatch**: A driver on the northbound side of a divided highway or across a river may be `80 meters` away in Euclidean distance (`0.1 mins` Haversine), but `4.5 km` (`9 mins`) away in actual driving time because they must drive to the next exit and make a U-turn. Always use H3 `k-ring` only as a coarse Stage-1 filter (top 30 candidates), then compute Stage-2 bipartite edge weights using a road-graph routing engine (OSRM/Valhalla with turn penalties and live segment speeds).

---

### 3. Upfront Fare Guarantee vs. Route-Deviation Re-Metering

Early ride-hailing apps showed a rough range (`"$18–$26"`) and billed purely by a running taximeter at dropoff. Customers hated the uncertainty. Modern platforms use **Upfront Pricing**:

1. **Quote Lock with Signed Token TTL**: When the rider enters `Origin -> Destination`, the pricing engine computes predicted route distance $\hat{D}$, predicted duration $\hat{T}$, base fare, per-km/per-min rates, tolls, and the local H3 surge multiplier $S$, returning a cryptographically signed `quote_id` (`$24.80`, valid for `90 seconds`).
2. **Decoupled Rider Price vs. Driver Payout Ledger**: The platform acts as a market maker. The rider pays the locked upfront quote (`$24.80`), while the driver's earnings are computed from actual or upfront-transparent trip effort plus surge/boost incentives.
3. **When Does the Upfront Guarantee Break? (Corridor & Threshold Re-Metering)**: If a rider locks a `$15.00` quote for a 4 km trip, gets in the car, and tells the driver *"Actually, drop me off at my friend's house 18 km away"* (or makes the driver wait 25 minutes at a drive-thru), honoring the `$15.00` upfront quote would bankrupt the platform.

```html preview title="Upfront Fare Guarantee vs. Route-Deviation Re-Metering"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Upfront Fare Guarantee vs. Route-Deviation Re-Metering</title>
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
    svg { display: block; width: 100%; min-width: 980px; }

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
    <p class="eyebrow">Sequence · Product Growth</p>
    <h1>Upfront Fare Guarantee vs. Route-Deviation Re-Metering</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 980 800" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="44-ride-sharing-mobility-1-1-title 44-ride-sharing-mobility-1-1-desc">
        <title id="44-ride-sharing-mobility-1-1-title">Upfront Fare Guarantee vs. Route-Deviation Re-Metering</title>
        <desc id="44-ride-sharing-mobility-1-1-desc">Sequence diagram for 3. Upfront Fare Guarantee vs. Route-Deviation Re-Metering illustrating relationships across Rider App, Pricing &amp; Quote Engine, Trip State Machine, Driver App (GPS Stream) and 1 related components.</desc>
        <defs>
          <pattern id="44-ride-sharing-mobility-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="44-ride-sharing-mobility-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="44-ride-sharing-mobility-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="44-ride-sharing-mobility-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="44-ride-sharing-mobility-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#44-ride-sharing-mobility-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="108" x2="110" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="290" y1="108" x2="290" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="480" y1="108" x2="480" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="670" y1="108" x2="670" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="852" y1="108" x2="852" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="70" y="132" width="822" height="560" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="70" y="132" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="92" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Rider App to Pricing &amp; Quote Engine">
          <line class="dd-line-link" x1="110" y1="184" x2="290" y2="184" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-link)"/>
          <rect class="dd-mask" x="138" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="174" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQ QUOTE (ORIGIN A…</text>
          <line class="dd-line-muted" x1="290" y1="232" x2="110" y2="232" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="138" y="213" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="200" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SIGNED QUOTE Q_77 (…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Rider App to Trip State Machine">
          <line class="dd-line-link" x1="110" y1="280" x2="480" y2="280" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-link)"/>
          <rect class="dd-mask" x="138" y="261" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="270" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BOOK RIDE WITH QUOT…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Trip State Machine to Driver App">
          <line class="dd-line-muted" x1="480" y1="328" x2="670" y2="328" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="513" y="309" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="575" y="318" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DISPATCH &amp; ASSIGN D…</text>
          <line class="dd-line-muted" x1="670" y1="376" x2="480" y2="376" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="513" y="357" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="575" y="366" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GEOFENCE ARRIVAL AT…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Driver App to Trip State Machine">
          <line class="dd-line-muted" x1="670" y1="424" x2="480" y2="424" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="513" y="405" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="575" y="414" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">START TRIP -&gt; STREA…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Driver App to Trip State Machine">
          <line class="dd-line-muted" x1="670" y1="472" x2="480" y2="472" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="513" y="453" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="575" y="462" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMPLETE DROPOFF AT…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Trip State Machine to Pricing &amp; Quote Engine">
          <line class="dd-line-muted" x1="480" y1="520" x2="290" y2="520" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="327" y="501" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="385" y="510" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVALUATE DEVIATION…</text>
          <line class="dd-line-muted" x1="290" y1="568" x2="852" y2="568" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="323" y="549" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="385" y="558" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HONOR UPFRONT RIDER…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Pricing &amp; Quote Engine to Split Settlement Ledger">
          <line class="dd-line-muted" x1="290" y1="616" x2="852" y2="616" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="323" y="597" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="385" y="606" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SWITCH TO METERED R…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Split Settlement Ledger to Rider App">
          <line class="dd-line-accent" x1="852" y1="664" x2="110" y2="664" stroke="#bf4520" stroke-width="1.4" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="138" y="645" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="200" y="654" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ITEMIZED RECEIPT EX…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rider App</text>
        <rect class="dd-mask" x="220" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="220" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="228" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="242" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="290" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pricing &amp; Quote</text>
        <text class="dd-txt-ink" x="290" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Engine</text>
        <rect class="dd-mask" x="400" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="400" y="32" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="408" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="424" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="480" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Trip State Machine</text>
        <rect class="dd-mask" x="600" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="608" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="626" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="670" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver App</text>
        <text class="dd-txt-muted" x="670" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">GPS Stream</text>
        <rect class="dd-mask" x="780" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="780" y="32" width="144" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="788" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="806" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="852" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Split Settlement</text>
        <text class="dd-txt-ink" x="852" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger</text>
        <line class="dd-rule" x1="40" y1="748" x2="940" y2="748" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="764" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="780" x2="68" y2="780" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="783" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="780" x2="212" y2="780" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="783" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="780" x2="352" y2="780" stroke="#bf4520" stroke-width="1.4" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="783" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

---

### 4. Spatiotemporal Surge Pricing & Hex-Boundary Gaussian Smoothing

When thunderstorm rain hits downtown at 5:30 PM, rider demand spikes 400% while driver supply drops. **Dynamic Surge Pricing** restores marketplace liquidity (completion rate) through two simultaneous mechanisms: *(a)* rationing demand among price-insensitive riders, and *(b)* pulling drivers from surrounding quiet neighborhoods into the high-demand zone.

#### The "Hexagon Hopping" Cliff Problem & Spatial Kernel Smoothing

If you compute a raw surge multiplier $S_{\text{raw}}(h) = f(\text{Demand}_h / \text{Supply}_h)$ independently inside each H3 Res-8 cell:
- Hex cell `h_center` (outside a concert stadium) has 120 requests and 4 drivers → $S_{\text{raw}} = 2.8\times$.
- Adjacent hex cell `h_neighbor` (`200 meters` down the avenue) has 2 requests and 3 drivers → $S_{\text{raw}} = 1.0\times$.
- **Result**: A sharp `2.8x -> 1.0x` price cliff cuts right down the middle of a city block. Riders walk across the street ("Hexagon Hopping"), and drivers refuse to accept rides originating on the `1.0x` side of the street.

**Production Two-Dimensional Smoothing (Spatial K-Ring + Temporal EMA):**

1. **Spatial Gaussian K-Ring Smoothing**: Compute the smoothed multiplier $S_{\text{spatial}}(h)$ as a distance-weighted average across cell $h$ and its `k-ring` neighbors ($k = 1, 2$), where ring $0$ has weight $w_0 = 1.0$, ring $1$ (6 neighbors) has weight $w_1 = 0.5$, and ring $2$ (12 neighbors) has weight $w_2 = 0.2$:

$$S_{\text{spatial}}(h) = \frac{\sum_{r=0}^{K} w_r \sum_{u \in \text{Ring}_r(h)} \text{SuppressedDemand}(u)}{\sum_{r=0}^{K} w_r \sum_{u \in \text{Ring}_r(h)} \text{EffectiveSupply}(u)}$$

2. **Temporal Rate-of-Change Damping (Hysteresis)**: Even if a concert lets out in 10 seconds, jumping surge from `1.0x` to `3.0x` in a single 30-second tick causes user shock and quote-expiration errors. Apply an **Exponential Moving Average (EMA)** with asymmetric step caps (e.g., max `+0.3x` increase per 60-second tick, max `-0.2x` decay per 60-second tick) so surge rises and cools smoothly.
3. **Include "Pre-Request App Opens" (Eyeballs) with Deduplication**: Counting only *confirmed bookings* misses latent demand when high prices suppress checkout. Counting *quote requests* acts as a leading indicator — but you must **deduplicate by `user_id` within a 5-minute sliding window** so one rider refreshing the app 15 times to wait out a surge doesn't get counted as 15 separate riders and drive the surge even higher!

---

## Key Terms You'll Hear

| Term | What It Means |
| :--- | :--- |
| **H3 Spatial Index** | Uber's hierarchical hexagonal discrete global grid system encoding Earth into 64-bit integer cell IDs across 16 resolutions |
| **K-Ring (`gridDisk`)** | All hexagonal cells within $k$ steps of a center hex ($k=1$ returns 7 cells; $k=2$ returns 19 cells) |
| **Deadhead Miles / ETA** | Unpaid distance and time a driver spends driving empty from their current location to the rider's pickup pin |
| **Micro-Batch Dispatch** | Buffering ride requests for 2–5 seconds and solving a global minimum-cost bipartite matching problem (Hungarian / Min-Cost Max-Flow) |
| **On-Trip / Ending-Soon Matching** | Dispatching a new ride to an active driver who is within 1–3 minutes of completing their current dropoff near the next pickup pin |
| **Map Matching** | Using a Hidden Markov Model (Viterbi algorithm) to snap noisy raw GPS coordinates onto physical road-network directed graph edges |
| **Upfront Fare Token** | A signed, short-TTL (60–90s) price quote locking the rider's price based on predicted distance, time, and surge unless the route deviates |
| **Hexagon Hopping** | Riders walking a few meters across an unsmoothed spatial cell boundary to escape a high surge multiplier |
| **Driver Quest / Streak Bonus** | Supply-shaping incentives (e.g., *"Complete 3 consecutive trips without declining to earn $18 extra"*) |
| **Bayesian / Wilson Lower-Bound** | Ranking O2O merchants by confidence-adjusted score so a 1-review `5.0` shop never outranks a 900-review `4.85` shop |

---

## Common Patterns

### Pattern 1: Hidden Markov Model (HMM) Map Matching for Noisy Urban Canyons

In dense downtown streets with glass skyscrapers ("urban canyons"), raw mobile GPS coordinates bounce by `30–80 meters` every few seconds — placing a car inside buildings, on parallel streets, or appearing to jump backward on a highway overpass.
- Never compute metered distance or ETA directly from raw `(lat, lng)` polylines (which inflates distance by 15–40% due to zig-zag noise).
- Pass the sliding window of GPS pings `(lat, lng, heading, speed, accuracy_m, timestamp)` through an **HMM Map-Matching Pipeline** (Viterbi algorithm over OpenStreetMap road segments) that resolves the most probable continuous legal driving path along directed road edges.

### Pattern 2: Local O2O Merchant Ranking via Bayesian Shrinkage & Wilson Lower Bound

In local O2O directories (restaurants, auto repair, home cleaning), how do you sort merchants by rating?
- **Why `ORDER BY avg_rating DESC` fails**: Merchant A opened yesterday and asked their cousin for 1 review (`5.00 stars`). Merchant B has served 2,400 customers with `4.88 stars`. Raw average ranks Merchant A #1.
- **Why `ORDER BY review_count DESC` fails**: Legacy mediocre chains with 10,000 `3.9-star` reviews permanently block high-quality new shops from ever being discovered.

**Production Ranking Formula — Time-Decayed Bayesian Average + Wilson Score:**

$$S_{\text{Bayesian}} = \frac{v}{v + m} \cdot R_{\text{decayed}} + \frac{m}{v + m} \cdot C$$

- $v$: Effective review count for the merchant (where a review of age $\Delta t$ days has weight $w_i = e^{-\lambda \Delta t}$ so recent service quality dominates).
- $R_{\text{decayed}}$: Time-decay weighted average star rating of the merchant.
- $C$: Prior mean star rating across all merchants in that city/category (e.g., `4.35 stars`).
- $m$: Minimum confidence smoothing prior (e.g., $m = 25$ reviews). A merchant with only 1 review is pulled 96% toward the city average $C$, while a merchant with 500 reviews reflects 95% of its own score $R_{\text{decayed}}$.

---

## Gotchas & Edge Cases

- **One-Way Airport / Bridge Boundary Asymmetry**: A driver who just dropped off a passenger at a highway toll plaza or on the departures level of an airport may be `15 meters` vertically or horizontally from a rider on the arrivals level, but requires a `14-minute` loop road to get back. H3 cells are 2D projections; airport and multi-level highway zones require **3D Geofence Layer Tags (`level: departures` vs `level: arrivals`)** and road-graph turn costs.
- **Ghost Cars & Stale Driver Supply Cache**: If a driver's phone loses cellular signal inside a tunnel or the driver force-kills the app without tapping "Go Offline," a naive spatial index leaves their car pinned at the tunnel entrance and keeps dispatching rides to a ghost. Enforce a **15-second Redis TTL heartbeat** on active driver locations; if no GPS ping arrives within 15s, transition the driver to `UNREACHABLE_HOLD` and exclude them from dispatch until the next live heartbeat.
- **Split-Payment & Pre-Auth Increment Adjustments**: When a rider adds a second stop mid-trip or accrues 15 minutes of pickup wait fees, the final fare (`$41.00`) exceeds the initial card authorization hold (`$24.80`). Payment flows must execute an **Incremental Authorization (`stripe.paymentIntents.incrementAuthorization`)** mid-trip when the route changes, or fall back to a secondary capture + account-arrears lock (`unpaid_balance_hold`) if the rider's prepaid card only had `$25.00`.

---

## Industry War Stories & Non-Obvious Best Practices

### 1. Two-Sided Cancellation Arbitration: Detecting "Accept-and-Drive-Away" & GPS Spoofing

When a ride is cancelled 4 minutes after dispatch, the platform must make an automated financial decision in milliseconds: **Charge the rider a `$5.00` cancellation fee (paid to the driver for wasted pickup gas), or waive the fee and penalize the driver?**

If your rule is simply *"If rider cancels $>2$ minutes after driver acceptance, charge rider `$5`"*, bad-faith drivers immediately exploit it:
1. A driver is on ride `2 of 3` of a lucrative `$25 Consecutive Trip Streak` (declining or cancelling breaks the streak).
2. The driver receives a ping for an undesirable direction, **accepts it** to keep their streak alive, and then **sits parked in a coffee shop lot (or drives in the opposite direction)** waiting for the rider to give up and cancel.
3. Even worse, organized fraud rings use rooted Android emulators with **Mock GPS Spoofing** to teleport the car icon into the rider's pickup geofence without moving a physical vehicle, wait out the 3-minute no-show timer, and harvest `$5` cancellation fees all day.

**Production Telemetry-Backed Cancellation Arbitration Matrix:**

| Cancellation Scenario | Telemetry & Trajectory Signals Verified | Automated Arbitration Outcome |
| :--- | :--- | :--- |
| **1. Rider cancels $>2\text{m}$ after match; Driver made normal progress** | `ETA_current <= ETA_at_match - elapsed + 90s_traffic_grace` AND driver moved toward pickup road path | **Charge Rider `$5` Fee**; pay Driver pickup compensation |
| **2. Rider cancels $>2\text{m}$ after match; Driver drove away or stayed stationary** | `ETA_current > ETA_at_match + 120s` OR road-graph distance to pickup **increased** for $>90\text{s}$ without traffic jam | **$0 Fee to Rider**; mark cancellation as **Driver-Fault Induced Cancel** (breaks driver streak!) |
| **3. Driver claims "Rider No-Show" at pickup** | Require **Physical Geofence Entry (`dist < 50m`)** + **Mandatory 3–5 min Countdown Timer** + **1 Attempted Masked Call/Chat** | Pay Driver No-Show Fee **only** if all 3 hardware/comms proofs pass |
| **4. GPS Spoofing / Teleportation Detected** | Implied speed between consecutive pings $>160\text{ km/h}$, zero accelerometer/gyroscope variance, or mismatch between GPS and cell-tower/Wi-Fi BSSID | **Block Fee Payout**; flag device for hardware attestation (`Play Integrity / DeviceCheck`) & suspend fraud account |

---

### 2. Driver Quest / Streak Collusion ("Burner-Phone Short-Trip Farming")

To ensure driver supply on New Year's Eve or rainy Friday nights, platforms offer nonlinear step-function bonuses: *"Complete 15 trips between 5 PM and 11 PM to earn a `$120` Quest Bonus."*

When a driver is at `13 of 15` completed trips at `10:35 PM`, the marginal value of completing 2 tiny rides in 25 minutes is `$120`. Fraudulent drivers pull into an empty parking lot, open a burner phone (or collude with a friend sitting in the back seat), book two `400-meter` rides around the parking lot for `$6` each, pay the platform `$3` in take-rate commission, and pocket the `$120` bonus!

**Multi-Layered Anti-Collusion Defenses:**
1. **Rider-Driver Pair Graph Frequency Cap**: At most `1` trip between the same `(rider_id, driver_id)` pair (or shared payment instrument / device fingerprint) counts toward Quest/Streak incentives within any 7-day window.
2. **Co-Location & Shared Sensor Telemetry Check**: Compare the rider phone's and driver phone's GPS trajectories, barometric pressure sensors, and Wi-Fi/Bluetooth BSSID scans *before* the ride was requested. If the rider and driver devices were already traveling together in the same vehicle 10 minutes prior to booking, flag the trip as `COLLUSION_INELIGIBLE`.
3. **Minimum Physical Displacement Gate**: Trips shorter than `600 meters` Euclidean displacement, circular loop trips (`distance(origin, dropoff) < 150m` without an intermediate stop dwell), or trips where payment fails capture are excluded from incentive quest counters.

---

## Quick Reference

| System Component | Production Design Standard |
| :--- | :--- |
| **Spatial Indexing** | **Uber H3** hexagonal grid (`Res 8` for surge pricing, `Res 9` for driver candidate lookup, `Res 11` for curbside pickup snapping); 15s Redis heartbeat TTL per driver |
| **Dispatch Algorithm** | **2–5s Micro-Batch Window** + Stage-1 H3 `k-ring` filter + Stage-2 Road-Network ETA matrix (OSRM/Valhalla) + **Hungarian / Min-Cost Bipartite Solver** including **Ending-Soon (`ETA <= 180s`) active drivers** |
| **GPS Trajectory Processing** | **Hidden Markov Model (Viterbi) Map Matching** to snap noisy urban-canyon pings onto directed road segments before metering distance |
| **Upfront Pricing vs. Re-Metering** | Cryptographically signed quote token (`TTL = 90s`); honor upfront fare unless destination hex changes, stops are added, or actual distance/duration deviates by `> 25%` |
| **Surge Pricing Stability** | **Spatial Gaussian K-Ring Smoothing** ($k=1,2$) to eliminate street-boundary "Hexagon Hopping" + **Temporal EMA Step Caps** + 5-min per-user eyeball deduplication |
| **Cancellation Arbitration** | Verify **net road-graph ETA progress toward pickup** before charging rider a cancel fee; treat stationary/driving-away drivers as Driver-Fault Induced Cancels |
| **O2O Merchant Ranking** | **Time-Decayed Bayesian Shrinkage** ($\frac{v}{v+m}R + \frac{m}{v+m}C$) or **Wilson Lower Bound** so 1-review `5.0` shops never outrank proven high-volume merchants |
