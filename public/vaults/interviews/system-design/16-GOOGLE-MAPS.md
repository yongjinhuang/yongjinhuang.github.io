# Design Google Maps / Navigation System

Google Maps is one of the most complex consumer software systems ever built. It combines
cartography, graph theory, real-time data processing, machine learning, and massive-scale
distributed systems. This guide covers the core subsystems: map tile rendering, routing
algorithms, real-time traffic, navigation, and search/geocoding.

---

## 1. Requirements Clarification

### 1.1 Functional Requirements

| Requirement               | Description                                                        |
| ------------------------- | ------------------------------------------------------------------ |
| **Map tile display**      | Render map tiles at 21 zoom levels (world overview to street view) |
| **Place search**          | Search for places by name, address, or category                    |
| **Route calculation**     | Calculate routes for driving, walking, cycling, and transit        |
| **Real-time navigation**  | Turn-by-turn directions with voice guidance                        |
| **ETA estimation**        | Accurate arrival time incorporating live traffic                   |
| **Traffic visualization** | Color-coded traffic overlay on map (green/yellow/red)              |
| **Offline maps**          | Download regions for offline use                                   |
| **Multi-stop routing**    | Routes with multiple waypoints                                     |
| **Route options**         | Avoid tolls, highways, ferries; shortest vs fastest                |

### 1.2 Non-Functional Requirements

| Requirement            | Target                                                  |
| ---------------------- | ------------------------------------------------------- |
| **Route latency**      | < 500ms for single-origin-destination route calculation |
| **Tile load latency**  | < 100ms per tile (from CDN cache hit)                   |
| **Traffic freshness**  | Real-time traffic updates within 30-60 seconds          |
| **Availability**       | 99.99% uptime globally                                  |
| **Global coverage**    | Road networks for 220+ countries                        |
| **Offline capability** | Full routing on downloaded regions without network      |
| **Accuracy**           | ETA within 10% of actual travel time (p90)              |

### 1.3 Scale Estimation

```
Users:
  Monthly active users (MAU):     1,000,000,000 (1B)
  Daily active users (DAU):       500,000,000 (500M)
  Concurrent users (peak):        50,000,000 (50M)

Route Requests:
  Routes per user per day:        2
  Total route requests/day:       1,000,000,000 (1B)
  Route QPS (average):            1B / 86,400 ~ 11,574 QPS
  Route QPS (peak, 5x):           ~58,000 QPS
  Target: ~1M route requests/minute = ~16,700 QPS average

Map Tile Requests:
  Tiles per map view:             ~12-16 tiles (4x4 grid)
  Map views per user per day:     10
  Total tile requests/day:        500M * 10 * 16 = 80,000,000,000 (80B)
  Tile QPS (average):             80B / 86,400 ~ 926,000 QPS
  Tile QPS (peak, 3x):            ~2,800,000 QPS (mostly served by CDN)

Traffic Data:
  GPS probes from phones:         ~500M active devices reporting
  GPS updates per device:         1 per 3 seconds (during navigation)
  Peak GPS ingest rate:           ~50M updates/second
  Traffic data per day:           ~4 trillion GPS data points
```

### 1.4 Storage Estimates

```
Map Tile Storage:
  Zoom levels:                    0-20 (21 levels)
  Tiles at zoom level z:          4^z tiles
  Total tiles (all zoom levels):  ~4^20 = ~1.1 trillion tiles
  Average raster tile size:       ~15 KB (PNG)
  Total raster tile storage:      ~1.1T * 15KB = ~16.5 PB
  Vector tiles (10x smaller):     ~1.65 PB
  Multiple map styles (3x):       ~5 PB (vector) to ~50 PB (raster)

Road Network Graph:
  Intersections (nodes):          ~500,000,000 (500M globally)
  Road segments (edges):          ~1,000,000,000 (1B globally)
  Per node (id, lat, lng, meta):  ~64 bytes
  Per edge (id, src, dst, attrs): ~128 bytes
  Total graph size:               500M*64 + 1B*128 = ~160 GB
  With adjacency lists:           ~250 GB (fits on one large machine)
  Contraction hierarchy overlay:  ~2x = ~500 GB

Traffic Data:
  Road segments with traffic:     ~200M segments
  Speed record per segment:       ~32 bytes (segment_id, speed, timestamp, confidence)
  Traffic snapshot:               200M * 32 = ~6.4 GB per snapshot
  Snapshots per day (1/min):      1,440 * 6.4 GB = ~9.2 TB/day
  Historical (1 year):            ~3.4 PB

Place/POI Data:
  Total places:                   ~250,000,000 (250M)
  Average record:                 ~2 KB
  Total:                          ~500 GB
```

### 1.5 Key Observations

1. **Tile serving is the highest QPS** -- must use CDN aggressively (99%+ cache hit rate).
2. **Road graph fits in memory** (~250 GB) on a high-memory machine, or can be partitioned.
3. **Traffic data is enormous** but only the latest snapshot matters for routing (~6.4 GB).
4. **Routing is CPU-intensive**, not I/O-intensive -- scale with compute, not storage.
5. **Offline maps** require downloadable graph + tiles per region.

---

## 2. Map Tile Rendering

### 2.1 The Tile Pyramid System

Maps use a hierarchical tiling scheme. At each zoom level, the world is divided into
progressively smaller square tiles. The most common scheme is the **Slippy Map** standard
(used by Google Maps, OpenStreetMap, Mapbox).

```
Tile Pyramid (Mercator Projection):

Zoom 0: 1 tile (entire world)
┌─────────────────┐
│                  │
│   Whole World    │
│    (256x256)     │
│                  │
└─────────────────┘

Zoom 1: 4 tiles (2x2 grid)
┌────────┬────────┐
│  NW    │  NE    │
│ (0,0)  │ (1,0)  │
├────────┼────────┤
│  SW    │  SE    │
│ (0,1)  │ (1,1)  │
└────────┴────────┘

Zoom 2: 16 tiles (4x4 grid)
┌────┬────┬────┬────┐
│0,0 │1,0 │2,0 │3,0 │
├────┼────┼────┼────┤
│0,1 │1,1 │2,1 │3,1 │
├────┼────┼────┼────┤
│0,2 │1,2 │2,2 │3,2 │
├────┼────┼────┼────┤
│0,3 │1,3 │2,3 │3,3 │
└────┴────┴────┴────┘

...

Zoom 20: 4^20 = ~1.1 trillion tiles

Tile counts by zoom level:
  Zoom  0:  1 tile              (whole world)
  Zoom  1:  4 tiles
  Zoom  5:  1,024 tiles         (continent level)
  Zoom 10:  1,048,576 tiles     (city level)
  Zoom 15:  1,073,741,824       (neighborhood level)
  Zoom 20:  ~1.1 trillion       (individual buildings)
```

### 2.2 Tile Coordinate System

Each tile is identified by three coordinates: **(x, y, zoom)**.

```
Converting lat/lng to tile coordinates:

  n = 2^zoom
  tile_x = floor((lng + 180) / 360 * n)
  tile_y = floor((1 - ln(tan(lat_rad) + sec(lat_rad)) / pi) / 2 * n)

URL pattern:
  https://tiles.maps.example.com/{zoom}/{x}/{y}.png
  https://tiles.maps.example.com/15/16826/10770.png

Example: San Francisco at zoom 15
  lat = 37.7749, lng = -122.4194
  n = 2^15 = 32768
  tile_x = floor(((-122.4194) + 180) / 360 * 32768) = 5245
  tile_y = floor((1 - ln(tan(0.6593) + sec(0.6593)) / pi) / 2 * 32768) = 12661
```

### 2.3 Vector Tiles vs Raster Tiles

| Property               | Raster Tiles             | Vector Tiles              |
| ---------------------- | ------------------------ | ------------------------- |
| **Format**             | Pre-rendered PNG/JPEG    | Protobuf / GeoJSON        |
| **Size**               | ~15-30 KB per tile       | ~2-5 KB per tile          |
| **Rendering**          | Server-side              | Client-side (GPU)         |
| **Styling**            | Fixed at render time     | Dynamic (dark mode, etc.) |
| **Rotation**           | Pixelated when rotated   | Crisp at any angle        |
| **Label placement**    | Baked into image         | Dynamic per viewport      |
| **Zoom transitions**   | Discrete jumps           | Smooth continuous zoom    |
| **Offline storage**    | ~5 GB per metro area     | ~500 MB per metro area    |
| **CPU usage (client)** | Low (just display image) | Higher (parse + render)   |
| **Bandwidth**          | Higher                   | 5-10x lower               |
| **Best for**           | Legacy, simple maps      | Modern interactive maps   |

Modern Google Maps uses **vector tiles** for most views. Satellite imagery uses raster tiles.

### 2.4 Tile Caching Strategy

```html preview title="4 Tile Caching Strategy"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>4 Tile Caching Strategy</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>4 Tile Caching Strategy</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 756" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-0-0-title 16-google-maps-0-0-desc">
        <title id="16-google-maps-0-0-title">4 Tile Caching Strategy</title>
        <desc id="16-google-maps-0-0-desc">Architecture diagram for 2.4 Tile Caching Strategy illustrating relationships across Client Request: GET /tiles/15/5245/12661.pbf, CDN Edge (Cloudflare / Fastly), CDN Cache (per-PoP), Tile Cache (Regional) and 3 related </desc>
        <defs>
          <pattern id="16-google-maps-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 482,116 V 136 H 478 V 180" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 454,248 V 260 Q 454,268 446,268 H 376 Q 368,268 368,276 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 502,248 V 276 Q 502,284 510,284 H 582 Q 590,284 590,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 561,392 V 404 Q 561,412 553,412 H 380 Q 372,412 372,420 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 619,392 V 420 Q 619,428 611,428 H 590 Q 582,428 582,436 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 586,540 V 552 Q 586,560 578,560 H 496 Q 488,560 488,568 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,116 V 136 H 478 V 180"/>
        <rect class="dd-mask" x="363" y="275" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="411" y="284" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE HIT (99%)</text>
        <rect class="dd-mask" x="498" y="265" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS (1%)</text>
        <rect class="dd-mask" x="418" y="419" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="466" y="428" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE HIT (90%)</text>
        <rect class="dd-mask" x="590" y="444" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="640" y="453" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS (10%)</text>
        <rect class="dd-mask" x="487" y="567" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="537" y="576" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">IF NOT PRE-REND…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client Request">
          <rect class="dd-mask" x="384" y="48" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="384" y="48" width="196" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="392" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="408" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="482" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Request</text>
          <text class="dd-txt-muted" x="482" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">GET /tiles/15/5245/12661.pbf</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN Edge">
          <rect class="dd-mask" x="400" y="180" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="400" y="180" width="156" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="408" y="186" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="426" y="195" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="478" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN Edge</text>
          <text class="dd-txt-muted" x="478" y="235" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cloudflare / Fastly)</text>
          <text class="dd-wm-accent" x="548" y="242" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: CDN Cache (per-PoP), Tile Cache (Regional)">
          <rect class="dd-mask" x="280" y="328" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="280" y="328" width="176" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="288" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="306" y="343" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="368" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN Cache (per-PoP)</text>
          <rect class="dd-mask" x="496" y="328" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="328" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="343" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="590" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Cache (Regional)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Redis / Memcached, Tile Store (S3 / GCS)">
          <rect class="dd-mask" x="288" y="472" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="288" y="472" width="160" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="296" y="478" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="314" y="487" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="368" y="515" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis / Memcached</text>
          <rect class="dd-mask" x="488" y="472" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="488" y="472" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="496" y="478" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="514" y="487" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="582" y="509" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Store (S3 / GCS)</text>
          <text class="dd-txt-muted" x="582" y="527" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pre-rendered tiles</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Tile Render Service">
          <rect class="dd-mask" x="392" y="604" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="604" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="610" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="619" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="641" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Render Service</text>
          <text class="dd-txt-muted" x="480" y="659" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dynamic / custom tiles)</text>
        </g>
        <line class="dd-rule" x1="40" y1="704" x2="920" y2="704" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="720" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="732" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="732" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="270" y="732" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="380" y="732" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### 2.5 Map Data Sources

```html preview title="5 Map Data Sources"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>5 Map Data Sources</title>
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
      max-width: 1188px;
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
    svg { display: block; width: 100%; min-width: 1188px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>5 Map Data Sources</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1188 484" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-1-1-title 16-google-maps-1-1-desc">
        <title id="16-google-maps-1-1-title">5 Map Data Sources</title>
        <desc id="16-google-maps-1-1-desc">Architecture diagram for 2.5 Map Data Sources illustrating relationships across Satellite Imagery (aerial), Street-Level (Street View), Government / Public Data, User Contributions and 3 related components.</desc>
        <defs>
          <pattern id="16-google-maps-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 272,80 H 284 Q 292,80 292,88 V 324 Q 292,332 300,332 H 560 Q 568,332 568,324 V 188 Q 568,180 576,180 H 680" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 272,184 H 300 Q 308,184 308,192 V 340 Q 308,348 316,348 H 576 Q 584,348 584,340 V 209 Q 584,201 592,201 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 268,280 H 286 a 6,6 0 0,1 12,0 H 316 Q 324,280 324,288 V 356 Q 324,364 332,364 H 592 Q 600,364 600,356 V 229 Q 600,221 608,221 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 544,128 H 611 Q 616,128 616,133 V 134 Q 616,139 621,139 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 548,228 H 562 a 6,6 0 0,1 12,0 H 578 a 6,6 0 0,1 12,0 H 624 Q 632,228 632,220 V 167 Q 632,159 640,159 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 852,176 H 866 Q 872,176 872,182 V 182 Q 872,188 878,188 H 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 272,80 H 284 Q 292,80 292,88 V 324 Q 292,332 300,332 H 560 Q 568,332 568,324 V 188 Q 568,180 576,180 H 680"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Satellite Imagery (aerial), Street-Level (Street View), Government / Pu">
          <rect class="dd-mask" x="48" y="48" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="48" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="160" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Satellite Imagery (aerial)</text>
          <rect class="dd-mask" x="48" y="148" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="148" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="160" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Street-Level (Street View)</text>
          <rect class="dd-mask" x="56" y="248" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="56" y="248" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="64" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="78" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="162" y="291" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Government / Public Data</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: User Contributions, Commercial Partners">
          <rect class="dd-mask" x="376" y="96" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="96" width="168" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="384" y="102" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="400" y="111" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="460" y="139" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Contributions</text>
          <rect class="dd-mask" x="372" y="196" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="196" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="202" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Commercial Partners</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Map Data Pipeline">
          <rect class="dd-mask" x="680" y="112" width="172" height="136" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="680" y="112" width="172" height="136" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="688" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="704" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="766" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Map Data Pipeline</text>
          <text class="dd-txt-muted" x="766" y="195" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(processing, conflation,</text>
          <text class="dd-txt-muted" x="766" y="208" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">validation)</text>
          <text class="dd-wm-accent" x="844" y="242" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Tile Rendering Engine">
          <rect class="dd-mask" x="944" y="148" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="944" y="148" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="952" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="966" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1038" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Rendering Engine</text>
        </g>
        <line class="dd-rule" x1="40" y1="432" x2="1148" y2="432" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="448" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="460" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="460" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="460" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## 3. Road Network as Graph

### 3.1 Graph Representation

The road network is modeled as a **weighted directed graph** where:

- **Nodes** = intersections (or points where road attributes change)
- **Edges** = road segments connecting two nodes
- **Edge weights** = travel time (not distance!) based on speed limits, road type, and traffic

```
Road Network Graph Model:

  Physical Road Layout:              Graph Representation:

    ══A═══════B═══                    A ────(5min)────► B
    ║         ║                       │                 │
    ║  Park   ║                     (3min)            (2min)
    ║         ║                       │                 │
    ══C═══════D═══                    ▼                 ▼
    ║                                 C ────(4min)────► D
    ║                                 │
    ═══E══════                      (6min)
                                      │
                                      ▼
                                      E

  Note: Edge weights are TRAVEL TIME, not distance.
  A highway segment of 10km might have weight 5min,
  while a city street of 2km might also have weight 5min.
```

### 3.2 Road Network Data Model

```
Node (Intersection):
┌──────────────────────────────────────────────────────┐
│ node_id:    uint64    (8 bytes)                      │
│ latitude:   float64   (8 bytes)                      │
│ longitude:  float64   (8 bytes)                      │
│ elevation:  float32   (4 bytes)  -- for grade info   │
│ type:       uint8     (1 byte)   -- signal, stop, etc│
│ metadata:   bytes     (variable)                     │
│                                    Total: ~32-64 B   │
└──────────────────────────────────────────────────────┘

Edge (Road Segment):
┌──────────────────────────────────────────────────────┐
│ edge_id:       uint64   (8 bytes)                    │
│ source_node:   uint64   (8 bytes)                    │
│ target_node:   uint64   (8 bytes)                    │
│ distance_m:    uint32   (4 bytes)  -- meters         │
│ speed_limit:   uint16   (2 bytes)  -- km/h           │
│ road_class:    uint8    (1 byte)   -- highway, local │
│ lanes:         uint8    (1 byte)                     │
│ is_oneway:     bool     (1 byte)                     │
│ is_toll:       bool     (1 byte)                     │
│ road_name_id:  uint32   (4 bytes)  -- reference      │
│ geometry:      bytes    (variable) -- polyline shape  │
│ travel_time:   uint32   (4 bytes)  -- base seconds   │
│                                    Total: ~64-128 B  │
└──────────────────────────────────────────────────────┘

Road Classes (hierarchical):
  0: Motorway / Interstate
  1: Trunk road / State highway
  2: Primary road
  3: Secondary road
  4: Tertiary road
  5: Residential street
  6: Service / access road
  7: Pedestrian / bicycle path
```

### 3.3 Adjacency List Representation

```
Compact Adjacency List (CSR - Compressed Sparse Row):

  For a graph with N nodes, M edges:

  first_out[N+1]:  Array of offsets (4 bytes each)
  head[M]:         Array of target node IDs (4 bytes each)
  weight[M]:       Array of travel times (4 bytes each)

  To find neighbors of node v:
    for i in range(first_out[v], first_out[v+1]):
        neighbor = head[i]
        cost     = weight[i]

  Memory: 4*(N+1) + 4*M + 4*M bytes
  For 500M nodes, 1B edges:
    = 4*500M + 4*1B + 4*1B = 2GB + 4GB + 4GB = 10 GB

  This fits comfortably in RAM on a single machine!
```

### 3.4 Graph Partitioning

For distributed storage and processing, the graph is partitioned by geographic region.

```
Graph Partitioning Strategy:

  ┌─────────────┬─────────────┬─────────────┐
  │  Pacific     │  Mountain    │  Eastern     │
  │  Northwest   │  Region     │  Seaboard    │
  │             │             │             │
  │  Partition 1 │  Partition 2 │  Partition 3 │
  └──────┬──────┴──────┬──────┴──────┬──────┘
         │             │             │
         └──────┬──────┘             │
                │    Cross-partition │
                │    boundary edges  │
                └────────────────────┘

  Partitioning Methods:
  1. Geographic grid (simple but uneven)
  2. KD-tree based (balanced by node count)
  3. METIS graph partitioning (minimizes boundary edges)

  Each partition server holds:
  - Full subgraph for its region
  - "Ghost nodes" at partition boundaries
  - Shortcut edges to adjacent partitions

  Cross-partition routing:
  1. Route within source partition to boundary
  2. Route across boundary via overlay graph
  3. Route within destination partition from boundary
```

---

## 4. Routing Algorithms Deep Dive

### 4.1 Dijkstra's Algorithm

The baseline shortest-path algorithm. Explores nodes in order of increasing distance from
the source.

```
Pseudocode: Dijkstra's Algorithm

  function dijkstra(graph, source, target):
      dist = {v: INF for v in graph.nodes}
      dist[source] = 0
      prev = {}
      pq = MinPriorityQueue()
      pq.insert(source, 0)

      while pq is not empty:
          u, d = pq.extract_min()

          if u == target:
              return reconstruct_path(prev, target), d

          if d > dist[u]:
              continue  // stale entry

          for (v, weight) in graph.neighbors(u):
              alt = dist[u] + weight
              if alt < dist[v]:
                  dist[v] = alt
                  prev[v] = u
                  pq.insert(v, alt)

      return null  // no path found

  Time Complexity:  O((V + E) * log V) with binary heap
  Space Complexity: O(V)
```

```
Dijkstra Exploration Pattern (source = S, target = T):

  Explores outward in all directions like expanding circle:

          . . . . . . . . . . .
        . . . . . . . . . . . . .
      . . . . * * * * * . . . . . .
    . . . * * * * * * * * * . . . . .
  . . . * * * * * * * * * * * . . . . T
  . . * * * * * S * * * * * * . . . .
  . . . * * * * * * * * * * * . . . .
    . . . * * * * * * * * * . . . . .
      . . . . * * * * * . . . . . .
        . . . . . . . . . . . . .
          . . . . . . . . . . .

  * = explored nodes (wasted work!)

  For a continental route (e.g., NYC to LA):
    - Road network has ~30M nodes in the US
    - Dijkstra might explore ~15M nodes
    - Takes 5-30 seconds on modern hardware
    - FAR too slow for a consumer product
```

### 4.2 A\* Algorithm

Improves on Dijkstra by using a **heuristic function** to guide the search toward the target.

```
Pseudocode: A* Algorithm

  function a_star(graph, source, target):
      g_score = {v: INF for v in graph.nodes}
      g_score[source] = 0
      f_score = {v: INF for v in graph.nodes}
      f_score[source] = heuristic(source, target)
      prev = {}
      open_set = MinPriorityQueue()  // ordered by f_score
      open_set.insert(source, f_score[source])

      while open_set is not empty:
          u, f = open_set.extract_min()

          if u == target:
              return reconstruct_path(prev, target), g_score[target]

          for (v, weight) in graph.neighbors(u):
              tentative_g = g_score[u] + weight
              if tentative_g < g_score[v]:
                  g_score[v] = tentative_g
                  f_score[v] = tentative_g + heuristic(v, target)
                  prev[v] = u
                  open_set.insert(v, f_score[v])

      return null

  Heuristic function (must be admissible = never overestimates):

  function heuristic(node, target):
      // Haversine distance / max_possible_speed
      straight_line_dist = haversine(node.lat, node.lng,
                                      target.lat, target.lng)
      max_speed = 130 km/h  // fastest road speed
      return straight_line_dist / max_speed
```

```
A* Exploration Pattern (source = S, target = T):

  Explores preferentially toward the target:

                        . . . . . .
          . . .       . . * * * * . .
        . . . .     . * * * * * * . .
      . . * * .   . * * * * * * . . . T
    . . * * * . . * * * * * * . . .
  . . * * * S * * * * * * * . . .
    . . * * * * * * * * . . .
      . . * * * * * . . .
        . . . . . . .

  A* typically explores 2-5x fewer nodes than Dijkstra.
  But for NYC -> LA, it still explores millions of nodes.
  Query time: 1-5 seconds. Still too slow!
```

### 4.3 Contraction Hierarchies (CH)

**The algorithm that makes Google Maps possible.** Contraction Hierarchies is a
preprocessing-based speed-up technique that makes queries 1000-3000x faster than Dijkstra.

#### 4.3.1 Key Insight

Not all nodes are equally important. A highway interchange is more important than a
residential cul-de-sac. CH exploits this hierarchy.

#### 4.3.2 Preprocessing Phase

```
Contraction Hierarchies: Node Ordering and Contraction

  Step 1: Order all nodes by "importance"
          (heuristic: edge difference, deleted neighbors, etc.)

  Step 2: Contract nodes from least to most important

  Contracting node v:
    - For each pair of neighbors (u, w) of v:
      - If the shortest path u->w goes through v:
        - Add "shortcut edge" u->w with weight = w(u,v) + w(v,w)
    - Mark v as contracted

  Example:

  Before contracting node B:

    A ──(3)──► B ──(2)──► C
                │
              (5)
                │
                ▼
                D

  Is A->B->C the shortest A->C path? If yes, add shortcut:

    A ──(3)──► B ──(2)──► C       A ──────(5)──────► C
                │                  (shortcut added)
              (5)
                │
                ▼
                D

  After contracting all low-importance nodes:

  Original Graph:                    Contracted Graph:

  a─b─c─d─e─f─g                    a─b─c─d─e─f─g
  │ │ │ │ │ │ │                          │     │
  h─i─j─k─l─m─n      ──────►           H─────M
  │ │ │ │ │ │ │                          │     │
  o─p─q─r─s─t─u                    o─p─q─r─s─t─u

  (H, M are highway nodes with shortcuts
   connecting distant parts of the graph)
```

#### 4.3.3 Query Phase

```
CH Query: Bidirectional Search on Hierarchical Graph

  Key rule: Only traverse edges going UP in the hierarchy.

  Forward search from source S: only go to MORE important nodes
  Backward search from target T: only go to MORE important nodes
  They meet at some high-importance node in the middle.

          Importance
            ▲
            │     Highway     Highway
            │    interchange  interchange
            │       ╱ ╲         ╱ ╲
            │     ╱     ╲     ╱     ╲
            │   ╱         ╲ ╱         ╲
            │  arterial   arterial   arterial
            │  ╱  ╲        ╱ ╲       ╱  ╲
            │ local local local local local local
            │  S                              T
            └──────────────────────────────────────►
                        Geography

  Forward search (from S, going UP):
    S → local → arterial → highway interchange

  Backward search (from T, going UP):
    T → local → arterial → highway interchange

  Meeting point: both searches reach highway-level nodes
  Total nodes explored: ~500-2000 (vs millions for Dijkstra!)

Pseudocode:

  function ch_query(source, target):
      // Forward Dijkstra (only upward edges)
      dist_fwd = dijkstra_upward(source)

      // Backward Dijkstra (only upward edges in reverse graph)
      dist_bwd = dijkstra_upward_reverse(target)

      // Find meeting node with minimum total distance
      best = INF
      meeting = null
      for each node v explored by both searches:
          if dist_fwd[v] + dist_bwd[v] < best:
              best = dist_fwd[v] + dist_bwd[v]
              meeting = v

      // Unpack shortcuts to get full path
      return unpack_path(source, meeting, target), best
```

#### 4.3.4 Performance Comparison

```
CH Performance on US Road Network (~24M nodes, ~58M edges):

  Preprocessing:
    Node ordering:                    ~10 minutes
    Contraction:                      ~5 minutes
    Total preprocessing:              ~15 minutes
    Shortcut edges added:             ~30M (about 50% of original)
    Total edges in CH:                ~88M

  Query:
    Average nodes explored:           ~800
    Average query time:               ~0.3 ms
    Speedup over Dijkstra:            ~3,000x
    Speedup over A*:                  ~500x

  Memory:
    Original graph:                   ~1.5 GB
    CH overlay (shortcuts + order):   ~1 GB
    Total:                            ~2.5 GB
```

### 4.4 ALT Algorithm (A\* + Landmarks + Triangle Inequality)

An alternative speedup technique that is simpler to implement and supports dynamic edge
weights better than CH.

```
ALT Algorithm:

  Preprocessing:
    1. Select ~16-32 "landmark" nodes spread across the graph
    2. Compute shortest distances from ALL nodes to ALL landmarks
       (and from all landmarks to all nodes)
    3. Store these distances in a lookup table

  Query:
    Use the triangle inequality to compute a tighter lower bound:

    For landmark L:
      dist(v, t) >= |dist(v, L) - dist(t, L)|    (triangle inequality)

    heuristic(v, t) = max over all landmarks L of:
      |dist(v, L) - dist(t, L)|

    This heuristic is much tighter than Haversine distance,
    so A* explores far fewer nodes.

  Performance:
    Preprocessing: O(k * (V + E) * log V)  where k = number of landmarks
    Query: ~10-50x speedup over plain A*
    Not as fast as CH, but supports dynamic weights!

  Memory:
    Landmark distances: 2 * k * V * 4 bytes
    For k=16, V=30M: 2 * 16 * 30M * 4 = 3.84 GB
```

### 4.5 Algorithm Comparison Table

| Property                | Dijkstra | A\*          | CH              | ALT            |
| ----------------------- | -------- | ------------ | --------------- | -------------- |
| **Preprocessing**       | None     | None         | 15-30 min       | 30-60 min      |
| **Query time (US)**     | 3-10 sec | 0.5-2 sec    | 0.1-1 ms        | 10-50 ms       |
| **Nodes explored**      | ~15M     | ~3M          | ~500-2000       | ~50K-200K      |
| **Speedup vs Dijkstra** | 1x       | 3-5x         | 1000-3000x      | 50-200x        |
| **Dynamic weights**     | Yes      | Yes          | No (re-preproc) | Partial        |
| **Space overhead**      | O(V)     | O(V)         | O(V + E')       | O(k \* V)      |
| **Implementation**      | Simple   | Simple       | Complex         | Moderate       |
| **Used in production**  | Rarely   | Small graphs | Google, Apple   | Some providers |
| **Turn restrictions**   | Easy     | Easy         | Complex         | Easy           |
| **Multi-criteria**      | Easy     | Easy         | Separate CH     | Moderate       |

---

## 5. Real-Time Traffic

### 5.1 Traffic Data Sources

```
Traffic Data Sources and Their Characteristics:

┌──────────────────────┬───────────────┬────────────────┬──────────────┐
│ Source               │ Coverage      │ Latency        │ Accuracy     │
├──────────────────────┼───────────────┼────────────────┼──────────────┤
│ GPS traces (phones)  │ Excellent     │ Real-time (3s) │ High         │
│ Connected vehicles   │ Growing       │ Real-time      │ Very High    │
│ Road sensors/loops   │ Limited       │ Real-time      │ Very High    │
│ Traffic cameras      │ Urban only    │ Near-real-time  │ High         │
│ Historical patterns  │ Complete      │ N/A            │ Moderate     │
│ Event feeds          │ Supplementary │ Minutes        │ Variable     │
│ Waze user reports    │ Good          │ Real-time      │ Moderate     │
└──────────────────────┴───────────────┴────────────────┴──────────────┘

Primary source: GPS traces from phones running Google Maps, Waze,
  Android location services. This gives Google data from hundreds
  of millions of devices.
```

### 5.2 Traffic Data Pipeline

```html preview title="2 Traffic Data Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Traffic Data Pipeline</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>2 Traffic Data Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1004" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-2-2-title 16-google-maps-2-2-desc">
        <title id="16-google-maps-2-2-title">2 Traffic Data Pipeline</title>
        <desc id="16-google-maps-2-2-desc">Architecture diagram for 5.2 Traffic Data Pipeline illustrating relationships across 500M+ Mobile Devices (GPS updates: lat, lng, speed, heading every 3s), Ingestion Gateway (Load Balancer), Kafka Cluster (Raw GPS partit</desc>
        <defs>
          <pattern id="16-google-maps-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 478,132 V 149 Q 478,152 481,152 H 481 Q 484,152 484,155 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,264 V 276 Q 488,284 480,284 H 480 Q 472,284 472,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 441,396 V 408 Q 441,416 433,416 H 234 Q 226,416 226,424 V 492" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 492,396 V 424 Q 492,432 484,432 H 476 Q 468,432 468,440 V 492" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 543,396 V 440 Q 543,448 551,448 H 722 Q 730,448 730,456 V 492" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 230,560 V 572 Q 230,580 238,580 H 414 Q 422,580 422,588 V 656" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 481,560 V 593 Q 481,596 478,596 H 478 Q 475,596 475,599 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 734,560 V 604 Q 734,612 726,612 H 536 Q 528,612 528,620 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 427,756 V 768 Q 427,776 419,776 H 260 Q 252,776 252,784 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,756 V 784 Q 480,792 472,792 H 470 Q 462,792 462,800 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 533,756 V 800 Q 533,808 541,808 H 682 Q 690,808 690,816 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 230,560 V 572 Q 230,580 238,580 H 414 Q 422,580 422,588 V 656"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 500M+ Mobile Devices">
          <rect class="dd-mask" x="376" y="48" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="48" width="204" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="384" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="400" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="478" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">500M+ Mobile Devices</text>
          <text class="dd-txt-muted" x="478" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(GPS updates: lat, lng, speed,</text>
          <text class="dd-txt-muted" x="478" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">heading every 3s)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Ingestion Gateway">
          <rect class="dd-mask" x="400" y="196" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="196" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="233" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ingestion Gateway</text>
          <text class="dd-txt-muted" x="480" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Load Balancer)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Kafka Cluster">
          <rect class="dd-mask" x="372" y="328" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="328" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Cluster</text>
          <text class="dd-txt-muted" x="480" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Raw GPS partitioned by geohash)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Flink / Spark (Region 1), Flink / Spark (Region 2), Flink / Spark (Regi">
          <rect class="dd-mask" x="120" y="492" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="120" y="492" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="128" y="498" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="142" y="507" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="226" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flink / Spark (Region 1)</text>
          <text class="dd-txt-muted" x="226" y="547" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Map Match, Aggregate, Classify</text>
          <rect class="dd-mask" x="372" y="492" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="492" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="498" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="507" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flink / Spark (Region 2)</text>
          <text class="dd-txt-muted" x="478" y="547" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Map Match, Aggregate, Classify</text>
          <rect class="dd-mask" x="624" y="492" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="492" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="632" y="498" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="646" y="507" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="730" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flink / Spark (Region N)</text>
          <text class="dd-txt-muted" x="730" y="547" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Map Match, Aggregate, Classify</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Traffic State Store (Redis Cluster)">
          <rect class="dd-mask" x="368" y="656" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="656" width="224" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="662" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="394" y="671" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="695" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic State Store (Redis</text>
          <text class="dd-txt-ink" x="480" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cluster)</text>
          <text class="dd-txt-muted" x="480" y="728" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">key: segment_id -&gt; speed,</text>
          <text class="dd-txt-muted" x="480" y="741" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">confidence, timestamp</text>
          <text class="dd-wm-accent" x="584" y="750" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Routing Service, Traffic Tile Renderer, Traffic History Store">
          <rect class="dd-mask" x="176" y="852" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="176" y="852" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="184" y="858" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="198" y="867" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="252" y="889" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Routing Service</text>
          <text class="dd-txt-muted" x="252" y="907" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(weight update)</text>
          <rect class="dd-mask" x="368" y="852" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="852" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="858" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="867" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="462" y="889" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Tile Renderer</text>
          <text class="dd-txt-muted" x="462" y="907" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(colors)</text>
          <rect class="dd-mask" x="596" y="852" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="596" y="852" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="604" y="858" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="622" y="867" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="690" y="889" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic History Store</text>
          <text class="dd-txt-muted" x="690" y="907" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HDFS)</text>
        </g>
        <line class="dd-rule" x1="40" y1="952" x2="920" y2="952" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="968" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="980" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="980" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="980" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="980" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 5.3 Map Matching

Raw GPS traces must be "snapped" to the road network (map matching).

```
Map Matching Problem:

  Raw GPS points (noisy):       Matched to road segments:

       *                              ═══════════
    *     *                          ║
       *                             ║
         *    *                      ╚══════════
            *
         *                           Road segments now
       *                             have speed data!
    *

  Algorithm: Hidden Markov Model (HMM) based map matching
  - States: road segments
  - Observations: GPS points
  - Transition probabilities: road connectivity
  - Emission probabilities: GPS point to road distance
  - Solved with Viterbi algorithm
```

### 5.4 Speed Profiles and Traffic Classification

```
Speed Profile for a Road Segment:

  Speed (km/h)
  80 ┤
     │     ████                               ████
  60 ┤   ██    ██                           ██    ██
     │  █        █                         █        █
  40 ┤ █          █         ████          █          █
     │█            █      ██    ██       █
  20 ┤              █   ██        ██    █
     │               ███            ███
   0 ┤─────────────────────────────────────────────────
     0  2  4  6  8  10 12 14 16 18 20 22 24
                     Hour of day

  Morning rush: 7-9 AM (speed drops to 15 km/h)
  Evening rush: 5-7 PM (speed drops to 20 km/h)
  Free flow:    10 PM - 6 AM (80 km/h)

Traffic Classification:

  ┌─────────────────────────────────────────────────────┐
  │ Classification │ Speed Ratio*   │ Color   │ Code   │
  ├─────────────────────────────────────────────────────┤
  │ Free flow      │ > 0.75         │ Green   │ 0      │
  │ Moderate       │ 0.50 - 0.75    │ Yellow  │ 1      │
  │ Slow           │ 0.25 - 0.50    │ Orange  │ 2      │
  │ Congested      │ < 0.25         │ Red     │ 3      │
  │ Closed/Blocked │ 0              │ Black   │ 4      │
  └─────────────────────────────────────────────────────┘

  * Speed Ratio = current_speed / free_flow_speed
```

### 5.5 Integrating Traffic into Routing

```
Live Traffic + Routing Integration:

  Static edge weight (no traffic):
    weight(u, v) = distance(u, v) / speed_limit(u, v)

  Dynamic edge weight (with traffic):
    weight(u, v) = distance(u, v) / current_speed(u, v)

  Time-dependent routing:
    When the route takes 2 hours, the traffic at the destination
    should be predicted for 2 hours from now, not current traffic.

    weight(u, v, departure_time) =
      distance(u, v) / predicted_speed(u, v, departure_time)

  For CH with traffic:
    Option 1: Customizable CH (CCH)
      - Preprocess CH topology once
      - Update edge weights quickly (~1 second) when traffic changes
      - Re-run metric update every 60 seconds

    Option 2: CH + traffic corridor
      - Run CH query ignoring traffic (fast, ~1ms)
      - Get candidate paths
      - Re-weight candidate paths with live traffic
      - Select best path

    Option 3: Time-dependent CH (TCH)
      - Most complex, supports proper time-dependent routing
      - Edge weights are functions of departure time, not constants
```

---

## 6. High-Level Architecture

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
      max-width: 1044px;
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
    svg { display: block; width: 100%; min-width: 1044px; }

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1044 1536" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-3-3-title 16-google-maps-3-3-desc">
        <title id="16-google-maps-3-3-title">High-Level Architecture</title>
        <desc id="16-google-maps-3-3-desc">Architecture diagram for 6. High-Level Architecture illustrating relationships across Mobile App, Web App, Embed iFrame, Maps SDK (3rd party) and 15 related components.</desc>
        <defs>
          <pattern id="16-google-maps-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-3-3-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="112" y="48" width="824" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="124" y="52" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CLIENTS</text>
        <path class="dd-line-muted" d="M 204,140 V 168 Q 204,176 212,176 H 422 Q 430,176 430,184 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 408,140 V 184 Q 408,192 416,192 H 424 a 6,6 0 0,1 12,0 H 466 Q 474,192 474,200 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 589,140 V 200 Q 589,208 581,208 H 526 Q 518,208 518,216 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 802,140 V 216 Q 802,224 794,224 H 570 Q 562,224 562,232 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 496,488 V 516 Q 496,524 488,524 H 400 Q 392,524 392,532 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 239,140 V 232 Q 239,240 247,240 H 424 a 6,6 0 0,1 12,0 H 468 a 6,6 0 0,1 12,0 H 512 a 6,6 0 0,1 12,0 H 556 a 6,6 0 0,1 12,0 H 703 Q 711,240 711,248 V 404" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 443,140 V 248 Q 443,256 451,256 H 468 a 6,6 0 0,1 12,0 H 512 a 6,6 0 0,1 12,0 H 556 a 6,6 0 0,1 12,0 H 705 a 6,6 0 0,1 12,0 H 744 Q 752,256 752,264 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 635,140 V 264 Q 635,272 643,272 H 705 a 6,6 0 0,1 12,0 H 746 a 6,6 0 0,1 12,0 H 784 Q 792,272 792,280 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 858,140 V 280 Q 858,288 850,288 H 841 Q 833,288 833,296 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 169,140 V 296 Q 169,304 177,304 H 215 Q 223,304 223,312 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 373,140 V 312 Q 373,320 365,320 H 281 Q 273,320 273,328 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 738,468 V 532 Q 738,540 730,540 H 648 Q 640,540 640,548 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 644,704 V 732 Q 644,740 636,740 H 516 Q 508,740 508,748 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 806,468 V 548 Q 806,556 814,556 H 872 Q 880,556 880,564 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 884,704 V 748 Q 884,756 876,756 H 784 Q 776,756 776,764 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 248,472 V 564 Q 248,572 240,572 H 180 Q 172,572 172,580 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 176,704 V 764 Q 176,772 184,772 H 246 Q 254,772 254,780 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 780,908 V 936 Q 780,944 772,944 H 532 Q 524,944 524,952 V 1012" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 499,1076 V 1104 Q 499,1112 491,1112 H 286 Q 278,1112 278,1120 V 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 534,1076 V 1125 Q 534,1128 531,1128 H 531 Q 528,1128 528,1131 V 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 569,1076 V 1136 Q 569,1144 577,1144 H 762 Q 770,1144 770,1152 V 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 514,1280 V 1308 Q 514,1316 522,1316 H 523 Q 531,1316 531,1324 V 1384" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 239,140 V 232 Q 239,240 247,240 H 424 a 6,6 0 0,1 12,0 H 468 a 6,6 0 0,1 12,0 H 512 a 6,6 0 0,1 12,0 H 556 a 6,6 0 0,1 12,0 H 703 Q 711,240 711,248 V 404"/>
        <rect class="dd-mask" x="400" y="576" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="434" y="585" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Mobile App, Web App, Embed iFrame">
          <rect class="dd-mask" x="128" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="128" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="136" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="152" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="204" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile App</text>
          <rect class="dd-mask" x="332" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="332" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="340" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="356" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="408" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web App</text>
          <rect class="dd-mask" x="536" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="558" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embed iFrame</text>
          <rect class="dd-mask" x="740" y="76" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="740" y="76" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="748" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="762" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="830" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Maps SDK (3rd party)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN (Tile Serving - Cloudflare / Fastly / Akama…, API Gateway (REST / g">
          <rect class="dd-mask" x="380" y="388" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="380" y="388" width="232" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="388" y="394" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="406" y="403" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="496" y="427" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN (Tile Serving -</text>
          <text class="dd-txt-ink" x="496" y="442" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cloudflare / Fastly / Akama…</text>
          <text class="dd-txt-muted" x="496" y="460" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Serves 99%+ of tile requests from</text>
          <text class="dd-txt-muted" x="496" y="473" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">edge</text>
          <rect class="dd-mask" x="664" y="404" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="664" y="404" width="216" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="672" y="410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="688" y="419" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="772" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway (REST / gRPC)</text>
          <text class="dd-wm-accent" x="872" y="462" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="168" y="404" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="168" y="404" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="176" y="410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="192" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="248" y="442" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebSocket Gateway</text>
          <text class="dd-txt-ink" x="248" y="457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(navigation)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Tile Origin Server, Search / Geocoding Service, Routing Service">
          <rect class="dd-mask" x="308" y="640" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="640" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="392" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Origin Server</text>
          <rect class="dd-mask" x="528" y="640" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="640" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="550" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="640" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search / Geocoding Service</text>
          <rect class="dd-mask" x="804" y="640" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="804" y="640" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="812" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="826" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="880" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Routing Service</text>
          <rect class="dd-mask" x="88" y="640" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="640" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="172" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Navigation Service</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Places DB (Elasticsearch), Graph Store (in-memory CH graph), Session St">
          <rect class="dd-mask" x="400" y="840" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="400" y="840" width="216" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="408" y="846" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="422" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="508" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Places DB (Elasticsearch)</text>
          <rect class="dd-mask" x="668" y="840" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="668" y="840" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="676" y="846" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="694" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="776" y="878" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Graph Store (in-memory CH</text>
          <text class="dd-txt-ink" x="776" y="893" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">graph)</text>
          <rect class="dd-mask" x="160" y="840" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="160" y="840" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="168" y="846" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="186" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="254" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Session Store (Redis)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Traffic Service">
          <rect class="dd-mask" x="448" y="1012" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="1012" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="456" y="1018" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="470" y="1027" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="524" y="1055" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Service</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Traffic Redis (live), Traffic Pipeline (Kafka + Flink), ETA ML Model Se">
          <rect class="dd-mask" x="184" y="1212" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="184" y="1212" width="180" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="192" y="1218" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="210" y="1227" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="274" y="1255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Redis (live)</text>
          <rect class="dd-mask" x="416" y="1212" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="1212" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="424" y="1218" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="442" y="1227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="524" y="1250" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Pipeline (Kafka +</text>
          <text class="dd-txt-ink" x="524" y="1265" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flink)</text>
          <rect class="dd-mask" x="684" y="1212" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="684" y="1212" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="692" y="1218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="706" y="1227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="774" y="1255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ETA ML Model Service</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: GPS Data Ingest (from devices)">
          <rect class="dd-mask" x="428" y="1384" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="428" y="1384" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="436" y="1390" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="1399" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="522" y="1422" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GPS Data Ingest (from</text>
          <text class="dd-txt-ink" x="522" y="1437" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">devices)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1484" x2="1004" y2="1484" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1500" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1512" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1512" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1512" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1512" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 6.1 Service Responsibilities

| Service             | Responsibility                                              |
| ------------------- | ----------------------------------------------------------- |
| **Tile Service**    | Serve pre-rendered map tiles, generate custom tiles on miss |
| **Search Service**  | Forward/reverse geocoding, place search, autocomplete       |
| **Routing Service** | Calculate shortest/fastest paths using CH algorithm         |
| **Navigation Svc**  | Manage active navigation sessions, push reroute updates     |
| **Traffic Service** | Aggregate GPS data, compute live speeds per road segment    |
| **ETA Service**     | ML-based ETA prediction combining traffic + historical data |

---

## 7. ETA Prediction

### 7.1 ETA Calculation Methods

```
Method 1: Simple (distance / speed limit)
  ──────────────────────────────────────
  ETA = sum of (segment_distance / segment_speed_limit)

  Problem: Ignores traffic completely. Wildly inaccurate during rush hour.
  Accuracy: ~40% within 10% of actual time

Method 2: Graph Traversal with Live Traffic
  ──────────────────────────────────────────
  ETA = sum of (segment_distance / segment_current_speed)

  Better: Uses real-time traffic data.
  Problem: Assumes traffic is static. A 2-hour drive will encounter
           different traffic at the end than at the start.
  Accuracy: ~70% within 10% of actual time

Method 3: Time-Dependent Graph Traversal
  ──────────────────────────────────────────
  For each segment along the route:
    departure_time = start_time + cumulative_travel_time
    speed = predicted_speed(segment, departure_time)
    segment_time = segment_distance / speed

  Better: Accounts for traffic changing over the journey.
  Accuracy: ~80% within 10% of actual time

Method 4: ML-Based ETA (Google's DeepMind approach)
  ──────────────────────────────────────────────────
  Features:
    - Route geometry (sequence of road segments)
    - Time of day, day of week
    - Current traffic state per segment
    - Historical traffic patterns per segment
    - Weather conditions
    - Special events (sports, concerts, holidays)
    - Road closures / construction
    - Segment-level features (road class, lanes, signals)

  Model architecture:
    - Graph Neural Network (GNN) over road network
    - Transformer/attention over route sequence
    - Outputs: predicted travel time + confidence interval

  Training data:
    - Billions of completed trips with actual travel times
    - Segment-level timestamps from GPS traces

  Accuracy: ~95% within 10% of actual time
```

### 7.2 ETA Confidence Intervals

```
ETA Prediction with Confidence:

  Route: Home → Office (normally 35 min)

  Time: 8:15 AM (peak rush hour)

  Predicted ETA:    42 minutes
  80% confidence:   [38 min, 48 min]
  95% confidence:   [35 min, 55 min]

  Factors increasing uncertainty:
    - Accident-prone corridor (high variance)
    - Construction zone (unpredictable delays)
    - Weather event approaching
    - Special event ending soon (stadium nearby)

  Display to user:
    "Usually 38-48 minutes at this time"
    "Arrive by 9:00 AM"  (uses 80th percentile)
```

---

## 8. Search / Geocoding

### 8.1 Forward Geocoding

```
Forward Geocoding: text → (lat, lng)

  Input:  "Eiffel Tower"
  Output: { lat: 48.8584, lng: 2.2945, type: "landmark" }

  Input:  "1600 Amphitheatre Parkway, Mountain View, CA"
  Output: { lat: 37.4220, lng: -122.0841, type: "address" }

  Pipeline:
    ┌───────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
    │  Query    │────►│  Text    │────►│  Candidate│────►│  Ranking  │
    │  "Eiffel  │     │  Parsing │     │  Generation│    │  & Scoring│
    │   Tower"  │     │  & Norm  │     │  (ES/Lucene│    │  (ML model│
    └───────────┘     └──────────┘     │  + spatial)│    │  + geo    │
                                       └──────────┘     │  context) │
                                                        └──────────┘
  Text Parsing:
    - Normalize: lowercase, remove accents, expand abbreviations
    - Tokenize: "1600 Amphitheatre Pkwy" → [1600, amphitheatre, parkway]
    - Classify: is it an address, place name, or category?

  Candidate Generation:
    - Full-text search in Elasticsearch on place names
    - Address parsing + street-level lookup
    - Fuzzy matching for typos (Levenshtein distance)

  Ranking:
    - Relevance score from text match
    - Proximity to user's current location
    - Popularity/importance of the place
    - User's search history and preferences
```

### 8.2 Reverse Geocoding

```
Reverse Geocoding: (lat, lng) → address/place

  Input:  { lat: 48.8584, lng: 2.2945 }
  Output: "Champ de Mars, 5 Avenue Anatole France, 75007 Paris, France"

  Algorithm:
    1. Find the nearest road segment to the point (spatial index)
    2. Interpolate the address number along the segment
    3. Look up administrative boundaries (city, state, country)
    4. Format according to local conventions

  Spatial Index: R-tree or S2 geometry cells
    - O(log N) lookup for nearest road segment
    - Pre-built index fits in memory
```

### 8.3 Place Search with Autocomplete

```
Autocomplete Architecture:

  User types: "star"

  Client:
    Debounce 100ms → send query

  Server:
    ┌──────────────┐
    │  Trie Index   │  "star" → [starbucks, star pizza, starlight cafe, ...]
    │  (in-memory)  │
    └──────┬───────┘
           │ candidates
           ▼
    ┌──────────────┐
    │  Geo Filter   │  Filter by user's viewport / location
    │  (S2 cells)   │  Remove results > 50km away
    └──────┬───────┘
           │ filtered
           ▼
    ┌──────────────┐
    │  Rank & Score │  Combine: text_relevance * 0.3
    │               │          + popularity * 0.3
    │               │          + proximity * 0.2
    │               │          + personal * 0.2
    └──────┬───────┘
           │ top 5-10
           ▼
    Return to client

  Response time target: < 50ms
  Updated with each keystroke (after debounce)

  Data structures:
    - Trie: for prefix matching on place names
    - Elasticsearch: for fuzzy / typo-tolerant search
    - S2 cell index: for geospatial filtering
    - Redis: for caching popular queries per region
```

---

## 9. Data Model

### 9.1 Core Tables

```sql
-- Map Tiles Metadata (tiles are stored in object storage)
CREATE TABLE map_tiles (
    zoom_level   SMALLINT     NOT NULL,
    tile_x       INT          NOT NULL,
    tile_y       INT          NOT NULL,
    tile_style   VARCHAR(32)  NOT NULL,  -- 'standard', 'satellite', 'terrain'
    tile_format  VARCHAR(8)   NOT NULL,  -- 'pbf' (vector), 'png' (raster)
    storage_url  VARCHAR(256) NOT NULL,
    size_bytes   INT          NOT NULL,
    created_at   TIMESTAMP    NOT NULL,
    updated_at   TIMESTAMP    NOT NULL,
    etag         VARCHAR(64)  NOT NULL,  -- for cache invalidation
    PRIMARY KEY (zoom_level, tile_x, tile_y, tile_style)
);

-- Road Segments (Edges in the graph)
CREATE TABLE road_segments (
    segment_id      BIGINT       PRIMARY KEY,
    source_node_id  BIGINT       NOT NULL REFERENCES intersections(node_id),
    target_node_id  BIGINT       NOT NULL REFERENCES intersections(node_id),
    road_name       VARCHAR(256),
    road_class      SMALLINT     NOT NULL,  -- 0=motorway, ..., 7=path
    distance_m      INT          NOT NULL,
    speed_limit_kph SMALLINT     NOT NULL,
    base_travel_sec INT          NOT NULL,
    num_lanes       SMALLINT,
    is_oneway       BOOLEAN      NOT NULL DEFAULT FALSE,
    is_toll         BOOLEAN      NOT NULL DEFAULT FALSE,
    is_tunnel       BOOLEAN      NOT NULL DEFAULT FALSE,
    is_bridge       BOOLEAN      NOT NULL DEFAULT FALSE,
    surface_type    VARCHAR(32),            -- 'paved', 'gravel', etc.
    geometry        GEOMETRY(LINESTRING, 4326) NOT NULL,  -- road shape
    country_code    CHAR(2)      NOT NULL,
    updated_at      TIMESTAMP    NOT NULL
);
CREATE INDEX idx_segments_source ON road_segments(source_node_id);
CREATE INDEX idx_segments_target ON road_segments(target_node_id);
CREATE INDEX idx_segments_geo ON road_segments USING GIST(geometry);

-- Intersections (Nodes in the graph)
CREATE TABLE intersections (
    node_id       BIGINT       PRIMARY KEY,
    latitude      DOUBLE PRECISION NOT NULL,
    longitude     DOUBLE PRECISION NOT NULL,
    elevation_m   REAL,
    node_type     SMALLINT     NOT NULL,   -- 0=simple, 1=signal, 2=stop_sign
    country_code  CHAR(2)      NOT NULL,
    updated_at    TIMESTAMP    NOT NULL
);
CREATE INDEX idx_nodes_geo ON intersections
    USING GIST(ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- Places / Points of Interest
CREATE TABLE places (
    place_id       BIGINT       PRIMARY KEY,
    name           VARCHAR(512) NOT NULL,
    category       VARCHAR(128) NOT NULL,   -- 'restaurant', 'gas_station', etc.
    latitude       DOUBLE PRECISION NOT NULL,
    longitude      DOUBLE PRECISION NOT NULL,
    address        JSONB,                   -- structured address components
    phone          VARCHAR(32),
    website        VARCHAR(512),
    rating         REAL,
    review_count   INT          DEFAULT 0,
    hours          JSONB,                   -- opening hours per day
    price_level    SMALLINT,                -- 1-4 ($-$$$$)
    photos         TEXT[],                  -- URLs to photo storage
    country_code   CHAR(2)      NOT NULL,
    created_at     TIMESTAMP    NOT NULL,
    updated_at     TIMESTAMP    NOT NULL
);
CREATE INDEX idx_places_geo ON places
    USING GIST(ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));
CREATE INDEX idx_places_name ON places USING GIN(to_tsvector('english', name));
CREATE INDEX idx_places_category ON places(category);

-- Traffic Snapshots (current state per road segment)
CREATE TABLE traffic_snapshots (
    segment_id      BIGINT       NOT NULL,
    timestamp       TIMESTAMP    NOT NULL,
    current_speed   SMALLINT     NOT NULL,  -- km/h
    free_flow_speed SMALLINT     NOT NULL,  -- km/h
    confidence      REAL         NOT NULL,  -- 0.0 - 1.0
    traffic_level   SMALLINT     NOT NULL,  -- 0=free, 1=mod, 2=slow, 3=jam
    sample_count    INT          NOT NULL,  -- GPS samples in window
    PRIMARY KEY (segment_id, timestamp)
);
-- Partitioned by time for efficient cleanup
-- Only latest snapshot matters for routing; historical for ML training

-- User Location History (anonymized, for traffic + ML)
CREATE TABLE user_location_pings (
    ping_id         BIGINT       PRIMARY KEY,
    anonymous_id    BIGINT       NOT NULL,  -- hashed, rotating ID
    latitude        DOUBLE PRECISION NOT NULL,
    longitude       DOUBLE PRECISION NOT NULL,
    speed_mps       REAL,                   -- meters per second
    heading         REAL,                   -- degrees 0-360
    accuracy_m      REAL,                   -- GPS accuracy
    timestamp       TIMESTAMP    NOT NULL,
    matched_segment BIGINT       REFERENCES road_segments(segment_id)
);
-- Stored in time-series DB (e.g., TimescaleDB) or streaming (Kafka → HDFS)
-- Retention: raw data 30 days, aggregated indefinitely
```

---

## 10. Navigation Flow

### 10.1 End-to-End Navigation Sequence

```html preview title="1 End-to-End Navigation Sequence"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 End-to-End Navigation Sequence</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>1 End-to-End Navigation Sequence</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1024" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-4-4-title 16-google-maps-4-4-desc">
        <title id="16-google-maps-4-4-title">1 End-to-End Navigation Sequence</title>
        <desc id="16-google-maps-4-4-desc">Sequence diagram for 10.1 End-to-End Navigation Sequence illustrating relationships across Client (Phone), API / WS Gateway, Routing &amp; Navigation Services.</desc>
        <defs>
          <pattern id="16-google-maps-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-4-4-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="242" y1="108" x2="242" y2="948" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="440" y1="108" x2="440" y2="948" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="654" y1="108" x2="654" y2="948" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="202" y="132" width="492" height="784" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="202" y="132" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="224" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">LOOP</text>
        <rect class="dd-zone" x="202" y="164" width="492" height="752" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="202" y="164" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="224" y="175" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to API / WS Gateway">
          <line class="dd-line-link" x1="242" y1="216" x2="440" y2="216" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
          <rect class="dd-mask" x="279" y="197" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="341" y="206" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. POST /ROUTE {ORI…</text>
          <line class="dd-line-muted" x1="440" y1="264" x2="654" y2="264" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="489" y="245" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="254" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. CALCULATE ROUTE…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Routing &amp; Navigation Services to API / WS Gateway">
          <line class="dd-line-muted" x1="654" y1="312" x2="440" y2="312" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="493" y="293" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="302" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. ROUTE RESPONSE</text>
          <line class="dd-line-muted" x1="440" y1="360" x2="242" y2="360" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="279" y="341" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="341" y="350" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. ROUTE WITH POLYL…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Client to API / WS Gateway">
          <line class="dd-line-link" x1="242" y1="408" x2="440" y2="408" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
          <rect class="dd-mask" x="279" y="389" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="341" y="398" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. WS CONNECT /NAVI…</text>
          <line class="dd-line-muted" x1="440" y1="456" x2="654" y2="456" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="485" y="437" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="446" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">7. CREATE NAV SESSI…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Client to API / WS Gateway">
          <line class="dd-line-link" x1="242" y1="504" x2="440" y2="504" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
          <rect class="dd-mask" x="279" y="485" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="341" y="494" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">8. GPS UPDATE {LAT,…</text>
          <line class="dd-line-muted" x1="440" y1="552" x2="654" y2="552" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="485" y="533" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="542" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">9. PROCESS POSITION…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Routing &amp; Navigation Services to API / WS Gateway">
          <line class="dd-line-muted" x1="654" y1="600" x2="440" y2="600" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="485" y="581" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="590" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NEXT TURN, DISTANCE…</text>
          <line class="dd-line-muted" x1="440" y1="648" x2="242" y2="648" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="279" y="629" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="341" y="638" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">10. NAVIGATION UPDA…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: API / WS Gateway to Routing &amp; Navigation Services">
          <line class="dd-line-muted" x1="440" y1="696" x2="654" y2="696" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="485" y="677" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="686" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">12. RECALCULATE ROU…</text>
          <line class="dd-line-muted" x1="654" y1="744" x2="440" y2="744" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="515" y="725" width="64" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="734" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NEW ROUTE</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: API / WS Gateway to Client">
          <line class="dd-line-accent" x1="440" y1="792" x2="242" y2="792" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-4-4-arrow-accent)"/>
          <rect class="dd-mask" x="279" y="773" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="341" y="782" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">13. REROUTE PUSH {N…</text>
          <line class="dd-line-link" x1="242" y1="840" x2="440" y2="840" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
          <rect class="dd-mask" x="279" y="821" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="341" y="830" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">14. ARRIVE AT DESTI…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: API / WS Gateway to Routing &amp; Navigation Services">
          <line class="dd-line-muted" x1="440" y1="888" x2="654" y2="888" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="499" y="869" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="878" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">16. END SESSION</text>
        </g>
        <rect class="dd-mask" x="172" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="172" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="180" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="198" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="242" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <text class="dd-txt-muted" x="242" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Phone</text>
        <rect class="dd-mask" x="368" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="32" width="144" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="376" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="392" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="440" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API / WS Gateway</text>
        <rect class="dd-mask" x="568" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="568" y="32" width="172" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="576" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="590" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="654" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Routing &amp; Navigation</text>
        <text class="dd-txt-ink" x="654" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Services</text>
        <line class="dd-rule" x1="40" y1="972" x2="920" y2="972" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="988" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="1004" x2="68" y2="1004" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="1007" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="1004" x2="212" y2="1004" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
        <text class="dd-txt-muted" x="220" y="1007" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="1004" x2="352" y2="1004" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-4-4-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="1007" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### 10.2 Turn-by-Turn Instruction Generation

```
Generating Turn-by-Turn Directions:

  Route: sequence of road segments [S1, S2, S3, ..., Sn]

  For each junction between consecutive segments:

  1. Calculate the bearing change:
     bearing_before = bearing(S_i.last_point, S_i.end_point)
     bearing_after  = bearing(S_{i+1}.start_point, S_{i+1}.second_point)
     angle = normalize(bearing_after - bearing_before)

  2. Classify the maneuver:
     ┌──────────────────────────────────────────────┐
     │ Angle Range        │ Maneuver                │
     ├──────────────────────────────────────────────┤
     │ -15° to 15°        │ Continue straight        │
     │ 15° to 60°         │ Slight right             │
     │ 60° to 120°        │ Turn right               │
     │ 120° to 170°       │ Sharp right              │
     │ 170° to 180°       │ U-turn                   │
     │ -60° to -15°       │ Slight left              │
     │ -120° to -60°      │ Turn left                │
     │ -170° to -120°     │ Sharp left               │
     └──────────────────────────────────────────────┘

  3. Add context:
     - Road name: "Turn right onto Main Street"
     - Distance: "In 200 meters, turn right"
     - Landmarks: "Turn right after the gas station"
     - Lane guidance: "Use the right two lanes"
     - Highway: "Take exit 42 for Route 101 North"

  4. Voice instruction timing:
     - Advance warning: ~1 km before (highway) or 300m before (city)
     - Preparation: ~500m / 150m before
     - Instruction: ~200m / 50m before
     - Confirmation: "Continue for 3.2 km"
```

### 10.3 Off-Route Detection

```
Off-Route Detection Algorithm:

  For each GPS update:

  1. Project GPS point onto route polyline
     → Find nearest point on route

  2. Calculate perpendicular distance to route
     → If distance > 50m:
        confidence_off_route += 1

  3. Check heading alignment
     → If heading differs from route bearing by > 45°:
        confidence_off_route += 1

  4. Trigger reroute when:
     → confidence_off_route >= 3 consecutive updates
     OR
     → single update with distance > 200m from route

  Reroute decision:
    ┌───────────────────────────────────────────────┐
    │  GPS position ──────── 85m from route         │
    │  Heading ───────────── 90° off route bearing  │
    │  Consecutive misses ── 3                      │
    │                                               │
    │  Decision: REROUTE                            │
    │  Action: Recalculate from current position    │
    │          to original destination              │
    │  Push: New route via WebSocket                │
    └───────────────────────────────────────────────┘
```

---

## 11. Offline Maps

### 11.1 Downloadable Region Architecture

```
Offline Map Download:

  ┌──────────────────────────────────────────────────────┐
  │  Region Selection                                     │
  │                                                      │
  │  User selects: "San Francisco Bay Area"              │
  │                                                      │
  │  Download package contains:                          │
  │  ┌─────────────────────────────────────────────┐    │
  │  │  1. Vector tiles (zoom 0-17)     ~150 MB    │    │
  │  │  2. Road graph (region subgraph) ~80 MB     │    │
  │  │  3. CH overlay (shortcuts)       ~40 MB     │    │
  │  │  4. Place/POI data               ~30 MB     │    │
  │  │  5. Address data (geocoding)     ~50 MB     │    │
  │  │  6. Search index                 ~20 MB     │    │
  │  │                                             │    │
  │  │  Total: ~370 MB for metro area              │    │
  │  └─────────────────────────────────────────────┘    │
  │                                                      │
  │  For comparison:                                     │
  │    - California:        ~1.5 GB                      │
  │    - United States:     ~8 GB                        │
  │    - Western Europe:    ~6 GB                        │
  │    - Entire world:      ~100 GB (vector tiles only)  │
  └──────────────────────────────────────────────────────┘
```

### 11.2 On-Device Routing

```
On-Device Routing Pipeline:

  ┌──────────┐    ┌────────────┐    ┌────────────┐    ┌──────────┐
  │  User    │───►│  On-device │───►│  On-device │───►│  Turn-by │
  │  Input   │    │  Geocoding │    │  CH Router │    │  -turn   │
  │  "Home   │    │  (local    │    │  (local    │    │  (local  │
  │  to Work"│    │   index)   │    │   graph)   │    │  engine) │
  └──────────┘    └────────────┘    └────────────┘    └──────────┘

  Capabilities while offline:
    + Map viewing (cached/downloaded tiles)
    + Place search (downloaded POI index)
    + Route calculation (downloaded CH graph)
    + Turn-by-turn navigation
    + GPS tracking on map

  Limitations while offline:
    - No live traffic data
    - No rerouting based on incidents
    - ETAs based on speed limits only
    - No satellite imagery (too large)
    - Stale business hours / info
```

### 11.3 Selective Sync Strategy

```
Smart Offline Download:

  Priority 1: Frequently visited areas
    - Home and work locations (auto-detected)
    - Frequently traveled routes
    - Download automatically on Wi-Fi

  Priority 2: Upcoming trips
    - If user has calendar events with locations
    - Downloaded overnight before travel day

  Priority 3: User-selected regions
    - Explicit region download for travel

  Update strategy:
    - Differential updates (only changed tiles/segments)
    - Weekly update for frequently used regions
    - Monthly for others
    - Notify user of stale data (> 3 months)

  Storage management:
    - LRU eviction of unused offline regions
    - User-selected regions are pinned
    - Configurable storage limit (default: 2 GB)
```

---

## 12. Scaling

### 12.1 Tile Serving at Scale

```
Tile Serving Scale:

  Peak tile QPS:          ~3,000,000 QPS
  CDN cache hit rate:     99.5%+
  Origin QPS:             ~15,000 QPS (0.5% cache miss)

  CDN Architecture:
    ┌─────────────────────────────────────────────────────┐
    │  200+ PoPs (Points of Presence) worldwide           │
    │                                                     │
    │  Each PoP:                                          │
    │    - 50-100 edge servers                            │
    │    - 10-50 TB SSD cache                             │
    │    - Handles 10K-50K tile req/sec per PoP           │
    │                                                     │
    │  Popular tiles (zoom 0-12) cached at ALL PoPs       │
    │  Regional tiles (zoom 13-17) cached at nearby PoPs  │
    │  Street-level tiles (zoom 18-20) cached on demand   │
    └─────────────────────────────────────────────────────┘

  Storage:
    - Object storage (S3/GCS): all pre-rendered tiles
    - SSD on edge: hot tiles (~50 TB per PoP)
    - In-memory (CDN): hottest tiles (~1 TB per PoP)
```

### 12.2 Routing Service Scaling

```
Routing Service Scaling:

  Peak route QPS:         ~60,000 QPS
  Average query time:     ~5 ms (CH query + traffic lookup + path unpacking)
  Queries per core:       ~200/sec (CPU-bound)
  Cores needed:           60,000 / 200 = 300 cores minimum
  With 3x headroom:       ~900 cores = ~30 machines (32 cores each)

  Architecture:
    ┌──────────────────────────────────────────────────┐
    │  Routing Service Fleet                            │
    │                                                  │
    │  Region: US                                      │
    │  ┌──────┐ ┌──────┐ ┌──────┐      ┌──────┐     │
    │  │ RS-1 │ │ RS-2 │ │ RS-3 │ ...  │ RS-N │     │
    │  │      │ │      │ │      │      │      │     │
    │  │ CH   │ │ CH   │ │ CH   │      │ CH   │     │
    │  │graph │ │graph │ │graph │      │graph │     │
    │  │(RAM) │ │(RAM) │ │(RAM) │      │(RAM) │     │
    │  └──────┘ └──────┘ └──────┘      └──────┘     │
    │                                                  │
    │  Each instance:                                  │
    │    - 256 GB RAM (full US graph + CH in memory)   │
    │    - 32 cores                                    │
    │    - Stateless (any instance handles any query)  │
    │    - Graph loaded at startup from shared storage │
    │                                                  │
    │  Graph updates:                                  │
    │    - Traffic weight refresh: every 60 seconds    │
    │    - Road network update: weekly rolling deploy  │
    └──────────────────────────────────────────────────┘

  Cross-region routing (e.g., NYC to London):
    Handled by overlay graph connecting region borders.
    Most queries are intra-region (99%+).
```

### 12.3 Traffic Pipeline Scaling

```
Traffic Data Pipeline at Scale:

  Input rate:      ~50M GPS pings/second (peak)
  Data per ping:   ~64 bytes (lat, lng, speed, heading, timestamp, device_id)
  Ingress:         ~3.2 GB/sec = ~11.5 TB/hour

  ┌──────────────────────────────────────────────────────┐
  │  Kafka Cluster                                        │
  │                                                      │
  │  Topics:                                             │
  │    raw-gps-pings:    1024 partitions                 │
  │    map-matched:      256 partitions (by geo region)  │
  │    segment-speeds:   128 partitions                  │
  │                                                      │
  │  Brokers: 50-100 (handling 50M msg/sec)              │
  │  Retention: raw = 2 hours, processed = 24 hours      │
  │  Replication factor: 3                               │
  └──────────────────────────────────────────────────────┘

  Processing (Apache Flink):
    ┌──────────────────────────────────────────────────┐
    │  Stage 1: Map Matching (heaviest)                │
    │    - 200+ parallel instances                     │
    │    - Snap GPS points to road segments            │
    │    - Output: (segment_id, speed, timestamp)      │
    │                                                  │
    │  Stage 2: Aggregation (1-minute tumbling window) │
    │    - Per segment: mean speed, sample count       │
    │    - Confidence scoring                          │
    │    - Output: traffic snapshot per segment        │
    │                                                  │
    │  Stage 3: Classification + Publishing            │
    │    - Free flow / slow / congested labels         │
    │    - Publish to Redis (for routing service)      │
    │    - Publish to tile renderer (for traffic map)  │
    │    - Archive to HDFS (for ML training)           │
    └──────────────────────────────────────────────────┘

  Redis (Live Traffic Store):
    - Cluster: 20-30 nodes
    - Total memory: ~200 GB
    - Keys: ~200M (one per road segment with traffic data)
    - Value: {speed, free_flow_speed, confidence, level, timestamp}
    - TTL: 5 minutes (stale data auto-expires)
    - Read QPS: ~500K (from routing service instances)
    - Write QPS: ~3M (from Flink output)
```

---

## 13. Deployment Architecture

```html preview title="Deployment Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deployment Architecture</title>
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
      max-width: 1256px;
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
    svg { display: block; width: 100%; min-width: 1256px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Deployment Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1256 464" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-5-5-title 16-google-maps-5-5-desc">
        <title id="16-google-maps-5-5-title">Deployment Architecture</title>
        <desc id="16-google-maps-5-5-desc">Architecture diagram for 13. Deployment Architecture illustrating relationships across Global CDN (200+ PoPs) Map tiles (vector + raster), static assets, popular routes, Global DNS (GeoDNS) Route users to nearest regiona</desc>
        <defs>
          <pattern id="16-google-maps-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-5-5-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="628" y="252" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="640" y="256" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="688" y="265" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: US-EAST</text>
        <rect class="dd-zone" x="636" y="48" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="648" y="52" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="696" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: EU-WEST</text>
        <rect class="dd-zone" x="352" y="48" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="364" y="52" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: APAC</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Global CDN (200+ PoPs), API Gateway -&gt; Routing (EU graph, 25 nodes) | T">
          <rect class="dd-mask" x="936" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="936" y="84" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="944" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="962" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1052" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global CDN (200+ PoPs)</text>
          <text class="dd-txt-muted" x="1052" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Map tiles (vector + raster), static</text>
          <text class="dd-txt-muted" x="1052" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">assets, popular routes</text>
          <rect class="dd-mask" x="652" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="652" y="76" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="660" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="678" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="768" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway -&gt; Routing (EU</text>
          <text class="dd-txt-ink" x="768" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">graph, 25 nodes) | Traffic…</text>
          <text class="dd-txt-muted" x="768" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Search (ES EU places) | Navigation</text>
          <text class="dd-txt-muted" x="768" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(WS, 40 nodes) | Tile Origin (S3/GCS)</text>
          <rect class="dd-mask" x="368" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="76" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="484" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway -&gt; Routing (APAC</text>
          <text class="dd-txt-ink" x="484" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">graph, 35 nodes) | Traffic…</text>
          <text class="dd-txt-muted" x="484" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Search (ES APAC places) |</text>
          <text class="dd-txt-muted" x="484" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Navigation (WS, 60 nodes) | Tile Ori…</text>
          <rect class="dd-mask" x="88" y="84" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="84" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="202" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cross-Region Overlay Graph</text>
          <text class="dd-txt-muted" x="202" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(~10K boundary nodes replicated to</text>
          <text class="dd-txt-muted" x="202" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">all regions)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Global DNS (GeoDNS), API Gateway -&gt; Routing (US graph, 30 nodes) | Traf">
          <rect class="dd-mask" x="380" y="288" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="380" y="288" width="212" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="388" y="294" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="404" y="303" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="486" y="327" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global DNS (GeoDNS)</text>
          <text class="dd-txt-muted" x="486" y="345" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Route users to nearest regional</text>
          <text class="dd-txt-muted" x="486" y="358" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">cluster</text>
          <text class="dd-wm-accent" x="584" y="366" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="644" y="280" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="644" y="280" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="652" y="286" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="670" y="295" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="760" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway -&gt; Routing (US</text>
          <text class="dd-txt-ink" x="760" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">graph, 30 nodes) | Traffic…</text>
          <text class="dd-txt-muted" x="760" y="352" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Search (ES US places) | Navigation</text>
          <text class="dd-txt-muted" x="760" y="365" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(WS, 50 nodes) | Tile Origin (S3/GCS)</text>
        </g>
        <line class="dd-rule" x1="40" y1="412" x2="1216" y2="412" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="428" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="440" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="150" y="440" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="440" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 13.1 Failure Handling

```
Failure Scenarios and Mitigation:

  ┌─────────────────────────────────────────────────────────┐
  │ Failure                │ Mitigation                     │
  ├─────────────────────────────────────────────────────────┤
  │ CDN PoP down           │ DNS failover to next PoP       │
  │ Routing node crash     │ Load balancer routes around     │
  │ Traffic pipeline lag   │ Fall back to historical data    │
  │ WebSocket disconnect   │ Client auto-reconnect + resync │
  │ Graph store corrupted  │ Reload from versioned snapshot  │
  │ Region outage          │ Route to nearest healthy region │
  │ GPS signal lost        │ Dead reckoning from last known  │
  │ Search index stale     │ Serve cached results + banner   │
  └─────────────────────────────────────────────────────────┘
```

---

## 14. Common Interview Follow-ups

### 14.1 Multi-Modal Routing (Driving + Transit)

```
Multi-Modal Routing:

  Problem: "Drive to the train station, take a train to the city,
           then walk to the destination."

  Approach:
    1. Build a combined graph:
       - Driving edges (road network)
       - Transit edges (rail/bus with schedules)
       - Walking edges (pedestrian network)
       - Transfer edges (parking lot → station, station → street)

    2. Time-expanded graph:
       - Transit is time-dependent (trains run on schedules)
       - Each transit stop has nodes for each departure time
       - Edge weight = wait_time + travel_time

    3. Multi-criteria optimization:
       - Minimize total time
       - Minimize number of transfers
       - Minimize walking distance
       - Pareto-optimal set of routes

  Example result:
    Option A: Drive 15 min → BART 22 min → Walk 8 min = 45 min total
    Option B: Drive 5 min  → Bus 35 min  → Walk 3 min = 43 min total
    Option C: Drive entire way = 55 min (with traffic)
```

### 14.2 "Avoid Tolls" / "Avoid Highways"

```
Route Preferences:

  Implementation: Modify edge weights based on preferences.

  For "avoid tolls":
    weight(e) = original_weight(e) + (LARGE_PENALTY if e.is_toll)
    // Penalty = 30 minutes equivalent (makes tolls unattractive
    // but still usable if no alternative exists)

  For "avoid highways":
    weight(e) = original_weight(e) + (LARGE_PENALTY if e.road_class <= 1)

  For "shortest distance" (vs "fastest time"):
    weight(e) = e.distance_meters   // instead of travel time

  CH implications:
    - Each preference combination needs a separate CH preprocessing
    - Common: precompute CH for top ~8 preference combinations
    - Rare combos: fall back to A* or ALT algorithm
```

### 14.3 Multi-Waypoint Routing

```
Multi-Stop Route Optimization:

  Problem: Visit locations A, B, C, D in optimal order.

  If order is fixed (A → B → C → D):
    Simply concatenate individual routes.
    Total time = route(A,B) + route(B,C) + route(C,D)

  If order is flexible (Traveling Salesman Problem):
    - For N <= 10 stops: exact solution via dynamic programming
      O(N^2 * 2^N) -- feasible for small N
    - For N = 10-25: approximation algorithms
      - Nearest neighbor heuristic
      - 2-opt / 3-opt local search
      - Christofides algorithm (1.5x optimal guarantee)
    - For N > 25: use OR-Tools or similar solver

  Route matrix optimization:
    1. Compute all-pairs shortest paths between waypoints
       (N*(N-1)/2 CH queries -- very fast)
    2. Solve TSP on the small distance matrix
    3. Return the optimal ordering with individual routes
```

### 14.4 Map Data Updates

```
Handling Map Changes (New Roads, Closures):

  Data update pipeline:
    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
    │  Data Sources │───►│  Validation  │───►│  Graph       │
    │  - Satellite  │    │  & Conflation│    │  Update      │
    │  - Street View│    │  Pipeline    │    │  Service     │
    │  - User edits │    │              │    │              │
    │  - Government │    │  (verify new │    │  (add/remove │
    │    records    │    │   roads are  │    │   edges and  │
    └──────────────┘    │   real)      │    │   nodes)     │
                        └──────────────┘    └──────┬───────┘
                                                   │
                                        ┌──────────┼──────────┐
                                        ▼          ▼          ▼
                                   ┌─────────┐ ┌─────────┐ ┌─────────┐
                                   │ Rebuild  │ │ Update  │ │ Update  │
                                   │ CH       │ │ Tiles   │ │ Search  │
                                   │ (weekly) │ │ (daily) │ │ Index   │
                                   └─────────┘ └─────────┘ └─────────┘

  For urgent changes (road closures):
    - Mark edge as closed in traffic layer (weight = INF)
    - Takes effect in ~1 minute (no CH rebuild needed)
    - CH rebuild happens weekly in the background

  For new roads:
    - Add to graph, rebuild CH for affected region
    - Regional CH rebuild: ~2 minutes (not full global rebuild)
    - Blue-green deployment: old CH serves queries while new CH builds
```

### 14.5 Live Location Sharing

```
Live Location Sharing ("Share your ETA"):

  ┌──────────┐        ┌──────────────┐        ┌──────────┐
  │  Sharer  │        │  Location    │        │  Viewer  │
  │  (driver)│        │  Sharing Svc │        │  (friend)│
  └────┬─────┘        └──────┬───────┘        └────┬─────┘
       │                     │                     │
       │  1. Share trip       │                     │
       │  {trip_id, viewers} │                     │
       │ ───────────────────►│                     │
       │                     │  2. Generate share link
       │                     │  3. Notify viewers  │
       │                     │ ───────────────────►│
       │                     │                     │
       │  4. GPS updates     │                     │
       │  (from nav session) │                     │
       │ ───────────────────►│  5. Forward position│
       │                     │  + ETA updates      │
       │                     │ ───────────────────►│
       │                     │                     │
       │                     │  (repeat every 3-5s)│
       │                     │                     │

  Privacy considerations:
    - Time-limited sharing (auto-expires)
    - Location fuzzed to ~100m for non-close contacts
    - Share link has one-time token (not guessable)
    - Sharer can revoke access instantly
    - No location history stored for viewers
```

### 14.6 Popular Route Caching

```
Route Caching Strategy:

  Observation: Many route queries are repeated.
    - "Home to work" patterns
    - Airport to city center
    - Tourist routes

  Cache key: (origin_cell, dest_cell, mode, preferences, time_bucket)
    - origin_cell: S2 cell at level 14 (~150m x 150m)
    - dest_cell:   S2 cell at level 14
    - time_bucket: 15-minute window (traffic varies)

  Cache hierarchy:
    1. Exact route cache (Redis, TTL = 5 min)
       - Same origin/dest cells, same time bucket
       - Cache hit rate: ~15-25%

    2. Route corridor cache (Redis, TTL = 15 min)
       - Cache the "corridor" of road segments for popular OD pairs
       - Re-weight with current traffic (fast: ~1ms)
       - Cache hit rate: ~40-50%

    3. No cache: full CH query (~5ms)

  Estimated savings:
    At 60K QPS, with 40% corridor cache hit:
    - 24K QPS use cached corridors (1ms each)
    - 36K QPS need full CH query (5ms each)
    - Effective average: ~3.4ms (vs 5ms without caching)
    - 32% reduction in routing compute
```

---

## 15. Cost Analysis

```
Estimated Monthly Infrastructure Cost (order of magnitude):

  ┌───────────────────────────────────────────────────────────┐
  │ Component                │ Specs              │ Cost/mo   │
  ├───────────────────────────────────────────────────────────┤
  │ CDN (tile serving)       │ ~3M QPS peak       │ $500K     │
  │                          │ 5+ PB egress/mo    │           │
  ├───────────────────────────────────────────────────────────┤
  │ Tile storage (S3/GCS)    │ ~5 PB              │ $100K     │
  ├───────────────────────────────────────────────────────────┤
  │ Routing fleet            │ ~100 x 256GB RAM   │ $200K     │
  │                          │ (global)           │           │
  ├───────────────────────────────────────────────────────────┤
  │ Traffic pipeline         │ Kafka (100 brokers)│ $300K     │
  │ (Kafka + Flink)          │ Flink (500 cores)  │           │
  ├───────────────────────────────────────────────────────────┤
  │ Redis (traffic state)    │ ~200 GB cluster    │ $50K      │
  ├───────────────────────────────────────────────────────────┤
  │ Search (Elasticsearch)   │ ~50 nodes global   │ $150K     │
  ├───────────────────────────────────────────────────────────┤
  │ Navigation (WebSocket)   │ ~150 nodes global  │ $100K     │
  ├───────────────────────────────────────────────────────────┤
  │ GPS ingest gateway       │ ~50M msg/sec       │ $100K     │
  ├───────────────────────────────────────────────────────────┤
  │ ML/ETA model serving     │ GPU fleet          │ $200K     │
  ├───────────────────────────────────────────────────────────┤
  │ HDFS / data lake         │ ~100 PB (history)  │ $300K     │
  ├───────────────────────────────────────────────────────────┤
  │ TOTAL (rough estimate)   │                    │ ~$2M/mo   │
  └───────────────────────────────────────────────────────────┘

  Note: Google operates its own infrastructure, so actual costs
  are significantly lower than cloud pricing. This estimate uses
  cloud-equivalent pricing for reference.
```

---

## 16. Summary Cheat Sheet

```
┌─────────────────────────────────────────────────────────────────┐
│                  GOOGLE MAPS DESIGN SUMMARY                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Map Tiles:    Tile pyramid (zoom 0-20), vector tiles,          │
│                CDN-first architecture (99.5%+ cache hit)         │
│                                                                  │
│  Road Graph:   ~500M nodes, ~1B edges, weighted directed graph  │
│                Fits in RAM (~250 GB with CH overlay)             │
│                                                                  │
│  Routing:      Contraction Hierarchies (CH) for 1000x speedup  │
│                ~0.3ms per query vs ~5s for Dijkstra             │
│                Bidirectional search on hierarchical graph        │
│                                                                  │
│  Traffic:      GPS traces from 500M+ devices                    │
│                Kafka → Flink → Redis (60-second refresh)        │
│                Map matching (HMM) to snap GPS to roads          │
│                                                                  │
│  ETA:          ML model (GNN + Transformer)                     │
│                Time-dependent routing for long trips             │
│                Confidence intervals for reliability              │
│                                                                  │
│  Navigation:   WebSocket for real-time push updates             │
│                Off-route detection + automatic rerouting         │
│                Turn-by-turn from bearing angle analysis          │
│                                                                  │
│  Search:       Elasticsearch + Trie (autocomplete)              │
│                Forward/reverse geocoding                         │
│                Geospatial filtering with S2 cells               │
│                                                                  │
│  Offline:      Downloadable regions (~370 MB per metro)         │
│                On-device CH routing without network              │
│                                                                  │
│  Scale:        Regional graph partitioning                      │
│                Stateless routing service (horizontal scaling)    │
│                CDN for tile serving (petabyte scale)             │
│                                                                  │
│  Key Insight:  Contraction Hierarchies are THE algorithm        │
│                that makes real-time routing possible at scale.   │
│                Everything else (traffic, ETA, navigation) is    │
│                built on top of this fast routing primitive.      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```
