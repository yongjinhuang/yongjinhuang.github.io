# Chapter 5: Plain Text and Markup

Processing text and markup is the bread and butter of data engineering. Whether you
are scraping web pages, reading configuration files, parsing API responses, or
normalising free-form user input, you need a reliable mental model of the formats
you will encounter and the Python libraries that handle them. This chapter walks
through every major format -- plain text, Markdown, HTML, XML, JSON, YAML, TOML --
and closes with Jinja2 templating so you can _generate_ documents as fluently as
you parse them.

```html preview title="Plain Text and Markup"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Plain Text and Markup</title>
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
      max-width: 1248px;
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
    svg { display: block; width: 100%; min-width: 1248px; }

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
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Plain Text and Markup</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1248 748" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-plain-text-and-markup-0-0-title 05-plain-text-and-markup-0-0-desc">
        <title id="05-plain-text-and-markup-0-0-title">Plain Text and Markup</title>
        <desc id="05-plain-text-and-markup-0-0-desc">Architecture diagram for Chapter 5: Plain Text and Markup illustrating relationships across Unstructured: Plain Text (.txt, .log) Libraries: re, chardet, unicodedata, Semi-Structured: Markdown (.md) Libraries: mistune, m</desc>
        <defs>
          <pattern id="05-plain-text-and-markup-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-plain-text-and-markup-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-plain-text-and-markup-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-plain-text-and-markup-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-plain-text-and-markup-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-plain-text-and-markup-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1068" height="632" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">TEXT &amp; MARKUP LANDSCA…</text>
        <path class="dd-line-accent" d="M 543,160 V 188 Q 543,196 535,196 H 212 Q 204,196 204,204 V 352" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-plain-text-and-markup-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 568,160 V 204 Q 568,212 560,212 H 496 Q 488,212 488,220 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-plain-text-and-markup-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 593,160 V 220 Q 593,228 601,228 H 764 Q 772,228 772,236 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-plain-text-and-markup-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 619,160 V 236 Q 619,244 627,244 H 766 a 6,6 0 0,1 12,0 H 1024 Q 1032,244 1032,252 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-plain-text-and-markup-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 644,160 V 252 Q 644,260 652,260 H 766 a 6,6 0 0,1 12,0 H 1026 a 6,6 0 0,1 12,0 H 1152 Q 1160,260 1160,268 V 472 Q 1160,480 1152,480 H 472 Q 464,480 464,488 V 564" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-plain-text-and-markup-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 669,160 V 268 Q 669,276 677,276 H 766 a 6,6 0 0,1 12,0 H 1026 a 6,6 0 0,1 12,0 H 1168 Q 1176,276 1176,284 V 488 Q 1176,496 1168,496 H 756 Q 748,496 748,504 V 564" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-plain-text-and-markup-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 543,160 V 188 Q 543,196 535,196 H 212 Q 204,196 204,204 V 352"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Templating: Jinja2">
          <rect class="dd-mask" x="512" y="76" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="512" y="76" width="188" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="520" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="536" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="606" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Templating: Jinja2</text>
          <text class="dd-txt-muted" x="606" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Generates any of the above</text>
          <text class="dd-txt-muted" x="606" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">formats)</text>
          <text class="dd-wm-accent" x="692" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Unstructured: Plain Text (.txt, .log), Semi-Structured: Markdown (.md),">
          <rect class="dd-mask" x="88" y="352" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="352" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="358" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="367" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="204" y="390" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Unstructured: Plain Text</text>
          <text class="dd-txt-ink" x="204" y="405" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(.txt, .log)</text>
          <text class="dd-txt-muted" x="204" y="423" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Libraries: re, chardet, unicodedata</text>
          <rect class="dd-mask" x="372" y="344" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="344" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="350" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="359" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Semi-Structured: Markdown</text>
          <text class="dd-txt-ink" x="488" y="398" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(.md)</text>
          <text class="dd-txt-muted" x="488" y="416" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Libraries: mistune, markdown-it-py,</text>
          <text class="dd-txt-muted" x="488" y="429" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">commonmark</text>
          <rect class="dd-mask" x="656" y="352" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="352" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="358" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="772" y="390" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Structured: JSON / JSONL</text>
          <text class="dd-txt-ink" x="772" y="405" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(.json, .jsonl)</text>
          <text class="dd-txt-muted" x="772" y="423" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Libraries: json, orjson, jsonschema</text>
          <rect class="dd-mask" x="940" y="352" width="184" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="352" width="184" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="358" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1032" y="391" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Markup: HTML (.html)</text>
          <text class="dd-txt-muted" x="1032" y="409" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Libraries: BeautifulSoup4,</text>
          <text class="dd-txt-muted" x="1032" y="422" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">lxml.html, bleach/nh3</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Markup: XML / XSLT (.xml, .xsd), Config Formats: YAML &amp; TOML (.yaml, .t">
          <rect class="dd-mask" x="348" y="564" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="348" y="564" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="356" y="570" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="370" y="579" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="464" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Markup: XML / XSLT (.xml,</text>
          <text class="dd-txt-ink" x="464" y="618" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">.xsd)</text>
          <text class="dd-txt-muted" x="464" y="636" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Libraries: ElementTree, lxml.etree,</text>
          <text class="dd-txt-muted" x="464" y="649" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">defusedxml</text>
          <rect class="dd-mask" x="632" y="564" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="632" y="564" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="640" y="570" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="654" y="579" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="748" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Config Formats: YAML &amp; TOML</text>
          <text class="dd-txt-ink" x="748" y="618" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(.yaml, .toml)</text>
          <text class="dd-txt-muted" x="748" y="636" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Libraries: PyYAML, ruamel.yaml,</text>
          <text class="dd-txt-muted" x="748" y="649" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">tomllib/tomli</text>
        </g>
        <line class="dd-rule" x1="40" y1="696" x2="1208" y2="696" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="712" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="724" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="732" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="724" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="732" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="270" y="724" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="732" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

## 1. Plain Text Processing

### 1.1 Reading and Writing with Encoding Detection

Files on disk are bytes. Interpreting those bytes as text requires knowing the
encoding. UTF-8 dominates, but legacy data still arrives in Latin-1, Shift-JIS,
or Windows-1252.

```python
# --- Basic read / write with explicit encoding ---
from pathlib import Path

path = Path("/data/report.txt")

# Write
path.write_text("Hello, world!\n", encoding="utf-8")

# Read
text = path.read_text(encoding="utf-8")
```

When the encoding is unknown, use **chardet** or **charset-normalizer** to guess:

```python
import chardet

raw = Path("/data/mystery.txt").read_bytes()
detection = chardet.detect(raw)
# {'encoding': 'ISO-8859-1', 'confidence': 0.73, 'language': ''}

text = raw.decode(detection["encoding"])
```

For production pipelines prefer **charset-normalizer** (the default in `requests`
since v2.28):

```python
from charset_normalizer import from_bytes

results = from_bytes(raw)
best = results.best()
text = str(best)           # decoded text
encoding = best.encoding   # e.g. "utf-8"
```

### 1.2 Line-by-Line Processing

Streaming line-by-line is essential for files that do not fit in memory.

```python
def count_lines(path: str) -> int:
    """Count non-empty lines without loading the whole file."""
    total = 0
    with open(path, encoding="utf-8") as fh:
        for line in fh:           # lazy iterator -- one line at a time
            if line.strip():
                total += 1
    return total
```

Common gotcha: **universal newlines**. Python's text mode translates `\r\n`,
`\r`, and `\n` into `\n`. If you need the raw bytes, open in binary mode.

```python
# Strip trailing whitespace from every line (in-place rewrite)
from pathlib import Path

def strip_trailing(path: str) -> None:
    p = Path(path)
    lines = p.read_text(encoding="utf-8").splitlines()
    cleaned = [line.rstrip() for line in lines]
    p.write_text("\n".join(cleaned) + "\n", encoding="utf-8")
```

### 1.3 Regex for Text Extraction

Regular expressions are the Swiss-army knife of text extraction. Learn these
patterns cold for interviews.

```python
import re

text = """
Contact: alice@example.com or bob@corp.co.uk
Call us: (555) 123-4567 or +1-800-555-0199
Visit https://docs.example.com/guide?page=2#section
Dates: 2024-03-15, 03/15/2024, March 15 2024
"""

# --- Email ---
EMAIL_RE = re.compile(
    r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"
)
emails = EMAIL_RE.findall(text)
# ['alice@example.com', 'bob@corp.co.uk']

# --- Phone (US-style) ---
PHONE_RE = re.compile(
    r"[\+]?[\d\-\(\)\s]{7,15}"
)
phones = [p.strip() for p in PHONE_RE.findall(text)]
# ['(555) 123-4567', '+1-800-555-0199']

# --- URL ---
URL_RE = re.compile(
    r"https?://[^\s,\)]+"
)
urls = URL_RE.findall(text)
# ['https://docs.example.com/guide?page=2#section']

# --- ISO date (YYYY-MM-DD) ---
ISO_DATE_RE = re.compile(
    r"\b\d{4}-\d{2}-\d{2}\b"
)
dates = ISO_DATE_RE.findall(text)
# ['2024-03-15']

# --- US date (MM/DD/YYYY) ---
US_DATE_RE = re.compile(
    r"\b\d{2}/\d{2}/\d{4}\b"
)
us_dates = US_DATE_RE.findall(text)
# ['03/15/2024']
```

**Named groups** make extraction self-documenting:

```python
LOG_RE = re.compile(
    r"(?P<timestamp>\d{4}-\d{2}-\d{2}T[\d:]+)\s+"
    r"(?P<level>INFO|WARN|ERROR)\s+"
    r"(?P<message>.*)"
)

line = "2024-03-15T10:42:07 ERROR Connection refused"
m = LOG_RE.match(line)
if m:
    record = m.groupdict()
    # {'timestamp': '2024-03-15T10:42:07', 'level': 'ERROR',
    #  'message': 'Connection refused'}
```

### 1.4 Text Normalisation (Unicode, Whitespace)

Unicode normalisation prevents subtle bugs where visually identical strings
compare as unequal.

```python
import unicodedata

# NFC: canonical composition   (e + combining accent -> single char)
# NFD: canonical decomposition (single char -> e + combining accent)
# NFKC / NFKD: compatibility variants (e.g. full-width -> ASCII)

s1 = "\u00e9"          # e-acute as single codepoint
s2 = "e\u0301"         # e + combining acute accent

s1 == s2                # False!
unicodedata.normalize("NFC", s1) == unicodedata.normalize("NFC", s2)  # True
```

Whitespace normalisation:

```python
def normalise_whitespace(text: str) -> str:
    """Collapse runs of whitespace into a single space and strip."""
    return re.sub(r"\s+", " ", text).strip()

normalise_whitespace("  hello   world\n\t!")
# 'hello world !'
```

Removing accents for search indexing:

```python
def remove_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))

remove_accents("cafe\u0301 resume\u0301")
# 'cafe resume'
```

---

## 2. Markdown Processing

### 2.1 Parsing with mistune

**mistune** is a fast, pure-Python Markdown parser.

```python
import mistune

md = mistune.create_markdown()
html = md("# Hello\n\nA paragraph with **bold** text.")
# '<h1>Hello</h1>\n<p>A paragraph with <strong>bold</strong> text.</p>\n'
```

### 2.2 Converting Markdown to HTML

For CommonMark-compliant parsing, **markdown-it-py** is excellent:

```python
from markdown_it import MarkdownIt

md = MarkdownIt()
tokens = md.parse("## Section\n\n- item 1\n- item 2\n")
html = md.render("## Section\n\n- item 1\n- item 2\n")
# '<h2>Section</h2>\n<ul>\n<li>item 1</li>\n<li>item 2</li>\n</ul>\n'
```

### 2.3 Extracting Structure (Headings, Links, Code Blocks)

The token stream gives you AST-level access:

````python
from markdown_it import MarkdownIt

source = """
# Title

Some text with a [link](https://example.com).

## Subtitle

```python
print("hello")
````

Another [reference](https://docs.python.org).
"""

md = MarkdownIt()
tokens = md.parse(source)

# Extract headings

headings = []
for i, tok in enumerate(tokens):
if tok.type == "heading_open":
level = int(tok.tag[1]) # "h1" -> 1
content = tokens[i + 1].content # inline token follows
headings.append({"level": level, "text": content})

# headings = [{'level': 1, 'text': 'Title'}, {'level': 2, 'text': 'Subtitle'}]

# Extract links (from inline tokens)

import re
LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
links = LINK_RE.findall(source)

# [('link', 'https://example.com'), ('reference', 'https://docs.python.org')]

# Extract fenced code blocks

code_blocks = [
{"lang": tok.info, "code": tok.content}
for tok in tokens
if tok.type == "fence"
]

````

### 2.4 Generating Markdown Programmatically

No library needed -- string formatting works perfectly:

```python
def generate_table(headers: list[str], rows: list[list[str]]) -> str:
    """Generate a Markdown table."""
    header_line = "| " + " | ".join(headers) + " |"
    sep_line = "| " + " | ".join("---" for _ in headers) + " |"
    body_lines = [
        "| " + " | ".join(row) + " |"
        for row in rows
    ]
    return "\n".join([header_line, sep_line, *body_lines])

print(generate_table(
    ["Name", "Role"],
    [["Alice", "Engineer"], ["Bob", "Designer"]],
))
# | Name | Role |
# | --- | --- |
# | Alice | Engineer |
# | Bob | Designer |
````

---

## 3. HTML Processing

### 3.1 BeautifulSoup4 Basics

```python
from bs4 import BeautifulSoup

html = """
<html>
<head><title>Test Page</title></head>
<body>
  <div class="content">
    <h1>Welcome</h1>
    <p>First paragraph.</p>
    <p class="highlight">Second paragraph.</p>
    <a href="https://example.com">Link 1</a>
    <a href="https://docs.python.org">Link 2</a>
  </div>
</body>
</html>
"""

soup = BeautifulSoup(html, "html.parser")

# find() -- first match
title = soup.find("title").get_text()                # 'Test Page'

# find_all() -- all matches
paragraphs = [p.get_text() for p in soup.find_all("p")]
# ['First paragraph.', 'Second paragraph.']

# CSS selectors via select()
highlighted = soup.select("p.highlight")
# [<p class="highlight">Second paragraph.</p>]

# Extract all links
links = [
    {"text": a.get_text(), "href": a["href"]}
    for a in soup.find_all("a", href=True)
]
# [{'text': 'Link 1', 'href': 'https://example.com'}, ...]
```

### 3.2 Navigating the DOM Tree

```python
div = soup.find("div", class_="content")

# Children (direct)
for child in div.children:
    if child.name:
        print(child.name)     # h1, p, p, a, a

# Descendants (recursive)
for desc in div.descendants:
    if hasattr(desc, "name") and desc.name:
        print(desc.name)

# Parent / siblings
h1 = soup.find("h1")
h1.parent.name                   # 'div'
h1.find_next_sibling("p").text   # 'First paragraph.'
```

### 3.3 Extracting Tables

```python
table_html = """
<table>
  <thead><tr><th>Name</th><th>Score</th></tr></thead>
  <tbody>
    <tr><td>Alice</td><td>95</td></tr>
    <tr><td>Bob</td><td>87</td></tr>
  </tbody>
</table>
"""

soup = BeautifulSoup(table_html, "html.parser")

headers = [th.get_text() for th in soup.find("thead").find_all("th")]
rows = []
for tr in soup.find("tbody").find_all("tr"):
    cells = [td.get_text() for td in tr.find_all("td")]
    rows.append(dict(zip(headers, cells)))

# rows = [{'Name': 'Alice', 'Score': '95'}, {'Name': 'Bob', 'Score': '87'}]
```

### 3.4 lxml for Speed

lxml is a C-extension library that is significantly faster than html.parser:

```python
from lxml import html as lxml_html

tree = lxml_html.fromstring(html)

# XPath queries
titles = tree.xpath("//h1/text()")          # ['Welcome']
hrefs = tree.xpath("//a/@href")             # ['https://example.com', ...]

# CSS selectors (requires cssselect)
elements = tree.cssselect("p.highlight")
texts = [el.text_content() for el in elements]
```

### 3.5 HTML Sanitisation with bleach

Never render user-supplied HTML without sanitising it first:

```python
import bleach

dirty = '<p>Hello <script>alert("xss")</script> <b>world</b></p>'

clean = bleach.clean(
    dirty,
    tags=["p", "b", "i", "a"],
    attributes={"a": ["href"]},
    strip=True,
)
# '<p>Hello alert("xss") <b>world</b></p>'
```

> **Note**: bleach is now in maintenance mode. For new projects consider
> **nh3** (Rust-based, much faster):

```python
import nh3

clean = nh3.clean(dirty, tags={"p", "b", "i", "a"})
```

---

## 4. XML Processing

### 4.1 ElementTree Basics

```python
import xml.etree.ElementTree as ET

xml_str = """<?xml version="1.0"?>
<catalog>
  <book id="1">
    <title>Python Cookbook</title>
    <author>David Beazley</author>
    <price>39.99</price>
  </book>
  <book id="2">
    <title>Fluent Python</title>
    <author>Luciano Ramalho</author>
    <price>49.99</price>
  </book>
</catalog>
"""

root = ET.fromstring(xml_str)

# Iterate over children
for book in root.findall("book"):
    book_id = book.get("id")
    title = book.find("title").text
    price = float(book.find("price").text)
    print(f"[{book_id}] {title}: ${price}")

# [1] Python Cookbook: $39.99
# [2] Fluent Python: $49.99
```

### 4.2 lxml for XPath and XSLT

```python
from lxml import etree

root = etree.fromstring(xml_str.encode())

# Full XPath support
titles = root.xpath("//book[price > 40]/title/text()")
# ['Fluent Python']

# XPath with predicates
expensive = root.xpath("//book[@id='2']/author/text()")
# ['Luciano Ramalho']
```

XSLT transforms XML into another format:

```python
xslt_str = """
<xsl:stylesheet version="1.0"
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:template match="/">
    <html><body>
      <xsl:for-each select="catalog/book">
        <p><xsl:value-of select="title"/></p>
      </xsl:for-each>
    </body></html>
  </xsl:template>
</xsl:stylesheet>
"""

xslt_tree = etree.fromstring(xslt_str.encode())
transform = etree.XSLT(xslt_tree)
result = transform(root)
print(str(result))
# <html><body><p>Python Cookbook</p><p>Fluent Python</p></body></html>
```

### 4.3 Namespaces

Namespaces are a common source of confusion:

```python
xml_ns = """
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title>First Post</title>
  </entry>
</feed>
"""

root = ET.fromstring(xml_ns)

# WRONG -- finds nothing because of the namespace
root.findall("entry")  # []

# CORRECT -- use namespace map
ns = {"atom": "http://www.w3.org/2005/Atom"}
entries = root.findall("atom:entry", ns)
titles = [e.find("atom:title", ns).text for e in entries]
# ['First Post']
```

### 4.4 XML Generation

```python
root = ET.Element("users")
for name, age in [("Alice", 30), ("Bob", 25)]:
    user = ET.SubElement(root, "user")
    ET.SubElement(user, "name").text = name
    ET.SubElement(user, "age").text = str(age)

tree = ET.ElementTree(root)
ET.indent(tree, space="  ")  # Python 3.9+

import io
buf = io.BytesIO()
tree.write(buf, encoding="unicode", xml_declaration=True)
print(buf.getvalue())
```

Output:

```xml
<?xml version='1.0' encoding='us-ascii'?>
<users>
  <user>
    <name>Alice</name>
    <age>30</age>
  </user>
  <user>
    <name>Bob</name>
    <age>25</age>
  </user>
</users>
```

---

## 5. JSON Processing

### 5.1 json Module Basics

```python
import json

# Serialise (Python -> JSON string)
data = {"name": "Alice", "scores": [95, 87, 92], "active": True}
json_str = json.dumps(data, indent=2, ensure_ascii=False)

# Deserialise (JSON string -> Python)
parsed = json.loads(json_str)

# File I/O
with open("data.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)

with open("data.json", encoding="utf-8") as f:
    loaded = json.load(f)
```

Custom serialisation for types json cannot handle natively:

```python
from datetime import datetime, date
from decimal import Decimal

class CustomEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, (datetime, date)):
            return obj.isoformat()
        if isinstance(obj, Decimal):
            return str(obj)
        return super().default(obj)

json.dumps({"ts": datetime.now(), "amount": Decimal("19.99")}, cls=CustomEncoder)
# '{"ts": "2024-03-15T10:30:00", "amount": "19.99"}'
```

### 5.2 orjson for Speed

**orjson** is 3-10x faster and handles datetime/UUID natively:

```python
import orjson

data = {"name": "Alice", "ts": datetime.now()}
raw: bytes = orjson.dumps(data, option=orjson.OPT_INDENT_2)
parsed = orjson.loads(raw)
```

Key differences from stdlib json:

- `dumps()` returns `bytes`, not `str`
- No `default` parameter; use `option` flags or `orjson.OPT_PASSTHROUGH_*`
- Natively handles `datetime`, `date`, `UUID`, `numpy` arrays

### 5.3 JSON Lines (JSONL)

JSONL stores one JSON object per line -- ideal for streaming and log data:

```python
# Writing JSONL
records = [
    {"id": 1, "name": "Alice"},
    {"id": 2, "name": "Bob"},
    {"id": 3, "name": "Charlie"},
]

with open("data.jsonl", "w", encoding="utf-8") as f:
    for record in records:
        f.write(json.dumps(record) + "\n")

# Reading JSONL (streaming -- constant memory)
def read_jsonl(path: str):
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                yield json.loads(line)

for record in read_jsonl("data.jsonl"):
    print(record["name"])
```

### 5.4 JSON Schema Validation

```python
from jsonschema import validate, ValidationError

schema = {
    "type": "object",
    "properties": {
        "name": {"type": "string", "minLength": 1},
        "age": {"type": "integer", "minimum": 0, "maximum": 150},
        "email": {"type": "string", "format": "email"},
    },
    "required": ["name", "age"],
    "additionalProperties": False,
}

# Valid
validate(instance={"name": "Alice", "age": 30}, schema=schema)

# Invalid -- raises ValidationError
try:
    validate(instance={"name": "", "age": -5}, schema=schema)
except ValidationError as e:
    print(e.message)
    # '' is too short
```

### 5.5 Nested JSON Flattening

Deeply nested JSON is common in API responses. Flattening makes it easier to
load into tabular formats:

```python
def flatten_json(
    obj: dict,
    parent_key: str = "",
    sep: str = ".",
) -> dict:
    """Recursively flatten a nested dict.

    {"a": {"b": 1, "c": [2, 3]}} -> {"a.b": 1, "a.c.0": 2, "a.c.1": 3}
    """
    items: list[tuple[str, object]] = []
    for k, v in obj.items():
        new_key = f"{parent_key}{sep}{k}" if parent_key else k
        if isinstance(v, dict):
            items.extend(flatten_json(v, new_key, sep).items())
        elif isinstance(v, list):
            for i, item in enumerate(v):
                if isinstance(item, dict):
                    items.extend(flatten_json(item, f"{new_key}{sep}{i}", sep).items())
                else:
                    items.append((f"{new_key}{sep}{i}", item))
        else:
            items.append((new_key, v))
    return dict(items)

nested = {
    "user": {
        "name": "Alice",
        "address": {"city": "Seattle", "zip": "98101"},
        "tags": ["admin", "active"],
    }
}

flat = flatten_json(nested)
# {
#   'user.name': 'Alice',
#   'user.address.city': 'Seattle',
#   'user.address.zip': '98101',
#   'user.tags.0': 'admin',
#   'user.tags.1': 'active'
# }
```

---

## 6. YAML and TOML

### 6.1 PyYAML for YAML

```python
import yaml

yaml_str = """
database:
  host: localhost
  port: 5432
  credentials:
    username: admin
    password: secret123
  replicas:
    - host: replica1.db.internal
      port: 5432
    - host: replica2.db.internal
      port: 5432
logging:
  level: INFO
  format: "%(asctime)s %(levelname)s %(message)s"
"""

# Parse
config = yaml.safe_load(yaml_str)
# config['database']['credentials']['username'] -> 'admin'

# Dump back to YAML
output = yaml.dump(config, default_flow_style=False, sort_keys=False)
```

### 6.2 Safe Loading -- Why It Matters

**NEVER use `yaml.load()` without a Loader**. The default full loader can
execute arbitrary Python code:

```yaml
# Malicious YAML (do not use yaml.load on untrusted input!)
exploit: !!python/object/apply:os.system ['rm -rf /']
```

```python
# DANGEROUS -- allows arbitrary code execution
data = yaml.load(yaml_str)                # DO NOT DO THIS

# SAFE -- restricts to basic types only
data = yaml.safe_load(yaml_str)           # Always use this

# Or explicitly:
data = yaml.load(yaml_str, Loader=yaml.SafeLoader)
```

For round-trip editing that preserves comments, use **ruamel.yaml**:

```python
from ruamel.yaml import YAML

ryaml = YAML()
ryaml.preserve_quotes = True

with open("config.yaml") as f:
    data = ryaml.load(f)

data["database"]["port"] = 5433

with open("config.yaml", "w") as f:
    ryaml.dump(data, f)
```

### 6.3 tomli / tomllib for TOML

Python 3.11+ includes **tomllib** in the standard library. For earlier versions
use **tomli** (same API).

```python
# Python 3.11+
import tomllib

toml_str = """
[project]
name = "my-app"
version = "1.0.0"

[project.dependencies]
requests = ">=2.28"
pydantic = ">=2.0"

[[project.authors]]
name = "Alice"
email = "alice@example.com"

[[project.authors]]
name = "Bob"
email = "bob@example.com"
"""

config = tomllib.loads(toml_str)
# config['project']['name'] -> 'my-app'
# config['project']['authors'] -> [{'name': 'Alice', ...}, {'name': 'Bob', ...}]
```

For _writing_ TOML, use **tomli-w**:

```python
import tomli_w

data = {
    "project": {
        "name": "my-app",
        "version": "2.0.0",
    }
}

toml_output = tomli_w.dumps(data)
# [project]
# name = "my-app"
# version = "2.0.0"
```

### 6.4 Configuration File Patterns

A common pattern loads config with defaults, environment overrides, and
validation:

```python
import os
import tomllib
from dataclasses import dataclass

@dataclass(frozen=True)
class DbConfig:
    host: str
    port: int
    name: str
    user: str
    password: str

def load_config(path: str) -> DbConfig:
    with open(path, "rb") as f:
        raw = tomllib.load(f)

    db = raw.get("database", {})

    return DbConfig(
        host=os.environ.get("DB_HOST", db.get("host", "localhost")),
        port=int(os.environ.get("DB_PORT", db.get("port", 5432))),
        name=os.environ.get("DB_NAME", db.get("name", "app")),
        user=os.environ.get("DB_USER", db.get("user", "postgres")),
        password=os.environ.get("DB_PASSWORD", db.get("password", "")),
    )
```

---

## 7. Templating with Jinja2

### 7.1 Template Syntax

Jinja2 is the de-facto Python templating engine, used by Flask, Ansible,
dbt, and many more.

```python
from jinja2 import Environment, BaseLoader

env = Environment(loader=BaseLoader())

# Variables
template = env.from_string("Hello, {{ name }}!")
template.render(name="Alice")
# 'Hello, Alice!'

# Conditionals
template = env.from_string("""
{% if score >= 90 %}Grade: A
{% elif score >= 80 %}Grade: B
{% else %}Grade: C
{% endif %}
""".strip())

template.render(score=92)
# 'Grade: A'
```

### 7.2 Loops and Filters

```python
template = env.from_string("""
<ul>
{% for item in items %}
  <li>{{ item | capitalize }} ({{ loop.index }})</li>
{% endfor %}
</ul>
""".strip())

template.render(items=["alice", "bob", "charlie"])
# <ul>
#   <li>Alice (1)</li>
#   <li>Bob (2)</li>
#   <li>Charlie (3)</li>
# </ul>
```

Built-in filters include `upper`, `lower`, `title`, `trim`, `default`,
`tojson`, `length`, `join`, `sort`, `unique`, `reject`, `select`, and many more.

Custom filters:

```python
def reverse_words(s: str) -> str:
    return " ".join(s.split()[::-1])

env.filters["reverse_words"] = reverse_words

template = env.from_string("{{ text | reverse_words }}")
template.render(text="hello beautiful world")
# 'world beautiful hello'
```

### 7.3 Template Inheritance

This is Jinja2's killer feature for generating consistent documents:

```python
from jinja2 import Environment, DictLoader

templates = {
    "base.html": """
<!DOCTYPE html>
<html>
<head><title>{% block title %}Default{% endblock %}</title></head>
<body>
  <nav>{% block nav %}Home | About{% endblock %}</nav>
  <main>{% block content %}{% endblock %}</main>
  <footer>{% block footer %}Copyright 2024{% endblock %}</footer>
</body>
</html>
""".strip(),
    "page.html": """
{% extends "base.html" %}
{% block title %}{{ page_title }}{% endblock %}
{% block content %}
<h1>{{ page_title }}</h1>
<p>{{ body }}</p>
{% endblock %}
""".strip(),
}

env = Environment(loader=DictLoader(templates))
result = env.get_template("page.html").render(
    page_title="Welcome",
    body="This is the home page.",
)
```

### 7.4 Generating Documents from Templates

Generate configuration files, reports, emails, or any text format:

```python
from jinja2 import Environment, FileSystemLoader

env = Environment(
    loader=FileSystemLoader("templates/"),
    autoescape=False,           # Turn off HTML escaping for non-HTML
    trim_blocks=True,
    lstrip_blocks=True,
)

# Generate a YAML config from a template
# templates/docker-compose.yml.j2:
# services:
# {% for svc in services %}
#   {{ svc.name }}:
#     image: {{ svc.image }}
#     ports:
#       - "{{ svc.port }}:{{ svc.port }}"
# {% endfor %}

services = [
    {"name": "web", "image": "nginx:latest", "port": 80},
    {"name": "api", "image": "python:3.12", "port": 8000},
    {"name": "db", "image": "postgres:16", "port": 5432},
]

template = env.get_template("docker-compose.yml.j2")
output = template.render(services=services)
```

---

## 8. Worked Problems

### Problem 1: Web Scraper -- Extracting Structured Data from HTML

**Task**: Given an HTML page with a product listing, extract all products into
a list of dictionaries.

```python
"""
Web scraper that extracts product data from an HTML product listing page.
Handles missing fields gracefully and returns clean, structured data.
"""

from bs4 import BeautifulSoup
import json
import re

SAMPLE_HTML = """
<html>
<body>
<div class="products">
  <div class="product-card" data-id="101">
    <h2 class="product-name">Wireless Mouse</h2>
    <span class="price">$29.99</span>
    <p class="description">Ergonomic wireless mouse with USB-C receiver.</p>
    <div class="rating" data-stars="4.5">4.5/5</div>
    <ul class="tags">
      <li>electronics</li>
      <li>peripherals</li>
    </ul>
  </div>
  <div class="product-card" data-id="102">
    <h2 class="product-name">Mechanical Keyboard</h2>
    <span class="price">$89.99</span>
    <p class="description">Cherry MX Blue switches, RGB backlight.</p>
    <div class="rating" data-stars="4.8">4.8/5</div>
    <ul class="tags">
      <li>electronics</li>
      <li>keyboards</li>
      <li>gaming</li>
    </ul>
  </div>
  <div class="product-card" data-id="103">
    <h2 class="product-name">USB-C Hub</h2>
    <span class="price">$45.00</span>
    <!-- no description for this product -->
    <div class="rating" data-stars="3.9">3.9/5</div>
    <ul class="tags">
      <li>accessories</li>
    </ul>
  </div>
</div>
</body>
</html>
"""

PRICE_RE = re.compile(r"\$(\d+\.\d{2})")


def extract_products(html: str) -> list[dict]:
    """Extract structured product data from HTML.

    Returns a list of dicts with keys:
        id, name, price, description, rating, tags
    """
    soup = BeautifulSoup(html, "html.parser")
    products = []

    for card in soup.select("div.product-card"):
        product_id = card.get("data-id", "")

        name_el = card.select_one("h2.product-name")
        name = name_el.get_text(strip=True) if name_el else ""

        price_el = card.select_one("span.price")
        price_text = price_el.get_text(strip=True) if price_el else "$0.00"
        price_match = PRICE_RE.search(price_text)
        price = float(price_match.group(1)) if price_match else 0.0

        desc_el = card.select_one("p.description")
        description = desc_el.get_text(strip=True) if desc_el else None

        rating_el = card.select_one("div.rating")
        rating = float(rating_el.get("data-stars", 0)) if rating_el else 0.0

        tags = [li.get_text(strip=True) for li in card.select("ul.tags li")]

        products.append({
            "id": product_id,
            "name": name,
            "price": price,
            "description": description,
            "rating": rating,
            "tags": tags,
        })

    return products


# --- Run ---
products = extract_products(SAMPLE_HTML)
print(json.dumps(products, indent=2))

# Output:
# [
#   {
#     "id": "101",
#     "name": "Wireless Mouse",
#     "price": 29.99,
#     "description": "Ergonomic wireless mouse with USB-C receiver.",
#     "rating": 4.5,
#     "tags": ["electronics", "peripherals"]
#   },
#   {
#     "id": "102",
#     "name": "Mechanical Keyboard",
#     "price": 89.99,
#     "description": "Cherry MX Blue switches, RGB backlight.",
#     "rating": 4.8,
#     "tags": ["electronics", "keyboards", "gaming"]
#   },
#   {
#     "id": "103",
#     "name": "USB-C Hub",
#     "price": 45.0,
#     "description": null,
#     "rating": 3.9,
#     "tags": ["accessories"]
#   }
# ]
```

---

### Problem 2: Config File Migrator (YAML to TOML)

**Task**: Write a utility that reads a YAML configuration file and writes an
equivalent TOML file, handling nested structures and arrays.

```python
"""
Config file migrator: YAML -> TOML.

Reads a YAML config, validates it, and writes a TOML equivalent.
Handles nested dicts, lists, and common YAML features.
"""

import yaml
import tomli_w
from pathlib import Path
from datetime import datetime


SAMPLE_YAML = """
# Application configuration
app:
  name: my-service
  version: "2.1.0"
  debug: false

server:
  host: 0.0.0.0
  port: 8080
  workers: 4
  timeout: 30.0

database:
  url: "postgresql://localhost:5432/mydb"
  pool_size: 10
  ssl: true

logging:
  level: INFO
  handlers:
    - type: console
      format: plain
    - type: file
      path: /var/log/app.log
      format: json
      max_size_mb: 100

features:
  enable_cache: true
  cache_ttl: 300
  allowed_origins:
    - "https://example.com"
    - "https://app.example.com"
"""


def yaml_to_toml(yaml_content: str) -> str:
    """Convert a YAML string to a TOML string.

    Args:
        yaml_content: Valid YAML string.

    Returns:
        Equivalent TOML string.

    Raises:
        ValueError: If YAML is invalid or contains unconvertible types.
    """
    data = yaml.safe_load(yaml_content)

    if not isinstance(data, dict):
        raise ValueError(
            f"Top-level YAML must be a mapping, got {type(data).__name__}"
        )

    # TOML does not support None values -- remove them
    cleaned = _remove_none_values(data)

    return tomli_w.dumps(cleaned)


def _remove_none_values(obj):
    """Recursively remove None values (TOML has no null type)."""
    if isinstance(obj, dict):
        return {
            k: _remove_none_values(v)
            for k, v in obj.items()
            if v is not None
        }
    if isinstance(obj, list):
        return [_remove_none_values(item) for item in obj if item is not None]
    return obj


def migrate_file(yaml_path: str, toml_path: str) -> None:
    """Read a YAML file and write the equivalent TOML file.

    Args:
        yaml_path: Path to source YAML file.
        toml_path: Path to destination TOML file.
    """
    yaml_content = Path(yaml_path).read_text(encoding="utf-8")
    toml_content = yaml_to_toml(yaml_content)

    # Add a migration comment header
    header = (
        f"# Migrated from {Path(yaml_path).name}\n"
        f"# Generated at {datetime.now().isoformat()}\n\n"
    )

    Path(toml_path).write_text(
        header + toml_content,
        encoding="utf-8",
    )


# --- Demo ---
toml_output = yaml_to_toml(SAMPLE_YAML)
print(toml_output)

# Output:
# [app]
# name = "my-service"
# version = "2.1.0"
# debug = false
#
# [server]
# host = "0.0.0.0"
# port = 8080
# workers = 4
# timeout = 30.0
#
# [database]
# url = "postgresql://localhost:5432/mydb"
# pool_size = 10
# ssl = true
#
# [logging]
# level = "INFO"
#
# [[logging.handlers]]
# type = "console"
# format = "plain"
#
# [[logging.handlers]]
# type = "file"
# path = "/var/log/app.log"
# format = "json"
# max_size_mb = 100
#
# [features]
# enable_cache = true
# cache_ttl = 300
# allowed_origins = [
#     "https://example.com",
#     "https://app.example.com",
# ]
```

---

## Appendix: Cheat Sheet

```
 ============================================================================
 FORMAT       LIBRARY            READ                WRITE
 ============================================================================
 Plain Text   built-in           open() / Path       open() / Path
              chardet             chardet.detect()    ---
              charset-normalizer  from_bytes()        ---
 --------------------------------------------------------------------------
 Regex        re                 re.findall()         ---
                                 re.search()
                                 re.match()
                                 re.sub()
 --------------------------------------------------------------------------
 Markdown     mistune            mistune.html()       string formatting
              markdown-it-py     md.parse() / render
 --------------------------------------------------------------------------
 HTML         bs4                BeautifulSoup()      soup.prettify()
                                 find / find_all
                                 select (CSS)
              lxml.html          fromstring()         tostring()
                                 xpath() / cssselect
              bleach / nh3       ---                  clean()
 --------------------------------------------------------------------------
 XML          xml.etree          ET.fromstring()      ET.tostring()
                                 find / findall       ET.SubElement()
              lxml.etree         etree.fromstring()   etree.tostring()
                                 xpath()              XSLT()
 --------------------------------------------------------------------------
 JSON         json               json.loads()         json.dumps()
                                 json.load()          json.dump()
              orjson             orjson.loads()        orjson.dumps()
              jsonschema         validate()            ---
 --------------------------------------------------------------------------
 JSONL        json               readline + loads     dumps + \n
 --------------------------------------------------------------------------
 YAML         PyYAML             yaml.safe_load()     yaml.dump()
              ruamel.yaml        YAML().load()        YAML().dump()
 --------------------------------------------------------------------------
 TOML         tomllib (3.11+)    tomllib.loads()      ---
              tomli              tomli.loads()         ---
              tomli_w            ---                   tomli_w.dumps()
 --------------------------------------------------------------------------
 Templates    Jinja2             env.get_template()   template.render()
                                 env.from_string()
 ============================================================================

 SAFETY RULES:
 1. YAML:  ALWAYS use safe_load(), NEVER yaml.load() on untrusted input
 2. HTML:  ALWAYS sanitise user HTML (bleach / nh3) before rendering
 3. XML:   ALWAYS use defusedxml for untrusted XML (prevents XXE attacks)
 4. JSON:  Validate with jsonschema before trusting structure
 5. TOML:  Inherently safe (no code execution vectors)

 PERFORMANCE TIPS:
 +----------+------------------+------------------------------------------+
 | Format   | Fast Library     | When to Use                              |
 +----------+------------------+------------------------------------------+
 | JSON     | orjson           | >10k records, datetime/UUID heavy        |
 | HTML/XML | lxml             | Large docs, complex XPath queries         |
 | YAML     | ruamel.yaml      | Round-trip editing with comments          |
 | Markdown | mistune           | High-volume Markdown->HTML conversion    |
 +----------+------------------+------------------------------------------+

 COMMON REGEX PATTERNS:
 +------------+---------------------------------------------------+
 | Target     | Pattern                                           |
 +------------+---------------------------------------------------+
 | Email      | [a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}  |
 | URL        | https?://[^\s,)]+                                 |
 | ISO Date   | \d{4}-\d{2}-\d{2}                                |
 | US Phone   | [\+]?[\d\-\(\)\s]{7,15}                          |
 | IPv4       | \d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}              |
 | Log line   | (?P<ts>[\dT:-]+)\s+(?P<lvl>\w+)\s+(?P<msg>.*)    |
 +------------+---------------------------------------------------+

 ENCODING DETECTION DECISION TREE:
 1. Is encoding specified (HTTP header, BOM, XML declaration)?  -> Use it
 2. Is it a modern API / known source?                          -> Assume UTF-8
 3. Unknown legacy file?                                        -> chardet / charset-normalizer
 4. Still failing?                                              -> Try latin-1 (never throws)
```
