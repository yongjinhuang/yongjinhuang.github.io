# The 2-Hour Vlog Edit: CapCut Pro, DaVinci Resolve & Final Cut Pro Workflows

The single biggest reason personal vlogs die on hard drives is **editing bloat**. When an engineer opens an NLE (Non-Linear Editor) with 180 unorganized clips and tries to simultaneously cull bad takes, hunt for background music, tweak color curves on Clip #2, animate titles, and adjust audio levels, context-switching thrash turns a 6-minute video into a **16-hour ordeal**.

Professional documentary and commercial editors finish fast not because their hands move faster on a mouse, but because they treat editing as a **strictly sequential 5-stage assembly line** where macro decisions always precede micro polish. Follow this blueprint, and you will reliably turn 30 minutes of weekend footage into a polished, cinema-grade 6-minute personal film in **120 minutes or less**.

---

## 1. Choosing Your Editing Engine: CapCut Pro vs Final Cut Pro vs DaVinci Resolve

Do not pick an NLE out of tribalism. Evaluate them like software infrastructure—balancing turnaround latency, color science, subtitle automation, and 10-year project portability.

| Dimension | CapCut Desktop Pro | Final Cut Pro (macOS) | DaVinci Resolve (Free / Studio) |
| :--- | :--- | :--- | :--- |
| **Assembly Speed** | Very fast; beginner-friendly magnetic track | **Fastest on Earth** (Magnetic Timeline + skimmer) | Fast once `Cut`/`Edit` page shortcuts are mapped |
| **Bilingual Captions (EN / 中文)** | **Best-in-class** fast ASR + clean batch styling | Good built-in captions (macOS Sequoia+), fewer styles | Very solid Studio transcription; manual styling |
| **Apple Log & D-Log M Color** | Basic LUT import + wheels; limited highlight recovery | Strong Color Wheels + Custom LUT layers | **Industry Gold Standard** (32-bit float nodes + CST) |
| **Audio Mixing (`-14 LUFS`)** | Basic loudness normalization + auto-ducking | Fast Voice Isolation + Roles-based audio lanes | **Full Fairlight DAW** (sub-buses, EQ, limiter, LUFS meter) |
| **Apple Silicon Optimization** | Very light on M-series chips | **Unmatched Metal optimization**; instant skim | Excellent (Studio unlocks full Neural Engine + 10-bit HW) |
| **Storage & Cache Hygiene** | Tends to bloat hidden app library if unchecked | Library `.fcpbundle` grows huge unless cache is external | Clean external cache folder; tiny `.drp` project backups |
| **10-Year Archive Portability** | Weak (cloud/proprietary ecosystem shifts) | Good via FCPXML | **Best** (`.drp` / `.dra` + open OTIO/XML + SQLite DB) |
| **Cost Model** | Subscription (~USD 10 to 20/month) | One-time ~USD 299 | Free (8-bit/basic 10-bit) or **One-time ~USD 295 Studio** |

### The Pragmatic Engineer's Recommendation
- **Choose DaVinci Resolve (or Resolve Studio)** as your primary long-term craft tool if you shoot **Apple Log + DJI D-Log M** and care about consistent filmic skin tones, clean Fairlight audio busing, and owning a one-time license that works across macOS, Windows, and Linux.
- **Choose Final Cut Pro** if you exclusively use macOS, hate managing tracks manually, and value pure timeline cutting velocity above node-based color grading.
- **Choose CapCut Desktop Pro** (or use it solely as a final captioning pass) when cutting quick 2-minute family updates or bilingual Mandarin/English travel reels where automated subtitle alignment saves 30 minutes.

---

## 2. Keyboard Muscle Memory: The 7 Shortcuts That Triple Editing Speed

Touching the mouse to drag the edge of every clip is the equivalent of coding without copy, paste, or word-jump shortcuts. Remap and drill **seven core actions** so your left hand rests on `Q-W-E / I-O` and your right hand rests on `J-K-L`:

| Action | Why It Saves Hours | DaVinci Resolve | Final Cut Pro | CapCut Desktop |
| :--- | :--- | :--- | :--- | :--- |
| **Shuttle Reverse / Stop / Forward** | Tap `L` twice to scrub footage at `2x` speed | `J` / `K` / `L` | `J` / `K` / `L` | `J` / `K` / `L` |
| **Mark In / Mark Out** | Select exact usable 5s range in viewer | `I` / `O` | `I` / `O` | `I` / `O` |
| **Ripple Trim Start to Playhead** | **Deletes everything from clip start to playhead & closes gap in 1 keystroke** | `Cmd+Shift+[` *(Remap to `Q`!)* | `Option + [` | `Q` |
| **Ripple Trim End to Playhead** | **Deletes everything from playhead to clip end & closes gap in 1 keystroke** | `Cmd+Shift+]` *(Remap to `W`!)* | `Option + ]` | `W` |
| **Split / Blade at Playhead** | Slice active clip without switching tools | `Cmd + B` | `Cmd + B` | `Cmd + B` |
| **Ripple Delete Selected** | Remove bad clip and snap timeline shut | `Shift + Delete` | `Delete` | `Delete` |
| **Disable / Mute Clip** | Audition with/without B-roll or music non-destructively | `D` | `V` | `V` |

> **Single Highest-ROI Customization in DaVinci Resolve**: Open *DaVinci Resolve -> Keyboard Customization*, search for `Trim Start` (under Ripple/Trim) and bind **Ripple Start to Playhead = `Q`** and **Ripple End to Playhead = `W`**. With `L` (2x play), `Cmd+B` (split), `Q`, and `W`, you can trim 30 minutes of raw footage down to 6 minutes of pure gold in **12 minutes** without touching your trackpad once.

---

## 3. The 5-Stage 120-Minute Assembly Line

Never move to Stage $N+1$ until Stage $N$ is 100% complete. Duplicate your timeline at the end of each stage (`01_Stringout`, `02_RadioEdit`, `03_PictureLock`, `04_Master`)—it costs zero disk space and gives you instant Git-style rollback points.

```html preview title="The 5-Stage 120-Minute Assembly Line"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The 5-Stage 120-Minute Assembly Line</title>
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
    <h1>The 5-Stage 120-Minute Assembly Line</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-fast-video-editing-workflow-0-0-title 02-fast-video-editing-workflow-0-0-desc">
        <title id="02-fast-video-editing-workflow-0-0-title">The 5-Stage 120-Minute Assembly Line</title>
        <desc id="02-fast-video-editing-workflow-0-0-desc">Steps diagram for 3. The 5-Stage 120-Minute Assembly Line illustrating relationships across Stage 1 (20 min) Ingest, Sync and Selects Stringout, Stage 2 (25 min) Radio Edit Spine A-Roll + Music Arc, Stage 3 (20 min) J-Cu</desc>
        <defs>
          <pattern id="02-fast-video-editing-workflow-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-fast-video-editing-workflow-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-fast-video-editing-workflow-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-fast-video-editing-workflow-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-fast-video-editing-workflow-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-fast-video-editing-workflow-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: (20 min)">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(20 min)</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ingest, Sync and · Selects</text>
          <text class="dd-txt-muted" x="192" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stringout</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: (25 min)">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(25 min)</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Radio Edit Spine · A-Roll + Music</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Arc</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: (20 min)">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(20 min)</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">J-Cuts and L-Cuts · Rhythmic Pacing</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: (30 min)">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(30 min)</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">B-Roll Clusters, Match Cuts · and</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Clean Typography</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: (25 min)">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(25 min)</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2-Node Log Color Grade · and -14</text>
          <text class="dd-txt-muted" x="1088" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">LUFS Mix and Export</text>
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

---

### Stage 1: Project Setup & The Ruthless Selects Stringout (Minutes 0–20)

1. **Standardized Timeline Preset**:
   - **Resolution**: `3840 x 2160` (`4K UHD`), Square Pixels. (Even if you have `1080p` clips mixed in, a `4K` export triggers YouTube/Bilibili's higher-bitrate `VP9`/`AV1` transcode pipeline.)
   - **Timeline Frame Rate**: Match your primary shooting base (`23.976` / `24` / `25` / `30 fps`). Note that timeline frame rate in DaVinci Resolve locks once clips are added—double-check before dropping Clip #1.
   - **Conforming Slow Motion (`60fps` / `50fps` Clips)**: Any clip shot at `60fps` for dreamy B-roll should be slowed mathematically to exact frame cadence rather than arbitrary percentages like `63%` (which causes frame stutter):

     $$\text{Clean Slow-Mo Speed} = \frac{f_{\text{timeline}}}{f_{\text{clip}}} \implies \frac{24}{60} = 40\%, \quad \frac{30}{60} = 50\%, \quad \frac{25}{50} = 50\%$$

2. **The `2x` Ripple Stringout**:
   - Drag all raw clips chronologically onto timeline `01_Stringout`.
   - Hit `L` twice to play at `2x` speed.
   - The moment a steady 5-second composition begins, hit `Q` (ripple trim head). Five seconds later when the camera starts shaking, hit `Cmd+B`, jump to the next steady moment, and hit `Q` again.
   - **Rule of Ruthlessness**: Delete 65% to 75% of raw duration right here. Never keep two mediocre angles of the same coffee cup "just in case"—keep the stronger 4 seconds and discard the twin.

---

### Stage 2: The "Radio Edit" — Narrative Spine & Music Architecture (Minutes 20–45)

Duplicate `01_Stringout` to `02_RadioEdit`. Now build the **structural skeleton** of the film:

1. **Cut the Spoken Spine First (If Story/Chapter Vlog)**:
   - Place all talking-head clips and post-weekend voiceover recordings on `V1 / A1`.
   - Close your eyes and press Play. Does the story flow logically, with clear intention at the beginning and honest reflection at the end? Trim out filler words (*"um," "basically," "so yeah"*), long throat clears, and repetitive points—**keep natural 0.4-second breaths** so you still sound like a calm human rather than a breathless TikTok ad.
2. **Music Selection Without the 90-Minute Rabbit Hole**:
   - **Never browse music websites mid-edit.** Once a quarter, spend 30 minutes downloading 15 instrumental tracks you love (Artlist, Epidemic Sound, Musicbed, or royalty-free ambient libraries) into a local folder sorted into four subfolders:
     - `01_Morning_Acoustic` (warm guitar, light percussion)
     - `02_City_Pulse_LoFi` (walking, transit, cooking montages)
     - `03_Quiet_Piano_Ambient` (rain, night reflection, voiceover beds)
     - `04_Crescendo_Cinematic` (travel vistas, year-end climaxes)
   - **The 2-Track Limit**: For a 6-minute vlog, use **at most 2 songs**—with a **15-to-25-second music-free gap** in the middle where pure ambient street/kitchen sound breathes. Wall-to-wall music from `0:00` to `6:00` numbs the ear.
   - **Seamless Song Shortening Trick**: If a song is `3:30` and your scene is `1:45`, drop the song's final chorus/outro at `1:15`, zoom into the waveform, slice both regions **right on the vertical spike of matching downbeat `1`**, and apply a **4-frame Constant Power crossfade**. Even trained musicians cannot hear the seam.

---

### Stage 3: Pacing Mastery — J-Cuts, L-Cuts & Rhythmic Contrast (Minutes 45–65)

When every video cut and audio cut happen at the exact same timestamp (`butt cut`), the viewer feels every seam like speed bumps on a highway. **Split edits (J-cuts and L-cuts)** decouple eyes from ears, mimicking how human attention works in real life (you hear a door open *before* you turn your head to look).

| Split Edit Type | Geometry on Timeline | Frame Offset (`24–30fps`) | Best Psychological Use Case |
| :--- | :--- | :--- | :--- |
| **J-Cut (Audio Pre-Lap)** | Next clip's audio starts **under** end of current video | `-12` to `-36` frames (`0.5s–1.5s`) | Scene transitions; starting a new thought or sizzle sound to pull viewer forward |
| **L-Cut (Audio Trail)** | Current clip's audio lingers **under** next video shot | `+15` to `+48` frames (`0.6s–2.0s`) | Emotional landing; letting last spoken sentence echo over a wide sunset cutaway |

### Pacing Rhythm: Alternate Fast Clusters with Long Breaths
Good pacing is **not** fast cutting—it is **variance in shot duration**:
- **Action / Montage Cluster**: Five shots from your 5-Shot Cluster cut at `1.8s` to `2.8s` each (e.g., chopping scallions -> garlic hitting hot oil -> tossing noodles -> plating -> steam rising).
- **Breathing Shot**: Immediately follow that 12-second rhythmic burst with **one static 6-to-8-second wide shot** with relaxed ambient sound where nothing is rushed. That contrast between density and stillness is what makes a personal film feel mature and cinematic.

---

### Stage 4: B-Roll Layering, Match Cuts & Editorial Typography (Minutes 65–95)

1. **Layering B-Roll Over A-Roll (`V2` Over `V1`)**:
   - Place B-roll clusters on `V2` directly over jump cuts in your `V1` spoken spine.
   - **Crucial Audio Detail**: Do not mute `V2` B-roll audio completely! Keep sizzling pans, footsteps, subway doors, and pouring tea tucked on `A2` at `-20` to `-24 dBFS` beneath your voice. Silent B-roll looks sterile and disconnected.
2. **Cutting on Action (The 2-Frame Overlap Rule)**:
   - When cutting from a wide shot of setting down a cup to a close-up of the cup touching the wood, cut **mid-motion**—never after motion stops in Shot A and before motion starts in Shot B. Cutting mid-velocity makes the human visual cortex fuse two angles into a single fluid gesture.
3. **Tasteful Editorial Typography (Zero Clutter)**:
   - Avoid thick black outlines, neon backgrounds, comic bounce animations, and 6 different fonts. Adopt a **restrained magazine-editorial type system** saved as reusable presets:

| Text Element | Recommended Font Pairing (EN / 中文) | Size on `4K` (`3840x2160`) | Tracking & Placement |
| :--- | :--- | :--- | :--- |
| **Opening / Chapter Title** | *Instrument Serif* / *Playfair Display* + *Songti SC (宋体)* | `110 to 150 px` | Tracking `0%` to `+2%`; dead center or bottom-left grid |
| **Location / Timestamp Tag** | *JetBrains Mono* or *Inter Medium* (ALL CAPS) | `34 to 40 px` | Tracking `+12%` to `+18%`; subtle `80%` white opacity |
| **Bilingual Subtitles** | Primary: *Noto Sans SC* / *PingFang SC* (`48 px`)<br/>Secondary: *Inter Regular* (`34 px`, `82%` opacity) | `46 to 52 px` (top line)<br/>`32 to 36 px` (second line) | Bottom safe margin `9%` (`~195 px` from bottom); soft shadow (`35%` opacity, `12px` blur), **no stroke** |

---

### Stage 5: The 2-Node Log Color Grade, -14 LUFS Audio Mix & Export (Minutes 95–120)

Save color and audio for the final 25 minutes so you never waste GPU cycles grading clips that get deleted.

```html preview title="Stage 5: The 2-Node Log Color Grade, -14 LUFS Audio Mix &"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Stage 5: The 2-Node Log Color Grade, -14 LUFS Audio Mix &amp;</title>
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
      max-width: 1476px;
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
    svg { display: block; width: 100%; min-width: 1476px; }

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
    <h1>Stage 5: The 2-Node Log Color Grade, -14 LUFS Audio Mix &amp;</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1476 580" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-fast-video-editing-workflow-1-1-title 02-fast-video-editing-workflow-1-1-desc">
        <title id="02-fast-video-editing-workflow-1-1-title">Stage 5: The 2-Node Log Color Grade, -14 LUFS Audio Mix &amp;</title>
        <desc id="02-fast-video-editing-workflow-1-1-desc">Architecture diagram for Stage 5: The 2-Node Log Color Grade, -14 LUFS Audio Mix &amp; illustrating relationships across Node 01: Exposure and WB Offset / Lift / Gain + Temp/Tint (Adjust BEFORE LUT/CST), Node 02: Display Tra</desc>
        <defs>
          <pattern id="02-fast-video-editing-workflow-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-fast-video-editing-workflow-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-fast-video-editing-workflow-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-fast-video-editing-workflow-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-fast-video-editing-workflow-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-fast-video-editing-workflow-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 672,234 H 700 Q 708,234 708,242 V 294 Q 708,302 716,302 H 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-fast-video-editing-workflow-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1060,306 H 1088 Q 1096,306 1096,298 V 246 Q 1096,238 1104,238 H 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-fast-video-editing-workflow-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 304,122 H 332 Q 340,122 340,130 V 400 Q 340,408 348,408 H 716 Q 724,408 724,400 V 163 Q 724,155 732,155 H 844" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-fast-video-editing-workflow-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 272,230 H 348 Q 356,230 356,238 V 416 Q 356,424 364,424 H 732 Q 740,424 740,416 V 184 Q 740,176 748,176 H 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-fast-video-editing-workflow-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 292,346 H 334 a 6,6 0 0,1 12,0 H 364 Q 372,346 372,354 V 432 Q 372,440 380,440 H 748 Q 756,440 756,432 V 205 Q 756,197 764,197 H 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-fast-video-editing-workflow-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 304,122 H 332 Q 340,122 340,130 V 400 Q 340,408 348,408 H 716 Q 724,408 724,400 V 163 Q 724,155 732,155 H 844"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: A1 Dialogue / VO, A2 Ambient / Foley, A3 Music Bed">
          <rect class="dd-mask" x="72" y="80" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="72" y="80" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="80" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="94" y="95" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="188" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">A1 Dialogue / VO</text>
          <text class="dd-txt-muted" x="188" y="137" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">80Hz HPF + 3:1 Comp · Peaks: -12 to</text>
          <text class="dd-txt-muted" x="188" y="150" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">-6 dBFS</text>
          <rect class="dd-mask" x="104" y="200" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="104" y="200" width="168" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="112" y="206" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="126" y="215" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="188" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">A2 Ambient / Foley</text>
          <text class="dd-txt-muted" x="188" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Level: -24 to -18 dBFS</text>
          <rect class="dd-mask" x="80" y="304" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="80" y="304" width="212" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="88" y="310" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="102" y="319" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="186" y="343" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">A3 Music Bed</text>
          <text class="dd-txt-muted" x="186" y="361" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Level: -16 dBFS Solo / -26 dBFS</text>
          <text class="dd-txt-muted" x="186" y="374" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ducked</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Node 01: Exposure and WB">
          <rect class="dd-mask" x="444" y="192" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="444" y="192" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="452" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="466" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="558" y="231" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Node 01: Exposure and WB</text>
          <text class="dd-txt-muted" x="558" y="249" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Offset / Lift / Gain + Temp/Tint ·</text>
          <text class="dd-txt-muted" x="558" y="262" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Adjust BEFORE LUT/CST)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Node 02: Display Transform, Master Bus">
          <rect class="dd-mask" x="828" y="260" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="828" y="260" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="836" y="266" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="852" y="275" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="944" y="299" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Node 02: Display Transform</text>
          <text class="dd-txt-muted" x="944" y="317" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">iPhone: CST (Apple Log to Rec.709) ·</text>
          <text class="dd-txt-muted" x="944" y="330" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pocket 3: Official DJI D-Log M LUT</text>
          <rect class="dd-mask" x="844" y="128" width="204" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="844" y="128" width="204" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="852" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="870" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="946" y="173" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Master Bus</text>
          <text class="dd-txt-muted" x="946" y="191" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">True Peak Limiter: -1.0 dBTP ·</text>
          <text class="dd-txt-muted" x="946" y="204" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Integrated: -14 LUFS</text>
          <text class="dd-wm-accent" x="1040" y="218" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Node 03: Optional Subtle Look">
          <rect class="dd-mask" x="1192" y="184" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1192" y="184" width="228" height="100" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1200" y="190" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1218" y="199" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="1306" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Node 03: Optional Subtle</text>
          <text class="dd-txt-ink" x="1306" y="238" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Look</text>
          <text class="dd-txt-muted" x="1306" y="256" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Soft S-Curve + Skin Check (55-70</text>
          <text class="dd-txt-muted" x="1306" y="269" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">IRE) · and Mild Highlight Roll-Off</text>
        </g>
        <line class="dd-rule" x1="40" y1="528" x2="1436" y2="528" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="544" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="556" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="564" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="150" y="556" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="564" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="556" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="564" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="385" y="556" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="405" y="564" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

#### Part A: Fast, Accurate Color Matching (iPhone Apple Log + Pocket 3 D-Log M)

Why put **Exposure and White Balance in Node 01 *before* your LUT or Color Space Transform (Node 02)**? Because LUTs clip out-of-bounds values above `100 IRE`. Pulling down overexposed sky highlights *upstream* in Node 01 recovers rich cloud detail cleanly before the Rec.709 curve compresses the dynamic range.

1. **iPhone Pro (Shot in Apple Log)**:
   - **Resolve Node 02**: Apply `Color Space Transform (CST)` effect:
     - *Input Color Space*: `Apple Log`
     - *Input Gamma*: `Apple Log`
     - *Output Color Space*: `Rec.709`
     - *Output Gamma*: `Rec.709-A` (on macOS QuickTime/ColorSync displays) or `Gamma 2.4` (with `Use Mac Display Color Profiles` checked in Preferences)
     - *Tone Mapping*: `DaVinci` (`Luminance Mapping`), *Gamut Mapping*: `Saturation Compression`.
2. **DJI Osmo Pocket 3 (Shot in 10-bit D-Log M)**:
   - **Critical Engineering Nuance**: DJI's **D-Log M** on the Pocket 3 is *not* cinema Inspire/Ronin `D-Gamut / D-Log`—it is a custom flat curve inside a modified Rec.709 gamut. Selecting `DJI D-Gamut / D-Log` inside Resolve's CST produces oversaturated neon reds and unnatural orange skin!
   - **Correct Transform**: Download DJI's free official **`DJI OSMO Pocket 3 D-Log M to Rec.709 V1.cube`** LUT from DJI's Downloads page and place it on **Node 02** (set Node Key Output Gain to `0.85`–`1.00`), then balance exposure/WB upstream on **Node 01**.
   - **In Final Cut Pro / CapCut Pro**: Apply a `Custom LUT` (`Apple Log to Rec.709` or `DJI D-Log M to Rec.709`), and drag your `Color Wheels` / `Adjustments` layer **above/before** the LUT in the inspector order.
3. **30-Second Skin-Tone Sanity Check**:
   - Open the **Waveform** and **Vectorscope** (`Show Skin Tone Indicator` enabled).
   - Well-exposed East Asian skin tones under natural light sit comfortably between **`55 IRE` and `70 IRE`** on luminance and align cleanly along the upper-left **Skin Tone Line** (`~11 o'clock` on the Vectorscope). If skin drifts toward magenta, nudge Node 01 `Tint` `-2` to `-5` toward green; if Pocket 3 greens look slightly electric outdoors, pull `Hue vs Sat` yellow-green down by `10%`.
   - Save this 3-node structure as a **PowerGrade** in Resolve (`Gallery -> PowerGrade 1`). Next weekend, middle-clicking applies your entire color pipeline in 2 seconds.

#### Part B: The 10-Minute `-14 LUFS` Audio Recipe

Great personal vlogs sound warm, intimate, and consistent—you never have to scramble for the volume key when music kicks in after quiet dialogue.

| Audio Track / Bus | Target Meter Level (`dBFS`) | Essential 2-Plugin Chain |
| :--- | :--- | :--- |
| **`A1` Dialogue & Voiceover** | Peaks between `-12` and `-6 dBFS` | 1. **EQ**: High-Pass Filter at `80 Hz` (kills wind/desk rumble), `-2 dB` cut at `300 Hz` if boxy<br/>2. **Compressor**: Ratio `3:1`, Attack `15 ms`, Release `100 ms`, `3 to 4 dB` max reduction |
| **`A2` Ambient / B-Roll Foley** | `-24` to `-18 dBFS` | Short `3-to-6 frame` audio crossfades on **every** clip edge to eliminate digital clicks |
| **`A3` Room Tone Bed** | `-34` to `-28 dBFS` | Continuous 15s looped wild track bridging cuts inside the same room |
| **`A4` Music Track** | `-16` to `-13 dBFS` (instrumental montage)<br/>**`-28` to `-23 dBFS` (ducked under voice)** | Keyframe smooth `1.2-second` volume ramps (or Fairlight/FCP Auto-Ducking); optional `-3 dB` EQ dip around `2.2 kHz` so vocal consonants cut cleanly through guitar/piano |
| **Master Output Bus** | **`-14.0 LUFS` Integrated** (`±1 LU`) | **True Peak Limiter** ceiling locked at **`-1.0 dBTP`** |

#### Four Subtle Sound-Design Recipes (Zero Cheesy "Whoosh" Spam)

Instead of loud synthetic transition packs, use these four cinema-grade acoustic techniques that take 30 seconds each:

1. **The Low-Pass "Next Room" Music Transition**: When transitioning from an energetic outdoor montage into a quiet indoor conversation, instead of fading the music out lazily, automate a **Low-Pass Filter cutoff down from `20,000 Hz` to `380 Hz`** over `1.5 seconds` while dropping volume by `-8 dB`. The song instantly sounds as if it is playing softly behind a wooden cafe door.
2. **The Hard-Silence Scenic Drop**: Build gentle momentum across 4 quick travel transit cuts, then cut **all music and ambient noise to `-infinity dB` for `0.6 seconds`** right as a wide mountain, ocean, or night-sky shot opens—letting pure wind or ocean waves rush back in a beat later.
3. **The Continuous Rain / Street Glue**: Whenever cutting 6 separate shots inside the same rainy afternoon or restaurant, lay a single uninterrupted `20-second` ambient recording on `A3` at `-28 dBFS` across the entire sequence. Even when visual angles jump, continuous acoustic space tricks the brain into experiencing unbroken time.
4. **3-Frame Constant Power Audio Crossfades Everywhere**: Select your entire `A1` and `A2` tracks (`Cmd+A` on audio lanes) and apply a default **`3-frame` (`~0.1s`) audio crossfade** (`Shift+T` or default transition). Every microscopic zero-crossing pop between clips vanishes instantly.

#### Part C: Clean Export Settings (Quality Without File-Size Insanity)

| Export Target | Container & Codec | Resolution & Frame Rate | Bitrate / Mode | Audio Codec |
| :--- | :--- | :--- | :--- | :--- |
| **1. Archival & YouTube / Bilibili Master** | `.mp4` or `.mov`, **H.265 (HEVC) Main10 (10-bit)** | `3840x2160` (match timeline fps) | Constant/Restricted VBR **`40 to 55 Mbps`** | AAC `320 kbps` `48 kHz` (or Linear PCM `24-bit` in `.mov`) |
| **2. Family / WeChat / AirDrop Share** | `.mp4`, **H.264 High Profile (8-bit)** | `1920x1080` (match timeline fps) | VBR **`12 to 16 Mbps`** (~`60–75 MB` per min) | AAC `256 kbps` `48 kHz` |

---

## 4. NLE Cache Hygiene & Smooth Apple Silicon Playback

Nothing ruins a 2-hour editing session faster than a `"Your Startup Disk Is Almost Full"` macOS popup caused by silent background render caches expanding `10x` larger than your raw footage. Configure these three guardrails once:

| NLE | Default Cache Trap | One-Time Engineering Fix |
| :--- | :--- | :--- |
| **DaVinci Resolve** | Uncompressed `16-bit Float` `CacheClip` folder in `~/Movies` eats `150+ GB` per project | *Project Settings -> Master Settings -> Optimized Media & Render Cache*: set format to **`ProRes 422 LT`** (or `ProRes 422 Proxy`), point working folders to `/Volumes/VlogWorkSSD/_ResolveCache/`, and set *Playback -> Render Cache -> `None`* unless using heavy Temporal Noise Reduction |
| **Final Cut Pro** | Background Rendering creates `200+ GB` inside `.fcpbundle` every time you pause 0.3s | *Settings -> Playback*: **Uncheck `Background Render`** immediately; set Library *Storage Locations -> Cache* to an external folder outside the `.fcpbundle` so you can delete render files anytime via *File -> Delete Generated Library Files* |
| **CapCut Desktop** | Hidden cache in `~/Library/Containers` or `AppData` never auto-purges old projects | *Settings -> Drafts & Cache*: point Cache Path to external SSD and enable **Auto-Delete Cache Older Than `30 Days`** |

### Instant Scrubbing Lag Relief (Without Generating Proxies)
Modern M1/M2/M3/M4 Pro/Max chips decode `4K 10-bit 4:2:0` and `4:2:2 HEVC` in dedicated silicon. If timeline scrubbing ever stutters after stacking color nodes or titles:
1. Toggle **Timeline Proxy Resolution -> `Half` or `Quarter`** (*Playback -> Timeline Proxy Resolution* in Resolve; *View -> Better Performance* in FCP). Full `4K` resolution automatically restores itself during final export!
2. Bypass heavy nodes (`Color + Film Grain + Halation`) globally during cutting (`Shift + D` in Resolve) and re-enable right before Stage 5 export.

---

## 5. Common Editing Anti-Patterns & How to Fix Them Instantly

- **Over-Edited "YouTuber" Sound Effects Fatigue**: Adding cartoon *whooshes*, *pops*, *camera shutters*, and *bell dings* every 4 seconds destroys emotional sincerity. Strip 90% of synthetic SFX; rely on genuine recorded kitchen/street sounds and gentle musical entrances.
- **Music Fighting Human Speech**: If a friend says you are hard to hear, do not boost your vocal into distortion—**drop the music bed another `6 dB`** (down to `-26 dBFS`) and carve `-3 dB` out of the music at `2 kHz`.
- **60fps Played Back at Real-Time 100% Speed Without Motion Blur**: Dropping `60fps` clips into a `24fps` timeline at `100%` speed with `1/120s` shutter makes normal walking look jittery and staccato. Only shoot `60fps` for shots you intend to slow down to `40%–50%`.

---

## 6. The 2-Minute Pre-Export Quality Control (QC) Checklist

Run this fast 7-point gate before walking away from the edit—it catches 99% of embarrassing defects on the first render:

- [ ] **In/Out Range Check**: Press `Option + X` (clear stray In/Out marks on Deliver page) or verify `Render: Entire Timeline` so you do not accidentally export only 12 seconds of your film—or include a forgotten scrap clip sitting at `14:00` after 8 minutes of black screen!
- [ ] **1-Frame Black Gap Scan**: Zoom to fit timeline (`Shift + Z`) and verify zero accidental 1-frame black holes between `V1` clips.
- [ ] **Color Bypass Sanity Check**: Confirm global Color Bypass (`Shift + D`) is **OFF** and zero clips were left as flat grey ungraded Log by mistake.
- [ ] **OPSEC Visual Sweep**: Confirm zero visible passwords, work IDE screens, apartment numbers, or flight PNR barcodes in `4K` detail.
- [ ] **Loudness & Clipping Check**: Confirm Fairlight / Master Loudness reads **`-14 LUFS` (`±1.5`)** and True Peak never exceeds **`-1.0 dBTP`**.
- [ ] **Clean Master Second Render**: Right after queueing `Master_4K.mp4`, mute `A4 Music` + disable `Subtitles` and queue `CleanMaster_Textless.mp4` into the render queue so both finish back-to-back.
- [ ] **Single Real-World Watch-Through**: AirDrop or play `Master_4K.mp4` once on phone speakers or AirPods from `0:00` to the end before closing the project.

Once your master `.mp4` passes that single phone check, you are ready to archive your finished film, clean master, and top raw selects permanently using [03-MEDIA-MANAGEMENT-NAS-AND-LIFE-ARCHIVE.md](03-MEDIA-MANAGEMENT-NAS-AND-LIFE-ARCHIVE.md)—completing the full loop from [00-README.md](00-README.md) and [01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md](01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md).
