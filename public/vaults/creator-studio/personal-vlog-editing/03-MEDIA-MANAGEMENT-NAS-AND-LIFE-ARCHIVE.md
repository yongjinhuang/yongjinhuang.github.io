# Bulletproof 3-2-1 Media Backup, NAS Setup & 30-Year Memory Archiving

Capturing and editing personal films is only half the craft. Without a disciplined storage architecture, video creators inevitably hit the same wall within 18 months: a MacBook internal SSD choking at `98%` full, four unlabeled portable drives scattered across desk drawers, duplicate `IMG_4821.MOV` files in three folders, and the quiet terror that a single dropped drive or SSD controller failure could erase five years of irreplaceable family memories.

As a software engineer, you already know how to design durable distributed systems. Applying those exact principles—**tiered storage, cryptographic checksums, open file formats, and automated offsite replication**—lets you build a zero-stress **30-year personal memory archive** that takes less than 10 minutes of maintenance per month.

---

## 1. Why Consumer Cloud Photo Libraries Break Under 4K Video

Services like iCloud Photos and Google Photos are convenient for casual smartphone JPEG snapshots, **not** structured multi-camera filmmaking:

1. **Opaque Database Lock-In**: Footage from your DJI Osmo Pocket 3, DJI Mic 2 `.wav` backups, LUTs, and DaVinci Resolve timelines do not live cleanly inside Apple's `Photos Library.photoslibrary` package.
2. **Eviction Throttling**: "Optimize Mac Storage" silently evicts heavy `4K` `.mov` originals to the cloud, forcing painful re-downloads mid-edit.
3. **Sync Is Not Backup**: Delete a folder accidentally on one synced laptop and cloud sync faithfully propagates that deletion everywhere within seconds.

### The 3-2-1-1-0 Durability Standard

Design your life archive around the modern **3-2-1-1-0** durability contract:

- **3 Copies of Every Memory**: Primary working/warm copy + secondary local array copy + remote offsite copy.
- **2 Different Storage Media**: Solid-state NVMe flash (for high-IOPS editing) + enterprise **CMR** spinning magnetic disks (for high-capacity, bit-rot-scrubbed longevity).
- **1 Offsite Copy**: Client-side encrypted cloud object storage (`Backblaze B2` or `AWS S3 Glacier Deep Archive`) or a cold drive stored at a relative's home in another building/city.
- **1 Immutable / Versioned Layer**: Read-only Btrfs/ZFS snapshots so accidental `rm -rf` or ransomware cannot wipe historical files.
- **0 Unverified Backups**: Automated monthly checksum scrubbing + an annual 5-minute test restore.

```html preview title="The 3-2-1-1-0 Durability Standard"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The 3-2-1-1-0 Durability Standard</title>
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
      max-width: 1364px;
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
    svg { display: block; width: 100%; min-width: 1364px; }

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
    <h1>The 3-2-1-1-0 Durability Standard</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1364 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-media-management-nas-and-life-arc-0-title 03-media-management-nas-and-life-arc-0-desc">
        <title id="03-media-management-nas-and-life-arc-0-title">The 3-2-1-1-0 Durability Standard</title>
        <desc id="03-media-management-nas-and-life-arc-0-desc">Architecture diagram for The 3-2-1-1-0 Durability Standard illustrating relationships across Osmo Pocket 3 microSD V30, iPhone Pro Internal / MagSafe SSD, 2TB - 4TB USB4 / 10Gbps SSD Formatted APFS (Active Projects) Spee</desc>
        <defs>
          <pattern id="03-media-management-nas-and-life-arc-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-media-management-nas-and-life-arc-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-media-management-nas-and-life-arc-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-media-management-nas-and-life-arc-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-media-management-nas-and-life-arc-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-media-management-nas-and-life-arc-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="68" width="192" height="216" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="72" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="110" y="81" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">FIELD CAPTURE</text>
        <rect class="dd-zone" x="348" y="112" width="264" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="116" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="125" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">TIER 1: HOT WORKING S…</text>
        <rect class="dd-zone" x="712" y="112" width="264" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="724" y="116" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="790" y="125" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">TIER 2: WARM HOME NAS…</text>
        <rect class="dd-zone" x="1076" y="52" width="248" height="248" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="1088" y="56" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1152" y="65" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">TIER 3: COLD OFFSITE…</text>
        <path class="dd-line-accent" d="M 228,130 H 260 Q 268,130 268,138 V 162 Q 268,170 276,170 H 364" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-media-management-nas-and-life-arc-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 232,234 H 276 Q 284,234 284,226 V 202 Q 284,194 292,194 H 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-0-arrow)"/>
        <path class="dd-line-muted" d="M 596,174 H 628 Q 632,174 632,170 V 170 Q 632,166 636,166 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-0-arrow)"/>
        <path class="dd-line-muted" d="M 596,198 H 644 Q 648,198 648,194 V 194 Q 648,190 652,190 H 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-0-arrow)"/>
        <path class="dd-line-muted" d="M 960,178 H 988 Q 996,178 996,170 V 142 Q 996,134 1004,134 H 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-0-arrow)"/>
        <path class="dd-line-muted" d="M 960,202 H 1004 Q 1012,202 1012,210 V 242 Q 1012,250 1020,250 H 1092" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 228,130 H 260 Q 268,130 268,138 V 162 Q 268,170 276,170 H 364"/>
        <rect class="dd-mask" x="254" y="151" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="304" y="160" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VERIFIED CHECKS…</text>
        <rect class="dd-mask" x="618" y="147" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="668" y="156" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">IMMEDIATE PRE-E…</text>
        <rect class="dd-mask" x="986" y="115" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1036" y="124" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTOMATED NIGHT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Osmo Pocket 3, iPhone Pro">
          <rect class="dd-mask" x="76" y="96" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="76" y="96" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="84" y="102" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="98" y="111" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="152" y="133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Osmo Pocket 3</text>
          <text class="dd-txt-muted" x="152" y="151" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">microSD V30</text>
          <rect class="dd-mask" x="72" y="200" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="200" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="206" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="215" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="152" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">iPhone Pro</text>
          <text class="dd-txt-muted" x="152" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Internal / MagSafe SSD</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2TB - 4TB USB4 / 10Gbps SSD">
          <rect class="dd-mask" x="364" y="140" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="140" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="146" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="155" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="179" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2TB - 4TB USB4 / 10Gbps SSD</text>
          <text class="dd-txt-muted" x="480" y="197" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Formatted APFS (Active Projects) ·</text>
          <text class="dd-txt-muted" x="480" y="210" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Speed: 1,000 - 3,000 MB/s</text>
          <text class="dd-wm-accent" x="588" y="218" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 4-Bay NAS (Btrfs / ZFS)">
          <rect class="dd-mask" x="728" y="140" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="728" y="140" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="736" y="146" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="750" y="155" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="844" y="179" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4-Bay NAS (Btrfs / ZFS)</text>
          <text class="dd-txt-muted" x="844" y="197" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Enterprise CMR HDDs in SHR-1 /</text>
          <text class="dd-txt-muted" x="844" y="210" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">RAID-Z1 · Monthly Scrub + 14-Day Sna…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Encrypted Cloud Backup (AES-256), Semi-Annual Cold Bare HDD">
          <rect class="dd-mask" x="1100" y="80" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1100" y="80" width="204" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1108" y="86" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1126" y="95" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="1202" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Encrypted Cloud Backup</text>
          <text class="dd-txt-ink" x="1202" y="134" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(AES-256)</text>
          <text class="dd-txt-muted" x="1202" y="152" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Backblaze B2 / S3 Glacier Deep</text>
          <text class="dd-txt-muted" x="1202" y="165" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Archive</text>
          <rect class="dd-mask" x="1092" y="216" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1092" y="216" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1100" y="222" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1118" y="231" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="1200" y="253" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Semi-Annual Cold Bare HDD</text>
          <text class="dd-txt-muted" x="1200" y="271" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stored at Parents&#x27; Home / Office</text>
        </g>
        <line class="dd-rule" x1="40" y1="368" x2="1324" y2="368" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="384" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="396" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="396" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="396" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## 2. Storage Capacity Math & Codec Economics

Before buying drives, run the exact bitrate math. Video storage footprint is governed by:

$$\text{Storage (GB per hour)} = \frac{\text{Bitrate (Mbps)} \times 3600\text{ s}}{8\text{ bits/byte} \times 1024\text{ MB/GB}} \approx \text{Bitrate (Mbps)} \times 0.4395$$

| Camera & Recording Mode | Typical Bitrate | Footprint per Hour | 30-Min Weekend Raw | Verdict for Personal Vlogging |
| :--- | :--- | :--- | :--- | :--- |
| **Pocket 3 — `4K30` 10-bit D-Log M (HEVC)** | `~90 Mbps` | `~39.6 GB / hr` | `~19.8 GB` | **Sweet Spot** — crisp 10-bit color, manageable size |
| **Pocket 3 — `4K60` 10-bit D-Log M (HEVC)** | `~130 Mbps` | `~57.1 GB / hr` | `~28.6 GB` | Great for intentional `40%–50%` slow-motion B-roll |
| **iPhone Pro — `4K30` Apple Log (HEVC)** *(Blackmagic App)* | `~65 Mbps` | `~28.6 GB / hr` | `~14.3 GB` | **Sweet Spot** — full Apple Log latitude at 1/6th ProRes size |
| **iPhone Pro — `4K30` ProRes 422 LT (Apple Log)** | `~410 Mbps` | `~180.2 GB / hr` | `~90.1 GB` | Use only for short, high-grade Hero commercials/interviews |
| **iPhone Pro — `4K60` ProRes 422 HQ (Apple Log)** | `~1,800 Mbps` | **`~791.0 GB / hr`** | **`~395.5 GB`** | **Storage Trap** — avoid for everyday life vlogging |
| **Finished `4K30` Master Export (10-bit HEVC)** | `45 Mbps` | `~19.8 GB / hr` | `~2.0 GB` *(6-min film)* | Tiny permanent footprint with pristine visual fidelity |

### 10-Year Storage Projection (Why Smart Pruning Changes Everything)

Suppose you shoot **24 weekend vlogs per year** (`20 GB` raw each) plus **two 7-day international trips** (`200 GB` raw each):
- **Unpruned Raw Hoarding**: `~880 GB` to `1.5 TB / year` $\implies$ `10 to 15 TB` over a decade.
- **Pruned Archive (Finished Masters + Clean Masters + Top 20% Selects)**: `~220 to 350 GB / year` $\implies$ **only `2.5 to 3.5 TB` for an entire decade of your thirties!**

---

## 3. Post-Shoot Ingest Checklist (Zero Lost Cards)

The highest-risk window in filmmaking is the **24 hours between finishing a shoot and verifying two independent copies**. Follow this invariant protocol every time you come home:

1. **Use Fast Physical Interfaces**:
   - **microSD**: Use `UHS-I V30 / A2` cards (`256 GB` or `512 GB` SanDisk Extreme Pro or Samsung PRO Plus) paired with a high-speed USB-C card reader (`170–200 MB/s`). Buy two `256 GB` cards rather than one giant `1 TB` card to halve blast radius if a card ever fails.
   - **iPhone Pro**: Connect via a **true USB 3.2 Gen 2 (`10 Gbps`) USB-C cable** (not the braided USB 2.0 `480 Mbps` charging-only cable shipped inside the iPhone box, which bottlenecks transfers at `38 MB/s` instead of `700+ MB/s`). Even faster: plug your NVMe working SSD directly into the iPhone's USB-C port and move files inside the iOS Files app or record straight to SSD via Blackmagic Camera.
2. **Copy with Checksum Verification (Never `Cut & Paste`)**:
   - Never `Cmd+X` / move files off an `exFAT` SD card—if the reader disconnects mid-move, `exFAT`'s single non-journaled allocation table can corrupt both source and destination.
   - Use a verified copy command in Terminal (macOS/Linux) or a checksum offload utility (`OffShoot` / `FreeFileSync`):

```bash
# Verified checksum ingest from SD card to Working NVMe SSD + NAS staging
rsync -avhP --checksum \
  "/Volumes/OSMO_SD/DCIM/100MEDIA/" \
  "/Volumes/VlogWorkSSD/2026/2026-11-28_Home_BraisedPorkVlog/01_Footage/A_Pocket3/"
```

3. **Spot-Check 3 Clips**: Open the **first**, **middle**, and **last** clip from the destination SSD in QuickTime (`Spacebar`) to confirm clean video and audio playback.
4. **Sync Copy #2 to NAS Before Wiping Media**: Run a quick sync of the project folder to your NAS (`00_Ingest_Active/`). Only when the footage exists on **both** your NVMe SSD and your NAS may you format the microSD card.
5. **Always Format Inside the Camera Menu**: Never delete files from an SD card using macOS Finder (`Move to Trash`). macOS moves files into a hidden `.Trashes` directory on the card—leaving the card `99%` full when placed back in your Osmo Pocket 3! Always format via *Osmo Pocket 3 -> Settings -> Format SD Card*.

---

## 4. The 30-Year Self-Describing Folder Taxonomy

Proprietary catalog databases (`Lightroom`, `Final Cut Bundles`, cloud albums) come and go every decade. **Hierarchical POSIX directories named with `ISO-8601` dates (`YYYY-MM-DD`) will still sort chronologically on every operating system in 2056.**

Use clean ASCII or standard UTF-8 characters without slashes, colons, or leading spaces:

```text
LifeArchive/
├── 2026/
│   ├── _00_2026_Annual_Vault_Selects/          # Drop 10s favorite clips here all year!
│   ├── 2026-04-12_Hangzhou_SpringWestLake/
│   │   ├── 01_Footage/
│   │   │   ├── A_Pocket3/                      # DJI_20260412_142015_001.MP4
│   │   │   ├── B_iPhone/                       # Apple Log / HEVC clips
│   │   │   └── C_Audio/                        # DJI Mic 2 32-bit float .WAV + Voiceover
│   │   ├── 02_Assets/                          # Track music used, LUTs, map graphics
│   │   ├── 03_Project/                         # DaVinci Resolve .drp export + timelines
│   │   └── 04_Exports/
│   │       ├── 2026-04-12_WestLake_Master_4K.mp4
│   │       ├── 2026-04-12_WestLake_CleanMaster_Textless.mp4
│   │       └── 2026-04-12_WestLake_Share_1080p.mp4
│   └── 2026-11-28_Home_BraisedPorkWeekend/
│       └── ...
└── _Shared_Creator_Kit/                        # Reusable across all projects
    ├── 01_LUTs/                                # Official DJI D-Log M & Apple Log LUTs
    ├── 02_Music_Crate/                         # Pre-curated 4-mood music folders
    ├── 03_SFX_Organic/                         # Subtle room tones & foley
    └── 04_Typography_Presets/                  # Fonts & Resolve/FCP title templates
```

---

## 5. Pruning Bloat Without Regret: The "Clean Master" Standard

Here is a painful mistake veterans discover 10 years too late:
- If you keep **every single shaky raw clip**, your NAS fills with terabytes of garbage you will never open again.
- Yet if you delete **all raw files** and keep **only your final YouTube `.mp4`**, every memory now has loud background music and burned-in subtitles permanently baked over your mother's voice or your travel footage—making it impossible to re-edit into a 40th-birthday film or family documentary later!

### The 3-Artifact Eternal Archive Protocol

Solve both problems permanently with a **3-minute post-edit habit** plus a **30-day cool-down prune**:

```html preview title="The 3-Artifact Eternal Archive Protocol"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The 3-Artifact Eternal Archive Protocol</title>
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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>The 3-Artifact Eternal Archive Protocol</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 920" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-media-management-nas-and-life-arc-1-title 03-media-management-nas-and-life-arc-1-desc">
        <title id="03-media-management-nas-and-life-arc-1-title">The 3-Artifact Eternal Archive Protocol</title>
        <desc id="03-media-management-nas-and-life-arc-1-desc">Architecture diagram for The 3-Artifact Eternal Archive Protocol illustrating relationships across Vlog Finished and Exported (Project sits on Working SSD), Export Two Permanent Masters: (1) Graded + Music + Subtitles (.</desc>
        <defs>
          <pattern id="03-media-management-nas-and-life-arc-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-media-management-nas-and-life-arc-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-media-management-nas-and-life-arc-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-media-management-nas-and-life-arc-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-media-management-nas-and-life-arc-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-media-management-nas-and-life-arc-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,108 V 125 Q 480,128 483,128 H 483 Q 486,128 486,131 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-1-arrow)"/>
        <path class="dd-line-muted" d="M 490,260 V 273 Q 490,280 483,280 H 483 Q 476,280 476,287 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-1-arrow)"/>
        <path class="dd-line-accent" d="M 472,396 V 416 H 468 V 460" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-media-management-nas-and-life-arc-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 448,528 V 540 Q 448,548 440,548 H 258 Q 250,548 250,556 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-1-arrow)"/>
        <path class="dd-line-muted" d="M 483,528 V 556 Q 483,564 491,564 H 496 Q 504,564 504,572 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-1-arrow)"/>
        <path class="dd-line-muted" d="M 518,528 V 572 Q 518,580 526,580 H 728 Q 736,580 736,588 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-1-arrow)"/>
        <path class="dd-line-muted" d="M 254,688 V 708 Q 254,716 262,716 H 434 Q 442,716 442,724 V 776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-1-arrow)"/>
        <path class="dd-line-muted" d="M 500,696 V 727 Q 500,732 505,732 H 505 Q 510,732 510,737 V 776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-media-management-nas-and-life-arc-1-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 472,396 V 416 H 468 V 460"/>
        <rect class="dd-mask" x="299" y="529" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="349" y="538" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UNCUT FAMILY TA…</text>
        <rect class="dd-mask" x="512" y="588" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="562" y="597" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USED TIMELINE B…</text>
        <rect class="dd-mask" x="585" y="561" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="627" y="570" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OUT-OF-FOCUS…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Vlog Finished and Exported">
          <rect class="dd-mask" x="368" y="48" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="48" width="224" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vlog Finished and Exported</text>
          <text class="dd-txt-muted" x="480" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Project sits on Working SSD)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Export Two Permanent Masters:">
          <rect class="dd-mask" x="368" y="172" width="228" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="172" width="228" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Export Two Permanent</text>
          <text class="dd-txt-ink" x="482" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Masters:</text>
          <text class="dd-txt-muted" x="482" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(1) Graded + Music + Subtitles</text>
          <text class="dd-txt-muted" x="482" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(.mp4) · (2) CLEAN MASTER: Graded +…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 30-Day Cool-Down Window">
          <rect class="dd-mask" x="364" y="324" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="324" width="232" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">30-Day Cool-Down Window</text>
          <text class="dd-txt-muted" x="480" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Keep full project on NAS temporarily</text>
          <text class="dd-txt-muted" x="480" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· in case you spot a typo</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 30 Days Later:">
          <rect class="dd-mask" x="404" y="460" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="460" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="466" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="475" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="497" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">30 Days Later:</text>
          <text class="dd-txt-muted" x="480" y="515" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Archive Trim</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Keep 100% Uncut Raw Clip, Resolve Media Management:, Delete Permanently">
          <rect class="dd-mask" x="144" y="632" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="144" y="632" width="212" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="250" y="664" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Keep 100% Uncut Raw Clip</text>
          <rect class="dd-mask" x="396" y="624" width="216" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="396" y="624" width="216" height="72" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="504" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Resolve Media Management:</text>
          <text class="dd-txt-muted" x="504" y="668" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Trim Used Clips + 2s Handles ·</text>
          <text class="dd-txt-muted" x="504" y="681" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Discards 75-85% raw bloat)</text>
          <rect class="dd-mask" x="652" y="632" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="652" y="632" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="736" y="664" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delete Permanently</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Move Clean Package + .drp">
          <rect class="dd-mask" x="372" y="776" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="776" width="216" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="802" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Move Clean Package + .drp</text>
          <text class="dd-txt-muted" x="480" y="820" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to Permanent YYYY NAS Folder</text>
        </g>
        <line class="dd-rule" x1="40" y1="868" x2="920" y2="868" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="884" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="896" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="150" y="896" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="896" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="385" y="896" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

1. **Artifact 1 — `Master_4K.mp4`**: Your finished, scored, subtitled film ready to watch on any TV, phone, or Jellyfin server.
2. **Artifact 2 — `CleanMaster_Textless.mp4` (Your Secret Time Capsule)**: Right after exporting your final vlog, **mute the Music track (`A4`), hide the Subtitle track, and hit Render one more time** (`3 minutes`). You now possess a color-graded, audio-leveled copy of every visual and spoken word with **zero burned-in text and zero music**. Twenty years from now, it cuts effortlessly into any future retrospective.
3. **Artifact 3 — Trimmed Selects + `.drp` Project File**:
   - In DaVinci Resolve, open *File -> Media Management -> Timelines -> Copy -> Used media and trim keeping `48` frame handles*. Resolve automatically copies **only the exact 5-second slices used in your edit (plus 2 seconds of safety padding)** and drops your project folder size from `32 GB` down to `5 GB`!
   - Also export a tiny `.drp` (`DaVinci Resolve Project` file, `~5 MB`) into `03_Project/` so your timeline cuts remain documented outside Resolve's local database.

### Optional: Compressing Bloated ProRes Clips to Visually Lossless 10-bit HEVC

If you accidentally shot `150 GB` of iPhone ProRes 422 HQ that you want to preserve without buying extra hard drives, Apple Silicon's hardware `VideoToolbox` encoder shrinks ProRes by **`85% to 90%`** into `10-bit HEVC` while preserving creation timestamps and GPS location tags:

```bash
# Convert heavy ProRes .MOV to archival 10-bit HEVC on Apple Silicon Mac
# Preserves QuickTime creation_time, GPS metadata, and 10-bit Apple Log range
for f in *.MOV; do
  ffmpeg -i "$f" \
    -map_metadata 0 \
    -movflags use_metadata_tags+faststart \
    -c:v hevc_videotoolbox -profile:v main10 -q:v 68 -tag:v hvc1 \
    -c:a copy \
    "archived_${f%.*}.mp4"
done
```

---

## 6. Hardware Blueprint: SSD, NAS RAID & Encrypted Cloud

### Tier 1: Hot Working NVMe SSD (On Your Desk / Backpack)
Never edit heavy 4K video off slow spinning drives or network Wi-Fi. Keep current-month projects on an external NVMe SSD:
- **Recommended Hardware**: `2 TB` or `4 TB` **Samsung T9**, **Crucial X10 Pro**, or a **DIY USB4 (`40 Gbps`) enclosure** (`OWC Express 1M2` + `WD Black SN850X` / `Lexar NM790`, which sustains `2,800+ MB/s` without thermal throttling).
- **Critical File System Rule on macOS**: Format your editing SSD as **`APFS`** (not `exFAT`!). `exFAT` lacks file-system journaling; a single accidental cable tug breaks NLE cache databases and corrupts open `.mov` headers. Keep one tiny `256 GB` thumb drive formatted `exFAT` only if you occasionally exchange files with Windows machines.

### Tier 2: Warm Home NAS (Your 24/7 Private Cloud)

| Setup Tier | Enclosure Recommendation | Recommended Drive Config | Usable Space | Approximate Total Budget |
| :--- | :--- | :--- | :--- | :--- |
| **Compact Starter (2-Bay)** | Synology `DS224+` or UGREEN `DXP2800` | `2 x 12 TB` CMR in `SHR-1` / `RAID 1` | `~10.9 TiB` | `USD 750 to 950` |
| **10-Year Sweet Spot (4-Bay)** | Synology `DS423+` / `DS923+` or UGREEN `DXP4800 Plus` | Start with `2 or 3 x 16 TB` CMR in `SHR-1` / `RAID-Z1` (1-disk fault tolerance, easy slot expansion) | `~14.5 to 29.0 TiB` | `USD 1,150 to 1,550` |

#### Four Non-Negotiable NAS Engineering Rules
1. **Buy Strictly `CMR` Drives (Never `SMR`)**: Purchase **WD Red Plus / Red Pro**, **Seagate IronWolf / IronWolf Pro / Exos**, or **Toshiba N300 / MG Enterprise**. Avoid cheap consumer desktop drives using **SMR (Shingled Magnetic Recording)**—during a RAID rebuild, SMR write penalties stall throughput to `<2 MB/s` and cause array timeouts.
2. **Use `Btrfs` or `ZFS` with Checksum Scrubbing**: When creating your storage pool, choose `Btrfs` (Synology, checking *Enable data checksum for advanced data integrity*) or `ZFS` (TrueNAS). Schedule an **automated monthly Data Scrub** at 3:00 AM on the 1st of every month so silent cosmic-ray/magnetic bit rot is detected and healed automatically from parity blocks.
3. **Attach a `USD 80` UPS Battery Backup**: Connect an APC / CyberPower UPS via USB to your NAS and set it to enter safe mode `3 minutes` after utility power drops. Sudden brownouts during RAID parity writes are the #1 killer of home arrays.
4. **Remember: RAID Is High Availability, Not Backup**: If lightning fries your NAS PSU or a bug deletes a shared folder, both mirrored drives lose the data simultaneously. Always maintain Tier 3 offsite copies.

### Tier 3: Cold Offsite Encrypted Cloud + Parents' House Drive
- **Client-Side Encrypted Cloud**: Configure `Synology Hyper Backup` (with Client-Side `AES-256` encryption enabled—save the `.pem` key in your password manager!) or `restic` / `rclone crypt` to back up your `04_Exports` and `Selects` folders nightly:
  - **Backblaze B2**: `~USD 6 / TB / month` (instant retrieval; `3 TB` archive costs `~USD 18/month`).
  - **AWS S3 Glacier Deep Archive**: `~USD 0.99 / TB / month` (12-hour retrieval; `3 TB` of priceless finished films + clean masters costs **`~USD 3/month`**—less than one cup of coffee per month to survive a total house fire).
- **Semi-Annual Cold Physical Drive**: Keep one bare `14 TB–18 TB` external HDD stored at your parents' home or office locker. Sync it twice a year during Lunar New Year and Mid-Year holidays.

#### Automated Zero-Trust `restic` Cloud Backup Script (CLI Option)

If you prefer open-source, vendor-agnostic encryption over proprietary NAS GUI apps, **`restic`** encrypts (`AES-256` + `Poly1305`), deduplicates, and snapshots your `LifeArchive` to Backblaze B2 or S3-compatible object storage with cryptographic verification:

```bash
#!/usr/bin/env bash
set -euo pipefail

# Store repository URL and encryption password in protected root/user secrets
export RESTIC_REPOSITORY="s3:s3.us-west-004.backblazeb2.com/my-life-archive-vault"
export RESTIC_PASSWORD_FILE="${HOME}/.config/restic/vault-password.txt"
export AWS_ACCESS_KEY_ID="your-b2-key-id"
export AWS_SECRET_ACCESS_KEY="your-b2-application-key"

# 1. Incremental client-side encrypted backup of finished films & trimmed selects
restic backup "/Volumes/NAS_LifeArchive/LifeArchive" \
  --exclude="*.CacheClip*" \
  --exclude=".DS_Store" \
  --tag "personal-vlog-vault"

# 2. Enforce 30-year retention policy & prune unreferenced blocks
restic forget \
  --keep-daily 7 \
  --keep-weekly 5 \
  --keep-monthly 12 \
  --keep-yearly 35 \
  --prune

# 3. Verify repository metadata + sample 2% of encrypted data packs each run
restic check --read-data-subset=2%
```

---

## 7. Emergency Incident Runbooks (When Hardware Fails)

Panic destroys more footage than hardware defects. If storage fails, follow these exact runbooks:

| Incident | Immediate Do-NOT-Do Rule | Step-by-Step Recovery Protocol |
| :--- | :--- | :--- |
| **microSD Card Says `"Card Unreadable / Initialize"`** | **NEVER click `Initialize` or `Format`**, and never record another clip on the card | 1. Eject immediately and flip read-only switch (if full-size SD adapter)<br/>2. Image raw sectors first onto SSD via GNU **`ddrescue`**:<br/>`ddrescue -d /dev/diskX ~/Desktop/sdcard_raw.img ~/Desktop/sdcard.map`<br/>3. Run **`PhotoRec` (`testdisk`)** or **SanDisk RescuePRO** against `sdcard_raw.img` (never against the dying physical card!) |
| **1 Drive Turns Amber (`Degraded`) in NAS `SHR-1` / `RAID-Z1`** | Do not pull the *wrong* healthy drive; do not run heavy video edits off the degraded pool | 1. Verify offsite cloud backup is current before touching hardware<br/>2. Identify exact serial number of failed bay in Storage Manager<br/>3. Swap in an equal-or-larger **CMR** replacement drive (`16 TB+`) and let parity rebuild finish uninterrupted on UPS power (`18–36 hrs`) |
| **Accidental `rm -rf` of a Project Folder** | Stop writing new gigabytes to the working SSD or NAS volume | Restore instantly in 10 seconds from **NAS Btrfs/ZFS Read-Only Local Snapshots** (`#snapshot` directory) or `restic restore latest --target ./recovered --include "2026-11-28*"` |

---

## 8. Making the Archive Alive: Annual Highlight Films & Family Vaults

An archive nobody watches is a digital graveyard. Build two lightweight rituals so your films stay woven into family life:

### 1. The `_00_Annual_Vault_Selects` Folder & December Film Ritual
Every time you finish editing a weekend vlog (or ingest a Tier 0 smartphone clip during a busy work week), immediately copy your **1 to 3 favorite 8-second clips** into `LifeArchive/2026/_00_2026_Annual_Vault_Selects/`.
- By December 27th, that single folder already holds **80 to 120 chronological highlights** from the entire year—zero hunting through terabytes of folders required!
- Brew a pot of tea during the year-end holiday break, pick two sweeping instrumental tracks, record a quiet 3-minute voiceover reflecting on what 32 taught you, and assemble your **Annual Year-in-Review Film** in a single afternoon. Ten years of those annual films (`Age 32` through `Age 42`) will become one of the most meaningful possessions you own.

### 2. Private Family Streaming (Without Public Social Media Pressure)
Not every personal memory belongs on public YouTube or Bilibili. Run **Jellyfin** or **Immich** in Docker on your NAS and create a dedicated library called **`Family Cinema`**. Your partner and aging parents can browse your finished chapter films by year with custom poster thumbnails right on an Apple TV, iPad, or smart TV—privately, in crisp `4K` bitrate, with zero ads or comment sections.

### 3. The 10-Minute Quarterly Maintenance Checklist
Add a recurring calendar reminder on the first Sunday of each quarter (`Jan / Apr / Jul / Oct`):
- [ ] **Working SSD Hygiene**: Move any completed projects older than 30 days off your NVMe working SSD onto the NAS (after exporting your `CleanMaster` and trimming raw bloat).
- [ ] **NAS Health & Scrub Check**: Verify `0` bad sectors in SMART stats and confirm last month's `Btrfs`/`ZFS` scrub completed with `0` unrecoverable checksum errors.
- [ ] **Offsite Sync & 1-File Restore Drill**: Confirm encrypted cloud backup succeeded within the past 7 days, and download **one random `.mp4`** from the cloud backup using your decryption key to verify end-to-end recoverability.

With capture habits from [01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md](01-VLOG-STORYTELLING-AND-SHOOTING-HABITS.md), the 2-hour editing assembly line from [02-FAST-VIDEO-EDITING-WORKFLOW.md](02-FAST-VIDEO-EDITING-WORKFLOW.md), and the 3-2-1 vault architecture in this guide, your entire personal filmmaking workflow from [00-README.md](00-README.md) is complete, resilient, and built to last decades.
