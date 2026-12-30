# DJI Mic 2 Audio, Magnetic ND/Mist Filters & Shooting Confidently in Public

Viewers will gladly watch slightly grainy handheld footage if the story feels intimate and the voice sounds warm, present, and effortless. Conversely, **viewers abandon crystal-clear 4K ProRes video within five seconds** if wind roars across the capsule, espresso machines drown out speech, or digital clipping crackles on every laugh.

This final module completes your pocket production system across three pillars: **fail-safe 32-bit float wireless audio**, **optical ND and Black Mist filtration**, and **the psychological & social craft of filming naturally in public without awkwardness**.

*(Review [00-README.md](00-README.md) for overall kit synergy, [01-IPHONE-PRO-PHOTO-AND-VIDEO-TRICKS.md](01-IPHONE-PRO-PHOTO-AND-VIDEO-TRICKS.md) for iPhone optical control, and [02-DJI-OSMO-POCKET-3-COMPLETE-MASTERY.md](02-DJI-OSMO-POCKET-3-COMPLETE-MASTERY.md) for Pocket 3 gimbal execution.)*

---

## 1. Acoustic Physics: Why Mic Placement Beats Expensive Microphones

Sound pressure intensity falls off according to the **Inverse Square Law** ($I \propto \frac{1}{d^2}$). Every time you halve the distance between your mouth and the microphone capsule, your direct voice signal increases by **`+6 dB`** relative to diffuse background restaurant chatter or traffic noise:

$$\Delta \text{SNR (dB)} = 20 \log_{10}\left(\frac{d_{\text{camera}}}{d_{\text{collar}}}\right)$$

Compare two setups across a noisy cafe table:
- **Built-in Camera Mic at $d_{\text{camera}} = 1.80\text{ m}$ (`180 cm`)**: Captures clinking dishes, espresso steam wands, and room slapback echo at nearly the same loudness as your voice.
- **DJI Mic 2 Clipped at Collarbone $d_{\text{collar}} = 0.15\text{ m}$ (`15 cm`)**:
  $$\Delta \text{SNR} = 20 \log_{10}\left(\frac{180}{15}\right) = 20 \log_{10}(12) \approx +21.6\text{ dB}$$

A **`+21.6 dB`** boost in voice-to-noise ratio means you can **speak softly in a normal, relaxed indoor tone**—never "projecting like a YouTuber"—and sound like an intimate late-night podcast host while diners at the next table cannot even hear what you are saying.

---

## 2. DJI Mic 2 + Osmo Pocket 3 Direct Ecosystem Setup

The Osmo Pocket 3 Creator Combo ships with a **DJI Mic 2 Transmitter (`TX`)** that links directly to the Pocket 3's internal `2.4 GHz` receiver (`OsmoAudio`)—requiring zero external receiver dongles or `3.5 mm` TRS patch cables.

### Direct Pairing & Connection Caveat (Pocket 3 vs iPhone Pro)

- **With Osmo Pocket 3 (Best Quality, Zero Dongle)**:
  1. Swipe down on Pocket 3 -> `Settings (Gear) > Wireless Mic > TX1` to enter pairing mode (already factory-paired in the Creator Combo!).
  2. On the DJI Mic 2 TX: power it on, hold the **Record** button + **Linking** button (or hold Linking for 2s until the LED flashes rapid blue) if re-pairing after Bluetooth use.
  3. Transmits uncompressed **`48 kHz 24-bit`** digital audio over `2.4 GHz` directly into your Pocket 3 `.MP4` file!
- **With iPhone Pro (CRITICAL Bluetooth Warning!)**:
  - DJI Mic 2 *can* pair directly to an iPhone via **Bluetooth** (holding Power to turn the LED blue, then holding Link). **However**, Bluetooth audio profiles drop sampling bandwidth down to **`16 kHz` narrowband** (telephone/AirPods mic quality) and work only inside select apps like Blackmagic Camera—not the stock iOS Camera app in full fidelity!
  - **Pro Rule**: When recording primary spoken A-roll on your iPhone Pro, either plug a **DJI Mic 2 USB-C Receiver (`RX`)** into the iPhone's USB-C port (`48 kHz 24-bit` full broadcast spectrum), OR let the DJI Mic 2 TX record standalone **`32-bit float` internal WAV** (press the red REC button on the side of the mic, clap your hands once on camera, and auto-sync waveforms in 1 click in DaVinci Resolve / Final Cut!).

### Redundant Dual-Path Audio Architecture

Configure your DJI Mic 2 settings inside the Pocket 3 `Wireless Mic` menu so **zero human error can ever ruin a take**:

```html preview title="Redundant Dual-Path Audio Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Redundant Dual-Path Audio Architecture</title>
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
      max-width: 1164px;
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
    svg { display: block; width: 100%; min-width: 1164px; }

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
    <h1>Redundant Dual-Path Audio Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1164 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-wireless-audio-lighting-and-acces-0-title 03-wireless-audio-lighting-and-acces-0-desc">
        <title id="03-wireless-audio-lighting-and-acces-0-title">Redundant Dual-Path Audio Architecture</title>
        <desc id="03-wireless-audio-lighting-and-acces-0-desc">Architecture diagram for Redundant Dual-Path Audio Architecture illustrating relationships across Speaker Voice (15cm Collar Distance), DJI Mic 2 Transmitter (MEMS Capsule + Wind Muff), 32-Bit Float Backup WAV (Unclippab</desc>
        <defs>
          <pattern id="03-wireless-audio-lighting-and-acces-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-wireless-audio-lighting-and-acces-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-wireless-audio-lighting-and-acces-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-wireless-audio-lighting-and-acces-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-wireless-audio-lighting-and-acces-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-wireless-audio-lighting-and-acces-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 208,146 H 228 V 150 H 300" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-wireless-audio-lighting-and-acces-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 488,139 H 500 Q 508,139 508,131 V 98 Q 508,90 516,90 H 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-wireless-audio-lighting-and-acces-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,161 H 516 Q 524,161 524,169 V 190 Q 524,198 532,198 H 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-wireless-audio-lighting-and-acces-0-arrow)"/>
        <path class="dd-line-muted" d="M 756,187 H 796 Q 804,187 804,179 V 106 Q 804,98 812,98 H 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-wireless-audio-lighting-and-acces-0-arrow)"/>
        <path class="dd-line-muted" d="M 756,209 H 817 Q 820,209 820,206 V 205 Q 820,202 823,202 H 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-wireless-audio-lighting-and-acces-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 208,146 H 228 V 150 H 300"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Speaker Voice">
          <rect class="dd-mask" x="48" y="112" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="112" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="128" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Speaker Voice</text>
          <text class="dd-txt-muted" x="128" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(15cm Collar Distance)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: DJI Mic 2 Transmitter">
          <rect class="dd-mask" x="300" y="112" width="188" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="300" y="112" width="188" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="308" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="324" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="394" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DJI Mic 2 Transmitter</text>
          <text class="dd-txt-muted" x="394" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(MEMS Capsule + Wind Muff)</text>
          <text class="dd-wm-accent" x="480" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 32-Bit Float Backup WAV, Osmo Pocket 3">
          <rect class="dd-mask" x="580" y="56" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="580" y="56" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="588" y="62" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="602" y="71" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="682" y="93" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">32-Bit Float Backup WAV</text>
          <text class="dd-txt-muted" x="682" y="111" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Unclippable up to 120 dB SPL)</text>
          <rect class="dd-mask" x="604" y="160" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="604" y="160" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="612" y="166" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="626" y="175" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="680" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Osmo Pocket 3</text>
          <text class="dd-txt-muted" x="680" y="219" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Internal Receiver</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Left Channel: Main Track, Right Channel: Safety Track">
          <rect class="dd-mask" x="884" y="64" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="884" y="64" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="892" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="906" y="79" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="990" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Left Channel: Main Track</text>
          <text class="dd-txt-muted" x="990" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(48kHz 24-Bit at 0dB Gain)</text>
          <rect class="dd-mask" x="876" y="168" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="876" y="168" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="884" y="174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="898" y="183" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="992" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Right Channel: Safety Track</text>
          <text class="dd-txt-muted" x="992" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(48kHz 24-Bit at -6dB Pad)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1124" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Exact `Wireless Mic` Menu Configuration on Pocket 3

| Menu Parameter | Recommended Value | Why This Setting Saves Shots |
| :--- | :--- | :--- |
| **Audio-to-Video Sync / Auto Record** | **ON** | Every time you hit Record on Pocket 3, the Mic 2 TX automatically writes a redundant backup `.WAV` file onto its internal `8 GB` memory (`14 hours` capacity)! |
| **32-Bit Float Recording** | **ON** | Uses IEEE 754 floating-point encoding on internal `.WAV` backups—even if someone screams or laughs right into the mic, pulling gain down `-12 dB` in post restores a 100% clean, unclipped waveform! |
| **Backup Audio Track (`-6 dB` Safety)** | **ON** (or Built-in Mic Backup ON) | Writes a `-6 dB` padded safety channel (or ambient stereo room track on the Pocket 3's internal 3 mics!) so you have both close-mic voice and stereo street ambience! |
| **Transmitter Gain** | **`-3 dB` to `0 dB`** | Keeps normal conversational peaks sitting safely around `-12 dBFS` to `-8 dBFS` on the Pocket 3 meter |
| **Low Cut (`150 Hz`)** | **ON** outdoors / transit; **OFF** quiet home | Cuts rumble below `150 Hz` from subways, AC vents, and wind; turn OFF in quiet bedrooms to preserve chest resonance |
| **Noise Cancelling** | **OFF** default; **Basic** in loud crowds | Toggle via **single-press on the Mic 2 Power button** (LED turns yellow-amber). Use `Basic` in noisy streets/trains; avoid `Strong` unless next to jet/construction noise, as heavy DSP gating introduces metallic vocal artifacts |
| **TX LED Indicator** | **OFF** | Hides glowing lights on your collar so strangers never stare at your chest |
| **Vibration Notification** | **ON** | Gives a discreet haptic buzz on your collarbone when recording or noise-cancelling toggles (since LEDs are hidden!) |

> **Why `32-Bit Float` Is Not Magic Above `120 dB SPL`**: `32-bit float` eliminates **ADC digital clipping** inside the recorder electronics, *not* physical diaphragm overload of the microphone capsule (`120 dB SPL` limit). Never blow compressed air directly into the grille, and always mount the wind muff outdoors!

---

## 3. Invisible Collar Mounting & Wind Protection

How you clip a wireless transmitter separates clean documentary visuals from amateur clutter.

1. **Defeat "T-Shirt Collar Droop"**: Clipping a `28g` rectangular transmitter sideways onto a thin summer cotton t-shirt pulls your neckline down in an awkward V-sag. Instead:
   - Place the **transmitter body *inside* your shirt** against your sternum (`15–18 cm` below your chin, capsule grille facing *upward* toward your mouth), and snap the **small square clip magnet on the *outside***—or hide both behind a button-down shirt placket!
   - If wearing a thick sweater, hoodie, or jacket lapel, clip normally with the DJI logo facing *inward* against the fabric so only a tiny matte-black tab is visible.
2. **Prevent Beard & Fabric Rustle**: Ensure your chin or stiff jacket zipper does not rub across the top mesh grille when turning your head left and right. Leave `1 cm` of air clearance above the capsule.
3. **Mandatory Outdoor Wind Muff Rule**: Human ears ignore a `12 km/h` gentle breeze; an unshielded omnidirectional MEMS port turns that exact breeze into `80 Hz` thunder that ruins even 32-bit float files. **Leave the furry twist-lock wind muff attached inside your sling bag whenever shooting outdoors**, snapping it off only when indoors on camera.

---

## 4. Optical Filtration: Magnetic VND & Black Pro-Mist Filters

Small fixed-aperture cameras (`f/2.0` on Pocket 3, `f/1.78` on iPhone Pro) suffer from one unavoidable law of physics: **they have no mechanical iris blades to stop down to `f/8` or `f/11` in bright sunlight**.

Without a Neutral Density ("sunglasses for your lens") filter on a sunny afternoon:
- At `ISO 50` and `f/2.0`, proper exposure requires a shutter speed around **`1/2500s` to `1/4000s`**.
- Every walking step, ocean wave, bicycle spoke, and hand gesture freezes with zero motion blur—producing harsh, hyper-real "soap opera / security camera" cadence, and triggering nasty rolling-shutter jello on fast pans.

### Neutral Density Stop Reduction Math

An ND filter's optical factor reduces incoming photon flux by $2^N$, where $N$ is the number of exposure stops:

$$N = \log_2(\text{ND Factor}), \qquad T_{\text{new}} = T_{\text{unfiltered}} \times \text{ND Factor}$$

Use this field lookup chart to hit your `180-degree` cinematic shutter (`1/48s` or `1/50s` at `24fps`; `1/60s` at `30fps`) at `ISO 50`:

| Lighting Condition | Unfiltered Shutter at `f/2.0, ISO 50` | Required ND Filter (`Stops`) | Resulting Cinematic Shutter |
| :--- | :--- | :--- | :--- |
| **Night / Dim Cafe / Indoor** | `1/30s` to `1/60s` (`ISO 400–3200`) | **None (`Remove ND immediately!`)** | `1/50s` |
| **Deep Overcast / Blue Hour / Forest Canopy** | `1/200s` to `1/400s` | **ND4 to ND8** (`2–3 Stops`) | `1/50s` |
| **Open Shade / Hazy Bright Day / Golden Hour** | `1/800s` | **ND16** (`4 Stops`, $16\times$) | `1/50s` |
| **Direct Clear Midday Sunlight** | `1/1600s` to `1/3200s` | **ND32 to ND64** (`5–6 Stops`, $32\times\text{ to }64\times$) | `1/50s` |
| **Snowfield / Tropical White Sand Beach / Glare** | `1/5000s+` | **ND128 to ND256** (`7–8 Stops`) | `1/50s` |

### Choosing the Right Magnetic Filters for Pocket 3 & iPhone

1. **Magnetic Variable ND (`VND 2–5 Stop` / `ND4–ND32`) — Your #1 Everyday Filter**:
   - Snaps onto the Pocket 3 gimbal face magnetically in `0.5 seconds`. Instead of swapping three tiny glass chips with greasy fingertips when walking from a shady alley into a sunlit plaza, you simply rotate the hard-stopped gold outer ring from `2` to `5` stops!
   - **Hard-Stop VND Only**: Buy only **hard-stopped** VNDs (`2–5 stops` and `6–9 stops` split across two filters—e.g., Freewell, K&F Concept, or Neewer slim magnetic series). Cheap `ND2-ND400` all-in-one VNDs rotate past `90 degrees` of cross-polarization, stamping a giant purple **`X` shadow** across `20mm` wide skies!
2. **`1/4` or `1/8` Black Mist (Diffusion) Filter — The Anti-Digital Secret**:
   - Microscopic black specks suspended inside optical glass scatter a tiny fraction of specular highlight energy into adjacent shadow regions (**halation bloom**) while softening harsh digital micro-contrast on skin pores.
   - **Strength Guide**:
     - **`1/8` Black Mist**: Ultra-subtle; safe to leave on 24/7 day and night without milky daytime flare.
     - **`1/4` Black Mist**: Classic filmic glow around cafe Edison bulbs, rainy night streetlamps, and backlit hair; pairs extraordinarily well with `D-Log M` and `Apple Log`.
     - **`1/2` or `1` Black Mist**: Too heavy for a `20mm` lens—turns daylight skies hazy gray. Skip.
   - *Combo Tip*: Many manufacturers offer a **2-in-1 Magnetic `VND (2–5 Stop) + 1/4 Black Mist`**, giving both shutter control and highlight bloom in one glass mount (just remember to pop thick combo filters off before powering down the Pocket 3 so the gimbal parks flush!).

---

## 5. Natural Light Shaping & Pocket Fill Lighting

Before buying any LED light, learn to **position yourself relative to existing light**—a USD 0 habit that outperforms USD 500 lighting kits in daily life:

1. **The 45-Degree Cafe Window Rule**: Never sit *with your back* to a bright daytime window (turns your face into a dark silhouette or forces blown-out white windows behind you). Sit **sideways or 45 degrees facing the window**: soft diffused sky light wraps across one cheek into a natural triangle on the shadow cheek (**Rembrandt lighting**), while the dark interior wall behind you gives rich depth contrast!
2. **Kill Overhead "Raccoon-Eye" Ceiling Downlights**: In hotel rooms, Airbnb kitchens, and home offices, overhead recessed ceiling spots cast harsh black bags directly under your eyebrows and nose. **Switch overhead ceiling lights OFF**, and turn ON table lamps, floor lamps, or range-hood lights positioned near eye level.
3. **The Pocket Bi-Color LED Fill (`CRI 96+`)**:
   - Carry one credit-card-sized bi-color LED light with a snap-on **silicone diffusion dome** (e.g., Zhiyun Fiveray M20C, Aputure MC Pro, or Ulanzi Mini Cube—around `70g` to `140g`).
   - **Never blast `5600K` white light at `100%` into your face in a cozy `2900K` candlelit restaurant**—you will blind neighboring tables and turn your face ghostly blue! Dial the LED down to **`2700K–3000K` at `5% to 12%` brightness**, held `45 degrees` off-axis at arm's length just to put a gentle catchlight in your eyes and lift under-eye shadows by 1 stop.

---

## 6. Psychology & Etiquette: Filming Naturally in Public Without Awkwardness

Technical camera settings are easy; **overcoming the internal cringe of holding a camera in public at age 32** is what actually stops most thoughtful people from making vlogs or recording life memories.

### Defeating the "Spotlight Effect" (Cognitive Psychology Reality)

Social psychologists Thomas Gilovich and Kenneth Savitsky demonstrated the **Spotlight Effect**: humans consistently overestimate the percentage of strangers noticing them by **`300% to 500%`**. In any bustling city cafe, subway platform, or market:
- **95% of passersby are staring at their own smartphones** or lost in personal errands.
- The remaining **5% glance for `0.8 seconds`** purely out of peripheral motion reflex—checking *"Is this person blocking my path, filming ME without consent, or being loud and obnoxious?"*—and immediately look away when the answer is *no*.

People do not stare at cameras; **people stare at nervous, furtive, or performative behavior** (holding a tripod stick stiffly at full arm extension while shouting *"HEY GUYS WELCOME BACK!"*).

### Public Environment Sensitivity & Stealth Protocol

```html preview title="Public Environment Sensitivity & Stealth Protocol"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Public Environment Sensitivity &amp; Stealth Protocol</title>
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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>Public Environment Sensitivity &amp; Stealth Protocol</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 492" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-wireless-audio-lighting-and-acces-1-title 03-wireless-audio-lighting-and-acces-1-desc">
        <title id="03-wireless-audio-lighting-and-acces-1-title">Public Environment Sensitivity &amp; Stealth Protocol</title>
        <desc id="03-wireless-audio-lighting-and-acces-1-desc">Architecture diagram for Public Environment Sensitivity &amp; Stealth Protocol illustrating relationships across Entering a Public Space (Cafe, Street, Transit, Shop), Check Legal and Cultural Sensitivity First, Cameras Stay</desc>
        <defs>
          <pattern id="03-wireless-audio-lighting-and-acces-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-wireless-audio-lighting-and-acces-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-wireless-audio-lighting-and-acces-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-wireless-audio-lighting-and-acces-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-wireless-audio-lighting-and-acces-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-wireless-audio-lighting-and-acces-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 478,108 V 128 H 482 V 172" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-wireless-audio-lighting-and-acces-1-arrow-accent)"/>
        <path class="dd-line-link" d="M 436,240 V 252 Q 436,260 428,260 H 218 Q 210,260 210,268 V 344" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-wireless-audio-lighting-and-acces-1-arrow-link)"/>
        <path class="dd-line-muted" d="M 486,240 V 268 Q 486,276 478,276 H 478 Q 470,276 470,284 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-wireless-audio-lighting-and-acces-1-arrow)"/>
        <path class="dd-line-muted" d="M 536,240 V 284 Q 536,292 544,292 H 732 Q 740,292 740,300 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-wireless-audio-lighting-and-acces-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 478,108 V 128 H 482 V 172"/>
        <rect class="dd-mask" x="273" y="267" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="323" y="276" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESTRICTED ZONE…</text>
        <rect class="dd-mask" x="478" y="300" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="526" y="309" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUIET INTIMATE…</text>
        <rect class="dd-mask" x="588" y="273" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="638" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BUSTLING OPEN P…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Entering a Public Space">
          <rect class="dd-mask" x="376" y="48" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="48" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Entering a Public Space</text>
          <text class="dd-txt-muted" x="478" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cafe, Street, Transit, Shop)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Check Legal and Cultural">
          <rect class="dd-mask" x="376" y="172" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="172" width="212" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="178" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="404" y="187" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="482" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check Legal and Cultural</text>
          <text class="dd-txt-muted" x="482" y="227" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sensitivity First</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Cameras Stay in Bag 100%, Stealth Tabletop Protocol:, Natural Flow Prot">
          <rect class="dd-mask" x="104" y="344" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="104" y="344" width="212" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="210" y="370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cameras Stay in Bag 100%</text>
          <text class="dd-txt-muted" x="210" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Respect Privacy Above Any Shot</text>
          <rect class="dd-mask" x="356" y="336" width="228" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="336" width="228" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stealth Tabletop Protocol:</text>
          <text class="dd-txt-muted" x="470" y="380" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Step 1: Ask Staff Quick 5s</text>
          <text class="dd-txt-muted" x="470" y="393" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Permission if Small Shop · Step 2…</text>
          <rect class="dd-mask" x="624" y="336" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="336" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="740" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Natural Flow Protocol:</text>
          <text class="dd-txt-muted" x="740" y="380" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Step 1: Hold Pocket 3 Low at Sternum</text>
          <text class="dd-txt-muted" x="740" y="393" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/ Waist · Step 2: Glance at Road, No…</text>
        </g>
        <line class="dd-rule" x1="40" y1="440" x2="920" y2="440" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="456" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="468" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="468" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="468" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Six Concrete Field Habits That Eliminate Awkwardness Overnight

1. **Drop the Camera from Eye Level Down to Sternum Level**:
   - Holding any camera straight out at eye level signals *"Everybody watch out, I am filming!"*
   - Holding the palm-sized Pocket 3 loosely near your **chest or sternum (`Tilt` angled slightly up by `10 degrees` toward your face, or straight ahead for B-roll)** looks virtually identical to holding an iced coffee or power bank. Strangers barely register it exists.
2. **Frame Walls, Windows, and Foliage Behind You (Protect Strangers' Privacy)**:
   - In restaurants or cafes, choose a **corner seat or wall booth facing inward/sideways** so the background behind your shoulders is brick, plants, bookshelves, or your own table—never an unconsenting stranger chewing lunch `1.5 meters` behind your ear! Not only is this respectful (and legally critical in privacy-conscious countries like **Japan, Germany, and France**), it also makes your composition 10x cleaner.
3. **Talk *To One Close Friend*, Never *At an Imaginary Crowd***:
   - The "fake YouTuber voice" feels embarrassing because it *is* unnatural. Imagine you are recording a calm voice-memo postcard for your best friend or your 60-year-old future self. With DJI Mic 2 `15 cm` from your mouth, a relaxed library-volume voice cuts cleanly through ambient noise.
4. **The 5-Second Polite Nod to Shopkeepers & Baristas**:
   - In independent coffee roasters, ramen counters, or craft workshops, simply smile, hold up the tiny Pocket 3, and ask: *"Your coffee setup looks awesome—do you mind if I grab a quick 5-second clip of the pour? No faces!"* (`"すみません、手元だけ少し撮ってもいいですか？"` in Japan).
   - **9 times out of 10**, artisans light up with pride, slow down their pour for you, and give you hero shots you could never sneakily steal!
5. **Shoot Short `5-Second` Intentional Clips, Not 20-Minute Continuous Streams**:
   - Nobody notices someone taking 5 seconds to capture steaming dumplings arriving at the table and immediately setting the camera down to eat. Everybody gets exhausted by someone holding a camera up for 15 minutes straight while the food goes cold.
6. **Look Into the Physical Lens Barrel, Not the Tiny OLED Screen**:
   - When speaking to camera, looking down at your own image on the `2-inch` screen makes your eyes appear downcast and disconnected in the final edit—and triggers self-judgment while speaking. Glance at the screen for `1 second` to verify framing, then lock eyes directly with the tiny round glass lens like a friend's eyes.

---

## 7. Buy-Once Accessory Matrix (Skip the Junk Drawer)

Camera brands profit endlessly from selling bulky aluminum cages, suction rigs, and plastic adapters that turn a 179g pocket camera back into an annoying 900g contraption. Buy **only** Tier 1 essentials first; add Tier 2 only after 10+ shoots prove a genuine bottleneck.

| Tier | Accessory | Approx. Cost | Verdict & Specific Buying Guidance |
| :--- | :--- | :--- | :--- |
| **Tier 1: Essential** | **Pocket 3 Creator Combo** (includes Mic 2 TX, Battery Handle, Mini Tripod, Wide Lens, Bag) | Included (~USD 670 kit) | Saves ~USD 180 vs buying DJI Mic 2 + Battery Handle piecemeal; the Battery Handle also gives proper full-hand grip ergonomics |
| **Tier 1: Essential** | **256GB UHS-I U3 V30 A2 microSD** (x2 cards) | USD 22 to 30 each | `256GB` holds ~`4.2 hours` of `4K30 10-bit`; carry one card inside camera + one spare in wallet |
| **Tier 1: Essential** | **Magnetic Hard-Stop `VND 2–5 Stop` (`ND4–ND32`)** (or `VND + 1/4 Mist`) | USD 35 to 60 | Mandatory for `1/48s`–`1/60s` motion blur outdoors in daylight |
| **Tier 1: Essential** | **Magnetic `1/4` or `1/8` Black Mist Filter** | USD 20 to 35 | Leave on for evening streets, cafes, and portraits to soften digital highlight edges |
| **Tier 2: High Value** | **MagSafe Filter Mount + `58mm/67mm` VND for iPhone Pro** | USD 45 to 75 | Unlocks true `1/48s` manual shutter outdoors in Blackmagic Camera on `24mm`/`35mm`/`120mm` |
| **Tier 2: High Value** | **MagSafe M.2 2230 NVMe SSD (`1TB`) + U-Bend `10Gbps` Cable** | USD 95 to 140 | Needed *only* if shooting heavy `4K60` ProRes Apple Log or instant multi-day travel backups |
| **Tier 2: High Value** | **Ultra-Mini Magnetic Pocket Tripod / Backpack Strap Mount** | USD 20 to 35 | Great for hands-free hiking POV or ultra-stable tabletop `ActiveTrack` angles |
| **Tier 3: Trap (Skip)** | **Heavy Aluminum Pocket 3 Cages & Dual-Handle Gimbal Rings** | USD 60 to 150 | **Defeats the entire stealth & pocketability thesis** of owning a Pocket 3! |
| **Tier 3: Trap (Skip)** | **Z-Axis Spring Bounce Arms** | USD 80 to 130 | Bulky, looks ridiculous in cafes, and completely unnecessary once you spend 15 minutes practicing the heel-to-toe Ninja Walk |
| **Tier 3: Trap (Skip)** | **Clip-On Glass Smartphone Telephoto / Anamorphic Lenses** | USD 100 to 250 | Degrades corner sharpness, blocks LiDAR/neighboring lenses, and takes 45 seconds to align when native `35mm` + `120mm` optical lenses are already built in! |

---

## Final Field Readiness Checklist (30 Seconds Before Leaving Home)

1. **Power**: Pocket 3 internal battery + Battery Handle `> 80%`; DJI Mic 2 TX `> 80%`; iPhone Pro charged.
2. **Storage**: Pocket 3 microSD verified with `> 60 GB` free; iPhone internal storage `> 30 GB` free.
3. **Optics**: Both lenses wiped once horizontally with a dry microfiber cloth; `VND 2–5 Stop` + `1/4 Black Mist` snapped into the Pocket 3 cover slots.
4. **Audio**: DJI Mic 2 wind muff attached in pocket; `Auto Record` + `32-Bit Float` verified **ON**; TX LED **OFF**.
5. **Mindset**: Capture **five to eight intentional 5-second visual memories** of each chapter of your day, put the gear back in your pocket, and fully live the life in front of you.
